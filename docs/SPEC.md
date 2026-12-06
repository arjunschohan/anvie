# Build Prompt — RRS Community Portal (Social + Business Directory)

> Saved verbatim from the project owner's first message (2026-12-06). Decisions
> made after this spec are recorded in `docs/decisions.md`; where they differ,
> `docs/decisions.md` wins.

Paste this whole file into Claude Code as the first message, or save it in the repo as docs/SPEC.md and tell Claude Code: "Read docs/SPEC.md and start with Phase 0."

## 0. How I want you (Claude Code) to work

1. Read this whole spec first. Then reply with: (a) your understanding in 10 bullets, (b) open questions, (c) the Phase 0 plan. Wait for my "go" before writing code.
2. Build phase by phase (Section 9). At the end of each phase: run tests and lint, give me a short demo checklist, and commit with a clear message. Don't start the next phase until I confirm.
3. Create a CLAUDE.md in the repo root on day one. Put the stack, commands, folder conventions, and the "rules that must never break" (Section 7) in it, and keep it updated.
4. Ask before: adding a paid service, changing the data model after Phase 1, deleting data, or doing anything that sends SMS, WhatsApp messages or emails to real members.
5. Never commit secrets. Use .env.local plus .env.example with placeholder values.
6. Prefer boring, well-documented tools over clever ones. This will be maintained by volunteers and by me with AI help.

## 1. Background

**Organisation:** Rajasthan Rajput Sangh (Regd.), Bengaluru (RRS). Registered society under the Karnataka Societies Registration Act, Reg. No. DRB4/SOR/172/2018-19. Office: #42, 3rd Floor, SDM Lane, Sultanpet Cross, Bengaluru 560053.

**Community:** Mostly Rajput families from the Jalore, Sirohi, Balotra and Pali region of Rajasthan who are settled in Bengaluru. A large share run businesses (stationery, electricals, hardware, garments, mobiles, IT, etc.) around Chickpet, Kumbarpet, Cubbonpet, SP Road, Avenue Road and BVK Iyengar Road.

**Today:** There is no formal register of members. Member data exists only as printed address stickers, a printed invitation booklet and WhatsApp groups. I (Arjun Singh Chouhan, Executive Member) have extracted the data into an Excel workbook, RRS_Member_Database_v1.xlsx (Section 8), with photos in RRS_Photos.zip.

**Goal:** One trusted, mobile-first web app that:

1. becomes the society's official register of members (also needed for audit, AGMs and voter lists),
2. works as a social directory: find members by name, native village, gotra or area, and see families,
3. grows into a business directory: members' firms by category and location, searchable by the community and later by the public,
4. later handles membership fees, events, notices and WhatsApp communication.

**Branding rule:** The design must be clan-neutral. No clan-specific symbols, colours or deity imagery. Use the RRS logo (I will provide it) and a neutral, warm palette.

**Languages:** English + Hindi (Devanagari) from day one, with i18n built so that Kannada can be added later. Names should be stored in English and optionally in Hindi.

## 2. Users and roles

| Role | Who | Can do |
| --- | --- | --- |
| Super Admin | Me plus 1–2 trusted people | Everything: settings, roles, imports, exports, deleting records, viewing the audit log |
| Committee / Admin | Office bearers (President, Secretary, Treasurer, etc.) | Approve new members and edits, manage fees, events and notices, export registers |
| Data Volunteer | Helpers doing data cleanup | Edit member records and resolve duplicates. Cannot delete, export, or change roles |
| Member | Verified RRS member | View the directory (within privacy rules), edit their own profile and family, add or edit their own businesses |
| Public visitor | Anyone | Only the public business directory (Phase 3) and an "about / contact / join" page. No member personal data |

- Roles are stored in the database, not hard-coded.
- One person can hold several roles.
- Committee roles carry a term (from/to date) so the history of office bearers is kept.

## 3. Recommended stack (confirm or push back in your first reply)

- **Frontend:** Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui. Mobile-first. Installable as a PWA.
- **Backend:** Supabase: Postgres, Auth, Storage for photos and logos, Row Level Security, Edge Functions or cron for scheduled jobs.
- **Hosting:** Vercel (frontend) + Supabase cloud (Mumbai region, ap-south-1, if available).
- **Search:** Postgres full-text search plus pg_trgm fuzzy matching, because Indian name spellings vary (Bhawar/Bhanwar, Chohan/Chouhan, Rathod/Rathore). No external search service for now.
- **i18n:** next-intl with en and hi message files.
- **Forms/validation:** react-hook-form + zod.
- **Excel import/export:** SheetJS (xlsx) or ExcelJS.
- **Tests:** Vitest for logic, Playwright for key flows (login, search, profile edit, approval).
- **Repo:** GitHub, with CI (lint, typecheck, test) on every push.

**Ownership:** All accounts (GitHub, Supabase, Vercel, domain) will be created under an RRS-owned email, with me as admin, so that the system belongs to the society. Make setup steps easy to follow for that.

**Login:**

- Phase 1: email magic link or email + password for admins and volunteers.
- Phase 2: mobile-number OTP for members. In India, SMS OTP needs a DLT-registered sender (for example MSG91 or Twilio with DLT). Build the OTP provider behind an interface so it can be swapped, and keep email login as a fallback. WhatsApp OTP can be added later.

## 4. Data model (Postgres)

Use UUID primary keys, created_at, updated_at, created_by and updated_by on every table. Use soft delete (deleted_at) for people and businesses.

### Core people

- **members**
  - id, member_code (our ID, e.g. RRS-M-0001), rrs_numbers (text[]; some people have 2 numbers, see Section 8), primary_rrs_no
  - salutation, first_name, full_name_en, full_name_hi
  - father_or_husband_name_en, father_or_husband_name_hi, relation_type (S/O, D/O, W/O)
  - gender, date_of_birth (optional, private)
  - gotra_id → gotras, native_village_id → villages
  - photo_path, occupation_type (business / job / professional / student / homemaker / retired / other)
  - membership_status (prospect / pending / active / lapsed / lifetime / deceased / left)
  - is_outstation (bool), outstation_samaj_id → organisations
  - data_source (import / self-registered / admin), source_entry_ids (text[]; traceability back to the PDFs), verification_status (unverified / member-confirmed / committee-verified), verified_at
  - notes_internal (admins only)
- **member_contacts:** member_id, type (mobile / whatsapp / landline / email), value, is_primary, is_verified, visibility (see Section 7)
- **addresses:** member_id or business_id, type (residence / shop / office / native), line1, line2, area, city, pincode, state, lat, lng, visibility
- **households:** id, name (e.g. "Chouhan family, Mokani"), head_member_id
- **household_members:** household_id, member_id, relationship_to_head (self, spouse, son, daughter, father, mother, brother, daughter-in-law, grandson…)
- **relationships** (optional graph for the family tree later): member_id, related_member_id, relation

### Reference data

- **gotras:** id, name_en, name_hi, aliases (text[]). Seed from the data: Dahiya, Rathore, Chouhan, Solanki, Ranawat, Parmar, Deora/Devda, Bhayal, Parihar/Padiyar, Bhati, Dewal, Kabawat, Sisodia, Jhala, Gehlot, Surami, and so on. Store spelling variants as aliases.
- **villages:** id, name_en, name_hi, tehsil, district (Jalore, Sirohi, Balotra, Pali, Barmer, …), state, aliases
- **areas** (Bengaluru localities, for filters): Chickpet, Kumbarpet, Cubbonpet, SP Road, Avenue Road, BVK Iyengar Road, Sultanpet, Balepet, Nagarthpet, Jayanagar, Koramangala…

### Business directory

- **businesses:** id, name, slug, owner_member_ids (via business_owners table), category_id, subcategory_ids, description, brands (text[]), products (text[]), gstin (optional), website, email, phones, logo_path, photos, address_id, areas_served, is_wholesale, is_retail, is_manufacturer, branches (other cities), established_year, listing_status (draft / pending / published / hidden), public_listing (bool)
- **business_categories:** a hierarchy. Seed: Stationery & Office Supplies; Electricals & Lighting; Hardware, Locks & Plumbing; Garments & Hosiery; Mobiles & Accessories; Computers & IT; Electronics; Plastics & Household; Toys & Novelties; Imitation Jewellery & Cosmetics; Auto Parts & Accessories; Plywood & Glass; Pharma & Surgical; Travel; Catering; Finance & Professional Services; Other

### Society administration

- **organisations:** RRS itself plus other Samaj bodies (Rajasthan Rajput Samaj Hyderabad, Chennai, Mumbai, Vijayawada, Madurai, Nellore, Tirupati, Mandya, Hiriyur…), with contact person, address and phones
- **committee_terms:** member_id, body (office bearers / advisory / executive), role (President, Vice President, Secretary, Treasurer, Joint Secretary, Joint Treasurer, Advisor, Executive Member), from_date, to_date
- **memberships:** member_id, type (annual / lifetime), fy (e.g. 2026-27), amount, paid_on, mode, receipt_no, remarks. The annual fee is currently ₹5,100. Make it a setting, not a constant.
- **events:** title, date, venue, description, banner. Sponsorships go in **event_sponsorships:** event_id, member_id / household_id, sponsorship_type (e.g. Mahaprasadi, Aarti, Calendar, Invitation card), amount, notes
- **notices:** announcements with audience and expiry

### Data quality and audit

- **import_batches** and **import_rows** (staging): keep every imported row exactly as it was received.
- **duplicate_candidates:** member_a, member_b, reason, confidence, status (open / same / different), decided_by, decided_at
- **change_requests:** a member's self-edit goes here as pending, with field-level old → new values, until a committee member or volunteer approves it.
- **audit_log:** who changed what and when (table, record id, old values, new values). Use database triggers so nothing escapes the log.
- **consents:** member_id, consent_type (directory listing / business listing / photo / WhatsApp messages), given (bool), given_at, method, text_version

Generate SQL migrations with the Supabase CLI. Add a seed script for development with fake data. Never seed real member data into git.

## 5. Features by area

### 5.1 Member directory (social)

- Search box with fuzzy matching across name, father's name, firm, village, gotra and phone (last 4+ digits).
- Filters: gotra, native village, district, Bengaluru area, occupation, business category, membership status.
- Results as cards (photo, name, father, village, firm, area) and a list view.
- Member profile page:
  - photo, names in English and Hindi, father, gotra, native village, contact buttons (call / WhatsApp / copy) where allowed
  - household and family members, businesses, committee roles held
- "My family" page: add or edit household members. New people become pending until approved.
- Browse by village ("everyone from Chaurau") and by gotra.

### 5.2 Business directory

- Category browse, search by product, brand or firm name, and a filter by market area.
- Business page: logo, photos, products, brands, address with a map link, phones, WhatsApp, owners (linked to member profiles for logged-in users only).
- A member can add or claim their business. A volunteer or admin approves it before it is published.
- Public mode (Phase 3): published businesses are visible without login, with an SEO-friendly page per business and per category. Owner personal details are never shown publicly. The business phone is shown only if the owner opts in.

### 5.3 Self-service and onboarding

- Claim my profile: a member logs in with their mobile number. If that number matches an imported record, they confirm "this is me", review the data, correct it (as a change request), and give consent.
- Join request form for new families, in English and Hindi. It replaces the current Google Form. Fields: name, father, gotra, native village, mobile, address, occupation, business, family members, photo upload, and the consent checkbox.
- Phone-number change requires OTP verification of the new number.

### 5.4 Admin console

- Dashboard: total members, active / pending / unverified, profiles claimed, fees collected this financial year, pending approvals, open duplicate candidates.
- Approval queues: join requests, change requests, business listings.
- Duplicate resolver: a side-by-side compare of two records. Actions: "Same person → merge (choose which value to keep for each field)" or "Different people". Merging keeps both rrs_numbers and both source_entry_ids, and writes to the audit log.
- Fee register: record payments, show who is due, mark lifetime members.
- Committee management with terms.
- Exports (Excel, generated on demand):
  1. Register of Members (statutory style: RRS no, name, father, address, date of admission, status)
  2. Voter list for the AGM (active members only)
  3. Fee register for the year
  4. Business directory list
  5. Full data backup

  Every export is logged in the audit log with who exported it.
- Bulk WhatsApp/SMS is not in scope until Phase 4. For now, let admins copy a filtered phone list, and log that action too.

### 5.5 Events & notices (Phase 4)

- Event pages (e.g. the annual Sneh Milan) with RSVP and head-count, sponsorship list and gallery.
- Meritorious students: submit marksheets online (Class 10 and above, above 80%) with an admin review list.
- Notices board, plus optional WhatsApp broadcast through the official WhatsApp Business API (decide later).

## 6. UX requirements

- Mobile-first. Most members will use an Android phone through a WhatsApp link. Test at 360px width.
- Large tap targets, simple words, a Hindi toggle always visible, and fast loading on 4G.
- Use the Devanagari font Noto Sans Devanagari. English in Inter or a similar font.
- Accessibility: proper labels and contrast, and everything usable by keyboard on desktop.
- Empty states and helpful errors in both languages.
- Admin screens can be dense tables (desktop-first is fine for admin).

## 7. Rules that must never break (put these in CLAUDE.md)

1. Privacy by default. Every contact and address has a visibility level: private (admins only), members (logged-in verified members), public. Defaults: mobile = members, residence address = private, shop address = members, business phone = members until the owner chooses public. Enforce this in Row Level Security, not only in the UI.
2. No personal data for anonymous users. The public sees only published business listings and organisation info.
3. Consent is recorded before a member's profile is shown in the directory. Imported-but-unclaimed profiles are visible to committee and volunteers only, until the member claims the profile or the committee marks them "consent obtained offline" (with a note). Follow India's DPDP Act principles: purpose limitation, consent, the right to correct and the right to delete. A "delete my data" request goes to the admin queue.
4. Every change is audited. No hard deletes of members or businesses from the UI.
5. Imports are idempotent and traceable. Re-running the import must not create duplicates. Every member keeps source_entry_ids back to the PDF entries.
6. Never store Aadhaar, PAN, bank or card numbers of members. GSTIN is allowed for businesses.
7. Never send messages to real members from development or staging environments.
8. Photos are stored privately and served through signed URLs, except published business logos.

## 8. Initial data import (Phase 1 deliverable)

I will put these in data/private/ (git-ignored):

- RRS_Member_Database_v1.xlsx
- RRS_Photos.zip (photos named `<EntryID>.jpg` or `<EntryID>_RRS<no>.jpg`, e.g. AL-136_RRS414.jpg, ID-005.jpg)

### Workbook structure

- **Master_List** (one row per unique person or firm; about 981 rows). Columns:
  Master ID | RRS No(s) | Name | Father (S/O) | Gotra | Native village | Firm(s) | Address | Mobile / phone(s) | Outstation Samaj | Category | Found in | Source entry IDs | Duplicate flag | Match confidence | Entries | Office-bearer role (p.4) | Sponsor page(s) | Photo file(s) | Other links / notes
  - RRS No(s): comma-separated. Some people have 2 numbers, so keep all of them.
  - Firm(s): separated by |.
  - Mobile / phone(s): comma-separated. Some carry a note like (as printed). Keep these, but flag them as invalid.
  - Category: Member / Outstation / other Samaj / Firm only.
  - Photo file(s): comma-separated file names. Use the first one that exists, and keep the others as extra photos.
- **All_Entries:** every original sticker or card, with Entry ID, Source, Location in PDF and Master ID. Import it into import_rows for traceability.
- **Possible_Duplicates:** has a Decision column (Same person / Different). Import any rows already decided, and create duplicate_candidates for the rest.
- **Office_Bearers:** create committee_terms for the current committee, matched by Matched Master ID.
- **Sponsors_Invitation:** create an event "8th Annual Sneh Milan — 15 Nov 2026" and event_sponsorships, matched by Master IDs where they are present.
- **Outstation_Samaj:** create organisations and their contacts.
- **Event_Info:** event details.

### Import script requirements

- A CLI script, `pnpm import:excel data/private/RRS_Member_Database_v1.xlsx`, with a `--dry-run` mode that prints a report.
- Normalise:
  - gotra spellings via aliases
  - village names
  - phones to E.164 (+91XXXXXXXXXX); mark invalid ones
  - name casing
  - "Singhji" written in the father's name: keep it as written, but also store a search-friendly form
- Upload photos to Supabase Storage (`member-photos/<member_id>.jpg`), resized to at most 600px, plus a 150px thumbnail.
- Every imported member starts as verification_status = unverified and membership_status = prospect, unless they have an RRS number, in which case active (I will confirm this rule).
- Create households only where the data clearly shows them. Do not guess family links from a shared phone number. Record those as notes instead.
- Output an import report: rows read, members created, businesses created, photos attached, invalid phones, rows skipped and why.

## 9. Phases and acceptance criteria

### Phase 0 — Setup (½ day)

Repo, Next.js app, Supabase project (local dev via Supabase CLI), CI, CLAUDE.md, .env.example, i18n skeleton (en/hi), base layout with the RRS logo placeholder.
✅ App runs locally, CI is green, and the deployment preview works on Vercel.

### Phase 1 — Register + Admin directory (MVP for committee)

Schema and RLS, admin login (email), import script, member list/search/filters, member profile (admin view), edit with audit log, duplicate resolver, Register of Members export.
✅ All about 981 records are imported with photos. Search finds "Bhanwar" when I type "Bhawar". Merging two duplicates keeps both RRS numbers. A non-admin can't read any member data (proved with an RLS test).

### Phase 2 — Members self-service

Mobile OTP login, claim-my-profile flow, consent capture, change requests and approval queue, family/household editing, join-request form (replaces the Google Form), Hindi UI complete, PWA install.
✅ A member can log in with OTP, see only what the privacy rules allow, edit their own profile (pending approval), and add a family member.

### Phase 3 — Business directory

Business CRUD, categories, claim/add business, approval, public business pages (SEO, sitemap), "near me / by market area" filter.
✅ A public visitor can find "stationery wholesale Cubbonpet" and see published firms with no owner personal data.

### Phase 4 — Society operations

Fee register and dues list, committee terms history, events with RSVP and sponsorships, student merit submissions, notices, weekly automated Excel backup (to a storage bucket, and later to the society's OneDrive), optional WhatsApp Business API integration.
✅ The Treasurer can record a ₹5,100 payment and download the year's fee register. The Secretary can download the AGM voter list.

## 10. Non-functional

- Pages load in under 2 seconds on 4G for directory search, with about 1,000 members and room to grow to about 10,000.
- Daily database backups (Supabase), and an export the admins can download.
- Error tracking with Sentry (free tier) or similar.
- Rough cost goal: free or low-cost tiers to start. Tell me before anything requires a paid plan.
- Write short docs in docs/: setup, how to run the import, how to add an admin, how to restore a backup, and a member-facing FAQ in Hindi and English.

## 11. Out of scope for now

Payments gateway (fees are recorded manually), matrimonial features, chat or messaging inside the app, native mobile apps, family-tree visualisation (keep the data model ready for it).

## 12. First reply I expect

1. Your understanding (10 bullets)
2. Questions or decisions you need from me (e.g. the OTP provider, the domain name, whether imported members with an RRS number default to "active")
3. Proposed folder structure
4. The Phase 0 task list

Then wait for my go-ahead.
