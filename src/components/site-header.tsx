import { useTranslations } from "next-intl";
import { Suspense } from "react";

import { LanguageToggle } from "@/components/language-toggle";
import { Logo } from "@/components/logo";
import { Link } from "@/i18n/navigation";

export function SiteHeader() {
  const t = useTranslations("common");
  return (
    <header className="bg-background/95 supports-[backdrop-filter]:bg-background/80 sticky top-0 z-40 border-b backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2">
        <Link href="/" className="flex min-h-11 min-w-0 items-center gap-2 rounded-md">
          <Logo title={t("logoAlt")} />
          <span className="truncate text-base leading-tight font-semibold">{t("societyShort")}</span>
        </Link>
        <Suspense>
          <LanguageToggle />
        </Suspense>
      </div>
    </header>
  );
}
