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

## Open (waiting on the owner)

- Imported members with an RRS number default to `active`? (Recommended: yes, plus `unverified`.)
- "Firm only" rows → business with no linked owner, flagged for a volunteer? (Recommended: yes.)
- Is "date of admission" available anywhere for the statutory register?
- Supabase Pro (~US$25/month) once real data is in, for downloadable daily backups and no auto-pause?
- SMS OTP provider (recommended: MSG91 via Supabase's Send SMS hook); start DLT registration during Phase 1.
