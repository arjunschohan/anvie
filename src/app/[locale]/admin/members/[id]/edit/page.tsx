import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getSession, getStaffSession } from "@/lib/auth";
import { localized } from "@/lib/localized";
import { getFilterOptions, getMember } from "@/lib/members/queries";

import { addContact, makePrimaryContact, removeContact } from "./actions";
import { MemberForm } from "./member-form";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOTICES = ["phoneAdded", "phoneRemoved"] as const;
const ERRORS = ["phoneInvalid", "phoneExists", "invalid", "forbidden", "genericError"] as const;

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/members/[id]/edit">) {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: "edit" });
  return { title: t("title") };
}

export default async function EditMemberPage({
  params,
  searchParams,
}: PageProps<"/[locale]/admin/members/[id]/edit">) {
  const { locale: raw, id } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);
  if (!(await getStaffSession())) return null;
  if (!UUID.test(id)) notFound();
  const sp = await searchParams;

  const [member, session, options] = await Promise.all([getMember(id), getSession(), getFilterOptions()]);
  if (!member) notFound();
  const [t, tAuth] = await Promise.all([
    getTranslations({ locale, namespace: "edit" }),
    getTranslations({ locale, namespace: "auth" }),
  ]);

  if (member.deleted_at) {
    return (
      <Alert>
        <AlertDescription>{t("forbidden")}</AlertDescription>
      </Alert>
    );
  }

  const notice = NOTICES.find((n) => n === sp.notice);
  const error = ERRORS.find((e) => e === sp.error);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link
        href={`/admin/members/${id}`}
        className="text-primary inline-flex min-h-11 items-center text-sm underline"
      >
        ← {member.full_name_en}
      </Link>
      <h1 className="text-2xl font-semibold">{t("title")}</h1>

      <MemberForm
        memberId={id}
        locale={locale}
        isAdmin={Boolean(session?.isAdmin)}
        gotras={options.gotras.map((g) => ({ value: g.id, label: localized(locale, g.name_en, g.name_hi) }))}
        villages={options.villages.map((v) => ({
          value: v.id,
          label: `${localized(locale, v.name_en, v.name_hi)}${v.district ? ` (${v.district})` : ""}`,
        }))}
        values={{
          salutation: member.salutation ?? "",
          first_name: member.first_name ?? "",
          full_name_en: member.full_name_en,
          full_name_hi: member.full_name_hi ?? "",
          father_or_husband_name_en: member.father_or_husband_name_en ?? "",
          father_or_husband_name_hi: member.father_or_husband_name_hi ?? "",
          relation_type: member.relation_type ?? "",
          gender: member.gender ?? "",
          date_of_birth: member.date_of_birth ?? "",
          gotra_id: member.gotra_id ?? "",
          native_village_id: member.native_village_id ?? "",
          occupation_type: member.occupation_type ?? "",
          membership_status: member.membership_status,
          admitted_on: member.admitted_on ?? "",
          is_outstation: member.is_outstation,
          rrs_numbers: member.rrs_numbers.join(", "),
          primary_rrs_no: member.primary_rrs_no ?? "",
          verification_status: member.verification_status,
          directory_consent: member.directory_consent,
        }}
      />

      <Card id="phones">
        <CardHeader>
          <CardTitle className="text-lg">{t("phones")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {notice ? (
            <Alert>
              <AlertDescription>{t(notice)}</AlertDescription>
            </Alert>
          ) : null}
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>
                {error === "genericError" ? tAuth("genericError") : t(error)}
              </AlertDescription>
            </Alert>
          ) : null}

          <ul className="divide-y">
            {member.contacts.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="break-all tabular-nums">{c.is_valid ? c.value : (c.value_raw ?? c.value)}</p>
                  <p className="text-muted-foreground text-xs">
                    {t(`contactTypes.${c.type}` as "contactTypes.mobile")}
                    {c.is_primary ? " · ★" : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  {!c.is_primary ? (
                    <form action={makePrimaryContact.bind(null, id)}>
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="contact_id" value={c.id} />
                      <Button type="submit" variant="outline" className="min-h-11">
                        {t("makePrimary")}
                      </Button>
                    </form>
                  ) : null}
                  <form action={removeContact.bind(null, id)}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="contact_id" value={c.id} />
                    <Button
                      type="submit"
                      variant="outline"
                      className="min-h-11"
                      aria-label={`${t("remove")} ${c.value}`}
                    >
                      {t("remove")}
                    </Button>
                  </form>
                </div>
              </li>
            ))}
          </ul>

          <form
            action={addContact.bind(null, id)}
            className="grid gap-3 sm:grid-cols-[1fr_10rem_auto] sm:items-end"
          >
            <input type="hidden" name="locale" value={locale} />
            <div className="space-y-1">
              <Label htmlFor="new-phone">{t("newPhone")}</Label>
              <Input id="new-phone" name="value" inputMode="tel" autoComplete="off" required maxLength={60} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="new-phone-type">{t("phoneType")}</Label>
              <NativeSelect id="new-phone-type" name="type" defaultValue="mobile">
                {(["mobile", "whatsapp", "landline", "email"] as const).map((ct) => (
                  <option key={ct} value={ct}>
                    {t(`contactTypes.${ct}`)}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <Button type="submit" variant="secondary" className="min-h-11">
              {t("addPhone")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
