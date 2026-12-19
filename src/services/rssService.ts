import { canonicalUrl, type NewsArticle } from "./newsApiService";
import { isLikelyPaywalled } from "./paywallService";

export async function fetchRss(topic: string, search: string, signal?: AbortSignal): Promise<NewsArticle[]> {
  const base = import.meta.env.VITE_RSS_PROXY_BASE;
  if (!base) return [];
  const endpoint = new URL("/rss", base);
  endpoint.searchParams.set("topic", topic);
  const response = await fetch(endpoint, {signal});
  if (!response.ok) throw new Error("RSS gateway unavailable");
  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw new Error("Invalid RSS response");
  const results: NewsArticle[] = [];
  for (const raw of data) {
    if (!raw || typeof raw !== "object" || typeof raw.title !== "string" || typeof raw.url !== "string") continue;
    const url = canonicalUrl(raw.url);
    if (!url) continue;
    const description = typeof raw.description === "string" ? raw.description : "";
    if (search.trim() && !(raw.title + " " + description).toLowerCase().includes(search.trim().toLowerCase())) continue;
    results.push({id:url,url,title:raw.title,source:typeof raw.source === "string" ? raw.source : new URL(url).hostname,publishedAt:typeof raw.publishedAt === "string" && Number.isFinite(Date.parse(raw.publishedAt)) ? raw.publishedAt : "",isPaywalled:isLikelyPaywalled(url),description});
  }
  return results;
}
