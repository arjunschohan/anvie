-- Phase 1 · Roles, role helpers, audit log and shared triggers.

create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- ---------------------------------------------------------------------------
-- Shared trigger: keep updated_at/updated_by, but do NOT bump them when only
-- derived columns (search_text/search_key) changed.
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  ignore_cols text[] := array['updated_at', 'updated_by', 'search_text', 'search_key'];
begin
  if (to_jsonb(new) - ignore_cols) = (to_jsonb(old) - ignore_cols) then
    new.updated_at := old.updated_at;
    new.updated_by := old.updated_by;
  else
    new.updated_at := now();
    new.updated_by := coalesce(auth.uid(), new.updated_by);
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Roles. Stored in the database, one person can hold several.
-- ---------------------------------------------------------------------------
create table public.user_roles (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       text not null check (role in ('super_admin', 'committee', 'volunteer', 'member')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id),
  updated_by uuid references auth.users (id),
  unique (user_id, role)
);
comment on table public.user_roles is
  'App roles per login. super_admin > committee > volunteer > member. See CLAUDE.md.';

create or replace function public.has_any_role(roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid()) and ur.role = any (roles)
  );
$$;

create or replace function public.is_super_admin() returns boolean
language sql stable set search_path = '' as $$ select public.has_any_role(array['super_admin']) $$;

-- Committee / Admin and above: approvals, fees, exports, internal notes.
create or replace function public.is_admin() returns boolean
language sql stable set search_path = '' as $$ select public.has_any_role(array['super_admin', 'committee']) $$;

-- Anyone who works on the register: admins and data volunteers.
create or replace function public.is_staff() returns boolean
language sql stable set search_path = '' as $$
  select public.has_any_role(array['super_admin', 'committee', 'volunteer'])
$$;

-- The caller's own roles (for the UI).
create or replace function public.my_roles() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(role order by role), '{}')
  from public.user_roles where user_id = (select auth.uid())
$$;

-- ---------------------------------------------------------------------------
-- Audit log (rule 4). Append-only; written by triggers and log_admin_action.
-- Uses a bigint id (append-only log) instead of the usual uuid.
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id             bigint generated always as identity primary key,
  occurred_at    timestamptz not null default now(),
  actor_id       uuid,            -- auth.uid(); null = import script / system
  actor_role     text,            -- database role: authenticated, service_role, postgres
  action         text not null,   -- INSERT / UPDATE / DELETE / EXPORT / COPY_PHONES / MERGE / ...
  table_name     text,
  record_id      uuid,
  old_values     jsonb,
  new_values     jsonb,
  changed_fields text[],
  context        text             -- e.g. 'import:<batch id>', 'merge:<keep>:<drop>'
);
create index audit_log_record_idx on public.audit_log (table_name, record_id, occurred_at desc);
create index audit_log_actor_idx on public.audit_log (actor_id, occurred_at desc);
comment on table public.audit_log is 'Who changed what and when. Written only by triggers / log_admin_action().';

create or replace function public.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_j   jsonb;
  new_j   jsonb;
  changed text[];
  rid     uuid;
  skip    text[] := array['updated_at', 'updated_by', 'search_text', 'search_key'];
begin
  if tg_op in ('UPDATE', 'DELETE') then old_j := to_jsonb(old); end if;
  if tg_op in ('INSERT', 'UPDATE') then new_j := to_jsonb(new); end if;
  rid := coalesce(new_j ->> 'id', old_j ->> 'id')::uuid;

  if tg_op = 'UPDATE' then
    select array_agg(n.key order by n.key) into changed
    from jsonb_each(new_j) n
    where n.value is distinct from old_j -> n.key and n.key <> all (skip);
    if changed is null then
      return null; -- nothing meaningful changed
    end if;
    select jsonb_object_agg(k, old_j -> k), jsonb_object_agg(k, new_j -> k)
      into old_j, new_j
    from unnest(changed) k;
  elsif tg_op = 'INSERT' then
    new_j := new_j - skip;
  else
    old_j := old_j - skip;
  end if;

  insert into public.audit_log (actor_id, actor_role, action, table_name, record_id,
                                old_values, new_values, changed_fields, context)
  values (auth.uid(), current_setting('role', true), tg_op, tg_table_name, rid,
          old_j, new_j, changed, nullif(current_setting('app.audit_context', true), ''));
  return null;
end;
$$;

-- Attach the standard triggers to a table (used by every later migration).
create or replace function public.enable_standard_triggers(tbl regclass)
returns void
language plpgsql
set search_path = ''
as $$
declare
  name text := replace(tbl::text, 'public.', '');
begin
  execute format(
    'create trigger %I before update on %s for each row execute function public.set_updated_fields()',
    name || '_set_updated', tbl);
  execute format(
    'create trigger %I after insert or update or delete on %s for each row execute function public.audit_row_change()',
    name || '_audit', tbl);
end;
$$;

-- Admin actions that are not row changes: exports, copying phone lists.
create or replace function public.log_admin_action(p_action text, p_details jsonb default '{}')
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.audit_log (actor_id, actor_role, action, new_values)
  values (auth.uid(), current_setting('role', true), upper(p_action), p_details);
end;
$$;

-- Soft delete only by Super Admins (volunteers cannot delete). The import
-- script (no logged-in user) and the merge function are allowed.
create or replace function public.guard_soft_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.deleted_at is distinct from old.deleted_at
     and auth.uid() is not null
     and coalesce(current_setting('app.merging', true), '') <> 'on'
     and not public.is_super_admin() then
    raise exception 'Only a Super Admin can delete or restore records' using errcode = '42501';
  end if;
  return new;
end;
$$;

select public.enable_standard_triggers('public.user_roles');
-- app_settings had a Phase 0 updated-at trigger; replace it with the standard pair.
drop trigger app_settings_set_updated on public.app_settings;
select public.enable_standard_triggers('public.app_settings');

alter table public.user_roles enable row level security;
alter table public.audit_log enable row level security;

create policy "own roles or super admin" on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_super_admin());
create policy "super admin manages roles" on public.user_roles
  for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

create policy "super admin reads audit log" on public.audit_log
  for select to authenticated using (public.is_super_admin());

create policy "staff read settings" on public.app_settings
  for select to authenticated using (public.is_staff());
create policy "super admin edits settings" on public.app_settings
  for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
