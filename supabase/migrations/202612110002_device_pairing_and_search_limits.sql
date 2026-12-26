insert into public.products (id, name, founder_limit)
values ('obsidian', 'IconSearch for Obsidian', 2147483647)
on conflict (id) do nothing;

create or replace function public.issue_device_pairing(
  p_device_code_hash text, p_browser_code_hash text, p_product text,
  p_client_name text, p_fingerprint text, p_limit integer
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_fingerprint, 0));
  if (
    select count(*) from public.device_codes
    where request_fingerprint = p_fingerprint and created_at >= now() - interval '10 minutes'
  ) >= p_limit then
    return false;
  end if;

  insert into public.device_codes (code_hash, browser_code_hash, product, client_name, request_fingerprint, expires_at)
  values (p_device_code_hash, p_browser_code_hash, p_product, p_client_name, p_fingerprint, now() + interval '10 minutes');
  return true;
end;
$$;

create or replace function public.approve_device_pairing(
  p_browser_code_hash text, p_user_id uuid, p_product text
)
returns table (
  product_id text, entitlement_id uuid, entitlement_tier text, entitlement_status text,
  entitlement_founder_number integer, entitlement_expires_at timestamptz
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  pairing public.device_codes%rowtype;
begin
  select * into pairing from public.device_codes
  where browser_code_hash = p_browser_code_hash and product = p_product
  for update;

  if not found then raise exception 'invalid_device_code'; end if;
  if pairing.expires_at <= now() then raise exception 'expired_device_code'; end if;
  if pairing.consumed_at is not null then raise exception 'consumed_device_code'; end if;
  if pairing.approved_by is not null and pairing.approved_by <> p_user_id then
    raise exception 'device_code_already_approved';
  end if;

  return query select * from public.approve_device_code(pairing.code_hash, p_user_id);
end;
$$;

create table if not exists public.search_rate_buckets (
  fingerprint text primary key,
  request_count integer not null,
  expires_at timestamptz not null
);
alter table public.search_rate_buckets enable row level security;
revoke all on public.search_rate_buckets from public, anon, authenticated;
grant select, insert, update, delete on public.search_rate_buckets to service_role;

create or replace function public.take_search_request(p_fingerprint text, p_limit integer)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  allowed boolean;
begin
  insert into public.search_rate_buckets as bucket (fingerprint, request_count, expires_at)
  values (p_fingerprint, 1, now() + interval '1 minute')
  on conflict (fingerprint) do update set
    request_count = case when bucket.expires_at <= now() then 1 else bucket.request_count + 1 end,
    expires_at = case when bucket.expires_at <= now() then now() + interval '1 minute' else bucket.expires_at end
  where bucket.expires_at <= now() or bucket.request_count < p_limit
  returning true into allowed;

  return coalesce(allowed, false);
end;
$$;

revoke execute on function public.issue_device_pairing(text, text, text, text, text, integer) from public, anon, authenticated;
revoke execute on function public.approve_device_pairing(text, uuid, text) from public, anon, authenticated;
revoke execute on function public.take_search_request(text, integer) from public, anon, authenticated;
grant execute on function public.issue_device_pairing(text, text, text, text, text, integer) to service_role;
grant execute on function public.approve_device_pairing(text, uuid, text) to service_role;
grant execute on function public.take_search_request(text, integer) to service_role;

revoke execute on function public.claim_product_entitlement(uuid, text) from anon, authenticated;
revoke execute on function public.approve_device_code(text, uuid) from anon, authenticated;
revoke execute on function public.consume_device_code(text, text, timestamptz) from anon, authenticated;
revoke execute on function public.approve_webflow_user_code(text, uuid) from anon, authenticated;
