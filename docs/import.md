# Importing the member workbook

The import reads `RRS_Member_Database_v1.xlsx` (and the photos zip) into the
database. It is safe to run more than once: anything already imported is
skipped, never created twice.

## Before you start

- Put the files in `data/private/` (git never uploads that folder):
  - `data/private/RRS_Member_Database_v1.xlsx`
  - `data/private/RRS_Photos.zip`
- A computer set up as in [setup.md](setup.md), Part B.
- In `.env.local`:
  - `DATABASE_URL`: the database connection string.
    - Local: `postgresql://postgres:postgres@127.0.0.1:54322/postgres`
    - Live: Supabase dashboard → **Connect** → "Session pooler" string, with
      the database password filled in. Keep it secret.
  - `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SECRET_KEY` of the same project
    (needed to upload photos).

## 1. Dry run first (saves nothing)

```bash
pnpm import:excel data/private/RRS_Member_Database_v1.xlsx --dry-run --report data/private/import-report.txt
```

The dry run does the whole import inside the database and then undoes it, so
the report shows exactly what a real run would do:

- rows read, members created, businesses created
- phones added and **invalid phones** (kept, flagged for checking)
- photos found, and photos listed in the sheet but missing from the zip
- new gotras / villages that were not recognised (marked "needs review")
- duplicates: merged (decided "Same person"), marked different, still open
- **skipped rows and why**
- for each sheet: columns that were not recognised or not found

Read the report. If a column shows as "not found", the workbook uses a
different header than expected: tell a developer, who adds it to the list in
`src/lib/import/workbook.ts`.

## 2. Real run

Try it on your **local** database first (`pnpm db:reset` gives a clean one),
open http://localhost:3000/en/admin and check a few members. Then run it
against the live database:

```bash
pnpm import:excel data/private/RRS_Member_Database_v1.xlsx --report data/private/import-report.txt
```

If anything fails, **nothing** is saved (one transaction). Fix the cause and
run it again.

## What the import does

| Workbook                      | Becomes                                                                                                                                 |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Master_List, a person         | a member (`import_key` = Master ID), with every RRS number and source entry ID                                                          |
| RRS number present            | status **active**, otherwise **prospect**; always **unverified** and **no directory consent**                                           |
| Mobile / phone(s)             | phones in +91 format; anything unclear, or with a note like "(as printed)", is kept but marked invalid                                  |
| Same phone on two people      | a note on both records ("please check"); no family link is guessed                                                                      |
| Firm(s) (split on `\|`)       | businesses (draft, not public), linked to the member; the address goes to the shop when there is a firm, else to a private home address |
| Category "Firm only"          | a business with **no owner**, flagged "needs owner" for a volunteer to link                                                             |
| Category "Outstation"         | member marked as living outside Bengaluru, linked to their samaj                                                                        |
| Gotra / Native village        | matched with known spellings (e.g. Rathod → Rathore); unknown ones are created and marked "needs review"                                |
| Photo file(s)                 | first photo that exists becomes the profile photo (600px + 150px thumbnail, private); others are kept as extra photos                   |
| All_Entries                   | kept unchanged in `import_rows` for tracing back to the PDFs                                                                            |
| Possible_Duplicates           | "Same person" → merged (both RRS numbers kept); "Different" → closed; blank → appears under **Admin → Duplicates**                      |
| Office_Bearers                | committee roles, matched by Matched Master ID                                                                                           |
| Sponsors_Invitation           | the event "8th Annual Sneh Milan" (15 Nov 2026) and its sponsors                                                                        |
| Outstation_Samaj / Event_Info | organisations; event details                                                                                                            |

Every change is written to the audit log with the batch id (`import:<batch>`).
Notes, "Found in", office-bearer role and sponsor pages from the sheet are
kept as internal notes on the member.

## Re-running

- Members and firms already imported are **left as they are**, so edits made
  in the admin screens are never overwritten.
- New rows added to the workbook later are imported.
- Photos are only added to members who don't have one yet.

## Testing without real data

```bash
pnpm exec tsx scripts/make-fake-workbook.ts data/private/fake
pnpm import:excel data/private/fake/RRS_Member_Database_FAKE.xlsx --photos data/private/fake/RRS_Photos_FAKE.zip --dry-run
pnpm test:import    # automatic check: dry run, real run, re-run creates nothing
```
