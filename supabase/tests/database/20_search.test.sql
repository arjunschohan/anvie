-- Spelling-tolerant search (Phase 1 acceptance: "Bhawar" finds "Bhanwar").
begin;
select plan(15);

select is(public.name_key('Bhawar'), public.name_key('Bhanwar'), 'key: Bhawar = Bhanwar');
select is(public.name_key('Chohan'), public.name_key('Chouhan'), 'key: Chohan = Chouhan');
select is(public.name_key('Chauhan'), public.name_key('Chouhan'), 'key: Chauhan = Chouhan');
select is(public.name_key('Rathod'), public.name_key('Rathore'), 'key: Rathod = Rathore');
select is(public.name_key('Mahaveer'), public.name_key('Mahavir'), 'key: Mahaveer = Mahavir');
select is(public.name_key('Dalpat Singhji'), public.name_key('Dalpat Singh'), 'key: Singhji = Singh');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
set local role authenticated;

select ok(
  exists (select 1 from public.search_members('Bhawar') s join public.members m on m.id = s.member_id
          where m.full_name_en = 'Bhanwar Singh Rathore'),
  'search "Bhawar" finds "Bhanwar Singh Rathore"');
select ok(
  exists (select 1 from public.search_members('bhanwar rathod') s join public.members m on m.id = s.member_id
          where m.full_name_en = 'Bhawar Singh Rathod'),
  'search "bhanwar rathod" finds "Bhawar Singh Rathod"');
select ok(
  exists (select 1 from public.search_members('chohan') s join public.members m on m.id = s.member_id
          where m.gotra_raw = 'Chouhan'),
  'search "chohan" finds Chouhan members');
select ok(
  exists (select 1 from public.search_members('99002') s join public.members m on m.id = s.member_id
          where m.import_key = 'FAKE-DUP-B'),
  'search by last digits of a phone number');
select ok(
  exists (select 1 from public.search_members('mahavir electricals') s join public.members m on m.id = s.member_id),
  'search by firm name with a spelling variant (Mahaveer)');
select ok(
  not exists (select 1 from public.search_members(null, p_gotra_id => (select id from public.gotras where name_en = 'Bhati')) s
              join public.members m on m.id = s.member_id
              where m.gotra_id is distinct from (select id from public.gotras where name_en = 'Bhati')),
  'gotra filter returns only that gotra');

select is_empty(
  $$ select 1 from public.search_members('Bhawar') s join public.members m on m.id = s.member_id
     where m.full_name_en like '%Parmar%' $$,
  'Bhawar does not match unrelated words (Pindwara)');
select isnt_empty(
  $$ select 1 from public.search_members('Chuhan') s join public.members m on m.id = s.member_id
     where m.full_name_en like '%Chouhan%' $$,
  'Chuhan finds Chouhan (same consonants)');
select isnt_empty(
  $$ select 1 from public.search_members('Pushpender') s join public.members m on m.id = s.member_id
     where m.full_name_en like 'Pushpendra%' $$,
  'Pushpender finds Pushpendra');

reset role;
select * from finish();
rollback;
