import "server-only";

import type { User } from "@supabase/supabase-js";
import { cache } from "react";

import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type AppRole = "super_admin" | "committee" | "volunteer" | "member";

export type SessionInfo = {
  user: User;
  roles: AppRole[];
  isStaff: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
};

/**
 * The signed-in user and their roles, once per request. Returns null when
 * nobody is signed in (or Supabase is not configured yet).
 *
 * Roles here only decide what the UI shows. What data a user can read or
 * change is enforced by Row Level Security in the database.
 */
export const getSession = cache(async (): Promise<SessionInfo | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const { data: roleRows } = await supabase.rpc("my_roles");
  const roles = (roleRows ?? []) as AppRole[];
  const has = (...r: AppRole[]) => roles.some((x) => r.includes(x));
  return {
    user: data.user,
    roles,
    isStaff: has("super_admin", "committee", "volunteer"),
    isAdmin: has("super_admin", "committee"),
    isSuperAdmin: has("super_admin"),
  };
});

/** Only allow relative, same-site paths as a post-login destination. */
export function safeNextPath(next: unknown, fallback: string): string {
  if (typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  return next;
}

/**
 * For admin pages. Next.js renders a page at the same time as its layout, so
 * a page must not rely on the layout's login check: call this first and
 * render nothing when it returns null (the layout then shows the login
 * redirect or "No access").
 */
export async function getStaffSession(): Promise<SessionInfo | null> {
  const session = await getSession();
  return session?.isStaff ? session : null;
}
