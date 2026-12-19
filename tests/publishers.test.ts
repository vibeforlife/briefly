import { test } from "node:test";
import assert from "node:assert/strict";
import { advertised, owned } from "../dev/discovery";
import { openLicense } from "../worker/src/providers";
import { photo } from "../worker/src/photos";
import { balanced } from "../src/services/reader";
import { classify, merge, type Article } from "../shared/news";

test("directory restricts feed discovery and redirects to the publisher", () => {
  const link = (href: string) =>
    '<link type="application/rss+xml" rel="alternate" href="' + href + '">';
  const site = "https://example.org";
  assert.equal(
    advertised(
      site,
      link("//example.org.evil.test/rss") +
        link("/comments/feed") +
        link("/news"),
    ),
    "https://example.org/news",
  );
  for (const u of [
    "http://example.org",
    "https://other.test/",
    "https://example.org:8443",
    "https://user@example.org/",
  ])
    assert.throws(() => owned(site, u));
});
test("public feed needs matching identity and explicit, consistent license", () => {
  const license = "https://creativecommons.org/licenses/by/4.0/";
  const rss =
    '<rss xmlns:cc="https://creativecommons.org/ns#"><channel><title>Example</title><cc:license>' +
    license +
    "</cc:license><item><title>Title</title></item></channel></rss>";
  assert.equal(openLicense(rss, "Example"), license);
  assert.equal(openLicense(rss, "Another"), undefined);
  assert.equal(openLicense(rss.replace("by/", "by-nc/"), "Example"), undefined);
  assert.equal(
    openLicense(
      rss.replace("<item>", "<item><copyright>Private</copyright>"),
      "Example",
    ),
    undefined,
  );
});
test("only reuse the credited article image when permission is clear", () => {
  const src = "https://globalvoices.org/wp-content/uploads/picture.jpg";
  const html =
    '<div class="wp-caption"><img src="' +
    src +
    '"><p class="wp-caption-text">By Amy <a href="https://creativecommons.org/licenses/by/4.0/">CC BY</a></p></div>';
  assert.equal(photo("Global Voices", html)?.url, src);
  assert.equal(
    photo("Global Voices", html.replace("By Amy", "Used with permission")),
    undefined,
  );
  assert.equal(
    photo("Global Voices", html.replace("globalvoices.org", "example.org")),
    undefined,
  );
  assert.equal(
    photo(
      "NASA",
      '<figure><img src="https://www.nasa.gov/wp-content/uploads/test.jpg"></figure><figcaption><div class="hds-credits">NASA</div></figcaption>',
    )?.credit,
    "NASA",
  );
});
test("same-day diversity preserves date groups and independent reporting", () => {
  const rows = ["A", "A", "B", "C"].map(
    (source, i) =>
      ({
        source,
        url: "https://example.org/" + i,
        publishedAt: "2026-01-0" + (i === 3 ? 1 : 2),
        title: "Toronto opens new medical centre" + (i ? "!" : ""),
        providers: [],
        topics: [],
        language: "en",
        region: "",
        kind: "Journalism",
      }) as Article,
  );
  assert.deepEqual(
    balanced(rows).map((a) => a.source),
    ["A", "B", "A", "C"],
  );
  assert.equal(merge(rows).length, 3);
  assert.deepEqual(classify("Ontario wildfire disrupts internet"), [
    "canada",
    "environment",
    "technology",
  ]);
});
