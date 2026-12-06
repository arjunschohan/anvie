/**
 * Integration test for the Excel import, against the local database:
 *   pnpm test:import
 * Builds the FAKE workbook, then: dry run (saves nothing), real run, and a
 * second real run that must create nothing new (idempotency, rule 5).
 */
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pg from "pg";

import { runImport } from "./import-excel";
import { makeFakeWorkbook } from "./make-fake-workbook";

try {
  process.loadEnvFile(".env.local");
} catch {
  // CI sets the environment
}

const databaseUrl = process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const TOTAL_PEOPLE = 33;

async function count(sql: string) {
  const db = new pg.Client({ connectionString: databaseUrl });
  await db.connect();
  const { rows } = await db.query<{ n: number }>(sql);
  await db.end();
  return rows[0]!.n;
}

async function main() {
  const dir = mkdtempSync(join(tmpdir(), "rrs-import-"));
  const { workbook, photos } = await makeFakeWorkbook(dir);
  const quiet = () => undefined;
  const members = () => count("select count(*)::int as n from public.members where import_key like 'FM-%'");

  const before = await members();
  const dry = await runImport({ file: workbook, photos, dryRun: true, databaseUrl, log: quiet });
  assert.equal(await members(), before, "dry run must not save members");
  assert.equal(dry.membersCreated + dry.membersAlreadyImported, TOTAL_PEOPLE);
  assert.ok(
    dry.photosMissing.every((p) => p.file === "MISSING-1.jpg"),
    "only the photo that is really missing from the zip is reported",
  );
  assert.deepEqual(
    dry.skipped.map((s) => s.reason).sort(),
    ["no matched member", "no name and no firm"].sort(),
  );

  const first = await runImport({ file: workbook, photos, dryRun: false, databaseUrl, log: quiet });
  assert.equal(await members(), TOTAL_PEOPLE);
  assert.equal(first.membersCreated, TOTAL_PEOPLE - before);

  const second = await runImport({ file: workbook, photos, dryRun: false, databaseUrl, log: quiet });
  assert.equal(second.membersCreated, 0, "re-running creates no members");
  assert.equal(second.businessesCreated, 0, "re-running creates no businesses");
  assert.equal(second.phonesAdded, 0, "re-running adds no phones");
  assert.equal(await members(), TOTAL_PEOPLE);

  // Rule details
  assert.equal(
    await count(
      "select count(*)::int as n from public.members where import_key = 'FM-0101' and rrs_numbers = '{601,602}'",
    ),
    1,
    "two RRS numbers are kept",
  );
  assert.equal(
    await count(
      "select count(*)::int as n from public.members where import_key = 'FM-0107' and rrs_numbers @> '{605,714}' and deleted_at is null",
    ),
    1,
    "a pair decided 'Same person' is merged and keeps both RRS numbers",
  );
  assert.equal(
    await count(
      "select count(*)::int as n from public.businesses where import_key like 'FIRM:%' and needs_owner",
    ),
    1,
    "firm-only row becomes a business flagged for an owner",
  );
  assert.equal(
    await count(
      "select count(*)::int as n from public.member_notes n join public.members m on m.id = n.member_id where m.import_key in ('FM-0103','FM-0104') and n.body like 'Phone % is also listed%'",
    ),
    2,
    "a shared phone becomes a note on both records, not a household",
  );
  assert.equal(await count("select count(*)::int as n from public.households"), 0, "no households guessed");
  assert.equal(
    await count(
      "select count(*)::int as n from public.members where import_key like 'FM-%' and membership_status = 'active' and rrs_numbers = '{}'",
    ),
    0,
    "members without an RRS number are not active",
  );
  assert.equal(
    await count(
      "select count(*)::int as n from public.members where import_key like 'FM-%' and (directory_consent <> 'none' or verification_status <> 'unverified')",
    ),
    0,
    "imported members start unverified and without consent",
  );
  console.log("Import test passed.");
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
