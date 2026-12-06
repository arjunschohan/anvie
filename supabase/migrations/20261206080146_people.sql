-- Phase 1 · People: organisations, members and everything hanging off a member.
-- Phase 1 access: staff only (rule 2/3). Member-facing policies arrive in Phase 2.

-- ---------------------------------------------------------------------------
-- Organisations: RRS itself and other Samaj bodies.
-- ---------------------------------------------------------------------------
create table public.organisations (
  id             uuid primary key default gen_random_uuid(),
  name_en        text not null,
  name_hi        text,
  kind           text not null default 'samaj' check (kind in ('self', 'samaj', 'other')),
  city           text,
  contact_person text,
  phones         text[] not null default '{}',   -- E.164 where valid, else as written
  address        text,
  email          text,
  notes          text,
  import_key     text unique,
  deleted_at     timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  created_by     uuid default auth.uid() references auth.users (id),
  updated_by     uuid references auth.users (id)
);

insert into public.organisations (name_en, name_hi, kind, city, address) values
  ('Rajasthan Rajput Sangh (Regd.), Bengaluru', 'राजस्थान राजपूत संघ (पंजी.), बेंगलुरु', 'self', 'Bengaluru',
   '#42, 3rd Floor, SDM Lane, Sultanpet Cross, Bengaluru 560053');

-- ---------------------------------------------------------------------------
-- Members
-- ---------------------------------------------------------------------------
create sequence public.member_code_seq;

create table public.members (
  id                        uuid primary key default gen_random_uuid(),
  member_code               text not null unique
                              default ('RRS-M-' || lpad(nextval('public.member_code_seq')::text, 4, '0')),
  import_key                text unique,                 -- "Master ID" in the workbook
  rrs_numbers               text[] not null default '{}',
  primary_rrs_no            text,
  salutation                text,
  first_name                text,
  full_name_en              text not null check (length(trim(full_name_en)) > 0),
  full_name_hi              text,
  father_or_husband_name_en text,
  father_or_husband_name_hi text,
  relation_type             text check (relation_type in ('S/O', 'D/O', 'W/O')),
  gender                    text check (gender in ('male', 'female', 'other')),
  date_of_birth             date,                        -- private: staff only
  gotra_id                  uuid references public.gotras (id),
  gotra_raw                 text,                        -- as written in the source
  native_village_id         uuid references public.villages (id),
  native_village_raw        text,
  photo_path                text,                        -- storage: member-photos/<id>.jpg
  extra_photo_paths         text[] not null default '{}',
  occupation_type           text check (occupation_type in
                              ('business', 'job', 'professional', 'student', 'homemaker', 'retired', 'other')),
  membership_status         text not null default 'prospect' check (membership_status in
                              ('prospect', 'pending', 'active', 'lapsed', 'lifetime', 'deceased', 'left')),
  admitted_on               date,                        -- date of admission (statutory register)
  is_outstation             boolean not null default false,
  outstation_samaj_id       uuid references public.organisations (id),
  data_source               text not null default 'admin'
                              check (data_source in ('import', 'self-registered', 'admin')),
  source_entry_ids          text[] not null default '{}',  -- back to the PDF entries (rule 5)
  verification_status       text not null default 'unverified'
                              check (verification_status in ('unverified', 'member-confirmed', 'committee-verified')),
  verified_at               timestamptz,
  -- Rule 3. 'none' until consent is recorded; directory visibility (Phase 2) needs given/offline.
  directory_consent         text not null default 'none'
                              check (directory_consent in ('none', 'given', 'offline', 'withdrawn')),
  merged_into_id            uuid references public.members (id),
  search_text               text,   -- maintained by trigger (search migration)
  search_key                text,   -- maintained by trigger (search migration)
  deleted_at                timestamptz,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),
  created_by                uuid default auth.uid() references auth.users (id),
  updated_by                uuid references auth.users (id),
  constraint primary_rrs_in_list check (primary_rrs_no is null or primary_rrs_no = any (rrs_numbers))
);
create index members_status_idx on public.members (membership_status) where deleted_at is null;
create index members_gotra_idx on public.members (gotra_id);
create index members_village_idx on public.members (native_village_id);
create index members_rrs_idx on public.members using gin (rrs_numbers);

-- Internal notes: Committee / Admin and Super Admin only (not volunteers).
create table public.member_notes (
  id         uuid primary key default gen_random_uuid(),
  member_id  uuid not null references public.members (id),
  body       text not null,
  source     text,   -- 'import', 'admin', ...
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id),
  updated_by uuid references auth.users (id)
);
create index member_notes_member_idx on public.member_notes (member_id);

create table public.member_contacts (
  id             uuid primary key default gen_random_uuid(),
  member_id      uuid not null references public.members (id),
  type           text not null check (type in ('mobile', 'whatsapp', 'landline', 'email')),
  value          text not null,                      -- E.164 for valid phones, else as written
  value_raw      text,                               -- exactly as in the source
  digits         text generated always as (regexp_replace(value, '\D', '', 'g')) stored,
  is_primary     boolean not null default false,
  is_verified    boolean not null default false,
  is_valid       boolean not null default true,
  invalid_reason text,
  visibility     text not null default 'members' check (visibility in ('private', 'members', 'public')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  created_by     uuid default auth.uid() references auth.users (id),
  updated_by     uuid references auth.users (id)
);
create index member_contacts_member_idx on public.member_contacts (member_id);
create index member_contacts_digits_idx on public.member_contacts (digits);

-- Addresses belong to exactly one member OR one business (business FK added later).
create table public.addresses (
  id          uuid primary key default gen_random_uuid(),
  member_id   uuid references public.members (id),
  business_id uuid,
  type        text not null check (type in ('residence', 'shop', 'office', 'native')),
  line1       text not null,
  line2       text,
  area_id     uuid references public.areas (id),
  area_text   text,
  city        text default 'Bengaluru',
  pincode     text check (pincode is null or pincode ~ '^[1-9][0-9]{5}$'),
  state       text default 'Karnataka',
  lat         double precision,
  lng         double precision,
  visibility  text not null check (visibility in ('private', 'members', 'public')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  uuid default auth.uid() references auth.users (id),
  updated_by  uuid references auth.users (id),
  constraint address_has_one_owner check (num_nonnulls(member_id, business_id) = 1)
);
create index addresses_member_idx on public.addresses (member_id);
create index addresses_area_idx on public.addresses (area_id);

-- Rule 1 defaults: residence = private, everything else = members.
create or replace function public.default_address_visibility()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.visibility is null then
    new.visibility := case new.type when 'residence' then 'private' else 'members' end;
  end if;
  return new;
end;
$$;
create trigger addresses_default_visibility before insert on public.addresses
  for each row execute function public.default_address_visibility();

create table public.households (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,            -- e.g. "Chouhan family, Mokani"
  head_member_id uuid references public.members (id),
  notes          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  created_by     uuid default auth.uid() references auth.users (id),
  updated_by     uuid references auth.users (id)
);

create table public.household_members (
  id                   uuid primary key default gen_random_uuid(),
  household_id         uuid not null references public.households (id),
  member_id            uuid not null references public.members (id),
  relationship_to_head text not null default 'self',
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  created_by           uuid default auth.uid() references auth.users (id),
  updated_by           uuid references auth.users (id),
  unique (member_id)  -- a person belongs to one household
);
create index household_members_household_idx on public.household_members (household_id);

-- Optional graph for a family tree later.
create table public.relationships (
  id                uuid primary key default gen_random_uuid(),
  member_id         uuid not null references public.members (id),
  related_member_id uuid not null references public.members (id),
  relation          text not null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  created_by        uuid default auth.uid() references auth.users (id),
  updated_by        uuid references auth.users (id),
  check (member_id <> related_member_id),
  unique (member_id, related_member_id, relation)
);

-- Login ↔ member link (claimed profiles, Phase 2).
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  member_id    uuid unique references public.members (id),
  display_name text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  created_by   uuid default auth.uid() references auth.users (id),
  updated_by   uuid references auth.users (id)
);

create table public.consents (
  id           uuid primary key default gen_random_uuid(),
  member_id    uuid not null references public.members (id),
  consent_type text not null check (consent_type in ('directory_listing', 'business_listing', 'photo', 'whatsapp_messages')),
  given        boolean not null,
  given_at     timestamptz not null default now(),
  method       text not null check (method in ('online', 'offline', 'paper')),
  text_version text,
  note         text,       -- required for offline consent (who, when, how)
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  created_by   uuid default auth.uid() references auth.users (id),
  updated_by   uuid references auth.users (id),
  constraint offline_consent_needs_note check (method = 'online' or note is not null)
);
create index consents_member_idx on public.consents (member_id, consent_type, given_at desc);

create table public.committee_terms (
  id         uuid primary key default gen_random_uuid(),
  member_id  uuid not null references public.members (id),
  body       text not null check (body in ('office_bearers', 'advisory', 'executive')),
  role       text not null check (role in ('President', 'Vice President', 'Secretary', 'Treasurer',
                                           'Joint Secretary', 'Joint Treasurer', 'Advisor', 'Executive Member',
                                           'Other')),
  role_label text,   -- as written, e.g. "Patron" when role = 'Other'
  from_date  date,
  to_date    date,
  import_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id),
  updated_by uuid references auth.users (id),
  check (to_date is null or from_date is null or to_date >= from_date)
);
create index committee_terms_member_idx on public.committee_terms (member_id);

create table public.memberships (
  id         uuid primary key default gen_random_uuid(),
  member_id  uuid not null references public.members (id),
  type       text not null check (type in ('annual', 'lifetime')),
  fy         text check (fy ~ '^[0-9]{4}-[0-9]{2}$'),   -- e.g. 2026-27
  amount     numeric(10, 2) check (amount >= 0),
  paid_on    date,
  mode       text,
  receipt_no text,
  remarks    text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id),
  updated_by uuid references auth.users (id),
  check (type = 'lifetime' or fy is not null)
);
create index memberships_member_idx on public.memberships (member_id);

-- Triggers
select public.enable_standard_triggers(t) from unnest(array[
  'public.organisations', 'public.members', 'public.member_notes', 'public.member_contacts',
  'public.addresses', 'public.households', 'public.household_members', 'public.relationships',
  'public.profiles', 'public.consents', 'public.committee_terms', 'public.memberships'
]::regclass[]) t;

create trigger members_guard_soft_delete before update on public.members
  for each row execute function public.guard_soft_delete();
create trigger organisations_guard_soft_delete before update on public.organisations
  for each row execute function public.guard_soft_delete();

-- RLS
alter table public.organisations enable row level security;
alter table public.members enable row level security;
alter table public.member_notes enable row level security;
alter table public.member_contacts enable row level security;
alter table public.addresses enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.relationships enable row level security;
alter table public.profiles enable row level security;
alter table public.consents enable row level security;
alter table public.committee_terms enable row level security;
alter table public.memberships enable row level security;

-- Staff (super admin, committee, volunteer) work on the register.
create policy "staff read" on public.members for select to authenticated using (public.is_staff());
create policy "staff insert" on public.members for insert to authenticated with check (public.is_staff());
create policy "staff update" on public.members for update to authenticated using (public.is_staff()) with check (public.is_staff());
-- No DELETE policy: members are never hard-deleted from the app (rule 4).

create policy "admins only" on public.member_notes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "staff all" on public.member_contacts for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "staff all" on public.addresses for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "staff all" on public.households for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "staff all" on public.household_members for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "staff all" on public.relationships for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "own profile or staff" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_staff());
create policy "admins manage profiles" on public.profiles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "staff read" on public.consents for select to authenticated using (public.is_staff());
create policy "staff record" on public.consents for insert to authenticated with check (public.is_staff());

create policy "staff read" on public.organisations for select to authenticated using (public.is_staff());
create policy "admins write" on public.organisations for insert to authenticated with check (public.is_admin());
create policy "admins update" on public.organisations for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "staff read" on public.committee_terms for select to authenticated using (public.is_staff());
create policy "admins write" on public.committee_terms for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "staff read" on public.memberships for select to authenticated using (public.is_staff());
create policy "admins write" on public.memberships for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
