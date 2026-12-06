-- pgTAP tests. Run with: pnpm test:db  (needs `pnpm db:start` and `pnpm db:reset` first)
begin;
select plan(7);

select has_table('public', 'app_settings', 'app_settings exists');

-- Rules 1 & 2: every table in public must have RLS enabled.
select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity $$,
  'every table in public has RLS enabled'
);

-- Rule 2: anonymous visitors have no privileges on any table in Phase 1.
select is_empty(
  $$ select table_name, privilege_type from information_schema.role_table_grants
     where grantee = 'anon' and table_schema = 'public' $$,
  'anon has no table privileges in public'
);

select is(
  (select value from public.app_settings where key = 'annual_fee_inr'),
  '5100'::jsonb,
  'annual fee is stored as a setting, not a constant'
);

set local role anon;
select throws_ok('select * from public.app_settings', '42501', null, 'anonymous visitors cannot read settings');
reset role;

-- A signed-in user without a staff role sees no settings.
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
set local role authenticated;
select is_empty('select * from public.app_settings', 'plain signed-in users cannot read settings');
reset role;

select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
set local role authenticated;
select isnt_empty('select * from public.app_settings', 'staff can read settings');
reset role;

select * from finish();
rollback;
