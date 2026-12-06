import { getSession } from "@/lib/auth";
import { REGISTER_STATUSES, type RegisterRow, buildRegisterWorkbook } from "@/lib/exports/register";
import { createClient } from "@/lib/supabase/server";

// Built on request from the live register; never cached.
export const dynamic = "force-dynamic";

const PAGE = 1000;

/** Register of Members as Excel. Committee / Super Admin only; every download is logged. */
export async function GET() {
  const session = await getSession();
  if (!session?.isAdmin) return new Response("Forbidden", { status: 403 });

  const supabase = await createClient();
  const rows: RegisterRow[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("members")
      .select(
        `member_code, rrs_numbers, primary_rrs_no, full_name_en, relation_type, father_or_husband_name_en,
         admitted_on, membership_status,
         gotra:gotras(name_en), village:villages(name_en),
         addresses(type, line1, line2, area_text, city, pincode)`,
      )
      .is("deleted_at", null)
      .is("merged_into_id", null)
      .in("membership_status", [...REGISTER_STATUSES])
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) return new Response("Could not read the register", { status: 500 });
    for (const m of data ?? []) {
      const home = m.addresses.find((a) => a.type === "residence") ?? m.addresses[0];
      rows.push({
        ...m,
        gotra: m.gotra?.name_en ?? null,
        village: m.village?.name_en ?? null,
        address: home
          ? [home.line1, home.line2, home.area_text, home.city, home.pincode].filter(Boolean).join(", ")
          : null,
      });
    }
    if (!data || data.length < PAGE) break;
  }

  const buffer = await buildRegisterWorkbook(rows);
  await supabase.rpc("log_admin_action", { p_action: "export_register", p_details: { rows: rows.length } });

  const date = new Date().toISOString().slice(0, 10);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="RRS-Register-of-Members-${date}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
