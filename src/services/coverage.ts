import { similar, words, type Article } from "../../shared/news";

// Only compare stories sharing at least four headline terms. Reuse across cards.
const indexes = new WeakMap<Article[], Map<string, Article[]>>();
export function related(article: Article, feed: Article[]) {
  let index = indexes.get(feed);
  if (!index) {
    index = new Map();
    for (const item of feed) {
      for (const word of words(item)) {
        const entries = index.get(word) || [];
        entries.push(item);
        index.set(word, entries);
      }
    }
    indexes.set(feed, index);
  }
  const overlap = new Map<Article, number>();
  for (const word of words(article)) {
    for (const other of index.get(word) || []) {
      if (article.source !== other.source)
        overlap.set(other, (overlap.get(other) || 0) + 1);
    }
  }
  return [...overlap]
    .filter(
      ([other, n]) =>
        n >= 4 &&
        similar(article, other) &&
        /\b(?:not|no|never|denies|rejects)\b/i.test(article.title) ===
          /\b(?:not|no|never|denies|rejects)\b/i.test(other.title),
    )
    .map(([other]) => other);
}
