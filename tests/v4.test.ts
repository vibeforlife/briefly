import { happyFront } from "../src/services/desk";
import { test } from "node:test";
import assert from "node:assert/strict";
import { accepts, arrange, blank, daysBack } from "../src/services/desk";
import { decode, empty } from "../src/services/reader";
import { editorial, recover } from "../dev/recovery";
const now = Date.now();
const a = {
  url: "https://www.nasa.gov/example",
  source: "NASA",
  kind: "Government agency",
  language: "en",
  region: "United States",
  topics: ["world", "canada"],
  title: "A space telescope",
  providers: [],
  publishedAt: new Date(now).toISOString(),
};
test("country, age, read status, photo and exclusion filters compose", () => {
  const f = { ...blank, country: "US", age: "6", state: "Unread" };
  assert.ok(accepts(a, f, new Set(), now));
  assert.ok(!accepts(a, f, new Set([a.url]), now));
  assert.ok(!accepts(a, f, new Set(), now + 7 * 3600000));
  assert.ok(!accepts(a, { ...f, photos: true }, new Set(), now));
  assert.ok(!accepts(a, { ...f, exclude: "other, SPACE" }, new Set(), now));
  assert.equal(daysBack([a], now)[6], 1);
});
test("older profiles get magazine defaults and each story appears once", () => {
  const p = decode('{"saved":[]}');
  assert.deepEqual(p.desks, empty().desks);
  p.desks = ["Canada", "Around the world"];
  p.hidden = [];
  const items = Array.from({ length: 8 }, (_, i) => ({ ...a, url: a.url + i }));
  const { blocks, rest } = arrange(
    items,
    p,
    0,
    new Map(),
    () => false,
    () => false,
  );
  assert.equal(blocks[0].name, "Canada");
  assert.deepEqual([...blocks.flatMap((b) => b.stories), ...rest], items);
});
test("failed publishers cannot renew the 24-hour recovery window", () => {
  const rows = [{ name: a.source, articles: [], checked: now }];
  const old = [{ name: a.source, articles: [a], checked: now - 1000 }];
  assert.ok(recover(rows, old, now).has(a.source));
  assert.deepEqual(rows, old);
  assert.equal(
    recover([{ ...rows[0], articles: [] }], rows, now + 86400000).size,
    0,
  );
  assert.ok(
    !editorial({ ...a, title: "Sponsored content: promotional offer" }),
  );
  assert.ok(editorial(a));
});
test("Happy magazine keeps text reports and promotes only recent photographs", () => {
  const photo = {
    ...a,
    url: a.url + "2",
    image: { url: "https://www.nasa.gov/example.jpg", credit: "NASA" },
  };
  const old = {
    ...photo,
    url: a.url + "3",
    publishedAt: new Date(now - 86400000 * 8).toISOString(),
  };
  const { ordered, rail } = happyFront([a, old, photo], now);
  assert.deepEqual(ordered, [photo, a, old]);
  assert.deepEqual(rail, [a]);
});
