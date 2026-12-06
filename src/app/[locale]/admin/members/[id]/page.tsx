import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";

import { StatusBadge } from "@/components/admin/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getSession, getStaffSession } from "@/lib/auth";
import { localized } from "@/lib/localized";
import { getMember, getMemberHistory, getPhotoUrl } from "@/lib/members/queries";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/members/[id]">) {
  const { id } = await params;
  const member = UUID.test(id) && (await getStaffSession()) ? await getMember(id) : null;
  return { title: member?.full_name_en ?? "—" };
}

export default async function MemberProfilePage({
  params,
  searchParams,
}: PageProps<"/[locale]/admin/members/[id]">) {
  const { locale: raw, id } = await params;
  const sp = await searchParams;
  const saved = sp.saved === "1";
  const merged = sp.merged === "1";
  const locale = raw as Locale;
  setRequestLocale(locale);
  if (!(await getStaffSession())) return null;
  if (!UUID.test(id)) notFound();

  const [member, session] = await Promise.all([getMember(id), getSession()]);
  if (!member) notFound();
  const [photoUrl, history] = await Promise.all([
    getPhotoUrl(member.photo_path),
    session?.isSuperAdmin ? getMemberHistory(id) : Promise.resolve([]),
  ]);

  const [t, tf, tm, tEdit, tDup] = await Promise.all([
    getTranslations({ locale, namespace: "profile" }),
    getTranslations({ locale, namespace: "member.fields" }),
    getTranslations({ locale, namespace: "member" }),
    getTranslations({ locale, namespace: "edit" }),
    getTranslations({ locale, namespace: "duplicates" }),
  ]);
  const dash = tm("notSet");
  const date = (d: string | null) =>
    d
      ? new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { dateStyle: "medium" }).format(
          new Date(d),
        )
      : dash;
  const dateTime = (d: string) =>
    new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(d));
  const name = localized(locale, member.full_name_en, member.full_name_hi);
  const relation = member.relation_type
    ? tm(`relation.${member.relation_type.slice(0, 1).toLowerCase()}o` as "relation.so")
    : null;
  const businesses = member.owners.map((o) => o.business).filter((b) => b && !b.deleted_at);

  return (
    <div className="space-y-4">
      <Link
        href="/admin/members"
        className="text-primary inline-flex min-h-11 items-center text-sm underline"
      >
        ← {t("back")}
      </Link>

      {merged ? (
        <Alert role="status">
          <AlertDescription>{tDup("mergedNotice")}</AlertDescription>
        </Alert>
      ) : null}
      {saved ? (
        <Alert role="status">
          <AlertDescription>{tEdit("saved")}</AlertDescription>
        </Alert>
      ) : null}

      {member.merged_into_id ? (
        <Alert>
          <AlertDescription className="flex flex-wrap items-center gap-2">
            {t("mergedInto")}
            <Link href={`/admin/members/${member.merged_into_id}`} className="text-primary underline">
              {t("openMerged")}
            </Link>
          </AlertDescription>
        </Alert>
      ) : member.deleted_at ? (
        <Alert>
          <AlertDescription>{t("deleted")}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {photoUrl ? (
          // Signed URL from private storage (rule 8); not cached by next/image.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt={t("photoAlt", { name })}
            className="size-32 shrink-0 rounded-lg border object-cover"
            width={128}
            height={128}
          />
        ) : (
          <div className="bg-muted text-muted-foreground flex size-32 shrink-0 items-center justify-center rounded-lg text-xs">
            {t("noPhoto")}
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold break-words">{name}</h1>
            <StatusBadge status={member.membership_status} />
          </div>
          {member.father_or_husband_name_en ? (
            <p className="text-muted-foreground break-words">
              {relation ?? ""}{" "}
              {localized(locale, member.father_or_husband_name_en, member.father_or_husband_name_hi)}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2 text-sm">
            <Badge variant="outline">{member.member_code}</Badge>
            {member.rrs_numbers.map((n) => (
              <Badge key={n} variant={n === member.primary_rrs_no ? "secondary" : "outline"}>
                RRS {n}
              </Badge>
            ))}
            <Badge variant="outline">
              {tm(`verification.${member.verification_status}` as "verification.unverified")}
            </Badge>
          </div>
          {!member.deleted_at ? (
            <Link
              href={`/admin/members/${member.id}/edit`}
              className="bg-primary text-primary-foreground inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
            >
              {t("edit")}
            </Link>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title={t("details")}>
          <dl className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
            <Field label={tf("fullNameHi")} value={member.full_name_hi ?? dash} />
            <Field
              label={tf("gotra")}
              value={
                member.gotra
                  ? localized(locale, member.gotra.name_en, member.gotra.name_hi)
                  : (member.gotra_raw ?? dash)
              }
            />
            <Field
              label={tf("village")}
              value={
                member.village
                  ? `${localized(locale, member.village.name_en, member.village.name_hi)}${member.village.district ? `, ${member.village.district}` : ""}`
                  : (member.native_village_raw ?? dash)
              }
            />
            <Field
              label={tf("occupation")}
              value={
                member.occupation_type ? tm(`occupation.${member.occupation_type}` as "occupation.job") : dash
              }
            />
            <Field
              label={tf("gender")}
              value={member.gender ? tm(`gender.${member.gender}` as "gender.male") : dash}
            />
            <Field label={tf("dateOfBirth")} value={date(member.date_of_birth)} />
            <Field label={tf("admittedOn")} value={date(member.admitted_on)} />
            <Field label={tf("outstation")} value={member.is_outstation ? tm("yes") : tm("no")} />
            <Field
              label={tf("directoryConsent")}
              value={tm(`consent.${member.directory_consent}` as "consent.none")}
            />
            <Field
              label={tf("dataSource")}
              value={tm(`dataSource.${member.data_source}` as "dataSource.import")}
            />
          </dl>
        </Section>

        <Section title={t("contacts")}>
          {member.contacts.length === 0 ? (
            <Empty>{t("noContacts")}</Empty>
          ) : (
            <ul className="divide-y">
              {member.contacts
                .toSorted((a, b) => Number(b.is_primary) - Number(a.is_primary))
                .map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div className="min-w-0">
                      <p className="break-all tabular-nums">
                        {c.is_valid ? c.value : (c.value_raw ?? c.value)}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {c.is_primary ? `${t("primary")} · ` : ""}
                        {tm(`visibility.${c.visibility}` as "visibility.members")}
                        {!c.is_valid ? ` · ${t("invalidPhone", { reason: c.invalid_reason ?? "?" })}` : ""}
                      </p>
                    </div>
                    {c.is_valid && c.type !== "email" ? (
                      <div className="flex gap-2">
                        <a
                          href={`tel:${c.value}`}
                          className="hover:bg-muted inline-flex min-h-11 items-center rounded-md border px-3 text-sm"
                        >
                          {t("call")}
                        </a>
                        {c.type === "mobile" ? (
                          <a
                            href={`https://wa.me/${c.value.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noreferrer"
                            className="hover:bg-muted inline-flex min-h-11 items-center rounded-md border px-3 text-sm"
                          >
                            {t("whatsapp")}
                          </a>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                ))}
            </ul>
          )}
        </Section>

        <Section title={t("addresses")}>
          {member.addresses.length === 0 ? (
            <Empty>{t("noAddresses")}</Empty>
          ) : (
            <ul className="space-y-3">
              {member.addresses.map((a) => (
                <li key={a.id}>
                  <p className="text-muted-foreground text-xs">
                    {tm(`addressType.${a.type}` as "addressType.residence")} ·{" "}
                    {tm(`visibility.${a.visibility}` as "visibility.private")}
                  </p>
                  <p className="break-words">
                    {[
                      a.line1,
                      a.line2,
                      a.area ? localized(locale, a.area.name_en, a.area.name_hi) : a.area_text,
                      a.city,
                      a.pincode,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={t("businesses")}>
          {businesses.length === 0 ? (
            <Empty>{t("noBusinesses")}</Empty>
          ) : (
            <ul className="space-y-3">
              {businesses.map((b) => (
                <li key={b!.id}>
                  <p className="font-medium break-words">{b!.name}</p>
                  {b!.category ? (
                    <p className="text-muted-foreground text-xs">
                      {localized(locale, b!.category.name_en, b!.category.name_hi)}
                    </p>
                  ) : null}
                  {b!.addresses.map((a) => (
                    <p key={a.id} className="text-sm break-words">
                      {[a.line1, a.line2, a.area_text, a.city, a.pincode].filter(Boolean).join(", ")}
                    </p>
                  ))}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={t("committeeRoles")}>
          {member.terms.length === 0 ? (
            <Empty>{t("noCommittee")}</Empty>
          ) : (
            <ul className="space-y-1">
              {member.terms.map((term) => (
                <li key={term.id}>
                  {term.role_label ?? term.role} · {term.body}
                  {term.from_date
                    ? ` (${date(term.from_date)} – ${term.to_date ? date(term.to_date) : ""})`
                    : ""}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={t("sources")}>
          <p className="text-sm break-words">
            {member.source_entry_ids.length ? member.source_entry_ids.join(", ") : dash}
          </p>
        </Section>

        {session?.isAdmin ? (
          <Section title={t("notes")}>
            {member.notes.length === 0 ? (
              <Empty>{t("noNotes")}</Empty>
            ) : (
              <ul className="space-y-2">
                {member.notes.map((n) => (
                  <li key={n.id} className="text-sm">
                    <p className="whitespace-pre-line">{n.body}</p>
                    <p className="text-muted-foreground text-xs">{dateTime(n.created_at)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        ) : null}
      </div>

      {session?.isSuperAdmin ? (
        <Section title={t("history")}>
          {history.length === 0 ? (
            <Empty>{t("noHistory")}</Empty>
          ) : (
            <>
              <ol className="divide-y">
                {history.map((h) => (
                  <li key={h.id} className="space-y-1 py-2 text-sm">
                    <p className="font-medium">
                      {t(`historyAction.${h.action}` as "historyAction.UPDATE")} ·{" "}
                      {t.has(`tableNames.${h.table_name}` as "tableNames.members")
                        ? t(`tableNames.${h.table_name}` as "tableNames.members")
                        : h.table_name}
                    </p>
                    {h.action === "UPDATE" && h.changed_fields?.length ? (
                      <ul className="text-muted-foreground text-xs">
                        {h.changed_fields.map((f) => (
                          <li key={f} className="break-all">
                            {t("fieldChange", {
                              field: f,
                              from: show((h.old_values as Record<string, unknown> | null)?.[f]),
                              to: show((h.new_values as Record<string, unknown> | null)?.[f]),
                            })}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <p className="text-muted-foreground text-xs">
                      {t("historyBy", { when: dateTime(h.occurred_at), who: h.actor_email ?? t("system") })}
                    </p>
                  </li>
                ))}
              </ol>
              {history.length >= 50 ? (
                <p className="text-muted-foreground text-xs">{t("showingLatest", { count: 50 })}</p>
              ) : null}
            </>
          )}
        </Section>
      ) : null}
    </div>
  );
}

function show(v: unknown): string {
  if (v === null || v === undefined || v === "") return "∅";
  const s = typeof v === "string" ? v : JSON.stringify(v);
  return s.length > 80 ? `${s.slice(0, 77)}…` : s;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="break-words">{value}</dd>
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-muted-foreground text-sm">{children}</p>;
}
