import { describe, expect, it } from "vitest";

import { filtersToQuery, hasActiveFilters, parseMemberFilters } from "./filters";

describe("parseMemberFilters", () => {
  it("reads valid values", () => {
    const f = parseMemberFilters({
      q: "  Bhawar ",
      status: "active",
      page: "3",
      gotra: "10000000-0000-4000-8000-000000000001",
    });
    expect(f).toMatchObject({
      q: "Bhawar",
      status: "active",
      page: 3,
      gotra: "10000000-0000-4000-8000-000000000001",
    });
  });

  it("ignores bad values instead of failing", () => {
    const f = parseMemberFilters({
      status: "admin",
      page: "-2",
      gotra: "not-a-uuid",
      occupation: "x",
      q: "",
    });
    expect(f).toEqual({
      q: undefined,
      status: undefined,
      page: 1,
      gotra: undefined,
      occupation: undefined,
      village: undefined,
      district: undefined,
      area: undefined,
      category: undefined,
    });
    expect(hasActiveFilters(f)).toBe(false);
  });

  it("takes the first of repeated params", () => {
    expect(parseMemberFilters({ q: ["a", "b"] }).q).toBe("a");
  });
});

describe("filtersToQuery", () => {
  it("leaves out empty values and page 1", () => {
    expect(filtersToQuery({ q: "singh", page: 1, status: undefined })).toBe("?q=singh");
    expect(filtersToQuery({ page: 2 })).toBe("?page=2");
    expect(filtersToQuery({})).toBe("");
  });
});
