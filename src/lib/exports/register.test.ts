import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";

import { type RegisterRow, buildRegisterWorkbook, sortRegister } from "./register";

const row = (over: Partial<RegisterRow>): RegisterRow => ({
  rrs_numbers: [],
  primary_rrs_no: null,
  member_code: "RRS-M-0001",
  full_name_en: "Test Member",
  relation_type: "S/O",
  father_or_husband_name_en: "Test Father",
  address: null,
  admitted_on: null,
  membership_status: "active",
  gotra: null,
  village: null,
  ...over,
});

describe("sortRegister", () => {
  it("sorts by RRS number as a number, records without one last", () => {
    const sorted = sortRegister([
      row({ full_name_en: "C", rrs_numbers: ["100"], primary_rrs_no: "100" }),
      row({ full_name_en: "None" }),
      row({ full_name_en: "A", rrs_numbers: ["9"], primary_rrs_no: "9" }),
      row({ full_name_en: "B", rrs_numbers: ["20", "414"] }),
    ]);
    expect(sorted.map((r) => r.full_name_en)).toEqual(["A", "B", "C", "None"]);
  });
});

describe("buildRegisterWorkbook", () => {
  it("writes a header and one row per member, keeping every RRS number", async () => {
    const buf = await buildRegisterWorkbook([
      row({
        full_name_en: "Bhanwar Singh Rathore",
        rrs_numbers: ["201", "414"],
        primary_rrs_no: "201",
        admitted_on: "2019-04-01",
      }),
    ]);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(new Uint8Array(buf).buffer as ArrayBuffer);
    const ws = wb.getWorksheet("Register of Members")!;
    expect(ws.getRow(3).getCell(5).value).toBe("Name");
    expect(ws.getRow(4).getCell(2).value).toBe("201");
    expect(ws.getRow(4).getCell(3).value).toBe("414");
    expect(ws.getRow(4).getCell(5).value).toBe("Bhanwar Singh Rathore");
    expect(ws.rowCount).toBe(4);
  });
});
