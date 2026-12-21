import { test } from "node:test";
import assert from "node:assert/strict";
import { merge, similar, type Article } from "../shared/news";
import { fixtures } from "../dev/fixtures";
import {
  empty,
  decode,
  happy,
  rank,
  modeItems,
  track,
  visible,
} from "../src/services/reader";
import { change, type Family } from "../src/services/family";
const now = Date.now();
const a: Article = {
  url: "https://example.org/1",
  source: "A",
  providers: ["rss"],
  title: "Coastal wildlife habitat restored after years of community work",
  publishedAt: new Date(now).toISOString(),
  kind: "Journalism",
  region: "",
  topics: ["environment"],
  language: "en",
};
const b = {
  ...a,
  url: "https://example.org/2",
  source: "B",
  title: a.title + " today",
};
test("preserve multiple publishers and changed numbers, coalesce close same-source copies", () => {
  assert.ok(similar(a, b));
  assert.equal(merge([a, b]).length, 2);
  assert.equal(
    merge([a, { ...b, source: a.source, title: a.title + "!" }]).length,
    1,
  );
  assert.equal(
    merge([a, { ...b, source: a.source, title: a.title + " 3" }]).length,
    2,
  );
  assert.ok(!similar(a, { ...b, publishedAt: "" }));
});
test("followed timeline retains new coverage and original read markers after serialization", () => {
  const p = empty();
  p.stories = track([{ seed: a, seen: [a.url], items: [a] }], [b]);
  const [story] = decode(JSON.stringify(p)).stories;
  assert.equal(story.items.length, 2);
  assert.deepEqual(story.seen, [a.url]);
  assert.throws(() =>
    decode(JSON.stringify({ saved: [{ ...a, url: "javascript:void(0)" }] })),
  );
});
test("happy rules, negative context, corrections, graphic controls and snooze expiry", () => {
  const p = empty();
  assert.ok(happy(a, p));
  const tragic = {
    ...a,
    title: "Hospital restored after deadly attack",
    kind: "Constructive",
  };
  assert.ok(!happy(tragic, p));
  p.ratings[a.url] = true;
  assert.ok(happy(tragic, p));
  p.graphic = true;
  assert.ok(!visible(tragic, p, now));
  p.snooze.A = now + 100;
  assert.ok(!visible(a, p, now));
  assert.ok(visible(a, p, now + 101));
});
test("modes, publisher diversity, keyword filters, history, dates and interests", async () => {
  const { articles } = await fixtures();
  const p = empty();
  const mode = (name: string) =>
    rank(articles, name, p, now - 12 * 3600000, now);
  assert.equal(mode("Quick catch-up").length, 5);
  assert.equal(mode("Daily briefing").length, 10);
  assert.ok(new Set(mode("Daily briefing").map((x) => x.source)).size >= 8);
  assert.equal(mode("Local").length, 0);
  p.local = "Toronto";
  assert.ok(mode("Local").length > 0);
  p.follow = "Toronto";
  assert.deepEqual(mode("Local"), mode("Following"));
  p.mute = "toronto";
  assert.equal(mode("Local").length, 0);
  p.history = [{ article: a, at: now }];
  assert.deepEqual(mode("Reading week"), [a]);
  assert.ok(mode("What’s new").length < articles.length);
  assert.ok(mode("Slow news").every((x) => !mode("What’s new").includes(x)));
});
test("invitation is revocable and one use, outsiders and nonowners cannot administer", () => {
  const f: Family = { owner: "A", members: ["A"], invites: [], items: [] };
  const invite = change(f, "A", "invite", "B");
  assert.throws(() => change(invite, "B", "open", ""));
  assert.throws(() => change(invite, "C", "accept", ""));
  assert.throws(() =>
    change(change(invite, "A", "revoke", "B"), "B", "accept", ""),
  );
  const joined = change(invite, "B", "accept", "");
  assert.throws(() => change(joined, "B", "invite", "C"));
  assert.throws(() => change(joined, "B", "remove", "A"));
  assert.throws(() => change(joined, "A", "remove", "A"));
  const removed = change(joined, "A", "remove", "B");
  assert.throws(() => change(removed, "B", "accept", ""));
  assert.throws(() => change(removed, "B", "open", ""));
});
test("shared notes require explicit selection and valid authorship", () => {
  const f: Family = {
    owner: "A",
    members: ["A", "B", "C"],
    invites: [],
    items: [],
  };
  const item = {
    id: "one",
    title: a.title,
    url: a.url,
    source: "A",
    note: "shared",
    created: now,
    addedBy: "B",
  };
  assert.throws(() => change(f, "C", "share", "", item));
  assert.throws(() =>
    change(f, "B", "share", "", { ...item, url: "data:text/html,Bad" }),
  );
  const next = change(f, "B", "share", "", item);
  assert.throws(() => change(next, "C", "unshare", "one"));
  assert.equal(change(next, "A", "unshare", "one").items.length, 0);
});
test("bookmarks outrank pinned sources, retain archived stories and respect filters", () => {
  const p = empty();
  const other = { ...b, url: "https://example.org/3", source: "C" };
  p.saved = [a];
  p.pins = ["B"];
  const mode = "Pinned first";
  assert.deepEqual(rank(modeItems([other, b], mode, p), mode, p, 0, now), [
    a,
    b,
    other,
  ]);
  p.blocked = ["A"];
  assert.deepEqual(rank(modeItems([other, b, a], mode, p), mode, p, 0, now), [
    b,
    other,
  ]);
  p.saved = [];
  assert.deepEqual(modeItems([other, b], mode, p), [other, b]);
});
test("Following keeps the original story ahead of coverage and interest matches until unfollowed", () => {
  const p = empty();
  const other = { ...b, url: "https://example.org/3", source: "C" };
  p.publishers = ["C"];
  p.stories = [{ seed: a, items: [b, a], seen: [] }];
  const following = () =>
    rank(modeItems([other, b], "Following", p), "Following", p, 0, now);
  assert.deepEqual(following(), [a, b, other]);
  p.stories = [];
  assert.deepEqual(following(), [other]);
});

test("Happy News requires uplifting evidence even at constructive publishers", () => {
  const p = empty();
  p.happy = true;
  const story = {
    ...a,
    kind: "Constructive",
    url: "https://www.goodnewsnetwork.org/example",
  };
  for (const title of [
    "Podcast transcript for Monday",
    "Good News in History, December 19",
    "Bodies recovered from river",
    "Volunteers help after devastating floods",
    "Family reunited after deadly shooting",
    "Could a forest be restored?",
    "Military breakthrough helps offensive",
    "Family reunited but still facing eviction",
    "Power restored to downtown offices",
  ]) {
    assert.equal(visible({ ...story, title }, p, now), false, title);
  }
  for (const title of [
    "Sea turtles released back into the wild",
    "Volunteers help build a neighbourhood garden",
    "Solar storage breakthrough powers a rural hospital",
    "Lost dog reunited with family",
  ]) {
    assert.equal(visible({ ...story, title }, p, now), true, title);
  }
  p.ratings[story.url] = false;
  assert.equal(visible(story, p, now), false);
});

test("Latest filters before sorting in Magazine, Grid and Compact", () => {
  const headlines = [
    "OpenAI offers select firms access to powerful internal AI models days after agents go off",
    "Netanyahu doubles down on claim that Liberman overruled order to attack Iran upon entering Defense Ministry",
    "Netanyahu says he ordered fresh attack on Iran but was stopped",
  ].map((title, i) => ({ ...a, title, url: a.url + "-" + i }));
  for (const view of ["Magazine", "Grid", "Compact"] as const) {
    const p = empty();
    p.view = view;
    p.compact = view === "Compact";
    p.happy = true;
    assert.deepEqual(rank([...headlines, a], "Latest", p, 0, now), [a], view);
    p.hideRead = true;
    p.history = [{ article: a, at: now }];
    assert.deepEqual(rank([...headlines, a], "Latest", p, 0, now), [], view);
    p.happy = false;
    assert.equal(rank([...headlines, a], "Latest", p, 0, now).length, 3);
  }
});
