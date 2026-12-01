import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { env, features } from '@/lib/env';
import { runFollowups } from '@/lib/sales/followup';

export const runtime = 'nodejs';
export const maxDuration = 300;

function authorized(req: Request) {
  if (!env.cronSecret || env.cronSecret.length < 16) return false;
  const got = Buffer.from(req.headers.get('authorization') ?? '');
  const want = Buffer.from(`Bearer ${env.cronSecret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

/** Daily follow-up job. Scheduled in vercel.json (`schedules`, path target, GET). Requires `Authorization: Bearer ${CRON_SECRET}`. */
async function handle(req: Request) {
  if (!authorized(req)) return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  if (!features.supabaseAdmin) return NextResponse.json({ ok: true, demo: true });
  const summary = await runFollowups();
  return NextResponse.json({ ok: true, summary });
}

export const GET = handle;
export const POST = handle;
