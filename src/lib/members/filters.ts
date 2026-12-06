import { z } from "zod";

export const PAGE_SIZE = 25;

export const MEMBERSHIP_STATUSES = [
  "prospect",
  "pending",
  "active",
  "lapsed",
  "lifetime",
  "deceased",
  "left",
] as const;
export const OCCUPATIONS = [
  "business",
  "job",
  "professional",
  "student",
  "homemaker",
  "retired",
  "other",
] as const;

const uuid = z.uuid().optional().catch(undefined);
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .catch(undefined)
    .transform((v) => (v ? v : undefined));

const schema = z.object({
  q: text(100),
  gotra: uuid,
  village: uuid,
  district: text(60),
  area: uuid,
  occupation: z.enum(OCCUPATIONS).optional().catch(undefined),
  category: uuid,
  status: z.enum(MEMBERSHIP_STATUSES).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).catch(1).default(1),
});

export type MemberFilters = z.infer<typeof schema>;

/** Reads the members-list filters from the URL. Bad values are ignored, never an error. */
export function parseMemberFilters(
  searchParams: Record<string, string | string[] | undefined>,
): MemberFilters {
  const first = Object.fromEntries(
    Object.entries(searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
  );
  return schema.parse(first);
}

/** Builds a query string for the list, e.g. for paging links. Empty values are left out. */
export function filtersToQuery(filters: Partial<MemberFilters>): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (v === undefined || v === "" || (k === "page" && v === 1)) continue;
    params.set(k, String(v));
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

export function hasActiveFilters(f: MemberFilters): boolean {
  return Boolean(
    f.q || f.gotra || f.village || f.district || f.area || f.occupation || f.category || f.status,
  );
}
