// Render the same paths as the masthead, with an opaque background for adaptive launchers.
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
const logo = readFileSync("src/components/Brand.tsx", "utf8").match(
  /<path[^>]+\/>\s*<circle[^>]+\/>/,
)[0];
for (const size of [180, 192, 512]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 40 40"><rect width="40" height="40" fill="#006d60"/>${logo}</svg>`;
  const page = await browser.newPage({
    viewport: { width: size, height: size },
  });
  await page.setContent(
    svg.replaceAll("1024", String(size)) + "<style>body{margin:0}</style>",
  );
  writeFileSync(`public/briefly-v5-${size}.png`, await page.screenshot());
}
await browser.close();
