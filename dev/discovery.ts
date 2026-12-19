import { registry } from "../shared/registry";
import { canonicalUrl, type Article } from "../shared/news";
import { parse, readLimited, openLicense } from "../worker/src/providers";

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

async function request(site: string, url: string, home = false) {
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
        while (body.length < 400000 && !/<\/head>/i.test(body)) {
          const chunk = await reader.read();
          if (chunk.done) break;
          body += decoder.decode(chunk.value, { stream: true });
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

async function check(p: Publisher) {
  let state = "Website unavailable",
    endpoint = "";
  const articles: Article[] = [];
  try {
    const home = await request(p.website, p.website, true);
    state = "No same-site RSS or Atom link found";
    const href = advertised(home.url, home.body);
    if (href) {
      state = "Feed unavailable or invalid";
      const response = await request(p.website, href);
      const rows = parse(
        {
          provider: "rss",
          id: p.website.slice(8),
          name: p.name,
          kind: p.kind,
          topics: p.topics,
          timeout: 6500,
          limit: 1,
        },
        response.body,
      );
      endpoint = response.url;
      state = "Feed found · reuse terms unverified";
      const license = openLicense(response.body, p.name);
      if (license) {
        state = "No eligible credited headlines";
        for (const a of rows) {
          if (!a.byline || !a.publishedAt || a.syndicatedBy) continue;
          try {
            owned(p.website, a.url);
          } catch {
            continue;
          }
          articles.push({ ...a, license });
        }
        if (articles.length) state = "Connected";
      }
    }
  } catch {
    /* Keep the failed stage visible, without publishing error details. */
  }
  return { name: p.name, state, endpoint, checked: Date.now(), articles };
}
export async function discover() {
  const pending = registry.filter(
    (p) => !["Global Voices", "The Conversation"].includes(p.name),
  );
  const result: Awaited<ReturnType<typeof check>>[] = [];
  async function run() {
    for (let p = pending.shift(); p; p = pending.shift())
      result.push(await check(p));
  }
  await Promise.all(Array.from({ length: 6 }, run));
  return result.sort((a, b) => a.name.localeCompare(b.name));
}
