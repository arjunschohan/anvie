import { createServerClient } from "@supabase/ssr";
import createMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";

import { routing } from "./i18n/routing";

const handleI18nRouting = createMiddleware(routing);

/**
 * 1. Language routing: "/" → "/en" or "/hi" (from the saved cookie or the
 *    browser language), and keeps the prefix on every page.
 * 2. Keeps the Supabase login session fresh (refreshes the token cookie).
 *    This is NOT the security check: admin pages check the role on the
 *    server, and the database enforces RLS.
 */
export default async function proxy(request: NextRequest) {
  const response = handleI18nRouting(request);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const hasSessionCookie = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));
  if (!url || !key || !hasSessionCookie || response.headers.has("location")) {
    return response;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        }
      },
    },
  });
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  // Skip Next.js internals, API routes and any file with an extension
  // (images, manifest, icons).
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
