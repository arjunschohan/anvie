import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const { safeNextPath } = await import("./auth");

describe("safeNextPath", () => {
  it.each([
    ["/en/admin", "/en/admin"],
    ["/hi/admin/members?q=singh", "/hi/admin/members?q=singh"],
  ])("allows %s", (input, out) => expect(safeNextPath(input, "/x")).toBe(out));

  it.each([["https://evil.example"], ["//evil.example"], ["/\\evil"], [undefined], [42], ["admin"]])(
    "rejects %j",
    (input) => expect(safeNextPath(input, "/fallback")).toBe("/fallback"),
  );
});
