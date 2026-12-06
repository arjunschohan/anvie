-- Phase 1 · Photo storage (rule 8) and column guards.

-- Private bucket for member photos: <member_id>.jpg and <member_id>_thumb.jpg.
-- Served only through short-lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('member-photos', 'member-photos', false, 5 * 1024 * 1024, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "staff read member photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'member-photos' and public.is_staff());
create policy "staff upload member photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'member-photos' and public.is_staff());
create policy "staff replace member photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'member-photos' and public.is_staff())
  with check (bucket_id = 'member-photos' and public.is_staff());

-- Consent (rule 3) and committee verification may only be set by Committee
-- or Super Admin. Volunteers can fix data but not grant visibility.
create or replace function public.guard_member_admin_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if new.directory_consent is distinct from old.directory_consent then
    raise exception 'Only Committee or Super Admin can change directory consent' using errcode = '42501';
  end if;
  if new.verification_status is distinct from old.verification_status
     and new.verification_status = 'committee-verified' then
    raise exception 'Only Committee or Super Admin can mark a record committee-verified' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger members_guard_admin_fields before update on public.members
  for each row execute function public.guard_member_admin_fields();
