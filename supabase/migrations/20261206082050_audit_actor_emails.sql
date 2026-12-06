-- Phase 1 · Show who made a change in the history view.
-- auth.users is not readable by app users; this returns only the emails of
-- the given user ids, and only to Super Admins (the only role that can read
-- the audit log).
create or replace function public.audit_actor_emails(p_ids uuid[])
returns table (user_id uuid, email text)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id, u.email::text
  from auth.users u
  where public.is_super_admin() and u.id = any (p_ids)
$$;
revoke execute on function public.audit_actor_emails(uuid[]) from public, anon;
grant execute on function public.audit_actor_emails(uuid[]) to authenticated;

-- Recording consent is a Committee / Super Admin decision (rule 3), like the
-- directory_consent column guard on members.
drop policy "staff record" on public.consents;
create policy "admins record" on public.consents for insert to authenticated with check (public.is_admin());
