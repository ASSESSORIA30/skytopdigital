'use client';

import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, type UIMessage } from 'ai';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { QuoteInput } from '@/lib/pricing/engine';

type Items = QuoteInput['items'];

export interface AdvisorChatProps {
  locale: 'ca' | 'es';
  context: { answers: Record<string, unknown>; items: Items };
  onSuggestItems?: (items: Items) => void;
}

/** Shape returned by the server `calculateQuote` tool (amounts already formatted by the pricing engine). */
interface QuoteToolOutput {
  items: Items;
  lines: { productId: string; name: string; monthly: string; priceIsFrom: boolean; requiresCustomQuote: boolean; minTermMonths: number }[];
  net: string;
  vat: string;
  total: string;
  minTermMonths: number;
  indicative: boolean;
  issues: { type: string }[];
}
interface WebsiteToolOutput {
  ok: boolean;
  url?: string;
  error?: string;
  findings?: { severity: 'good' | 'improve' | 'issue'; text: string }[];
}

const MAX_MESSAGES = 24;
const MAX_TEXT = 2000;

/** Light markdown: strips emphasis markers and turns "- " lines into list items. No HTML injection. */
function RichText({ text }: { text: string }) {
  const blocks = text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/(^|\s)\*(\S.*?)\*/g, '$1$2').split(/\n{2,}/);
  return (
    <>
      {blocks.map((b, i) => {
        const lines = b.split('\n');
        if (lines.every((l) => /^\s*([-*•]|\d+\.)\s+/.test(l))) {
          return (
            <ul key={i} className="my-2 list-disc space-y-1 pl-5">
              {lines.map((l, j) => (
                <li key={j}>{l.replace(/^\s*([-*•]|\d+\.)\s+/, '')}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="my-2 whitespace-pre-wrap first:mt-0 last:mb-0">
            {b.replace(/^#+\s*/gm, '')}
          </p>
        );
      })}
    </>
  );
}

function parseError(err: Error | undefined): string | null {
  if (!err) return null;
  try {
    const j = JSON.parse(err.message) as { error?: string };
    return j.error ?? 'generic';
  } catch {
    return 'generic';
  }
}

export function AdvisorChat({ locale, context, onSuggestItems }: AdvisorChatProps) {
  const t = useTranslations('advisor.chat');
  const inputId = useId();
  const hintId = useId();
  const [input, setInput] = useState('');
  const [applied, setApplied] = useState<string | null>(null);
  // Locale and the live configurator context travel with each request (read at send time).
  const [transport] = useState(() => new DefaultChatTransport({ api: '/api/advisor' }));
  const { messages, sendMessage, status, stop, error, clearError } = useChat({ transport });
  const busy = status === 'submitted' || status === 'streaming';
  const limitReached = messages.length >= MAX_MESSAGES - 1;
  const errorCode = parseError(error);
  const unavailable = errorCode === 'ai_unavailable' || errorCode === 'disabled';

  const send = (text: string) => {
    const value = text.trim().slice(0, MAX_TEXT);
    if (!value || busy || limitReached || unavailable) return;
    if (error) clearError();
    void sendMessage({ text: value }, { body: { locale, context } });
    setInput('');
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(input);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(input);
    }
  };

  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, status]);

  const starters = [t('starters.0'), t('starters.1'), t('starters.2')];

  return (
    <section aria-labelledby={`${inputId}-title`} className="glass glass-rim flex flex-col overflow-hidden rounded-[1.6rem]">
      <header className="border-b border-white/70 bg-white/40 px-5 py-4">
        <h2 id={`${inputId}-title`} className="flex items-center gap-2 text-lg font-semibold text-ink">
          {t('title')}
        </h2>
        <p className="mt-1 text-sm text-mist">{t('intro')}</p>
      </header>

      <div
        ref={listRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        aria-busy={busy}
        aria-label={t('logLabel')}
        className="max-h-[28rem] min-h-48 space-y-4 overflow-y-auto px-5 py-4"
        tabIndex={0}
      >
        {messages.length === 0 ? (
          <div>
            <p className="text-sm text-mist">{t('empty')}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {starters.map((s) => (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => send(s)}
                    disabled={busy || unavailable}
                    className="rounded-full bg-white/70 px-3 py-1.5 text-left text-sm text-ink ring-1 ring-ink/10 hover:bg-white hover:ring-action focus-visible:outline-2 focus-visible:outline-action disabled:opacity-50"
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {messages.map((m: UIMessage) => (
          <article key={m.id} className={m.role === 'user' ? 'ml-8' : 'mr-4'}>
            <h3 className="sr-only">{m.role === 'user' ? t('you') : t('advisor')}</h3>
            <div
              className={
                m.role === 'user'
                  ? 'rounded-2xl rounded-br-md bg-action px-4 py-3 text-sm text-white [&_a]:text-white'
                  : 'rounded-2xl rounded-bl-md bg-white/85 px-4 py-3 text-sm text-ink shadow-sm ring-1 ring-ink/5'
              }
            >
              {m.parts.map((part, i) => {
                if (part.type === 'text') return <RichText key={i} text={part.text} />;
                if (part.type === 'tool-calculateQuote') {
                  if (part.state !== 'output-available') return <p key={i} className="text-xs text-mist">{t('tools.quoting')}</p>;
                  const out = part.output as QuoteToolOutput;
                  const key = `${m.id}-${i}`;
                  return (
                    <div key={i} className="my-3 overflow-x-auto rounded-xl bg-white/80 ring-1 ring-ink/10">
                      <table className="w-full text-left text-xs">
                        <caption className="px-3 pt-2 text-left text-xs font-medium text-mist">{t('quote.caption')}</caption>
                        <thead>
                          <tr className="text-mist">
                            <th scope="col" className="px-3 py-2 font-medium">{t('quote.service')}</th>
                            <th scope="col" className="px-3 py-2 text-right font-medium">{t('quote.monthly')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {out.lines.map((l) => (
                            <tr key={l.productId}>
                              <th scope="row" className="px-3 py-2 font-normal">{l.name}</th>
                              <td className="tabular px-3 py-2 text-right">
                                {l.requiresCustomQuote ? t('quote.custom') : `${l.priceIsFrom ? `${t('quote.from')} ` : ''}${l.monthly}`}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="border-t border-line-strong">
                          <tr>
                            <th scope="row" className="px-3 py-2 font-medium">{t('quote.net')}</th>
                            <td className="tabular px-3 py-2 text-right font-semibold">{out.net}</td>
                          </tr>
                          <tr className="text-mist">
                            <th scope="row" className="px-3 py-1 font-normal">{t('quote.vat')}</th>
                            <td className="tabular px-3 py-1 text-right">{out.vat}</td>
                          </tr>
                          <tr>
                            <th scope="row" className="px-3 py-2 font-medium">{t('quote.total')}</th>
                            <td className="tabular px-3 py-2 text-right">{out.total}</td>
                          </tr>
                        </tfoot>
                      </table>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2">
                        <p className="text-xs text-mist">
                          {out.minTermMonths > 0 ? t('quote.minTerm', { months: out.minTermMonths }) : t('quote.noTerm')}
                          {out.indicative ? ` · ${t('quote.indicative')}` : ''}
                        </p>
                        {onSuggestItems && out.items.length ? (
                          <button
                            type="button"
                            onClick={() => {
                              onSuggestItems(out.items);
                              setApplied(key);
                            }}
                            className="rounded-full bg-action px-3 py-1.5 text-xs font-medium text-white hover:bg-action-hover focus-visible:outline-2 focus-visible:outline-action"
                          >
                            {applied === key ? t('quote.applied') : t('quote.apply')}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                }
                if (part.type === 'tool-analyzeWebsite') {
                  if (part.state !== 'output-available') return <p key={i} className="text-xs text-mist">{t('tools.analyzing')}</p>;
                  const out = part.output as WebsiteToolOutput;
                  if (!out.ok) return <p key={i} className="my-2 text-xs text-warning">{t('tools.analyzeFailed')}</p>;
                  return (
                    <details key={i} className="my-2 rounded-xl bg-white/70 px-3 py-2 text-xs ring-1 ring-ink/10">
                      <summary className="cursor-pointer text-mist">{t('tools.analyzed', { url: out.url ?? '' })}</summary>
                      <ul className="mt-2 space-y-1">
                        {out.findings?.map((f, j) => (
                          <li key={j}>
                            <span className="sr-only">{t(`severity.${f.severity}`)}: </span>
                            <span aria-hidden="true" className={f.severity === 'good' ? 'text-success' : f.severity === 'issue' ? 'text-danger' : 'text-warning'}>
                              ●{' '}
                            </span>
                            {f.text}
                          </li>
                        ))}
                      </ul>
                    </details>
                  );
                }
                if (part.type === 'tool-getCatalog' && part.state !== 'output-available') {
                  return <p key={i} className="text-xs text-mist">{t('tools.catalog')}</p>;
                }
                return null;
              })}
            </div>
          </article>
        ))}

        {status === 'submitted' ? <p className="text-sm text-mist">{t('thinking')}</p> : null}
        {errorCode ? (
          <p role="alert" className="rounded-xl bg-white/80 px-3 py-2 text-sm text-warning ring-1 ring-warning/40">
            {unavailable ? t('errors.unavailable') : errorCode === 'rate_limited' ? t('errors.rateLimited') : errorCode === 'too_long' ? t('errors.tooLong') : t('errors.generic')}
          </p>
        ) : null}
        {limitReached ? <p className="text-sm text-mist">{t('limit')}</p> : null}
      </div>

      <form onSubmit={onSubmit} className="border-t border-white/70 bg-white/30 px-5 py-4">
        <label htmlFor={inputId} className="mb-1 block text-sm font-medium text-ink">
          {t('inputLabel')}
        </label>
        <textarea
          id={inputId}
          value={input}
          onChange={(e) => setInput(e.target.value.slice(0, MAX_TEXT))}
          onKeyDown={onKeyDown}
          rows={2}
          maxLength={MAX_TEXT}
          aria-describedby={hintId}
          disabled={limitReached || unavailable}
          placeholder={t('placeholder')}
          className="w-full resize-y rounded-xl border-0 bg-white/85 px-3 py-2 text-sm text-ink ring-1 ring-ink/12 placeholder:text-ink-faint focus:ring-2 focus:ring-action focus:outline-none disabled:opacity-60"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p id={hintId} className="text-xs text-mist-600">
            {t('hint')}
          </p>
          {busy ? (
            <button type="button" onClick={() => void stop()} className="min-h-10 rounded-full bg-white/70 px-4 text-sm text-ink ring-1 ring-ink/10 hover:bg-white">
              {t('stop')}
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim() || limitReached || unavailable}
              className="min-h-10 rounded-full bg-action px-4 text-sm font-medium text-white hover:bg-action-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t('send')}
            </button>
          )}
        </div>
        <p className="mt-3 text-xs text-mist-600">{t('disclaimer')}</p>
      </form>
    </section>
  );
}
