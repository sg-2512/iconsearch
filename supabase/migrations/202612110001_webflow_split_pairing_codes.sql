alter table public.device_codes add column if not exists browser_code_hash text;

create unique index if not exists device_codes_browser_code_hash_idx
  on public.device_codes (browser_code_hash) where browser_code_hash is not null;

create or replace function public.approve_webflow_user_code(
  p_browser_code_hash text,
  p_user_id uuid
)
returns table (
  product_id text,
  entitlement_id uuid,
  entitlement_tier text,
  entitlement_status text,
  entitlement_founder_number integer,
  entitlement_expires_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  pairing public.device_codes%rowtype;
begin
  select * into pairing
  from public.device_codes
  where browser_code_hash = p_browser_code_hash and product = 'webflow'
  for update;

  if not found then raise exception 'invalid_device_code'; end if;
  if pairing.expires_at <= now() then raise exception 'expired_device_code'; end if;
  if pairing.approved_at is not null or pairing.consumed_at is not null then
    raise exception 'consumed_device_code';
  end if;

  return query select * from public.approve_device_code(pairing.code_hash, p_user_id);
end;
$$;

revoke all on function public.approve_webflow_user_code(text, uuid) from public;
grant execute on function public.approve_webflow_user_code(text, uuid) to service_role;
