-- Phase 1 · Data quality: import staging, duplicate candidates, change requests.

create table public.import_batches (
  id          uuid primary key default gen_random_uuid(),
  file_name   text not null,
  file_sha256 text not null,
  dry_run     boolean not null default false,
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  report      jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  uuid default auth.uid() references auth.users (id),
  updated_by  uuid references auth.users (id)
);

-- Every row exactly as received (rule 5), with what became of it.
create table public.import_rows (
  id           uuid primary key default gen_random_uuid(),
  batch_id     uuid not null references public.import_batches (id),
  sheet        text not null,
  row_number   int not null,
  entry_key    text,              -- Master ID / Entry ID
  raw          jsonb not null,
  status       text not null check (status in ('imported', 'updated', 'unchanged', 'skipped', 'error', 'stored')),
  message      text,
  target_table text,
  target_id    uuid,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  created_by   uuid default auth.uid() references auth.users (id),
  updated_by   uuid references auth.users (id)
);
create index import_rows_batch_idx on public.import_rows (batch_id, sheet);
create index import_rows_entry_idx on public.import_rows (entry_key);

create table public.duplicate_candidates (
  id            uuid primary key default gen_random_uuid(),
  member_a_id   uuid not null references public.members (id),
  member_b_id   uuid not null references public.members (id),
  reason        text,
  confidence    numeric(4, 3) check (confidence between 0 and 1),
  status        text not null default 'open' check (status in ('open', 'same', 'different')),
  decided_by    uuid references auth.users (id),
  decided_at    timestamptz,
  decision_note text,
  import_key    text unique,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  created_by    uuid default auth.uid() references auth.users (id),
  updated_by    uuid references auth.users (id),
  check (member_a_id <> member_b_id)
);
create unique index duplicate_pair_uq on public.duplicate_candidates
  (least(member_a_id, member_b_id), greatest(member_a_id, member_b_id));
create index duplicate_status_idx on public.duplicate_candidates (status);

create table public.change_requests (
  id           uuid primary key default gen_random_uuid(),
  member_id    uuid references public.members (id),
  requested_by uuid references auth.users (id),
  kind         text not null check (kind in ('profile_edit', 'delete_my_data', 'join', 'household_add')),
  changes      jsonb not null default '[]',   -- [{field, old, new}]
  status       text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  decided_by   uuid references auth.users (id),
  decided_at   timestamptz,
  note         text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  created_by   uuid default auth.uid() references auth.users (id),
  updated_by   uuid references auth.users (id)
);
create index change_requests_status_idx on public.change_requests (status, created_at);

-- import_rows are bulk staging copies; audit only the batches.
select public.enable_standard_triggers(t) from unnest(array[
  'public.import_batches', 'public.duplicate_candidates', 'public.change_requests'
]::regclass[]) t;
create trigger import_rows_set_updated before update on public.import_rows
  for each row execute function public.set_updated_fields();

alter table public.import_batches enable row level security;
alter table public.import_rows enable row level security;
alter table public.duplicate_candidates enable row level security;
alter table public.change_requests enable row level security;

-- Imports run from the CLI with the database owner; only Super Admins read them in the app.
create policy "super admin read" on public.import_batches for select to authenticated using (public.is_super_admin());
create policy "staff read" on public.import_rows for select to authenticated using (public.is_staff());

create policy "staff read" on public.duplicate_candidates for select to authenticated using (public.is_staff());
create policy "staff insert" on public.duplicate_candidates for insert to authenticated with check (public.is_staff());
create policy "staff update" on public.duplicate_candidates for update to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "staff read" on public.change_requests for select to authenticated using (public.is_staff());
create policy "staff update" on public.change_requests for update to authenticated using (public.is_staff()) with check (public.is_staff());
