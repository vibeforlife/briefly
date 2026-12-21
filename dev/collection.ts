import { type Article, merge, time } from "../shared/news";
import { registry } from "../shared/registry";
import { articleLink } from "./headlines";
import { editorial } from "./recovery";
import { isHappyNews } from "../src/services/happyNews";

const authorized = new Map(
  registry.filter((p) => p.enabled).map((p) => [p.name, p.website]),
);
const windowMs = 30 * 86400000;
export type Entry = { article: Article; observed: number };
// Only an actual source retrieval renews the observation time. Never re-date an article.
export function collect(
  current: Article[],
  previous: Entry[],
  now: number,
  delayed = new Set<string>(),
) {
  const fresh = new Map(current.map((a) => [a.url, a]));
  const rows = new Map<string, Entry>();
  const keep = ({ article: a, observed }: Entry) => {
    const website = authorized.get(a.source);
    if (
      !website ||
      !articleLink(website, a.url) ||
      !Number.isFinite(observed) ||
      observed > now ||
      observed <= now - windowMs
    )
      return;
    if (time(a) && (time(a) <= now - windowMs || time(a) > now + 300000))
      return;
    if (!editorial(a) || !isHappyNews(a)) return;
    rows.set(a.url, { article: a, observed });
  };
  for (const entry of previous)
    if (!fresh.has(entry.article.url) || delayed.has(entry.article.source))
      keep(entry);
  for (const article of fresh.values())
    if (!delayed.has(article.source)) keep({ article, observed: now });
  const retained = Array.from(rows.values())
    .sort(
      (a, b) =>
        (time(b.article) || b.observed) - (time(a.article) || a.observed),
    )
    .slice(0, 300);
  const extra = merge(
    retained.filter((e) => !fresh.has(e.article.url)).map((e) => e.article),
  );
  return { retained, extra };
}
