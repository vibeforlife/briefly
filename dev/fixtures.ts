import { aggregate } from "../worker/src/gateway";
import type { Source } from "../worker/src/providers";
const publications = [
  [
    "City Journal",
    "Canada",
    "Journalism",
    "Toronto opens a new waterfront walking trail",
    "Toronto hospital expands health services for children",
    "Canadian election debate turns to housing",
  ],
  [
    "Field Notes",
    "Kenya",
    "Investigative",
    "Research reveals how forests returned to the coast",
    "Conservation groups restored a coastal forest in Kenya",
    "Investigation uncovers long delays in river cleanup",
  ],
  [
    "Science Desk",
    "India",
    "Journalism",
    "Solar storage breakthrough powers a rural hospital",
    "Space telescope maps a distant cluster",
    "Research traces the history of a disappearing lake",
  ],
  [
    "Morning Dispatch",
    "Canada",
    "Journalism",
    "Toronto opens new waterfront walking trail for residents",
    "Solar storage powers rural hospital in pilot program",
    "International football tournament returns to Toronto",
  ],
  [
    "Relief Bulletin",
    "Palestine",
    "Humanitarian",
    "Gaza hospitals receive new water supplies",
    "West Bank clinics report shortages of medicine",
    "Palestine education program expands access to books",
  ],
  [
    "Regional Review",
    "Israel",
    "Journalism",
    "Israel and Gaza talks resume on water supplies",
    "Gaza hospitals receive water supplies after delays",
    "Film festival opens in Jerusalem",
  ],
  [
    "Civic Record",
    "United Kingdom",
    "Judicial",
    "Court issues order on parliamentary election rules",
    "Court publishes decision on international trade",
  ],
  [
    "Bright Futures",
    "Brazil",
    "Constructive",
    "Volunteers help rebuild a library after flooding",
    "Community solar project reduced electricity bills",
    "Wildlife corridor restored in coastal forest",
  ],
  [
    "Daily Business",
    "Japan",
    "Wire",
    "Markets respond to new trade figures",
    "Technology firms test robots at shipping terminals",
    "Music festival gives local business a lift",
  ],
  [
    "Harbour News",
    "Australia",
    "Journalism",
    "Warning of graphic footage after fatal attack",
    "Software update changes how phones store photos",
    "Expanded access to vaccines helps remote communities",
  ],
];
const sources: Source[] = publications.map(([name, region, kind], i) => ({
  name,
  region,
  kind,
  id: "sample-" + i,
  provider: "rss",
  feed: "https://sample" + i + ".invalid/rss",
  limit: 24,
  timeout: 3000,
  language: i === 7 ? "pt" : "en",
}));
const cache = new Map<string, unknown>();
const start = Date.now();
export async function fixtures() {
  const store = {
    get: async <T>(key: string) => cache.get(key) as T | undefined,
    put: async <T>(key: string, v: T) => {
      cache.set(key, v);
    },
  };
  const send: typeof fetch = async (input) => {
    const i = sources.findIndex((s) => s.feed === input);
    if (i < 0) throw Error("Unrecognized fixture");
    const items = publications[i].slice(3).map((title, j) => {
      const date = new Date(
        start - (i * 2 + j * 24 + 1) * 3600000,
      ).toISOString();
      return (
        "<item><title>" +
        title +
        "</title><link>https://sample" +
        i +
        ".invalid/" +
        j +
        "</link><pubDate>" +
        date +
        "</pubDate></item>"
      );
    });
    return new Response("<rss><channel>" + items.join("") + "</channel></rss>");
  };
  await aggregate(sources, store, {}, send);
  return aggregate(sources, store, {}, send);
}
