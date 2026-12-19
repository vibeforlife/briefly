export const topics = [
  "all",
  "top",
  "world",
  "politics",
  "canada",
  "palestine",
  "technology",
  "business",
  "health",
  "science",
  "environment",
  "sports",
  "entertainment",
  "solutions",
];
export const label = (topic: string) =>
  topic === "palestine"
    ? "Palestine & Israel"
    : topic[0].toUpperCase() + topic.slice(1);
export type Article = {
  url: string;
  title: string;
  byline?: string;
  license?: string;
  image?: { url: string; credit: string; license?: string };
  source: string;
  publishedAt: string;
  providers: string[];
  topics: string[];
  language: string;
  region: string;
  kind: string;
  also?: string[];
  syndicatedBy?: string;
};
export function canonicalUrl(value: unknown) {
  if (
    typeof value !== "string" ||
    value.length > 2048 ||
    [...value].some((c) => c.charCodeAt(0) < 32 || c === "\\")
  )
    return null;
  try {
    const u = new URL(value);
    if (
      !["https:", "http:"].includes(u.protocol) ||
      u.username ||
      u.password ||
      u.port ||
      !u.hostname.includes(".") ||
      /^[\d.]+$|\.local$|\.localhost$/.test(u.hostname)
    )
      return null;
    u.hash = "";
    for (const k of [...u.searchParams.keys()])
      if (/^(utm_|fbclid$|gclid$|mc_[ce]id$)/i.test(k))
        u.searchParams.delete(k);
    return u.href;
  } catch {
    return null;
  }
}
export function classify(title: string) {
  const patterns: Record<string, RegExp> = {
    palestine: /\b(palestin\w*|gaza|israel\w*|west bank|jerusalem)\b/i,
    canada:
      /\b(canada|canadian|toronto|ottawa|qu[eé]bec|ontario|alberta|vancouver|montreal|british columbia)\b/i,
    environment:
      /climate|conservation|forest|pollution|biodiversity|wildfire|drought|renewable energy/i,
    technology:
      /software|computer|robot|technolog|cybersecurity|artificial intelligence|internet|data cent(?:er|re)|digital rights|\bAI\b/i,
    business:
      /\b(?:markets?|econom\w+|business|trade|inflation|tariffs?|banking|finance)\b/i,
    health:
      /vaccine|hospital|health|treatment|disease|medical|malaria|pandemic/i,
    science: /research|science|\bspace\w*|discovery|astronom|nasa|telescope/i,
    politics:
      /election|parliament|government|presiden|minister|ballot|democra/i,
    world: /international|diplomacy|united nations/i,
    sports: /football|cricket|sport/i,
    entertainment: /film|music|cinema/i,
    solutions:
      /restor(ed|ation)|cut emissions|reduced|solution|eradicated|expanded access/i,
  };
  return Object.keys(patterns).filter((t) => patterns[t].test(title));
}
export const time = (a: Article) => Date.parse(a.publishedAt) || 0;
export const newest = (a: Article, b: Article) =>
  time(b) - time(a) || a.url.localeCompare(b.url);
export const words = (a: Article) =>
  new Set(
    a.title
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu)
      ?.filter(
        (w) =>
          w.length > 2 &&
          ![
            "the",
            "and",
            "for",
            "with",
            "from",
            "after",
            "that",
            "this",
            "over",
          ].includes(w),
      ) || [],
  );
export function similar(a: Article, b: Article, strict = false) {
  if (!time(a) || !time(b) || Math.abs(time(a) - time(b)) > 48 * 3600000)
    return false;
  const x = words(a),
    y = words(b),
    overlap = [...x].filter((w) => y.has(w)).length;
  if (
    strict &&
    a.title.match(/\d+|\b(?:no|not|never)\b/gi)?.join() !==
      b.title.match(/\d+|\b(?:no|not|never)\b/gi)?.join()
  )
    return false;
  if (
    strict &&
    x.size >= 4 &&
    a.title
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim() ===
      b.title
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim()
  )
    return true;
  return (
    overlap >= (strict ? 7 : 4) &&
    overlap / Math.max(x.size, y.size) >= (strict ? 0.92 : 0.6)
  );
}
export function merge(input: Article[]) {
  const byUrl = new Map<string, Article>(),
    bySource = new Map<string, Article[]>();
  for (const a of [...input].sort(newest)) {
    const url = canonicalUrl(a.url);
    if (!url || !a.title?.trim()) continue;
    const group = bySource.get(a.source) || [];
    const existing = byUrl.get(url) || group.find((b) => similar(a, b, true));
    if (existing) {
      if (existing.url === url && !existing.image && a.image)
        existing.image = a.image;
      existing.providers = [
        ...new Set([...existing.providers, ...a.providers]),
      ];
      existing.topics = [...new Set([...existing.topics, ...a.topics])];
      if (existing.url !== url)
        existing.also = [...new Set([...(existing.also || []), url])];
      byUrl.set(url, existing);
    } else {
      const item = { ...a, url };
      byUrl.set(url, item);
      group.push(item);
      bySource.set(a.source, group);
    }
  }
  return [...new Set(byUrl.values())];
}
