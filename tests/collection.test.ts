import { test } from "node:test";
import assert from "node:assert/strict";
import { collect } from "../dev/collection";
import { day } from "../src/services/edition";
import { rank, empty } from "../src/services/reader";
const now = Date.now();
const a = {
  source: "Good News Network",
  url: "https://www.goodnewsnetwork.org/lost-puppy/",
  title: "Lost puppy reunited with family",
  providers: [],
  publishedAt: new Date(now - day).toISOString(),
  language: "en",
  topics: ["solutions"],
  region: "Global",
  kind: "Constructive",
};
test("collection keeps permitted headlines between editions without duplicates or date renewal", () => {
  const { retained, extra } = collect([a, a], [], now);
  assert.equal(retained.length, 1);
  assert.equal(extra.length, 0);
  const next = collect([], retained, now + day);
  assert.deepEqual(next.extra, [a]);
  assert.equal(collect([], next.retained, now + 29 * day).extra.length, 0);
  assert.equal(
    collect([{ ...a, title: "Podcast transcript" }], retained, now + day)
      .retained.length,
    0,
  );
  assert.equal(collect([{ ...a, source: "NASA" }], [], now).retained.length, 0);
  assert.equal(
    collect([{ ...a, url: "https://other.example/news" }], [], now).retained
      .length,
    0,
  );
});
test("undated entries expire after last observation even on delayed builds", () => {
  const undated = { ...a, publishedAt: "" };
  const first = collect([undated], [], now);
  const recent = collect(
    [undated],
    first.retained,
    now + day,
    new Set([a.source]),
  );
  assert.equal(recent.retained[0].observed, now);
  assert.deepEqual(collect([], recent.retained, now + 30 * day).extra, []);
  const p = empty();
  p.happy = true;
  p.ratings[a.url] = false;
  assert.deepEqual(
    rank(collect([], recent.retained, now + day).extra, "Latest", p, 0, now),
    [],
  );
});
test("benefits and celebrations qualify, politics and distress stay out", () => {
  const p = empty();
  p.happy = true;
  const positive = [
    "Indigenous women plant hundreds of thousands of trees to restore water sources",
    "World’s largest wildlife crossing opens over LA freeway",
    "UniUyo VC donates money for secondary school library project",
    "Solar Panels Power Ohio Water Treatment Plant While Floating on its Reservoir",
    "Good neighbors came together to celebrate a birthday",
  ];
  const negative = [
    "France investigates Jewish schools over reports students volunteered at IDF bases",
    "BC Hydro, a Canadian leader in renewable power, is hiring a gas guru",
    "Robots build solar farms as US solar power growth faces labor shortage",
    "Forest conservation fundraiser runs for office",
    "Supporters donate money to election campaign",
    "Volunteers help after earthquake",
    "Wildlife crossing closed after crash",
    "Podcast transcript about animal welfare",
    "Hospital launches investigation into charity donations",
    "Your Positive Weekly Horoscope",
    "Netanyahu doubles down on claim about attack on Iran",
  ];
  const rows = [...positive, ...negative].map((title, i) => ({
    ...a,
    title,
    url: a.url + i,
  }));
  for (const view of ["Magazine", "Grid", "Compact"] as const) {
    p.view = view;
    p.compact = view === "Compact";
    assert.deepEqual(
      rank(rows, "Latest", p, 0, now)
        .map((b) => b.title)
        .sort(),
      [...positive].sort(),
    );
  }
});
