insert into public.products (id, name, founder_limit)
values ('google-slides', 'IconSearch for Google Slides', 2147483647)
on conflict (id) do update
set name = excluded.name,
    founder_limit = excluded.founder_limit,
    updated_at = now();
