-- SkyTopDigital 2.0 — initial schema
-- Independent Supabase project. Every table has RLS enabled. Public (anonymous) writes never go
-- straight to the database: they go through validated server routes that use the service role.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('admin', 'staff', 'client');
create type public.lead_stage as enum (
  'new_contact', 'qualified', 'proposal_sent', 'negotiation', 'accepted', 'contracted', 'in_development', 'active', 'lost'
);
create type public.proposal_status as enum ('draft', 'sent', 'viewed', 'accepted', 'rejected', 'expired');
create type public.contract_status as enum ('draft', 'pending_signature', 'signed', 'active', 'ended', 'cancelled');
create type public.subscription_status as enum ('incomplete', 'trialing', 'active', 'past_due', 'unpaid', 'paused', 'canceled');
create type public.invoice_status as enum ('draft', 'open', 'paid', 'uncollectible', 'void');
create type public.project_status as enum ('planning', 'design', 'development', 'review', 'live', 'paused');
create type public.task_status as enum ('todo', 'in_progress', 'done', 'cancelled');
create type public.priority as enum ('low', 'normal', 'high', 'urgent');
create type public.channel as enum ('email', 'whatsapp', 'web', 'phone', 'meeting', 'note');
create type public.direction as enum ('inbound', 'outbound', 'internal');
create type public.ticket_type as enum ('change_request', 'incident', 'question', 'addon_request');
create type public.ticket_status as enum ('open', 'in_progress', 'waiting_client', 'resolved', 'closed');
create type public.post_status as enum ('draft', 'review', 'published', 'archived');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------------------------------------------------------------------------
-- Clients (customer organisations) and profiles
-- ---------------------------------------------------------------------------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  legal_name text,
  tax_id text,
  email text,
  phone text,
  website text,
  address jsonb not null default '{}',
  stripe_customer_id text unique,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'client',
  client_id uuid references public.clients(id) on delete set null,
  full_name text,
  phone text,
  locale text not null default 'ca' check (locale in ('ca', 'es')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.profiles (client_id);

-- Role helpers (security definer so they can read profiles regardless of the caller's RLS).
create or replace function public.current_role_name() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('admin', 'staff') from public.profiles where id = auth.uid()), false)
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;
create or replace function public.my_client_id() returns uuid
language sql stable security definer set search_path = public as $$
  select client_id from public.profiles where id = auth.uid()
$$;
revoke all on function public.current_role_name, public.is_staff, public.is_admin, public.my_client_id from public;
grant execute on function public.current_role_name, public.is_staff, public.is_admin, public.my_client_id to authenticated;

-- New auth users get a client profile. Staff/admin roles are granted manually by an admin.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Users can never change their own role or client binding.
-- Security invoker on purpose: current_user must be the caller's role.
create or replace function public.protect_profile_privileges() returns trigger
language plpgsql set search_path = public as $$
begin
  if (new.role is distinct from old.role or new.client_id is distinct from old.client_id)
     and current_user in ('authenticated', 'anon') and not public.is_admin() then
    raise exception 'not allowed to change role or client binding';
  end if;
  return new;
end $$;
create trigger profiles_protect before update on public.profiles for each row execute function public.protect_profile_privileges();

-- ---------------------------------------------------------------------------
-- Sales pipeline
-- ---------------------------------------------------------------------------
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  stage public.lead_stage not null default 'new_contact',
  company text,
  contact_name text not null,
  email text not null,
  phone text,
  website text,
  sector text,
  locale text not null default 'ca' check (locale in ('ca', 'es')),
  source text not null default 'web',
  needs jsonb not null default '{}',
  budget_monthly_cents integer,
  quote jsonb,
  monthly_estimate_cents integer,
  score integer check (score between 0 and 100),
  qualification jsonb,
  interest text check (interest in ('cold', 'warm', 'hot', 'unknown')) default 'unknown',
  needs_human boolean not null default false,
  assigned_to uuid references public.profiles(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  lost_reason text,
  next_action_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.leads (stage);
create index on public.leads (email);
create index on public.leads (created_at desc);

-- GDPR: every consent (or withdrawal) is stored with the exact text version shown.
create table public.consents (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete cascade,
  client_id uuid references public.clients(id) on delete cascade,
  purpose text not null check (purpose in ('privacy', 'commercial_email', 'whatsapp', 'website_analysis')),
  granted boolean not null,
  text_version text not null,
  ip_hash text,
  created_at timestamptz not null default now()
);
create index on public.consents (lead_id);

create table public.configurator_sessions (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete set null,
  locale text not null default 'ca',
  answers jsonb not null default '{}',
  website_analysis jsonb,
  recommendation jsonb,
  quote jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.proposals (
  id uuid primary key default gen_random_uuid(),
  number text unique not null,
  -- Unguessable public token for the acceptance page.
  public_token text unique not null default encode(gen_random_bytes(24), 'hex'),
  lead_id uuid references public.leads(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  status public.proposal_status not null default 'draft',
  locale text not null default 'ca',
  title text not null,
  summary text,
  quote jsonb not null,
  catalog_version text not null,
  monthly_net_cents integer not null,
  min_term_months integer not null default 0,
  valid_until date not null,
  pdf_path text,
  sent_at timestamptz,
  first_viewed_at timestamptz,
  accepted_at timestamptz,
  accepted_name text,
  accepted_tax_id text,
  acceptance_evidence jsonb,
  rejected_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.proposals (lead_id);
create index on public.proposals (client_id);
create sequence public.proposal_number_seq;

create table public.proposal_events (
  id bigint generated always as identity primary key,
  proposal_id uuid not null references public.proposals(id) on delete cascade,
  type text not null check (type in ('created', 'sent', 'viewed', 'downloaded', 'accepted', 'rejected', 'followup_sent', 'question')),
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index on public.proposal_events (proposal_id);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete cascade,
  preferred_slots jsonb not null default '[]',
  scheduled_at timestamptz,
  channel text not null default 'video' check (channel in ('video', 'phone', 'in_person')),
  status text not null default 'requested' check (status in ('requested', 'confirmed', 'done', 'cancelled')),
  notes text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Customers: contracts, subscriptions, invoices, projects
-- ---------------------------------------------------------------------------
create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  proposal_id uuid references public.proposals(id) on delete set null,
  status public.contract_status not null default 'draft',
  title text not null,
  start_date date,
  min_term_months integer not null default 0,
  monthly_net_cents integer not null default 0,
  document_path text,
  signed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.contracts (client_id);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  contract_id uuid references public.contracts(id) on delete set null,
  stripe_subscription_id text unique,
  status public.subscription_status not null default 'incomplete',
  items jsonb not null default '[]',
  monthly_net_cents integer not null default 0,
  current_period_end timestamptz,
  cancel_at timestamptz,
  livemode boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.subscriptions (client_id);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  stripe_invoice_id text unique,
  number text,
  status public.invoice_status not null default 'draft',
  net_cents integer not null default 0,
  vat_cents integer not null default 0,
  total_cents integer not null default 0,
  hosted_url text,
  pdf_url text,
  issued_at timestamptz,
  paid_at timestamptz,
  livemode boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.invoices (client_id);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  contract_id uuid references public.contracts(id) on delete set null,
  name text not null,
  service text not null,
  status public.project_status not null default 'planning',
  progress integer not null default 0 check (progress between 0 and 100),
  start_date date,
  due_date date,
  client_visible_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.projects (client_id);

-- Internal notes live in their own staff-only table so clients can never read them.
create table public.project_notes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_id uuid references public.profiles(id),
  body text not null,
  created_at timestamptz not null default now()
);

create table public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  due_date date,
  done_at timestamptz,
  sort integer not null default 0
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  status public.task_status not null default 'todo',
  priority public.priority not null default 'normal',
  due_at timestamptz,
  assigned_to uuid references public.profiles(id) on delete set null,
  lead_id uuid references public.leads(id) on delete cascade,
  client_id uuid references public.clients(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.tasks (status, due_at);

create table public.communications (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete cascade,
  client_id uuid references public.clients(id) on delete cascade,
  channel public.channel not null,
  direction public.direction not null,
  subject text,
  body text,
  status text not null default 'logged' check (status in ('logged', 'queued', 'sent', 'delivered', 'failed', 'blocked')),
  external_id text,
  automation_key text,
  meta jsonb not null default '{}',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index on public.communications (lead_id, created_at desc);
create index on public.communications (client_id, created_at desc);

-- Client requests: change requests, incidents, questions, add-on requests.
create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  type public.ticket_type not null,
  title text not null,
  body text not null,
  status public.ticket_status not null default 'open',
  priority public.priority not null default 'normal',
  estimated_minutes integer,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.tickets (client_id, status);

create table public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  author_id uuid references public.profiles(id),
  body text not null,
  internal boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.ticket_messages (ticket_id);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  kind text not null check (kind in ('contract', 'invoice', 'proposal', 'brief', 'asset', 'other')),
  name text not null,
  storage_path text not null unique,
  size_bytes bigint,
  uploaded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index on public.documents (client_id);

-- ---------------------------------------------------------------------------
-- Catalog (editable prices and conditions)
-- ---------------------------------------------------------------------------
create table public.catalog_products (
  id text primary key,
  data jsonb not null,
  active boolean not null default true,
  sort integer not null default 0,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);
create table public.catalog_settings (
  id boolean primary key default true check (id),
  version text not null,
  vat_rate numeric(5, 4) not null default 0.21,
  terms jsonb not null,
  discounts jsonb not null default '[]',
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Automations (each one has an independent switch; all OFF by default)
-- ---------------------------------------------------------------------------
create table public.automation_settings (
  key text primary key,
  enabled boolean not null default false,
  -- External sending (email/WhatsApp) has a second, separate switch.
  external_sending boolean not null default false,
  config jsonb not null default '{}',
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);
insert into public.automation_settings (key) values
  ('lead_capture'), ('lead_qualification'), ('proposal_generation'), ('proposal_email'), ('proposal_whatsapp'),
  ('proposal_followup'), ('interest_detection'), ('sales_assistant'), ('human_handoff'),
  ('proposal_acceptance'), ('contracting_kickoff');
update public.automation_settings set enabled = true where key in ('lead_capture', 'human_handoff', 'proposal_acceptance');

create table public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  key text not null references public.automation_settings(key),
  status text not null check (status in ('skipped', 'success', 'error', 'dry_run')),
  lead_id uuid references public.leads(id) on delete set null,
  proposal_id uuid references public.proposals(id) on delete set null,
  input jsonb,
  output jsonb,
  error text,
  created_at timestamptz not null default now()
);
create index on public.automation_runs (key, created_at desc);

-- Transactional outbox for future integrations (external CRM, webhooks, analytics).
create table public.outbox (
  id bigint generated always as identity primary key,
  event_type text not null,
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'processing', 'done', 'failed')),
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);
create index on public.outbox (status, created_at);

-- ---------------------------------------------------------------------------
-- Finance: expenses (revenue comes from invoices)
-- ---------------------------------------------------------------------------
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  category text not null,
  vendor text,
  description text,
  net_cents integer not null,
  vat_cents integer not null default 0,
  recurring boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Insights (blog CMS with AI assistance + human review)
-- ---------------------------------------------------------------------------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  -- Posts in both languages share a translation group.
  translation_group uuid not null default gen_random_uuid(),
  locale text not null check (locale in ('ca', 'es')),
  slug text not null,
  category text not null check (category in ('web-design', 'ai', 'automation', 'crm-software', 'seo', 'digital-transformation')),
  title text not null,
  excerpt text not null default '',
  body_md text not null default '',
  seo_title text,
  seo_description text,
  status public.post_status not null default 'draft',
  ai_assisted boolean not null default false,
  reviewed_by uuid references public.profiles(id),
  author_id uuid references public.profiles(id),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (locale, slug),
  -- Nothing gets published without a human reviewer.
  constraint published_needs_review check (status <> 'published' or reviewed_by is not null)
);

-- ---------------------------------------------------------------------------
-- Audit log
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  actor_role text,
  action text not null,
  entity text not null,
  entity_id text,
  changes jsonb,
  created_at timestamptz not null default now()
);
create index on public.audit_log (entity, entity_id);
create index on public.audit_log (created_at desc);

create or replace function public.audit_trigger() returns trigger
language plpgsql security definer set search_path = public as $$
declare rec_id text;
begin
  rec_id := coalesce((case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end) ->> 'id', null);
  insert into public.audit_log (actor_id, actor_role, action, entity, entity_id, changes)
  values (
    auth.uid(), auth.role(), lower(tg_op), tg_table_name, rec_id,
    case when tg_op = 'UPDATE' then jsonb_build_object('old', to_jsonb(old), 'new', to_jsonb(new))
         when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end
  );
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['clients', 'profiles', 'leads', 'proposals', 'contracts', 'subscriptions', 'invoices',
                           'projects', 'catalog_products', 'catalog_settings', 'automation_settings', 'expenses', 'posts', 'documents']
  loop
    execute format('create trigger %I_audit after insert or update or delete on public.%I for each row execute function public.audit_trigger()', t, t);
  end loop;
  foreach t in array array['clients', 'profiles', 'leads', 'configurator_sessions', 'proposals', 'contracts', 'subscriptions',
                           'projects', 'tasks', 'tickets', 'posts']
  loop
    execute format('create trigger %I_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['clients', 'profiles', 'leads', 'consents', 'configurator_sessions', 'proposals', 'proposal_events',
                           'bookings', 'contracts', 'subscriptions', 'invoices', 'projects', 'project_notes', 'project_milestones', 'tasks',
                           'communications', 'tickets', 'ticket_messages', 'documents', 'catalog_products', 'catalog_settings',
                           'automation_settings', 'automation_runs', 'outbox', 'expenses', 'posts', 'audit_log']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
  end loop;
end $$;

-- Staff: full access to the CRM. (Admin-only tables are restricted further below.)
do $$
declare t text;
begin
  foreach t in array array['clients', 'leads', 'consents', 'configurator_sessions', 'proposals', 'proposal_events', 'bookings',
                           'contracts', 'subscriptions', 'invoices', 'projects', 'project_notes', 'project_milestones', 'tasks', 'communications',
                           'tickets', 'ticket_messages', 'documents', 'posts', 'automation_runs']
  loop
    execute format('create policy staff_all on public.%I for all to authenticated using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
end $$;

-- Admin-only: prices, automations, finance, outbox, audit.
create policy admin_all on public.catalog_products for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.catalog_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.automation_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy staff_read on public.automation_settings for select to authenticated using (public.is_staff());
create policy admin_all on public.expenses for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.outbox for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_read on public.audit_log for select to authenticated using (public.is_admin());

-- Public read: active catalog and published posts.
create policy public_read on public.catalog_products for select to anon, authenticated using (active);
create policy public_read on public.catalog_settings for select to anon, authenticated using (true);
create policy public_read on public.posts for select to anon, authenticated using (status = 'published');

-- Profiles
create policy own_read on public.profiles for select to authenticated using (id = auth.uid() or public.is_staff());
create policy own_update on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
create policy admin_insert on public.profiles for insert to authenticated with check (public.is_admin());

-- Clients: strict separation — a client only ever sees rows bound to their own client_id.
create policy client_read on public.clients for select to authenticated using (id = public.my_client_id());
create policy client_read on public.contracts for select to authenticated using (client_id = public.my_client_id());
create policy client_read on public.subscriptions for select to authenticated using (client_id = public.my_client_id());
create policy client_read on public.invoices for select to authenticated using (client_id = public.my_client_id());
create policy client_read on public.projects for select to authenticated using (client_id = public.my_client_id());
create policy client_read on public.project_milestones for select to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.client_id = public.my_client_id()));
create policy client_read on public.proposals for select to authenticated using (client_id = public.my_client_id());
create policy client_read on public.documents for select to authenticated using (client_id = public.my_client_id());
create policy client_insert on public.documents for insert to authenticated
  with check (client_id = public.my_client_id() and uploaded_by = auth.uid() and kind in ('brief', 'asset', 'other'));
create policy client_read on public.tickets for select to authenticated using (client_id = public.my_client_id());
create policy client_insert on public.tickets for insert to authenticated
  with check (client_id = public.my_client_id() and created_by = auth.uid() and status = 'open');
create policy client_read on public.ticket_messages for select to authenticated
  using (not internal and exists (select 1 from public.tickets t where t.id = ticket_id and t.client_id = public.my_client_id()));
create policy client_insert on public.ticket_messages for insert to authenticated
  with check (not internal and author_id = auth.uid()
              and exists (select 1 from public.tickets t where t.id = ticket_id and t.client_id = public.my_client_id()));
-- Clients see communications addressed to them, never internal notes.
create policy client_read on public.communications for select to authenticated
  using (client_id = public.my_client_id() and direction <> 'internal' and channel <> 'note');


-- ---------------------------------------------------------------------------
-- Storage: private bucket, one folder per client (<client_id>/...)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('client-documents', 'client-documents', false, 26214400)
on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit)
values ('proposals', 'proposals', false, 10485760)
on conflict (id) do nothing;

create policy client_docs_read on storage.objects for select to authenticated
  using (bucket_id = 'client-documents' and ((storage.foldername(name))[1] = public.my_client_id()::text or public.is_staff()));
create policy client_docs_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'client-documents' and ((storage.foldername(name))[1] = public.my_client_id()::text or public.is_staff()));
create policy staff_docs_all on storage.objects for all to authenticated
  using (bucket_id in ('client-documents', 'proposals') and public.is_staff())
  with check (bucket_id in ('client-documents', 'proposals') and public.is_staff());
