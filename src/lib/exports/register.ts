import ExcelJS from "exceljs";

export type RegisterRow = {
  rrs_numbers: string[];
  primary_rrs_no: string | null;
  member_code: string;
  full_name_en: string;
  relation_type: string | null;
  father_or_husband_name_en: string | null;
  address: string | null;
  admitted_on: string | null;
  membership_status: string;
  gotra: string | null;
  village: string | null;
};

/** Statuses that belong in the Register of Members (current and past members). */
export const REGISTER_STATUSES = ["active", "lifetime", "lapsed", "deceased", "left"] as const;

const STATUS_LABEL: Record<string, string> = {
  active: "Active",
  lifetime: "Lifetime",
  lapsed: "Lapsed",
  deceased: "Deceased",
  left: "Left",
};

/** Numeric-aware sort on the main RRS number; records without one go last. */
export function sortRegister(rows: RegisterRow[]): RegisterRow[] {
  const key = (r: RegisterRow) => r.primary_rrs_no ?? r.rrs_numbers[0] ?? null;
  return rows.toSorted((a, b) => {
    const ka = key(a);
    const kb = key(b);
    if (ka === null) return kb === null ? a.full_name_en.localeCompare(b.full_name_en) : 1;
    if (kb === null) return -1;
    return ka.localeCompare(kb, "en", { numeric: true }) || a.full_name_en.localeCompare(b.full_name_en);
  });
}

export async function buildRegisterWorkbook(rows: RegisterRow[], generatedAt = new Date()): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "RRS Community Portal";
  wb.created = generatedAt;
  const ws = wb.addWorksheet("Register of Members", {
    views: [{ state: "frozen", ySplit: 3 }],
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 },
  });

  ws.mergeCells("A1:J1");
  ws.getCell("A1").value = "Rajasthan Rajput Sangh (Regd.), Bengaluru — Register of Members";
  ws.getCell("A1").font = { bold: true, size: 14 };
  ws.mergeCells("A2:J2");
  ws.getCell("A2").value =
    `Generated ${generatedAt.toISOString().slice(0, 10)} · ${rows.length} members · Confidential`;
  ws.getCell("A2").font = { italic: true, size: 10 };

  const header = [
    "Sl. No.",
    "RRS No.",
    "Other RRS Nos.",
    "Member code",
    "Name",
    "Father's / Husband's name",
    "Address",
    "Date of admission",
    "Status",
    "Gotra / Native village",
  ];
  const headerRow = ws.getRow(3);
  headerRow.values = header;
  headerRow.font = { bold: true };
  headerRow.alignment = { vertical: "middle", wrapText: true };
  ws.columns = [
    { width: 7 },
    { width: 10 },
    { width: 14 },
    { width: 13 },
    { width: 28 },
    { width: 30 },
    { width: 44 },
    { width: 14 },
    { width: 11 },
    { width: 26 },
  ];

  sortRegister(rows).forEach((r, i) => {
    const main = r.primary_rrs_no ?? r.rrs_numbers[0] ?? "";
    const row = ws.addRow([
      i + 1,
      main,
      r.rrs_numbers.filter((n) => n !== main).join(", "),
      r.member_code,
      r.full_name_en,
      [r.relation_type, r.father_or_husband_name_en].filter(Boolean).join(" "),
      r.address ?? "",
      r.admitted_on ? new Date(`${r.admitted_on}T00:00:00Z`) : "",
      STATUS_LABEL[r.membership_status] ?? r.membership_status,
      [r.gotra, r.village].filter(Boolean).join(" / "),
    ]);
    row.alignment = { vertical: "top", wrapText: true };
    row.getCell(8).numFmt = "dd-mm-yyyy";
  });
  ws.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: header.length } };

  return Buffer.from(await wb.xlsx.writeBuffer());
}
