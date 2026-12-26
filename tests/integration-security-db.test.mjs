import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'

test('security migrations enforce pairing, quotas, grant isolation, and transactional token state', async (t) => {
  const db = new PGlite()
  t.after(() => db.close())
  await db.exec(`
    create schema auth;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql as 'select null::uuid';
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create table public.search_logs (created_at timestamptz not null default now());
    grant select, insert on public.search_logs to anon, authenticated;
    insert into public.search_logs values (now() - interval '31 days'), (now());
  `)
  const migrations = new URL('../supabase/migrations/', import.meta.url)
  for (const file of (await readdir(migrations)).filter((name) => name.endsWith('.sql')).sort()) {
    try {
      const source = await readFile(new URL(file, migrations), 'utf8')
      // PGlite provides gen_random_uuid in core.
      await db.exec(source.replace(/^create extension if not exists pgcrypto;\s*/i, ''))
    } catch (error) {
      throw new Error(`Migration ${file} failed`, { cause: error })
    }
  }

  const user = randomUUID()
  await db.query('insert into auth.users (id) values ($1)', [user])
  const scalar = async (sql, params = []) => (await db.query(sql, params)).rows[0]?.result
  assert.equal(await scalar("select has_function_privilege('anon','public.issue_device_pairing(text,text,text,text,text,integer)','execute') as result"), false)
  assert.equal(await scalar("select has_table_privilege('authenticated','public.search_logs','select') as result"), false)

  await db.exec('set role service_role')
  const issue = "select public.issue_device_pairing($1,$2,'vscode','Client','synthetic',1) as result"
  assert.equal(await scalar(issue, ['poll-hash', 'browser-hash']), true)
  assert.equal(await scalar(issue, ['other-poll', 'other-browser']), false)
  await assert.rejects(db.query("select * from public.approve_device_pairing('browser-hash',$1,'chrome')", [user]), /invalid_device_code/)
  const approved = await db.query("select * from public.approve_device_pairing('browser-hash',$1,'vscode')", [user])
  assert.equal(approved.rows[0].product_id, 'vscode')
  await assert.rejects(db.exec("select * from public.consume_device_code('browser-hash','session-hash',now() + interval '1 day')"), /invalid_device_code/)
  await db.exec("select * from public.consume_device_code('poll-hash','session-hash',now() + interval '1 day')")
  await assert.rejects(db.exec("select * from public.consume_device_code('poll-hash','second-session',now() + interval '1 day')"), /consumed_device_code/)
  assert.equal(await scalar("select public.take_search_request('client-hash',1) as result"), true)
  assert.equal(await scalar("select public.take_search_request('client-hash',1) as result"), false)
  await db.exec('reset role')

  const canva = await db.query("select * from public.claim_product_entitlement($1,'canva')", [user])
  const entitlement = canva.rows[0].entitlement_id
  const codes = [randomUUID(), randomUUID()]
  for (const [index, code] of codes.entries()) {
    await db.query(`
      insert into public.oauth_authorization_codes
        (id, code_hash, client_id, user_id, product, entitlement_id, redirect_uri, scope, code_challenge, expires_at)
      values ($1,$2,'client',$3,'canva',$4,'https://example.com',array['icons:read'],'synthetic',now() + interval '1 minute')
    `, [code, `code-hash-${index}`, user, entitlement])
  }
  await db.exec('set role service_role')
  const exchange = `select public.exchange_canva_tokens('client',$1,$2,array[]::text[],$3,$4,
    now() + interval '1 day',now() + interval '1 hour') as result`
  assert.equal(await scalar(exchange, [codes[0], null, 'refresh-a', 'access-a']), 'icons:read')
  await assert.rejects(scalar(exchange, [codes[1], null, 'refresh-b', 'access-a']), /duplicate key/)
  // The failed second insert must leave the authorization code available.
  assert.equal(await scalar(exchange, [codes[1], null, 'refresh-b', 'access-b']), 'icons:read')
  assert.equal(await scalar(exchange, [null, 'refresh-a', 'refresh-a2', 'access-a2']), 'icons:read')
  assert.equal(await scalar(exchange, [null, 'refresh-a', 'refresh-a3', 'access-a3']), 'invalid_grant')
  assert.equal(await scalar("select revoked_at is not null as result from public.oauth_access_tokens where token_hash = 'access-a2'"), true)
  assert.equal(await scalar("select revoked_at is null as result from public.oauth_access_tokens where token_hash = 'access-b'"), true)
  await db.exec("select public.revoke_canva_grant('client','refresh-b')")
  assert.equal(await scalar("select revoked_at is not null as result from public.oauth_access_tokens where token_hash = 'access-b'"), true)
  await db.exec('reset role')

  await db.exec('select public.prune_integration_data()')
  assert.equal(await scalar('select count(*)::integer as result from public.search_logs'), 1)
})
