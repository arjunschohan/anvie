/**
 * Pure helpers for the Excel import (scripts/import-excel.ts).
 * No database access here, so every rule is unit-tested.
 */
import { normalizeIndianPhone } from "@/lib/phone/normalize";

/** "414, 201" / "414 & 201" / "414/201" → ["414", "201"] (order kept, no repeats). */
export function splitRrs(value: string | null | undefined): string[] {
  if (!value) return [];
  const parts = String(value)
    .split(/[,;&|]|\s+and\s+/i)
    .map((p) => p.replace(/^rrs\s*(no\.?)?\s*[:#-]?\s*/i, "").trim())
    .filter((p) => p && p !== "-" && !/^n\/?a$/i.test(p));
  return [...new Set(parts)];
}

/** Firm(s) are separated by "|". */
export function splitFirms(value: string | null | undefined): string[] {
  if (!value) return [];
  return [
    ...new Set(
      String(value)
        .split("|")
        .map((f) => f.replace(/\s+/g, " ").trim())
        .filter(Boolean),
    ),
  ];
}

export type ParsedPhone = {
  raw: string;
  value: string; // E.164 when valid, otherwise the original text
  valid: boolean;
  kind: "mobile" | "landline";
  reason?: string;
};

/**
 * "98450 12345, 080-2222 3333 (as printed)" → two phones. A phone that
 * carries a note like "(as printed)" is kept but flagged invalid, as the
 * brief asks, so a volunteer checks it.
 */
export function splitPhones(value: string | null | undefined): ParsedPhone[] {
  if (!value) return [];
  const out: ParsedPhone[] = [];
  const seen = new Set<string>();
  for (const piece of String(value).split(/[,;\n]|\s\/\s/)) {
    const raw = piece.trim();
    if (!raw) continue;
    const note = raw.match(/\(([^)]*[a-z][^)]*)\)/i);
    const bare = raw.replace(/\([^)]*[a-z][^)]*\)/gi, "").trim();
    const n = normalizeIndianPhone(bare);
    const valid = n.valid && !note;
    const value = n.valid ? n.e164 : raw;
    if (seen.has(value)) continue;
    seen.add(value);
    out.push({
      raw,
      value,
      valid,
      kind: n.valid ? n.kind : "mobile",
      reason: !n.valid ? n.reason : note ? `note: ${note[1]!.trim()}` : undefined,
    });
  }
  return out;
}

const KEEP_UPPER = new Set(["S/O", "D/O", "W/O", "C/O", "HUF", "LLP", "PVT", "LTD", "RRS", "II", "III"]);

/** Title-case names typed in ALL CAPS or all lower case; leave mixed case as written. */
export function nameCase(value: string | null | undefined): string | null {
  if (value == null) return null;
  const s = String(value).replace(/\s+/g, " ").trim();
  if (!s) return null;
  const hasLatin = /[a-z]/i.test(s);
  if (!hasLatin) return s; // Hindi / Devanagari
  if (s !== s.toUpperCase() && s !== s.toLowerCase()) return s;
  return s
    .split(" ")
    .map((w) => {
      if (KEEP_UPPER.has(w.toUpperCase())) return w.toUpperCase();
      return w.toLowerCase().replace(/(^|[-'.(])([a-z])/g, (_m, p: string, c: string) => p + c.toUpperCase());
    })
    .join(" ");
}

export type Category = "member" | "outstation" | "other_samaj" | "firm_only";

export function parseCategory(value: string | null | undefined): Category {
  const s = String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  if (s.startsWith("firm")) return "firm_only";
  if (s.startsWith("outstation")) return "outstation";
  if (s.includes("othersamaj") || s.includes("samaj")) return "other_samaj";
  return "member";
}

/** "AL-136_RRS414.jpg, ID-005.jpg" → file names in order. */
export function splitPhotoFiles(value: string | null | undefined): string[] {
  if (!value) return [];
  return String(value)
    .split(/[,;|\n]/)
    .map((f) => f.trim())
    .filter((f) => f && /\.(jpe?g|png|webp|heic)$/i.test(f));
}

/** Source entry IDs: "AL-136, ID-005" → ["AL-136", "ID-005"]. */
export function splitIds(value: string | null | undefined): string[] {
  if (!value) return [];
  return [
    ...new Set(
      String(value)
        .split(/[,;|\s]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
}

/** Splits "Name S/O Father" when the father is written inside the name cell. */
export function splitRelation(name: string): {
  name: string;
  relation: "S/O" | "D/O" | "W/O" | null;
  father: string | null;
} {
  const m = name.match(/^(.*?)\s+([SDW])\s*\/\s*O\.?\s+(.+)$/i);
  if (!m) return { name: name.trim(), relation: null, father: null };
  return {
    name: m[1]!.trim(),
    relation: `${m[2]!.toUpperCase()}/O` as "S/O" | "D/O" | "W/O",
    father: m[3]!.trim(),
  };
}

/** Strips a leading "S/O" etc. from the Father column. */
export function cleanFather(value: string | null | undefined): {
  father: string | null;
  relation: "S/O" | "D/O" | "W/O" | null;
} {
  if (!value) return { father: null, relation: null };
  const m = String(value).match(/^\s*([SDW])\s*\/\s*O\.?\s*[:-]?\s*(.*)$/i);
  if (m) return { father: m[2]!.trim() || null, relation: `${m[1]!.toUpperCase()}/O` as "S/O" };
  const s = String(value).trim();
  return { father: s || null, relation: null };
}

const SALUTATIONS = /^(shri|shree|sri|smt|shrimati|kumari|ku|mr|mrs|ms|dr|late)\.?\s+/i;

export function splitSalutation(name: string): { salutation: string | null; name: string } {
  const m = name.match(SALUTATIONS);
  if (!m) return { salutation: null, name };
  return { salutation: nameCase(m[1]!.replace(/\.$/, "")), name: name.slice(m[0].length).trim() };
}

/** URL-safe slug for a business name; uniqueness is handled by the caller. */
export function slugify(value: string): string {
  return (
    value
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "firm"
  );
}

/** Key that treats "Shree Ganesh Stationers" and "SHREE  GANESH STATIONERS." as the same firm. */
export function firmKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/\b(m\/s|messrs)\.?\s*/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function parseConfidence(value: unknown): number | null {
  if (value == null || value === "") return null;
  const s = String(value).trim().toLowerCase();
  if (s === "high") return 0.9;
  if (s === "medium") return 0.7;
  if (s === "low") return 0.5;
  const n = Number.parseFloat(s.replace("%", ""));
  if (Number.isNaN(n)) return null;
  const v = s.endsWith("%") || n > 1 ? n / 100 : n;
  return Math.min(1, Math.max(0, v));
}

export type Decision = "same" | "different" | null;
export function parseDecision(value: unknown): Decision {
  const s = String(value ?? "").toLowerCase();
  if (s.startsWith("same")) return "same";
  if (s.startsWith("diff")) return "different";
  return null;
}
