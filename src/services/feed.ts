import { fixtures, pagesBuild } from "../environment";
import { merge, type Article } from "../../shared/news";
import { valid } from "./reader";
export type Feed = {
  edition?: string;
  generatedAt?: number;
  happyArchive?: Article[];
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
  if (
    import.meta.env.DEV &&
    !fixtures &&
    location.hostname.endsWith("--preview.chatgpt.site")
  ) {
    try {
      const published = await fetch(
        "https://vibeforlife.github.io/briefly/feed.json",
        {
          signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
          referrerPolicy: "no-referrer",
          credentials: "omit",
          redirect: "error",
        },
      );
      if (published.ok) return await parseFeed(published, signal, true);
    } catch {
      signal.throwIfAborted();
    }
  }
  const res = await fetch(
    import.meta.env.BASE_URL + (pagesBuild ? "feed.json" : "api/feed"),
    {
      signal: AbortSignal.any([signal, AbortSignal.timeout(22000)]),
      redirect: "error",
      cache: "no-cache",
    },
  );
  return parseFeed(res, signal, pagesBuild);
}
async function parseFeed(
  res: Response,
  signal: AbortSignal,
  publicOnly: boolean,
) {
  if (!res.ok) throw Error("News unavailable");
  const feed: Feed = await res.json();
  if (
    (publicOnly && feed.sample !== false) ||
    !Array.isArray(feed.articles) ||
    !feed.articles.length ||
    !Array.isArray(feed.health) ||
    (feed.happyArchive !== undefined &&
      (!Array.isArray(feed.happyArchive) || !feed.happyArchive.every(valid))) ||
    !feed.articles.every(valid)
  )
    throw Error("Invalid feed");
  signal.throwIfAborted();
  feed.articles = merge(feed.articles);
  cache = { feed, at: Date.now() };
  return feed;
}
