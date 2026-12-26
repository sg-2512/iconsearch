alter table public.oauth_refresh_tokens add column if not exists family_id uuid;

with recursive families as (
  select id, id as family_id from public.oauth_refresh_tokens where parent_token_id is null
  union all
  select child.id, families.family_id
  from public.oauth_refresh_tokens child join families on child.parent_token_id = families.id
)
update public.oauth_refresh_tokens token set family_id = families.family_id
from families where token.id = families.id and token.family_id is null;

update public.oauth_refresh_tokens set family_id = id where family_id is null;
alter table public.oauth_refresh_tokens alter column family_id set not null;
create index if not exists oauth_refresh_tokens_family_idx on public.oauth_refresh_tokens(family_id);

-- Supports token writes from the previous application version during rollout.
create or replace function public.assign_canva_token_family()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.family_id is null then
    select family_id into new.family_id from public.oauth_refresh_tokens where id = new.parent_token_id;
    new.family_id := coalesce(new.family_id, new.id);
  end if;
  return new;
end;
$$;
drop trigger if exists oauth_refresh_tokens_assign_family on public.oauth_refresh_tokens;
create trigger oauth_refresh_tokens_assign_family before insert on public.oauth_refresh_tokens
for each row execute function public.assign_canva_token_family();
revoke execute on function public.assign_canva_token_family() from public, anon, authenticated;

create or replace function public.revoke_canva_token_family(p_family_id uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.oauth_access_tokens a set revoked_at = now()
  from public.oauth_refresh_tokens r
  where a.refresh_token_id = r.id and r.family_id = p_family_id and a.revoked_at is null;
  update public.oauth_refresh_tokens set revoked_at = now()
  where family_id = p_family_id and revoked_at is null;
$$;

create or replace function public.exchange_canva_tokens(
  p_client_id text, p_code_id uuid, p_previous_hash text, p_requested_scope text[],
  p_refresh_hash text, p_access_hash text, p_refresh_expires_at timestamptz, p_access_expires_at timestamptz
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  auth_code public.oauth_authorization_codes%rowtype;
  previous public.oauth_refresh_tokens%rowtype;
  next_refresh public.oauth_refresh_tokens%rowtype;
  granted_scope text[];
begin
  if p_code_id is not null and p_previous_hash is null then
    select * into auth_code from public.oauth_authorization_codes
    where id = p_code_id and client_id = p_client_id and consumed_at is null and expires_at > now()
    for update;
    if not found then return 'invalid_grant'; end if;
    next_refresh.user_id := auth_code.user_id;
    next_refresh.product := auth_code.product;
    next_refresh.entitlement_id := auth_code.entitlement_id;
    next_refresh.family_id := gen_random_uuid();
    granted_scope := auth_code.scope;
  elsif p_code_id is null and p_previous_hash is not null then
    select * into previous from public.oauth_refresh_tokens
    where token_hash = p_previous_hash and client_id = p_client_id;
    if not found then return 'invalid_grant'; end if;
    perform pg_advisory_xact_lock(hashtextextended(previous.family_id::text, 1));
    select * into previous from public.oauth_refresh_tokens
    where token_hash = p_previous_hash and client_id = p_client_id
    for update;
    if not found or previous.expires_at <= now() then return 'invalid_grant'; end if;
    if previous.revoked_at is not null or previous.rotated_at is not null then
      perform public.revoke_canva_token_family(previous.family_id);
      return 'invalid_grant';
    end if;
    next_refresh.user_id := previous.user_id;
    next_refresh.product := previous.product;
    next_refresh.entitlement_id := previous.entitlement_id;
    next_refresh.family_id := previous.family_id;
    next_refresh.parent_token_id := previous.id;
    granted_scope := previous.scope;
  else
    return 'invalid_grant';
  end if;

  perform 1 from public.entitlements
  where id = next_refresh.entitlement_id and user_id = next_refresh.user_id
    and product = next_refresh.product and status = 'active' and (expires_at is null or expires_at > now())
  for share;
  if not found then
    if previous.id is not null then perform public.revoke_canva_token_family(previous.family_id); end if;
    return 'invalid_grant';
  end if;

  if cardinality(p_requested_scope) > 0 then
    if not p_requested_scope <@ granted_scope then return 'invalid_scope'; end if;
    granted_scope := p_requested_scope;
  end if;
  if not ('icons:read' = any(granted_scope)) then return 'invalid_scope'; end if;

  if previous.id is not null then
    update public.oauth_refresh_tokens set rotated_at = now() where id = previous.id;
    update public.oauth_access_tokens set revoked_at = now()
    where refresh_token_id = previous.id and revoked_at is null;
  else
    update public.oauth_authorization_codes set consumed_at = now() where id = auth_code.id;
  end if;

  insert into public.oauth_refresh_tokens
    (token_hash, client_id, user_id, product, entitlement_id, scope, expires_at, parent_token_id, family_id)
  values
    (p_refresh_hash, p_client_id, next_refresh.user_id, next_refresh.product, next_refresh.entitlement_id,
     granted_scope, p_refresh_expires_at, next_refresh.parent_token_id, next_refresh.family_id)
  returning id into next_refresh.id;
  insert into public.oauth_access_tokens
    (token_hash, refresh_token_id, client_id, user_id, product, entitlement_id, scope, expires_at)
  values
    (p_access_hash, next_refresh.id, p_client_id, next_refresh.user_id, next_refresh.product,
     next_refresh.entitlement_id, granted_scope, p_access_expires_at);

  return array_to_string(granted_scope, ' ');
end;
$$;

create or replace function public.revoke_canva_grant(p_client_id text, p_token_hash text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  target_family uuid;
begin
  select r.family_id into target_family
  from public.oauth_refresh_tokens r
  where r.client_id = p_client_id and r.token_hash = p_token_hash;
  if not found then
    select r.family_id into target_family
    from public.oauth_access_tokens a join public.oauth_refresh_tokens r on a.refresh_token_id = r.id
    where a.client_id = p_client_id and a.token_hash = p_token_hash;
  end if;
  if target_family is not null then
    perform pg_advisory_xact_lock(hashtextextended(target_family::text, 1));
    perform public.revoke_canva_token_family(target_family);
  end if;
end;
$$;

revoke execute on function public.revoke_canva_token_family(uuid) from public, anon, authenticated;
revoke execute on function public.exchange_canva_tokens(text, uuid, text, text[], text, text, timestamptz, timestamptz) from public, anon, authenticated;
revoke execute on function public.revoke_canva_grant(text, text) from public, anon, authenticated;
grant execute on function public.revoke_canva_token_family(uuid) to service_role;
grant execute on function public.exchange_canva_tokens(text, uuid, text, text[], text, text, timestamptz, timestamptz) to service_role;
grant execute on function public.revoke_canva_grant(text, text) to service_role;
