import { writeFile } from "node:fs/promises";
import { live, liveSources } from "./live";
import { canonicalUrl } from "../shared/news";

// Explicit public list, independent of private preview source additions.
const sources = liveSources.filter((source) => source.id === "nasa");
const feed = await live(sources);
feed.articles = feed.articles.filter((article) => {
  const url = canonicalUrl(article.url);
  return url && /^https:\/\/([a-z0-9-]+\.)*nasa\.gov\//i.test(url);
});
if (!feed.articles.length || feed.health.some((h) => !h.lastSuccess))
  throw Error("No publishable feed. Retain the previous Pages deployment.");
await writeFile("dist/feed.json", JSON.stringify(feed));
console.log("Pages headlines", feed.articles.length);
