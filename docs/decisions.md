# Decisions log

Newest at the bottom. Where this differs from `docs/SPEC.md`, this file wins.

## 2026-12-06 — Phase 0

| #   | Decision                                                                                                     | Why                                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| 1   | All accounts (GitHub, Supabase, Vercel) are created with the society's Gmail account.                        | Owner's answer. The system belongs to RRS, not to one person.                                                     |
| 2   | No custom domain for now; use the free `*.vercel.app` address.                                               | Owner has no domain yet. Needed before Phase 2 login emails and Phase 3 SEO.                                      |
| 3   | Placeholder "RRS" monogram logo until the official logo is provided.                                         | Owner doesn't have the file yet. Swap: `public/logo-source.svg` + `src/components/logo.tsx`, then `pnpm icons`.   |
| 4   | Next.js 16 with Cache Components / Partial Prefetching **off**.                                              | Nearly every page depends on the login cookie; the classic model is simpler and better documented for volunteers. |
| 5   | URLs always carry the language: `/en/...`, `/hi/...`.                                                        | Good for SEO in Phase 3; shared WhatsApp links open in the language they were sent in.                            |
| 6   | Self sign-up is **off** in Supabase Auth. Admins/volunteers are invited.                                     | Nobody should be able to create an account and probe the system. Member phone login is decided in Phase 2.        |
| 7   | `APP_ENV` + `MESSAGING_ENABLED` guard all outgoing messages; non-production sites show a "Test site" banner. | Rule 7: no messages to real members from dev/staging.                                                             |
| 8   | Sentry not wired yet — will be added in Phase 1 when there is server logic worth tracking.                   | Keeps Phase 0 minimal; the `SENTRY_DSN` variable is reserved in `.env.example`.                                   |

## 2026-12-06 — Vercel hosting set up

- Vercel account: the society's (sign-in with the RRS Gmail), Hobby (free) plan, team "RRS".
- Vercel project: `rrs-bengaluru`, building this repository; production site at `https://rrs-bengaluru.vercel.app` (check the exact address in Vercel → Project → Domains).
- **Temporary:** Vercel's GitHub login is Arjun's personal `arjunschohan`, because the code still lives in that account. Vercel can only use its GitHub app on a personal account when it is logged in as that same account. When the code moves to the RRS GitHub account (`rajasthanrajputsangh`), switch Vercel's GitHub login back to it (Vercel → Settings → Authentication).
- GitHub `rajasthanrajputsangh` is a collaborator on `arjunschohan/anvie`.
- No environment variables set yet: the site runs as a "Test site" with messaging blocked. Supabase values are added in Phase 1 (do **not** use Vercel's built-in "Add Supabase" button; create Supabase directly so the society owns it, in Mumbai).
- To do soon: turn on two-factor authentication in Vercel and GitHub.

## 2026-12-06 — Phase 1

| #   | Decision                                                                                                                                                                                                    | Why                                                                                                               |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 9   | Imported members with an RRS number start **active**, others **prospect**; all start **unverified** with **no directory consent**.                                                                          | Owner confirmed ("yes"). Rule 3: nobody is shown in the directory until consent is recorded.                      |
| 10  | "Firm only" rows become businesses with no owner, flagged `needs_owner` for a volunteer to link.                                                                                                            | Owner confirmed ("yes").                                                                                          |
| 11  | The sticker **Address** goes to the member's firm as a shop address when they have a firm; otherwise it is stored as a **private residence** address.                                                       | The stickers were posted to shops. Privacy by default when unsure. **Owner: please confirm.**                     |
| 12  | The import never overwrites existing records. Re-running only adds what is new.                                                                                                                             | Edits made by volunteers in the app must never be lost to a re-import.                                            |
| 13  | The same phone on two people becomes a note on both ("please check"), never a family link.                                                                                                                  | Spec §8: don't guess households.                                                                                  |
| 14  | Consent and "committee-verified" can only be set by Committee / Super Admin, enforced in the database. Offline consent needs a note and creates a `consents` record. Volunteers cannot add consent records. | Rule 3 and the role table in the spec.                                                                            |
| 15  | Change history shows who made each change only to Super Admins (`audit_actor_emails()`).                                                                                                                    | The audit log is Super Admin only (spec §2).                                                                      |
| 16  | Search matches word by word: same first letter and (similar spelling or same consonants).                                                                                                                   | "Bhawar" finds "Bhanwar", "Chuhan" finds "Chouhan", but "Bhawar" no longer matches "Pindwara".                    |
| 17  | "Copy phone numbers" is Committee-only and logged; WhatsApp buttons only open the member's chat in the user's own app.                                                                                      | Rule 7: the system itself sends nothing.                                                                          |
| 18  | Committee logins are created with `pnpm admin:add`, which prints a one-time set-password link for the Super Admin to share.                                                                                 | No email service needed yet; sign-up stays off.                                                                   |
| 19  | Each admin page checks the staff role itself, not only the layout.                                                                                                                                          | Next.js renders a page alongside its layout; a page must not query before the check. RLS still protects the data. |
| 20  | Sentry still not added.                                                                                                                                                                                     | No paid service and no real data yet; revisit when the live site has real users (ask owner).                      |

## Open (waiting on the owner)

- Decision 11 above: is the sticker address the shop address?
- The exact column headers of the secondary sheets (Possible_Duplicates, Office_Bearers, Sponsors_Invitation, Outstation_Samaj, Event_Info) are guessed; the import's dry-run report lists any it does not recognise.
- Is "date of admission" available anywhere for the statutory register?
- Supabase Pro (~US$25/month) once real data is in, for downloadable daily backups and no auto-pause?
- SMS OTP provider (recommended: MSG91 via Supabase's Send SMS hook); start DLT registration during Phase 1.
