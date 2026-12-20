import { Highlights, Radar } from "./components/Edition";
import { goodSection, groupStories } from "./services/edition";
import { happy } from "./services/reader";
import { Brand } from "./components/Brand";
import {
  Newspaper,
  Radar as RadarIcon,
  BookMarked,
  Layers,
  Globe2,
  Users,
  Settings2,
  Sun,
  Moon,
  Smile,
  RefreshCw,
  SlidersHorizontal,
  Search,
  ArrowRight,
  CalendarDays,
} from "lucide-react";
const navIcons = [
  Newspaper,
  BookMarked,
  Layers,
  Globe2,
  Users,
  Settings2,
  RadarIcon,
];
import { useEffect, useState, lazy, Suspense } from "react";
const AuthGate = lazy(async () => ({
  default: (await import("./components/AuthGate")).AuthGate,
}));
import { FamilyList } from "./components/FamilyList";
import { Settings } from "./components/Settings";
import { StoryCard } from "./components/StoryCard";
import { emulated, fixtures, pagesBuild } from "./environment";
import { registry } from "../shared/registry";
import { type Article, label, topics, time } from "../shared/news";
import { diverseBriefing } from "./services/briefing";
import {
  type Profile,
  visible,
  matches,
  modes,
  modeItems,
  preferred,
  rank,
  track,
} from "./services/reader";
import { openProfile } from "./services/profile";
import { load, type Feed } from "./services/feed";

type Store = Awaited<ReturnType<typeof openProfile>>;
function Account({ uid, logout }: { uid: string; logout?: () => void }) {
  const [store, set] = useState<Store>(),
    [failed, fail] = useState(false);
  useEffect(() => {
    let current = true;
    openProfile(uid)
      .then((s) => {
        if (current) set(s);
      })
      .catch(() => {
        if (current) fail(true);
      });
    return () => {
      current = false;
    };
  }, [uid]);
  return store ? (
    <Reader uid={uid} store={store} logout={logout} />
  ) : (
    <p role="status">
      {failed
        ? "Profile unavailable. Nothing has been overwritten. Check storage or emulator connectivity."
        : "Opening your library…"}
    </p>
  );
}

const pages = [
  "Feed",
  "Library",
  "Stories",
  "Sources",
  "Family",
  "Settings",
  "Radar",
];
function Reader({
  uid,
  store,
  logout,
}: {
  uid: string;
  store: Store;
  logout?: () => void;
}) {
  const [p, set] = useState(store.profile),
    [problem, report] = useState(false);
  const [page, go] = useState("Feed"),
    [mode, choose] = useState(modes[0]),
    [query, search] = useState(""),
    [topic, pick] = useState("all"),
    [shelf, browse] = useState("Bookmarks");
  const [feed, show] = useState<Feed>(),
    [error, warn] = useState(false),
    [loading, wait] = useState(true),
    [version, refresh] = useState(0),
    [now, clock] = useState(Date.now);
  const [good, setGood] = useState("");
  const [publisher, filter] = useState(""),
    [directory, find] = useState("");
  const update = (patch: Partial<Profile>) =>
    set((old) => ({ ...old, ...patch }));
  useEffect(() => {
    store.save(p).catch(() => report(true));
  }, [p, store]);
  useEffect(() => {
    const timer = setInterval(() => clock(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const abort = new AbortController();
    load(abort.signal, version > 0)
      .then((data) => {
        if (abort.signal.aborted) return;
        show(data);
        warn(false);
        wait(false);
        const at = Date.now();
        set((old) => ({
          ...old,
          lastVisit: at,
          stories: track(old.stories, data.articles),
        }));
      })
      .catch(() => {
        if (!abort.signal.aborted) {
          warn(true);
          wait(false);
        }
      });
    return () => abort.abort();
  }, [version]);
  const items = feed?.articles || [];
  const countsBySource = new Map<string, number>();
  for (const story of items)
    countsBySource.set(
      story.source,
      (countsBySource.get(story.source) || 0) + 1,
    );
  const previous = store.profile.lastVisit;
  const allowed = items.filter((a) => visible(a, p, now));
  const library = page === "Library";
  const entries =
    shelf === "Bookmarks"
      ? p.saved
      : shelf === "Read later"
        ? p.later
        : p.history.map((r) => r.article);
  const matching = (a: Article) =>
    (!p.happy || library || !good || goodSection(a) === good) &&
    (!publisher || a.source === publisher) &&
    (!query.trim() || matches(a, query)) &&
    (["all", "top"].includes(topic) || a.topics.includes(topic));
  const list = library ? entries : modeItems(items, mode, p);
  const subset = list.filter(matching);
  const ranked = library
    ? subset
    : rank(mode === "Reading week" ? items : subset, mode, p, previous, now);
  const filtered = mode === "Reading week" ? ranked.filter(matching) : ranked;
  const [limit, more] = useState(30);
  const rawResults =
    topic !== "top"
      ? filtered
      : !library && (mode === "Pinned first" || mode === "Following")
        ? filtered.slice(0, 8)
        : diverseBriefing(filtered, 8);
  const edition =
    !library &&
    !query &&
    !publisher &&
    (mode === "Latest" || mode === "For you");
  const groups = groupStories(edition ? rawResults : []);
  const results = edition
    ? rawResults.filter((a) => groups.has(a.url))
    : rawResults;
  if (edition && mode === "Latest" && !p.compact) {
    const visual = results
      .slice(0, 12)
      .findIndex((a) => a.image && time(a) > now - 86400000);
    if (visual > 0) results.unshift(...results.splice(visual, 1));
  }
  const feature = edition && !p.compact && results.length >= 6;
  const read = (article: Article) =>
    set((old) => ({
      ...old,
      history: [
        { article, at: Date.now() },
        ...old.history.filter((h) => h.article.url !== article.url),
      ].slice(0, 150),
    }));
  const card = (a: Article, index: number) => (
    <StoryCard
      key={a.url}
      lead={index === 0 && !p.compact && !library}
      {...{ a, p, read, update, now }}
      group={groups.get(a.url)}
      reason={
        !library && mode === "Daily briefing"
          ? p.uplift && index === results.length - 1 && happy(a, p)
            ? "Positive finish"
            : p.stories.some((s) => s.items.some((x) => x.url === a.url))
              ? "Following"
              : preferred(a, p)
                ? "For you"
                : a.topics.includes("canada")
                  ? "Canada"
                  : previous && time(a) > previous
                    ? "Since your last visit"
                    : "Daily selection"
          : !library && mode === "For you"
            ? preferred(a, p)
              ? "Matches your interests"
              : "Discover"
            : ""
      }
      feed={allowed}
    />
  );
  const today = p.history.filter(
    (r) => new Date(r.at).toDateString() === new Date(now).toDateString(),
  ).length;
  const news = allowed.filter((a) => preferred(a, p) && time(a) > previous);
  const unseen = p.stories.flatMap((s) =>
    s.items.filter((a) => !s.seen.includes(a.url) && visible(a, p, now)),
  ).length;
  const clear = () => {
    more(30);
    search("");
    pick("all");
    filter("");
    setGood("");
  };
  const navigate = (to: string) => {
    go(to);
    clear();
    window.scrollTo(0, 0);
  };
  const counts = topics
    .slice(2)
    .map((t) => ({
      t,
      count: allowed.filter(
        (a) => time(a) > now - 86400000 && a.topics.includes(t),
      ).length,
    }))
    .filter((x) => x.count)
    .sort((a, b) => b.count - a.count);
  return (
    <div
      className={
        "reader" +
        (p.dark ? " dark" : "") +
        (p.compact ? " compact" : "") +
        (p.happy ? " sunshine" : "")
      }
    >
      <header>
        <div className="wrap row">
          <Brand />
          <button
            aria-pressed={p.happy}
            onClick={() => {
              navigate("Feed");
              choose("Latest");
              update({ happy: !p.happy });
            }}
          >
            <Smile size={18} /> Happy News
          </button>
          <button
            aria-label="Toggle theme"
            onClick={() => update({ dark: !p.dark })}
          >
            {p.dark ? <Sun /> : <Moon />}
          </button>
          {pagesBuild && <small>Saved on this browser</small>}
          {logout && (
            <button
              className="account"
              onClick={logout}
              aria-label="Sign out"
              title="Switch local reader"
            >
              <strong>{uid[0]}</strong>
              <span>{uid}</span>
            </button>
          )}
        </div>
      </header>
      <div className="wrap layout">
        <nav aria-label="Sections">
          {pages.map((to, i) => {
            if (pagesBuild && to === "Family") return null;
            const Icon = navIcons[i];
            return (
              <button
                key={to}
                aria-current={page === to ? "page" : undefined}
                onClick={() => navigate(to)}
              >
                <Icon size={19} />
                {to}
                {to === "Stories" && unseen ? " · " + unseen : ""}
              </button>
            );
          })}
          <div className="shortcuts">
            <small>QUICK ACCESS</small>
            {[
              "Daily briefing",
              "Following",
              "Pinned first",
              "Quick catch-up",
            ].map((m) => (
              <button
                key={m}
                aria-pressed={mode === m && page === "Feed"}
                onClick={() => {
                  navigate("Feed");
                  choose(m);
                }}
              >
                {m}
                <ArrowRight size={15} />
              </button>
            ))}
          </div>
        </nav>
        <main>
          {problem && (
            <p role="alert">
              Saving stopped. Storage is full or this profile changed elsewhere.
              Reload before further edits.
            </p>
          )}
          {feed?.sample && (
            <p className="notice">Test fixtures · Fictional headlines only.</p>
          )}
          {page === "Radar" && (
            <Radar
              articles={allowed}
              now={now}
              open={(t) => {
                navigate("Feed");
                choose("Latest");
                pick(t);
              }}
            />
          )}
          {p.goal > 0 && (
            <p>
              Read today · {today} of {p.goal}{" "}
              <progress
                aria-label="Daily reading progress"
                max={p.goal}
                value={today}
              />
            </p>
          )}
          {page === "Settings" && (
            <section>
              <h2>Install Briefly4U</h2>
              <p>
                Choose Install app in your browser menu, or Share → Add to Home
                Screen on iPhone. After the first online visit, your saved
                headlines are available offline in Library. Publisher articles
                require a connection.
              </p>
            </section>
          )}
          {page === "Settings" && (
            <Settings
              {...{ p, update, now }}
              languages={[
                ...new Set(
                  [...items.map((a) => a.language), p.language].filter(Boolean),
                ),
              ]}
            />
          )}
          {page === "Family" && <FamilyList uid={uid} saved={p.saved} />}
          {page === "Sources" && (
            <section>
              <h1>Source directory</h1>
              <h2>{countsBySource.size} publishers in this edition</h2>
              <p>
                {registry.length} enabled directory entries · NASA is an
                additional source. Select a publisher for details.
              </p>
              <details>
                <summary>Feed updates</summary>
                {feed?.health.map((h) => (
                  <p key={h.id}>
                    {h.id} · {h.state} ·{" "}
                    {h.lastSuccess
                      ? new Date(h.lastSuccess).toLocaleString()
                      : "No successful retrieval"}
                  </p>
                ))}
              </details>
              <input
                aria-label="Find publisher"
                placeholder="Publisher or region"
                value={directory}
                onChange={(e) => find(e.target.value)}
              />
              {[
                ...registry,
                {
                  name: "NASA",
                  website: "https://www.nasa.gov",
                  country: "US",
                  region: "United States",
                  kind: "Government agency",
                },
              ]
                .filter((r) =>
                  [r.name, r.region, r.country, r.kind]
                    .join(" ")
                    .toLowerCase()
                    .includes(directory.trim().toLowerCase()),
                )
                .sort(
                  (a, b) =>
                    (countsBySource.get(b.name) || 0) -
                      (countsBySource.get(a.name) || 0) ||
                    a.name.localeCompare(b.name),
                )
                .map((r) => {
                  const count = countsBySource.get(r.name);
                  const report = feed?.directory?.find(
                    (d) => d.name === r.name,
                  );
                  const status = count
                    ? "Connected · " + count + " stories"
                    : (report?.state ??
                      (feed && !fixtures
                        ? "Enabled · no stories in this edition"
                        : "Enabled · awaiting refresh"));
                  return (
                    <details key={r.website}>
                      <summary>
                        {r.name} · {status}
                      </summary>
                      <p>
                        <a href={r.website} target="_blank" rel="noreferrer">
                          {r.name}
                        </a>{" "}
                        · {r.kind} · {r.region} {r.country}
                      </p>
                      {count && (
                        <button
                          onClick={() => {
                            navigate("Feed");
                            choose("Latest");
                            filter(r.name);
                          }}
                        >
                          Show stories from {r.name}
                        </button>
                      )}
                      {report && (
                        <p>
                          {report.state} · Checked{" "}
                          {new Date(report.checked).toLocaleString()}{" "}
                          {report.endpoint && (
                            <a
                              href={report.endpoint}
                              rel="noreferrer"
                              target="_blank"
                            >
                              Publisher source
                            </a>
                          )}
                        </p>
                      )}
                    </details>
                  );
                })}
            </section>
          )}
          {page === "Stories" && (
            <section>
              <h1>Followed stories</h1>
              <p>
                Possible matches based on overlapping headline words within 48
                hours. Coverage may repeat the same reporting.
              </p>
              {!p.stories.length && (
                <p>Use Follow story on a headline to start a timeline.</p>
              )}
              {p.stories.map((s) => (
                <article key={s.seed.url}>
                  <h2>
                    {new URL(s.seed.url).hostname.endsWith(".invalid") ? (
                      s.seed.title
                    ) : (
                      <a href={s.seed.url} target="_blank" rel="noreferrer">
                        {s.seed.title}
                      </a>
                    )}
                  </h2>
                  {s.items
                    .filter((a) => visible(a, p, now))
                    .map((a) => (
                      <p key={a.url}>
                        {!s.seen.includes(a.url) && <b>New · </b>}
                        {a.source} ·{" "}
                        {a.publishedAt
                          ? new Date(a.publishedAt).toLocaleDateString()
                          : "Undated"}
                        <br />
                        {new URL(a.url).hostname.endsWith(".invalid") ? (
                          a.title
                        ) : (
                          <a
                            href={a.url}

                            target="_blank"
                            rel="noreferrer"
                          >
                            {a.title}
                          </a>
                        )}
                      </p>
                    ))}
                  <button
                    onClick={() =>
                      update({
                        stories: p.stories.map((x) =>
                          x === s
                            ? { ...s, seen: s.items.map((a) => a.url) }
                            : x,
                        ),
                      })
                    }
                  >
                    Caught up
                  </button>
                  <button
                    onClick={() =>
                      update({ stories: p.stories.filter((x) => x !== s) })
                    }
                  >
                    Unfollow story
                  </button>
                </article>
              ))}
            </section>
          )}
          {(page === "Feed" || library) && (
            <>
              {library ? (
                <>
                  <h1>Your library</h1>
                  <div className="row">
                    {["Bookmarks", "Read later", "History"].map((x) => (
                      <button
                        key={x}
                        aria-pressed={shelf === x}
                        onClick={() => {
                          browse(x);
                          clear();
                        }}
                      >
                        {x}
                      </button>
                    ))}
                    {shelf !== "History" &&
                      results.length > 0 &&
                      results.every((a) =>
                        new URL(a.url).hostname.endsWith(".invalid"),
                      ) && (
                        <button
                          onClick={() => {
                            const text = results
                              .map((a) =>
                                [a.title, a.source, a.publishedAt, a.url].join(
                                  "\n",
                                ),
                              )
                              .join("\n\n");
                            const file = URL.createObjectURL(
                              new Blob(
                                [
                                  "Briefly4U fictional sample edition\n\n",
                                  text,
                                ],
                                { type: "text/plain;charset=utf-8" },
                              ),
                            );
                            const anchor = document.createElement("a");
                            anchor.href = file;
                            anchor.download = "briefly-sample.txt";
                            anchor.click();
                            setTimeout(() => URL.revokeObjectURL(file), 1000);
                          }}
                        >
                          Download offline list
                        </button>
                      )}
                    {shelf === "History" && (
                      <button
                        onClick={() => {
                          if (confirm("Clear your private reading history?"))
                            update({ history: [] });
                        }}
                      >
                        Clear history
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="eyebrow">
                    <CalendarDays size={15} />
                    {new Date(now).toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                    })}
                  </div>
                  <div className="row titlebar">
                    <h1>
                      {p.happy && mode === "Latest" ? "Happy News" : mode}
                    </h1>
                    {!fixtures && feed && (
                      <span className="live">
                        {feed.health.filter((h) => h.lastSuccess).length} feeds
                        ·{" "}
                        {new Date(
                          Math.max(...feed.health.map((h) => h.lastSuccess)),
                        ).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    )}
                    <button
                      aria-label="Refresh"
                      disabled={loading}
                      onClick={() => {
                        wait(true);
                        refresh((x) => x + 1);
                      }}
                    >
                      <RefreshCw size={16} /> Refresh
                    </button>
                    <div className="quick">
                      {[
                        "Latest",
                        "For you",
                        "Daily briefing",
                        "Following",
                        "Pinned first",
                      ].map((m) => (
                        <button
                          key={m}
                          aria-pressed={mode === m}
                          onClick={() => {
                            choose(m);
                            clear();
                          }}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                  {mode === "Daily briefing" && (
                    <div className="row budget">
                      {[5, 10, 15].map((minutes) => (
                        <button
                          key={minutes}
                          aria-pressed={p.minutes === minutes}
                          onClick={() => update({ minutes })}
                        >
                          {minutes} min
                        </button>
                      ))}
                      <button
                        aria-pressed={p.uplift}
                        onClick={() => update({ uplift: !p.uplift })}
                      >
                        Positive finish
                      </button>
                      <small>
                        About a minute per story to scan · full articles take
                        longer
                      </small>
                    </div>
                  )}
                  {p.happy && (
                    <div className="strip">
                      {[
                        "",
                        "Kindness",
                        "Nature",
                        "Discovery",
                        "Health",
                        "Community",
                      ].map((t) => (
                        <button
                          key={t}
                          aria-pressed={good === t}
                          onClick={() => setGood(t)}
                        >
                          {t || "All good news"}
                        </button>
                      ))}
                    </div>
                  )}
                  {p.alerts && news.length > 0 && (
                    <p role="status">
                      {news.length} new interest matches since your last visit
                    </p>
                  )}
                  {mode.startsWith("Local") && !p.local && (
                    <button onClick={() => go("Settings")}>
                      Set local places
                    </button>
                  )}
                  {mode === "Local essentials" && (
                    <p>
                      Public services matched by place and headline keywords.
                      For emergency alerts, check local authorities.
                    </p>
                  )}
                  {mode === "Learning" && (
                    <p>
                      Unread explainers, research and science from a mix of
                      publishers.
                    </p>
                  )}
                  {mode === "Trending" && (
                    <div className="row">
                      Last 24h{" "}
                      {counts.map(({ t, count }) => (
                        <button key={t} onClick={() => pick(t)}>
                          {label(t)} · {count}
                        </button>
                      ))}
                    </div>
                  )}
                  {mode === "Reading week" && (
                    <p>
                      {results.length} distinct reads in seven days ·{" "}
                      {new Set(results.map((a) => a.source)).size} publishers
                    </p>
                  )}
                  {mode === "What’s new" && !previous && (
                    <p>First visit · all dated stories shown.</p>
                  )}
                </>
              )}
              {!library && !p.happy && (
                <div className="strip">
                  {topics
                    .filter((t) => t !== "top")
                    .map((t) => (
                      <button
                        key={t}
                        onClick={() => {
                          pick(t);
                          more(30);
                        }}
                        aria-pressed={topic === t}
                      >
                        {t === "all" ? "All topics" : label(t)}
                      </button>
                    ))}
                </div>
              )}
              <div className="tools">
                {!library && (
                  <select
                    aria-label="Reading mode"
                    value={mode}
                    onChange={(e) => {
                      choose(e.target.value);
                      clear();
                    }}
                  >
                    {modes.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                )}
                <select
                  aria-label="Topic"
                  value={topic}
                  onChange={(e) => pick(e.target.value)}
                >
                  {topics.map((t) => (
                    <option key={t} value={t}>
                      {t === "all" ? "All topics" : label(t)}
                    </option>
                  ))}
                </select>
                <div className="search">
                  <Search size={18} />
                  <input
                    type="search"
                    placeholder="Search headlines or sources"
                    aria-label="Search"
                    maxLength={180}
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </div>
              </div>
              <details className="filters">
                <summary>
                  <SlidersHorizontal size={16} /> Filters &amp; saved searches
                </summary>
                <select
                  aria-label="Publisher"
                  value={publisher}
                  onChange={(e) => filter(e.target.value)}
                >
                  <option value="">All publishers</option>
                  {[...new Set(list.map((a) => a.source))].sort().map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <button onClick={clear}>Reset filters</button>
                <button
                  disabled={p.presets.some(
                    (x) => x.query === query && x.topic === topic,
                  )}
                  onClick={() =>
                    update({ presets: [...p.presets, { query, topic }] })
                  }
                >
                  Save topic &amp; search
                </button>
                {p.presets.map((x, i) => (
                  <div key={i}>
                    <button
                      onClick={() => {
                        search(x.query);
                        pick(x.topic);
                        filter("");
                      }}
                    >
                      {label(x.topic)} · {x.query}
                    </button>
                    <button
                      onClick={() =>
                        update({ presets: p.presets.filter((y) => y !== x) })
                      }
                    >
                      Delete search
                    </button>
                  </div>
                ))}
              </details>
              {!library && loading && <p role="status">Loading coverage…</p>}
              {!library && error && (
                <p role="alert">
                  News unavailable.{" "}
                  {feed
                    ? "Showing previous results."
                    : "Retry with Refresh or open your library."}
                </p>
              )}
              {!library && feed?.health.some((h) => h.state !== "cached") && (
                <button onClick={() => go("Sources")}>
                  Some providers are delayed · Check sources
                </button>
              )}
              {(!loading || library) && (
                <p className="meta" role="status">
                  {results.length
                    ? rawResults.length + " stories"
                    : "No matches. Try another mode or adjust filters."}
                </p>
              )}
              {!library &&
                mode === "Latest" &&
                results.some(
                  (a) =>
                    /^breaking\b/i.test(a.title) && time(a) > now - 3600000,
                ) && (
                  <div className="flash">
                    Breaking ·{" "}
                    {
                      results.find(
                        (a) =>
                          /^breaking\b/i.test(a.title) &&
                          time(a) > now - 3600000,
                      )?.title
                    }
                  </div>
                )}
              {feature && (
                <div className="front">
                  {card(results[0], 0)}
                  <Highlights
                    items={results.slice(1)}
                    groups={groups}
                    now={now}
                  />
                </div>
              )}
              <div className="cards">
                {results
                  .slice(feature ? 1 : 0, limit)
                  .map((a, i) => card(a, feature ? i + 1 : i))}
              </div>
              {results.length > limit && (
                <button onClick={() => more(limit + 30)}>
                  Show more stories
                </button>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
export default function App() {
  const key = fixtures ? "sample-id" : "live-id";
  const [uid, login] = useState(
    () => sessionStorage.getItem(key) ?? (fixtures ? "" : "Alex"),
  );
  if (pagesBuild) return <Account uid="device" />;
  if (emulated)
    return (
      <Suspense fallback={<p>Loading local authentication…</p>}>
        <AuthGate>{(id) => <Account key={id} uid={id} />}</AuthGate>
      </Suspense>
    );
  if (
    !import.meta.env.DEV &&
    !["127.0.0.1", "localhost"].includes(location.hostname)
  )
    return (
      <main className="signin">
        Briefly4U · Development build. Live services disabled.
      </main>
    );
  if (!uid)
    return (
      <main className="signin">
        <Brand />
        <h1>Choose a local reader</h1>
        <p>
          These profiles live in this browser. Anyone using it can open them.
        </p>
        {["Alex", "Sam", "Lee"].map((id) => (
          <button
            key={id}
            onClick={() => {
              sessionStorage.setItem(key, id);
              login(id);
            }}
          >
            Read as {id}
          </button>
        ))}
      </main>
    );
  return (
    <Account
      key={uid}
      uid={uid}
      logout={() => {
        sessionStorage.setItem(key, "");
        login("");
      }}
    />
  );
}
