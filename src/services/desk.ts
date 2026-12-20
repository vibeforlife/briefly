import { diverseBriefing } from "./briefing";
import { type Article, time } from "../../shared/news";
import { registry } from "../../shared/registry";
import { isLikelyPaywalled } from "./paywallService";
import { day } from "./edition";
import type { Profile } from "./reader";
export const markets = new Map(registry.map((r) => [r.name, r.country]));
markets.set("NASA", "US");
export const desks = [
  "Top stories",
  "While you were away",
  "For you",
  "Following",
  "Around the world",
  "Canada",
  "Underreported",
  "Deep dives",
  "Happy News",
];
export const blank = {
  country: "",
  region: "",
  age: "",
  state: "",
  access: "",
  photos: false,
  exclude: "",
  kind: "",
  date: "",
};
export type Filters = typeof blank;
export const marketName = (code: string) => {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) || code;
  } catch {
    return code;
  }
};
export function accepts(
  a: Article,
  f: Filters,
  read: Set<string>,
  now: number,
) {
  const stamp = time(a);
  return (
    (!f.country || markets.get(a.source) === f.country) &&
    (!f.region || a.region === f.region) &&
    (!f.kind || a.kind === f.kind) &&
    (!f.state || read.has(a.url) === (f.state === "Read")) &&
    (!f.age || stamp >= now - Number(f.age) * 3600000) &&
    (!f.date || a.publishedAt.slice(0, 10) === f.date) &&
    (!f.photos || !!a.image) &&
    (!f.access ||
      isLikelyPaywalled(a.url) === (f.access === "Likely paywall")) &&
    !f.exclude
      .toLowerCase()
      .split(",")
      .some((s) => s.trim() && a.title.toLowerCase().includes(s.trim()))
  );
}
export function deskPicks(
  name: string,
  a: Article,
  p: Profile,
  previous: number,
  peers: number,
  liked: boolean,
  positive: boolean,
) {
  switch (name) {
    case "While you were away":
      return !!previous && time(a) > previous;
    case "For you":
      return liked;
    case "Following":
      return (
        p.stories.some((s) => s.items.some((x) => x.url === a.url)) ||
        p.publishers.includes(a.source)
      );
    case "Around the world":
      return a.topics.includes("world");
    case "Canada":
      return a.topics.includes("canada");
    case "Underreported":
      return !peers && !!time(a);
    case "Deep dives":
      return (
        a.kind === "Investigative" ||
        /analysis|explainer|investigation|long read/i.test(a.title)
      );
    case "Happy News":
      return positive;
    default:
      return false;
  }
}
export function arrange(
  items: Article[],
  p: Profile,
  previous: number,
  groups: Map<string, Article[]>,
  liked: (a: Article) => boolean,
  positive: (a: Article) => boolean,
) {
  const remaining = new Set(items);
  const blocks = [];
  for (const name of p.desks) {
    if (p.hidden.includes(name) || name === "Top stories") continue;
    const stories = [];
    for (const a of remaining) {
      if (
        deskPicks(
          name,
          a,
          p,
          previous,
          groups.get(a.url)?.length || 0,
          liked(a),
          positive(a),
        )
      ) {
        stories.push(a);
        remaining.delete(a);
        if (stories.length === 3) break;
      }
    }
    if (stories.length) blocks.push({ name, stories });
  }
  return { blocks, rest: [...remaining] };
}
export function daysBack(items: Article[], now: number) {
  return Array.from(
    { length: 7 },
    (_, i) =>
      items.filter(
        (a) => time(a) > now - (7 - i) * day && time(a) <= now - (6 - i) * day,
      ).length,
  );
}

// The rail is text-only. Reserve recent illustrated reports for the photo cards.
export function happyFront(items: Article[], now: number) {
  const recent = items.filter((a) => time(a) > now - 7 * day);
  const photos = diverseBriefing(
    recent.filter((a) => a.image),
    10,
  );
  const rail = diverseBriefing(
    recent.filter((a) => !a.image),
    5,
  );
  return { ordered: [...new Set([...photos, ...items])], rail };
}
