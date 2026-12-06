"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getSession } from "@/lib/auth";
import { buildMerge, readMergeForm } from "@/lib/members/merge";
import { createClient } from "@/lib/supabase/server";

const localeSchema = z.enum(["en", "hi"]).catch("en");

async function openCandidate(candidateId: string) {
  if (!z.uuid().safeParse(candidateId).success) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("duplicate_candidates")
    .select("id, member_a_id, member_b_id, status")
    .eq("id", candidateId)
    .maybeSingle();
  return data;
}

/** "Same person": merge the pair. The database function does the work in one transaction and audits it. */
export async function mergeCandidate(candidateId: string, formData: FormData) {
  const locale = localeSchema.parse(formData.get("locale"));
  const back = `/${locale}/admin/duplicates/${candidateId}`;
  const session = await getSession();
  if (!session?.isStaff) redirect(`${back}?error=forbidden`);

  const candidate = await openCandidate(candidateId);
  if (!candidate || candidate.status !== "open") redirect(`${back}?error=alreadyDecided`);

  const { keep, picks } = readMergeForm(formData);
  const args = buildMerge({ a: candidate.member_a_id, b: candidate.member_b_id }, keep, picks);
  const supabase = await createClient();
  const { error } = await supabase.rpc("merge_members", args);
  if (error) redirect(`${back}?error=genericError`);

  revalidatePath(`/${locale}/admin/duplicates`);
  redirect(`/${locale}/admin/members/${args.p_keep}?merged=1`);
}

/** "Different people": close the pair without merging. */
export async function markDifferent(candidateId: string, formData: FormData) {
  const locale = localeSchema.parse(formData.get("locale"));
  const back = `/${locale}/admin/duplicates/${candidateId}`;
  const session = await getSession();
  if (!session?.isStaff) redirect(`${back}?error=forbidden`);
  const note = z.string().trim().max(500).catch("").parse(formData.get("note"));

  const candidate = await openCandidate(candidateId);
  if (!candidate || candidate.status !== "open") redirect(`${back}?error=alreadyDecided`);

  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_not_duplicate", {
    p_candidate_id: candidateId,
    p_note: note || undefined,
  });
  if (error) redirect(`${back}?error=genericError`);

  revalidatePath(`/${locale}/admin/duplicates`);
  redirect(`/${locale}/admin/duplicates?decided=1`);
}
