import "server-only";

import { createClient } from "@/lib/supabase/server";

import { type MemberFilters, PAGE_SIZE } from "./filters";
import { PHOTO_BUCKET, SIGNED_URL_SECONDS, thumbPathOf } from "./photos";

// All reads go through the signed-in user's session, so RLS decides what
// comes back. A user without a staff role simply gets empty results.

const LIST_COLUMNS = `
  id, member_code, rrs_numbers, primary_rrs_no, full_name_en, full_name_hi,
  father_or_husband_name_en, relation_type, membership_status, verification_status, photo_path,
  gotra:gotras(name_en, name_hi),
  village:villages(name_en, name_hi, district),
  contacts:member_contacts(value, type, is_primary, is_valid),
  owners:business_owners(business:businesses(name, deleted_at))
`;

export async function listMembers(filters: MemberFilters) {
  const supabase = await createClient();
  const { data: hits, error } = await supabase.rpc("search_members", {
    p_query: filters.q,
    p_gotra_id: filters.gotra,
    p_village_id: filters.village,
    p_district: filters.district,
    p_area_id: filters.area,
    p_occupation: filters.occupation,
    p_category_id: filters.category,
    p_status: filters.status,
    p_limit: PAGE_SIZE,
    p_offset: (filters.page - 1) * PAGE_SIZE,
  });
  if (error) throw new Error(`search_members: ${error.message}`);

  const ids = (hits ?? []).map((h) => h.member_id);
  const total = Number(hits?.[0]?.total_count ?? 0);
  if (ids.length === 0) return { members: [], total, thumbs: new Map<string, string>() };

  const { data: rows, error: rowsError } = await supabase.from("members").select(LIST_COLUMNS).in("id", ids);
  if (rowsError) throw new Error(`members: ${rowsError.message}`);
  const byId = new Map((rows ?? []).map((r) => [r.id, r]));
  const members = ids.map((id) => byId.get(id)).filter((r) => r !== undefined);

  return { members, total, thumbs: await signedThumbs(members.map((m) => m.photo_path)) };
}

export type MemberListRow = Awaited<ReturnType<typeof listMembers>>["members"][number];

async function signedThumbs(paths: (string | null)[]) {
  const thumbs = new Map<string, string>();
  const wanted = paths.filter((p): p is string => Boolean(p));
  if (wanted.length === 0) return thumbs;
  const supabase = await createClient();
  const { data } = await supabase.storage
    .from(PHOTO_BUCKET)
    .createSignedUrls(wanted.map(thumbPathOf), SIGNED_URL_SECONDS);
  for (const [i, p] of wanted.entries()) {
    const url = data?.[i]?.signedUrl;
    if (url) thumbs.set(p, url);
  }
  return thumbs;
}

export async function getFilterOptions() {
  const supabase = await createClient();
  const [gotras, villages, areas, categories] = await Promise.all([
    supabase.from("gotras").select("id, name_en, name_hi").order("name_en"),
    supabase.from("villages").select("id, name_en, name_hi, district").order("name_en"),
    supabase.from("areas").select("id, name_en, name_hi").order("name_en"),
    supabase.from("business_categories").select("id, name_en, name_hi").order("name_en"),
  ]);
  const districts = [
    ...new Set((villages.data ?? []).map((v) => v.district).filter((d): d is string => !!d)),
  ].sort();
  return {
    gotras: gotras.data ?? [],
    villages: villages.data ?? [],
    areas: areas.data ?? [],
    categories: categories.data ?? [],
    districts,
  };
}

const DETAIL_COLUMNS = `
  *,
  gotra:gotras(id, name_en, name_hi),
  village:villages(id, name_en, name_hi, district),
  contacts:member_contacts(id, type, value, value_raw, is_primary, is_valid, invalid_reason, visibility),
  addresses(id, type, line1, line2, area_text, city, pincode, visibility, area:areas(name_en, name_hi)),
  owners:business_owners(role, business:businesses(id, name, slug, needs_owner, deleted_at,
    category:business_categories(name_en, name_hi),
    addresses(id, type, line1, line2, area_text, city, pincode))),
  terms:committee_terms(id, body, role, role_label, from_date, to_date),
  notes:member_notes(id, body, source, created_at),
  memberships(id, fy, type, amount, paid_on, receipt_no)
`;

export async function getMember(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("members").select(DETAIL_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(`member: ${error.message}`);
  return data;
}

export type MemberDetail = NonNullable<Awaited<ReturnType<typeof getMember>>>;

export async function getPhotoUrl(path: string | null) {
  if (!path) return null;
  const supabase = await createClient();
  const { data } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrl(path, SIGNED_URL_SECONDS);
  return data?.signedUrl ?? null;
}

/** Change history for a member and their contacts/addresses. RLS: Super Admin only. */
export async function getMemberHistory(id: string, limit = 50) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("audit_log")
    .select(
      "id, occurred_at, actor_id, actor_role, action, table_name, changed_fields, old_values, new_values, context",
    )
    .or(`record_id.eq.${id},new_values->>member_id.eq.${id},old_values->>member_id.eq.${id}`)
    .order("occurred_at", { ascending: false })
    .limit(limit);
  const rows = data ?? [];
  const actorIds = [...new Set(rows.map((r) => r.actor_id).filter((a): a is string => !!a))];
  const emails = new Map<string, string>();
  if (actorIds.length) {
    const { data: actors } = await supabase.rpc("audit_actor_emails", { p_ids: actorIds });
    for (const a of actors ?? []) emails.set(a.user_id, a.email);
  }
  return rows.map((r) => ({ ...r, actor_email: r.actor_id ? (emails.get(r.actor_id) ?? null) : null }));
}

export async function getDashboardCounts() {
  const supabase = await createClient();
  const count = async (build: (q: ReturnType<typeof base>) => ReturnType<typeof base>) => {
    const { count: c } = await build(base());
    return c ?? 0;
  };
  const base = () =>
    supabase.from("members").select("id", { count: "exact", head: true }).is("deleted_at", null);

  const [total, active, lifetime, prospect, unverified, claimed, duplicates, businesses] = await Promise.all([
    count((q) => q),
    count((q) => q.eq("membership_status", "active")),
    count((q) => q.eq("membership_status", "lifetime")),
    count((q) => q.eq("membership_status", "prospect")),
    count((q) => q.eq("verification_status", "unverified")),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .not("member_id", "is", null)
      .then((r) => r.count ?? 0),
    supabase
      .from("duplicate_candidates")
      .select("id", { count: "exact", head: true })
      .eq("status", "open")
      .then((r) => r.count ?? 0),
    supabase
      .from("businesses")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .then((r) => r.count ?? 0),
  ]);
  return { total, active, lifetime, prospect, unverified, claimed, duplicates, businesses };
}

export async function listOpenDuplicates() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("duplicate_candidates")
    .select(
      `id, reason, confidence, created_at,
       a:members!member_a_id(id, full_name_en, full_name_hi, rrs_numbers, father_or_husband_name_en),
       b:members!member_b_id(id, full_name_en, full_name_hi, rrs_numbers, father_or_husband_name_en)`,
    )
    .eq("status", "open")
    .order("confidence", { ascending: false, nullsFirst: false })
    .limit(200);
  if (error) throw new Error(`duplicates: ${error.message}`);
  return data ?? [];
}

export async function getCandidate(id: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("duplicate_candidates")
    .select("id, member_a_id, member_b_id, status, reason, confidence, decision_note")
    .eq("id", id)
    .maybeSingle();
  return data;
}
