import { describe, expect, it } from "vitest";

import { changedColumns, memberEditSchema } from "./edit-schema";

const base = {
  salutation: "Shri",
  first_name: "",
  full_name_en: " Bhanwar Singh Rathore ",
  full_name_hi: "",
  father_or_husband_name_en: "Dalpat Singh",
  father_or_husband_name_hi: "",
  relation_type: "S/O",
  gender: "",
  date_of_birth: "",
  gotra_id: "",
  native_village_id: "",
  occupation_type: "business",
  membership_status: "active",
  admitted_on: "2019-04-01",
  is_outstation: false,
  rrs_numbers: "201, 414 201",
  primary_rrs_no: "201",
  verification_status: "unverified",
  directory_consent: "none",
  consent_note: "",
};

describe("memberEditSchema", () => {
  it("cleans the form values", () => {
    const r = memberEditSchema.parse(base);
    expect(r.full_name_en).toBe("Bhanwar Singh Rathore");
    expect(r.first_name).toBeNull();
    expect(r.gender).toBeNull();
    expect(r.rrs_numbers).toEqual(["201", "414"]);
  });

  it("requires the main RRS number to be in the list", () => {
    const r = memberEditSchema.safeParse({ ...base, primary_rrs_no: "999" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["primary_rrs_no"]);
  });

  it("rejects an empty name and bad dates", () => {
    expect(memberEditSchema.safeParse({ ...base, full_name_en: "  " }).success).toBe(false);
    expect(memberEditSchema.safeParse({ ...base, admitted_on: "01/04/2019" }).success).toBe(false);
  });
});

describe("changedColumns", () => {
  it("returns only what changed", () => {
    const { consent_note, ...next } = memberEditSchema.parse(base);
    expect(consent_note).toBeNull();
    const current = { ...next, rrs_numbers: ["201", "414"], membership_status: "lapsed" };
    expect(changedColumns(current, next)).toEqual({ membership_status: "active" });
  });
});
