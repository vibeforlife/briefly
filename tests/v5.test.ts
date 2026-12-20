import { test } from "node:test";
import assert from "node:assert/strict";
import { empty, rank, decode } from "../src/services/reader";
import { day, groupStories } from "../src/services/edition";
import { topicsToExplore } from "../src/services/paper";
import { headlines } from "../dev/headlines";
import { registry } from "../shared/registry";
const now = Date.now();
const stories = Array.from({ length: 15 }, (_, i) => ({
  url: "https://example.org/" + i,
  source: i ? "Source " + i : "NASA",
  kind: i === 14 ? "Constructive" : "Journalism",
  topics: [i === 5 ? "canada" : "science"],
  title: i === 1 ? "Deadly attack reported" : "Story " + i,
  language: "en",
  providers: [],
  region: "",
  publishedAt: new Date(now - i * 3600000).toISOString(),
}));
test("v4 profiles acquire private watchlists and adjustable ranking", () => {
  const p = decode('{"saved":[]}');
  p.watch = ["US"];
  assert.deepEqual(rank(stories, "Watchlist", p, 0, now), [stories[0]]);
  p.mix[0] = 0;
  assert.equal(rank(stories, "For you", p, 0, now)[0], stories[5]);
});
test("finite papers finish with an uplifting article and respect exclusions", () => {
  const p = empty();
  p.ratings[stories[14].url] = true;
  const paper = rank(stories, "Calm edition", p, 0, now);
  assert.ok(!paper.includes(stories[1]));
  assert.equal(paper.at(-1), stories[14]);
  assert.equal(new Set(paper).size, paper.length);
  p.blocked = [stories[14].source];
  assert.ok(!rank(stories, "Morning paper", p, 0, now).includes(stories[14]));
});
test("updates require a later report and comparisons distinguish negation", () => {
  const p = empty();
  const a = { ...stories[0], title: "Coastal railway opens mountain tunnel" };
  const b = {
    ...stories[1],
    title: a.title,
    publishedAt: new Date(now - day).toISOString(),
  };
  p.history = [{ article: b, at: now - day }];
  assert.deepEqual(rank([a, b], "What changed", p, 0, now), [a]);
  assert.equal(
    groupStories([
      a,
      { ...b, title: "Coastal railway never opens mountain tunnel" },
    ]).size,
    2,
  );
  assert.equal(
    topicsToExplore(
      [a, b].map((x) => ({ ...x, title: "New Zealand rail services" })),
    )[0][0],
    "New Zealand",
  );
});
test("responsive story images use a publisher-owned preview", () => {
  const p = registry[0];
  const rows = headlines(
    p,
    p.website,
    '<article><img srcset="/small.jpg 240w, /large.jpg 720w"><h2><a href="/news/major-development-in-the-capital">Major development in the capital</a></h2></article>',
  );
  assert.equal(rows[0]?.image?.url, p.website + "/large.jpg");
});
