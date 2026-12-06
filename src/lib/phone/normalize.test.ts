import { describe, expect, it } from "vitest";

import { normalizeIndianPhone } from "./normalize";

describe("normalizeIndianPhone", () => {
  it.each([
    ["9845012345", "+919845012345"],
    ["98450 12345", "+919845012345"],
    ["+91 98450-12345", "+919845012345"],
    ["+91-9845012345", "+919845012345"],
    ["919845012345", "+919845012345"],
    ["09845012345", "+919845012345"],
    ["0091 9845012345", "+919845012345"],
    ["(+91) 70221 23456", "+917022123456"],
  ])("mobile %s → %s", (input, e164) => {
    expect(normalizeIndianPhone(input)).toEqual({ valid: true, e164, kind: "mobile", original: input });
  });

  it.each([
    ["080-22223333", "+918022223333"],
    ["080 2222 3333", "+918022223333"],
    ["(080) 22223333", "+918022223333"],
  ])("Bengaluru landline %s → %s", (input, e164) => {
    expect(normalizeIndianPhone(input)).toMatchObject({ valid: true, e164, kind: "landline" });
  });

  it.each([
    ["", "empty"],
    ["   ", "empty"],
    ["98450 1234", "too few digits"],
    ["22223333", "8-digit landline without STD code"],
    ["98450123456", "too many digits"],
    ["9845012345 (as printed)", "contains letters"],
    ["0000000000", "not a valid Indian number"],
  ])("rejects %j (%s) and keeps the original", (input, reason) => {
    expect(normalizeIndianPhone(input)).toEqual({
      valid: false,
      e164: null,
      kind: null,
      original: input,
      reason,
    });
  });
});
