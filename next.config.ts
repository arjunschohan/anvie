import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Cache Components / Partial Prefetching are deliberately OFF (see CLAUDE.md,
// "Decisions"). Most pages read the login cookie, and classic dynamic
// rendering is simpler for volunteers to maintain.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  poweredByHeader: false,
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");
export default withNextIntl(nextConfig);
