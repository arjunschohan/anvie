# Setup guide

Two parts:

- **Part A** creates the society's online accounts. Do it once, using the
  **RRS Gmail account**, so the system belongs to the society and not to any
  one person.
- **Part B** sets up a computer to work on the code.

> Keep every password in a shared password manager (for example Bitwarden,
> free) that at least **two** trusted office bearers can open. Turn on
> two-factor authentication (2FA) everywhere. Losing the only login to these
> accounts would mean losing the register.

---

## Part A — Society accounts (one time)

### A1. Gmail

Use the society's existing Gmail account. Make sure it has:

- 2-Step Verification on (Google Account → Security), and
- a recovery phone number and recovery email that belong to office bearers.

### A2. GitHub (where the code lives)

1. Open https://github.com/signup and sign up with the RRS Gmail. A suitable
   username is `rrs-bengaluru`.
2. Turn on 2FA: profile picture → Settings → Password and authentication.
3. Create a free **organisation**: profile picture → Your organizations → New
   organization → Free. A suitable name is `rrs-bengaluru`, owned by the RRS
   account.
4. Invite Arjun's own GitHub account as an **Owner** of the organisation.
5. Move the code into the organisation. Today it lives at
   `arjunschohan/anvie`. Arjun opens that repository → Settings → scroll to
   **Danger Zone** → **Transfer** → choose the `rrs-bengaluru` organisation.
   You can rename it to `rrs-portal` at the same time (Settings → General).
   GitHub redirects the old address automatically.

### A3. Supabase (database, logins, photo storage)

1. Open https://supabase.com/dashboard and choose **Continue with GitHub**,
   using the RRS GitHub account from A2. Supabase then has no separate
   password to lose.
2. Create an organisation: name `RRS Bengaluru`, plan **Free**.
3. Create a project:
   - Name: `rrs-portal`
   - Region: **South Asia (Mumbai)**. This keeps member data in India and the
     site fast.
   - Database password: click **Generate**, then save it in the password
     manager straight away.
4. Invite Arjun: Organization settings → Team → Invite → role **Owner**.
5. Note these three values. They are entered in Vercel in step A4.
   - Project Settings → Data API → **Project URL** (looks like
     `https://abcd1234.supabase.co`)
   - Project Settings → API Keys → **Publishable key** (`sb_publishable_…`)
   - Project Settings → API Keys → **Secret key** (`sb_secret_…`).
     **Treat this like a bank PIN:** never paste it into WhatsApp, email or the code.
6. Auth → Sign In / Providers → turn **off** "Allow new users to sign up".
   Admins and volunteers will be invited instead (Phase 1).

> **Free plan limits:** the project goes to sleep after 7 days without
> activity (one click wakes it), and backups cannot be downloaded from the
> dashboard. Before real member data goes in (Phase 1), the committee should
> decide on **Pro (about US$25 a month)**. See `docs/decisions.md`.

### A4. Vercel (puts the website online)

1. Open https://vercel.com/signup → **Continue with GitHub** → use the RRS
   GitHub account. The plan is **Hobby (free)**.
   - Vercel's Hobby terms are for non-commercial use. A registered
     non-profit society is generally fine, but the committee should be aware of this.
2. **Add New… → Project** → import the portal repository from the
   `rrs-bengaluru` organisation. If it is not listed, click "Adjust GitHub App
   Permissions" and allow the organisation.
3. Vercel detects Next.js automatically. Before clicking Deploy, open
   **Environment Variables** and add these:

   | Name                                   | Value                   | Environments        |
   | -------------------------------------- | ----------------------- | ------------------- |
   | `APP_ENV`                              | `staging`               | Production, Preview |
   | `MESSAGING_ENABLED`                    | `false`                 | Production, Preview |
   | `NEXT_PUBLIC_SUPABASE_URL`             | Project URL from A3     | Production, Preview |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key from A3 | Production, Preview |
   - Keep `APP_ENV=staging` until the committee officially launches the
     portal. The site then shows a "Test site" banner and can never message
     members. On launch day, change it to `production` for **Production only**.
   - The secret key is **not** needed in Vercel yet.

4. Click **Deploy**. When it finishes, the site is live at
   `https://<project-name>.vercel.app`.
5. Every push to a branch then gets its own **preview** link. You'll see it on
   the GitHub commit or pull request.
6. Optional: Project Settings → Functions → Function Region → **Mumbai
   (bom1)**, if your plan offers it.
7. Invite Arjun: on Hobby, a project has a single owner, so share the RRS
   GitHub login through the password manager instead. If the society later
   moves to Vercel Pro, use Team members.

### A5. Tell Supabase where the site is

Supabase dashboard → Authentication → URL Configuration:

- **Site URL:** `https://<project-name>.vercel.app`
- **Redirect URLs:** add `https://<project-name>.vercel.app/**` and
  `https://*-<vercel-team-slug>.vercel.app/**` (for previews).

### A6. Push the database structure (from Phase 1 on)

From a computer set up as in Part B:

```bash
pnpm exec supabase login                       # opens the browser; use the RRS GitHub login
pnpm exec supabase link --project-ref <ref>    # <ref> is the "abcd1234" part of the Project URL
pnpm exec supabase db push                     # applies supabase/migrations to the cloud database
```

### A7. Connect the live site to the database (Phase 1)

Vercel → project `rrs-bengaluru` → Settings → Environment Variables, for
**Production**:

| Name                                   | Value                                                     |
| -------------------------------------- | --------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Supabase → Project Settings → API → Project URL           |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → Publishable key  |
| `SUPABASE_SECRET_KEY`                  | Supabase → Project Settings → API Keys → Secret key       |
| `APP_ENV`                              | `production` (removes the "Test site" banner)             |
| `MESSAGING_ENABLED`                    | `false` (stays off until messaging is built and approved) |

Then redeploy (Deployments → … → Redeploy). Create the first Super Admin
with `pnpm admin:add` (see [add-admin.md](add-admin.md)), then run the
import (see [import.md](import.md)).

---

## Part B — A computer for working on the code

### What to install

- **Node.js 22**: https://nodejs.org (LTS installer)
- **pnpm**: after Node is installed, run `corepack enable` once
- **Docker Desktop**: https://www.docker.com/products/docker-desktop. It runs
  a private copy of the database on your own computer.
- **Git**: https://git-scm.com

### First run

```bash
git clone <repository URL>
cd <repository folder>
pnpm install
cp .env.example .env.local
pnpm db:start        # first time downloads ~2 GB; prints local URL and keys
```

Copy the printed **API URL**, **Publishable key** and **Secret key** into
`.env.local`. Local keys are throw-away and only work on your computer. Then run:

```bash
pnpm dev             # http://localhost:3000
```

The local database's admin screen (Studio) is at http://127.0.0.1:54323.

Sign in at http://localhost:3000/en/login with a test login (password
`rrs-dev-pass-2026`): `superadmin@example.test`, `committee@example.test`,
`volunteer@example.test`, or `member@example.test` (no role: sees nothing).
Fake members come from `supabase/seed.sql`; `pnpm db:reset` restores them.

### Before every commit

```bash
pnpm check           # lint + type check + unit tests
pnpm test:db         # database / privacy (RLS) tests
pnpm test:import     # Excel import against the local database
pnpm db:reset && pnpm build && E2E_SUPABASE=1 pnpm test:e2e   # browser tests, incl. admin flows
```

GitHub runs the same checks automatically on every push (see the **Actions** tab).

### Real member data

The Excel workbook and photos go **only** in `data/private/`, which git never
uploads. Never email or WhatsApp them as attachments to people who don't need
them.
