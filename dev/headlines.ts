import { imageUrl } from "../shared/images";
import { parse, type DefaultTreeAdapterMap } from "parse5";
import { canonicalUrl, classify, type Article } from "../shared/news";
import type { registry } from "../shared/registry";

type Publisher = (typeof registry)[number];
type Node = DefaultTreeAdapterMap["node"];
function attr(n: Node, k: string) {
  return "attrs" in n ? n.attrs.find((a) => a.name === k)?.value : undefined;
}
function* descendants(n: Node): Generator<Node> {
  const pending = [n];
  while (pending.length) {
    const item = pending.pop()!;
    if (
      [
        "script",
        "style",
        "svg",
        "nav",
        "footer",
        "aside",
        "template",
        "button",
        "noscript",
      ].includes(item.nodeName)
    )
      continue;
    yield item;
    if ("childNodes" in item) pending.push(...[...item.childNodes].reverse());
  }
}
export function articleLink(site: string, href: string) {
  const safe = canonicalUrl(href);
  if (!safe) return;
  const u = new URL(safe);
  const domain = new URL(site).hostname;
  if (
    u.protocol !== "https:" ||
    u.pathname === "/" ||
    !(
      u.hostname === domain ||
      u.hostname.endsWith("." + domain) ||
      (domain === "bbc.com" &&
        ["www.bbc.co.uk", "bbc.co.uk"].includes(u.hostname))
    )
  )
    return;
  return safe;
}
export function topicsFor(p: Publisher, title: string) {
  const tags = classify(title);
  const subject = p.topics.includes("palestine") ? ["world"] : p.topics;
  return [...new Set([...tags, ...subject])];
}

// Only use linked editorial headings. Never copy article bodies or infer dates from fetch time.
export function headlines(p: Publisher, base: string, html: string) {
  const result = new Map<string, Article>();
  for (const node of descendants(parse(html))) {
    const labeled =
      attr(node, "itemprop") === "headline" ||
      /(?:^|[ _-])(?:headline|story-title|entry-title|post-title|article-title|card-title|teaser-title|promo-title|story-headline|news-title|title-link)(?:[ _-]|$)/i.test(
        attr(node, "class") || "",
      );
    const storyAnchor =
      node.nodeName === "a" &&
      /\/(?:article|news|stories|story|world|20\d\d)\//.test(
        attr(node, "href") || "",
      ) &&
      "childNodes" in node &&
      node.childNodes.every((c) => c.nodeName === "#text");
    if (!/^h[123456]$/.test(node.nodeName) && !labeled && !storyAnchor)
      continue;
    let anchor: Node | undefined, article: Node | undefined;
    for (let n: Node | null = node; n && "parentNode" in n; n = n.parentNode) {
      if (n.nodeName === "a") anchor = n;
      if (n.nodeName === "article") {
        article = n;
        break;
      }
    }
    anchor ??= [...descendants(node)].find((x) => x.nodeName === "a");
    const href = anchor && attr(anchor, "href");
    if (!anchor || !href || href.startsWith("#")) continue;
    let url;
    try {
      url = articleLink(p.website, new URL(href, base).href);
    } catch {
      continue;
    }
    if (
      !url ||
      result.has(url) ||
      /\/(?:category|tags?|author|topics?|subscribe|newsletter|donate|login|account|search|about|contact|privacy|terms)(?:\/|$)/i.test(
        new URL(url).pathname,
      )
    )
      continue;
    const title = [...descendants(node)]
      .map((n) => ("value" in n ? n.value : ""))
      .join("")
      .replace(/\s+/g, " ")
      .trim();
    if (
      title.length < 24 ||
      title.length > 280 ||
      /subscribe|newsletter|sign up|donate|support (our|us)|cookie policy/i.test(
        title,
      )
    )
      continue;
    if (!article && new URL(url).pathname.length < 22) continue;
    const times = article
      ? [...descendants(article)].filter((x) => x.nodeName === "time")
      : [];
    const stamp =
      times.length === 1 ? Date.parse(attr(times[0], "datetime") || "") : NaN;
    const picture =
      [...descendants(anchor)].find((n) => n.nodeName === "img") ??
      (article && [...descendants(article)].find((n) => n.nodeName === "img"));
    let thumb;
    if (picture) {
      const candidates = (
        attr(picture, "data-srcset") ||
        attr(picture, "srcset") ||
        ""
      )
        .split(",")
        .map((x) => x.trim().split(/\s+/))
        .filter(([url]) => url && !url.startsWith("data:"))
        .sort(
          (a, b) =>
            Math.abs(parseInt(a[1]) - 720) - Math.abs(parseInt(b[1]) - 720),
        );
      const path =
        attr(picture, "data-src") ||
        attr(picture, "data-lazy-src") ||
        candidates[0]?.[0] ||
        attr(picture, "src");
      if (path && !/logo|avatar|author/i.test(attr(picture, "class") || "")) {
        try {
          thumb = imageUrl(p.name, new URL(path, base).href);
        } catch {
          /* text-only */
        }
      }
    }
    result.set(url, {
      ...(thumb ? { image: { url: thumb, credit: p.name } } : {}),
      url,
      title,
      source: p.name,
      kind: p.kind,
      region: p.region,
      topics: topicsFor(p, title),
      language: "unknown",
      providers: [p.website.slice(8)],
      publishedAt:
        Number.isFinite(stamp) && stamp <= Date.now() + 300000
          ? new Date(stamp).toISOString()
          : "",
    });
    if (result.size === 15) break;
  }
  return [...result.values()];
}

// Prefer the image explicitly associated with this story, never a site-wide banner.
export function socialImage(source: string, base: string, html: string) {
  for (const node of descendants(parse(html.split(/<\/head>/i)[0]))) {
    if (
      node.nodeName !== "meta" ||
      !/^(og:image(:secure_url)?|twitter:image(:src)?)$/i.test(
        attr(node, "property") || attr(node, "name") || "",
      )
    )
      continue;
    const src = attr(node, "content");
    if (src) {
      try {
        const url = imageUrl(source, new URL(src, base).href);
        if (url) return { url, credit: source };
      } catch {
        continue;
      }
    }
  }
}
