-- Phase 1 · Duplicate resolution.
--
-- merge_members(keep, drop, choices): "same person". The kept record takes,
-- for each field listed in choices with value 'drop', the duplicate's value.
-- Both records' RRS numbers, source entry ids and photos are kept. Everything
-- linked to the duplicate moves to the kept record. The duplicate is
-- soft-deleted and points at the kept record. Every step is audited.

create or replace function public.merge_members(p_keep uuid, p_drop uuid, p_choices jsonb default '{}')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  k public.members;
  d public.members;
  f text;
  mergeable text[] := array[
    'salutation', 'first_name', 'full_name_en', 'full_name_hi',
    'father_or_husband_name_en', 'father_or_husband_name_hi', 'relation_type', 'gender',
    'date_of_birth', 'gotra_id', 'native_village_id', 'photo_path', 'occupation_type',
    'membership_status', 'admitted_on', 'is_outstation', 'outstation_samaj_id', 'primary_rrs_no'];
begin
  -- Staff only. Server-side scripts (no SET ROLE, or the service role) are allowed too.
  if not public.is_staff()
     and coalesce(nullif(current_setting('role', true), ''), 'none') not in ('none', 'service_role') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_keep = p_drop then
    raise exception 'cannot merge a record with itself';
  end if;

  select * into k from public.members where id = p_keep for update;
  select * into d from public.members where id = p_drop for update;
  if k.id is null or d.id is null then raise exception 'member not found'; end if;
  if k.deleted_at is not null or d.deleted_at is not null then
    raise exception 'both records must be active (not deleted or already merged)';
  end if;

  perform set_config('app.audit_context', format('merge:%s:%s', p_keep, p_drop), true);
  perform set_config('app.merging', 'on', true);

  -- 1. Lists: keep everything from both, in order, without repeats.
  update public.members m set
    rrs_numbers       = k.rrs_numbers || array(select x from unnest(d.rrs_numbers) x where x <> all (k.rrs_numbers)),
    source_entry_ids  = k.source_entry_ids || array(select x from unnest(d.source_entry_ids) x where x <> all (k.source_entry_ids)),
    extra_photo_paths = array(select distinct x from unnest(
                          k.extra_photo_paths || d.extra_photo_paths || array_remove(array[d.photo_path], null)) x
                          where x is distinct from k.photo_path),
    primary_rrs_no    = coalesce(k.primary_rrs_no, d.primary_rrs_no),
    gotra_raw         = coalesce(k.gotra_raw, d.gotra_raw),
    native_village_raw = coalesce(k.native_village_raw, d.native_village_raw)
  where m.id = p_keep;

  -- 2. Chosen single values from the duplicate.
  for f in select key from jsonb_each_text(coalesce(p_choices, '{}')) where value = 'drop' loop
    if f = any (mergeable) then
      execute format('update public.members set %I = (select %I from public.members where id = $2) where id = $1', f, f)
        using p_keep, p_drop;
    end if;
  end loop;
  -- If the photo was taken from the duplicate, keep the old one as an extra photo.
  update public.members m set extra_photo_paths =
      array(select distinct x from unnest(m.extra_photo_paths || array_remove(array[k.photo_path], null)) x
            where x is distinct from m.photo_path)
  where m.id = p_keep;

  -- 3. Move linked rows.
  delete from public.member_contacts c
   where c.member_id = p_drop
     and exists (select 1 from public.member_contacts c2 where c2.member_id = p_keep and c2.digits = c.digits and c.digits <> '');
  update public.member_contacts set member_id = p_keep, is_primary = false where member_id = p_drop;
  update public.addresses set member_id = p_keep where member_id = p_drop;
  update public.member_notes set member_id = p_keep where member_id = p_drop;
  update public.consents set member_id = p_keep where member_id = p_drop;
  update public.committee_terms set member_id = p_keep where member_id = p_drop;
  update public.memberships set member_id = p_keep where member_id = p_drop;
  update public.event_sponsorships set member_id = p_keep where member_id = p_drop;
  insert into public.business_owners (business_id, member_id, role)
    select business_id, p_keep, role from public.business_owners where member_id = p_drop
    on conflict (business_id, member_id) do nothing;
  delete from public.business_owners where member_id = p_drop;
  if exists (select 1 from public.household_members where member_id = p_keep) then
    delete from public.household_members where member_id = p_drop;
  else
    update public.household_members set member_id = p_keep where member_id = p_drop;
  end if;
  update public.households set head_member_id = p_keep where head_member_id = p_drop;
  delete from public.relationships
   where (member_id = p_drop and related_member_id = p_keep) or (member_id = p_keep and related_member_id = p_drop);
  update public.relationships set member_id = p_keep where member_id = p_drop;
  update public.relationships set related_member_id = p_keep where related_member_id = p_drop;
  if not exists (select 1 from public.profiles where member_id = p_keep) then
    update public.profiles set member_id = p_keep where member_id = p_drop;
  end if;
  update public.change_requests set member_id = p_keep where member_id = p_drop;

  -- 4. Duplicate candidates: this pair is decided; others move to the kept record.
  update public.duplicate_candidates set status = 'same', decided_by = auth.uid(), decided_at = now(),
         decision_note = coalesce(decision_note, 'merged')
   where least(member_a_id, member_b_id) = least(p_keep, p_drop)
     and greatest(member_a_id, member_b_id) = greatest(p_keep, p_drop);
  update public.duplicate_candidates dc set member_a_id = p_keep
   where dc.member_a_id = p_drop and dc.member_b_id <> p_keep
     and not exists (select 1 from public.duplicate_candidates x
                      where least(x.member_a_id, x.member_b_id) = least(p_keep, dc.member_b_id)
                        and greatest(x.member_a_id, x.member_b_id) = greatest(p_keep, dc.member_b_id));
  update public.duplicate_candidates dc set member_b_id = p_keep
   where dc.member_b_id = p_drop and dc.member_a_id <> p_keep
     and not exists (select 1 from public.duplicate_candidates x
                      where least(x.member_a_id, x.member_b_id) = least(p_keep, dc.member_a_id)
                        and greatest(x.member_a_id, x.member_b_id) = greatest(p_keep, dc.member_a_id));
  update public.duplicate_candidates set status = 'same', decided_at = now(), decision_note = 'resolved by merge'
   where status = 'open' and (member_a_id = p_drop or member_b_id = p_drop);

  -- 5. Retire the duplicate.
  update public.members set deleted_at = now(), merged_into_id = p_keep where id = p_drop;

  insert into public.audit_log (actor_id, actor_role, action, table_name, record_id, old_values, new_values, context)
  values (auth.uid(), current_setting('role', true), 'MERGE', 'members', p_keep,
          jsonb_build_object('dropped_member_id', p_drop, 'dropped_member_code', d.member_code),
          jsonb_build_object('choices', p_choices), current_setting('app.audit_context', true));

  perform set_config('app.merging', 'off', true);
  return p_keep;
end;
$$;

-- "Different people": close the candidate without merging.
create or replace function public.mark_not_duplicate(p_candidate_id uuid, p_note text default null)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.duplicate_candidates
     set status = 'different', decided_by = auth.uid(), decided_at = now(), decision_note = p_note
   where id = p_candidate_id and status = 'open';
  if not found then
    raise exception 'candidate not found or already decided';
  end if;
end;
$$;
