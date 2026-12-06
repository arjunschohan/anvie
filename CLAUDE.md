# CLAUDE.md — RRS Community Portal

Official register of members, social directory and (later) business directory
for **Rajasthan Rajput Sangh (Regd.), Bengaluru**. Full brief: `docs/SPEC.md`.
Decisions taken since the brief: `docs/decisions.md` (wins over the spec).
Maintained by volunteers with AI help, so prefer boring, documented solutions.

@AGENTS.md

## Rules that must never break

1. **Privacy by default.** Every contact and address has a visibility level:
   `private` (admins only), `members` (logged-in verified members), `public`.
   Defaults: mobile = members, residence address = private, shop address =
   members, business phone = members until the owner chooses public.
   **Enforce in Row Level Security**, not only in the UI.
2. **No personal data for anonymous users.** The public sees only published
   business listings and organisation info.
3. **Consent before visibility.** A member's profile is shown in the directory
   only after consent is recorded. Imported-but-unclaimed profiles are visible
   to committee and volunteers only, until the member claims the profile or the
   committee marks "consent obtained offline" (with a note). Follow DPDP Act
   principles: purpose limitation, consent, right to correct, right to delete.
   "Delete my data" requests go to the admin queue.
4. **Every change is audited** (database triggers, so nothing escapes). No hard
   deletes of members or businesses from the UI — soft delete (`deleted_at`).
5. **Imports are idempotent and traceable.** Re-running an import never creates
   duplicates. Every member keeps `source_entry_ids` back to the PDF entries.
6. **Never store Aadhaar, PAN, bank or card numbers** of members. GSTIN is
   allowed for businesses.
7. **Never message real members from development or staging.** Every send goes
   through `assertMessagingAllowed()` (`src/lib/messaging/guard.ts`), which
   only passes when `APP_ENV=production` AND `MESSAGING_ENABLED=true`.
8. **Photos are private**, served through signed URLs — except published
   business logos.

Also: never commit secrets or real member data. Real data lives only in
`data/private/` (git-ignored, as are `*.xlsx`, `*.csv`, `*.zip`). The dev seed
uses fake data only.

## Ask the owner (Arjun) before

- adding a paid service or anything that needs a paid plan
- changing the data model after Phase 1
- deleting data
- anything that sends SMS, WhatsApp or email to real members
- starting the next phase (each phase ends with tests + lint + demo checklist + commit)

## Stack

- Next.js 16 (App Router, `src/`), React 19, TypeScript (strict), Node 22, pnpm
- Tailwind CSS v4 (tokens in `src/app/globals.css`) + shadcn/ui (components
  live in `src/components/ui`, owned by us)
- next-intl: `en` and `hi`, URL prefix `/en/...`, `/hi/...`
- Supabase: Postgres + Auth + Storage + RLS; local dev via Supabase CLI (Docker)
- zod for validation; Vitest (logic), Playwright (key flows), pgTAP (RLS / DB)
- Hosting: Vercel + Supabase cloud (Mumbai, ap-south-1)

## Commands

| What                            | Command                                                       |
| ------------------------------- | ------------------------------------------------------------- |
| Install                         | `pnpm install`                                                |
| Dev server                      | `pnpm dev` → http://localhost:3000                            |
| Lint / types / unit tests (all) | `pnpm check`                                                  |
| Unit tests                      | `pnpm test`                                                   |
| E2E (needs `pnpm build` first)  | `pnpm test:e2e`                                               |
| Format                          | `pnpm format`                                                 |
| Start local Supabase            | `pnpm db:start` (Studio: http://127.0.0.1:54323)              |
| Re-apply migrations + seed      | `pnpm db:reset`                                               |
| DB / RLS tests                  | `pnpm test:db`                                                |
| New migration                   | `pnpm exec supabase migration new <name> < /dev/null`         |
| DB types for TS                 | `pnpm db:types`                                               |
| Import the workbook             | `pnpm import:excel <file.xlsx> [--photos <zip>] [--dry-run]`  |
| Import integration test         | `pnpm test:import` (local DB)                                 |
| Admin e2e (local DB + build)    | `pnpm db:reset && pnpm build && E2E_SUPABASE=1 pnpm test:e2e` |
| Give someone a committee login  | `pnpm admin:add <email> <super_admin\|committee\|volunteer>`  |
| Regenerate app icons            | `pnpm icons`                                                  |

Gotchas:

- `supabase migration new` reads SQL from stdin when not in a terminal —
  always add `< /dev/null` in scripts/agents or it hangs.
- On networks that block `public.ecr.aws` (e.g. sandboxed agents), run
  Supabase with `SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io`.
- The shadcn CLI registry (`ui.shadcn.com`) may be unreachable from agent
  sandboxes; add components by hand following the shadcn source.
- `AGENTS.md` is written by Next.js itself (`next dev` re-adds it) — leave it.
- Next.js renders a page at the same time as its layout: every admin page
  starts with `if (!(await getStaffSession())) return null;` before any query.
- React 19 resets a `<form action>` after submit; forms with validation errors
  return the typed values and re-mount (see the member edit form).
- In Playwright, `getByText(...)` also matches the hidden mobile/desktop copy:
  add `.filter({ visible: true })`.
- Dev logins (local only, password `rrs-dev-pass-2026`): superadmin@,
  committee@, volunteer@, member@example.test.

## Folder conventions

```
src/app/[locale]/        all pages live under the locale segment
  (public)/ (member)/ admin/   route groups, added from Phase 1
src/components/ui/       shadcn/ui primitives (no business logic)
src/components/          app components
src/i18n/                next-intl routing/request/navigation — import Link,
                         redirect, useRouter from "@/i18n/navigation", not next/*
src/lib/                 pure logic (env, phone, search, messaging guard, supabase clients)
messages/en.json, hi.json   every user-facing string, both languages, same keys
scripts/                 CLI scripts (import-excel, admin-add, make-fake-workbook, icons)
src/lib/import/          pure import parsing + workbook reader (header aliases)
src/lib/members/         member queries, filters, edit schema, merge helpers
supabase/migrations/     SQL migrations (never edit one that is already merged)
supabase/tests/database/ pgTAP tests (RLS proofs go here)
tests/e2e/               Playwright
docs/                    setup and how-to docs for volunteers
```

## Coding conventions

- **Strings:** never hard-code UI text. Add the key to both `messages/en.json`
  and `messages/hi.json` (keys are type-checked against `en.json`). Empty
  states and errors need both languages too.
- **Mobile-first:** design for 360px; tap targets ≥ 44px (`min-h-11`); Hindi
  text is longer — check it doesn't overflow (an e2e test checks this).
- **Server-first:** Server Components by default; `"use client"` only for
  interactivity. Talk to the DB through the user's Supabase session so RLS
  applies. The secret key is for server-side scripts only.
- **Database:** every table has `id uuid pk default gen_random_uuid()`,
  `created_at`, `updated_at`, `created_by`, `updated_by`, the
  `set_updated_fields()` trigger, RLS enabled, and `revoke all ... from anon`
  unless the data is meant to be public. Every new table needs a pgTAP test
  proving who can and cannot read it. A test fails if any `public` table has
  RLS off.
- **Phones:** store E.164 via `normalizeIndianPhone()`; keep the original text
  when invalid.
- **Branding:** clan-neutral. No clan symbols, clan colours or deity imagery.
  Change colours only via the tokens in `globals.css`.
- **Commits:** one clear message per logical change; run `pnpm check` first.

## Decisions (short form — details in docs/decisions.md)

- Cache Components / Partial Prefetching are OFF in `next.config.ts`: most
  pages depend on the login cookie; classic dynamic rendering is simpler.
- Fonts via `next/font/google` (self-hosted at build): Inter + Noto Sans Devanagari.
- Language: URL prefix always (`/en`, `/hi`); `/` picks from the saved cookie
  or the browser language.
- No custom domain yet → `rrs-bengaluru.vercel.app` until the society buys one.
- Logo is a placeholder monogram (`src/components/logo.tsx`,
  `public/logo-source.svg`) until the official logo is provided.

## Current phase

Phase 0 (setup) — done.
Phase 1 (register: schema + RLS, admin login, import, list/search/filters,
profile, edit with audit, duplicate resolver, Register of Members export) —
built and tested on fake data; awaiting the owner's demo and confirmation
before Phase 2. Still needs, on the live project: Vercel env vars (setup A7),
`supabase db push`, first Super Admin, and the real import.
