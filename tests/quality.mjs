import { readFileSync, appendFileSync } from "node:fs";
const { articles, directory } = JSON.parse(
  readFileSync("dist/feed.json", "utf8"),
);
const publishers = new Set(articles.map((a) => a.source));
const missing = directory.filter((d) => !publishers.has(d.name));
const delayed = directory.filter((d) => !d.endpoint && publishers.has(d.name));
const photos = articles.filter((a) => a.image).length;
const noPhoto = [...publishers].filter(
  (name) => !articles.some((a) => a.source === name && a.image),
);
const warn = (text) => console.log("::warning::" + text);
if (missing.length)
  warn("No current stories from " + missing.map((d) => d.name).join(", "));
if (delayed.length)
  warn("Prior headlines retained for " + delayed.map((d) => d.name).join(", "));
if (noPhoto.length) warn("No preview images from " + noPhoto.join(", "));
if (photos / articles.length < 0.5)
  warn("Fewer than half the headlines have previews");
const stats = [
  publishers.size -
    Number(publishers.has("NASA")) +
    "/87 sources" +
    (publishers.has("NASA") ? " plus NASA" : ""),
  articles.length + " stories",
  photos + " photo links",
  Math.round((100 * photos) / articles.length) + "%",
  "missing " + missing.map((d) => d.name).join(", "),
].join(" · ");
console.log(stats);
if (process.env.GITHUB_OUTPUT)
  appendFileSync(process.env.GITHUB_OUTPUT, "stats=" + stats + "\n");
if (process.env.GITHUB_STEP_SUMMARY)
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    stats +
      "\n\n" +
      directory.map((d) => "- " + d.name + " — " + d.state).join("\n") +
      "\n",
  );
