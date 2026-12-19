import { registry } from "./registry";
import { canonicalUrl } from "./news";

// Permit only the publisher's own HTTPS assets and known image delivery hosts.
const domains = new Map(
  registry.map((r) => [r.name, new URL(r.website).hostname]),
);
domains.set("NASA", "nasa.gov");
const cdns: Record<string, string[]> = {
  "The Better India": [
    "thebetterindia.gumlet.io",
    "thebetterindia-english.hocalwire.in",
    "images.thebetterindia.com",
    "media.assettype.com",
    "images.assettype.com",
    "img-cdn.thepublive.com",
  ],
  "Good Good Good": ["cdn.prod.website-files.com", "assets.website-files.com"],
  "Fix The News": ["ghost.io", "substackcdn.com"],
  "The Conversation": ["images.theconversation.com"],
  "BBC News": ["ichef.bbci.co.uk"],
  "The Guardian": ["i.guim.co.uk", "media.guim.co.uk"],
  "Al Jazeera English": ["aljazeera.net"],
  "Associated Press": ["dims.apnews.com"],
  "Financial Times": ["ftcdn.net"],
  "Ars Technica": ["arstechnica.net"],
  "ABC Australia": ["abc-cdn.net.au"],
};
export function imageUrl(source: string, raw: unknown) {
  const host = domains.get(source);
  const safe = canonicalUrl(raw);
  if (!host || !safe) return;
  const u = new URL(safe);
  if (
    u.protocol !== "https:" ||
    /(?:\.svg|\.gif|\.mp[34]|\.pdf|\.html?)$/i.test(u.pathname) ||
    /(?:^|[/_.-])(?:logo|avatar|icon|pixel|spacer|placeholder|tracking|gravatar|default-image)(?:[/_.-]|$)/i.test(
      u.pathname,
    )
  )
    return;
  if (
    u.hostname === host ||
    u.hostname.endsWith("." + host) ||
    cdns[source]?.includes(u.hostname) ||
    (/^i[0-3]\.wp\.com$/.test(u.hostname) &&
      [host, "www." + host].includes(u.pathname.split("/")[1]))
  )
    return safe;
}
