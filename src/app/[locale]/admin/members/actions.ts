"use server";

import { z } from "zod";

import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * Returns the main mobile numbers of the given members, for pasting into a
 * WhatsApp broadcast list by hand. Committee/Super Admin only, and logged.
 * (Nothing is sent from here — rule 7.)
 */
export async function copyPhones(memberIds: string[]): Promise<{ phones: string[] } | { error: string }> {
  const ids = z.array(z.uuid()).max(200).safeParse(memberIds);
  if (!ids.success) return { error: "invalid" };
  const session = await getSession();
  if (!session?.isAdmin) return { error: "forbidden" };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("member_contacts")
    .select("member_id, value, is_primary")
    .in("member_id", ids.data)
    .eq("type", "mobile")
    .eq("is_valid", true)
    .order("is_primary", { ascending: false });
  if (error) return { error: "failed" };

  const seen = new Set<string>();
  const phones: string[] = [];
  for (const row of data ?? []) {
    if (seen.has(row.member_id)) continue;
    seen.add(row.member_id);
    phones.push(row.value);
  }
  await supabase.rpc("log_admin_action", {
    p_action: "copy_phones",
    p_details: { count: phones.length, member_ids: ids.data },
  });
  return { phones };
}
