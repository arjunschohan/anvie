-- Development seed, loaded by `pnpm db:reset`.
-- FAKE DATA ONLY — never put real member data in git (CLAUDE.md).
--
-- Test logins (local only; password for all: rrs-dev-pass-2026):
--   superadmin@example.test  Super Admin
--   committee@example.test   Committee / Admin
--   volunteer@example.test   Data Volunteer
--   member@example.test      no staff role (must see NO member data)

do $$
declare
  users text[][] := array[
    ['10000000-0000-4000-8000-000000000001', 'superadmin@example.test', 'super_admin'],
    ['10000000-0000-4000-8000-000000000002', 'committee@example.test', 'committee'],
    ['10000000-0000-4000-8000-000000000003', 'volunteer@example.test', 'volunteer'],
    ['10000000-0000-4000-8000-000000000004', 'member@example.test', 'member']];
  u text[];
begin
  foreach u slice 1 in array users loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', u[1]::uuid, 'authenticated', 'authenticated', u[2],
            extensions.crypt('rrs-dev-pass-2026', extensions.gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), u[1]::uuid, u[1], jsonb_build_object('sub', u[1], 'email', u[2]), 'email', now(), now(), now());
    insert into public.user_roles (user_id, role) values (u[1]::uuid, u[3]);
  end loop;
end;
$$;

-- Fake villages (real place names are not personal data).
insert into public.villages (name_en, name_hi, district) values
  ('Mokani', 'मोकनी', 'Jalore'), ('Chaurau', 'चौराऊ', 'Jalore'), ('Bhinmal', 'भीनमाल', 'Jalore'),
  ('Sanchore', 'सांचौर', 'Jalore'), ('Sheoganj', 'शिवगंज', 'Sirohi'), ('Pindwara', 'पिंडवाड़ा', 'Sirohi'),
  ('Siwana', 'सिवाना', 'Balotra'), ('Sumerpur', 'सुमेरपुर', 'Pali');

-- Fake members, deterministic.
do $$
declare
  firsts  text[] := array['Bhanwar', 'Dalpat', 'Mahendra', 'Narpat', 'Jabbar', 'Ugam', 'Kishor', 'Vikram',
                          'Surendra', 'Gajendra', 'Pushpendra', 'Laxman', 'Shravan', 'Jaswant', 'Bhupendra',
                          'Prakash', 'Ranjeet', 'Indra', 'Hukam', 'Mangal'];
  fathers text[] := array['Dalpat Singh', 'Chhatar Singh', 'Mool Singh', 'Ganpat Singh', 'Bhairu Singh',
                          'Kalyan Singh', 'Moti Singh', 'Pratap Singh'];
  gotras  text[] := array['Rathore', 'Chouhan', 'Deora', 'Parmar', 'Solanki', 'Bhati', 'Dahiya', 'Parihar'];
  firms   text[] := array['Shree Ganesh Stationers', 'Mahaveer Electricals', 'Jai Ambe Hardware', 'Balaji Garments',
                          'Ashapura Mobiles', 'Kuldevi Computers', 'Navkar Plastics', 'Laxmi Toys'];
  cats    text[] := array['stationery', 'electricals', 'hardware', 'garments', 'mobiles', 'computers', 'plastics', 'toys'];
  area_names text[] := array['Chickpet', 'Kumbarpet', 'Cubbonpet', 'SP Road', 'Avenue Road', 'BVK Iyengar Road', 'Sultanpet', 'Balepet'];
  i int;
  mid uuid;
  bid uuid;
  g text;
  v uuid;
begin
  for i in 1..40 loop
    g := gotras[1 + (i % 8)];
    select id into v from public.villages order by name_en offset (i % 8) limit 1;
    insert into public.members (full_name_en, first_name, salutation, father_or_husband_name_en, relation_type, gender,
                                gotra_id, gotra_raw, native_village_id, occupation_type, membership_status,
                                rrs_numbers, primary_rrs_no, data_source, source_entry_ids, import_key)
    values (firsts[1 + (i % 20)] || ' Singh ' || g, firsts[1 + (i % 20)], 'Shri',
            fathers[1 + (i % 8)], 'S/O', 'male',
            (select id from public.gotras where name_en = g), g, v,
            case when i % 5 = 0 then 'job' else 'business' end,
            case when i % 7 = 0 then 'prospect' else 'active' end,
            case when i % 7 = 0 then '{}' else array[(100 + i)::text] end,
            case when i % 7 = 0 then null else (100 + i)::text end,
            'import', array['FAKE-' || lpad(i::text, 3, '0')], 'FAKE-M-' || lpad(i::text, 3, '0'))
    returning id into mid;

    insert into public.member_contacts (member_id, type, value, value_raw, is_primary)
    values (mid, 'mobile', '+9190000' || lpad(i::text, 5, '0'), '90000 ' || lpad(i::text, 5, '0'), true);

    if i % 5 <> 0 then
      insert into public.businesses (name, slug, category_id, listing_status, import_key)
      values (firms[1 + (i % 8)] || case when i > 8 then ' ' || i else '' end,
              'fake-firm-' || i, (select id from public.business_categories where slug = cats[1 + (i % 8)]),
              'draft', 'FAKE-B-' || i)
      returning id into bid;
      insert into public.business_owners (business_id, member_id) values (bid, mid);
      insert into public.addresses (business_id, type, line1, area_id, area_text, pincode)
      values (bid, 'shop', 'No. ' || (10 + i) || ', ' || area_names[1 + (i % 8)],
              (select id from public.areas where name_en = area_names[1 + (i % 8)]), area_names[1 + (i % 8)], '560053');
    end if;
  end loop;
end;
$$;

-- A known duplicate pair for the duplicate resolver (spelling variants, two RRS numbers).
do $$
declare
  a uuid;
  b uuid;
begin
  insert into public.members (full_name_en, first_name, father_or_husband_name_en, relation_type, gotra_id, gotra_raw,
                              native_village_id, membership_status, rrs_numbers, primary_rrs_no, data_source,
                              source_entry_ids, import_key)
  values ('Bhanwar Singh Rathore', 'Bhanwar', 'Dalpat Singh', 'S/O', (select id from public.gotras where name_en = 'Rathore'),
          'Rathore', (select id from public.villages where name_en = 'Mokani'), 'active', '{201}', '201', 'import',
          '{FAKE-AL-136}', 'FAKE-DUP-A')
  returning id into a;
  insert into public.members (full_name_en, first_name, father_or_husband_name_en, relation_type, gotra_id, gotra_raw,
                              native_village_id, membership_status, rrs_numbers, primary_rrs_no, data_source,
                              source_entry_ids, import_key)
  values ('Bhawar Singh Rathod', 'Bhawar', 'Dalpat Singhji', 'S/O', (select id from public.gotras where name_en = 'Rathore'),
          'Rathod', (select id from public.villages where name_en = 'Mokani'), 'active', '{414}', '414', 'import',
          '{FAKE-ID-005}', 'FAKE-DUP-B')
  returning id into b;
  insert into public.member_contacts (member_id, type, value, value_raw, is_primary) values
    (a, 'mobile', '+919000099001', '90000 99001', true),
    (b, 'mobile', '+919000099001', '9000099001', true),
    (b, 'mobile', '+919000099002', '90000-99002', false);
  insert into public.member_notes (member_id, body, source) values (b, 'Fake note: printed twice in the booklet.', 'import');
  insert into public.duplicate_candidates (member_a_id, member_b_id, reason, confidence)
  values (a, b, 'Same father and village, similar name, same mobile', 0.9);
end;
$$;
