import 'server-only';
import { z } from 'zod';
import type { ActionState } from './action-state';

/** Runs a server action body and turns any thrown error into a readable message for the form. */
export async function runAction(fn: () => Promise<ActionState>): Promise<ActionState> {
  try {
    return await fn();
  } catch (e) {
    return { ok: false, message: readableError(e) };
  }
}

export function readableError(e: unknown): string {
  if (e instanceof z.ZodError) {
    const first = e.issues[0];
    return first ? `Dades no vàlides (${first.path.join('.') || 'formulari'}): ${first.message}` : 'Dades no vàlides.';
  }
  if (e instanceof Error) return e.message;
  return 'Error desconegut.';
}

/** Throws a readable error when a Supabase write fails. */
export function assertDb(res: { error: { message: string } | null }, what: string) {
  if (res.error) throw new Error(`No s'ha pogut ${what}: ${res.error.message}`);
}

/** Reads FormData into a plain object, trimming strings and turning empty strings into undefined. */
export function formObject(fd: FormData) {
  const out: Record<string, string | undefined> = {};
  for (const [k, v] of fd.entries()) {
    if (typeof v !== 'string') continue;
    const t = v.trim();
    out[k] = t === '' ? undefined : t;
  }
  return out;
}

export const uuid = z.uuid({ message: 'Identificador no vàlid' });
