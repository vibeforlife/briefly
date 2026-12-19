// src/App.tsx
import { diverseBriefing } from "./services/briefing";
import { groupStories } from "./services/storyGroups";
import { isHappyNews } from "./services/happyNews";
import { FamilyList } from "./components/FamilyList";
import { AuthGate } from "./components/AuthGate";
import { useEffect, useRef, useState } from "react";
import type { NewsArticle } from "./services/newsApiService";
import { fetchRss } from "./services/rssService";
import { fetchNews } from "./services/newsApiService";
import { loadBookmarks, saveBookmarks } from "./services/bookmarkService";
import { loadPresets, savePresets } from "./services/presetService";
import type { Preset } from "./services/presetService";
import {
  loadPinnedSources,
  savePinnedSources,
} from "./services/pinnedSourceService";
import {
  BIG_OUTLET_DOMAINS,
  INDEPENDENT_DOMAINS,
  getDomainFromUrl,
  matchesDomain,
} from "./data/sourceGroups";
import type { SourceGroup } from "./data/sourceGroups";
import layout from "./AppLayout.module.css";
import Header from "./components/Header";
import ControlsBar from "./components/ControlsBar";
import ArticleList from "./components/ArticleList";
import type { ThemeMode } from "./theme";
import { themes } from "./theme";

type Topic =
  | "all"
  | "top"
  | "politics"
  | "world"
  | "technology"
  | "business"
  | "science"
  | "health"
  | "sports"
  | "environment"
  | "entertainment"
  | "canada"
  | "palestine";

const topics: { id: Topic; label: string }[] = [
  { id: "all", label: "All news" },
  { id: "top", label: "Top stories" },
  { id: "politics", label: "Politics" },
  { id: "world", label: "World" },
  { id: "technology", label: "Technology" },
  { id: "business", label: "Business & Finance" },
  { id: "science", label: "Science" },
  { id: "health", label: "Health" },
  { id: "sports", label: "Sports" },
  { id: "environment", label: "Environment" },
  { id: "entertainment", label: "Entertainment" },
  { id: "canada", label: "Canada" },
  { id: "palestine", label: "Palestine & Israel" },
];

type ViewMode = "comfy" | "compact";

function NewsApp({uid}: {uid: string}) {
  const preferenceKey = `briefly:happy:${uid}`;
  const [historyOnly, setHistoryOnly] = useState(false);
  const [hideRead, setHideRead] = useState(false);
  const [readUrls, setReadUrls] = useState<string[]>(()=>{try {const v=JSON.parse(localStorage.getItem(`briefly:read:${uid}`)||"[]");return Array.isArray(v)?v.filter(x=>typeof x==="string"):[];}catch{return [];}});
  const markRead = (url:string) => setReadUrls(old=>[url,...old.filter(x=>x!==url)].slice(0,500));
  useEffect(()=>{localStorage.setItem(`briefly:read:${uid}`,JSON.stringify(readUrls));},[uid,readUrls]);
  const [perspectives, setPerspectives] = useState(false);
  const [followed, setFollowed] = useState(() => localStorage.getItem(`briefly:follow:${uid}`) || "");
  const [followingOnly, setFollowingOnly] = useState(false);
  const [briefing, setBriefing] = useState(false);
  const [newOnly, setNewOnly] = useState(false);
  const [previousVisit] = useState(() => Number(localStorage.getItem(`briefly:visit:${uid}`) || 0));
  useEffect(() => { localStorage.setItem(`briefly:visit:${uid}`, String(Date.now())); }, [uid]);
  const [happy, setHappy] = useState(() => localStorage.getItem(preferenceKey) === "true");
  const [muted, setMuted] = useState(() => localStorage.getItem(`briefly:mute:${uid}`) || "");
  const [selectedTopic, setSelectedTopic] = useState<Topic>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [bookmarks, setBookmarks] = useState<NewsArticle[]>([]);
  const [bookmarksLoaded, setBookmarksLoaded] = useState(false);
  const [savingBookmarks, setSavingBookmarks] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sourceGroup, setSourceGroup] = useState<SourceGroup>("all");
  const [hidePaywalled, setHidePaywalled] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("comfy");
  const [themeMode, setThemeMode] = useState<ThemeMode>("dark");
  const [pinnedSources, setPinnedSources] = useState<string[]>([]);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [newPresetName, setNewPresetName] = useState("");
  const [showPresetInput, setShowPresetInput] = useState(false);

  const cache = useRef<Record<string, {articles: NewsArticle[]; time: number}>>({});
  const request = useRef<AbortController | null>(null);

  const theme = themes[themeMode];
  const isDark = themeMode === "dark";

  const isBookmarked = (a: NewsArticle) =>
    bookmarks.some((b) => b.url === a.url);

  const isPinned = (a: NewsArticle) =>
    pinnedSources.some((d) => getDomainFromUrl(a.url) === d);

  const applyFilters = (raw: NewsArticle[]): NewsArticle[] => {
    let filtered = [...raw];
    if (happy) filtered = filtered.filter(isHappyNews);
    const terms = muted.toLowerCase().split(",").map(t => t.trim()).filter(Boolean);
    filtered = filtered.filter(a => !terms.some(t => `${a.title} ${a.description || ""} ${a.source}`.toLowerCase().includes(t)));

    if (sourceGroup === "big") {
      filtered = filtered.filter((a) =>
        matchesDomain(a.url, BIG_OUTLET_DOMAINS)
      );
    } else if (sourceGroup === "independent") {
      filtered = filtered.filter((a) =>
        matchesDomain(a.url, INDEPENDENT_DOMAINS)
      );
    }

    if (hidePaywalled) {
      filtered = filtered.filter((a) => !a.isPaywalled);
    }

    const pinned = filtered.filter((a) => isPinned(a));
    const rest = filtered.filter((a) => !isPinned(a));
    return [...pinned, ...rest];
  };

  const filteredArticles = applyFilters(articles).filter(a => (!newOnly || Date.parse(a.publishedAt) > previousVisit) && (historyOnly ? readUrls.includes(a.url) : (!hideRead || !readUrls.includes(a.url))));
  const followedTerms = followed.toLowerCase().split(",").map(t=>t.trim()).filter(Boolean);
  const matching = followingOnly ? filteredArticles.filter(a=>followedTerms.some(t=> (a.title+" "+(a.description||"")).toLowerCase().includes(t))) : filteredArticles;
  const displayedArticles = briefing ? diverseBriefing(matching,15) : matching;
  const storyGroups = perspectives ? groupStories(displayedArticles).filter(g=>g.length>1) : [];

  const toggleBookmark = async (article: NewsArticle) => {
    if (!bookmarksLoaded || savingBookmarks) return;
    const next = isBookmarked(article)
      ? bookmarks.filter((b) => b.url !== article.url)
      : [...bookmarks, article];
    setBookmarks(next);
    try {
      setSavingBookmarks(true);
      await saveBookmarks(next);
    } catch (e) {
      setBookmarks(bookmarks);
      setError("Could not save bookmark. Please retry.");
      console.error("Failed to save bookmarks", e);
    } finally {
      setSavingBookmarks(false);
    }
  };

  const togglePin = async (url: string) => {
    if (!bookmarksLoaded) return;
    const domain = getDomainFromUrl(url);
    if (!domain) return;
    const next = pinnedSources.includes(domain)
      ? pinnedSources.filter((d) => d !== domain)
      : [...pinnedSources, domain];
    setPinnedSources(next);
    try {
      await savePinnedSources(next);
    } catch (e) {
      console.error("Failed to save pinned sources", e);
    }
  };

  const loadNews = async (forceRefresh = false, topic = selectedTopic, term = searchTerm) => {
    const cacheKey = `${topic}__${term}`;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const cached = cache.current[cacheKey];
    if (!forceRefresh && cached && Date.now() - cached.time < 300000) {
      setError(null);
      setLoading(false);
      setArticles(cached.articles);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const feeds = await Promise.allSettled([
        (import.meta.env.DEV || import.meta.env.VITE_ENABLE_NEWSAPI === "true")
          ? fetchNews({topic, searchTerm: term, signal: controller.signal})
          : Promise.resolve([] as NewsArticle[]),
        fetchRss(topic, term, controller.signal),
      ]);
      if (controller.signal.aborted) return;
      if (feeds[1].status === "rejected" && (feeds[0].status === "rejected" || !feeds[0].value.length)) throw feeds[1].reason;
      if (feeds[0].status === "rejected" && (feeds[1].status === "rejected" || !feeds[1].value.length)) throw feeds[0].reason;
      if (!import.meta.env.VITE_RSS_PROXY_BASE && !import.meta.env.DEV && import.meta.env.VITE_ENABLE_NEWSAPI !== "true") throw new Error("No production news provider configured");
      const merged = new Map<string, NewsArticle>();
      for (const feed of feeds) if (feed.status === "fulfilled") for (const article of feed.value) if (!merged.has(article.url)) merged.set(article.url, article);
      const result = [...merged.values()].sort((a,b) => (Date.parse(b.publishedAt)||0)-(Date.parse(a.publishedAt)||0));
      if (controller.signal.aborted) return;
      cache.current[cacheKey] = {articles: result, time: Date.now()};
      setArticles(result);
    } catch (e) {
      if (controller.signal.aborted) return;
      console.error(e);
      setError("Failed to load news. Please try again.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  const applyPreset = (preset: Preset) => {
    setSelectedTopic(preset.topic as Topic);
    setSearchTerm(preset.searchTerm);
    if (preset.topic === selectedTopic) void loadNews(true, preset.topic as Topic, preset.searchTerm);
  };

  const saveCurrentAsPreset = async () => {
    if (!bookmarksLoaded || !newPresetName.trim()) return;
    const preset: Preset = {
      id: `${Date.now()}`,
      name: newPresetName.trim(),
      topic: selectedTopic,
      searchTerm,
    };
    const next = [...presets, preset];
    setPresets(next);
    setNewPresetName("");
    setShowPresetInput(false);
    try {
      await savePresets(next);
    } catch (e) {
      console.error("Failed to save presets", e);
    }
  };

  const deletePreset = async (id: string) => {
    if (!bookmarksLoaded) return;
    const next = presets.filter((p) => p.id !== id);
    setPresets(next);
    try {
      await savePresets(next);
    } catch (e) {
      console.error("Failed to delete preset", e);
    }
  };

  useEffect(() => {
    Promise.all([loadBookmarks(), loadPresets(), loadPinnedSources()])
      .then(([bm, pr, ps]) => {
        setBookmarks(bm);
        setPresets(pr);
        setPinnedSources(ps);
        setBookmarksLoaded(true);
      })
      .catch((e) => {
        console.error("Error loading saved data", e);
        setError("Could not load saved items. Reload before saving.");
      });
  }, []);

  useEffect(() => {
    loadNews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTopic]);

  const btn = (
    active: boolean,
    options?: { subtle?: boolean }
  ): React.CSSProperties => ({
    display: "inline-block",
    padding: "5px 12px",
    borderRadius: "999px",
    border: active
      ? `1px solid ${isDark ? "#60a5fa" : theme.primary}`
      : `1px solid ${isDark ? "#374151" : theme.cardBorder}`,
    background: active
      ? isDark
        ? "linear-gradient(to right, #1d4ed8, #3b82f6)"
        : theme.primary
      : options?.subtle
      ? "transparent"
      : isDark
      ? "#111827"
      : "#ffffff",
    color: active ? "#f9fafb" : theme.textMain,
    fontSize: "12px",
    cursor: "pointer",
    marginRight: "6px",
    boxShadow: active ? "0 4px 12px rgba(37,99,235,0.45)" : "none",
    transition:
      "background 120ms ease, border-color 120ms ease, box-shadow 120ms ease, color 120ms ease",
  });

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div
      className={layout.appRoot}
      style={{
        background: theme.background,
        color: theme.textMain,
      }}
    >
      <Header
        themeMode={themeMode}
        viewMode={viewMode}
        savingBookmarks={savingBookmarks}
        onToggleTheme={() =>
          setThemeMode((prev) => (prev === "dark" ? "light" : "dark"))
        }
        onToggleViewMode={() =>
          setViewMode((prev) => (prev === "compact" ? "comfy" : "compact"))
        }
        onRefresh={() => loadNews(true)}
        onJumpToPinned={() => scrollToSection("pinned-section")}
        onJumpToBookmarks={() => scrollToSection("bookmarks-section")}
        btn={btn}
      />

      <div className={layout.shell}>
        {/* Main */}
        <main
          className={layout.main}
          style={{
            borderRight: `1px solid ${theme.cardBorder}`,
          }}
        >
          <ControlsBar
            themeMode={themeMode}
            topics={topics}
            selectedTopic={selectedTopic}
            onSelectTopic={setSelectedTopic}
            searchTerm={searchTerm}
            onSearchTermChange={setSearchTerm}
            onSearch={() => loadNews(true)}
            presets={presets}
            showPresetInput={showPresetInput}
            newPresetName={newPresetName}
            onPresetNameChange={setNewPresetName}
            onTogglePresetInput={() => setShowPresetInput((v) => !v)}
            onSavePreset={saveCurrentAsPreset}
            onApplyPreset={applyPreset}
            onDeletePreset={deletePreset}
            sourceGroup={sourceGroup}
            hidePaywalled={hidePaywalled}
            onChangeSourceGroup={setSourceGroup}
            onToggleHidePaywalled={setHidePaywalled}
            btn={btn}
          />

          <div style={{display:"flex", flexWrap:"wrap", gap:8, margin:"12px 0", alignItems:"center"}}>
            <button style={btn(happy)} aria-pressed={happy} onClick={() => {localStorage.setItem(preferenceKey, String(!happy)); setHappy(!happy);}}>☀ Happy News</button>
            <button style={btn(briefing)} aria-pressed={briefing} onClick={() => setBriefing(!briefing)}>Quick catch-up</button>
            <button style={btn(newOnly)} aria-pressed={newOnly} onClick={() => setNewOnly(!newOnly)}>What’s New</button>
            {briefing && <small>Up to 15 headlines, prioritizing publisher diversity within your current filters.</small>}
            <button style={btn(false)} onClick={()=>{if(window.confirm("Clear your local reading history?"))setReadUrls([]);}}>Clear history</button>
            <button style={btn(historyOnly)} aria-pressed={historyOnly} onClick={()=>setHistoryOnly(!historyOnly)}>Read history (current feed)</button>
            <button style={btn(hideRead)} aria-pressed={hideRead} onClick={()=>setHideRead(!hideRead)}>Hide read</button>
            <button style={btn(perspectives)} aria-pressed={perspectives} onClick={()=>setPerspectives(!perspectives)}>Related coverage</button>
            <button style={btn(followingOnly)} aria-pressed={followingOnly} onClick={()=>setFollowingOnly(!followingOnly)}>Following</button>
            <label>Follow keywords <input value={followed} onChange={e=>{setFollowed(e.target.value);localStorage.setItem(`briefly:follow:${uid}`,e.target.value);}} placeholder="Comma-separated" /></label>
            <label>Mute keywords <input value={muted} placeholder="Comma-separated" onChange={e => {setMuted(e.target.value); localStorage.setItem(`briefly:mute:${uid}`, e.target.value);}} /></label>
            {happy && <small>Rule-based positive news filter; may miss stories.</small>}
          </div>
          {historyOnly && <section><h2>Recently opened links</h2>{readUrls.slice(0,50).map(url=><p key={url}><a href={url} target="_blank" rel="noreferrer">{url}</a></p>)}</section>}
          {perspectives && <section aria-label="Related coverage"><h2>Potentially related stories</h2><p>Headline similarity only; not independent corroboration.</p>{storyGroups.length===0 && <p>No matching groups in this feed.</p>}{storyGroups.map(g=><details key={g[0].url}><summary>{g[0].title} ({g.length} articles)</summary>{g.map(a=><p key={a.url}><a href={a.url} target="_blank" rel="noreferrer">{a.title}</a> — {a.source}</p>)}</details>)}</section>}
          <div onClickCapture={e=>{const target=e.target as HTMLElement;const link=target.closest("a[href]") as HTMLAnchorElement|null;if(target.closest("button, img"))return; const url=link?.getAttribute("href") || target.closest("[data-article-url]")?.getAttribute("data-article-url");if(url && displayedArticles.some(a=>a.url===url))markRead(url);}}>
          <ArticleList
            articles={displayedArticles}
            loading={loading}
            error={error}
            viewMode={viewMode}
            themeMode={themeMode}
            isPinned={isPinned}
            isBookmarked={isBookmarked}
            onToggleBookmark={toggleBookmark}
            onTogglePin={togglePin}
          />
          </div>
        </main>

        {/* Sidebar */}
        <aside
          className={layout.sidebar}
          style={{
            borderLeft: `1px solid ${theme.cardBorder}`,
            background: isDark ? "#020617f5" : "#f9fafb",
          }}
        >

{/* Optional: small label on mobile */}
  <div
    style={{
      fontSize: "11px",
      textTransform: "uppercase",
      letterSpacing: "0.08em",
      marginBottom: "6px",
      color: theme.textSub,
      display: "block",
    }}
  >
    Saved items
  </div>

          {/* Pinned sources */}
          <section id="pinned-section">
            <h2
              style={{
                fontSize: "14px",
                margin: "0 0 6px 0",
                color: theme.textMain,
              }}
            >
              Pinned Sources
            </h2>
            <p
              style={{
                fontSize: "12px",
                color: theme.textSub,
                margin: "0 0 8px 0",
              }}
            >
              Click “Pin” on any article to float that source to the top.
            </p>
            <div style={{ marginBottom: "16px" }}>
              {pinnedSources.length === 0 ? (
                <div style={{ fontSize: "12px", color: theme.textSub }}>
                  No pinned sources yet.
                </div>
              ) : (
                pinnedSources.map((domain) => (
                  <div
                    key={domain}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "4px 0",
                      fontSize: "12px",
                      borderBottom: `1px solid ${theme.cardBorder}`,
                    }}
                  >
                    <span>{domain}</span>
                    <button
                      onClick={async () => {
                        if (!bookmarksLoaded) return;
                        const next = pinnedSources.filter(
                          (d) => d !== domain
                        );
                        setPinnedSources(next);
                        try {
                          await savePinnedSources(next);
                        } catch (e) {
                          console.error(e);
                        }
                      }}
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: theme.textSub,
                        fontSize: "13px",
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Bookmarks */}
          <section id="bookmarks-section">
            <h2
              style={{
                fontSize: "14px",
                margin: "0 0 6px 0",
                color: theme.textMain,
              }}
            >
              Bookmarks
            </h2>
            <p
              style={{
                fontSize: "12px",
                color: theme.textSub,
                margin: "0 0 8px 0",
              }}
            >
              Synced across devices via Firebase.
            </p>
            {!bookmarksLoaded && (
              <div style={{ fontSize: "12px", color: theme.textSub }}>
                Loading bookmarks…
              </div>
            )}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              {bookmarksLoaded && bookmarks.length === 0 && (
                <div style={{ fontSize: "12px", color: theme.textSub }}>
                  No bookmarks yet. Click ★ on any article.
                </div>
              )}
              {bookmarks.map((article) => (
                <div
                  key={article.id}
                  style={{
                    borderRadius: "8px",
                    border: `1px solid ${theme.cardBorder}`,
                    padding: "8px 10px",
                    fontSize: "12px",
                    background: isDark ? "#020617" : "#ffffff",
                    boxShadow: "0 4px 12px rgba(15,23,42,0.12)",
                  }}
                >
                  <div
                    style={{
                      fontWeight: 500,
                      marginBottom: "2px",
                      color: theme.textMain,
                    }}
                  >
                    {article.title}
                  </div>
                  <div
                    style={{
                      color: theme.textSub,
                      marginBottom: "4px",
                    }}
                  >
                    {article.source}
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <a
                      href={article.url}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        fontSize: "12px",
                        color: theme.primary,
                        textDecoration: "none",
                      }}
                    >
                      Open
                    </a>
                    <button
                      onClick={() => toggleBookmark(article)}
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: "#f87171",
                        fontSize: "12px",
                        padding: 0,
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
          <FamilyList bookmarks={bookmarks} />
        </aside>
      </div>
    </div>
  );
}

export default function App() { return <AuthGate>{uid => <NewsApp key={uid} uid={uid} />}</AuthGate>; }
