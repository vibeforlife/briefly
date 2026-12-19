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

import { headlines, articleLink, topicsFor } from "../dev/headlines";
import { check } from "../dev/discovery";
import { registry } from "../shared/registry";
test("publisher headings only, dates never inferred and external links excluded", () => {
  const p = registry[0];
  const html =
    '<nav><h2><a href="/a-long-navigation-link-here">Never show navigation headings</a></h2></nav><article><a href="/investigation"><h2>A coastal community <em>rebuilds</em> after flooding</h2></a><time datetime="2025-02-10"></time></article><h3><a href="https://evil.example/story">This story has no known publisher</a></h3><h2><a href="/another-investigation-about-flooding">Flooding threatens homes and farms</a></h2>';
  const rows = headlines(p, p.website, html);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].title, "A coastal community rebuilds after flooding");
  assert.equal(rows[0].publishedAt, "2025-02-10T00:00:00.000Z");
  assert.equal(rows[1].publishedAt, "");
  assert.equal(
    articleLink(p.website, "https://notbellingcat.com/test"),
    undefined,
  );
  assert.deepEqual(
    topicsFor(
      registry.find((r) => r.name === "Al Jazeera English")!,
      "Toronto wildfire",
    ),
    ["canada", "environment", "world"],
  );
});
test("owner permission enables ordinary RSS without a Creative Commons tag", async (t) => {
  const site = registry[0];
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string) =>
      new Response(
        url.endsWith("/rss")
          ? "<rss><channel><item><title>New report on public health</title><link>https://www.bellingcat.com/post</link></item></channel></rss>"
          : '<link rel="alternate" type="application/rss+xml" href="/rss">',
      ),
  );
  const result = await check(site);
  assert.equal(result.articles.length, 1);
  assert.equal(result.articles[0].source, site.name);
  assert.equal(result.articles[0].license, undefined);
});

import { parse as parseFeed } from "../worker/src/providers";
test("RSS 1.0 items are siblings of the channel", () => {
  const rss =
    '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><channel/><item><title>Study of water resources</title><link>https://www.nature.com/articles/example</link></item></rdf:RDF>';
  assert.equal(
    parseFeed(
      {
        provider: "rss",
        name: "Nature",
        id: "nature.com",
        limit: 1,
        timeout: 500,
      },
      rss,
    )[0].title,
    "Study of water resources",
  );
});
test("publisher news sitemaps require an actual headline", () => {
  const body =
    '<urlset xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"><url><loc>https://example.org/post</loc><news:news><news:title>First report</news:title><news:publication_date>2025-01-12</news:publication_date></news:news></url><url><loc>https://example.org/other</loc></url></urlset>';
  const rows = parseFeed(
    {
      provider: "rss",
      name: "Example",
      id: "example.org",
      limit: 1,
      timeout: 500,
    },
    body,
  );
  assert.deepEqual(
    rows.map((x) => x.title),
    ["First report"],
  );
  assert.equal(rows[0].publishedAt, "2025-01-12T00:00:00.000Z");
});

import { socialImage } from "../dev/headlines";
test("Happy News uses publisher media, embedded thumbnails and story previews only on approved hosts", () => {
  const name = "Good News Network";
  const base = "https://www.goodnewsnetwork.org";
  const src = base + "/images/rescue.jpg";
  const media = (tag: string) =>
    parseFeed(
      { name, id: "gnn", provider: "rss", limit: 1, timeout: 500 },
      '<rss xmlns:media="http://search.yahoo.com/mrss/"><channel><item><title>Volunteer rescue</title><link>' +
        base +
        "/article</link>" +
        tag +
        "</item></channel></rss>",
    )[0].image?.url;
  assert.equal(media('<media:thumbnail url="' + src + '"/>'), src);
  assert.equal(media('<enclosure type="image/jpeg" url="' + src + '"/>'), src);
  assert.equal(
    media('<description><![CDATA[<img src="' + src + '">]]></description>'),
    src,
  );
  assert.equal(
    media('<media:content url="https://bad.example/photo.jpg"/>'),
    undefined,
  );
  assert.equal(
    socialImage(
      name,
      base,
      '<meta property="og:image" content="/images/rescue.jpg">',
    )?.url,
    src,
  );
  assert.equal(
    socialImage(name, base, '<meta property="og:image" content="/logo.jpg">'),
    undefined,
  );
});
