import { isHappyNews } from "../src/services/happyNews";
import { merge } from "../shared/news";
import { registry } from "../shared/registry";
import { canonicalUrl, type Article } from "../shared/news";
import { parse, readLimited } from "../worker/src/providers";

import { articleLink, headlines, topicsFor, socialImage } from "./headlines";
type Publisher = (typeof registry)[number];
export function owned(site: string, href: string) {
  const url = new URL(href, site);
  if (
    url.protocol !== "https:" ||
    !canonicalUrl(url.href) ||
    url.hostname.replace(/^www\./, "") !==
      new URL(site).hostname.replace(/^www\./, "")
  )
    throw Error("Outside publisher domain");
  return url.href;
}
export function advertised(site: string, html: string) {
  const head = html
    .split(/<\/head\s*>/i)[0]
    .replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  for (const [tag] of head.matchAll(/<link\s[^>]{1,2048}>/gi)) {
    const attr = (key: string) =>
      tag.match(new RegExp("\\s" + key + "=[\"']([^\"']+)[\"']", "i"))?.[1] ||
      "";
    if (
      !/^alternate$/i.test(attr("rel")) ||
      !/^application\/(rss|atom)\+xml$/i.test(attr("type")) ||
      /comments/i.test(attr("title") + attr("href")) ||
      !attr("href")
    )
      continue;
    try {
      return owned(site, attr("href").replace(/&amp;/g, "&"));
    } catch {
      continue;
    }
  }
}

async function request(
  site: string,
  url: string,
  home = false,
  metadataOnly = false,
) {
  const signal = AbortSignal.timeout(6500);
  for (let i = 0; i < 4; i++) {
    const res = await fetch(owned(site, url), {
      redirect: "manual",
      signal,
      headers: {
        "User-Agent": "Briefly4U/2.0 (+https://vibeforlife.github.io/briefly/)",
      },
    });
    if (res.ok) {
      if (!home) return { url, body: await readLimited(res) };
      const reader = res.body!.getReader(),
        decoder = new TextDecoder();
      let body = "";
      try {
        while (body.length < 1800000) {
          const chunk = await reader.read();
          if (chunk.done) break;
          body += decoder.decode(chunk.value, { stream: true });
          if (metadataOnly && (/<\/head>/i.test(body) || body.length >= 180000))
            break;
        }
      } finally {
        await reader.cancel().catch(() => {});
      }
      return { url, body };
    }
    await res.body?.cancel();
    const location = res.headers.get("location");
    if (res.status < 300 || res.status >= 400 || !location)
      throw Error("Unavailable");
    url = owned(site, new URL(location, url).href);
  }
  throw Error("Redirect limit");
}

// Fixed public endpoints. Validate each response and its article destinations on every build.
const direct: Record<string, string> = {
  "ipsnews.net": "https://www.ipsnews.net/feed/",
  "thewire.in": "https://thewire.in/feed",
  "thenewhumanitarian.org": "https://www.thenewhumanitarian.org/rss.xml",
  "unrwa.org": "https://www.unrwa.org/rss.xml",
  "dhakatribune.com": "https://www.dhakatribune.com/feed",
  "article-14.com": "https://article-14.com/feed",
  "icc-cpi.int": "https://www.icc-cpi.int/rss/news",
  "apnews.com": "https://apnews.com/index.rss",
  "elfaro.net": "https://elfaro.net/en/rss/",
  "theconversation.com": "https://theconversation.com/global/articles.atom",
  "bbc.com": "https://feeds.bbci.co.uk/news/world/rss.xml",
  "cbc.ca": "https://www.cbc.ca/webfeed/rss/rss-topstories",
  "theguardian.com": "https://www.theguardian.com/world/rss",
  "aljazeera.com": "https://www.aljazeera.com/xml/rss/all.xml",
  "arstechnica.com": "https://feeds.arstechnica.com/arstechnica/index",
  "nature.com": "https://www.nature.com/nature.rss",
  "hrw.org": "https://www.hrw.org/rss/news",
  "who.int": "https://www.who.int/rss-feeds/news-english.xml",
  "propublica.org": "https://www.propublica.org/feeds/propublica/main",
  "democracynow.org": "https://www.democracynow.org/democracynow.rss",
  "dawn.com": "https://www.dawn.com/feeds/home",
  "ft.com": "https://www.ft.com/rss/home",
  "mongabay.com": "https://news.mongabay.com/feed/",
  "newslaundry.com": "https://www.newslaundry.com/feed",
  "thehindu.com": "https://www.thehindu.com/news/national/feeder/default.rss",
  "positive.news": "https://www.positive.news/feed/",
  "972mag.com": "https://www.972mag.com/feed/",
  "bellingcat.com": "https://www.bellingcat.com/feed/",
  "technologyreview.com": "https://www.technologyreview.com/feed/",
  "palestinechronicle.com": "https://www.palestinechronicle.com/feed/",
  "sciencenews.org": "https://www.sciencenews.org/feed",
  "yesmagazine.org": "https://www.yesmagazine.org/feed",
  "timesofisrael.com": "https://www.timesofisrael.com/feed/",
  "electronicintifada.net": "https://electronicintifada.net/rss.xml",
  "scroll.in": "https://feeds.scroll.in/ScrollinArticles.rss",
  "brecorder.com": "https://www.brecorder.com/feeds/latest-news",
  "nationalobserver.com": "https://www.nationalobserver.com/front/rss",
  "theintercept.com": "https://theintercept.com/feed/",
  "thetyee.ca": "https://thetyee.ca/rss2.xml",
};

const sections: Record<string, string> = {
  "article-14.com": "/category/latest",
  "972mag.com": "/category/news/",
  "ipsnews.net": "/news/",
  "positive.news": "/category/society/",
  "electronicintifada.net": "/news",
  "palestinechronicle.com": "/category/news/",
  "icj-cij.org": "/home",
  "icc-cpi.int": "/news",
  "alhaq.org": "/",
  "apnews.com": "/world-news",
  "unrwa.org": "/newsroom/press-releases",
  "cbc.ca": "/news",
  "8am.media": "/eng/",
  "thewire.in": "/",
  "newarab.com": "/news",
  "thenewhumanitarian.org": "/",
  "elfaro.net": "/en/",
  "reuters.com": "/world/",
  "dhakatribune.com": "/",
  "nature.com": "/nature/articles",
};
// Additional sections of authorized publishers. Keep requests on the original domain.
const sectionsForHappy: Record<string, string[]> = {
  "goodnewsnetwork.org": [
    "/category/news/animals/feed/",
    "/category/news/inspiring/feed/",
    "/category/news/earth/feed/",
    "/category/news/health/feed/",
    "/category/news/science/feed/",
  ],
  "positive.news": ["/category/environment/feed/", "/category/society/feed/"],
  "optimistdaily.com": [
    "/category/environment/feed/",
    "/category/health/feed/",
  ],
  "thebetterindia.com": [
    "/topics/positive-stories/feed/",
    "/topics/environment/feed/",
  ],
  "reasonstobecheerful.world": [
    "/category/environment/feed/",
    "/category/health/feed/",
  ],
};
export async function check(p: Publisher, supplement?: string) {
  const domain = p.website.slice(8);
  let state = "Website unavailable";
  const report = (state: string, endpoint = "", articles: Article[] = []) => ({
    name: p.name,
    state,
    endpoint,
    checked: Date.now(),
    articles,
  });
  async function feed(href: string) {
    const response = await request(href, href);
    const articles = parse(
      {
        provider: "rss",
        id: domain,
        name: p.name,
        kind: p.kind,
        region: p.region,
        timeout: 6500,
        limit: 1,
      },
      response.body,
    )
      .filter((a) => articleLink(p.website, a.url))
      .map((a) => ({ ...a, topics: topicsFor(p, a.title) }));
    if (articles.length)
      return report("Connected · publisher feed", response.url, articles);
  }
  if (supplement) {
    try {
      return (await feed(owned(p.website, supplement))) ?? report(state);
    } catch {
      return report(state);
    }
  }
  const preferred = direct[domain];
  if (preferred) {
    try {
      const result = await feed(preferred);
      if (result) return result;
    } catch {
      /* fall through to publisher discovery */
    }
  }
  try {
    const home = await request(p.website, p.website, true);
    const href = advertised(home.url, home.body);
    state = "No usable story links";
    if (href && href !== preferred) {
      try {
        const result = await feed(href);
        if (result) return result;
      } catch {
        state = "Feed unavailable or invalid";
      }
    }
    const articles = headlines(p, home.url, home.body);
    if (articles.length)
      return report("Connected · publisher homepage", home.url, articles);
  } catch {
    /* Isolate unavailable publishers. */
  }
  const section = sections[domain];
  if (section) {
    try {
      const host = [
        "apnews.com",
        "8am.media",
        "thewire.in",
        "elfaro.net",
      ].includes(domain)
        ? domain
        : "www." + domain;
      const page = await request(p.website, "https://" + host + section, true);
      const articles = headlines(p, page.url, page.body);
      if (articles.length)
        return report("Connected · news section", page.url, articles);
    } catch {
      /* Retry during the next scheduled build. */
    }
  }
  // Try the publisher's alternate canonical host before sitemap discovery.
  try {
    const page = await request(p.website, "https://www." + domain + "/", true);
    const rows = headlines(p, page.url, page.body);
    if (rows.length)
      return report("Connected · publisher homepage", page.url, rows);
  } catch {
    /* No www homepage. */
  }
  // Some publishers advertise a dedicated Google News XML sitemap instead of RSS.
  try {
    const index = await request(p.website, p.website + "/robots.txt");
    const match = index.body.match(
      /^sitemap:\s*(https:\/\/[^\s#]*news[^\s#]*\.xml)\s*$/im,
    );
    if (match) {
      const href = owned(p.website, match[1]);
      const result = await feed(href);
      if (result) return { ...result, state: "Connected · news sitemap" };
    }
  } catch {
    /* No supported publisher-provided sitemap. */
  }
  return report(state);
}
export async function discover(
  previous: { name: string; checked: number; articles: Article[] }[] = [],
) {
  const pending = registry.filter(
    (p) => p.enabled && p.name !== "Global Voices",
  );
  const result: Awaited<ReturnType<typeof check>>[] = [];
  async function run() {
    for (let p = pending.shift(); p; p = pending.shift()) {
      const report = await check(p);
      if (p.kind === "Constructive") {
        for (const path of sectionsForHappy[new URL(p.website).hostname] ||
          []) {
          const extra = await check(p, path);
          if (!extra.articles.length) continue;
          if (!report.articles.length) Object.assign(report, extra);
          else report.articles = merge([...report.articles, ...extra.articles]);
        }
      }
      const old = previous.find(
        (r) => r.name === p.name && Date.now() - r.checked < 86400000,
      );
      for (const a of report.articles)
        a.image ??= old?.articles.find((b) => a.url === b.url)?.image;
      // Cap per-publisher requests. Prefer feed images, then check publisher preview metadata.
      {
        for (const a of report.articles
          .filter((item) => !item.image)
          .sort((a, b) => Number(isHappyNews(b)) - Number(isHappyNews(a)))
          .slice(0, p.kind === "Constructive" ? 10 : 6)) {
          try {
            const page = await request(
              p.website,
              owned(p.website, a.url),
              true,
              true,
            );
            a.image = socialImage(a.source, page.url, page.body);
          } catch {
            /* An unavailable preview never hides the story. */
          }
        }
      }
      result.push(report);
    }
  }
  await Promise.all(Array.from({ length: 6 }, run));
  return result.sort((a, b) => a.name.localeCompare(b.name));
}
