import { readFileSync } from "node:fs";
import type { Article } from "../shared/news";
import { isHappyNews } from "../src/services/happyNews";
import { rank, empty } from "../src/services/reader";
import { groupStories } from "../src/services/edition";
const {
  articles,
  happyArchive = [],
}: { articles: Article[]; happyArchive?: Article[] } = JSON.parse(
  readFileSync("dist/feed.json", "utf8"),
);
const pool = [...articles, ...happyArchive];
const profile = empty();
profile.happy = true;
const selected = rank(pool, "Latest", profile, 0, Date.now());
if (selected.some((a) => !isHappyNews(a))) throw Error("Happy filter bypassed");
const publishers = new Set(selected.map((a) => a.source));
const groups = groupStories(selected);
console.log(
  "::notice::" +
    selected.length +
    " Happy News reports, " +
    groups.size +
    " groups, " +
    publishers.size +
    " publishers, " +
    selected.filter((a) => a.image).length +
    " photo links",
);
// Keep the sampled review inside GitHub's check annotation size and count limits.
const rows = selected.map((a) => [a.source, a.title]);
let batch: string[][] = [];
for (const row of rows) {
  if (JSON.stringify([...batch, row]).length > 3200) {
    console.log("::notice::" + JSON.stringify(batch).replaceAll("%", "%25"));
    batch = [];
  }
  batch.push(row);
}
if (batch.length)
  console.log("::notice::" + JSON.stringify(batch).replaceAll("%", "%25"));
