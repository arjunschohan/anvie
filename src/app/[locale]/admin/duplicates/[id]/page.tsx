import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getStaffSession } from "@/lib/auth";
import { localized } from "@/lib/localized";
import { MERGE_FIELDS, type MergeField } from "@/lib/members/merge";
import { type MemberDetail, getCandidate, getMember, getPhotoUrl } from "@/lib/members/queries";

import { markDifferent, mergeCandidate } from "../actions";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ERRORS = ["forbidden", "alreadyDecided", "genericError"] as const;

const LABEL_KEYS: Record<MergeField, string> = {
  full_name_en: "fullNameEn",
  full_name_hi: "fullNameHi",
  father_or_husband_name_en: "fatherEn",
  father_or_husband_name_hi: "fatherHi",
  relation_type: "relationType",
  gender: "gender",
  date_of_birth: "dateOfBirth",
  gotra_id: "gotra",
  native_village_id: "village",
  photo_path: "photo",
  occupation_type: "occupation",
  membership_status: "membershipStatus",
  admitted_on: "admittedOn",
  primary_rrs_no: "primaryRrsNo",
};

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/duplicates/[id]">) {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: "duplicates" });
  return { title: t("compare") };
}

export default async function ComparePage({
  params,
  searchParams,
}: PageProps<"/[locale]/admin/duplicates/[id]">) {
  const { locale: raw, id } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);
  if (!(await getStaffSession())) return null;
  if (!UUID.test(id)) notFound();
  const sp = await searchParams;
  const error = ERRORS.find((e) => e === sp.error);

  const candidate = await getCandidate(id);
  if (!candidate) notFound();
  const [a, b] = await Promise.all([getMember(candidate.member_a_id), getMember(candidate.member_b_id)]);
  if (!a || !b) notFound();
  const [photoA, photoB, t, tf, tm, tAuth] = await Promise.all([
    getPhotoUrl(a.photo_path),
    getPhotoUrl(b.photo_path),
    getTranslations({ locale, namespace: "duplicates" }),
    getTranslations({ locale, namespace: "member.fields" }),
    getTranslations({ locale, namespace: "member" }),
    getTranslations({ locale, namespace: "auth" }),
  ]);
  const open = candidate.status === "open";

  const display = (m: MemberDetail, f: MergeField): string => {
    const v = m[f];
    if (v === null || v === undefined || v === "") return tm("notSet");
    switch (f) {
      case "gotra_id":
        return m.gotra ? localized(locale, m.gotra.name_en, m.gotra.name_hi) : String(v);
      case "native_village_id":
        return m.village ? localized(locale, m.village.name_en, m.village.name_hi) : String(v);
      case "membership_status":
        return tm(`status.${v}` as "status.active");
      case "occupation_type":
        return tm(`occupation.${v}` as "occupation.job");
      case "gender":
        return tm(`gender.${v}` as "gender.male");
      case "photo_path":
        return "📷";
      default:
        return String(v);
    }
  };
  const lists = (m: MemberDetail) => ({
    rrs: m.rrs_numbers.join(", ") || tm("notSet"),
    phones: m.contacts.map((c) => c.value).join(", ") || tm("notSet"),
    sources: m.source_entry_ids.join(", ") || tm("notSet"),
  });
  const la = lists(a);
  const lb = lists(b);

  return (
    <div className="space-y-4">
      <Link
        href="/admin/duplicates"
        className="text-primary inline-flex min-h-11 items-center text-sm underline"
      >
        ← {t("back")}
      </Link>
      <h1 className="text-2xl font-semibold">{t("compare")}</h1>
      {candidate.reason ? (
        <p className="text-muted-foreground text-sm">
          {t("reason")}: {candidate.reason}
        </p>
      ) : null}
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>
            {error === "genericError"
              ? tAuth("genericError")
              : error === "forbidden"
                ? tAuth("noAccessBody")
                : t(error)}
          </AlertDescription>
        </Alert>
      ) : null}
      {!open ? (
        <Alert>
          <AlertDescription>{t("alreadyDecided")}</AlertDescription>
        </Alert>
      ) : null}

      <form action={mergeCandidate.bind(null, id)} className="space-y-4">
        <input type="hidden" name="locale" value={locale} />
        <fieldset className="space-y-2">
          <legend className="font-medium">{t("keepWhich")}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["a", a, photoA],
                ["b", b, photoB],
              ] as const
            ).map(([side, m, photo]) => (
              <label
                key={side}
                className="bg-card has-[:checked]:border-primary flex cursor-pointer gap-3 rounded-lg border-2 p-3"
              >
                <input
                  type="radio"
                  name="keep"
                  value={side}
                  defaultChecked={side === "a"}
                  className="mt-1 size-5 shrink-0"
                />
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photo}
                    alt=""
                    width={64}
                    height={64}
                    className="size-16 rounded-md object-cover"
                  />
                ) : null}
                <span className="min-w-0">
                  <span className="text-muted-foreground block text-xs">
                    {side === "a" ? t("keepA") : t("keepB")}
                  </span>
                  <span className="block font-medium break-words">{m.full_name_en}</span>
                  <span className="text-muted-foreground block text-xs">{m.member_code}</span>
                  <Link href={`/admin/members/${m.id}`} className="text-primary text-sm underline">
                    {t("openRecord")} →
                  </Link>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <Card>
          <CardContent className="overflow-x-auto px-0 sm:px-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="p-2">{t("field")}</th>
                  <th className="p-2">{t("recordA")}</th>
                  <th className="p-2">{t("recordB")}</th>
                </tr>
              </thead>
              <tbody>
                {MERGE_FIELDS.map((f) => {
                  const va = display(a, f);
                  const vb = display(b, f);
                  const differs = a[f] !== b[f] && !(f === "photo_path");
                  return (
                    <tr key={f} className={differs ? "bg-accent/40 border-b" : "border-b"}>
                      <th scope="row" className="p-2 text-left font-normal">
                        {tf(LABEL_KEYS[f] as "fullNameEn")}
                        {differs ? (
                          <span className="text-muted-foreground block text-xs">{t("differs")}</span>
                        ) : null}
                      </th>
                      {(["a", "b"] as const).map((side) => (
                        <td key={side} className="p-2 align-top break-words">
                          {differs ? (
                            <label className="flex min-h-11 cursor-pointer items-center gap-2">
                              <input
                                type="radio"
                                name={`pick_${f}`}
                                value={side}
                                defaultChecked={side === "a"}
                                className="size-5 shrink-0"
                                aria-label={`${t("choose")}: ${side === "a" ? va : vb}`}
                              />
                              <span>{side === "a" ? va : vb}</span>
                            </label>
                          ) : (
                            <span>{side === "a" ? va : vb}</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })}
                {(
                  [
                    [tf("rrsNumbers"), la.rrs, lb.rrs],
                    [tf("phone"), la.phones, lb.phones],
                    [tf("sourceEntryIds"), la.sources, lb.sources],
                  ] as const
                ).map(([label, x, y]) => (
                  <tr key={label} className="border-b">
                    <th scope="row" className="p-2 text-left font-normal">
                      {label}
                      <span className="text-muted-foreground block text-xs">{t("both")}</span>
                    </th>
                    <td className="p-2 break-words">{x}</td>
                    <td className="p-2 break-words">{y}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("sameTitle")}</CardTitle>
            <CardDescription>
              {t("sameHelp")} {t("photoKept")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button type="submit" disabled={!open} className="min-h-11">
              {t("merge")}
            </Button>
          </CardContent>
        </Card>
      </form>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("differentTitle")}</CardTitle>
          <CardDescription>{t("differentHelp")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={markDifferent.bind(null, id)} className="space-y-3">
            <input type="hidden" name="locale" value={locale} />
            <div className="space-y-1">
              <Label htmlFor="note" className="sr-only">
                {t("notePlaceholder")}
              </Label>
              <Textarea id="note" name="note" rows={2} maxLength={500} placeholder={t("notePlaceholder")} />
            </div>
            <Button type="submit" variant="outline" disabled={!open} className="min-h-11">
              {t("different")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
