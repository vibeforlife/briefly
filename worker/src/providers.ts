import { imageUrl } from "../../shared/images";
import { photo } from "./photos";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { canonicalUrl, classify, type Article } from "../../shared/news";
export const endpoints = {
  google: "https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en",
  newsapi: "https://newsapi.org/v2/top-headlines?country=us",
  gnews: "https://gnews.io/api/v4/top-headlines?lang=en",
  newsdata: "https://newsdata.io/api/1/latest?language=en",
  gdelt:
    "https://api.gdeltproject.org/api/v2/doc/doc?query=(Gaza%20OR%20Israel%20OR%20Palestine)&mode=artlist&format=json",
  guardian: "https://content.guardianapis.com/search?order-by=newest",
};
export type Provider = keyof typeof endpoints | "rss";
export type Source = {
  id: string;
  provider: Provider;
  name: string;
  feed?: string;
  topics?: string[];
  region?: string;
  language?: string;
  kind?: string;
  limit: number;
  timeout: number;
};
export type Secrets = Partial<Record<Provider, string>>;
export function upstream(s: Source, keys: Secrets) {
  const u = new URL(s.provider === "rss" ? s.feed! : endpoints[s.provider]);
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.port ||
    !canonicalUrl(u.href)
  )
    throw Error("Unsafe endpoint");
  const keyName = {
    newsapi: "apiKey",
    gnews: "apikey",
    newsdata: "apikey",
    guardian: "api-key",
    google: "",
    gdelt: "",
    rss: "",
  }[s.provider];
  if (keyName) {
    const key = keys[s.provider];
    if (!key) throw Error("Missing credential");
    u.searchParams.set(keyName, key);
  }
  return u;
}
function obj(x: unknown): Record<string, unknown> {
  return typeof x === "object" && x !== null
    ? (x as Record<string, unknown>)
    : {};
}
function list(x: unknown): unknown[] {
  return Array.isArray(x) ? x : x == null ? [] : [x];
}
function clean(x: unknown) {
  const v = typeof x === "string" ? x : obj(x)["#text"];
  return typeof v === "string"
    ? v
        .slice(0, 2000)
        .replace(/<[^>]*>/g, " ")
        .replace(/&#(x[a-f0-9]+|[0-9]+);/gi, (raw, code: string) => {
          const n = Number(code.toLowerCase().replace(/^x/, "0x"));
          return n >= 32 && n <= 0x10ffff ? String.fromCodePoint(n) : raw;
        })
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 300)
    : "";
}
// Publisher-supplied story previews only. Never forward arbitrary feed HTML.
function preview(source: string, a: Record<string, unknown>) {
  if (source === "NASA" || source === "Global Voices" || a.restriction) return;
  const candidates = [
    ...list(a.content),
    ...list(a.thumbnail),
    ...list(a.enclosure),
    ...list(obj(a.group).thumbnail),
    ...list(obj(a.group).content),
    ...list(a.link).filter((x) => obj(x)["@_rel"] === "enclosure"),
  ];
  for (const value of candidates) {
    const item = obj(value);
    const type = String(item["@_type"] || item["@_medium"] || "");
    if (
      (type && !/^image(?:\/|$)/i.test(type)) ||
      Number(item["@_width"]) < 96 ||
      Number(item["@_height"]) < 60 ||
      item.restriction
    )
      continue;
    const url = imageUrl(source, clean(item["@_url"] ?? item["@_href"]));
    if (url)
      return {
        url,
        credit: clean(item.credit ?? a.credit ?? item.copyright) || source,
      };
  }
  for (const body of [a.description, a.encoded, a.content, a.summary]) {
    if (typeof body !== "string") continue;
    const tag = body.slice(0, 16000).match(/<img\s[^>]{1,4096}>/i)?.[0];
    if (!tag || /\b(?:width|height)=["']?\d{1,2}["'\s>]/i.test(tag)) continue;
    const url = imageUrl(
      source,
      clean(
        tag.match(/\s(?:data-lazy-src|data-src|src)=["']([^"']+)["']/i)?.[1],
      ),
    );
    if (url) return { url, credit: clean(a.credit) || source };
  }
}
function xmlRows(xml: string) {
  if (
    /<!\s*(?:DOCTYPE|ENTITY)/i.test(xml) ||
    XMLValidator.validate(xml) !== true
  )
    throw Error("Invalid XML");
  const tree = obj(
    new XMLParser({
      ignoreAttributes: false,
      processEntities: false,
      parseTagValue: false,
      removeNSPrefix: true,
      maxNestedTags: 40,
    }).parse(xml),
  );
  if (tree.urlset && obj(tree.urlset).url) {
    return list(obj(tree.urlset).url).map((entry) => {
      const news = obj(obj(entry).news);
      return {
        link: obj(entry).loc,
        title: news.title,
        thumbnail: list(obj(entry).image).map((im) => ({
          "@_url": obj(im).loc,
        })),
        pubDate: news.publication_date,
        language: obj(news.publication).language,
      };
    });
  }
  if (tree.RDF && obj(tree.RDF).item) return list(obj(tree.RDF).item);
  const channel = obj(obj(tree.rss).channel);
  if (!tree.feed && !obj(tree.rss).channel) throw Error("Unknown format");
  return list(channel.item ?? obj(tree.feed).entry);
}
export function parse(s: Source, body: string): Article[] {
  if (new TextEncoder().encode(body).length > 750000) throw Error("Oversize");
  const xml = ["rss", "google"].includes(s.provider);
  const data = xml ? {} : obj(JSON.parse(body));
  const rows = xml
    ? xmlRows(body)
    : s.provider === "guardian"
      ? obj(data.response).results
      : s.provider === "newsdata"
        ? data.results
        : data.articles;
  if (!Array.isArray(rows) || data.status === "error" || data.errors)
    throw Error("Provider error");
  const result: Article[] = [];
  for (const row of rows.slice(0, 40)) {
    const a = obj(row);
    const link = list(a.link).find(
      (l) => !obj(l)["@_rel"] || obj(l)["@_rel"] === "alternate",
    );
    const url = canonicalUrl(
      a.webUrl ?? a.url ?? obj(link)["@_href"] ?? clean(link),
    );
    const title = clean(a.webTitle ?? a.title);
    if (!title || !url || title === "[Removed]") continue;
    const raw = clean(
      a.pubDate ??
        a.published ??
        a.updated ??
        a.publishedAt ??
        a.webPublicationDate ??
        a.date,
    );
    const date = raw.replace(
      /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/,
      "$1-$2-$3T$4:$5:$6Z",
    );
    const stamp = Date.parse(date);
    const byline = list(a.creator ?? a.author)
      .map((v) => clean(obj(v).name ?? v))
      .filter(Boolean)
      .join(", ");
    if (s.name === "Global Voices" && !byline) continue;
    const attribution = clean(
      obj(a.source).name ?? a.source_name ?? a.domain ?? a.source,
    ).slice(0, 90);
    const source =
      s.provider === "rss" || s.provider === "guardian"
        ? s.name
        : attribution || new URL(url).hostname;
    const language = clean(a.language || s.language).toLowerCase();
    const image =
      photo(source, a.encoded) ??
      (s.provider === "rss" ? preview(source, a) : undefined);
    result.push({
      ...(image ? { image } : {}),
      url,
      title,
      source,
      providers: [s.id],
      ...(byline ? { byline } : {}),
      publishedAt:
        Number.isFinite(stamp) && stamp <= Date.now() + 300000
          ? new Date(stamp).toISOString()
          : "",
      topics: [...new Set([...(s.topics || []), ...classify(title)])],
      region: s.region || "",
      language: language === "english" ? "en" : language || "unknown",
      kind: s.kind || "Unknown",
      ...(s.provider === "rss" && attribution && attribution !== source
        ? { syndicatedBy: attribution }
        : {}),
    });
  }
  if (rows.length && !result.length) throw Error("No valid records");
  return result.slice(0, 20);
}
export async function readLimited(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) throw Error("Empty body");
  let size = 0,
    text = "";
  const decoder = new TextDecoder("utf-8", { fatal: true });
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 750000) throw Error("Oversize");
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } finally {
    await reader.cancel().catch(() => {});
  }
}

// Only accept an explicit channel-level open license from a matching feed.
// Mixed rights, per-story overrides and generic website footers need review.
export function openLicense(body: string, publisher: string) {
  if (
    /<!\s*(?:DOCTYPE|ENTITY)/i.test(body) ||
    body.length > 750000 ||
    XMLValidator.validate(body) !== true
  )
    return;
  const root = obj(
    new XMLParser({
      ignoreAttributes: false,
      processEntities: false,
      parseTagValue: false,
      maxNestedTags: 40,
    }).parse(body),
  );
  const rss = obj(root.rss);
  const channel = obj(rss.channel);
  const normalize = (v: string) =>
    v.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  if (
    normalize(clean(channel.title)) !== normalize(publisher) ||
    channel.copyright ||
    channel["dc:rights"]
  )
    return;
  if (
    list(channel.item).some((row) =>
      Object.keys(obj(row)).some((k) => /license|rights|copyright/i.test(k)),
    )
  )
    return;
  for (const prefix of ["cc", "creativeCommons"]) {
    const ns = rss["@_xmlns:" + prefix] ?? channel["@_xmlns:" + prefix];
    if (
      !/^https?:\/\/((backend\.userland\.com\/creativeCommonsRssModule)|(creativecommons\.org\/ns#))$/.test(
        String(ns),
      )
    )
      continue;
    const value = channel[prefix + ":license"];
    if (
      typeof value === "string" &&
      /^https?:\/\/creativecommons\.org\/(licenses\/by\/(3|4)\.0|publicdomain\/zero\/1\.0)\/?$/.test(
        value,
      )
    )
      return value.replace("http:", "https:");
  }
}
