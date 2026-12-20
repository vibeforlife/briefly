import { chromium, firefox, webkit } from "playwright-core";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const root = "https://vibeforlife.github.io/briefly/";
for (const engine of process.argv.includes("--all")
  ? [chromium, firefox, webkit]
  : [chromium]) {
  const browser = await engine.launch(
    engine === chromium
      ? {
          executablePath: existsSync("/usr/bin/google-chrome")
            ? "/usr/bin/google-chrome"
            : "/usr/bin/chromium",
        }
      : {},
  );
  try {
    const page = await browser.newPage({
      serviceWorkers: "block",
      viewport: { width: 375, height: 820 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/*", (route) => {
      const url = route.request().url();
      if (!url.startsWith(root)) return route.abort();
      const path = resolve("dist", url.slice(root.length) || "index.html");
      return path.startsWith(resolve("dist") + "/") && existsSync(path)
        ? route.fulfill({ path })
        : route.abort();
    });
    await page.goto(root);
    await page.locator("article.story").first().waitFor();
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    await click("Bookmark");
    await page.reload();
    await click("Library");
    await page
      .getByRole("button", { name: "Bookmarked", exact: true })
      .first()
      .waitFor();
    await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    for (const tab of [
      "Feed",
      "Toggle theme",
      "Library",
      "Settings",
      "Radar",
      "Stories",
      "Sources",
    ]) {
      await click(tab);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        tab,
      );
      if (engine !== chromium) continue;
      const violations = await page.evaluate(async () =>
        (
          await window.axe.run({
            runOnly: {
              type: "tag",
              values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
            },
          })
        ).violations.map((v) => [
          v.id,
          v.impact,
          v.nodes[0].target,
          v.nodes[0].failureSummary,
        ]),
      );
      if (violations.length) console.log(tab, violations);
      errors.push(
        ...violations.filter((v) => ["serious", "critical"].includes(v[1])),
      );
    }
    console.log(engine.name(), errors.length, "errors");
    assert.equal(errors.length, 0, JSON.stringify(errors));
  } catch (error) {
    console.log(
      "::error::" +
        engine.name() +
        " " +
        String(error)
          .replace(/[\r\n]+/g, " ")
          .slice(0, 600),
    );
    throw error;
  } finally {
    await browser.close();
  }
}
