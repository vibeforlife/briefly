import { Updates } from "./components/Updates";
import { useRef } from "react";
import { Mix, Dashboard, Player } from "./components/Paper";
import { paperModes } from "./services/paper";
const launch = new URLSearchParams(location.search).get("open");
import {
  Views,
  Advanced,
  BriefTools,
  Organize,
  More,
  Customize,
} from "./components/Desk";
import { blank, accepts, arrange, happyFront } from "./services/desk";
import { leading } from "./services/edition";
import { Radar } from "./components/Edition";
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
  Shuffle,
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
import { useEffect, useState, lazy, Suspense, type CSSProperties } from "react";
const AuthGate = import.meta.env.DEV
  ? lazy(async () => ({
      default: (await import("./components/AuthGate")).AuthGate,
    }))
  : null;
import { FamilyList } from "./components/FamilyList";
import { Settings } from "./components/Settings";
import { StoryCard } from "./components/StoryCard";
import { emulated, fixtures, pagesBuild } from "./environment";
import { registry } from "../shared/registry";
import { type Article, label, topics, time, newest } from "../shared/news";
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
  const [p, set] = useState(() =>
      launch === "happy"
        ? { ...store.profile, happy: true }
        : launch === "briefing"
          ? { ...store.profile, happy: false }
          : store.profile,
    ),
    [problem, report] = useState(false);
  const [page, go] = useState(
      launch === "library" ? "Library" : launch === "radar" ? "Radar" : "Feed",
    ),
    [mode, choose] = useState(
      launch === "briefing" ? "Daily briefing" : modes[0],
    ),
    [query, search] = useState(""),
    [topic, pick] = useState("all"),
    [shelf, browse] = useState("Bookmarks");
  const [feed, show] = useState<Feed>(),
    [error, warn] = useState(false),
    [loading, wait] = useState(true),
    [version, refresh] = useState(0),
    [now, clock] = useState(Date.now);
  const [advanced, refine] = useState(blank);
  const [folder, setFolder] = useState("");
  const [slide, rotate] = useState(0);
  const [focused, focusOn] = useState("");
  const [surprise, shuffle] = useState("");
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
  const [expanded, expand] = useState("");
  const retries = useRef(0);
  useEffect(() => {
    if (!error) {
      retries.current = 0;
      return;
    }
    if (loading) return;
    const retry = () => {
      if (!document.hidden && navigator.onLine) {
        wait(true);
        refresh((v) => v + 1);
      }
    };
    const timer = setInterval(
      retry,
      Math.min(300000, 15000 * 2 ** Math.min(5, retries.current++)),
    );
    window.addEventListener("online", retry);
    document.addEventListener("visibilitychange", retry);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", retry);
      document.removeEventListener("visibilitychange", retry);
    };
  }, [error, loading, version]);
  const [dismissed, hide] = useState<string[]>([]);
  const [notice, notify] = useState(false);
  const [updatesOnly, only] = useState(false);
  const pull = useRef<number | null>(null);
  const items =
    p.happy && page === "Feed" && feed?.happyArchive?.length
      ? [...feed.articles, ...feed.happyArchive].sort(newest)
      : feed?.articles || [];
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;
      if (e.key === "/") {
        e.preventDefault();
        document
          .querySelector<HTMLInputElement>('input[aria-label="Search"]')
          ?.focus();
      }
      const cards = Array.from(
        document.querySelectorAll<HTMLElement>("article[data-story]"),
      ).filter((a) => a.offsetHeight);
      const current = (
        document.activeElement as HTMLElement
      )?.closest<HTMLElement>("article[data-story]");
      if (e.key === "b")
        current?.querySelector<HTMLButtonElement>(".actions button")?.click();
      if (e.key === "j" || e.key === "k") {
        const index = current ? cards.indexOf(current) : -1;
        const target = cards[Math.max(0, index + (e.key === "j" ? 1 : -1))];
        target?.focus();
        target?.scrollIntoView({ block: "center" });
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const countsBySource = new Map<string, number>();
  for (const story of items)
    countsBySource.set(
      story.source,
      (countsBySource.get(story.source) || 0) + 1,
    );
  const previous = store.profile.lastVisit;
  const allowed = items.filter(
    (a) => !dismissed.includes(a.url) && visible(a, p, now),
  );
  const library = page === "Library";
  const readUrls = new Set(p.history.map((v) => v.article.url));
  const entries =
    shelf === "Bookmarks"
      ? p.saved
      : shelf === "Unread bookmarks"
        ? p.saved.filter((a) => !readUrls.has(a.url))
        : shelf === "With notes"
          ? p.saved.filter((a) => p.notes[a.url]?.trim())
          : shelf === "Tagged"
            ? p.saved.filter((a) => p.tags[a.url]?.trim())
            : shelf === "Read later"
              ? p.later
              : p.history.map((r) => r.article);
  const matching = (a: Article) =>
    (library || mode !== "Focus" || !focused || focused === a.url) &&
    (library || !dismissed.includes(a.url)) &&
    (!p.happy || library || !good || goodSection(a) === good) &&
    accepts(a, advanced, readUrls, now) &&
    (!library ||
      shelf !== "Bookmarks" ||
      !folder ||
      p.folders[a.url] === folder) &&
    (!publisher || a.source === publisher) &&
    (!query.trim() ||
      matches(a, query) ||
      (library &&
        [p.notes[a.url], p.tags[a.url], p.folders[a.url]]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()))) &&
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
    !p.compact &&
    p.view === "Magazine" &&
    page === "Feed" &&
    !query &&
    !publisher &&
    (mode === "Latest" || mode === "For you");
  const groups = groupStories(edition ? rawResults : []);
  const grouped = edition
    ? rawResults.filter((a) => groups.has(a.url))
    : rawResults.slice();
  const positiveFront =
    edition && p.happy && mode === "Latest" ? happyFront(grouped, now) : null;
  const results = positiveFront?.ordered ?? grouped;
  if (edition && mode === "Latest" && !positiveFront) {
    const visual = results
      .slice(0, 12)
      .findIndex((a) => a.image && time(a) > now - 86400000);
    if (visual > 0) results.unshift(...results.splice(visual, 1));
  }
  const magazine = edition && !p.compact && p.view === "Magazine";
  const feature =
    magazine && results.length >= 6 && !p.hidden.includes("Top stories");
  if (page === "Feed" && mode === "Latest" && p.happy && surprise) {
    const pos = results.findIndex((a) => a.url === surprise);
    if (pos > 0) results.unshift(...results.splice(pos, 1));
  }
  const textOnly = positiveFront?.rail.filter((a) => a !== results[0]);
  const top = feature
    ? textOnly?.length
      ? textOnly
      : leading(results.slice(1), groups, now)
    : [];
  const available = feature
    ? results.slice(1).filter((a) => !top.includes(a))
    : results;
  const home =
    magazine &&
    !p.happy &&
    topic === "all" &&
    mode === "Latest" &&
    results.length >= 12;
  const { blocks, rest } = home
    ? arrange(
        available,
        p,
        previous,
        groups,
        (a) => preferred(a, p),
        (a) => happy(a, p),
      )
    : { blocks: [], rest: available };
  const positionKey = fixtures ? "" : "briefly:v4:position";
  useEffect(() => {
    if (
      !positionKey ||
      !feed ||
      page !== "Feed" ||
      mode !== "Latest" ||
      topic !== "all" ||
      query ||
      publisher
    )
      return;
    function save() {
      const node = Array.from(
        document.querySelectorAll<HTMLElement>("article[data-story]"),
      ).find((a) => a.getBoundingClientRect().bottom > 90);
      if (node?.dataset.story)
        sessionStorage.setItem(positionKey, node.dataset.story);
    }
    window.addEventListener("pagehide", save);
    return () => window.removeEventListener("pagehide", save);
  }, [positionKey, feed, page, mode, topic, query, publisher]);
  const [resume, forget] = useState(() =>
    positionKey ? sessionStorage.getItem(positionKey) : "",
  );
  function restore() {
    more(Math.max(limit, rest.findIndex((a) => a.url === resume) + 5));
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        Array.from(
          document.querySelectorAll<HTMLElement>("article[data-story]"),
        )
          .find((n) => n.dataset.story === resume)
          ?.scrollIntoView({ block: "start" });
      }),
    );
    forget("");
  }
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
      focus={
        library
          ? undefined
          : () => {
              clear();
              choose("Focus");
              focusOn(a.url);
              window.scrollTo(0, 0);
            }
      }
      dismiss={
        library
          ? undefined
          : () => {
              hide((old) => [...old, a.url]);
              notify(true);
            }
      }
      key={a.url}
      lead={feature && a === results[0]}
      {...{ a, p, read, update, now }}
      photo={!library && mode === "Photo essay"}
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
    refine(blank);
    setFolder("");
    rotate(0);
    focusOn("");
    shuffle("");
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
      onTouchStart={(e) => {
        pull.current =
          page === "Feed" && window.scrollY === 0 && e.touches.length === 1
            ? e.touches[0].clientY
            : null;
      }}
      onTouchEnd={(e) => {
        if (
          pull.current !== null &&
          !loading &&
          window.scrollY === 0 &&
          e.changedTouches[0].clientY - pull.current > 100
        ) {
          wait(true);
          refresh((x) => x + 1);
        }
        pull.current = null;
      }}
      style={{ "--size": p.font / 100 } as CSSProperties}
      className={
        "reader view-" +
        (p.compact ? "Compact" : p.view) +
        (p.dense ? " dense" : "") +
        (p.dark ? " dark" : "") +
        (p.compact ? " compact" : "") +
        (p.happy ? " sunshine" : "")
      }
    >
      {notice && (
        <div className="toast" role="status">
          Dismissed{" "}
          <button
            onClick={() => {
              hide((old) => old.slice(0, -1));
              notify(dismissed.length > 1);
            }}
          >
            Undo
          </button>
          <button onClick={() => notify(false)}>Close</button>
        </div>
      )}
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
          <nav aria-label="Sections">
            {pages.map((to, i) => {
              if (!fixtures && !emulated && to === "Family") return null;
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
          </nav>
        </div>
      </header>
      <div className="wrap layout">
        <main>
          {page === "Feed" && (
            <Updates
              {...{ feed, error, loading }}
              reload={() => {
                wait(true);
                refresh((v) => v + 1);
              }}
            />
          )}
          {page === "Feed" &&
            feed?.generatedAt &&
            now - feed.generatedAt > 10800000 && (
              <p className="meta" role="status">
                Delayed edition · Last published{" "}
                {new Date(feed.generatedAt).toLocaleString()}
              </p>
            )}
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
              p={p}
              update={update}
              find={(q) => {
                navigate("Feed");
                choose("Latest");
                search(q);
              }}
              articles={allowed}
              now={now}
              open={(t, c) => {
                navigate("Feed");
                choose("Latest");
                pick(t);
                refine({ ...blank, country: c });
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
            <>
              <Mix p={p} update={update} />
              {dismissed.length > 0 && (
                <button
                  onClick={() => {
                    hide([]);
                    notify(false);
                  }}
                >
                  Restore dismissed stories
                </button>
              )}
            </>
          )}
          {page === "Settings" && <Customize p={p} update={update} />}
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
              <button
                aria-pressed={updatesOnly}
                onClick={() => only(!updatesOnly)}
              >
                Only new developments · {unseen}
              </button>
              <p>
                Possible matches based on overlapping headline words within 48
                hours. Coverage may repeat the same reporting.
              </p>
              {!p.stories.length && (
                <p>Use Follow story on a headline to start a timeline.</p>
              )}
              {p.stories
                .filter(
                  (s) =>
                    !updatesOnly ||
                    s.items.some(
                      (a) => !s.seen.includes(a.url) && visible(a, p, now),
                    ),
                )
                .map((s) => (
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
                      .filter(
                        (a) =>
                          visible(a, p, now) &&
                          (!updatesOnly || !s.seen.includes(a.url)),
                      )
                      .slice()
                      .reverse()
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
                  <Dashboard
                    p={p}
                    now={now}
                    explore={() => {
                      navigate("Feed");
                      choose("Broaden my horizons");
                    }}
                  />
                  <p className="meta">
                    {p.saved.length} bookmarks · {p.later.length} queued ·{" "}
                    {readUrls.size} stories read across{" "}
                    {new Set(p.history.map((v) => v.article.source)).size}{" "}
                    publishers · stored on this device
                  </p>
                  {shelf === "Bookmarks" && p.saved.length > 0 && (
                    <Organize
                      items={results}
                      p={p}
                      update={update}
                      folder={folder}
                      setFolder={setFolder}
                    />
                  )}
                  <div className="row">
                    {[
                      "Bookmarks",
                      "Read later",
                      "History",
                      "Unread bookmarks",
                      "With notes",
                      "Tagged",
                    ].map((x) => (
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
                      {mode === "Latest"
                        ? p.happy
                          ? "Happy News"
                          : new Date(now).getDay() === 0
                            ? "Sunday"
                            : new Date(now).getHours() < 12
                              ? "Good morning"
                              : new Date(now).getHours() < 18
                                ? "Good afternoon"
                                : "Good evening"
                        : mode}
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
                      <select
                        aria-label="Browse editions"
                        className="editions"
                        value=""
                        onChange={(e) => {
                          choose(e.target.value);
                          clear();
                        }}
                      >
                        <option value="" disabled>
                          Editions
                        </option>
                        {modes.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                      {[
                        "Latest",
                        "For you",
                        "Daily briefing",
                        "Following",
                        "Pinned first",
                        ...paperModes,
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
                      {!p.happy && (
                        <button
                          disabled={!results.length}
                          onClick={() => {
                            const a =
                              results[
                                crypto.getRandomValues(new Uint32Array(1))[0] %
                                  results.length
                              ];
                            clear();
                            choose("Focus");
                            focusOn(a.url);
                          }}
                        >
                          Surprise me
                        </button>
                      )}
                    </div>
                  </div>
                  {mode === "Daily briefing" && (
                    <BriefTools items={results} p={p} update={update} />
                  )}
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
                  {[
                    "Morning paper",
                    "Daily briefing",
                    "Calm edition",
                    "World in 60 seconds",
                  ].includes(mode) && <Player items={results} />}
                  {mode === "Outside the headlines" && (
                    <p>
                      Single reports in the past seven days with no matching
                      headline from another publisher in this selection.
                      Coverage elsewhere may differ.
                    </p>
                  )}
                  {mode === "What changed" && (
                    <p>
                      Recent reports matching earlier reads or new entries in
                      followed stories. Similar headlines may cover different
                      events.
                    </p>
                  )}
                  {mode === "Calm edition" && (
                    <p>
                      A short selection with common distressing headline terms
                      filtered out. Some difficult topics may remain.
                    </p>
                  )}
                  {mode === "Focus" && (
                    <div className="row">
                      <label>
                        Reading size
                        <input
                          type="range"
                          min="85"
                          max="140"
                          step="5"
                          value={p.font}
                          onChange={(e) => update({ font: +e.target.value })}
                        />
                      </label>
                      <button
                        onClick={() => {
                          clear();
                          choose("Latest");
                        }}
                      >
                        Exit focus
                      </button>
                    </div>
                  )}
                  {mode === "For you" && (
                    <button onClick={() => navigate("Settings")}>
                      Adjust your news mix
                    </button>
                  )}
                  {mode === "Watchlist" && (
                    <button onClick={() => navigate("Radar")}>
                      Choose countries in Radar
                    </button>
                  )}
                  {p.happy && (
                    <div className="strip">
                      <button
                        disabled={!results.length}
                        onClick={() => {
                          const picks = results.filter(
                            (a) => a.url !== results[0]?.url,
                          );
                          const pick =
                            picks[
                              crypto.getRandomValues(new Uint32Array(1))[0] %
                                picks.length
                            ] || results[0];
                          shuffle(pick.url);
                          choose("Latest");
                        }}
                      >
                        <Shuffle size={15} /> Surprise me
                      </button>
                      {[
                        "",
                        "Kindness",
                        "Nature",
                        "Discovery",
                        "Health",
                        "Community",
                        "Wildlife",
                        "Environment",
                        "Solutions",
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
              <div className="toolbar">
                <div className="tools">
                  {" "}
                  <Views p={p} update={update} />
                  <div className="search">
                    <Search size={18} />
                    <input
                      type="search"
                      placeholder="Search headlines or sources"
                      aria-label="Search"
                      onInput={() => focusOn("")}
                      maxLength={180}
                      value={query}
                      onChange={(e) => search(e.target.value)}
                    />
                  </div>
                </div>
                <details className="filters">
                  <summary>
                    <SlidersHorizontal size={16} /> Filters &amp; saved searches
                    {publisher || Object.values(advanced).some(Boolean)
                      ? " · Active"
                      : ""}
                  </summary>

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
                  <Advanced items={list} filters={advanced} set={refine} />
                  <button onClick={clear}>Reset filters</button>
                  <button
                    disabled={p.presets.some(
                      (x) =>
                        x.query === query &&
                        x.topic === topic &&
                        (x.publisher || "") === publisher &&
                        JSON.stringify(x.filters || blank) ===
                          JSON.stringify(advanced),
                    )}
                    onClick={() =>
                      update({
                        presets: [
                          ...p.presets,
                          { query, topic, publisher, filters: advanced },
                        ],
                      })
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
                          filter(x.publisher || "");
                          refine(x.filters || blank);
                        }}
                      >
                        {label(x.topic)} · {x.query}
                        {x.publisher ? " · " + x.publisher : ""}
                        {x.filters
                          ? " " +
                            Object.values(x.filters)
                              .filter(Boolean)
                              .map((t) => (t === true ? "photos" : t))
                              .join(" · ")
                          : ""}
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
              </div>
              {!library && loading && <p role="status">Loading coverage…</p>}
              {!library && error && (
                <p role="alert">
                  News unavailable.{" "}
                  {feed
                    ? "Showing previous results. Retrying automatically."
                    : "Retry with Refresh or open your library. Automatic retry is on."}
                </p>
              )}
              {!library && feed?.health.some((h) => h.state !== "cached") && (
                <button onClick={() => go("Sources")}>
                  Some providers are delayed · Check sources
                </button>
              )}
              {(!loading || library) && (
                <p className="meta countline" role="status">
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
              {edition &&
                resume &&
                results.some((a) => a.url === resume) &&
                !top.some((a) => a.url === resume) && (
                  <button className="resume" onClick={restore}>
                    Continue where I left off
                  </button>
                )}
              {p.desks.map((name) => {
                if (name === "Top stories" && feature)
                  return (
                    <div key={name} className="front">
                      {card(results[0], 0)}
                      <aside className="highlights">
                        <div className="sectionline">
                          Top stories{" "}
                          <small>
                            {positiveFront ? "More good news" : "By coverage"}
                          </small>
                        </div>
                        {top.map((a, i) => (
                          <div key={a.url} className="rail">
                            <div className="railTitle">
                              <b>{String(i + 1).padStart(2, "0")}</b>
                              <span>
                                {a.url.includes(".invalid") ? (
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
                                <small>
                                  {a.source} ·{" "}
                                  {1 + (groups.get(a.url)?.length || 0)}{" "}
                                  {groups.get(a.url)?.length || 0
                                    ? "reports"
                                    : "report"}
                                </small>
                              </span>
                              <button
                                aria-expanded={expanded === a.url}
                                aria-label={"Story actions for " + a.title}
                                onClick={() =>
                                  expand(expanded === a.url ? "" : a.url)
                                }
                              >
                                {expanded === a.url ? "−" : "+"}
                              </button>
                            </div>
                            {expanded === a.url && card(a, i + 1)}
                          </div>
                        ))}
                      </aside>
                    </div>
                  );
                const block = blocks.find((b) => b.name === name);
                return block ? (
                  <div key={name} className="desk">
                    <h2>{name}</h2>
                    <div className="cards">{block.stories.map(card)}</div>
                  </div>
                ) : null;
              })}
              {home && rest.length > 0 && (
                <h2 className="latest-label">More headlines</h2>
              )}
              {mode === "Photo essay" && !library && rest.length > 0 ? (
                <div className="reading gallery">
                  <div className="row">
                    <button
                      aria-label="Previous photo"
                      onClick={() =>
                        rotate((slide + rest.length - 1) % rest.length)
                      }
                    >
                      ← Previous
                    </button>
                    {(slide % rest.length) + 1} of {rest.length}
                    <button
                      aria-label="Next photo"
                      onClick={() => rotate((slide + 1) % rest.length)}
                    >
                      Next →
                    </button>
                  </div>
                  {card(rest[slide % rest.length], 0)}
                </div>
              ) : (
                <div
                  className={mode === "Focus" && !library ? "reading" : "cards"}
                >
                  {rest.slice(0, limit).map(card)}
                </div>
              )}
              {!library &&
                results.length > 0 &&
                [
                  "Morning paper",
                  "Daily briefing",
                  "World in 60 seconds",
                  "Calm edition",
                ].includes(mode) && (
                  <h2 className="latest-label">You’re caught up.</h2>
                )}
              {rest.length > limit && (
                <More
                  automatic={p.continuous}
                  load={() => more((n) => n + 30)}
                />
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
  if (pagesBuild || (import.meta.env.DEV && !fixtures && !emulated))
    return <Account uid="device" />;
  if (emulated && AuthGate)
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
