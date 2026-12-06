# Giving someone a committee login

Only a Super Admin does this. There is no public sign-up.

| Role          | Can                                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------------------ |
| `super_admin` | everything, including the change history (audit log) and adding other admins                           |
| `committee`   | everything else: edit members, record consent, mark "committee-verified", notes, exports, copy phones  |
| `volunteer`   | search and fix member data, add phones, resolve duplicates; **not** consent, notes, exports or history |

## Steps

1. On a computer set up as in [setup.md](setup.md), put the **live**
   values in `.env.local` (or in the terminal for one command):
   `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and
   `SITE_URL=https://rrs-bengaluru.vercel.app`.
2. Run:

   ```bash
   pnpm admin:add person@gmail.com committee
   ```

3. It prints a link. Send it to the person yourself (e.g. WhatsApp). The link
   works **once, for 1 hour**. They open it, choose a password (10+
   characters), and are signed in.
4. Next time they sign in at `/en/login` with their email and password.

Running it again for the same email **changes their role** (e.g. volunteer →
committee) and prints a fresh link. Use that also when someone forgets their
password and the "Forgot password?" email does not arrive.

## Removing access

Supabase dashboard → **Table editor** → `user_roles` → delete the person's row.
They can still sign in but see "No access". To block the login completely:
**Authentication → Users → … → Ban user**.

## Locally

The dev database has test logins (password `rrs-dev-pass-2026`):
`superadmin@example.test`, `committee@example.test`,
`volunteer@example.test`, `member@example.test` (no role: sees nothing).
