-- Consent / verification guards and private photo storage (rules 3 and 8).
begin;
select plan(12);

select is((select public from storage.buckets where id = 'member-photos'), false, 'member-photos bucket is private');

insert into storage.objects (bucket_id, name) values ('member-photos', 'test/fake.jpg');

-- Volunteer: may edit data, may not grant consent or committee verification.
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
set local role authenticated;
select lives_ok(
  $$ update public.members set occupation_type = 'job' where import_key = 'FAKE-M-001' $$,
  'volunteer: can edit ordinary fields');
select throws_ok(
  $$ update public.members set directory_consent = 'given' where import_key = 'FAKE-M-001' $$,
  '42501', null, 'volunteer: cannot change consent');
select throws_ok(
  $$ update public.members set verification_status = 'committee-verified' where import_key = 'FAKE-M-001' $$,
  '42501', null, 'volunteer: cannot mark committee-verified');
select lives_ok(
  $$ update public.members set verification_status = 'member-confirmed' where import_key = 'FAKE-M-001' $$,
  'volunteer: can record member-confirmed');
select throws_ok(
  $$ insert into public.consents (member_id, consent_type, given, method, note)
     select id, 'directory_listing', true, 'offline', 'test' from public.members where import_key = 'FAKE-M-001' $$,
  '42501', null, 'volunteer: cannot record a consent');
select isnt_empty($$ select 1 from storage.objects where bucket_id = 'member-photos' $$, 'volunteer: can see photo objects');
reset role;

-- Member login: no photos.
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
set local role authenticated;
select is_empty($$ select 1 from storage.objects where bucket_id = 'member-photos' $$, 'member login: sees no photos');
select is_empty($$ select * from public.audit_actor_emails(array['10000000-0000-4000-8000-000000000001'::uuid]) $$,
  'member login: cannot look up staff emails');
reset role;

-- Committee: may do both.
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
set local role authenticated;
select lives_ok(
  $$ update public.members set directory_consent = 'offline' where import_key = 'FAKE-M-001' $$,
  'committee: can record consent');
select lives_ok(
  $$ update public.members set verification_status = 'committee-verified' where import_key = 'FAKE-M-001' $$,
  'committee: can mark committee-verified');
reset role;

select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;
select is((select email from public.audit_actor_emails(array['10000000-0000-4000-8000-000000000002'::uuid])),
  'committee@example.test', 'super admin: sees who made a change');
reset role;

select * from finish();
rollback;
