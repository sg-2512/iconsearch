do $$
declare
  log_table text;
begin
  foreach log_table in array array['search_logs', 'export_logs'] loop
    if to_regclass('public.' || log_table) is not null then
      execute format('alter table public.%I enable row level security', log_table);
      execute format('revoke all on table public.%I from public, anon, authenticated', log_table);
    end if;
  end loop;
end;
$$;

create or replace function public.prune_integration_data()
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  log_table text;
begin
  delete from public.search_rate_buckets where expires_at < now() - interval '1 day';
  delete from public.device_codes where expires_at < now() - interval '30 days';

  foreach log_table in array array['search_logs', 'export_logs'] loop
    if exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = log_table and column_name = 'created_at'
        and data_type in ('timestamp with time zone', 'timestamp without time zone')
    ) then
      execute format('delete from public.%I where created_at < now() - interval ''30 days''', log_table);
    end if;
  end loop;
end;
$$;

revoke execute on function public.prune_integration_data() from public, anon, authenticated;
grant execute on function public.prune_integration_data() to service_role;
