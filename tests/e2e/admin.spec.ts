import { type Page, expect, test } from "@playwright/test";

/**
 * Admin flows against the local Supabase with the dev seed (supabase/seed.sql).
 * Run with E2E_SUPABASE=1 after `pnpm db:reset` and a build that has the
 * local Supabase env (see docs/setup.md). CI does this in the "db" job.
 */
test.skip(!process.env.E2E_SUPABASE, "needs local Supabase (E2E_SUPABASE=1)");
test.describe.configure({ mode: "serial" });

const PASSWORD = "rrs-dev-pass-2026";

async function login(page: Page, who: "superadmin" | "committee" | "volunteer" | "member") {
  await page.goto("/en/login");
  await page.getByLabel("Email").fill(`${who}@example.test`);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("admin pages need a login", async ({ page }) => {
  await page.goto("/en/admin/members");
  await expect(page).toHaveURL(/\/en\/login\?next=/);
});

test("a member login without a staff role sees no member data", async ({ page }) => {
  await login(page, "member");
  await expect(page.getByText("No access")).toBeVisible();
  await page.goto("/en/admin/members");
  await expect(page.getByText("No access")).toBeVisible();
  await expect(page.getByText("Bhanwar")).toHaveCount(0);
});

test("search finds Bhanwar when typing Bhawar", async ({ page }) => {
  await login(page, "volunteer");
  await expect(page).toHaveURL(/\/en\/admin$/);
  await page.goto("/en/admin/members");
  await page.getByRole("searchbox").fill("Bhawar");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/q=Bhawar/);
  await expect(page.getByText("Bhanwar Singh Rathore").filter({ visible: true }).first()).toBeVisible();
});

test("edit a member, and the change shows in the history", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "changes data: run once");
  await login(page, "superadmin");
  await expect(page).toHaveURL(/\/en\/admin$/);
  await page.goto("/en/admin/members?q=Mahendra%20Deora");
  await page.getByRole("link", { name: "Mahendra Singh Deora" }).first().click();
  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Full name (Hindi)").fill("महेंद्र सिंह देवड़ा");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Changes saved.")).toBeVisible();
  await expect(page.getByText("महेंद्र सिंह देवड़ा").first()).toBeVisible();
  await expect(page.getByText(/full_name_hi: ∅ → महेंद्र सिंह देवड़ा/)).toBeVisible();
  await expect(page.getByText(/superadmin@example\.test/).first()).toBeVisible();
});

test("merging two duplicates keeps both RRS numbers", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "changes data: run once");
  await login(page, "volunteer");
  await expect(page).toHaveURL(/\/en\/admin$/);
  await page.goto("/en/admin/duplicates");
  await page.getByText("Bhawar Singh Rathod").filter({ visible: true }).first().click();
  await page.getByRole("button", { name: "Merge" }).click();
  await expect(page.getByText("Merged. This is the record that stayed.")).toBeVisible();
  await expect(page.getByText("RRS 201")).toBeVisible();
  await expect(page.getByText("RRS 414")).toBeVisible();
});

test("only Committee can download the Register of Members", async ({ page }) => {
  await login(page, "volunteer");
  await expect(page).toHaveURL(/\/en\/admin$/);
  await page.goto("/en/admin/exports");
  await expect(
    page.getByText("Only Committee members and Super Admins can download registers."),
  ).toBeVisible();
  expect((await page.request.get("/api/exports/register")).status()).toBe(403);

  await page.context().clearCookies();
  await login(page, "committee");
  await expect(page).toHaveURL(/\/en\/admin$/);
  await page.goto("/en/admin/exports");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download Excel" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^RRS-Register-of-Members-\d{4}-\d{2}-\d{2}\.xlsx$/);
});

test("Hindi admin pages do not overflow on a 360px phone", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-360", "phone layout");
  await login(page, "committee");
  await expect(page).toHaveURL(/\/en\/admin$/);
  for (const path of ["/hi/admin", "/hi/admin/members", "/hi/admin/duplicates", "/hi/admin/exports"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
