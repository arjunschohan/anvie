import { getTranslations, setRequestLocale } from "next-intl/server";

import { AdminNav } from "@/components/admin/admin-nav";
import { SignOutButton } from "@/components/admin/sign-out-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";

export async function generateMetadata({ params }: LayoutProps<"/[locale]/admin">) {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: "admin" });
  return { title: { template: `%s · ${t("title")}`, default: t("title") }, robots: { index: false } };
}

/**
 * Gate for everything under /admin. This decides what the UI shows; the
 * database (RLS) decides what data each role can actually read or change.
 */
export default async function AdminLayout({ children, params }: LayoutProps<"/[locale]/admin">) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "admin" });
  const tAuth = await getTranslations({ locale, namespace: "auth" });

  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-6">
        <Alert>
          <AlertTitle>{t("title")}</AlertTitle>
          <AlertDescription>{t("notConfigured")}</AlertDescription>
        </Alert>
      </div>
    );
  }

  const session = await getSession();
  if (!session) {
    return redirect({ href: `/login?next=${encodeURIComponent(`/${locale}/admin`)}`, locale });
  }

  if (!session.isStaff) {
    return (
      <div className="mx-auto w-full max-w-md space-y-4 px-4 py-6">
        <Alert>
          <AlertTitle>{tAuth("noAccessTitle")}</AlertTitle>
          <AlertDescription>{tAuth("noAccessBody")}</AlertDescription>
        </Alert>
        <SignOutButton locale={locale} label={tAuth("signOut")} />
      </div>
    );
  }

  const topRole = (["super_admin", "committee", "volunteer"] as const).find((r) =>
    session.roles.includes(r),
  )!;
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <AdminNav
          items={[
            { href: "/admin", label: t("nav.dashboard") },
            { href: "/admin/members", label: t("nav.members") },
            { href: "/admin/duplicates", label: t("nav.duplicates") },
            { href: "/admin/exports", label: t("nav.exports") },
          ]}
        />
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground hidden sm:inline">
            {t("signedInAs", { email: session.user.email ?? "" })} · {t(`roles.${topRole}`)}
          </span>
          <SignOutButton locale={locale} label={tAuth("signOut")} variant="ghost" />
        </div>
      </div>
      {children}
    </div>
  );
}
