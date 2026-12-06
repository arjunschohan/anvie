"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { safeNextPath } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

/** Errors are message keys under "auth", translated by the form. */
export type AuthFormState = { error?: string; message?: string };

const localeSchema = z.enum(["en", "hi"]).catch("en");

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = localeSchema.parse(formData.get("locale"));
  const parsed = z
    .object({ email: z.email(), password: z.string().min(1) })
    .safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "invalidCredentials" };
  if (!isSupabaseConfigured()) return { error: "notConfigured" };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "invalidCredentials" };

  redirect(safeNextPath(formData.get("next"), `/${locale}/admin`));
}

export async function requestPasswordReset(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = localeSchema.parse(formData.get("locale"));
  const email = z.email().safeParse(formData.get("email"));
  if (!isSupabaseConfigured()) return { error: "notConfigured" };
  if (email.success) {
    const h = await headers();
    const origin = h.get("origin") ?? `https://${h.get("x-forwarded-host") ?? h.get("host")}`;
    const supabase = await createClient();
    await supabase.auth.resetPasswordForEmail(email.data, {
      redirectTo: `${origin}/api/auth/callback?next=/${locale}/set-password`,
    });
  }
  // Same answer whether or not the email has a login (no account probing).
  return { message: "linkSent" };
}

export async function setPassword(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = localeSchema.parse(formData.get("locale"));
  const password = String(formData.get("password") ?? "");
  if (password.length < 10) return { error: "passwordTooShort" };
  if (password !== formData.get("confirm")) return { error: "passwordsDontMatch" };
  if (!isSupabaseConfigured()) return { error: "notConfigured" };

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "linkExpired" };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "genericError" };

  redirect(`/${locale}/admin`);
}

export async function signOut(formData: FormData) {
  const locale = localeSchema.parse(formData.get("locale"));
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect(`/${locale}/login`);
}
