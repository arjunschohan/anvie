import { getTranslations, setRequestLocale } from "next-intl/server";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Locale } from "@/i18n/routing";
import { getSession } from "@/lib/auth";

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/exports">) {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: "exports" });
  return { title: t("title") };
}

export default async function ExportsPage({ params }: PageProps<"/[locale]/admin/exports">) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);
  const [t, session] = await Promise.all([getTranslations({ locale, namespace: "exports" }), getSession()]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-muted-foreground text-sm">{t("intro")}</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("registerTitle")}</CardTitle>
          <CardDescription>{t("registerBody")}</CardDescription>
        </CardHeader>
        <CardContent>
          {session?.isAdmin ? (
            // A plain link so the browser downloads the file (a route handler, not a page).
            // eslint-disable-next-line @next/next/no-html-link-for-pages
            <a
              href="/api/exports/register"
              download
              className="bg-primary text-primary-foreground inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
            >
              {t("download")}
            </a>
          ) : (
            <p className="text-muted-foreground text-sm">{t("adminsOnly")}</p>
          )}
        </CardContent>
      </Card>
      <p className="text-muted-foreground text-sm">{t("moreLater")}</p>
    </div>
  );
}
