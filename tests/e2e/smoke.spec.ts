import { expect, test } from "@playwright/test";

test("root redirects to a language and shows the home page", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/(en|hi)$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("Hindi browsers land on /hi", async ({ browser }) => {
  const context = await browser.newContext({ locale: "hi-IN" });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page).toHaveURL(/\/hi$/);
  await context.close();
});

test("language toggle switches between English and Hindi", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome to the RRS Community Portal");

  await page.getByTestId("language-toggle").click();
  await expect(page).toHaveURL(/\/hi$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("आर.आर.एस. सामुदायिक पोर्टल में आपका स्वागत है");

  await page.getByTestId("language-toggle").click();
  await expect(page).toHaveURL(/\/en$/);
});

test("no horizontal scrolling at this viewport, in both languages", async ({ page }) => {
  for (const locale of ["en", "hi"]) {
    await page.goto(`/${locale}`);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${locale} page overflows horizontally`).toBeLessThanOrEqual(0);
  }
});

test("unknown pages show the translated not-found page", async ({ page }) => {
  const response = await page.goto("/hi/does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("पृष्ठ नहीं मिला");
});

test("PWA manifest is served", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.ok()).toBe(true);
  const manifest = await res.json();
  expect(manifest.short_name).toBe("RRS Bengaluru");
  const icon = await request.get(manifest.icons[0].src);
  expect(icon.ok()).toBe(true);
});
