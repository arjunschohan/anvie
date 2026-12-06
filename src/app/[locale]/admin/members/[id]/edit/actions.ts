"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getSession } from "@/lib/auth";
import { changedColumns, formToObject, memberEditSchema } from "@/lib/members/edit-schema";
import { normalizeIndianPhone } from "@/lib/phone/normalize";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

type MemberUpdate = Database["public"]["Tables"]["members"]["Update"];

/** Errors are message keys under "edit" (or "auth" for genericError). */
export type EditFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  /** What was typed, shown again after an error (React resets the form after submit). */
  values?: Record<string, string | boolean>;
};

const localeSchema = z.enum(["en", "hi"]).catch("en");
const idSchema = z.uuid();

export async function updateMember(
  memberId: string,
  prev: EditFormState,
  formData: FormData,
): Promise<EditFormState> {
  const result = await saveMember(memberId, prev, formData);
  return { ...result, values: formToObject(formData) };
}

async function saveMember(
  memberId: string,
  _prev: EditFormState,
  formData: FormData,
): Promise<EditFormState> {
  const locale = localeSchema.parse(formData.get("locale"));
  if (!idSchema.safeParse(memberId).success) return { error: "invalid" };
  const session = await getSession();
  if (!session?.isStaff) return { error: "forbidden" };

  const parsed = memberEditSchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0] ?? "");
      if (!fieldErrors[field])
        fieldErrors[field] = issue.message === "primaryHelp" ? "primaryHelp" : "invalid";
    }
    if (fieldErrors.full_name_en) fieldErrors.full_name_en = "required";
    return { fieldErrors };
  }
  const { consent_note, ...values } = parsed.data;

  const supabase = await createClient();
  const { data: current, error: readError } = await supabase
    .from("members")
    .select("*")
    .eq("id", memberId)
    .maybeSingle();
  if (readError || !current) return { error: "genericError" };
  if (current.deleted_at) return { error: "forbidden" };

  const changes = changedColumns(current, values) as MemberUpdate;
  if (Object.keys(changes).length === 0) return { error: "noChanges" };

  const consentChanged = "directory_consent" in changes;
  const verifiedNow = changes.verification_status === "committee-verified";
  if ((consentChanged || verifiedNow) && !session.isAdmin) return { error: "adminOnly" };
  if (consentChanged && values.directory_consent === "offline" && !consent_note) {
    return { fieldErrors: { consent_note: "consentNeedsNote" } };
  }
  if (consentChanged && values.directory_consent === "given") {
    // "Given" is recorded when the member agrees online themselves (Phase 2).
    return { fieldErrors: { directory_consent: "invalid" } };
  }
  if (verifiedNow) changes.verified_at = new Date().toISOString();

  const { error } = await supabase.from("members").update(changes).eq("id", memberId);
  if (error) return { error: error.code === "42501" ? "forbidden" : "genericError" };

  if (consentChanged) {
    // Rule 3: keep a record of every consent decision, with how it was obtained.
    await supabase.from("consents").insert({
      member_id: memberId,
      consent_type: "directory_listing",
      given: values.directory_consent === "offline",
      method: "offline",
      note: consent_note ?? `Set to "${values.directory_consent}" by committee`,
    });
  }

  revalidatePath(`/${locale}/admin/members/${memberId}`);
  redirect(`/${locale}/admin/members/${memberId}?saved=1`);
}

const contactTypes = z.enum(["mobile", "whatsapp", "landline", "email"]);

export async function addContact(memberId: string, formData: FormData) {
  const locale = localeSchema.parse(formData.get("locale"));
  const back = `/${locale}/admin/members/${memberId}/edit`;
  const session = await getSession();
  if (!session?.isStaff || !idSchema.safeParse(memberId).success) redirect(`${back}?error=forbidden`);

  const type = contactTypes.catch("mobile").parse(formData.get("type"));
  const raw = String(formData.get("value") ?? "").trim();
  let value: string;
  if (type === "email") {
    const email = z.email().safeParse(raw);
    if (!email.success) redirect(`${back}?error=invalid#phones`);
    value = email.data.toLowerCase();
  } else {
    const phone = normalizeIndianPhone(raw);
    if (!phone.valid) redirect(`${back}?error=phoneInvalid#phones`);
    value = phone.e164;
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("member_contacts")
    .select("id, value, is_primary")
    .eq("member_id", memberId);
  if (existing?.some((c) => c.value === value)) redirect(`${back}?error=phoneExists#phones`);

  const { error } = await supabase.from("member_contacts").insert({
    member_id: memberId,
    type,
    value,
    value_raw: raw,
    is_primary: !existing?.some((c) => c.is_primary),
  });
  if (error) redirect(`${back}?error=genericError#phones`);
  revalidatePath(back);
  redirect(`${back}?notice=phoneAdded#phones`);
}

export async function removeContact(memberId: string, formData: FormData) {
  const locale = localeSchema.parse(formData.get("locale"));
  const back = `/${locale}/admin/members/${memberId}/edit`;
  const contactId = idSchema.safeParse(formData.get("contact_id"));
  const session = await getSession();
  if (!session?.isStaff || !contactId.success) redirect(`${back}?error=forbidden`);

  // A contact row is not a member record: removing it is allowed and the
  // audit trigger keeps the old value.
  const supabase = await createClient();
  const { error } = await supabase
    .from("member_contacts")
    .delete()
    .eq("id", contactId.data)
    .eq("member_id", memberId);
  if (error) redirect(`${back}?error=genericError#phones`);
  revalidatePath(back);
  redirect(`${back}?notice=phoneRemoved#phones`);
}

export async function makePrimaryContact(memberId: string, formData: FormData) {
  const locale = localeSchema.parse(formData.get("locale"));
  const back = `/${locale}/admin/members/${memberId}/edit`;
  const contactId = idSchema.safeParse(formData.get("contact_id"));
  const session = await getSession();
  if (!session?.isStaff || !contactId.success) redirect(`${back}?error=forbidden`);

  const supabase = await createClient();
  await supabase
    .from("member_contacts")
    .update({ is_primary: false })
    .eq("member_id", memberId)
    .neq("id", contactId.data);
  await supabase
    .from("member_contacts")
    .update({ is_primary: true })
    .eq("id", contactId.data)
    .eq("member_id", memberId);
  revalidatePath(back);
  redirect(`${back}#phones`);
}
