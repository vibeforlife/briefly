import { collect } from "./collection";
import { createHash } from "node:crypto";
import { readFile, writeFile, readdir } from "node:fs/promises";
import type { discover } from "./discovery";
import { recover, currentEdition } from "./recovery";
import { live, liveSources } from "./live";
import { canonicalUrl, merge } from "../shared/news";

// Explicit public list, independent of private preview source additions.
const approved = new Set([
  "nasa",
  "global-voices",
  "global-voices-canada",
  "global-voices-palestine",
  "global-voices-health",
  "global-voices-business",
  "global-voices-environment",
  "global-voices-technology",
]);
const sources = liveSources.filter((source) => approved.has(source.id));
const feed = await live(sources, true);
feed.articles = feed.articles.filter((article) => {
  const url = canonicalUrl(article.url);
  if (!url) return false;
  if (article.source === "Global Voices")
    return (
      !!article.byline && new URL(url).origin === "https://globalvoices.org"
    );
  return (
    article.source === "NASA" &&
    /^https:\/\/([a-z0-9-]+\.)*nasa\.gov\//i.test(url)
  );
});
const reports: Awaited<ReturnType<typeof discover>> = JSON.parse(
  await readFile("directory.local", "utf8").catch((e) => {
    if (e.code === "ENOENT" && !process.env.GITHUB_ACTIONS) return "[]";
    throw e;
  }),
);
const previous = JSON.parse(
  await readFile("previous.local", "utf8").catch(() => "[]"),
);
const stale = recover(reports, previous, Date.now());
const directory = reports.map(
  ({ name, state, checked, endpoint, articles }) => {
    if (articles.length) {
      feed.articles.push(...articles);
      feed.health.push({
        id: name,
        state: stale.has(name) ? "delayed" : "cached",
        lastSuccess: checked,
      });
    }
    return { name, state, checked, endpoint };
  },
);
const generatedAt = Date.now();
feed.articles = currentEdition(merge(feed.articles), generatedAt);
const publishers = new Set(feed.articles.map((a) => a.source));
if (
  process.env.GITHUB_ACTIONS &&
  (publishers.size < 40 || feed.articles.length < 300)
)
  throw Error("Severe source outage. Retain previous deployment.");
const { retained, extra } = collect(
  feed.articles,
  JSON.parse(await readFile("happy.local", "utf8").catch(() => "[]")),
  generatedAt,
  stale,
);
await writeFile("happy.local", JSON.stringify(retained));
const edition = createHash("sha256")
  .update(
    JSON.stringify([...feed.articles, ...extra].map((a) => [a.url, a.title])),
  )
  .digest("hex")
  .slice(0, 20);
await writeFile("dist/edition.json", JSON.stringify({ edition, generatedAt }));
if (!feed.articles.length)
  throw Error("Empty edition. Retain the previous deployment.");
await writeFile(
  "dist/feed.json",
  JSON.stringify({
    ...feed,
    directory,
    edition,
    generatedAt,
    happyArchive: extra,
  }),
);
await writeFile("previous.local", JSON.stringify(reports));
console.log("Pages headlines", feed.articles.length);

// Offline launch never caches publisher requests, personal data or the live feed.
const shell = [
  "index.html",
  "manifest.webmanifest",
  "briefly-v5-180.png",
  "briefly-v5-192.png",
  "briefly-v5-512.png",
  ...(await readdir("dist/assets"))
    .filter((file) => !file.startsWith("AuthGate"))
    .map((file) => "assets/" + file),
];
const worker = await readFile("dev/offline.js", "utf8");
await writeFile(
  "dist/sw.js",
  worker.replace("__SHELL__", JSON.stringify(shell)),
);
