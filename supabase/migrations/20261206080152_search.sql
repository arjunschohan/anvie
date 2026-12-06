-- Phase 1 · Member search: spelling-tolerant name keys + trigram fuzzy match.
--
-- name_key() turns each word into a "sound-alike" key so common Indian
-- spelling variants collapse to the same key, e.g.
--   Bhawar / Bhanwar -> bavad     Chohan / Chouhan / Chauhan -> coan
--   Rathod / Rathore -> ratod     Mahavir / Mahaveer -> mavid   Singhji -> sig
-- The SAME function builds the stored keys and the query keys, so the rules
-- only need to be consistent, not linguistically perfect. Tests:
-- supabase/tests/database/20_search.test.sql

create or replace function public.name_key(input text)
returns text
language plpgsql
stable
strict
set search_path = ''
as $$
declare
  s   text;
  w   text;
  out text[] := '{}'::text[];
begin
  s := lower(extensions.unaccent('extensions.unaccent'::regdictionary, input));
  s := replace(s, 'singhji', 'singh');
  s := regexp_replace(s, '[^a-z]+', ' ', 'g');
  foreach w in array regexp_split_to_array(trim(s), ' ') loop
    continue when length(w) < 2
      or w in ('ji', 'shri', 'sri', 'shree', 'smt', 'shrimati', 'mr', 'mrs', 'ms', 'dr', 'kumari', 'ku', 'late', 'so', 'do', 'wo');
    w := replace(w, 'ch', '#');
    w := replace(w, 'c', 'k');
    w := replace(w, '#', 'c');
    w := replace(w, 'q', 'k');
    w := replace(w, 'z', 'j');
    w := replace(w, 'x', 'ks');
    w := replace(w, 'ph', 'f');
    w := replace(w, 'sh', 's');
    w := replace(w, 'th', 't');
    w := replace(w, 'dh', 'd');
    w := replace(w, 'bh', 'b');
    w := replace(w, 'kh', 'k');
    w := replace(w, 'gh', 'g');
    w := replace(w, 'jh', 'j');
    w := replace(w, 'w', 'v');
    w := replace(w, 'y', 'i');
    w := replace(w, 'ee', 'i');
    w := replace(w, 'oo', 'u');
    w := replace(w, 'ou', 'o');
    w := replace(w, 'au', 'o');
    w := regexp_replace(w, 'n([^aeiou])', '\1', 'g');   -- nasal n before a consonant: Bhanwar ~ Bhawar
    w := regexp_replace(w, '([aeiou])h', '\1', 'g');    -- silent h after a vowel: Chohan ~ Choan
    w := regexp_replace(w, '(.)\1+', '\1', 'g');        -- double letters
    w := regexp_replace(w, '[ae]$', '');                -- trailing a/e: Rathore ~ Rathor
    w := regexp_replace(w, 'r$', 'd');                  -- final r/d: Rathor ~ Rathod
    if length(w) > 0 then
      out := out || w;
    end if;
  end loop;
  return array_to_string(out, ' ');
end;
$$;

-- Plain lower-case text for substring search (partial words, Hindi script).
create or replace function public.search_text_of(input text)
returns text language sql stable set search_path = '' as $$
  select lower(regexp_replace(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(input, '')), '\s+', ' ', 'g'))
$$;

-- Builds search_text / search_key for a member from the member row plus
-- gotra, village and firm names.
create or replace function public.members_build_search()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  extra text;
begin
  select concat_ws(' ',
           (select g.name_en || ' ' || coalesce(g.name_hi, '') from public.gotras g where g.id = new.gotra_id),
           (select v.name_en || ' ' || coalesce(v.name_hi, '') from public.villages v where v.id = new.native_village_id),
           (select string_agg(b.name, ' ')
              from public.business_owners bo join public.businesses b on b.id = bo.business_id
             where bo.member_id = new.id and b.deleted_at is null))
    into extra;

  new.search_text := public.search_text_of(concat_ws(' ',
    new.member_code, array_to_string(new.rrs_numbers, ' '),
    new.full_name_en, new.full_name_hi, new.father_or_husband_name_en, new.father_or_husband_name_hi,
    new.gotra_raw, new.native_village_raw, extra));
  new.search_key := public.name_key(concat_ws(' ',
    new.full_name_en, new.father_or_husband_name_en, new.gotra_raw, new.native_village_raw, extra));
  return new;
end;
$$;

create trigger members_build_search
  before insert or update on public.members
  for each row execute function public.members_build_search();

create index members_search_key_trgm on public.members using gin (search_key extensions.gin_trgm_ops);
create index members_search_text_trgm on public.members using gin (search_text extensions.gin_trgm_ops);

-- Re-build keys when linked names change (firm added/renamed, gotra renamed...).
create or replace function public.refresh_member_search(p_member_ids uuid[])
returns void language sql security definer set search_path = '' as $$
  update public.members set search_key = null where id = any (p_member_ids);
$$;
revoke execute on function public.refresh_member_search(uuid[]) from public, anon, authenticated;

create or replace function public.business_owners_refresh_search()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.refresh_member_search(array_remove(array[
    case when tg_op <> 'INSERT' then old.member_id end,
    case when tg_op <> 'DELETE' then new.member_id end], null));
  return null;
end;
$$;
create trigger business_owners_refresh_search after insert or update or delete on public.business_owners
  for each row execute function public.business_owners_refresh_search();

create or replace function public.businesses_refresh_search()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.name is distinct from old.name or new.deleted_at is distinct from old.deleted_at then
    perform public.refresh_member_search(array(select member_id from public.business_owners where business_id = new.id));
  end if;
  return null;
end;
$$;
create trigger businesses_refresh_search after update on public.businesses
  for each row execute function public.businesses_refresh_search();

create or replace function public.reference_refresh_search()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.name_en is distinct from old.name_en or new.name_hi is distinct from old.name_hi then
    if tg_table_name = 'gotras' then
      perform public.refresh_member_search(array(select id from public.members where gotra_id = new.id));
    else
      perform public.refresh_member_search(array(select id from public.members where native_village_id = new.id));
    end if;
  end if;
  return null;
end;
$$;
create trigger gotras_refresh_search after update on public.gotras
  for each row execute function public.reference_refresh_search();
create trigger villages_refresh_search after update on public.villages
  for each row execute function public.reference_refresh_search();

-- ---------------------------------------------------------------------------
-- search_members(): RLS applies (security invoker), so it returns nothing to
-- people who may not read members. Every word of the query must match:
--   * 4+ digits   -> end of any phone number
--   * other words -> name key prefix, plain substring, or fuzzy key match
-- Returns ids in rank order plus the total count for paging.
-- ---------------------------------------------------------------------------
create or replace function public.search_members(
  p_query           text default null,
  p_gotra_id        uuid default null,
  p_village_id      uuid default null,
  p_district        text default null,
  p_area_id         uuid default null,
  p_occupation      text default null,
  p_category_id     uuid default null,
  p_status          text default null,
  p_include_deleted boolean default false,
  p_limit           int default 25,
  p_offset          int default 0
)
returns table (member_id uuid, score real, total_count bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  with terms as (
    select t as raw, public.name_key(t) as k
    from unnest(regexp_split_to_array(public.search_text_of(trim(coalesce(p_query, ''))), '\s+')) t
    where t <> ''
  ),
  matched as (
    select m.id, m.full_name_en,
      coalesce((
        select sum(case
                 when t.raw ~ '^[0-9]+$' then 1
                 else greatest(extensions.word_similarity(t.k, m.search_key),
                               case when m.search_text like '%' || t.raw || '%' then 1 else 0 end)
               end)
        from terms t), 0)::real as score
    from public.members m
    where (p_include_deleted or m.deleted_at is null)
      and m.merged_into_id is null
      and (p_gotra_id is null or m.gotra_id = p_gotra_id)
      and (p_village_id is null or m.native_village_id = p_village_id)
      and (p_district is null or exists (select 1 from public.villages v
                                         where v.id = m.native_village_id and lower(v.district) = lower(p_district)))
      and (p_area_id is null or exists (select 1 from public.addresses a where a.member_id = m.id and a.area_id = p_area_id)
                             or exists (select 1 from public.business_owners bo join public.addresses a on a.business_id = bo.business_id
                                        where bo.member_id = m.id and a.area_id = p_area_id))
      and (p_occupation is null or m.occupation_type = p_occupation)
      and (p_category_id is null or exists (select 1 from public.business_owners bo join public.businesses b on b.id = bo.business_id
                                            where bo.member_id = m.id and b.category_id = p_category_id))
      and (p_status is null or m.membership_status = p_status)
      and not exists (
        select 1 from terms t
        where not (
          case
            when t.raw ~ '^[0-9]{4,}$' then exists (
              select 1 from public.member_contacts c where c.member_id = m.id and c.digits like '%' || t.raw)
            when t.raw ~ '^[0-9]+$' then m.search_text like '%' || t.raw || '%'
            else m.search_text like '%' || t.raw || '%'
              or (t.k <> '' and m.search_key ~ ('(^| )' || t.k))
              or (length(t.k) >= 3 and extensions.word_similarity(t.k, m.search_key) >= 0.6)
          end))
  )
  select id, score, count(*) over () as total_count
  from matched
  order by score desc, full_name_en
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
$$;
