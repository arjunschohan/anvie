-- Phase 0: foundation.
-- Conventions every later migration follows (see CLAUDE.md):
--   * uuid primary keys (gen_random_uuid()), created_at/updated_at/created_by/updated_by
--   * RLS enabled on every table, deny by default, explicit policies only
--   * no grants to anon unless the data is meant to be public

-- Keeps updated_at (and updated_by, when a user is logged in) current on every UPDATE.
create or replace function public.set_updated_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  return new;
end;
$$;

comment on function public.set_updated_fields() is
  'BEFORE UPDATE trigger: maintains updated_at / updated_by. Attach to every table.';

-- Society-wide settings that admins can change without a code release.
create table public.app_settings (
  id          uuid primary key default gen_random_uuid(),
  key         text not null unique check (key ~ '^[a-z][a-z0-9_]*$'),
  value       jsonb not null,
  description text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  uuid references auth.users (id),
  updated_by  uuid references auth.users (id)
);

comment on table public.app_settings is
  'Society-wide settings (e.g. annual membership fee). Edited by Super Admins; read by the app.';

create trigger app_settings_set_updated
  before update on public.app_settings
  for each row execute function public.set_updated_fields();

alter table public.app_settings enable row level security;

-- Deny by default: nobody reaches this table through the public API yet.
-- Phase 1 adds role-based policies (Super Admin edit, signed-in read).
revoke all on table public.app_settings from anon, authenticated;

insert into public.app_settings (key, value, description) values
  ('annual_fee_inr', '5100'::jsonb, 'Annual membership fee in rupees (current as of 2026-27).');
