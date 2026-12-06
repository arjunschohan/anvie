import { getTranslations, setRequestLocale } from "next-intl/server";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getStaffSession } from "@/lib/auth";
import { localized } from "@/lib/localized";
import { listOpenDuplicates } from "@/lib/members/queries";

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/duplicates">) {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: "duplicates" });
  return { title: t("title") };
}

export default async function DuplicatesPage({
  params,
  searchParams,
}: PageProps<"/[locale]/admin/duplicates">) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);
  if (!(await getStaffSession())) return null;
  const decided = (await searchParams).decided === "1";
  const [t, pairs] = await Promise.all([
    getTranslations({ locale, namespace: "duplicates" }),
    listOpenDuplicates(),
  ]);
  const pct = new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", { style: "percent" });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-muted-foreground text-sm">{t("intro")}</p>
        <p className="text-sm font-medium" aria-live="polite">
          {t("openCount", { count: pairs.length })}
        </p>
      </div>
      {decided ? (
        <Alert role="status">
          <AlertDescription>{t("decided")}</AlertDescription>
        </Alert>
      ) : null}

      {pairs.length === 0 ? (
        <Card>
          <CardContent className="py-6">{t("none")}</CardContent>
        </Card>
      ) : (
        <ul className="space-y-2">
          {pairs.map((p) => (
            <li key={p.id}>
              <Link
                href={`/admin/duplicates/${p.id}`}
                className="bg-card hover:bg-muted grid gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-center"
              >
                {[p.a, p.b].map((m, i) => (
                  <div key={i} className="min-w-0">
                    <p className="text-muted-foreground text-xs">{i === 0 ? t("recordA") : t("recordB")}</p>
                    <p className="font-medium break-words">
                      {localized(locale, m.full_name_en, m.full_name_hi)}
                    </p>
                    <p className="text-muted-foreground text-sm break-words">
                      {[
                        m.father_or_husband_name_en,
                        m.rrs_numbers.length ? `RRS ${m.rrs_numbers.join(", ")}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                ))}
                <div className="text-sm sm:text-right">
                  {p.confidence != null ? (
                    <p>
                      {t("confidence")}: {pct.format(p.confidence)}
                    </p>
                  ) : null}
                  <span className="text-primary underline">{t("compare")} →</span>
                </div>
                {p.reason ? <p className="text-muted-foreground text-xs sm:col-span-3">{p.reason}</p> : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
