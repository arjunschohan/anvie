-- Phase 1 · Table and function privileges.
--
-- Two layers: (1) GRANTs decide which roles may touch a table at all;
-- (2) RLS policies decide which rows. Anonymous visitors get NOTHING in
-- Phase 1 (rule 2). Signed-in users get table privileges, but RLS policies
-- (is_staff(), is_admin(), ...) decide what they actually see.

revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke execute on all functions in schema public from anon, public;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon, public;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Append-only / script-written tables: read only from the app.
revoke insert, update, delete on public.audit_log, public.import_batches, public.import_rows from authenticated;

-- Functions the app may call.
grant execute on function
  public.has_any_role(text[]), public.is_super_admin(), public.is_admin(), public.is_staff(), public.my_roles(),
  public.log_admin_action(text, jsonb), public.name_key(text), public.search_text_of(text),
  public.search_members(text, uuid, uuid, text, uuid, text, uuid, text, boolean, int, int),
  public.merge_members(uuid, uuid, jsonb), public.mark_not_duplicate(uuid, text)
to authenticated;

-- Trigger functions run as part of the triggering statement; they need no grant.
-- Internal helpers stay private.
revoke execute on function public.refresh_member_search(uuid[]) from authenticated;
revoke execute on function public.enable_standard_triggers(regclass) from authenticated;
