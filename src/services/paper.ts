import { type Article, time, similar } from "../../shared/news";
import type { Profile } from "./reader";
import { markets } from "./desk";
import { day, groupStories } from "./edition";
import { diverseBriefing } from "./briefing";
export const controls = [
  "Local → Worldwide",
  "Familiar → Discovery",
  "Headlines → Analysis",
  "Serious → Uplifting",
  "Wire → Investigative",
];
export const neutral = [50, 50, 50, 50, 50];
export const paperModes = [
  "Morning paper",
  "World in 60 seconds",
  "What changed",
  "Outside the headlines",
  "Curiosity corner",
  "Broaden my horizons",
  "Calm edition",
  "Photo essay",
  "Sunday magazine",
  "Watchlist",
  "Focus",
];
export const curious = (a: Article) =>
  a.topics.includes("science") ||
  /archaeolog|invent|discover|history|space|ocean|wildlife|explor|breakthrough|ancient|museum|nature|species/i.test(
    a.title,
  );
const long = (a: Article) =>
  a.kind === "Investigative" ||
  /analysis|explainer|explained|investigation|long read|why |how /i.test(
    a.title,
  );
const local = (a: Article, p: Profile) =>
  p.local
    ? p.local
        .toLowerCase()
        .split(",")
        .some((x) => x.trim() && a.title.toLowerCase().includes(x.trim()))
    : a.topics.includes("canada");
export function personal(
  items: Article[],
  p: Profile,
  liked: (a: Article) => boolean,
  positive: (a: Article) => boolean,
) {
  const seen = new Set(p.history.map((h) => h.article.source));
  const counts = new Map<string, number>();
  for (const { article } of p.history)
    for (const t of article.topics) counts.set(t, (counts.get(t) || 0) + 1);
  return items
    .map((a, i) => {
      const familiar = seen.has(a.source) || liked(a);
      const signals = [
        !local(a, p),
        !familiar,
        long(a),
        positive(a),
        a.kind === "Investigative" ? true : a.kind === "Wire" ? false : null,
      ];
      const score =
        signals.reduce<number>(
          (s, v, k) =>
            s + (v === null ? 0 : ((v ? 1 : -1) * (p.mix[k] - 50)) / 10),
          0,
        ) +
        Number(liked(a)) * 3 +
        Math.min(
          2,
          a.topics.reduce((n, t) => n + (counts.get(t) || 0), 0) / 5,
        ) -
        i / Math.max(1, items.length);
      return { a, score };
    })
    .sort((x, y) => y.score - x.score)
    .map((x) => x.a);
}
export function paper(
  items: Article[],
  mode: string,
  p: Profile,
  now: number,
  liked: (a: Article) => boolean,
  positive: (a: Article) => boolean,
) {
  const history = p.history.map((h) => h.article);
  const fresh = items.filter((a) => time(a) > now - 7 * day);
  const unique = (rows: Article[]) => {
    const groups = groupStories(rows);
    return rows.filter((a) => groups.has(a.url));
  };
  const seen = new Set(history.map((a) => a.url));
  const unseen = (a: Article) => !seen.has(a.url);
  const changed = (a: Article) =>
    unseen(a) &&
    (p.stories.some(
      (s) => s.items.some((b) => b.url === a.url) && !s.seen.includes(a.url),
    ) ||
      history.some((b) => time(a) > time(b) && similar(a, b)));
  const pick = (rows: Article[], n: number) => diverseBriefing(unique(rows), n);
  switch (mode) {
    case "For you":
      return personal(items, p, liked, positive);
    case "What changed":
      return fresh.filter(changed);
    case "Watchlist":
      return items.filter((a) => p.watch.includes(markets.get(a.source) || ""));
    case "World in 60 seconds":
      return pick(
        fresh.filter(
          (a) => a.topics.includes("world") || !!markets.get(a.source),
        ),
        6,
      );
    case "Curiosity corner":
      return pick(items.filter(curious), 18);
    case "Sunday magazine":
      return pick(
        items.filter((a) => long(a) || curious(a)),
        12,
      );
    case "Photo essay":
      return pick(
        items.filter((a) => a.image),
        12,
      );
    case "Broaden my horizons":
      return pick(
        items.filter(
          (a) => !history.some((b) => b.source === a.source) && !liked(a),
        ),
        12,
      );
    case "Outside the headlines": {
      const groups = groupStories(fresh);
      return diverseBriefing(
        fresh.filter((a) => groups.get(a.url)?.length === 0),
        12,
      );
    }
    case "Calm edition":
    case "Morning paper": {
      const pool = unique(
        fresh.filter(
          (a) =>
            mode !== "Calm edition" ||
            !/(kill|war\b|dead|crisis|disaster|terror|attack|shoot|murder|bomb|shocking|horror|violence|blood|missile|massacre|panic|death)/i.test(
              a.title,
            ),
        ),
      );
      const end = p.uplift ? pool.find(positive) : undefined;
      const selected = new Set<Article>();
      const add = (fn: (a: Article) => boolean) => {
        const a = pool.find((b) => b !== end && !selected.has(b) && fn(b));
        if (a) selected.add(a);
      };
      for (const a of diverseBriefing(
        pool.filter((a) => a !== end && unseen(a)),
        5,
      ))
        selected.add(a);
      add(changed);
      add((a) => local(a, p));
      add(long);
      add(liked);
      return [...selected, ...(end ? [end] : [])];
    }
    default:
      return items;
  }
}
export function topicsToExplore(items: Article[]) {
  const mentions = new Map<string, Set<string>>();
  for (const a of items) {
    for (const term of a.title.match(
      /\b(?:[A-Z][\p{L}-]+(?:\s+[A-Z][\p{L}-]+){1,2}|[A-Z]{2,})\b/gu,
    ) || []) {
      if (/^(The |How |Why |What |This |APOD|LIVE|VIDEO)/.test(term)) continue;
      const set = mentions.get(term) || new Set<string>();
      set.add(a.source);
      mentions.set(term, set);
    }
  }
  return [...mentions]
    .filter(([, s]) => s.size > 1)
    .sort((a, b) => b[1].size - a[1].size)
    .slice(0, 8);
}
