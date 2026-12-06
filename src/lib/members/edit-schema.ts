import { z } from "zod";

import { MEMBERSHIP_STATUSES, OCCUPATIONS } from "./filters";

/** "" → null; trims. */
const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v));
const optEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.union([z.literal("").transform(() => null), z.enum(values)]);
const optUuid = z.union([z.literal("").transform(() => null), z.uuid()]);
const optDate = z.union([
  z.literal("").transform(() => null),
  z.iso.date().refine((d) => d >= "1900-01-01" && d <= "2100-12-31"),
]);

export const VERIFICATION = ["unverified", "member-confirmed", "committee-verified"] as const;
export const CONSENT = ["none", "given", "offline", "withdrawn"] as const;

/** Fields a volunteer or admin can edit on the member form. */
export const memberEditSchema = z
  .object({
    salutation: optText(20),
    first_name: optText(60),
    full_name_en: z.string().trim().min(1).max(120),
    full_name_hi: optText(120),
    father_or_husband_name_en: optText(120),
    father_or_husband_name_hi: optText(120),
    relation_type: optEnum(["S/O", "D/O", "W/O"] as const),
    gender: optEnum(["male", "female", "other"] as const),
    date_of_birth: optDate,
    gotra_id: optUuid,
    native_village_id: optUuid,
    occupation_type: optEnum(OCCUPATIONS),
    membership_status: z.enum(MEMBERSHIP_STATUSES),
    admitted_on: optDate,
    is_outstation: z.boolean(),
    rrs_numbers: z
      .string()
      .max(200)
      .transform((v) => [
        ...new Set(
          v
            .split(/[,\s]+/)
            .map((x) => x.trim())
            .filter(Boolean),
        ),
      ])
      .pipe(z.array(z.string().regex(/^[A-Za-z0-9/-]{1,20}$/))),
    primary_rrs_no: optText(20),
    verification_status: z.enum(VERIFICATION),
    directory_consent: z.enum(CONSENT),
    consent_note: optText(500),
  })
  .superRefine((v, ctx) => {
    if (v.primary_rrs_no && !v.rrs_numbers.includes(v.primary_rrs_no)) {
      ctx.addIssue({ code: "custom", path: ["primary_rrs_no"], message: "primaryHelp" });
    }
  });

export type MemberEdit = z.infer<typeof memberEditSchema>;

export function formToObject(formData: FormData) {
  const get = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v : "";
  };
  return {
    salutation: get("salutation"),
    first_name: get("first_name"),
    full_name_en: get("full_name_en"),
    full_name_hi: get("full_name_hi"),
    father_or_husband_name_en: get("father_or_husband_name_en"),
    father_or_husband_name_hi: get("father_or_husband_name_hi"),
    relation_type: get("relation_type"),
    gender: get("gender"),
    date_of_birth: get("date_of_birth"),
    gotra_id: get("gotra_id"),
    native_village_id: get("native_village_id"),
    occupation_type: get("occupation_type"),
    membership_status: get("membership_status"),
    admitted_on: get("admitted_on"),
    is_outstation: formData.get("is_outstation") === "on",
    rrs_numbers: get("rrs_numbers"),
    primary_rrs_no: get("primary_rrs_no"),
    verification_status: get("verification_status"),
    directory_consent: get("directory_consent"),
    consent_note: get("consent_note"),
  };
}

/** Only the columns whose value actually changed (so the audit log stays meaningful). */
export function changedColumns(current: Record<string, unknown>, next: Omit<MemberEdit, "consent_note">) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(next)) {
    const before = current[k] ?? null;
    const same = Array.isArray(v) ? JSON.stringify(v) === JSON.stringify(before) : v === before;
    if (!same) out[k] = v;
  }
  return out;
}
