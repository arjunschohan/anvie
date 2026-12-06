import { describe, expect, it } from "vitest";

import {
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
} from "./parse";

describe("splitRrs", () => {
  it("keeps every number", () => {
    expect(splitRrs("414, 201")).toEqual(["414", "201"]);
    expect(splitRrs("RRS No. 12 & 13")).toEqual(["12", "13"]);
    expect(splitRrs("98/1")).toEqual(["98/1"]);
    expect(splitRrs("  ")).toEqual([]);
    expect(splitRrs(null)).toEqual([]);
    expect(splitRrs("414,414")).toEqual(["414"]);
  });
});

describe("splitFirms", () => {
  it("splits on |", () => {
    expect(splitFirms("Shree Ganesh Stationers | Mahaveer  Electricals|")).toEqual([
      "Shree Ganesh Stationers",
      "Mahaveer Electricals",
    ]);
  });
});

describe("splitPhones", () => {
  it("normalises valid numbers and flags notes", () => {
    const p = splitPhones("98450 12345, 080-2222 3333 (as printed), 12345");
    expect(p).toHaveLength(3);
    expect(p[0]).toMatchObject({ value: "+919845012345", valid: true, kind: "mobile" });
    expect(p[1]).toMatchObject({ value: "+918022223333", valid: false, reason: "note: as printed" });
    expect(p[2]).toMatchObject({ value: "12345", valid: false });
  });
  it("drops repeats", () => {
    expect(splitPhones("9845012345, +91 98450 12345")).toHaveLength(1);
  });
});

describe("nameCase", () => {
  it("fixes all-caps and all-lower names, keeps mixed case", () => {
    expect(nameCase("BHANWAR SINGH RATHORE")).toBe("Bhanwar Singh Rathore");
    expect(nameCase("bhanwar singh")).toBe("Bhanwar Singh");
    expect(nameCase("McDonald Singh")).toBe("McDonald Singh");
    expect(nameCase("RAM S/O SHYAM")).toBe("Ram S/O Shyam");
    expect(nameCase("भंवर सिंह")).toBe("भंवर सिंह");
    expect(nameCase("  ")).toBeNull();
  });
});

describe("parseCategory", () => {
  it("maps the workbook categories", () => {
    expect(parseCategory("Member")).toBe("member");
    expect(parseCategory("Outstation")).toBe("outstation");
    expect(parseCategory("other Samaj")).toBe("other_samaj");
    expect(parseCategory("Firm only")).toBe("firm_only");
    expect(parseCategory("")).toBe("member");
  });
});

describe("other splitters", () => {
  it("photos, ids, relation, salutation", () => {
    expect(splitPhotoFiles("AL-136_RRS414.jpg, ID-005.jpg, notes.txt")).toEqual([
      "AL-136_RRS414.jpg",
      "ID-005.jpg",
    ]);
    expect(splitIds("AL-136, ID-005 AL-136")).toEqual(["AL-136", "ID-005"]);
    expect(splitRelation("Bhanwar Singh S/O Dalpat Singhji")).toEqual({
      name: "Bhanwar Singh",
      relation: "S/O",
      father: "Dalpat Singhji",
    });
    expect(cleanFather("S/O Dalpat Singhji")).toEqual({ father: "Dalpat Singhji", relation: "S/O" });
    expect(cleanFather("Dalpat Singh")).toEqual({ father: "Dalpat Singh", relation: null });
    expect(splitSalutation("Shri Bhanwar Singh")).toEqual({ salutation: "Shri", name: "Bhanwar Singh" });
  });
  it("firm keys and slugs", () => {
    expect(firmKey("M/s. SHREE GANESH  Stationers.")).toBe(firmKey("Shree Ganesh Stationers"));
    expect(slugify("Jai Ambe Hardware & Tools")).toBe("jai-ambe-hardware-and-tools");
  });
  it("confidence and decision", () => {
    expect(parseConfidence("85%")).toBe(0.85);
    expect(parseConfidence(0.6)).toBe(0.6);
    expect(parseConfidence("High")).toBe(0.9);
    expect(parseConfidence("")).toBeNull();
    expect(parseDecision("Same person")).toBe("same");
    expect(parseDecision("Different")).toBe("different");
    expect(parseDecision("")).toBeNull();
  });
});
