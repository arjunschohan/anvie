-- RLS proofs (Phase 1 acceptance: "a non-admin can't read any member data").
-- Seed users: ...01 super admin, ...02 committee, ...03 volunteer, ...04 member (no staff role).
begin;
select plan(17);

-- Anonymous ----------------------------------------------------------------
set local role anon;
select throws_ok('select * from public.members', '42501', null, 'anon: cannot read members');
select throws_ok('select * from public.member_contacts', '42501', null, 'anon: cannot read contacts');
select throws_ok('select * from public.search_members(''singh'')', '42501', null, 'anon: cannot call search');
reset role;

-- Signed in, no staff role ---------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
set local role authenticated;
select is_empty('select * from public.members', 'member login: sees no members');
select is_empty('select * from public.member_contacts', 'member login: sees no contacts');
select is_empty('select * from public.addresses', 'member login: sees no addresses');
select is_empty('select * from public.businesses', 'member login: sees no businesses (Phase 1)');
select is_empty('select * from public.search_members(''singh'')', 'member login: search returns nothing');
select throws_ok(
  $$ insert into public.user_roles (user_id, role) values ('10000000-0000-4000-8000-000000000004', 'super_admin') $$,
  '42501', null, 'member login: cannot make themselves an admin');
select throws_ok(
  $$ select public.merge_members('10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002') $$,
  '42501', null, 'member login: cannot merge');
reset role;

-- Volunteer --------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
set local role authenticated;
select isnt_empty('select * from public.members', 'volunteer: reads members');
select is_empty('select * from public.member_notes', 'volunteer: cannot read internal notes');
select is_empty('select * from public.audit_log', 'volunteer: cannot read the audit log');
select throws_ok(
  $$ update public.members set deleted_at = now() where import_key = 'FAKE-M-001' $$,
  '42501', null, 'volunteer: cannot delete (soft delete) a member');
delete from public.members where import_key = 'FAKE-M-002';
update public.members set full_name_en = 'Ugam Singh Deora (edited)' where import_key = 'FAKE-M-005';
reset role;

select ok(exists (select 1 from public.members where import_key = 'FAKE-M-002'),
  'volunteer: hard delete removes nothing');
select is(
  (select count(*) from public.audit_log
    where table_name = 'members' and action = 'UPDATE'
      and actor_id = '10000000-0000-4000-8000-000000000003'
      and 'full_name_en' = any (changed_fields)
      and new_values ->> 'full_name_en' = 'Ugam Singh Deora (edited)'),
  1::bigint, 'audit: the volunteer''s edit is logged with who and what');

-- Committee ------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
set local role authenticated;
select isnt_empty('select * from public.member_notes', 'committee: reads internal notes');
reset role;

select * from finish();
rollback;
