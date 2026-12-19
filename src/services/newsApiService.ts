import { isLikelyPaywalled } from "./paywallService";

export type NewsArticle = {
  id: string;
  title: string;
  url: string;
  source: string;
  publishedAt: string;
  isPaywalled: boolean;
  imageUrl?: string;
  description?: string;
};

const proxy = import.meta.env.VITE_NEWS_PROXY_BASE || "https://briefly-news-proxy.listen2meagain25.workers.dev";
const categories = new Set(["technology", "business", "science", "health", "sports", "entertainment"]);
const keywords: Record<string, string> = {
  palestine: "Palestine OR Gaza OR Israel OR West Bank",
  politics: "politics OR election OR government",
  world: "international OR diplomacy OR geopolitics",
  environment: "climate OR environment OR conservation",
  canada: "Canada OR Canadian",
};

export function canonicalUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
    url.hash = "";
    for (const key of Array.from(url.searchParams.keys())) {
      if (/^utm_/i.test(key) || ["fbclid", "gclid"].includes(key)) url.searchParams.delete(key);
    }
    return url.toString();
  } catch { return null; }
}

export async function fetchNews({topic, searchTerm, signal}: {
  topic: string; searchTerm: string; signal?: AbortSignal;
}): Promise<NewsArticle[]> {
  const search = searchTerm.trim();
  const keyword = keywords[topic];
  const useEverything = Boolean(keyword && (topic !== "canada" || search));
  const url = new URL(useEverything ? "/v2/everything" : "/v2/top-headlines", proxy);
  url.searchParams.set("pageSize", "40");
  if (useEverything) {
    url.searchParams.set("language", "en");
    url.searchParams.set("sortBy", "publishedAt");
    url.searchParams.set("q", search ? "(" + keyword + ") AND (" + search + ")" : keyword);
  } else {
    if (topic === "canada") url.searchParams.set("country", "ca");
    else url.searchParams.set("language", "en");
    if (categories.has(topic)) url.searchParams.set("category", topic);
    else if (!search) url.searchParams.set("category", "general");
    if (search) url.searchParams.set("q", search);
  }
  const response = await fetch(url, {signal});
  if (!response.ok) throw new Error("News service returned HTTP " + response.status);
  const data = await response.json();
  if (data?.status === "error" || !Array.isArray(data?.articles)) throw new Error("Invalid news service response");
  const articles = new Map<string, NewsArticle>();
  for (const raw of data.articles as unknown[]) {
    if (!raw || typeof raw !== "object") continue;
    const a = raw as Record<string, unknown>;
    if (typeof a.title !== "string" || !a.title.trim() || a.title === "[Removed]" || typeof a.url !== "string") continue;
    const link = canonicalUrl(a.url);
    if (!link || articles.has(link)) continue;
    const source = a.source as {name?: unknown} | undefined;
    const date = typeof a.publishedAt === "string" && Number.isFinite(Date.parse(a.publishedAt)) ? a.publishedAt : "";
    const image = typeof a.urlToImage === "string" ? canonicalUrl(a.urlToImage) : null;
    articles.set(link, {id: link, url: link, title: a.title.trim(),
      source: typeof source?.name === "string" ? source.name : new URL(link).hostname,
      publishedAt: date, isPaywalled: isLikelyPaywalled(link),
      ...(image ? {imageUrl: image} : {}),
      ...(typeof a.description === "string" ? {description: a.description} : {})});
  }
  return [...articles.values()];
}
