import { pagesBuild } from "../environment";
import { merge, type Article } from "../../shared/news";
import { valid } from "./reader";
export type Feed = {
  articles: Article[];
  health: { id: string; state: string; lastSuccess: number }[];
  directory?: {
    name: string;
    state: string;
    checked: number;
    endpoint: string;
  }[];
  sample: boolean;
};
let cache: { feed: Feed; at: number } | undefined;
export async function load(signal: AbortSignal, force = false) {
  if (!force && cache && Date.now() - cache.at < 300000) return cache.feed;
  const res = await fetch(
    import.meta.env.BASE_URL + (pagesBuild ? "feed.json" : "api/feed"),
    {
      signal: AbortSignal.any([signal, AbortSignal.timeout(22000)]),
      redirect: "error",
    },
  );
  if (!res.ok) throw Error("News unavailable");
  const feed: Feed = await res.json();
  if (
    (pagesBuild && feed.sample !== false) ||
    !Array.isArray(feed.articles) ||
    !Array.isArray(feed.health) ||
    !feed.articles.every(valid)
  )
    throw Error("Invalid feed");
  signal.throwIfAborted();
  feed.articles = merge(feed.articles);
  cache = { feed, at: Date.now() };
  return feed;
}
