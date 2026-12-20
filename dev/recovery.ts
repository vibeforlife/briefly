import type { Article } from "../shared/news";
export function editorial(a: Article) {
  return !/^(?:\[?(?:sponsored (?:content|post)|paid (?:post|content)|advertorial|advertisement|partner content|press release)\]?|sponsored)\s*[:|–—-]/i.test(
    a.title.trim(),
  );
}
type Row = { name: string; checked: number; articles: Article[] };
export function recover(rows: Row[], previous: Row[], now: number) {
  const restored = new Set<string>();
  for (const row of rows) {
    const old = previous.find((p) => p.name === row.name);
    if (!old || old.checked > now || now - old.checked >= 86400000) continue;
    if (!row.articles.length && old.articles.length) {
      row.articles = old.articles;
      row.checked = old.checked;
      restored.add(row.name);
    } else {
      for (const a of row.articles)
        a.image ??= old.articles.find((b) => b.url === a.url)?.image;
    }
  }
  return restored;
}
