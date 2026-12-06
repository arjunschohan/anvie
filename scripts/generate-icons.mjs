// Renders PWA/app icons from public/logo-source.svg using the bundled
// Chromium (Playwright). Run with: pnpm icons
// When the official RRS logo arrives, replace public/logo-source.svg
// (square, transparent or filled background) and run this again.
import { readFile, mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const BG = "#fbf8f3";
const svg = await readFile(new URL("../public/logo-source.svg", import.meta.url), "utf8");

const targets = [
  { file: "public/icons/icon-192.png", size: 192, padding: 0.06 },
  { file: "public/icons/icon-512.png", size: 512, padding: 0.06 },
  // Maskable icons need a ~20% safe zone on every side.
  { file: "public/icons/icon-maskable-512.png", size: 512, padding: 0.2 },
  { file: "src/app/apple-icon.png", size: 180, padding: 0.1 },
];

await mkdir("public/icons", { recursive: true });
const browser = await chromium.launch();
try {
  for (const { file, size, padding } of targets) {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    const inner = Math.round(size * (1 - 2 * padding));
    await page.setContent(
      `<html><body style="margin:0;background:${BG};display:grid;place-items:center;width:${size}px;height:${size}px">
         <div style="width:${inner}px;height:${inner}px">${svg.replace("<svg", '<svg width="100%" height="100%"')}</div>
       </body></html>`,
    );
    await page.screenshot({ path: file, omitBackground: false });
    await page.close();
    console.log(`wrote ${file}`);
  }
} finally {
  await browser.close();
}
