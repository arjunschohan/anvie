import { getTranslations, setRequestLocale } from "next-intl/server";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getSession } from "@/lib/auth";

import { SetPasswordForm } from "./set-password-form";

export default async function SetPasswordPage({ params }: PageProps<"/[locale]/set-password">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  // Reached through a one-time link that signs the person in first.
  const session = await getSession();
  if (!session) redirect({ href: "/login?error=linkExpired", locale: locale as Locale });

  const t = await getTranslations({ locale: locale as Locale, namespace: "auth" });
  return (
    <div className="mx-auto w-full max-w-sm px-4 py-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">{t("setPasswordTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <SetPasswordForm locale={locale} />
        </CardContent>
      </Card>
    </div>
  );
}
