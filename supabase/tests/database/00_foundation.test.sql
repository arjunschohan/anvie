-- pgTAP tests. Run with: pnpm test:db  (needs `pnpm db:start` first)
begin;
select plan(6);

select has_table('public', 'app_settings', 'app_settings exists');

select ok(
  (select relrowsecurity from pg_class where oid = 'public.app_settings'::regclass),
  'RLS is enabled on app_settings'
);

-- Rules 1 & 2: every table in public must have RLS enabled.
select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity $$,
  'every table in public has RLS enabled'
);

select is(
  (select value from public.app_settings where key = 'annual_fee_inr'),
  '5100'::jsonb,
  'annual fee is stored as a setting, not a constant'
);

set local role anon;
select throws_ok(
  'select * from public.app_settings',
  '42501',
  null,
  'anonymous visitors cannot read app_settings'
);
reset role;

set local role authenticated;
select throws_ok(
  'select * from public.app_settings',
  '42501',
  null,
  'signed-in users cannot read app_settings until Phase 1 policies exist'
);
reset role;

select * from finish();
rollback;
