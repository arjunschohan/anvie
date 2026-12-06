import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";

export function SiteFooter() {
  const t = useTranslations("footer");
  return (
    <footer className="bg-secondary/50 mt-auto border-t">
      <div className="text-muted-foreground mx-auto max-w-5xl space-y-1 px-4 py-6 text-sm">
        <p>{t("copyright", { year: new Date().getFullYear() })}</p>
        <p>{t("privacy")}</p>
        <p>
          <Link href="/login" className="inline-block py-2 underline underline-offset-4">
            {t("staffLogin")}
          </Link>
        </p>
      </div>
    </footer>
  );
}
