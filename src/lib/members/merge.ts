/** Single-value fields the merge lets you pick from either record (matches merge_members() in SQL). */
export const MERGE_FIELDS = [
  "full_name_en",
  "full_name_hi",
  "father_or_husband_name_en",
  "father_or_husband_name_hi",
  "relation_type",
  "gender",
  "date_of_birth",
  "gotra_id",
  "native_village_id",
  "photo_path",
  "occupation_type",
  "membership_status",
  "admitted_on",
  "primary_rrs_no",
] as const;
export type MergeField = (typeof MERGE_FIELDS)[number];
export type Side = "a" | "b";

/**
 * Turns the form's choices into merge_members() arguments.
 * picks[field] says which record's value to use; fields not listed keep the
 * value of the record that stays.
 */
export function buildMerge(
  ids: { a: string; b: string },
  keep: Side,
  picks: Partial<Record<MergeField, Side>>,
): { p_keep: string; p_drop: string; p_choices: Record<string, "drop"> } {
  const drop: Side = keep === "a" ? "b" : "a";
  const p_choices: Record<string, "drop"> = {};
  for (const f of MERGE_FIELDS) {
    if (picks[f] === drop) p_choices[f] = "drop";
  }
  return { p_keep: ids[keep], p_drop: ids[drop], p_choices };
}

/** Reads keep + picks from the compare form. */
export function readMergeForm(formData: FormData): { keep: Side; picks: Partial<Record<MergeField, Side>> } {
  const keep: Side = formData.get("keep") === "b" ? "b" : "a";
  const picks: Partial<Record<MergeField, Side>> = {};
  for (const f of MERGE_FIELDS) {
    const v = formData.get(`pick_${f}`);
    if (v === "a" || v === "b") picks[f] = v;
  }
  return { keep, picks };
}
