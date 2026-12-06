import { describe, expect, it } from "vitest";

import { buildMerge, readMergeForm } from "./merge";

const ids = { a: "id-a", b: "id-b" };

describe("buildMerge", () => {
  it("keeps A and takes chosen values from B", () => {
    expect(buildMerge(ids, "a", { full_name_en: "b", gotra_id: "a" })).toEqual({
      p_keep: "id-a",
      p_drop: "id-b",
      p_choices: { full_name_en: "drop" },
    });
  });

  it("keeps B and takes chosen values from A", () => {
    expect(buildMerge(ids, "b", { full_name_en: "a", photo_path: "b" })).toEqual({
      p_keep: "id-b",
      p_drop: "id-a",
      p_choices: { full_name_en: "drop" },
    });
  });
});

describe("readMergeForm", () => {
  it("ignores unknown fields and bad values", () => {
    const fd = new FormData();
    fd.set("keep", "b");
    fd.set("pick_full_name_en", "a");
    fd.set("pick_deleted_at", "a");
    fd.set("pick_gender", "x");
    expect(readMergeForm(fd)).toEqual({ keep: "b", picks: { full_name_en: "a" } });
  });
});
