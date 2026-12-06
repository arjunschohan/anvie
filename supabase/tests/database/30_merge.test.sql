-- Duplicate merge (Phase 1 acceptance: "merging two duplicates keeps both RRS numbers").
begin;
select plan(10);

select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
set local role authenticated;
select lives_ok(
  $$ select public.merge_members(
       (select id from public.members where import_key = 'FAKE-DUP-A'),
       (select id from public.members where import_key = 'FAKE-DUP-B'),
       '{"father_or_husband_name_en": "drop"}') $$,
  'volunteer can merge two duplicates');
reset role;

select is((select rrs_numbers from public.members where import_key = 'FAKE-DUP-A'), array['201', '414'],
  'kept record has BOTH RRS numbers');
select is((select source_entry_ids from public.members where import_key = 'FAKE-DUP-A'), array['FAKE-AL-136', 'FAKE-ID-005'],
  'kept record has BOTH source entry ids');
select is((select father_or_husband_name_en from public.members where import_key = 'FAKE-DUP-A'), 'Dalpat Singhji',
  'chosen field taken from the duplicate');
select is((select full_name_en from public.members where import_key = 'FAKE-DUP-A'), 'Bhanwar Singh Rathore',
  'other fields kept from the kept record');
select ok((select deleted_at is not null and merged_into_id = (select id from public.members where import_key = 'FAKE-DUP-A')
           from public.members where import_key = 'FAKE-DUP-B'),
  'duplicate is soft-deleted and points at the kept record');
select is((select count(*) from public.member_contacts c join public.members m on m.id = c.member_id
           where m.import_key = 'FAKE-DUP-A'), 2::bigint,
  'contacts moved, the repeated number not doubled');
select is((select count(*) from public.member_notes n join public.members m on m.id = n.member_id
           where m.import_key = 'FAKE-DUP-A'), 1::bigint, 'notes moved to the kept record');
select is((select status from public.duplicate_candidates
           where member_a_id = (select id from public.members where import_key = 'FAKE-DUP-A')), 'same',
  'duplicate candidate marked "same"');
select is((select count(*) from public.audit_log where action = 'MERGE'
           and actor_id = '10000000-0000-4000-8000-000000000003'), 1::bigint, 'merge is in the audit log');

select * from finish();
rollback;
