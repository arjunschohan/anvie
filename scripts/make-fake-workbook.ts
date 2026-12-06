/**
 * Writes a FAKE workbook + photo zip shaped like RRS_Member_Database_v1.xlsx,
 * for testing the import without real member data.
 *
 *   pnpm exec tsx scripts/make-fake-workbook.ts <out-dir>
 *
 * Covers: two RRS numbers, ALL-CAPS names, "Singhji", S/O inside the name,
 * firms separated by |, "Firm only", Outstation, invalid and "(as printed)"
 * phones, a phone shared by two people, an unknown gotra, a photo listed but
 * missing, an empty row, decided and undecided duplicates, office bearers,
 * sponsors, outstation samaj and event info.
 */
import AdmZip from "adm-zip";
import ExcelJS from "exceljs";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const MASTER_HEADERS = [
  "Master ID",
  "RRS No(s)",
  "Name",
  "Father (S/O)",
  "Gotra",
  "Native village",
  "Firm(s)",
  "Address",
  "Mobile / phone(s)",
  "Outstation Samaj",
  "Category",
  "Found in",
  "Source entry IDs",
  "Duplicate flag",
  "Match confidence",
  "Entries",
  "Office-bearer role (p.4)",
  "Sponsor page(s)",
  "Photo file(s)",
  "Other links / notes",
];

type M = Partial<Record<(typeof MASTER_HEADERS)[number], string>>;

const firstNames = [
  "Bhanwar",
  "Dalpat",
  "Mahendra",
  "Narpat",
  "Ugam",
  "Kishor",
  "Vikram",
  "Surendra",
  "Gajendra",
  "Laxman",
  "Shravan",
  "Jaswant",
];
const gotras = ["Rathore", "Chouhan", "Deora", "Parmar", "Solanki", "Bhati"];
const villages = ["Mokani", "Chaurau", "Bhinmal", "Sanchore", "Sheoganj", "Pindwara"];

export function fakeMasterRows(): M[] {
  const rows: M[] = [];
  for (let i = 1; i <= 24; i++) {
    const g = gotras[i % gotras.length]!;
    rows.push({
      "Master ID": `FM-${String(i).padStart(4, "0")}`,
      "RRS No(s)": i % 6 === 0 ? "" : String(500 + i),
      Name: `${firstNames[i % firstNames.length]} Singh ${g}`,
      "Father (S/O)": `${firstNames[(i + 3) % firstNames.length]} Singh`,
      Gotra: g,
      "Native village": villages[i % villages.length]!,
      "Firm(s)": i % 3 === 0 ? "" : `Fake Traders ${i}`,
      Address: `No. ${i}, Fake Street, Chickpet, Bengaluru 560053`,
      "Mobile / phone(s)": `90001 ${String(10000 + i)}`,
      Category: "Member",
      "Found in": "Address list",
      "Source entry IDs": `FAL-${i}`,
      Entries: "1",
      "Photo file(s)": i <= 4 ? `FAL-${i}.jpg` : "",
    });
  }
  rows.push(
    // Two RRS numbers, caps, Singhji, two photos (first missing), two firms
    {
      "Master ID": "FM-0101",
      "RRS No(s)": "601, 602",
      Name: "SHRI GAJENDRA SINGH SOLANKI",
      "Father (S/O)": "S/O Ugam Singhji",
      Gotra: "Solanki",
      "Native village": "Bhinmal",
      "Firm(s)": "Fake Electricals | FAKE  ELECTRICALS. | Fake Toys",
      Address: "Shop 5, Fake Market, Avenue Road",
      "Mobile / phone(s)": "90001 20001, 080-2222 0001 (as printed)",
      Category: "Member",
      "Source entry IDs": "FAL-101, FID-7",
      Entries: "2",
      "Office-bearer role (p.4)": "Treasurer",
      "Photo file(s)": "MISSING-1.jpg, FID-7_RRS602.jpg",
    },
    // Father written inside the name; unknown gotra; invalid phone
    {
      "Master ID": "FM-0102",
      "RRS No(s)": "603",
      Name: "Hukam Singh Fakegotra S/O Mangal Singh",
      Gotra: "Fakegotra",
      "Native village": "Newvillage",
      "Mobile / phone(s)": "12345",
      Category: "Member",
      "Source entry IDs": "FAL-102",
    },
    // Shares a phone with FM-0104 (must become a note, not a household)
    {
      "Master ID": "FM-0103",
      "RRS No(s)": "604",
      Name: "Prakash Singh Deora",
      Gotra: "Deora",
      "Mobile / phone(s)": "90001 30003",
      Category: "Member",
      "Source entry IDs": "FAL-103",
    },
    {
      "Master ID": "FM-0104",
      "RRS No(s)": "",
      Name: "Ranjeet Singh Deora",
      Gotra: "Deora",
      "Mobile / phone(s)": "9000130003",
      Category: "Member",
      "Source entry IDs": "FAL-104",
    },
    // Outstation member with a samaj
    {
      "Master ID": "FM-0105",
      Name: "Indra Singh Bhati",
      Gotra: "Bhati",
      "Outstation Samaj": "Fake Rajput Samaj, Mysuru",
      Category: "Outstation",
      "Mobile / phone(s)": "90001 40005",
      "Source entry IDs": "FOS-1",
    },
    // Firm only
    {
      "Master ID": "FM-0106",
      Name: "",
      "Firm(s)": "Fake Hardware Mart",
      Address: "12 Fake Road, Kumbarpet",
      "Mobile / phone(s)": "90001 50006",
      Category: "Firm only",
      "Source entry IDs": "FAL-106",
    },
    // Duplicate pair (decided: same) and (undecided)
    {
      "Master ID": "FM-0107",
      "RRS No(s)": "605",
      Name: "Bhanwar Singh Parihar",
      "Father (S/O)": "Moti Singh",
      Gotra: "Parihar",
      "Native village": "Mokani",
      "Mobile / phone(s)": "90001 60007",
      Category: "Member",
      "Source entry IDs": "FAL-107",
      "Duplicate flag": "Possible",
    },
    {
      "Master ID": "FM-0108",
      "RRS No(s)": "714",
      Name: "Bhawar Singh Parihar",
      "Father (S/O)": "Moti Singhji",
      Gotra: "Padihar",
      "Native village": "Mokani",
      "Mobile / phone(s)": "90001 60008",
      Category: "Member",
      "Source entry IDs": "FID-108",
      "Duplicate flag": "Possible",
    },
    {
      "Master ID": "FM-0109",
      "RRS No(s)": "606",
      Name: "Kishor Singh Chouhan",
      Gotra: "Chouhan",
      Category: "Member",
      "Source entry IDs": "FAL-109",
    },
    {
      "Master ID": "FM-0110",
      "RRS No(s)": "",
      Name: "Kishore Singh Chauhan",
      Gotra: "Chauhan",
      Category: "Member",
      "Source entry IDs": "FID-110",
    },
    // A row with no name and no firm: must be skipped with a reason
    { "Master ID": "FM-0111", Category: "Member", "Source entry IDs": "FAL-111" },
  );
  return rows;
}

async function fakePhoto(seed: number): Promise<Buffer> {
  return sharp({
    create: { width: 900, height: 1200, channels: 3, background: { r: 120 + seed * 10, g: 90, b: 60 } },
  })
    .jpeg()
    .toBuffer();
}

export async function makeFakeWorkbook(outDir: string): Promise<{ workbook: string; photos: string }> {
  mkdirSync(outDir, { recursive: true });
  const wb = new ExcelJS.Workbook();

  const master = wb.addWorksheet("Master_List");
  master.addRow(MASTER_HEADERS);
  for (const r of fakeMasterRows()) master.addRow(MASTER_HEADERS.map((h) => r[h] ?? ""));
  master.addRow([]); // empty row in the middle of nowhere

  const entries = wb.addWorksheet("All_Entries");
  entries.addRow(["Entry ID", "Source", "Location in PDF", "Master ID"]);
  for (const r of fakeMasterRows()) {
    for (const id of (r["Source entry IDs"] ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)) {
      entries.addRow([
        id,
        id.startsWith("FID") ? "Invitation booklet" : "Address stickers",
        "p.1",
        r["Master ID"],
      ]);
    }
  }

  const dups = wb.addWorksheet("Possible_Duplicates");
  dups.addRow(["Master ID A", "Master ID B", "Reason", "Confidence", "Decision"]);
  dups.addRow(["FM-0107", "FM-0108", "Same father and village, similar name", "85%", "Same person"]);
  dups.addRow(["FM-0109", "FM-0110", "Similar name and gotra", "60%", ""]);
  dups.addRow(["FM-0103", "FM-0104", "Same phone", "40%", "Different"]);

  const ob = wb.addWorksheet("Office_Bearers");
  ob.addRow(["Role", "Name", "Matched Master ID"]);
  ob.addRow(["President", "Mahendra Singh Rathore", "FM-0002"]);
  ob.addRow(["Treasurer", "Gajendra Singh Solanki", "FM-0101"]);
  ob.addRow(["Advisor", "Someone Not Matched", ""]);

  const sp = wb.addWorksheet("Sponsors_Invitation");
  sp.addRow(["Name", "Master IDs", "Sponsorship", "Page"]);
  sp.addRow(["Narpat Singh Parmar", "FM-0003", "Bhojan", "6"]);
  sp.addRow(["Fake Traders 4 family", "", "Tent", "6"]);

  const samaj = wb.addWorksheet("Outstation_Samaj");
  samaj.addRow(["Samaj", "City", "Contact person", "Phones"]);
  samaj.addRow(["Fake Rajput Samaj, Mysuru", "Mysuru", "Fake Contact", "90001 70001"]);

  const ev = wb.addWorksheet("Event_Info");
  ev.addRow(["Field", "Value"]);
  ev.addRow(["Event", "8th Annual Sneh Milan"]);
  ev.addRow(["Date", "15 Nov 2026"]);
  ev.addRow(["Venue", "Fake Hall, Bengaluru"]);

  const workbook = join(outDir, "RRS_Member_Database_FAKE.xlsx");
  await wb.xlsx.writeFile(workbook);

  const zip = new AdmZip();
  for (const [i, name] of [
    "FAL-1.jpg",
    "FAL-2.jpg",
    "FAL-3.jpg",
    "FAL-4.jpg",
    "FID-7_RRS602.jpg",
  ].entries()) {
    zip.addFile(`RRS_Photos/${name}`, await fakePhoto(i));
  }
  const photos = join(outDir, "RRS_Photos_FAKE.zip");
  zip.writeZip(photos);
  return { workbook, photos };
}

if (process.argv[1]?.endsWith("make-fake-workbook.ts")) {
  const out = process.argv[2] ?? "data/private/fake";
  makeFakeWorkbook(out).then((r) => console.log(`Wrote ${r.workbook}\nWrote ${r.photos}`));
}
