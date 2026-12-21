import { time, topics, newest, type Article } from "../../shared/news";
import { related } from "./coverage";
import { diverseBriefing } from "./briefing";
import type { Profile } from "./reader";

export const day = 86400000;
export function groupStories(items: Article[]) {
  const groups = new Map<string, Article[]>(),
    used = new Set<string>();
  for (const a of items) {
    if (used.has(a.url)) continue;
    const reports = related(a, items)
      .filter((b) => !used.has(b.url))
      .sort(newest);
    groups.set(a.url, reports);
    for (const b of [a, ...reports]) used.add(b.url);
  }
  return groups;
}
export function breadth(a: Article, groups: Map<string, Article[]>) {
  const reports = [a, ...(groups.get(a.url) || [])];
  return new Set(reports.map((x) => x.syndicatedBy || x.source)).size;
}
export function leading(
  items: Article[],
  groups: Map<string, Article[]>,
  now: number,
) {
  const fresh = items.filter((a) => time(a) > now - day && groups.has(a.url));
  const choices = fresh.length ? fresh : items.filter((a) => groups.has(a.url));
  return diverseBriefing(
    [...choices].sort(
      (a, b) => breadth(b, groups) - breadth(a, groups) || newest(a, b),
    ),
    5,
  );
}
export function movements(items: Article[], now: number) {
  return topics
    .slice(2)
    .map((topic) => {
      const dated = items.filter(
        (a) => a.topics.includes(topic) && time(a) > now - 2 * day,
      );
      const count = dated.filter((a) => time(a) > now - day).length;
      return { topic, count, change: count * 2 - dated.length };
    })
    .filter((row) => row.count)
    .sort((a, b) => b.change - a.change || b.count - a.count);
}
export function feedbackScore(a: Article, p: Profile) {
  return (
    a.topics.reduce((n, t) => n + (p.weights[t] || 0), 0) +
    (p.weights[a.source] || 0)
  );
}
export function goodSection(a: Article) {
  const t = a.title;
  if (
    /wildlife|animal|whale|turtle|elephant|penguin|species|puppy|kitten|\b(?:dogs?|cats?|fish|birds?|salmon|sloths?|crocodile|dolphins?|kangaroo|manta ray|jaguar|oysters?)\b/i.test(
      t,
    )
  )
    return "Wildlife";
  if (
    /renewable|climate|emissions|pollution|recycl|clean energy|electric vehicles|solar|going electric|clean water/i.test(
      t,
    )
  )
    return "Environment";
  if (/solution|solved|tackles|eradicated|reduced/i.test(t)) return "Solutions";
  if (
    /conserv|forest|ocean|habitat|trees|plants|garden|wetland|orchid/i.test(t)
  )
    return "Nature";
  if (
    /health|medical|cancer|hospital|therapy|doctor|transplant|allergy|vaccine/i.test(
      t,
    )
  )
    return "Health";
  if (/scien|research|invent|discover|technology|telescope|NASA/i.test(t))
    return "Discovery";
  if (
    /kind|donat|rescue|gift|help|volunteer|charity|fundraiser|reunited/i.test(t)
  )
    return "Kindness";
  return "Community";
}
