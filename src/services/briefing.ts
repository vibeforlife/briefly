import type { Article as NewsArticle } from "../../shared/news";
export function diverseBriefing(
  articles: NewsArticle[],
  limit: number,
): NewsArticle[] {
  const buckets = new Map<string, NewsArticle[]>();
  for (const a of articles) {
    const key = a.source.trim().toLowerCase();
    const b = buckets.get(key) || [];
    b.push(a);
    buckets.set(key, b);
  }
  const result: NewsArticle[] = [];
  while (result.length < limit && buckets.size) {
    for (const [key, b] of buckets) {
      const a = b.shift();
      if (a) result.push(a);
      if (!b.length) buckets.delete(key);
      if (result.length >= limit) break;
    }
  }
  return result;
}
