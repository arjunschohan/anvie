-- Phase 1 · Reference data: gotras, native villages, Bengaluru areas,
-- business categories. Not personal data: any signed-in user may read it.

create table public.gotras (
  id           uuid primary key default gen_random_uuid(),
  name_en      text not null,
  name_hi      text,
  aliases      text[] not null default '{}',   -- spelling variants, matched case-insensitively
  needs_review boolean not null default false,  -- created by the import from an unknown spelling
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  created_by   uuid default auth.uid() references auth.users (id),
  updated_by   uuid references auth.users (id)
);
create unique index gotras_name_uq on public.gotras (lower(name_en));

create table public.villages (
  id           uuid primary key default gen_random_uuid(),
  name_en      text not null,
  name_hi      text,
  tehsil       text,
  district     text,   -- Jalore, Sirohi, Balotra, Pali, Barmer, ...
  state        text not null default 'Rajasthan',
  aliases      text[] not null default '{}',
  needs_review boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  created_by   uuid default auth.uid() references auth.users (id),
  updated_by   uuid references auth.users (id)
);
create unique index villages_name_uq on public.villages (lower(name_en));
create index villages_district_idx on public.villages (district);

create table public.areas (
  id         uuid primary key default gen_random_uuid(),
  name_en    text not null,
  name_hi    text,
  city       text not null default 'Bengaluru',
  aliases    text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id),
  updated_by uuid references auth.users (id)
);
create unique index areas_name_uq on public.areas (lower(name_en));

create table public.business_categories (
  id         uuid primary key default gen_random_uuid(),
  parent_id  uuid references public.business_categories (id),
  slug       text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name_en    text not null,
  name_hi    text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id),
  updated_by uuid references auth.users (id)
);

select public.enable_standard_triggers('public.gotras');
select public.enable_standard_triggers('public.villages');
select public.enable_standard_triggers('public.areas');
select public.enable_standard_triggers('public.business_categories');

alter table public.gotras enable row level security;
alter table public.villages enable row level security;
alter table public.areas enable row level security;
alter table public.business_categories enable row level security;

create policy "signed-in read" on public.gotras for select to authenticated using (true);
create policy "staff write" on public.gotras for insert to authenticated with check (public.is_staff());
create policy "staff update" on public.gotras for update to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "signed-in read" on public.villages for select to authenticated using (true);
create policy "staff write" on public.villages for insert to authenticated with check (public.is_staff());
create policy "staff update" on public.villages for update to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "signed-in read" on public.areas for select to authenticated using (true);
create policy "staff write" on public.areas for insert to authenticated with check (public.is_staff());
create policy "staff update" on public.areas for update to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "signed-in read" on public.business_categories for select to authenticated using (true);
create policy "admin write" on public.business_categories for insert to authenticated with check (public.is_admin());
create policy "admin update" on public.business_categories for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Seed values (reference data, safe to keep in git). Hindi names left empty
-- where unsure — volunteers fill them in.
insert into public.gotras (name_en, name_hi, aliases) values
  ('Dahiya',   'दहिया',    array['Dahia']),
  ('Rathore',  'राठौड़',    array['Rathod', 'Rathor', 'Rathour', 'Rathaur', 'Rathore']),
  ('Chouhan',  'चौहान',    array['Chauhan', 'Chohan', 'Chowhan', 'Chuhan']),
  ('Solanki',  'सोलंकी',   array['Solanky']),
  ('Ranawat',  'राणावत',   array['Ranavat']),
  ('Parmar',   'परमार',    array['Parmaar']),
  ('Deora',    'देवड़ा',    array['Devda', 'Deoda', 'Devra', 'Deura', 'Devada']),
  ('Bhayal',   'भायल',     array['Bhayel']),
  ('Parihar',  'परिहार',   array['Padiyar', 'Padihar', 'Pariyar', 'Pratihar']),
  ('Bhati',    'भाटी',     array['Bhatti']),
  ('Dewal',    'देवल',     array['Deval']),
  ('Kabawat',  null,       array['Kabavat']),
  ('Sisodia',  'सिसोदिया', array['Sisodiya', 'Sesodia']),
  ('Jhala',    'झाला',     array[]::text[]),
  ('Gehlot',   'गहलोत',    array['Gahlot', 'Gehlaut', 'Guhilot']),
  ('Surami',   null,       array[]::text[]);

insert into public.areas (name_en, name_hi, aliases) values
  ('Chickpet',         'चिकपेट',          array['Chikpet', 'Chick Pet', 'Chikkapete']),
  ('Kumbarpet',        'कुंबारपेट',        array['Kumbar Pet', 'Kumbarapet']),
  ('Cubbonpet',        'कब्बनपेट',        array['Cubbon Pet', 'Cubbonpete']),
  ('SP Road',          'एसपी रोड',        array['S.P. Road', 'S P Road', 'SP Rd', 'Sadar Patrappa Road']),
  ('Avenue Road',      'एवेन्यू रोड',      array['Avenue Rd']),
  ('BVK Iyengar Road', 'बीवीके अयंगर रोड', array['B.V.K. Iyengar Road', 'BVK Iyengar Rd', 'B V K Iyengar Road']),
  ('Sultanpet',        'सुल्तानपेट',       array['Sultan Pet', 'Sultanpete']),
  ('Balepet',          'बालेपेट',          array['Bale Pet', 'Balepete']),
  ('Nagarthpet',       'नगरथपेट',          array['Nagarathpet', 'Nagarth Pet', 'Nagarthpete']),
  ('Jayanagar',        'जयनगर',           array['Jaya Nagar']),
  ('Koramangala',      'कोरमंगला',         array[]::text[]);

insert into public.business_categories (slug, name_en, name_hi, sort_order) values
  ('stationery',        'Stationery & Office Supplies',      'स्टेशनरी और कार्यालय सामग्री',          10),
  ('electricals',       'Electricals & Lighting',            'इलेक्ट्रिकल और लाइटिंग',               20),
  ('hardware',          'Hardware, Locks & Plumbing',        'हार्डवेयर, ताले और प्लंबिंग',          30),
  ('garments',          'Garments & Hosiery',                'वस्त्र और होज़री',                     40),
  ('mobiles',           'Mobiles & Accessories',             'मोबाइल और एक्सेसरीज़',                50),
  ('computers',         'Computers & IT',                    'कंप्यूटर और आईटी',                    60),
  ('electronics',       'Electronics',                       'इलेक्ट्रॉनिक्स',                       70),
  ('plastics',          'Plastics & Household',              'प्लास्टिक और घरेलू सामान',              80),
  ('toys',              'Toys & Novelties',                  'खिलौने और उपहार सामग्री',              90),
  ('jewellery',         'Imitation Jewellery & Cosmetics',   'आर्टिफ़िशियल ज्वेलरी और सौंदर्य प्रसाधन', 100),
  ('auto-parts',        'Auto Parts & Accessories',          'ऑटो पार्ट्स और एक्सेसरीज़',            110),
  ('plywood-glass',     'Plywood & Glass',                   'प्लाईवुड और कांच',                     120),
  ('pharma',            'Pharma & Surgical',                 'फ़ार्मा और सर्जिकल',                    130),
  ('travel',            'Travel',                            'यात्रा',                               140),
  ('catering',          'Catering',                          'कैटरिंग',                              150),
  ('finance',           'Finance & Professional Services',   'वित्त और पेशेवर सेवाएँ',                160),
  ('other',             'Other',                             'अन्य',                                 999);
