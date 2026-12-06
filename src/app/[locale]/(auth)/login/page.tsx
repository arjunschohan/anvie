import { getTranslations, setRequestLocale } from "next-intl/server";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getSession, safeNextPath } from "@/lib/auth";

import { LoginForm } from "./login-form";

export async function generateMetadata({ params }: PageProps<"/[locale]/login">) {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: "auth" });
  return { title: t("loginTitle"), robots: { index: false } };
}

export default async function LoginPage({ params, searchParams }: PageProps<"/[locale]/login">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const sp = await searchParams;
  const next = safeNextPath(sp.next, "");
  const error = sp.error === "linkExpired" ? "linkExpired" : undefined;

  const session = await getSession();
  if (session?.isStaff) redirect({ href: "/admin", locale: locale as Locale });

  const t = await getTranslations({ locale: locale as Locale, namespace: "auth" });
  return (
    <div className="mx-auto w-full max-w-sm px-4 py-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">{t("loginTitle")}</CardTitle>
          <CardDescription>{t("loginIntro")}</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm locale={locale} next={next || undefined} initialError={error} />
        </CardContent>
      </Card>
    </div>
  );
}
