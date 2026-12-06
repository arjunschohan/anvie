/**
 * Give someone a committee login (or change their role).
 *
 *   pnpm admin:add <email> <super_admin|committee|volunteer>
 *
 * Creates the login if needed, sets the role, and prints a one-time link
 * (valid 1 hour) to choose a password. Send the link yourself, e.g. on
 * WhatsApp; this script sends nothing (rule 7). See docs/add-admin.md.
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY and SITE_URL
 * (from .env.local, or set in the shell for the live project).
 */
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

try {
  process.loadEnvFile(".env.local");
} catch {
  // No .env.local: use the shell's environment.
}

const ROLES = ["super_admin", "committee", "volunteer"] as const;

async function main() {
  const [emailArg, roleArg] = process.argv.slice(2);
  const email = z.email().safeParse(emailArg?.trim().toLowerCase());
  const role = z.enum(ROLES).safeParse(roleArg);
  if (!email.success || !role.success) {
    console.error(`Usage: pnpm admin:add <email> <${ROLES.join("|")}>`);
    process.exit(1);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  const siteUrl = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  if (!url || !secret) {
    console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (see .env.example).");
    process.exit(1);
  }
  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

  // 1. Find or create the login (no password yet; they choose one from the link).
  let userId: string | undefined;
  const created = await admin.auth.admin.createUser({ email: email.data, email_confirm: true });
  if (created.data.user) {
    userId = created.data.user.id;
    console.log(`Created login for ${email.data}`);
  } else if (created.error?.code === "email_exists") {
    for (let page = 1; !userId; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      if (error) throw error;
      userId = data.users.find((u) => u.email?.toLowerCase() === email.data)?.id;
      if (data.users.length < 200) break;
    }
    if (!userId) throw new Error("The login exists but could not be found.");
    console.log(`Login already exists for ${email.data}`);
  } else {
    throw created.error ?? new Error("Could not create the login.");
  }

  // 2. Role. A person has one staff role: replace any other staff role.
  const { error: delError } = await admin
    .from("user_roles")
    .delete()
    .eq("user_id", userId)
    .in(
      "role",
      ROLES.filter((r) => r !== role.data),
    );
  if (delError) throw delError;
  const { error: roleError } = await admin
    .from("user_roles")
    .upsert({ user_id: userId, role: role.data }, { onConflict: "user_id,role", ignoreDuplicates: true });
  if (roleError) throw roleError;
  console.log(`Role: ${role.data}`);

  // 3. One-time link to set a password.
  const { data: link, error: linkError } = await admin.auth.admin.generateLink({
    type: "recovery",
    email: email.data,
  });
  if (linkError) throw linkError;
  const next = encodeURIComponent("/en/set-password");
  const setUrl = `${siteUrl}/api/auth/confirm?token_hash=${link.properties.hashed_token}&type=recovery&next=${next}`;
  console.log("\nSend this link to them yourself (works once, for 1 hour):\n");
  console.log(setUrl);
  console.log("\nThey open it, choose a password, and can then sign in at " + `${siteUrl}/en/login`);
}

main().catch((e: unknown) => {
  console.error("Failed:", e instanceof Error ? e.message : e);
  process.exit(1);
});
