import {
  parse,
  readLimited,
  upstream,
  type Secrets,
  type Source,
} from "./providers";
import { merge, type Article } from "../../shared/news";
export type Entry = {
  attempt: number;
  next: number;
  day: number;
  used: number;
  failures: number;
  success: number;
  items: Article[];
};
export interface Store {
  get<T>(k: string): Promise<T | undefined>;
  put<T>(k: string, v: T): Promise<unknown>;
}
export const minute = 60000;
export async function consume(
  store: Store,
  key: string,
  window: number,
  max: number,
  now: number,
) {
  const slot = Math.floor(now / window);
  const old = await store.get<{ slot: number; count: number }>(key);
  const count = old?.slot === slot ? old.count : 0;
  if (count >= max) return false;
  await store.put(key, { slot, count: count + 1 });
  return true;
}
// Called serially by one durable object. Reserve each attempt before dispatch.
export async function aggregate(
  sources: Source[],
  store: Store,
  keys: Secrets,
  send: typeof fetch = fetch,
  now = Date.now(),
) {
  const day = Math.floor(now / 86400000);
  const records = await Promise.all(
    sources.map(async (s) => {
      const key = "feed:" + s.id;
      const e: Entry = (await store.get<Entry>(key)) ?? {
        attempt: 0,
        next: 0,
        day,
        used: 0,
        failures: 0,
        success: 0,
        items: [],
      };
      if (e.day !== day) {
        e.day = day;
        e.used = 0;
      }
      return { s, e, key };
    }),
  );
  const due = records
    .filter(({ s, e }) => e.next <= now && e.used < s.limit)
    .sort((a, b) => a.e.attempt - b.e.attempt)
    .slice(0, 8);
  const queue: typeof due = [];
  for (const rec of due) {
    if (!(await consume(store, "daily", 86400000, 500, now))) break;
    const { e, key } = rec;
    e.used++;
    e.attempt = now;
    e.next = now + minute;
    await store.put(key, e);
    queue.push(rec);
  }
  async function run() {
    while (queue.length) {
      const { s, e, key } = queue.shift()!;
      try {
        const r = await send(upstream(s, keys).href, {
          redirect: "error",
          signal: AbortSignal.timeout(s.timeout),
        });
        if (!r.ok) throw Error("Unavailable");
        e.items = parse(s, await readLimited(r));
        e.success = now;
        e.failures = 0;
        e.next = now + 30 * minute;
      } catch {
        e.failures++;
        e.next = now + minute * 2 ** Math.min(8, e.failures);
      }
      await store.put(key, e);
    }
  }
  await Promise.all([run(), run(), run()]);
  const articles = merge(
    records.flatMap(({ e }) => (now - e.success < 86400000 ? e.items : [])),
  );
  return {
    articles,
    health: records.map(({ s, e }) => ({
      id: s.id,
      lastSuccess: e.success,
      state:
        e.used >= s.limit && e.next <= now
          ? "quota"
          : e.failures
            ? e.success && now - e.success < 86400000
              ? "stale"
              : "failed"
            : e.success
              ? "cached"
              : "pending",
    })),
  };
}
