import { Briefcase, CalendarDays, MapPin, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";

import type { Locale } from "@/i18n/routing";

export default function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = use(params);
  setRequestLocale(locale as Locale); // validated in the layout
  const t = useTranslations();

  const features = [
    { icon: Users, text: t("home.featureDirectory") },
    { icon: Briefcase, text: t("home.featureBusiness") },
    { icon: CalendarDays, text: t("home.featureMembership") },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-6">
      <section className="space-y-3">
        <h1 className="text-2xl leading-snug font-bold sm:text-3xl">{t("home.heroTitle")}</h1>
        <p className="text-muted-foreground text-lg">{t("home.heroBody")}</p>
      </section>

      <section aria-labelledby="coming-soon" className="bg-card rounded-xl border p-5">
        <h2 id="coming-soon" className="mb-3 text-lg font-semibold">
          {t("home.comingSoonTitle")}
        </h2>
        <ul className="space-y-3">
          {features.map(({ icon: Icon, text }) => (
            <li key={text} className="flex gap-3">
              <Icon aria-hidden="true" className="text-primary mt-0.5 size-5 shrink-0" />
              <span>{text}</span>
            </li>
          ))}
        </ul>
        <p className="bg-accent text-accent-foreground mt-4 rounded-md p-3 text-sm">{t("home.joinNote")}</p>
      </section>

      <section aria-labelledby="about" className="space-y-2">
        <h2 id="about" className="text-lg font-semibold">
          {t("about.title")}
        </h2>
        <p>{t("about.body")}</p>
        <p className="text-muted-foreground text-sm">
          <span className="text-foreground font-medium">{t("about.regLabel")}:</span> {t("about.regValue")}
        </p>
      </section>

      <section aria-labelledby="office" className="space-y-2">
        <h2 id="office" className="text-lg font-semibold">
          {t("contact.title")}
        </h2>
        <p className="flex gap-2">
          <MapPin aria-hidden="true" className="text-primary mt-1 size-5 shrink-0" />
          <span>{t("contact.address")}</span>
        </p>
      </section>
    </div>
  );
}
