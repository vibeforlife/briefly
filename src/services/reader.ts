import { neutral, paperModes, paper } from "./paper";
import { desks, type Filters } from "./desk";
import { feedbackScore, groupStories, leading } from "./edition";
import { related } from "./coverage";
import {
  canonicalUrl,
  newest,
  similar,
  time,
  merge,
  type Article,
} from "../../shared/news";
import { diverseBriefing } from "./briefing";
import { isHappyNews } from "./happyNews";
import { isLikelyPaywalled } from "./paywallService";
export type Story = { seed: Article; items: Article[]; seen: string[] };
export type Visit = { article: Article; at: number };
export type Profile = {
  mix: number[];
  watch: string[];
  view: "Magazine" | "Grid" | "Compact";
  font: number;
  dense: boolean;
  desks: string[];
  hidden: string[];
  folders: Record<string, string>;
  tags: Record<string, string>;
  session: "Morning" | "Evening" | "Auto";
  continuous: boolean;
  minutes: number;
  uplift: boolean;
  weights: Record<string, number>;
  quiet: Record<string, number>;
  dark: boolean;
  compact: boolean;
  happy: boolean;
  graphic: boolean;
  hideRead: boolean;
  paywalls: boolean;
  alerts: boolean;
  goal: number;
  follow: string;
  mute: string;
  local: string;
  language: string;
  interests: string[];
  publishers: string[];
  pins: string[];
  blocked: string[];
  snooze: Record<string, number>;
  ratings: Record<string, boolean>;
  notes: Record<string, string>;
  saved: Article[];
  later: Article[];
  history: Visit[];
  stories: Story[];
  presets: {
    topic: string;
    query: string;
    publisher?: string;
    filters?: Filters;
  }[];
  lastVisit: number;
  preference: number;
  discovery: number;
};
export function empty(): Profile {
  return {
    mix: [...neutral],
    watch: [],
    view: "Magazine",
    font: 100,
    dense: false,
    desks: [...desks],
    hidden: ["Underreported", "Around the world", "Deep dives"],
    tags: {},
    folders: {},
    session: "Auto",
    continuous: true,
    minutes: 10,
    uplift: true,
    weights: {},
    quiet: {},
    dark: false,
    compact: false,
    happy: false,
    graphic: false,
    hideRead: false,
    paywalls: false,
    alerts: false,
    goal: 0,
    follow: "",
    mute: "",
    local: "",
    language: "",
    interests: [],
    publishers: [],
    pins: [],
    blocked: [],
    snooze: {},
    ratings: {},
    notes: {},
    saved: [],
    later: [],
    history: [],
    stories: [],
    presets: [],
    lastVisit: 0,
    preference: 50,
    discovery: 20,
  };
}
export function valid(a: Article) {
  return (
    !!a &&
    !!canonicalUrl(a.url) &&
    typeof a.source === "string" &&
    typeof a.title === "string" &&
    typeof a.publishedAt === "string" &&
    typeof a.kind === "string" &&
    typeof a.language === "string" &&
    typeof a.region === "string" &&
    Array.isArray(a.topics) &&
    a.topics.every((t) => typeof t === "string" && !!t) &&
    Array.isArray(a.providers) &&
    a.providers.every((t) => typeof t === "string") &&
    (!a.also ||
      (Array.isArray(a.also) && a.also.every((url) => canonicalUrl(url))))
  );
}
export function decode(raw: string) {
  const p: Profile = { ...empty(), ...JSON.parse(raw) };
  for (const [k, v] of Object.entries(empty())) {
    const x = p[k as keyof Profile];
    if (
      x == null ||
      typeof x !== typeof v ||
      Array.isArray(x) !== Array.isArray(v)
    )
      throw Error("Invalid profile");
  }
  if (
    !p.watch.every((x) => typeof x === "string") ||
    p.mix.length !== 5 ||
    !p.mix.every((x) => Number.isFinite(x) && x >= 0 && x <= 100) ||
    ![...p.desks, ...p.hidden].every((s) => desks.includes(s)) ||
    !Object.values(p.folders).every((s) => typeof s === "string") ||
    !Object.values(p.tags).every((s) => typeof s === "string") ||
    ![...p.interests, ...p.publishers, ...p.blocked, ...p.pins].every(
      (x) => typeof x === "string",
    ) ||
    !p.presets.every(
      (x) =>
        typeof x.topic === "string" && x.topic && typeof x.query === "string",
    ) ||
    !p.stories.every((x) => Array.isArray(x.seen) && Array.isArray(x.items)) ||
    !Object.values(p.notes).every((x) => typeof x === "string") ||
    !Object.values(p.ratings).every((x) => typeof x === "boolean")
  )
    throw Error("Invalid reader preferences");
  if (
    ![
      ...p.saved,
      ...p.later,
      ...p.history.map((r) => r.article),
      ...p.stories.flatMap((s) => [s.seed, ...s.items]),
    ].every(valid)
  )
    throw Error("Invalid saved metadata");
  return p;
}
export function toggle<T>(items: T[], x: T) {
  return items.includes(x) ? items.filter((y) => y !== x) : [x, ...items];
}
export function matches(a: Article, query: string) {
  const text = [a.title, a.source, a.region, ...a.topics]
    .join(" ")
    .toLowerCase();
  return query
    .split(",")
    .some((t) => t.trim() && text.includes(t.trim().toLowerCase()));
}
export function preferred(a: Article, p: Profile) {
  return (
    feedbackScore(a, p) > 0 ||
    matches(a, p.follow) ||
    p.publishers.includes(a.source) ||
    p.pins.includes(a.source) ||
    a.topics.some((t) => p.interests.includes(t))
  );
}
export function happy(a: Article, p: Profile) {
  return p.ratings[a.url] ?? isHappyNews(a);
}
export function visible(a: Article, p: Profile, now: number) {
  return (
    !p.blocked.includes(a.source) &&
    !(p.snooze[a.source] > now) &&
    !matches(a, p.mute) &&
    !Object.entries(p.quiet).some(
      ([word, until]) => until > now && matches(a, word),
    ) &&
    (!p.language || a.language === p.language) &&
    (!p.happy || happy(a, p)) &&
    (!p.paywalls || !isLikelyPaywalled(a.url)) &&
    (!p.graphic ||
      !/(graphic|deadly|gore|blood|fatal|killed|massacre|violence|beheading|corpse)/i.test(
        a.title,
      ))
  );
}
export function track(stories: Story[], feed: Article[]) {
  return stories.map((s) => {
    const recent = merge([
      ...s.items,
      ...feed.filter((a) => s.items.some((b) => similar(a, b))),
    ]);
    return {
      ...s,
      items: recent.slice(0, 40),
      seen: s.seen.filter((u) => recent.slice(0, 40).some((a) => a.url === u)),
    };
  });
}
export const modes = [
  "Latest",
  "For you",
  "Pinned first",
  "Daily briefing",
  "Quick catch-up",
  "What’s new",
  "Following",
  "Related coverage",
  "Deep dive",
  "Slow news",
  "Solutions",
  "Local",
  "Local essentials",
  "Learning",
  "Discovery",
  "Trending",
  "Reading week",
  ...paperModes,
];
function briefing(feed: Article[], p: Profile, limit = 10) {
  const fav = feed.filter((a) => preferred(a, p));
  const rest = feed.filter((a) => !preferred(a, p));
  const explore = rest.filter(
    (a) => !p.history.some((r) => r.article.source === a.source),
  );
  const select = diverseBriefing(fav, Math.round((limit * p.preference) / 100));
  const discovery = diverseBriefing(
    explore,
    Math.round((limit * p.discovery) / 100),
  );
  const other = diverseBriefing(
    rest.filter((a) => !discovery.includes(a)),
    limit - select.length - discovery.length,
  );
  const chosen = [...select, ...other, ...discovery];
  return diverseBriefing(
    [
      ...chosen,
      ...diverseBriefing(
        feed.filter((a) => !chosen.includes(a)),
        limit - chosen.length,
      ),
    ],
    limit,
  );
}
// Keep explicitly saved stories available after they leave the current feed.
export function modeItems(items: Article[], mode: string, p: Profile) {
  const retained =
    mode === "Pinned first"
      ? p.saved
      : mode === "Following"
        ? p.stories.flatMap((s) => [s.seed, ...s.items])
        : [];
  if (!retained.length) return items;
  const unique = new Map(retained.map((a) => [a.url, a]));
  for (const a of items) unique.set(a.url, a);
  return [...unique.values()].sort(newest);
}

// Interleave publishers within each day so old archive entries cannot jump weeks.
export function balanced(items: Article[]) {
  const days = new Map<string, Article[]>();
  for (const a of items) {
    const day = a.publishedAt.slice(0, 10);
    if (!days.has(day)) days.set(day, []);
    days.get(day)!.push(a);
  }
  return [...days.values()].flatMap((group) => {
    const ordered = diverseBriefing(group, group.length);
    // Within the first rotation of each day, feature a recent illustrated headline.
    const firstImage = ordered.slice(0, 6).findIndex((a) => a.image);
    if (firstImage > 0) ordered.unshift(...ordered.splice(firstImage, 1));
    return ordered;
  });
}

export function rank(
  items: Article[],
  mode: string,
  p: Profile,
  previous: number,
  now: number,
) {
  const read = (a: Article) => p.history.some((h) => h.article.url === a.url);
  const feed = items.filter(
    (a) => visible(a, p, now) && (!p.hideRead || !read(a)),
  );
  if (paperModes.includes(mode) || mode === "For you")
    return paper(
      feed,
      mode,
      p,
      now,
      (a) => preferred(a, p),
      (a) => happy(a, p),
    );
  switch (mode) {
    case "Latest":
      return p.compact || p.view === "Grid" ? feed.sort(newest) : balanced(feed);
    case "Daily briefing": {
      const groups = groupStories(feed);
      const pool = feed.filter((a) => groups.has(a.url));
      const max = [5, 10, 15].includes(p.minutes) ? p.minutes : 10;
      const evening =
        p.session === "Evening" ||
        (p.session === "Auto" && new Date(now).getHours() >= 15);
      const positive = p.uplift ? pool.find((a) => happy(a, p)) : undefined;
      const limit = max - Number(!!positive);
      const followed = new Set(
        p.stories.flatMap((s) => s.items.map((a) => a.url)),
      );
      const picks = new Set<Article>();
      const add = (a?: Article) => {
        if (a && a !== positive && picks.size < limit) picks.add(a);
      };
      const slot = (fn: (a: Article) => boolean) =>
        add(pool.find((a) => a !== positive && !picks.has(a) && fn(a)));
      if (evening) slot((a) => !read(a) && time(a) > now - 12 * 3600000);
      else slot((a) => !read(a) && time(a) > now - 86400000);
      slot(
        (a) =>
          a.kind === "Investigative" ||
          /long read|explainer|investigation|analysis/i.test(a.title),
      );
      if (previous) slot((a) => time(a) > previous);
      slot((a) => followed.has(a.url));
      slot((a) => preferred(a, p));
      const top = leading(pool, groups, now);
      top.slice(0, max === 5 ? 1 : 3).forEach(add);
      slot((a) => a.topics.includes("canada"));
      slot((a) => !groups.get(a.url)?.length);
      briefing(pool, p, max).forEach(add);
      pool.forEach(add);
      return [...picks, ...(positive ? [positive] : [])];
    }
    case "Quick catch-up":
      return diverseBriefing(
        feed.filter((a) => !read(a)),
        5,
      );
    case "What’s new":
      return feed.filter((a) => time(a) > previous);
    case "Following": {
      const seeds = new Set(p.stories.map((s) => s.seed.url));
      const coverage = new Set(
        p.stories.flatMap((s) => s.items.map((a) => a.url)),
      );
      const priority = (a: Article) =>
        seeds.has(a.url) ? 2 : coverage.has(a.url) ? 1 : 0;
      return feed
        .filter((a) => priority(a) > 0 || preferred(a, p))
        .sort((a, b) => priority(b) - priority(a));
    }
    case "Related coverage":
      return feed.filter((a) => related(a, feed).length);
    case "Deep dive":
      return feed.filter(
        (a) =>
          ["Investigative", "Institution", "Judicial", "Humanitarian"].includes(
            a.kind,
          ) || /investigation|analysis|explained|research/i.test(a.title),
      );
    case "Slow news":
      return diverseBriefing(
        feed.filter((a) => time(a) && now - time(a) >= 86400000),
        12,
      );
    case "Solutions":
      return feed.filter(
        (a) => a.topics.includes("solutions") || a.kind === "Constructive",
      );
    case "Local":
      return feed.filter((a) => matches(a, p.local));
    case "Local essentials":
      return feed.filter(
        (a) =>
          matches(a, p.local) &&
          /\b(hospitals?|clinics?|transit|schools?|closures?|outages?|water|power|advisory|evacuation|vaccines?|shelters?)\b/i.test(
            a.title,
          ),
      );
    case "Learning":
      return diverseBriefing(
        feed.filter(
          (a) =>
            !read(a) &&
            (/\b(explained|guide|how|history|explainer|research|study|tutorial)\b/i.test(
              a.title,
            ) ||
              a.topics.includes("science")),
        ),
        8,
      );
    case "Discovery":
      return diverseBriefing(
        feed.filter(
          (a) =>
            !preferred(a, p) &&
            !p.history.some((h) => h.article.source === a.source),
        ),
        12,
      );
    case "Trending":
      return feed.filter((a) => time(a) > now - 86400000);
    case "Reading week":
      return p.history
        .filter((r) => r.at > now - 604800000 && visible(r.article, p, now))
        .map((r) => r.article);
    case "Pinned first": {
      const saved = new Set(p.saved.map((a) => a.url));
      const priority = (a: Article) =>
        saved.has(a.url) ? 2 : p.pins.includes(a.source) ? 1 : 0;
      return balanced(feed).sort((a, b) => priority(b) - priority(a));
    }
    default:
      return feed;
  }
}
