import { getTranslations, setRequestLocale } from "next-intl/server";

import { StatusBadge } from "@/components/admin/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getSession, getStaffSession } from "@/lib/auth";
import { PAGE_SIZE, filtersToQuery, hasActiveFilters, parseMemberFilters } from "@/lib/members/filters";
import { type MemberListRow, getFilterOptions, listMembers } from "@/lib/members/queries";
import { localized } from "@/lib/localized";

import { CopyPhonesButton } from "./copy-phones-button";
import { MemberFiltersForm } from "./member-filters";

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/members">) {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: "members" });
  return { title: t("title") };
}

function mainPhone(m: MemberListRow) {
  const mobiles = m.contacts.filter((c) => c.is_valid);
  return (mobiles.find((c) => c.is_primary) ?? mobiles[0])?.value ?? null;
}

function firms(m: MemberListRow) {
  return m.owners
    .map((o) => o.business)
    .filter((b) => b && !b.deleted_at)
    .map((b) => b!.name)
    .join(", ");
}

function rrs(m: MemberListRow) {
  return m.rrs_numbers.length ? m.rrs_numbers.join(", ") : null;
}

export default async function MembersPage({ params, searchParams }: PageProps<"/[locale]/admin/members">) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);
  if (!(await getStaffSession())) return null;
  const filters = parseMemberFilters(await searchParams);
  const [t, tf, session, options, result] = await Promise.all([
    getTranslations({ locale, namespace: "members" }),
    getTranslations({ locale, namespace: "member.fields" }),
    getSession(),
    getFilterOptions(),
    listMembers(filters),
  ]);
  const { members, total, thumbs } = result;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const dash = "—";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="text-muted-foreground text-sm" aria-live="polite">
            {t("resultsCount", { count: total })}
          </p>
        </div>
        {session?.isAdmin && members.length > 0 ? (
          <CopyPhonesButton memberIds={members.map((m) => m.id)} />
        ) : null}
      </div>

      <MemberFiltersForm locale={locale} filters={filters} options={options} />

      {members.length === 0 ? (
        <Card>
          <CardContent className="space-y-1 py-6">
            <p className="font-medium">
              {hasActiveFilters(filters) || filters.page > 1 ? t("noResultsTitle") : t("emptyTitle")}
            </p>
            <p className="text-muted-foreground text-sm">
              {hasActiveFilters(filters) || filters.page > 1 ? t("noResultsBody") : t("emptyBody")}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Phones / small screens: cards */}
          <ul className="space-y-2 md:hidden">
            {members.map((m) => (
              <li key={m.id}>
                <Link
                  href={`/admin/members/${m.id}`}
                  className="bg-card hover:bg-muted flex gap-3 rounded-lg border p-3"
                >
                  <Thumb url={m.photo_path ? thumbs.get(m.photo_path) : undefined} />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium break-words">
                        {localized(locale, m.full_name_en, m.full_name_hi)}
                      </p>
                      <StatusBadge status={m.membership_status} />
                    </div>
                    {m.father_or_husband_name_en ? (
                      <p className="text-muted-foreground text-sm break-words">
                        {m.relation_type ?? ""} {m.father_or_husband_name_en}
                      </p>
                    ) : null}
                    <p className="text-muted-foreground text-sm break-words">
                      {[
                        rrs(m) && `RRS ${rrs(m)}`,
                        m.gotra && localized(locale, m.gotra.name_en, m.gotra.name_hi),
                        m.village && localized(locale, m.village.name_en, m.village.name_hi),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {firms(m) ? <p className="text-sm break-words">{firms(m)}</p> : null}
                    {mainPhone(m) ? <p className="text-sm tabular-nums">{mainPhone(m)}</p> : null}
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {/* Desktop: table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <span className="sr-only">{tf("photo")}</span>
                  </TableHead>
                  <TableHead>{tf("fullNameEn")}</TableHead>
                  <TableHead>{tf("rrsNumbers")}</TableHead>
                  <TableHead>{tf("gotra")}</TableHead>
                  <TableHead>{tf("village")}</TableHead>
                  <TableHead>{tf("firm")}</TableHead>
                  <TableHead>{tf("phone")}</TableHead>
                  <TableHead>{tf("membershipStatus")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell>
                      <Thumb url={m.photo_path ? thumbs.get(m.photo_path) : undefined} />
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      <Link
                        href={`/admin/members/${m.id}`}
                        className="text-primary font-medium underline-offset-4 hover:underline"
                      >
                        {localized(locale, m.full_name_en, m.full_name_hi)}
                      </Link>
                      {m.father_or_husband_name_en ? (
                        <div className="text-muted-foreground text-xs">
                          {m.relation_type ?? ""} {m.father_or_husband_name_en}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell className="tabular-nums">{rrs(m) ?? dash}</TableCell>
                    <TableCell>
                      {m.gotra ? localized(locale, m.gotra.name_en, m.gotra.name_hi) : dash}
                    </TableCell>
                    <TableCell>
                      {m.village ? localized(locale, m.village.name_en, m.village.name_hi) : dash}
                      {m.village?.district ? (
                        <div className="text-muted-foreground text-xs">{m.village.district}</div>
                      ) : null}
                    </TableCell>
                    <TableCell className="max-w-56 whitespace-normal">{firms(m) || dash}</TableCell>
                    <TableCell className="tabular-nums">{mainPhone(m) ?? dash}</TableCell>
                    <TableCell>
                      <StatusBadge status={m.membership_status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {pages > 1 ? (
        <nav
          aria-label={t("page", { page: filters.page, pages })}
          className="flex items-center justify-between gap-2"
        >
          {filters.page > 1 ? (
            <Link
              href={`/admin/members${filtersToQuery({ ...filters, page: filters.page - 1 })}`}
              className="hover:bg-muted inline-flex min-h-11 items-center rounded-md border px-4 text-sm"
            >
              ← {t("previous")}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted-foreground text-sm">{t("page", { page: filters.page, pages })}</span>
          {filters.page < pages ? (
            <Link
              href={`/admin/members${filtersToQuery({ ...filters, page: filters.page + 1 })}`}
              className="hover:bg-muted inline-flex min-h-11 items-center rounded-md border px-4 text-sm"
            >
              {t("next")} →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </div>
  );
}

function Thumb({ url }: { url?: string }) {
  if (!url) {
    return <div aria-hidden="true" className="bg-muted size-12 shrink-0 rounded-md" />;
  }
  // Signed URL from private storage; next/image would cache it beyond its lifetime.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" width={48} height={48} className="size-12 shrink-0 rounded-md object-cover" />;
}
