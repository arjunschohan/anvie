import { useTranslations } from "next-intl";

import { isProduction } from "@/lib/env";

/** Shown on every non-production deployment so nobody mistakes test data for real data. */
export function EnvBanner() {
  const t = useTranslations("common");
  if (isProduction()) return null;
  return (
    <div role="note" className="bg-notice text-notice-foreground px-4 py-1.5 text-center text-sm font-medium">
      {t("testBanner")}
    </div>
  );
}
