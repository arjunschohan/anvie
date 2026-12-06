"use client";

import { Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** Always-visible switch between English and Hindi. Keeps the current page. */
export function LanguageToggle() {
  const t = useTranslations("language");
  const locale = useLocale();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const other = locale === "en" ? "hi" : "en";
  const query = Object.fromEntries(searchParams.entries());

  return (
    <Link
      href={{ pathname, query }}
      locale={other}
      lang={other}
      hrefLang={other}
      aria-label={`${t("label")}: ${t("switchToLang")}`}
      className={cn(buttonVariants({ variant: "outline", size: "default" }), "font-semibold")}
      data-testid="language-toggle"
    >
      <Languages aria-hidden="true" />
      {t("switchTo")}
    </Link>
  );
}
