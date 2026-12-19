import { writeFile } from "node:fs/promises";
import { live, liveSources } from "./live";
import { canonicalUrl } from "../shared/news";

// Explicit public list, independent of private preview source additions.
const approved = new Set([
  "nasa", "global-voices", "global-voices-canada", "global-voices-palestine",
  "global-voices-health", "global-voices-business", "global-voices-environment",
  "global-voices-technology",
]);
const sources = liveSources.filter((source) => approved.has(source.id));
const feed = await live(sources);
feed.articles = feed.articles.filter((article) => {
  const url = canonicalUrl(article.url);
  if (!url) return false;
  if (article.source === "Global Voices")
    return !!article.byline && new URL(url).origin === "https://globalvoices.org";
  return article.source === "NASA" && /^https:\/\/([a-z0-9-]+\.)*nasa\.gov\//i.test(url);
});
if (!feed.articles.length || !feed.articles.some((a) => a.source === "Global Voices"))
  throw Error("No publishable feed. Retain the previous Pages deployment.");
await writeFile("dist/feed.json", JSON.stringify(feed));
console.log("Pages headlines", feed.articles.length);
