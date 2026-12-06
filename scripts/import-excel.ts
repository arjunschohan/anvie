/**
 * Import the RRS member workbook (docs/SPEC.md §8, docs/import.md).
 *
 *   pnpm import:excel data/private/RRS_Member_Database_v1.xlsx [--photos data/private/RRS_Photos.zip] [--dry-run]
 *
 * - Everything is written in ONE transaction. --dry-run does all the work and
 *   then rolls back, so its report is exactly what a real run would do.
 * - Idempotent: every row has an import_key (Master ID, firm name, ...).
 *   Re-running skips what already exists; nothing is created twice.
 * - Traceable: every sheet row is kept in import_rows; members keep
 *   source_entry_ids; the audit log carries "import:<batch>".
 * - Never sends any message.
 *
 * Needs DATABASE_URL (Postgres connection string). Photo upload also needs
 * NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY. Read from .env.local.
 */
import { createClient } from "@supabase/supabase-js";
import AdmZip from "adm-zip";
import ExcelJS from "exceljs";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import pg from "pg";
import sharp from "sharp";

import {
  type Category,
  type ParsedPhone,
  cleanFather,
  firmKey,
  nameCase,
  parseCategory,
  parseConfidence,
  parseDecision,
  slugify,
  splitFirms,
  splitIds,
  splitPhones,
  splitPhotoFiles,
  splitRelation,
  splitRrs,
  splitSalutation,
} from "../src/lib/import/parse";
import {
  ALL_ENTRIES,
  DUPLICATES,
  EVENT_INFO,
  MASTER,
  OFFICE_BEARERS,
  type ReadSheet,
  SAMAJ,
  SPONSORS,
  readSheet,
} from "../src/lib/import/workbook";
import { PHOTO_BUCKET, photoPathFor, thumbPathOf } from "../src/lib/members/photos";

export type ImportOptions = {
  file: string;
  photos?: string;
  dryRun: boolean;
  databaseUrl: string;
  supabaseUrl?: string;
  secretKey?: string;
  log?: (line: string) => void;
};

export type ImportReport = {
  file: string;
  dryRun: boolean;
  batchId: string;
  sheets: Record<string, { rows: number; unknownHeaders: string[]; missingFields: string[] } | "not found">;
  rowsRead: number;
  membersCreated: number;
  membersAlreadyImported: number;
  businessesCreated: number;
  businessesAlreadyImported: number;
  firmOnlyBusinesses: number;
  phonesAdded: number;
  invalidPhones: { masterId: string; phone: string; reason: string }[];
  sharedPhoneNotes: number;
  gotrasCreated: string[];
  villagesCreated: string[];
  samajCreated: number;
  duplicatesOpen: number;
  duplicatesMarkedDifferent: number;
  duplicatesMerged: number;
  committeeTerms: number;
  sponsorships: number;
  entriesStored: number;
  photosAttached: number;
  photosMissing: { masterId: string; file: string }[];
  skipped: { sheet: string; row: number; key: string; reason: string }[];
};

const OB_ROLES = [
  "President",
  "Vice President",
  "Secretary",
  "Treasurer",
  "Joint Secretary",
  "Joint Treasurer",
  "Advisor",
  "Executive Member",
] as const;

type Person = {
  memberId: string;
  masterId: string;
  isNew: boolean;
  photoFiles: string[];
};

export async function runImport(opts: ImportOptions): Promise<ImportReport> {
  const log = opts.log ?? ((line: string) => console.log(line));
  const fileBytes = readFileSync(opts.file);
  const sha = createHash("sha256").update(fileBytes).digest("hex");

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(new Uint8Array(fileBytes).buffer as ArrayBuffer);
  const master = readSheet(wb, MASTER);
  if (!master || master.rows.length === 0) throw new Error("Master_List sheet not found or empty.");
  const sheets = {
    master,
    entries: readSheet(wb, ALL_ENTRIES),
    duplicates: readSheet(wb, DUPLICATES),
    officeBearers: readSheet(wb, OFFICE_BEARERS),
    sponsors: readSheet(wb, SPONSORS),
    samaj: readSheet(wb, SAMAJ),
    eventInfo: readSheet(wb, EVENT_INFO),
  };

  const report: ImportReport = {
    file: basename(opts.file),
    dryRun: opts.dryRun,
    batchId: "",
    sheets: {},
    rowsRead: 0,
    membersCreated: 0,
    membersAlreadyImported: 0,
    businessesCreated: 0,
    businessesAlreadyImported: 0,
    firmOnlyBusinesses: 0,
    phonesAdded: 0,
    invalidPhones: [],
    sharedPhoneNotes: 0,
    gotrasCreated: [],
    villagesCreated: [],
    samajCreated: 0,
    duplicatesOpen: 0,
    duplicatesMarkedDifferent: 0,
    duplicatesMerged: 0,
    committeeTerms: 0,
    sponsorships: 0,
    entriesStored: 0,
    photosAttached: 0,
    photosMissing: [],
    skipped: [],
  };
  for (const [label, s] of Object.entries(sheets) as [string, ReadSheet<string> | null][]) {
    report.sheets[label] = s
      ? { rows: s.rows.length, unknownHeaders: s.unknownHeaders, missingFields: s.missingFields }
      : "not found";
    if (s) report.rowsRead += s.rows.length;
  }

  const zip = opts.photos && existsSync(opts.photos) ? new AdmZip(opts.photos) : null;
  const photoIndex = new Map<string, AdmZip.IZipEntry>();
  for (const e of zip?.getEntries() ?? []) {
    if (!e.isDirectory) photoIndex.set(basename(e.entryName).toLowerCase(), e);
  }

  const db = new pg.Client({ connectionString: opts.databaseUrl });
  await db.connect();
  const q = async <R extends pg.QueryResultRow = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ) => (await db.query<R>(sql, params)).rows;

  const persons = new Map<string, Person>();
  try {
    await db.query("begin");
    const [batch] = await q<{ id: string }>(
      "insert into public.import_batches (file_name, file_sha256, dry_run) values ($1, $2, $3) returning id",
      [report.file, sha, opts.dryRun],
    );
    report.batchId = batch!.id;
    await q("select set_config('app.audit_context', $1, true)", [`import:${batch!.id}`]);

    const storeRow = async (
      sheet: string,
      rowNumber: number,
      key: string | null,
      raw: Record<string, string>,
      status: "imported" | "updated" | "unchanged" | "skipped" | "error" | "stored",
      target?: { table: string; id: string },
      message?: string,
    ) => {
      await q(
        `insert into public.import_rows (batch_id, sheet, row_number, entry_key, raw, status, target_table, target_id, message)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          batch!.id,
          sheet,
          rowNumber,
          key,
          raw,
          status,
          target?.table ?? null,
          target?.id ?? null,
          message ?? null,
        ],
      );
    };

    // ---- Reference data: gotras, villages, samaj --------------------------
    const gotraCache = new Map<string, string>();
    const gotraId = async (raw: string): Promise<string | null> => {
      const name = nameCase(raw);
      if (!name) return null;
      const k = name.toLowerCase();
      if (gotraCache.has(k)) return gotraCache.get(k)!;
      const found = await q<{ id: string }>(
        `select id from public.gotras
          where lower(name_en) = lower($1) or name_hi = $1
             or exists (select 1 from unnest(aliases) a where lower(a) = lower($1))
          order by (lower(name_en) = lower($1)) desc limit 1`,
        [name],
      );
      let id = found[0]?.id;
      if (!id) {
        const byKey = await q<{ id: string }>(
          "select id from public.gotras where public.name_key(name_en) = public.name_key($1) limit 1",
          [name],
        );
        id = byKey[0]?.id;
      }
      if (!id) {
        const [created] = await q<{ id: string }>(
          "insert into public.gotras (name_en, needs_review) values ($1, true) returning id",
          [name],
        );
        id = created!.id;
        report.gotrasCreated.push(name);
      }
      gotraCache.set(k, id);
      return id;
    };

    const villageCache = new Map<string, string>();
    const villageId = async (raw: string): Promise<string | null> => {
      const name = nameCase(raw.replace(/\s*\(.*\)\s*$/, ""));
      if (!name) return null;
      const k = name.toLowerCase();
      if (villageCache.has(k)) return villageCache.get(k)!;
      const found = await q<{ id: string }>(
        `select id from public.villages
          where lower(name_en) = lower($1) or name_hi = $1
             or exists (select 1 from unnest(aliases) a where lower(a) = lower($1))
             or public.name_key(name_en) = public.name_key($1)
          order by (lower(name_en) = lower($1)) desc limit 1`,
        [name],
      );
      let id = found[0]?.id;
      if (!id) {
        const [created] = await q<{ id: string }>(
          "insert into public.villages (name_en, needs_review) values ($1, true) returning id",
          [name],
        );
        id = created!.id;
        report.villagesCreated.push(name);
      }
      villageCache.set(k, id);
      return id;
    };

    const samajCache = new Map<string, string>();
    const samajId = async (
      name: string,
      extra?: { city?: string; contact?: string; phones?: string[]; address?: string },
    ) => {
      const key = `SAMAJ:${firmKey(name)}`;
      if (samajCache.has(key) && !extra) return samajCache.get(key)!;
      const existing = await q<{ id: string }>("select id from public.organisations where import_key = $1", [
        key,
      ]);
      let id = existing[0]?.id;
      if (!id) {
        const [created] = await q<{ id: string }>(
          `insert into public.organisations (name_en, kind, city, contact_person, phones, address, import_key)
           values ($1, 'samaj', $2, $3, $4, $5, $6) returning id`,
          [
            name,
            extra?.city ?? null,
            extra?.contact ?? null,
            extra?.phones ?? [],
            extra?.address ?? null,
            key,
          ],
        );
        id = created!.id;
        report.samajCreated++;
      }
      samajCache.set(key, id);
      return id;
    };

    if (sheets.samaj) {
      for (const row of sheets.samaj.rows) {
        const name = row.get("name");
        if (!name) {
          await storeRow("Outstation_Samaj", row.rowNumber, null, row.raw, "skipped", undefined, "no name");
          continue;
        }
        const phones = splitPhones(row.get("phones")).map((p) => p.value);
        const id = await samajId(name, {
          city: row.get("city") || undefined,
          contact: row.get("contact") || undefined,
          phones,
          address: row.get("address") || undefined,
        });
        await storeRow("Outstation_Samaj", row.rowNumber, name, row.raw, "imported", {
          table: "organisations",
          id,
        });
      }
    }

    // ---- Firms -----------------------------------------------------------
    const usedSlugs = new Set(
      (await q<{ slug: string }>("select slug from public.businesses")).map((r) => r.slug),
    );
    const firmCache = new Map<string, { id: string; isNew: boolean }>();
    const firm = async (name: string, opts2: { needsOwner?: boolean; phones?: ParsedPhone[] } = {}) => {
      const key = `FIRM:${firmKey(name)}`;
      if (firmCache.has(key)) return firmCache.get(key)!;
      const existing = await q<{ id: string }>("select id from public.businesses where import_key = $1", [
        key,
      ]);
      if (existing[0]) {
        const r = { id: existing[0].id, isNew: false };
        firmCache.set(key, r);
        report.businessesAlreadyImported++;
        return r;
      }
      let slug = slugify(name);
      for (let n = 2; usedSlugs.has(slug); n++) slug = `${slugify(name)}-${n}`;
      usedSlugs.add(slug);
      const [created] = await q<{ id: string }>(
        `insert into public.businesses (name, slug, listing_status, needs_owner, phones, import_key)
         values ($1, $2, 'draft', $3, $4, $5) returning id`,
        [
          name,
          slug,
          opts2.needsOwner ?? false,
          (opts2.phones ?? []).filter((p) => p.valid).map((p) => p.value),
          key,
        ],
      );
      const r = { id: created!.id, isNew: true };
      firmCache.set(key, r);
      report.businessesCreated++;
      return r;
    };

    // ---- Master_List -------------------------------------------------------
    const phoneOwners = new Map<string, string[]>(); // E.164 → master ids
    const seenMaster = new Set<string>();

    for (const row of master.rows) {
      const masterId = row.get("masterId");
      if (!masterId) {
        report.skipped.push({ sheet: "Master_List", row: row.rowNumber, key: "", reason: "no Master ID" });
        await storeRow("Master_List", row.rowNumber, null, row.raw, "skipped", undefined, "no Master ID");
        continue;
      }
      if (seenMaster.has(masterId)) {
        report.skipped.push({
          sheet: "Master_List",
          row: row.rowNumber,
          key: masterId,
          reason: "Master ID repeated in sheet",
        });
        await storeRow(
          "Master_List",
          row.rowNumber,
          masterId,
          row.raw,
          "skipped",
          undefined,
          "Master ID repeated",
        );
        continue;
      }
      seenMaster.add(masterId);

      const category: Category = parseCategory(row.get("category"));
      const firms = splitFirms(row.get("firms"));
      const phones = splitPhones(row.get("phones"));
      const address = row.get("address").replace(/\s+/g, " ").trim();

      // Firm only: a business with no owner, flagged for a volunteer to link.
      if (category === "firm_only" || (!row.get("name") && firms.length > 0)) {
        if (firms.length === 0) {
          report.skipped.push({
            sheet: "Master_List",
            row: row.rowNumber,
            key: masterId,
            reason: "Firm only, but no firm name",
          });
          await storeRow(
            "Master_List",
            row.rowNumber,
            masterId,
            row.raw,
            "skipped",
            undefined,
            "firm only without firm name",
          );
          continue;
        }
        let firstId = "";
        for (const f of firms) {
          const b = await firm(f, { needsOwner: true, phones });
          firstId ||= b.id;
          if (b.isNew) {
            report.firmOnlyBusinesses++;
            if (address) {
              await q(
                "insert into public.addresses (business_id, type, line1, city) values ($1, 'shop', $2, 'Bengaluru')",
                [b.id, address],
              );
            }
          }
        }
        for (const p of phones.filter((x) => !x.valid)) {
          report.invalidPhones.push({ masterId, phone: p.raw, reason: p.reason ?? "invalid" });
        }
        await storeRow(
          "Master_List",
          row.rowNumber,
          masterId,
          row.raw,
          "imported",
          { table: "businesses", id: firstId },
          "firm only",
        );
        continue;
      }

      // A person.
      let rawName = row.get("name");
      if (!rawName) {
        report.skipped.push({
          sheet: "Master_List",
          row: row.rowNumber,
          key: masterId,
          reason: "no name and no firm",
        });
        await storeRow("Master_List", row.rowNumber, masterId, row.raw, "skipped", undefined, "no name");
        continue;
      }
      const rel = splitRelation(rawName);
      rawName = rel.name;
      const sal = splitSalutation(rawName);
      const fullName = nameCase(sal.name)!;
      const fatherCol = cleanFather(row.get("father"));
      const father = nameCase(fatherCol.father ?? rel.father);
      const relation = fatherCol.relation ?? rel.relation ?? (father ? "S/O" : null);
      const rrs = splitRrs(row.get("rrs"));
      const sourceIds = splitIds(row.get("sourceIds"));
      const photoFiles = splitPhotoFiles(row.get("photos"));

      for (const p of phones) {
        if (p.valid) phoneOwners.set(p.value, [...(phoneOwners.get(p.value) ?? []), masterId]);
      }

      const existing = await q<{ id: string; photo_path: string | null }>(
        "select id, photo_path from public.members where import_key = $1",
        [masterId],
      );
      if (existing[0]) {
        report.membersAlreadyImported++;
        persons.set(masterId, {
          memberId: existing[0].id,
          masterId,
          isNew: false,
          photoFiles: existing[0].photo_path ? [] : photoFiles,
        });
        await storeRow(
          "Master_List",
          row.rowNumber,
          masterId,
          row.raw,
          "unchanged",
          { table: "members", id: existing[0].id },
          "already imported",
        );
        continue;
      }

      const samajName = row.get("samaj");
      const outstation = category === "outstation";
      const [member] = await q<{ id: string }>(
        `insert into public.members
           (import_key, rrs_numbers, primary_rrs_no, salutation, first_name, full_name_en,
            father_or_husband_name_en, relation_type, gender, gotra_id, gotra_raw, native_village_id, native_village_raw,
            membership_status, verification_status, is_outstation, outstation_samaj_id, data_source, source_entry_ids)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'unverified', $15, $16, 'import', $17)
         returning id`,
        [
          masterId,
          rrs,
          rrs[0] ?? null,
          sal.salutation,
          fullName.split(" ")[0] ?? null,
          fullName,
          father,
          relation,
          relation === "S/O" ? "male" : relation === "D/O" || relation === "W/O" ? "female" : null,
          await gotraId(row.get("gotra")),
          row.get("gotra") || null,
          await villageId(row.get("village")),
          row.get("village") || null,
          // Decision 2026-12-06 (owner): with an RRS number → active, otherwise prospect.
          rrs.length > 0 ? "active" : "prospect",
          outstation,
          samajName ? await samajId(samajName) : null,
          sourceIds,
        ],
      );
      const memberId = member!.id;
      report.membersCreated++;
      persons.set(masterId, { memberId, masterId, isNew: true, photoFiles });

      for (const [i, p] of phones.entries()) {
        await q(
          `insert into public.member_contacts (member_id, type, value, value_raw, is_primary, is_valid, invalid_reason)
           values ($1, $2, $3, $4, $5, $6, $7)`,
          [memberId, p.kind, p.value, p.raw, i === 0, p.valid, p.valid ? null : (p.reason ?? "invalid")],
        );
        report.phonesAdded++;
        if (!p.valid) report.invalidPhones.push({ masterId, phone: p.raw, reason: p.reason ?? "invalid" });
      }

      // Firms and the address. The stickers were addressed to shops, so with a
      // firm the address is the shop's (visible to members later); without
      // one it is kept as a private residence address. (docs/decisions.md)
      let addressPlaced = !address;
      for (const f of firms) {
        const b = await firm(f);
        await q(
          "insert into public.business_owners (business_id, member_id) values ($1, $2) on conflict (business_id, member_id) do nothing",
          [b.id, memberId],
        );
        if (!addressPlaced && b.isNew) {
          await q(
            "insert into public.addresses (business_id, type, line1, city) values ($1, 'shop', $2, 'Bengaluru')",
            [b.id, address],
          );
          addressPlaced = true;
        }
      }
      if (!addressPlaced) {
        await q(
          "insert into public.addresses (member_id, type, line1, city) values ($1, $2, $3, 'Bengaluru')",
          [memberId, firms.length ? "shop" : "residence", address],
        );
      }

      const notes = [
        row.get("notes") && `Notes from the workbook: ${row.get("notes")}`,
        category === "other_samaj" &&
          `Category in the workbook: other Samaj${samajName ? ` (${samajName})` : ""}`,
        row.get("foundIn") && `Found in: ${row.get("foundIn")}`,
        row.get("officeRole") && `Office-bearer role (p.4): ${row.get("officeRole")}`,
        row.get("sponsorPages") && `Sponsor page(s): ${row.get("sponsorPages")}`,
      ].filter(Boolean) as string[];
      if (notes.length) {
        await q("insert into public.member_notes (member_id, body, source) values ($1, $2, 'import')", [
          memberId,
          notes.join("\n"),
        ]);
      }

      await storeRow("Master_List", row.rowNumber, masterId, row.raw, "imported", {
        table: "members",
        id: memberId,
      });
    }

    // Shared phone numbers: record a note, never guess a family link.
    for (const [phone, owners] of phoneOwners) {
      if (owners.length < 2) continue;
      for (const masterId of owners) {
        const p = persons.get(masterId);
        if (!p?.isNew) continue;
        const others = owners.filter((o) => o !== masterId).join(", ");
        await q("insert into public.member_notes (member_id, body, source) values ($1, $2, 'import')", [
          p.memberId,
          `Phone ${phone} is also listed for Master ID ${others}. Not linked as family: please check.`,
        ]);
        report.sharedPhoneNotes++;
      }
    }

    const memberOf = async (masterId: string): Promise<string | null> => {
      if (!masterId) return null;
      const p = persons.get(masterId);
      if (p) return p.memberId;
      const r = await q<{ id: string }>("select id from public.members where import_key = $1", [masterId]);
      return r[0]?.id ?? null;
    };

    // ---- Possible_Duplicates ---------------------------------------------
    for (const row of sheets.duplicates?.rows ?? []) {
      const keyA = row.get("a");
      const keyB = row.get("b");
      const a = await memberOf(keyA);
      const b = await memberOf(keyB);
      const key = `${keyA}~${keyB}`;
      if (!a || !b || a === b) {
        report.skipped.push({
          sheet: "Possible_Duplicates",
          row: row.rowNumber,
          key,
          reason: "Master ID not found among members",
        });
        await storeRow(
          "Possible_Duplicates",
          row.rowNumber,
          key,
          row.raw,
          "skipped",
          undefined,
          "member not found",
        );
        continue;
      }
      const decision = parseDecision(row.get("decision"));
      const [cand] = await q<{ id: string; status: string }>(
        `insert into public.duplicate_candidates (member_a_id, member_b_id, reason, confidence, status, decision_note, import_key)
         values ($1, $2, $3, $4, 'open', $5, $6)
         on conflict ((least(member_a_id, member_b_id)), (greatest(member_a_id, member_b_id))) do update set reason = public.duplicate_candidates.reason
         returning id, status`,
        [
          a,
          b,
          row.get("reason") || null,
          parseConfidence(row.get("confidence")),
          decision ? "decided in the workbook" : null,
          `DUP:${key}`,
        ],
      );
      if (cand!.status !== "open") {
        await storeRow("Possible_Duplicates", row.rowNumber, key, row.raw, "unchanged", {
          table: "duplicate_candidates",
          id: cand!.id,
        });
        continue;
      }
      if (decision === "different") {
        await q(
          "update public.duplicate_candidates set status = 'different', decided_at = now(), decision_note = 'Different (decided in the workbook)' where id = $1",
          [cand!.id],
        );
        report.duplicatesMarkedDifferent++;
      } else if (decision === "same") {
        const alive = await q<{ n: number }>(
          "select count(*)::int as n from public.members where id = any($1) and deleted_at is null",
          [[a, b]],
        );
        if (alive[0]!.n === 2) {
          // Keep the record with an RRS number / the first one; both RRS numbers are kept by the merge.
          await q("select public.merge_members($1, $2, '{}'::jsonb)", [a, b]);
          await q(
            "update public.duplicate_candidates set decision_note = 'Same person (decided in the workbook)' where id = $1",
            [cand!.id],
          );
          report.duplicatesMerged++;
        }
      } else {
        report.duplicatesOpen++;
      }
      await storeRow("Possible_Duplicates", row.rowNumber, key, row.raw, "imported", {
        table: "duplicate_candidates",
        id: cand!.id,
      });
    }

    // ---- Office_Bearers --------------------------------------------------
    for (const row of sheets.officeBearers?.rows ?? []) {
      const roleText = row.get("role");
      const masterId = row.get("masterId");
      const memberId = await memberOf(masterId);
      const key = `OB:${roleText}:${masterId || row.get("name")}`;
      if (!memberId) {
        report.skipped.push({
          sheet: "Office_Bearers",
          row: row.rowNumber,
          key,
          reason: "no matched member",
        });
        await storeRow(
          "Office_Bearers",
          row.rowNumber,
          key,
          row.raw,
          "skipped",
          undefined,
          "no matched member",
        );
        continue;
      }
      const role =
        OB_ROLES.find((r) => r.toLowerCase() === roleText.toLowerCase().replace(/\s+/g, " ").trim()) ??
        "Other";
      const body =
        role === "Advisor" ? "advisory" : role === "Executive Member" ? "executive" : "office_bearers";
      const res = await q<{ id: string }>(
        `insert into public.committee_terms (member_id, body, role, role_label, import_key)
         values ($1, $2, $3, $4, $5) on conflict (import_key) do nothing returning id`,
        [memberId, body, role, role === "Other" ? roleText : null, key],
      );
      if (res[0]) report.committeeTerms++;
      await storeRow("Office_Bearers", row.rowNumber, key, row.raw, res[0] ? "imported" : "unchanged");
    }

    // ---- Event + Sponsors_Invitation -------------------------------------
    if (sheets.sponsors || sheets.eventInfo) {
      const details: Record<string, string> = {};
      for (const row of sheets.eventInfo?.rows ?? []) {
        if (row.get("field")) details[row.get("field")] = row.get("value");
        await storeRow("Event_Info", row.rowNumber, row.get("field") || null, row.raw, "stored");
      }
      const [event] = await q<{ id: string }>(
        `insert into public.events (title_en, starts_on, venue, details, import_key)
         values ('8th Annual Sneh Milan', '2026-11-15', $1, $2, 'EVENT:SNEH-MILAN-8')
         on conflict (import_key) do update set details = public.events.details || excluded.details
         returning id`,
        [details.Venue ?? details.venue ?? null, details],
      );
      for (const row of sheets.sponsors?.rows ?? []) {
        const ids = splitIds(row.get("masterIds"));
        const memberId = ids.length ? await memberOf(ids[0]!) : null;
        const key = `SP:${row.rowNumber}:${row.get("name")}`;
        const res = await q<{ id: string }>(
          `insert into public.event_sponsorships (event_id, member_id, sponsor_name, sponsorship_type, notes, import_key)
           values ($1, $2, $3, $4, $5, $6) on conflict (import_key) do nothing returning id`,
          [
            event!.id,
            memberId,
            row.get("name") || null,
            row.get("type") || "Sponsor",
            [
              row.get("page") && `Invitation page ${row.get("page")}`,
              ids.length > 1 && `Master IDs: ${ids.join(", ")}`,
            ]
              .filter(Boolean)
              .join("; ") || null,
            key,
          ],
        );
        if (res[0]) report.sponsorships++;
        await storeRow("Sponsors_Invitation", row.rowNumber, key, row.raw, res[0] ? "imported" : "unchanged");
      }
    }

    // ---- All_Entries: kept for traceability ------------------------------
    for (const row of sheets.entries?.rows ?? []) {
      await storeRow("All_Entries", row.rowNumber, row.get("entryId") || null, row.raw, "stored");
      report.entriesStored++;
    }

    // ---- Photos: check now (also in a dry run), upload after commit -------
    for (const p of persons.values()) {
      if (!p.photoFiles.length) continue;
      const found = p.photoFiles.filter((f) => photoIndex.has(f.toLowerCase()));
      for (const f of p.photoFiles.filter((f) => !photoIndex.has(f.toLowerCase()))) {
        report.photosMissing.push({ masterId: p.masterId, file: f });
      }
      p.photoFiles = found;
    }

    await q("update public.import_batches set finished_at = now(), report = $2 where id = $1", [
      batch!.id,
      report,
    ]);
    await db.query(opts.dryRun ? "rollback" : "commit");
  } catch (e) {
    await db.query("rollback").catch(() => undefined);
    await db.end();
    throw e;
  }

  // ---- Upload photos (real run only) -----------------------------------
  const withPhotos = [...persons.values()].filter((p) => p.photoFiles.length > 0);
  if (opts.dryRun) {
    report.photosAttached = withPhotos.length;
  } else if (withPhotos.length) {
    if (!opts.supabaseUrl || !opts.secretKey) {
      log("Photos skipped: set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY to upload them.");
    } else {
      const storage = createClient(opts.supabaseUrl, opts.secretKey, {
        auth: { persistSession: false },
      }).storage.from(PHOTO_BUCKET);
      await db.query("begin");
      await db.query("select set_config('app.audit_context', $1, true)", [`import:${report.batchId}:photos`]);
      try {
        for (const p of withPhotos) {
          const paths: string[] = [];
          for (const [i, file] of p.photoFiles.entries()) {
            const input = photoIndex.get(file.toLowerCase())!.getData();
            const path = i === 0 ? photoPathFor(p.memberId) : `${p.memberId}_${i + 1}.jpg`;
            const full = await sharp(input)
              .rotate()
              .resize(600, 600, { fit: "inside", withoutEnlargement: true })
              .jpeg({ quality: 82 })
              .toBuffer();
            const thumb = await sharp(input)
              .rotate()
              .resize(150, 150, { fit: "cover" })
              .jpeg({ quality: 78 })
              .toBuffer();
            const up1 = await storage.upload(path, full, { contentType: "image/jpeg", upsert: true });
            const up2 = await storage.upload(thumbPathOf(path), thumb, {
              contentType: "image/jpeg",
              upsert: true,
            });
            if (up1.error || up2.error)
              throw new Error(`photo upload failed for ${p.masterId}: ${(up1.error ?? up2.error)!.message}`);
            paths.push(path);
          }
          await db.query(
            "update public.members set photo_path = $2, extra_photo_paths = $3 where id = $1 and photo_path is null",
            [p.memberId, paths[0], paths.slice(1)],
          );
          report.photosAttached++;
        }
        await db.query("update public.import_batches set report = $2 where id = $1", [
          report.batchId,
          report,
        ]);
        await db.query("commit");
      } catch (e) {
        await db.query("rollback");
        await db.end();
        throw e;
      }
    }
  }
  await db.end();
  return report;
}

export function formatReport(r: ImportReport): string {
  const lines = [
    `${r.dryRun ? "DRY RUN — nothing was saved" : "Import finished"}: ${r.file} (batch ${r.batchId})`,
    "",
    `Rows read (all sheets):        ${r.rowsRead}`,
    `Members created:               ${r.membersCreated}`,
    `Members already imported:      ${r.membersAlreadyImported}`,
    `Businesses created:            ${r.businessesCreated}  (firm only, no owner yet: ${r.firmOnlyBusinesses})`,
    `Phones added:                  ${r.phonesAdded}  (invalid, kept for checking: ${r.invalidPhones.length})`,
    `Shared-phone notes:            ${r.sharedPhoneNotes}`,
    `Photos attached:               ${r.photosAttached}  (listed but not found: ${r.photosMissing.length})`,
    `Duplicates: open ${r.duplicatesOpen}, merged ${r.duplicatesMerged}, marked different ${r.duplicatesMarkedDifferent}`,
    `Committee roles: ${r.committeeTerms}   Sponsorships: ${r.sponsorships}   Samaj: ${r.samajCreated}   Entries kept: ${r.entriesStored}`,
    `New gotras (please review):    ${r.gotrasCreated.join(", ") || "none"}`,
    `New villages (please review):  ${r.villagesCreated.length}${r.villagesCreated.length ? ` (${r.villagesCreated.slice(0, 15).join(", ")}${r.villagesCreated.length > 15 ? ", …" : ""})` : ""}`,
    "",
    `Skipped rows: ${r.skipped.length}`,
    ...r.skipped.map((s) => `  - ${s.sheet} row ${s.row} ${s.key}: ${s.reason}`),
    "",
    "Sheets:",
    ...Object.entries(r.sheets).map(([k, v]) =>
      v === "not found"
        ? `  - ${k}: not found`
        : `  - ${k}: ${v.rows} rows${v.unknownHeaders.length ? `; columns not used: ${v.unknownHeaders.join(", ")}` : ""}${v.missingFields.length ? `; columns not found: ${v.missingFields.join(", ")}` : ""}`,
    ),
  ];
  if (r.invalidPhones.length) {
    lines.push(
      "",
      "Invalid phones (first 30):",
      ...r.invalidPhones.slice(0, 30).map((p) => `  - ${p.masterId}: "${p.phone}" (${p.reason})`),
    );
  }
  if (r.photosMissing.length) {
    lines.push(
      "",
      "Photos listed but not in the zip (first 30):",
      ...r.photosMissing.slice(0, 30).map((p) => `  - ${p.masterId}: ${p.file}`),
    );
  }
  return lines.join("\n");
}

// ---- CLI -----------------------------------------------------------------
if (process.argv[1]?.endsWith("import-excel.ts")) {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // use the shell's environment
  }
  const args = process.argv.slice(2);
  const file = args.find(
    (a) =>
      !a.startsWith("--") &&
      args[args.indexOf(a) - 1] !== "--photos" &&
      args[args.indexOf(a) - 1] !== "--report",
  );
  const flag = (name: string) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  };
  if (!file) {
    console.error(
      "Usage: pnpm import:excel <workbook.xlsx> [--photos <RRS_Photos.zip>] [--report <file.txt>] [--dry-run]",
    );
    process.exit(1);
  }
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("Set DATABASE_URL (see docs/import.md).");
    process.exit(1);
  }
  const defaultPhotos = "data/private/RRS_Photos.zip";
  runImport({
    file,
    photos: flag("--photos") ?? (existsSync(defaultPhotos) ? defaultPhotos : undefined),
    dryRun: args.includes("--dry-run"),
    databaseUrl,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    secretKey: process.env.SUPABASE_SECRET_KEY,
  })
    .then((report) => {
      const text = formatReport(report);
      console.log(text);
      const out = flag("--report");
      if (out) writeFileSync(out, `${text}\n\n${JSON.stringify(report, null, 2)}\n`);
    })
    .catch((e: unknown) => {
      console.error("Import failed, nothing was saved:", e instanceof Error ? e.message : e);
      process.exit(1);
    });
}
