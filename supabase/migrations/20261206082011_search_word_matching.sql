-- Phase 1 · Search tuning: fuzzy matching is now done word by word.
--
-- Comparing a query word against the whole key string let "Bhawar" match
-- "...pindvad..." (Pindwara). Now a query word matches a stored word only if
-- both start with the same letter AND they are similar (trigram >= 0.5) or
-- have the same consonants (Chuhan ~ Chouhan, Bhupinder ~ Bhupendra).
-- Tests: supabase/tests/database/20_search.test.sql

create or replace function public.consonants_of(k text)
returns text language sql immutable strict set search_path = '' as $$
  select regexp_replace(k, '[aeiou]', '', 'g')
$$;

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
              or (length(t.k) >= 3 and exists (
                    select 1 from unnest(string_to_array(m.search_key, ' ')) w
                    where left(w, 1) = left(t.k, 1)
                      and (extensions.similarity(t.k, w) >= 0.5
                           or public.consonants_of(w) = public.consonants_of(t.k))))
          end))
  )
  select id, score, count(*) over () as total_count
  from matched
  order by score desc, full_name_en
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
$$;
