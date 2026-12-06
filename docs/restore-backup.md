# Backups and restoring

## What is backed up today

- **Supabase Free plan:** Supabase keeps backups for its own recovery, but
  you **cannot download or restore them yourself**. So until we move to Pro,
  take a manual backup (below) **every week and before every import**.
- **Supabase Pro** (about US$25/month, owner's decision pending): daily
  backups you can restore from the dashboard (Database → Backups).
- The code is in GitHub; the database structure is in `supabase/migrations/`.

## Manual backup (any plan)

On a computer set up as in [setup.md](setup.md), with the project linked
(`pnpm exec supabase link --project-ref <ref>`):

```bash
mkdir -p data/private/backup-$(date +%F) && cd data/private/backup-$(date +%F)
pnpm exec supabase db dump --linked -f roles.sql --role-only
pnpm exec supabase db dump --linked -f schema.sql
pnpm exec supabase db dump --linked -f data.sql --use-copy --data-only
```

These files contain **all member data**. Keep them in `data/private/` and in
one safe place the Super Admins agree on (for example an encrypted drive).
Never in WhatsApp or email.

**Photos** are not in the database dump. Download the `member-photos` bucket
from the Supabase dashboard (Storage) after each import, or ask a developer to
set up a sync with the storage S3 settings.

## Restoring into a new, empty Supabase project

1. Create the new project (Mumbai region), get its connection string
   (Connect → Session pooler) and set `NEW_DB_URL` to it in the terminal.
2. Run:

   ```bash
   psql --single-transaction --variable ON_ERROR_STOP=1 \
     --file roles.sql --file schema.sql \
     --command 'SET session_replication_role = replica' \
     --file data.sql \
     --dbname "$NEW_DB_URL"
   ```

   `session_replication_role = replica` stops the audit triggers from
   logging the whole restore as new changes.

3. Upload the photos back into a private `member-photos` bucket.
4. In Vercel, point `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   and `SUPABASE_SECRET_KEY` at the new project and redeploy.
5. Repeat setup step A5 (Site URL and redirect URLs) for the new project.

Practise this once on a scratch project, so the steps are known before they
are needed.
