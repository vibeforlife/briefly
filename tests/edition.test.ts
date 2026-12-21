import { test } from "node:test";
import assert from "node:assert/strict";
import { day, groupStories, breadth, movements } from "../src/services/edition";
import { empty, rank } from "../src/services/reader";
const now = Date.now();
const articles = Array.from({ length: 20 }, (_, i) => ({
  url: "https://example.org/" + i,
  source: "Publisher " + i,
  title:
    i === 19
      ? "Story 19 · Volunteers help plant a community garden"
      : "Story " + i,
  topics: ["science"],
  language: "en",
  region: "",
  kind: i === 19 ? "Constructive" : "Journalism",
  providers: [],
  publishedAt: new Date(now - i * 3600000).toISOString(),
}));
test("briefing length and optional positive finish respect explicit exclusions", () => {
  const p = empty();
  for (const minutes of [5, 10, 15]) {
    p.minutes = minutes;
    const picks = rank(articles, "Daily briefing", p, 0, now);
    assert.equal(picks.length, minutes);
    assert.equal(picks.at(-1), articles[19]);
  }
  p.quiet = { "story 19": now + day };
  assert.ok(
    !rank(articles, "Daily briefing", p, 0, now).includes(articles[19]),
  );
  p.weights[articles[5].source] = 1;
  assert.equal(rank(articles, "For you", p, 0, now)[0], articles[5]);
});
test("comparison groups matching headlines, discounts common syndication and excludes old matches", () => {
  const reports = articles.slice(0, 3).map((a) => ({
    ...a,
    title: "Storm damage closes coastal railway",
    syndicatedBy: "wire",
  }));
  reports[2].publishedAt = new Date(now - day * 3).toISOString();
  const groups = groupStories(reports);
  assert.equal(groups.size, 2);
  assert.equal(breadth(reports[0], groups), 1);
  assert.deepEqual(movements(reports, now), [
    { topic: "science", count: 2, change: 2 },
  ]);
});
