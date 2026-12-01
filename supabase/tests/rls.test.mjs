// Runs the migrations on an in-memory Postgres (PGlite) with a minimal Supabase stub and checks RLS isolation.
// Usage: node supabase/tests/rls.test.mjs
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const db = new PGlite({ extensions: { pgcrypto } });
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; create schema storage;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create function auth.role() returns text language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'anon') $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name, '/') $$;
  grant usage on schema public, auth, storage to anon, authenticated, service_role;
`);
const dir = 'supabase/migrations';
for (const f of fs.readdirSync(dir).sort()) await db.exec(fs.readFileSync(path.join(dir, f), 'utf8'));
await db.exec(fs.readFileSync('supabase/seed.sql', 'utf8'));
await db.exec(`grant all on all tables in schema public to anon, authenticated, service_role;
  grant all on all tables in schema storage to anon, authenticated, service_role;
  grant all on all sequences in schema public to anon, authenticated, service_role;
  grant execute on all functions in schema public to anon, authenticated, service_role;`);

const ids = { admin: '00000000-0000-0000-0000-00000000000a', a: '00000000-0000-0000-0000-0000000000a1', b: '00000000-0000-0000-0000-0000000000b1' };
await db.exec(`
  insert into auth.users (id) values ('${ids.admin}'), ('${ids.a}'), ('${ids.b}');
  insert into public.clients (id, name) values ('11111111-1111-1111-1111-111111111111', 'Client A'), ('22222222-2222-2222-2222-222222222222', 'Client B');
  update public.profiles set role = 'admin' where id = '${ids.admin}';
  update public.profiles set client_id = '11111111-1111-1111-1111-111111111111' where id = '${ids.a}';
  update public.profiles set client_id = '22222222-2222-2222-2222-222222222222' where id = '${ids.b}';
  insert into public.projects (client_id, name, service) values ('11111111-1111-1111-1111-111111111111', 'Web A', 'web'), ('22222222-2222-2222-2222-222222222222', 'Web B', 'web');
  insert into public.leads (contact_name, email) values ('Lead', 'lead@example.com');
`);

async function as(user, sql, params = []) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${user ?? ''}', false); select set_config('request.jwt.claim.role', '${user ? 'authenticated' : 'anon'}', false); set role ${user ? 'authenticated' : 'anon'};`);
  try { return (await db.query(sql, params)).rows; } finally { await db.exec('reset role'); }
}
const fails = async (fn) => { try { await fn(); return false; } catch { return true; } };

// Client A sees only their own project
let rows = await as(ids.a, 'select name from public.projects');
assert.deepEqual(rows.map((r) => r.name), ['Web A']);
rows = await as(ids.b, 'select name from public.clients');
assert.deepEqual(rows.map((r) => r.name), ['Client B']);
// Clients cannot read leads or the catalog admin tables
assert.equal((await as(ids.a, 'select * from public.leads')).length, 0);
assert.equal((await as(ids.a, 'select * from public.automation_settings')).length, 0);
assert.equal((await as(ids.a, 'select * from public.audit_log')).length, 0);
// Anonymous users see nothing private
assert.equal((await as(null, 'select * from public.projects')).length, 0);
assert.equal((await as(null, 'select * from public.leads')).length, 0);
// Client cannot escalate their role or rebind to another client
assert.ok(await fails(() => as(ids.a, `update public.profiles set role = 'admin' where id = '${ids.a}'`)));
assert.ok(await fails(() => as(ids.a, `update public.profiles set client_id = '22222222-2222-2222-2222-222222222222' where id = '${ids.a}'`)));
// Client can open a ticket for themselves but not for another client
await as(ids.a, `insert into public.tickets (client_id, type, title, body, created_by) values ('11111111-1111-1111-1111-111111111111', 'change_request', 't', 'b', '${ids.a}')`);
assert.ok(await fails(() => as(ids.a, `insert into public.tickets (client_id, type, title, body, created_by) values ('22222222-2222-2222-2222-222222222222', 'incident', 't', 'b', '${ids.a}')`)));
assert.equal((await as(ids.b, 'select * from public.tickets')).length, 0);
// Admin sees everything and every change is audited
assert.equal((await as(ids.admin, 'select * from public.projects')).length, 2);
assert.equal((await as(ids.admin, 'select * from public.leads')).length, 1);
assert.ok((await as(ids.admin, 'select count(*)::int as n from public.audit_log'))[0].n > 0);
// Automations start disabled except the safe ones
rows = await as(ids.admin, 'select key from public.automation_settings where enabled order by key');
assert.deepEqual(rows.map((r) => r.key), ['human_handoff', 'lead_capture', 'proposal_acceptance']);
assert.equal((await as(ids.admin, 'select count(*)::int as n from public.automation_settings where external_sending'))[0].n, 0);
// Posts cannot be published without a reviewer
assert.ok(await fails(() => as(ids.admin, `insert into public.posts (locale, slug, category, title, status) values ('ca', 'x', 'ai', 'X', 'published')`)));
// Storage: client A cannot read client B's folder
await db.exec(`insert into storage.objects (bucket_id, name) values ('client-documents', '11111111-1111-1111-1111-111111111111/a.pdf'), ('client-documents', '22222222-2222-2222-2222-222222222222/b.pdf')`);
rows = await as(ids.a, 'select name from storage.objects');
assert.deepEqual(rows.map((r) => r.name), ['11111111-1111-1111-1111-111111111111/a.pdf']);

// Seeded catalog is publicly readable (active products only)
assert.equal((await as(null, 'select count(*)::int as n from public.catalog_products'))[0].n, 12);
console.log('RLS tests passed');
