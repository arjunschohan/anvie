-- Phase 1 · Businesses (directory grows in Phase 3) and events/sponsorships
-- (needed now because the import creates the 8th Sneh Milan sponsor list).

create table public.businesses (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (length(trim(name)) > 0),
  slug             text not null unique check (slug ~ '^[a-z0-9-]+$'),
  category_id      uuid references public.business_categories (id),
  subcategory_ids  uuid[] not null default '{}',
  description      text,
  brands           text[] not null default '{}',
  products         text[] not null default '{}',
  gstin            text check (gstin is null or gstin ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'),
  website          text,
  email            text,
  phones           text[] not null default '{}',
  phone_visibility text not null default 'members' check (phone_visibility in ('private', 'members', 'public')),
  logo_path        text,
  photo_paths      text[] not null default '{}',
  areas_served     text[] not null default '{}',
  is_wholesale     boolean not null default false,
  is_retail        boolean not null default false,
  is_manufacturer  boolean not null default false,
  branches         text[] not null default '{}',
  established_year int check (established_year between 1800 and 2100),
  listing_status   text not null default 'draft' check (listing_status in ('draft', 'pending', 'published', 'hidden')),
  public_listing   boolean not null default false,
  needs_owner      boolean not null default false,   -- "Firm only" rows from the import
  import_key       text unique,
  deleted_at       timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  created_by       uuid default auth.uid() references auth.users (id),
  updated_by       uuid references auth.users (id)
);
create index businesses_category_idx on public.businesses (category_id);

alter table public.addresses
  add constraint addresses_business_fk foreign key (business_id) references public.businesses (id);
create index addresses_business_idx on public.addresses (business_id);

create table public.business_owners (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id),
  member_id   uuid not null references public.members (id),
  role        text not null default 'owner',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  uuid default auth.uid() references auth.users (id),
  updated_by  uuid references auth.users (id),
  unique (business_id, member_id)
);
create index business_owners_member_idx on public.business_owners (member_id);

create table public.events (
  id          uuid primary key default gen_random_uuid(),
  title_en    text not null,
  title_hi    text,
  starts_on   date,
  venue       text,
  description text,
  banner_path text,
  details     jsonb not null default '{}',   -- extra key/values (e.g. from the Event_Info sheet)
  import_key  text unique,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  uuid default auth.uid() references auth.users (id),
  updated_by  uuid references auth.users (id)
);

create table public.event_sponsorships (
  id               uuid primary key default gen_random_uuid(),
  event_id         uuid not null references public.events (id),
  member_id        uuid references public.members (id),
  household_id     uuid references public.households (id),
  sponsor_name     text,      -- as printed (kept even when matched to a member)
  sponsorship_type text not null,   -- e.g. Mahaprasadi, Aarti, Calendar, Invitation card
  amount           numeric(10, 2) check (amount >= 0),
  notes            text,
  import_key       text unique,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  created_by       uuid default auth.uid() references auth.users (id),
  updated_by       uuid references auth.users (id)
);
create index event_sponsorships_event_idx on public.event_sponsorships (event_id);
create index event_sponsorships_member_idx on public.event_sponsorships (member_id);

select public.enable_standard_triggers(t) from unnest(array[
  'public.businesses', 'public.business_owners', 'public.events', 'public.event_sponsorships'
]::regclass[]) t;
create trigger businesses_guard_soft_delete before update on public.businesses
  for each row execute function public.guard_soft_delete();

alter table public.businesses enable row level security;
alter table public.business_owners enable row level security;
alter table public.events enable row level security;
alter table public.event_sponsorships enable row level security;

-- Phase 1: staff only. Phase 3 adds published/public listings.
create policy "staff read" on public.businesses for select to authenticated using (public.is_staff());
create policy "staff insert" on public.businesses for insert to authenticated with check (public.is_staff());
create policy "staff update" on public.businesses for update to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "staff all" on public.business_owners for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "staff read" on public.events for select to authenticated using (public.is_staff());
create policy "admins write" on public.events for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "staff read" on public.event_sponsorships for select to authenticated using (public.is_staff());
create policy "admins write" on public.event_sponsorships for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
