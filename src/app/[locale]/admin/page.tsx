import { getTranslations, setRequestLocale } from "next-intl/server";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getStaffSession } from "@/lib/auth";
import { getDashboardCounts } from "@/lib/members/queries";

export async function generateMetadata({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: "admin.dashboard" });
  return { title: t("title") };
}

export default async function DashboardPage({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  if (!(await getStaffSession())) return null;
  const t = await getTranslations({ locale: locale as Locale, namespace: "admin.dashboard" });
  const c = await getDashboardCounts();
  const nf = new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN");

  const tiles: { label: string; value: string; href?: string; note?: string }[] = [
    { label: t("totalMembers"), value: nf.format(c.total), href: "/admin/members" },
    { label: t("active"), value: nf.format(c.active), href: "/admin/members?status=active" },
    { label: t("lifetime"), value: nf.format(c.lifetime), href: "/admin/members?status=lifetime" },
    { label: t("prospect"), value: nf.format(c.prospect), href: "/admin/members?status=prospect" },
    { label: t("unverified"), value: nf.format(c.unverified) },
    { label: t("openDuplicates"), value: nf.format(c.duplicates), href: "/admin/duplicates" },
    { label: t("businesses"), value: nf.format(c.businesses) },
    { label: t("claimed"), value: nf.format(c.claimed), note: t("laterPhase") },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map((tile) => {
          const body = (
            <Card className="h-full">
              <CardHeader className="gap-1">
                <CardDescription>{tile.label}</CardDescription>
                <CardTitle className="text-3xl tabular-nums">{tile.value}</CardTitle>
              </CardHeader>
              {tile.note || tile.href ? (
                <CardContent className="text-muted-foreground text-xs">
                  {tile.note ?? (tile.href ? t("review") + " →" : null)}
                </CardContent>
              ) : null}
            </Card>
          );
          return tile.href ? (
            <Link key={tile.label} href={tile.href} className="block rounded-xl hover:opacity-90">
              {body}
            </Link>
          ) : (
            <div key={tile.label}>{body}</div>
          );
        })}
      </div>
    </div>
  );
}
