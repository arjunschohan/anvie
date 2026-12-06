import { getTranslations } from "next-intl/server";

import type { Locale } from "@/i18n/routing";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Link } from "@/i18n/navigation";
import {
  type MemberFilters,
  MEMBERSHIP_STATUSES,
  OCCUPATIONS,
  hasActiveFilters,
} from "@/lib/members/filters";
import { localized } from "@/lib/localized";
import type { getFilterOptions } from "@/lib/members/queries";

type Options = Awaited<ReturnType<typeof getFilterOptions>>;

/** Plain GET form: works without JavaScript and keeps filters in the URL (shareable, back button works). */
export async function MemberFiltersForm({
  locale,
  filters,
  options,
}: {
  locale: Locale;
  filters: MemberFilters;
  options: Options;
}) {
  const t = await getTranslations({ locale, namespace: "members" });
  const tf = await getTranslations({ locale, namespace: "member.fields" });
  const ts = await getTranslations({ locale, namespace: "member.status" });
  const to = await getTranslations({ locale, namespace: "member.occupation" });
  const advancedOpen = Boolean(
    filters.gotra ||
    filters.village ||
    filters.district ||
    filters.area ||
    filters.occupation ||
    filters.category,
  );

  const select = (name: keyof MemberFilters, label: string, items: { value: string; label: string }[]) => (
    <div className="space-y-1">
      <Label htmlFor={`f-${name}`}>{label}</Label>
      <NativeSelect id={`f-${name}`} name={name} defaultValue={(filters[name] as string | undefined) ?? ""}>
        <option value="">{t("all")}</option>
        {items.map((i) => (
          <option key={i.value} value={i.value}>
            {i.label}
          </option>
        ))}
      </NativeSelect>
    </div>
  );

  return (
    <form method="get" role="search" className="space-y-3">
      <div className="flex gap-2">
        <Label htmlFor="f-q" className="sr-only">
          {t("searchLabel")}
        </Label>
        <Input
          id="f-q"
          name="q"
          type="search"
          defaultValue={filters.q ?? ""}
          placeholder={t("searchPlaceholder")}
          className="flex-1"
          autoComplete="off"
        />
        <Button type="submit" className="min-h-11">
          {t("searchButton")}
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {select(
          "status",
          tf("membershipStatus"),
          MEMBERSHIP_STATUSES.map((s) => ({ value: s, label: ts(s) })),
        )}
      </div>
      <details open={advancedOpen} className="rounded-md border p-3">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">
          {t("filters")}
        </summary>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {select(
            "gotra",
            tf("gotra"),
            options.gotras.map((g) => ({ value: g.id, label: localized(locale, g.name_en, g.name_hi) })),
          )}
          {select(
            "village",
            tf("village"),
            options.villages.map((v) => ({ value: v.id, label: localized(locale, v.name_en, v.name_hi) })),
          )}
          {select(
            "district",
            tf("district"),
            options.districts.map((d) => ({ value: d, label: d })),
          )}
          {select(
            "area",
            tf("area"),
            options.areas.map((a) => ({ value: a.id, label: localized(locale, a.name_en, a.name_hi) })),
          )}
          {select(
            "occupation",
            tf("occupation"),
            OCCUPATIONS.map((o) => ({ value: o, label: to(o) })),
          )}
          {select(
            "category",
            tf("category"),
            options.categories.map((c) => ({ value: c.id, label: localized(locale, c.name_en, c.name_hi) })),
          )}
        </div>
        <div className="mt-3 flex gap-2">
          <Button type="submit" variant="secondary" className="min-h-11">
            {t("applyFilters")}
          </Button>
        </div>
      </details>
      {hasActiveFilters(filters) ? (
        <Link
          href="/admin/members"
          className="text-primary inline-flex min-h-11 items-center text-sm underline"
        >
          {t("clearFilters")}
        </Link>
      ) : null}
    </form>
  );
}
