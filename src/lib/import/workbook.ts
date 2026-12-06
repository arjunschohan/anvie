import ExcelJS from "exceljs";

/** Lower-case letters and digits only: "Father (S/O)" → "fatherso". */
export function normHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Plain text of any ExcelJS cell value (rich text, links, formulas, dates, numbers). */
export function cellText(value: ExcelJS.CellValue): string {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object") {
    if ("richText" in value)
      return value.richText
        .map((r) => r.text)
        .join("")
        .trim();
    if ("text" in value && typeof value.text === "string") return value.text.trim();
    if ("result" in value) return cellText(value.result as ExcelJS.CellValue);
    if ("error" in value) return "";
    return "";
  }
  return String(value).trim();
}

type FieldSpec<F extends string> = Record<F, readonly string[]>;

export type SheetSpec<F extends string> = {
  /** Normalised sheet-name fragments, e.g. ["masterlist", "master"]. */
  names: readonly string[];
  fields: FieldSpec<F>;
  /** Field that must be present to recognise the header row. */
  key: F;
};

export type SheetRow<F extends string> = {
  rowNumber: number;
  get: (field: F) => string;
  /** The row exactly as received, keyed by the original header. */
  raw: Record<string, string>;
};

export type ReadSheet<F extends string> = {
  sheetName: string;
  rows: SheetRow<F>[];
  /** Headers in the sheet that no field uses (shown in the report). */
  unknownHeaders: string[];
  /** Fields we look for that the sheet does not have. */
  missingFields: F[];
};

export function findSheet(wb: ExcelJS.Workbook, names: readonly string[]): ExcelJS.Worksheet | undefined {
  const sheets = wb.worksheets.map((ws) => ({ ws, n: normHeader(ws.name) }));
  for (const name of names) {
    const exact = sheets.find((s) => s.n === name);
    if (exact) return exact.ws;
  }
  for (const name of names) {
    const partial = sheets.find((s) => s.n.includes(name));
    if (partial) return partial.ws;
  }
  return undefined;
}

export function readSheet<S extends SheetSpec<string>>(
  wb: ExcelJS.Workbook,
  spec: S,
): ReadSheet<keyof S["fields"] & string> | null {
  type F = keyof S["fields"] & string;
  const ws = findSheet(wb, spec.names);
  if (!ws) return null;

  // The header row is the first of the top 10 rows that has the key column.
  let headerRow = 0;
  let headers: string[] = [];
  for (let r = 1; r <= Math.min(10, ws.rowCount); r++) {
    const row = ws.getRow(r);
    const values: string[] = [];
    row.eachCell({ includeEmpty: true }, (cell, col) => {
      values[col] = cellText(cell.value);
    });
    if (values.some((v) => v && spec.fields[spec.key]!.includes(normHeader(v)))) {
      headerRow = r;
      headers = values;
      break;
    }
  }
  if (!headerRow) {
    return { sheetName: ws.name, rows: [], unknownHeaders: [], missingFields: [spec.key as F] };
  }

  const colOf = new Map<F, number>();
  const used = new Set<number>();
  for (const field of Object.keys(spec.fields) as F[]) {
    for (const alias of spec.fields[field] as readonly string[]) {
      const col = headers.findIndex((h, i) => h && !used.has(i) && normHeader(h) === alias);
      if (col > 0) {
        colOf.set(field, col);
        used.add(col);
        break;
      }
    }
  }

  const rows: SheetRow<F>[] = [];
  for (let r = headerRow + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const raw: Record<string, string> = {};
    let any = false;
    headers.forEach((h, col) => {
      if (!h) return;
      const v = cellText(row.getCell(col).value);
      raw[h] = v;
      if (v) any = true;
    });
    if (!any) continue;
    rows.push({
      rowNumber: r,
      raw,
      get: (field) => {
        const col = colOf.get(field);
        return col ? cellText(row.getCell(col).value) : "";
      },
    });
  }

  return {
    sheetName: ws.name,
    rows,
    unknownHeaders: headers.filter((h, i) => h && !used.has(i)),
    missingFields: (Object.keys(spec.fields) as F[]).filter((f) => !colOf.has(f)),
  };
}

// ---------------------------------------------------------------------------
// The sheets of RRS_Member_Database_v1.xlsx (docs/SPEC.md §8). Aliases are
// normalised headers; add more here if the real workbook uses other names.
// ---------------------------------------------------------------------------

export const MASTER = {
  names: ["masterlist", "master"],
  key: "masterId",
  fields: {
    masterId: ["masterid", "mid"],
    rrs: ["rrsnos", "rrsno", "rrsnumbers", "rrsnumber", "rrs"],
    name: ["name", "fullname", "membername"],
    father: ["fatherso", "father", "fathersname", "fathername", "fatherhusband", "fatherhusbandname", "so"],
    gotra: ["gotra", "gotr"],
    village: ["nativevillage", "village", "native"],
    firms: ["firms", "firm", "firmname", "firmnames", "business"],
    address: ["address", "addresses"],
    phones: ["mobilephones", "mobilephone", "mobile", "phones", "phone", "mobiles"],
    samaj: ["outstationsamaj", "samaj"],
    category: ["category", "type"],
    foundIn: ["foundin"],
    sourceIds: ["sourceentryids", "sourceentryid", "sourceids", "entryids"],
    duplicateFlag: ["duplicateflag", "duplicate"],
    confidence: ["matchconfidence", "confidence"],
    entries: ["entries", "entrycount"],
    officeRole: ["officebearerrolep4", "officebearerrole", "officebearer"],
    sponsorPages: ["sponsorpages", "sponsorpage"],
    photos: ["photofiles", "photofile", "photos", "photo"],
    notes: ["otherlinksnotes", "notes", "otherlinks", "remarks"],
  },
} as const satisfies SheetSpec<string>;

export const ALL_ENTRIES = {
  names: ["allentries", "entries"],
  key: "entryId",
  fields: {
    entryId: ["entryid", "entry", "id"],
    source: ["source"],
    location: ["locationinpdf", "location", "page"],
    masterId: ["masterid"],
  },
} as const satisfies SheetSpec<string>;

export const DUPLICATES = {
  names: ["possibleduplicates", "duplicates"],
  key: "a",
  fields: {
    a: ["masterida", "masterid1", "ida", "id1", "recorda", "masteridaa", "masterid"],
    b: [
      "masteridb",
      "masterid2",
      "idb",
      "id2",
      "recordb",
      "possibleduplicate",
      "duplicateof",
      "matchmasterid",
    ],
    reason: ["reason", "why", "matchreason", "notes"],
    confidence: ["confidence", "matchconfidence", "score"],
    decision: ["decision"],
  },
} as const satisfies SheetSpec<string>;

export const OFFICE_BEARERS = {
  names: ["officebearers", "committee"],
  key: "role",
  fields: {
    role: ["role", "post", "designation", "position"],
    name: ["name"],
    masterId: ["matchedmasterid", "masterid"],
    term: ["term", "year", "period"],
  },
} as const satisfies SheetSpec<string>;

export const SPONSORS = {
  names: ["sponsorsinvitation", "sponsors"],
  key: "name",
  fields: {
    name: ["name", "sponsor", "sponsorname", "sponsors"],
    masterIds: ["masterids", "masterid", "matchedmasterid", "matchedmasterids"],
    type: ["sponsorship", "sponsorshiptype", "type", "category"],
    amount: ["amount", "amountrs", "amountinr"],
    page: ["page", "pages", "invitationpage"],
  },
} as const satisfies SheetSpec<string>;

export const SAMAJ = {
  names: ["outstationsamaj", "samaj"],
  key: "name",
  fields: {
    name: ["samaj", "name", "samajname", "organisation", "organization"],
    city: ["city", "place", "location"],
    contact: ["contactperson", "contact", "president"],
    phones: ["phones", "phone", "mobile", "mobilephones"],
    address: ["address"],
  },
} as const satisfies SheetSpec<string>;

export const EVENT_INFO = {
  names: ["eventinfo", "event"],
  key: "field",
  fields: {
    field: ["field", "item", "key", "detail", "particulars"],
    value: ["value", "details", "info"],
  },
} as const satisfies SheetSpec<string>;
