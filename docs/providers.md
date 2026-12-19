# Provider activation and publisher verification

[Private Vite development](../dev/live.ts) reads public RSS and Atom metadata from [Global Voices](https://globalvoices.org/about/global-voices-attribution-policy/), [The Conversation](https://theconversation.com/global/republishing-guidelines) and [NASA](https://www.nasa.gov/nasa-brand-center/images-and-media/). Show headline, source, available byline, date and direct publisher link. Keep article bodies off the service. Photo handling is described below. This development check establishes no production syndication rights.

The deployed Worker configuration is unchanged. The initial directory in [shared/registry.ts](../shared/registry.ts) produces 87 distinct website candidates. Their names, sites, publication markets and categories are research leads. No automatic activation from the directory. Identity, ownership, continuity, regional editions, renamed or inactive publishers and permitted fields require individual verification. Null fields mean unknown. No guessed feed addresses. A unique website is not proof of independent ownership. The daily Pages check uses the listed sites only for public feed discovery.

During the initial offline review the network proxy denied the provider, Cloudflare documentation and sample publisher hosts with CONNECT 403. No current prices, free allowances, licensing rights or API availability have been established. Do not use a development entitlement for production. The following are review starting points, not evidence of permission.

| Adapter | Required before activation |
|---|---|
| rss | Publisher's official page and linked feed, verified operator and final HTTPS hostname. Confirm rights for family display, caching, metadata retention, attribution, linking and sharing. Test encoding and license restrictions on each feed. |
| google | [Google terms](https://policies.google.com/terms) and Google News terms. Confirm aggregation and downstream publisher permissions, and a permitted way to provide the original URL. Redirect wrappers alone are insufficient. |
| newsapi | [NewsAPI](https://newsapi.org/pricing). Verify intended deployment, delays, storage, redistribution, quota and API key. Do not reuse the old proxy. |
| gnews | [GNews](https://gnews.io/). Check plan scope, attribution, request rate, result limits, storage and server key. |
| newsdata | [NewsData](https://newsdata.io/). Verify latest endpoint, language fields, reuse, retention, credits and server key. |
| gdelt | [GDELT](https://www.gdeltproject.org/). Confirm DOC availability, query limits and publisher rights. Seen time is observation time and must not be treated as publication time. |
| guardian | [Open Platform](https://open-platform.theguardian.com/). Confirm developer access, attribution and branding, content limits, caching, deletion and key. |
| Cloudflare | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) and [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/). Check current plan, CPU, subrequests, storage operations, object limits and hard spending controls before any remote use. |

## Activation procedure for an authorized isolated environment

1. Record evidence, reviewer, date, allowed fields, expiry, retention, rate and daily maximum, feed identity and topic scope. Verify that private bookmarks, offline metadata and family lists are permitted. If rights are narrower, do not activate until those operations are restricted per source. Never add credentials to the public directory.
2. In a reviewed change, add a fixed Source to the private Worker list in worker/src/index.ts with unique stable id, provider, name, daily limit, positive timeout in milliseconds and optional verified language, kind, region and topics. Direct feeds require a verified feed URL. No request parameter controls any destination. Check host ownership, DNS and public addressing before adding a feed. Do not follow redirects. Change the cache ID when ownership or terms change. Verify response fixtures against the permitted endpoint, including Google original links. Restrict each API account to a single budget or implement account-wide accounting across endpoints before enabling multiple IDs.
3. For loopback only, use a Worker-only ignored worker/.dev.vars file for STAGE set to isolated-development, INTERNAL_TOKEN (at least 32 random characters), and PROVIDER_KEYS (JSON map keyed by provider). Start with npm run dev --prefix worker. Pass the matching LOCAL_GATEWAY_TOKEN only to the local Vite server process. No VITE-prefixed secrets. Keep the front server on loopback. Browser requests to /briefly/api/feed have no arbitrary forwarding capability. Never log request URLs because some providers authenticate in query strings.
4. Recheck authenticated local behavior, stale-data compliance and attribution with authorized fixtures. Revoke by removing the configuration, rotating secrets, purging affected caches and observing any deletion requirements. No remote gateway or public authentication proxy is provisioned.

## Application budgets

One serialized SQLite-backed Durable Object reserves requests before dispatch. Defaults are internal engineering caps, not vendor quotas. Thirty gateway requests per fixed minute, 500 total upstream attempts per UTC day and per-source daily caps. Up to eight longest-waiting due sources per request and three parallel fetches. No background cron. A cold start with 87 approved sources would need at least 11 refreshes. The oldest attempts get priority. Health reports pending sources and last successful retrieval. Rotation trades instant completeness for bounded work.

Successful entries refresh after 30 minutes. Failures defer retries until a later request with exponential delays from two to 256 minutes. Results older than one day are not served. Raw input capped at 750,000 bytes, 40 inspected rows and 20 retained per response. UTF-8 only. No article bodies, image downloads or generated summaries. Client memory cache lasts five minutes. Filters and search are local to the fetched set. Search does not request a global archive. Refresh bypasses client cache only. XML parser entity processing is disabled, declarations rejected, and markup stripped. A per-source region represents a publisher's market, never the site of an event. Similarity is a navigation aid, not corroboration.

## Public Pages edition

The explicit list in dev/pages.ts includes NASA and Global Voices (general, Canada, Palestine, technology, health, business and environment). Use NASA material for informational links with attribution and no implied endorsement. Global Voices permits redistribution under CC BY 3.0. Retain the original headline, author, publication, article link and license link. Omit entries missing required credit. The Conversation stays in private development because its guidelines restrict systematic republication. Directory entries alone never authorize a feed.

The hourly GitHub Actions job fetches feeds at build time. The static reader does not call Firebase or Cloudflare. A failed build leaves the last successful deployment in place. Reader data stays on the device. Legacy test data is neither imported nor deleted.

## Daily directory checks and images

GitHub Actions checks the other 85 homepages once per UTC day. Discovery follows only HTTPS links on the listed domain or its www equivalent. A valid advertised RSS or Atom endpoint alone does not enable display. Automatic activation requires a matching RSS channel title, explicit CC BY 3.0/4.0 or CC0 1.0 channel license, no conflicting rights declarations, a dated byline and a same-publisher link. Feeds with different terms need individual review. Directory stories are included in the daily check. The original eight feeds refresh hourly. See Sources for actual results or run `NODE_USE_ENV_PROXY=1 node_modules/.bin/tsx dev/audit.ts` before building Pages locally.

Cards request images directly from the publisher without a referrer. Global Voices requires a matching open caption license and NASA requires an agency credit. Unlicensed thumbnails, uncertain credits and failed loads get text-only cards. No article HTML is rendered.
