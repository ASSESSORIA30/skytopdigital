import 'server-only';
import { lookup as dnsLookup, type LookupAddress } from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import type { LookupFunction } from 'node:net';
import { generateText } from 'ai';
import { env, features } from '@/lib/env';
import { auditHtml, type HtmlAudit } from './html-audit';
import { checkPublicUrl, isBlockedAddress } from './ssrf';

export type { HtmlAudit, Finding } from './html-audit';

export const MAX_BYTES = 1_500_000;
export const TIMEOUT_MS = 5_000;
const MAX_REDIRECTS = 3;

export class AnalysisError extends Error {
  constructor(public code: 'invalid_url' | 'blocked_host' | 'dns' | 'timeout' | 'http_error' | 'not_html' | 'too_many_redirects' | 'network') {
    super(code);
  }
}

/**
 * DNS lookup that refuses private addresses. Used as the socket's `lookup`, so the address that is
 * validated is exactly the one connected to (no DNS-rebinding window between check and connect).
 */
const guardedLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, '', 4);
    const list = (Array.isArray(addresses) ? addresses : [addresses]) as LookupAddress[];
    if (!list.length || list.some((a) => isBlockedAddress(a.address))) {
      const e = new Error('blocked_host') as NodeJS.ErrnoException;
      e.code = 'EBLOCKED';
      return callback(e, '', 4);
    }
    if (options.all) return (callback as unknown as (e: null, a: LookupAddress[]) => void)(null, list);
    callback(null, list[0]!.address, list[0]!.family);
  });
};

interface RawResponse {
  status: number;
  location: string | null;
  contentType: string;
  body: string;
  bytes: number;
  truncated: boolean;
}

function requestOnce(url: URL, deadline: number): Promise<RawResponse> {
  return new Promise((resolve, reject) => {
    const remaining = deadline - Date.now();
    if (remaining <= 0) return reject(new AnalysisError('timeout'));
    const mod = url.protocol === 'https:' ? https : http;
    const req = mod.request(
      url,
      {
        method: 'GET',
        lookup: guardedLookup,
        timeout: remaining,
        headers: {
          'User-Agent': 'SkyTopDigital-SiteCheck/1.0 (+https://skytopdigital.com)',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
          'Accept-Encoding': 'identity',
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const location = typeof res.headers.location === 'string' ? res.headers.location : null;
        const contentType = String(res.headers['content-type'] ?? '');
        if (status >= 300 && status < 400) {
          res.resume();
          return resolve({ status, location, contentType, body: '', bytes: 0, truncated: false });
        }
        const declared = Number(res.headers['content-length'] ?? 0);
        const chunks: Buffer[] = [];
        let bytes = 0;
        let truncated = false;
        res.on('data', (c: Buffer) => {
          if (truncated) return;
          bytes += c.length;
          if (bytes > MAX_BYTES) {
            truncated = true;
            chunks.push(c.subarray(0, c.length - (bytes - MAX_BYTES)));
            res.destroy();
            finish();
            return;
          }
          chunks.push(c);
        });
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          resolve({
            status,
            location,
            contentType,
            body: Buffer.concat(chunks).toString('utf8'),
            bytes: truncated ? Math.max(bytes, declared) : bytes,
            truncated,
          });
        };
        res.on('end', finish);
        res.on('close', finish);
        res.on('error', () => (truncated ? finish() : reject(new AnalysisError('network'))));
      },
    );
    req.on('timeout', () => req.destroy(new AnalysisError('timeout')));
    req.on('error', (e: NodeJS.ErrnoException) => {
      if (e instanceof AnalysisError) return reject(e);
      if (e.code === 'EBLOCKED') return reject(new AnalysisError('blocked_host'));
      if (e.code === 'ENOTFOUND' || e.code === 'EAI_AGAIN') return reject(new AnalysisError('dns'));
      reject(new AnalysisError('network'));
    });
    req.end();
  });
}

/** Fetches a public homepage with SSRF protection: public IPs only, 5 s total, 1.5 MB max, ≤3 redirects re-validated. */
export async function fetchPublicPage(rawUrl: string): Promise<{ url: string; finalUrl: string; res: RawResponse }> {
  const first = checkPublicUrl(rawUrl);
  if (!first.ok) throw new AnalysisError(first.reason === 'ip' || first.reason === 'hostname' ? 'blocked_host' : 'invalid_url');
  const deadline = Date.now() + TIMEOUT_MS;
  let url = first.url;
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const res = await requestOnce(url, deadline);
    if (res.status >= 300 && res.status < 400 && res.location) {
      const next = checkPublicUrl(new URL(res.location, url).toString());
      if (!next.ok) throw new AnalysisError('blocked_host');
      url = next.url;
      continue;
    }
    if (res.status >= 400 || res.status === 0) throw new AnalysisError('http_error');
    if (res.contentType && !/html|xml/i.test(res.contentType)) throw new AnalysisError('not_html');
    return { url: first.url.toString(), finalUrl: url.toString(), res };
  }
  throw new AnalysisError('too_many_redirects');
}

export interface WebsiteAnalysis extends HtmlAudit {
  analyzedAt: string;
  aiSummary: string | null;
}

export async function analyzeWebsite(rawUrl: string, opts: { locale: 'ca' | 'es'; aiSummary?: boolean } = { locale: 'ca' }): Promise<WebsiteAnalysis> {
  const { url, finalUrl, res } = await fetchPublicPage(rawUrl);
  const audit = auditHtml(res.body, { url, finalUrl, status: res.status, bytes: res.bytes, truncated: res.truncated });
  let aiSummary: string | null = null;
  if (opts.aiSummary && features.ai) {
    try {
      const { text } = await generateText({
        model: env.aiModel,
        instructions:
          opts.locale === 'es'
            ? 'Resume en 3 frases, en castellano y en tono neutro, qué conviene mejorar de esta web según los datos técnicos. No inventes datos que no aparezcan. No menciones precios.'
            : 'Resumeix en 3 frases, en català i en to neutre, què convé millorar d’aquesta web segons les dades tècniques. No inventis dades que no hi apareguin. No mencionis preus.',
        prompt: JSON.stringify({ ...audit, findings: audit.findings.map((f) => ({ severity: f.severity, text: f.message[opts.locale] })) }),
        maxOutputTokens: 300,
        abortSignal: AbortSignal.timeout(10_000),
      });
      aiSummary = text.trim() || null;
    } catch {
      aiSummary = null;
    }
  }
  return { ...audit, analyzedAt: new Date().toISOString(), aiSummary };
}
