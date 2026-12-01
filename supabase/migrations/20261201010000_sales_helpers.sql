-- Sales engine helpers: atomic proposal numbering and the index used by the public rate limiter.
create or replace function public.next_proposal_number() returns text
language sql security definer set search_path = public as $$
  select 'STD-' || to_char(now() at time zone 'Europe/Madrid', 'YYYY') || '-' || lpad(nextval('public.proposal_number_seq')::text, 4, '0')
$$;
revoke all on function public.next_proposal_number() from public, anon, authenticated;
grant execute on function public.next_proposal_number() to service_role;
create index if not exists consents_ip_hash_created_idx on public.consents (ip_hash, created_at desc);
