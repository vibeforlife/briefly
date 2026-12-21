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
for (const name of publishers) {
  const list = selected.filter((a) => a.source === name);
  for (let i = 0; i < list.length; i += 10)
    console.log(
      "::notice::" +
        JSON.stringify([
          name,
          ...list.slice(i, i + 10).map((a) => a.title),
        ]).replaceAll("%", "%25"),
    );
}
