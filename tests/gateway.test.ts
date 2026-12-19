import { test } from "node:test";
import assert from "node:assert/strict";
import { aggregate, consume, minute } from "../worker/src/gateway";
import {
  parse,
  upstream,
  readLimited,
  type Source,
  type Provider,
} from "../worker/src/providers";
import worker from "../worker/src/index";
import { canonicalUrl, merge } from "../shared/news";
import { registry } from "../shared/registry";
const rss: Source = {
  id: "demo",
  name: "Demo",
  provider: "rss",
  feed: "https://example.org/rss",
  timeout: 2000,
  limit: 3,
};
const sample =
  "<rss><channel><item><title>Gaza water supply</title><link>https://example.org/post?utm_source=a&amp;id=4</link><source>Wire</source><pubDate>2025-01-01T12:00:00Z</pubDate></item></channel></rss>";
const atom =
  '<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Science news</title><link rel="self" href="https://example.org/feed"/><link rel="alternate" href="https://example.org/news"/></entry></feed>';
function memory() {
  const m = new Map<string, unknown>();
  return {
    async get<T>(k: string) {
      return structuredClone(m.get(k)) as T | undefined;
    },
    async put<T>(k: string, v: T) {
      m.set(k, structuredClone(v));
    },
  };
}
test("RSS attribution, dedicated topic, normalization and Atom alternate links", () => {
  const [a] = parse(rss, sample);
  assert.equal(a.url, "https://example.org/post?id=4");
  assert.equal(a.syndicatedBy, "Wire");
  assert.deepEqual(a.topics, ["palestine"]);
  assert.equal(parse(rss, atom)[0].url, "https://example.org/news");
  assert.equal(
    merge([a, { ...a, providers: ["other"] }])[0].providers.length,
    2,
  );
});
test("deny unsafe URLs, entities, oversized and malformed input", async () => {
  for (const x of [
    "file:///etc",
    "javascript:alert(1)",
    "http://a:b@example.org",
    "http://localhost",
    "http://127.1",
    "http://[::1]",
  ])
    assert.equal(canonicalUrl(x), null);
  for (const x of [
    "<rss>",
    "<!DOCTYPE rss>" + sample,
    "<!ENTITY x>" + sample,
    "x".repeat(750001),
    "<html></html>",
  ])
    assert.throws(() => parse(rss, x));
  await assert.rejects(readLimited(new Response("x".repeat(750001))));
  assert.throws(() => upstream({ ...rss, feed: "http://example.org" }, {}));
});
for (const provider of [
  "google",
  "newsapi",
  "gnews",
  "newsdata",
  "guardian",
  "gdelt",
] as Provider[]) {
  test("adapter " + provider, () => {
    const s = { ...rss, id: provider, provider };
    const base = {
      title: "Example",
      url: "https://example.org/story",
      source: { name: "News" },
    };
    const body =
      provider === "google"
        ? atom
        : JSON.stringify(
            provider === "guardian"
              ? {
                  response: {
                    results: [{ webTitle: "Example", webUrl: base.url }],
                  },
                }
              : provider === "newsdata"
                ? {
                    results: [
                      { title: "Example", link: base.url, source_name: "News" },
                    ],
                  }
                : { articles: [base] },
          );
    assert.equal(parse(s, body)[0].providers[0], provider);
    assert.equal(upstream(s, { [provider]: "dummy" }).protocol, "https:");
    if (!["google", "gdelt"].includes(provider))
      assert.throws(() => upstream(s, {}));
  });
}
test("cache, stale recovery window, backoff and daily quota", async () => {
  let calls = 0;
  const store = memory(),
    t = 86400000;
  const run = (m: number) =>
    aggregate(
      [rss],
      store,
      {},
      async () => {
        calls++;
        return new Response(sample, { status: calls === 1 ? 200 : 503 });
      },
      t + m * minute,
    );
  assert.equal((await run(0)).articles.length, 1);
  await run(29);
  assert.equal(calls, 1);
  assert.equal((await run(31)).health[0].state, "stale");
  await run(32);
  assert.equal(calls, 2);
  await run(34);
  await run(60);
  assert.equal(calls, 3);
  assert.equal((await run(1450)).articles.length, 0);
});
test("bounded parallelism, partial failures and fair refill", async () => {
  const sources = Array.from({ length: 12 }, (_, i) => ({
    ...rss,
    id: String(i),
  }));
  const store = memory();
  let active = 0,
    peak = 0,
    count = 0;
  const send = async () => {
    active++;
    peak = Math.max(active, peak);
    await new Promise((r) => setTimeout(r, 2));
    active--;
    return new Response(++count === 1 ? "bad" : sample);
  };
  const a = await aggregate(sources, store, {}, send);
  assert.equal(peak, 3);
  assert.equal(count, 8);
  assert.equal(a.articles.length, 1);
  assert.equal(a.health.filter((h) => h.state === "failed").length, 1);
  await aggregate(sources, store, {}, send);
  assert.equal(count, 12);
});
test("rate windows, disabled worker and unique owner-approved directory", async () => {
  const store = memory();
  assert.ok(await consume(store, "test", 60, 1, 1));
  assert.ok(!(await consume(store, "test", 60, 1, 2)));
  assert.ok(await consume(store, "test", 60, 1, 61));
  assert.equal(
    (await worker.fetch(new Request("https://local/feed"), {} as never)).status,
    403,
  );
  assert.equal(new Set(registry.map((r) => r.website)).size, registry.length);
  assert.ok(
    registry.length === 87 &&
      registry.every(
        (r) => r.enabled && r.permission === "owner-confirmed headline links",
      ),
  );
});
test("observation date is not publication and provider errors are isolated", () => {
  const s = { ...rss, provider: "gdelt" as const };
  const [article] = parse(
    s,
    JSON.stringify({
      articles: [
        {
          url: "https://example.org/item",
          domain: "example.org",
          title: "Study",
          seendate: "20250201T120000Z",
        },
      ],
    }),
  );
  assert.equal(article.publishedAt, "");
  assert.equal(article.source, "example.org");
  assert.throws(() =>
    parse(s, JSON.stringify({ status: "error", articles: [] })),
  );
});
test("timeouts defer retry and missing credentials never reach the network", async () => {
  let attempts = 0;
  const result = await aggregate(
    [rss, { ...rss, provider: "guardian", id: "guardian" }],
    memory(),
    {},
    async (_, init) => {
      attempts++;
      assert.equal(init?.redirect, "error");
      assert.ok(init?.signal);
      throw new DOMException("Timeout", "TimeoutError");
    },
  );
  assert.equal(attempts, 1);
  assert.ok(result.health.every((h) => h.state === "failed"));
});
test("endpoint requires an explicit development stage and a nonempty allowlist", async () => {
  const token = "fixture".repeat(6);
  const request = new Request("https://example.org/feed", {
    headers: { Authorization: "Bearer " + token },
  });
  for (const [stage, code] of [
    ["production", 403],
    ["isolated-development", 503],
  ]) {
    const answer = await worker.fetch(request, {
      STAGE: stage,
      INTERNAL_TOKEN: token,
    } as never);
    assert.equal(answer.status, code);
  }
});
