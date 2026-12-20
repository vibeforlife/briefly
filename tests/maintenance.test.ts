import { test } from "node:test";
import assert from "node:assert/strict";
import { currentEdition } from "../dev/recovery";
import { decode } from "../src/services/reader";
import { parse } from "../worker/src/providers";
const now = Date.now();
const article = {
  source: "BBC News",
  title: "Railway opens a new route through the mountain",
  url: "https://www.bbc.com/news/example",
  publishedAt: new Date(now).toISOString(),
  topics: ["world"],
  providers: [],
  kind: "Journalism",
  region: "Global",
  language: "en",
};
test("public feed trims old and repeated publisher headlines while preserving other outlets and library", () => {
  const old = {
    ...article,
    title: "Old report",
    publishedAt: new Date(now - 31 * 86400000).toISOString(),
  };
  const peer = { ...article, source: "Other" };
  const duplicate = {
    ...article,
    title: article.title + "!",
    url: article.url + "2",
  };
  assert.deepEqual(currentEdition([article, duplicate, peer, old], now), [
    article,
    peer,
  ]);
  assert.deepEqual(decode(JSON.stringify({ saved: [old], dark: true })).saved, [
    old,
  ]);
});
test("news sitemaps supply only publisher-approved photos", () => {
  const source = {
    id: "bbc",
    name: article.source,
    provider: "rss",
    timeout: 5000,
    limit: 1,
  } as const;
  const xml =
    '<urlset xmlns:news="urn:news" xmlns:image="urn:image"><url><loc>' +
    article.url +
    "</loc><news:news><news:title>Example story</news:title></news:news><image:image><image:loc>https://www.bbc.com/photos/image.jpg</image:loc></image:image></url></urlset>";
  assert.equal(
    parse(source, xml)[0].image?.url,
    "https://www.bbc.com/photos/image.jpg",
  );
  assert.equal(
    parse(
      source,
      xml.replace("www.bbc.com/photos", "unknown.example/photos"),
    )[0].image,
    undefined,
  );
});
