'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getSessionUser, isStaff } from '@/lib/auth';
import { loadCatalog } from '@/lib/catalog/load';
import { isDemoMode } from '@/lib/demo';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { DOCUMENTS_BUCKET } from './data';
import { isAllowedUpload, MAX_UPLOAD_BYTES, UPLOAD_KINDS } from './uploads';

export interface PortalActionState {
  status: 'idle' | 'success' | 'error';
  error?: string;
  fieldErrors?: Record<string, string>;
  /** Changes on every success so forms can reset. */
  nonce?: number;
  /** Echo of the submitted text so fields keep their value after an error. */
  values?: Record<string, string>;
}

function echo(form: FormData, keys: string[]) {
  return Object.fromEntries(keys.map((k) => [k, String(form.get(k) ?? '').slice(0, 5000)]));
}

const uuid = z.string().uuid();
/** Bodies starting with "::" are reserved for system markers (status history). */
const messageBody = z.string().trim().min(2, 'body_too_short').max(5000, 'body_too_long').refine((v) => !v.startsWith('::'), 'body_invalid');

async function clientSession() {
  if (isDemoMode) return { error: 'demo' as const };
  const user = await getSessionUser();
  if (!user) return { error: 'unauthorized' as const };
  if (isStaff(user) || !user.clientId) return { error: 'no_client' as const };
  const db = await createSupabaseServerClient();
  if (!db) return { error: 'unauthorized' as const };
  return { user, clientId: user.clientId, db };
}

function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    out[key] ??= issue.message.match(/^[a-z_]+$/) ? issue.message : 'invalid';
  }
  return out;
}

function done(): PortalActionState {
  revalidatePath('/[locale]/area-client', 'layout');
  return { status: 'success', nonce: Date.now() };
}

const ticketInput = z.object({
  type: z.enum(['change_request', 'incident', 'question']),
  title: z.string().trim().min(3, 'title_too_short').max(160, 'title_too_long'),
  body: z.string().trim().min(5, 'body_too_short').max(5000, 'body_too_long'),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).catch('normal'),
  projectId: z.union([uuid, z.literal('')]).optional(),
});

export async function createTicket(_prev: PortalActionState, form: FormData): Promise<PortalActionState> {
  const s = await clientSession();
  if ('error' in s) return { status: 'error', error: s.error };
  const parsed = ticketInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: 'error', error: 'check_fields', fieldErrors: fieldErrors(parsed.error), values: echo(form, ['title', 'body', 'type', 'priority', 'projectId']) };
  const { type, title, body, priority, projectId } = parsed.data;
  const { error } = await s.db.from('tickets').insert({
    client_id: s.clientId,
    project_id: projectId || null,
    type,
    title,
    body,
    priority: type === 'incident' ? priority : 'normal',
    status: 'open',
    created_by: s.user.id,
  });
  if (error) return { status: 'error', error: 'save_failed', values: echo(form, ['title', 'body', 'type', 'priority', 'projectId']) };
  return done();
}

export async function replyToTicket(_prev: PortalActionState, form: FormData): Promise<PortalActionState> {
  const s = await clientSession();
  if ('error' in s) return { status: 'error', error: s.error };
  const parsed = z.object({ ticketId: uuid, body: messageBody }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: 'error', error: 'check_fields', fieldErrors: fieldErrors(parsed.error), values: echo(form, ['body']) };
  // RLS also checks that the ticket belongs to the client.
  const { error } = await s.db.from('ticket_messages').insert({ ticket_id: parsed.data.ticketId, author_id: s.user.id, body: parsed.data.body, internal: false });
  if (error) return { status: 'error', error: 'save_failed' };
  return done();
}

export async function requestAddon(_prev: PortalActionState, form: FormData): Promise<PortalActionState> {
  const s = await clientSession();
  if ('error' in s) return { status: 'error', error: s.error };
  const parsed = z
    .object({ productId: z.string().regex(/^[a-z0-9-]+$/).max(64), notes: z.string().trim().max(2000).optional(), locale: z.enum(['ca', 'es']).catch('ca') })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: 'error', error: 'invalid' };
  const catalog = await loadCatalog();
  const product = catalog.products.find((p) => p.id === parsed.data.productId && p.active);
  if (!product) return { status: 'error', error: 'invalid' };
  const name = product.name[parsed.data.locale];
  const { error } = await s.db.from('tickets').insert({
    client_id: s.clientId,
    type: 'addon_request',
    title: parsed.data.locale === 'es' ? `Solicitud de servicio: ${name}` : `Sol·licitud de servei: ${name}`,
    body: `[${product.id}] ${parsed.data.notes || '—'}`,
    status: 'open',
    priority: 'normal',
    created_by: s.user.id,
  });
  if (error) return { status: 'error', error: 'save_failed' };
  return done();
}

/**
 * Registers a file the browser uploaded straight to Storage (`client-documents/<client_id>/…`;
 * Storage RLS only allows the client's own folder). The object is re-checked here: owner folder,
 * size and type. Invalid uploads are deleted.
 */
export async function registerDocument(_prev: PortalActionState, form: FormData): Promise<PortalActionState> {
  const s = await clientSession();
  if ('error' in s) return { status: 'error', error: s.error };
  const parsed = z
    .object({
      path: z.string().min(3).max(300),
      name: z.string().trim().min(1).max(200),
      kind: z.enum(UPLOAD_KINDS).catch('other'),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: 'error', error: 'invalid' };
  const { path, name, kind } = parsed.data;
  const prefix = `${s.clientId}/`;
  const objectName = path.slice(prefix.length);
  if (!path.startsWith(prefix) || !objectName || objectName.includes('/') || objectName.includes('..')) return { status: 'error', error: 'invalid' };

  const bucket = s.db.storage.from(DOCUMENTS_BUCKET);
  const { data: list } = await bucket.list(s.clientId, { search: objectName, limit: 5 });
  const object = list?.find((o) => o.name === objectName);
  if (!object) return { status: 'error', error: 'upload_failed' };
  const size = Number(object.metadata?.size ?? 0);
  const mime = String(object.metadata?.mimetype ?? '');
  if (!size || size > MAX_UPLOAD_BYTES || !isAllowedUpload(mime, objectName)) {
    await bucket.remove([path]);
    return { status: 'error', error: size > MAX_UPLOAD_BYTES ? 'file_too_large' : 'file_type' };
  }
  const { error } = await s.db.from('documents').insert({ client_id: s.clientId, kind, name, storage_path: path, size_bytes: size, uploaded_by: s.user.id });
  if (error) {
    await bucket.remove([path]);
    return { status: 'error', error: 'save_failed' };
  }
  return done();
}
