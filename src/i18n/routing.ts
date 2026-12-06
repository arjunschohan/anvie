import { defineRouting } from "next-intl/routing";

/**
 * Supported UI languages. To add Kannada later:
 *  1. add "kn" here,
 *  2. create messages/kn.json (copy en.json and translate),
 *  3. add a font for Kannada script in src/app/[locale]/layout.tsx.
 */
export const routing = defineRouting({
  locales: ["en", "hi"],
  defaultLocale: "en",
  localePrefix: "always",
});

export type Locale = (typeof routing.locales)[number];
