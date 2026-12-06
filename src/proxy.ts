import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Redirects "/" to "/en" or "/hi" (from the browser's language or the saved
// cookie) and keeps the locale prefix on every page.
// Phase 1 will add the Supabase session refresh here.
export default createMiddleware(routing);

export const config = {
  // Skip Next.js internals, API routes and any file with an extension
  // (images, manifest, icons).
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
