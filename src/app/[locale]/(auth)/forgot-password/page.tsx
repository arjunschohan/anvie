import { getTranslations, setRequestLocale } from "next-intl/server";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Locale } from "@/i18n/routing";

import { ForgotForm } from "./forgot-form";

export default async function ForgotPasswordPage({ params }: PageProps<"/[locale]/forgot-password">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations({ locale: locale as Locale, namespace: "auth" });
  return (
    <div className="mx-auto w-full max-w-sm px-4 py-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">{t("forgotTitle")}</CardTitle>
          <CardDescription>{t("forgotIntro")}</CardDescription>
        </CardHeader>
        <CardContent>
          <ForgotForm locale={locale} />
        </CardContent>
      </Card>
    </div>
  );
}
