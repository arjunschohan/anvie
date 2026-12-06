import { useTranslations } from "next-intl";

export function SiteFooter() {
  const t = useTranslations("footer");
  return (
    <footer className="bg-secondary/50 mt-auto border-t">
      <div className="text-muted-foreground mx-auto max-w-5xl space-y-1 px-4 py-6 text-sm">
        <p>{t("copyright", { year: new Date().getFullYear() })}</p>
        <p>{t("privacy")}</p>
      </div>
    </footer>
  );
}
