// Run the built Pages app in a real browser and measure successful decodes, not just image URLs.
import { chromium } from "playwright-core";
import { existsSync, appendFileSync } from "node:fs";
import { resolve } from "node:path";
const base = "https://vibeforlife.github.io/briefly/";
const browser = await chromium.launch({
  executablePath: existsSync("/usr/bin/google-chrome")
    ? "/usr/bin/google-chrome"
    : "/usr/bin/chromium",
});
try {
  const page = await browser.newPage();
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (!url.startsWith(base))
      return route.request().resourceType() === "image" &&
        url.startsWith("https://")
        ? route.continue()
        : route.abort();
    const path = resolve("dist", url.slice(base.length) || "index.html");
    return path.startsWith(resolve("dist") + "/") && existsSync(path)
      ? route.fulfill({ path })
      : route.abort();
  });
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.locator("article").first().waitFor();
  await page.getByRole("button", { name: "Happy News", exact: true }).click();
  await page
    .locator('button[aria-pressed="true"]')
    .filter({ hasText: "Happy News" })
    .waitFor();
  const result = await page.evaluate(async () => {
    const cards = [...document.querySelectorAll("article")]
      .filter((a) => a.getBoundingClientRect().height > 0)
      .slice(0, 10);
    const images = cards.map((c) => c.querySelector("img")).filter(Boolean);
    images.forEach((i) => (i.loading = "eager"));
    await Promise.race([
      Promise.allSettled(images.map((i) => i.decode())),
      new Promise((r) => setTimeout(r, 12000)),
    ]);
    return {
      visible: images.filter(
        (i) => i.naturalWidth > 0 && i.getBoundingClientRect().height > 0,
      ).length,
      total: cards.length,
      requested: images.length,
    };
  });
  console.log(result);
  if (result.requested > result.visible || !result.requested)
    console.log(
      "::warning::Some Happy News preview images failed to decode or no images were available",
    );
  if (process.env.GITHUB_OUTPUT)
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      "happy=" +
        result.visible +
        "/" +
        result.total +
        " Happy photos decoded (" +
        result.requested +
        " requested)\n",
    );
} finally {
  await browser.close();
}
