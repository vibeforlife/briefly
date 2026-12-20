import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  Headphones,
  LayoutGrid,
  List,
  PanelsTopLeft,
  Square,
} from "lucide-react";
import { type Article } from "../../shared/news";
import { toggle, type Profile } from "../services/reader";
import { markets, marketName, type Filters } from "../services/desk";
import type { Update } from "./StoryCard";

type Personal = { p: Profile; update: Update };
export function Views({ p, update }: Personal) {
  return (
    <div className="views" aria-label="Layout">
      {(["Magazine", "Grid", "Compact"] as const).map((view, i) => {
        const Icon = [PanelsTopLeft, LayoutGrid, List][i];
        return (
          <button
            key={view}
            title={view}
            aria-label={view}
            aria-pressed={(p.compact ? "Compact" : p.view) === view}
            onClick={() => update({ compact: view === "Compact", view })}
          >
            <Icon size={17} />
          </button>
        );
      })}
    </div>
  );
}
export function Customize({ p, update }: Personal) {
  const move = (i: number, d: number) => {
    const next = [...p.desks];
    next.splice(i + d, 0, ...next.splice(i, 1));
    update({ desks: next });
  };
  return (
    <section className="custom">
      <h2>Make it yours</h2>
      <div className="row">
        <Views p={p} update={update} />
        <button
          aria-pressed={p.dense}
          onClick={() => update({ dense: !p.dense })}
        >
          Tighter spacing
        </button>
        <button
          aria-pressed={p.continuous}
          onClick={() => update({ continuous: !p.continuous })}
        >
          Load as I scroll
        </button>
      </div>
      <label>
        Headline size · {p.font}%
        <input
          type="range"
          min="85"
          max="140"
          step="5"
          value={p.font}
          onChange={(e) => update({ font: +e.target.value })}
        />
      </label>
      <h2>Magazine sections</h2>
      <p>
        Choose and arrange sections for Latest. Sections without matching
        stories stay hidden.
      </p>
      {p.desks.map((name, i) => (
        <div className="arrange" key={name}>
          <label>
            <input
              type="checkbox"
              checked={!p.hidden.includes(name)}
              onChange={() => update({ hidden: toggle(p.hidden, name) })}
            />
            {name}
          </label>
          <button
            aria-label={"Move " + name + " up"}
            disabled={!i}
            onClick={() => move(i, -1)}
          >
            <ArrowUp size={16} />
          </button>
          <button
            aria-label={"Move " + name + " down"}
            disabled={i === p.desks.length - 1}
            onClick={() => move(i, 1)}
          >
            <ArrowDown size={16} />
          </button>
        </div>
      ))}
    </section>
  );
}
export function Advanced({
  items,
  filters: f,
  set,
}: {
  items: Article[];
  filters: Filters;
  set: (f: Filters) => void;
}) {
  const opts = (
    key: Exclude<keyof Filters, "photos" | "exclude" | "date">,
    name: string,
    list: (string | null | undefined)[],
  ) => (
    <label>
      {name}
      <select
        value={f[key]}
        onChange={(e) => set({ ...f, [key]: e.target.value })}
      >
        <option value="">Any</option>
        {[...new Set([...list, f[key]])].sort().map(
          (x) =>
            x && (
              <option key={x} value={x}>
                {key === "age"
                  ? x + " hours"
                  : key === "country"
                    ? marketName(x)
                    : x}
              </option>
            ),
        )}
      </select>
    </label>
  );
  return (
    <div className="advanced">
      {opts(
        "country",
        "Publisher country",
        items.map((a) => markets.get(a.source)),
      )}
      {opts(
        "region",
        "Source region",
        items.map((a) => a.region),
      )}
      {opts(
        "kind",
        "Publisher type",
        items.map((a) => a.kind),
      )}
      {opts("age", "Published within", ["6", "24", "48", "168"])}
      {opts("state", "Reading status", ["Read", "Unread"])}
      {opts("access", "Access estimate", [
        "Likely paywall",
        "No known paywall",
      ])}
      <label>
        Date (UTC)
        <input
          type="date"
          value={f.date}
          onChange={(e) => set({ ...f, date: e.target.value })}
        />
      </label>
      <label>
        Exclude words
        <input
          placeholder="Separate with commas"
          maxLength={160}
          value={f.exclude}
          onChange={(e) => set({ ...f, exclude: e.target.value })}
        />
      </label>
      <button
        aria-pressed={f.photos}
        onClick={() => set({ ...f, photos: !f.photos })}
      >
        With photos
      </button>
    </div>
  );
}
export function Organize({
  items,
  p,
  update,
  folder,
  setFolder,
}: Personal & {
  items: Article[];
  folder: string;
  setFolder: (s: string) => void;
}) {
  const [name, rename] = useState("");
  const [chosen, select] = useState<string[]>([]);
  const selected = items.filter((a) => chosen.includes(a.url));
  const folders = new Set(p.saved.map((a) => p.folders[a.url]).filter(Boolean));
  return (
    <details className="organize">
      <summary>Organize bookmarks · {folders.size} folders</summary>
      <div className="row">
        <select
          aria-label="Bookmark folder"
          value={folder}
          onChange={(e) => setFolder(e.target.value)}
        >
          <option value="">All folders</option>
          {[...folders].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
        <button onClick={() => select(items.map((a) => a.url))}>
          Select visible
        </button>
        <button onClick={() => select([])}>Clear selection</button>
        <input
          aria-label="Destination folder"
          placeholder="Folder name"
          value={name}
          maxLength={50}
          onChange={(e) => rename(e.target.value)}
        />
        <button
          disabled={!selected.length || !name.trim()}
          onClick={() => {
            update({
              folders: {
                ...p.folders,
                ...Object.fromEntries(
                  selected.map((a) => [a.url, name.trim()]),
                ),
              },
            });
            select([]);
            setFolder("");
            rename("");
          }}
        >
          Move {selected.length}
        </button>
        <button
          disabled={!selected.length}
          onClick={() => {
            if (
              confirm(
                "Remove " +
                  selected.length +
                  " bookmarks? Notes will be preserved.",
              )
            ) {
              update({ saved: p.saved.filter((a) => !selected.includes(a)) });
              select([]);
              setFolder("");
            }
          }}
        >
          Remove selected
        </button>
      </div>
      <div className="chooser">
        {items.map((a) => (
          <label key={a.url}>
            <input
              type="checkbox"
              checked={chosen.includes(a.url)}
              onChange={() => select(toggle(chosen, a.url))}
            />
            {a.title}
          </label>
        ))}
      </div>
    </details>
  );
}
export function BriefTools({
  p,
  update,
  items,
}: Personal & { items: Article[] }) {
  const count = items.filter((a) =>
    p.history.some((v) => v.article.url === a.url),
  ).length;
  const [speaking, say] = useState(false);
  const [status, setStatus] = useState("");
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  function listen() {
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      say(false);
      return;
    }
    const voice = synth
      ?.getVoices()
      .find((v) => v.localService && v.lang.startsWith("en"));
    if (!voice) {
      setStatus("No local English voice available on this device.");
      return;
    }
    say(true);
    setStatus("");
    items.forEach((a, i) => {
      const u = new SpeechSynthesisUtterance(a.source + ". " + a.title);
      u.voice = voice;
      u.onend = () => {
        if (i === items.length - 1) say(false);
      };
      u.onerror = () => say(false);
      synth.speak(u);
    });
  }
  return (
    <div className="row briefingbar">
      <select
        aria-label="Briefing edition"
        value={p.session}
        onChange={(e) =>
          update({ session: e.target.value as Profile["session"] })
        }
      >
        <option>Auto</option>
        <option>Morning</option>
        <option>Evening</option>
      </select>
      <progress
        aria-label="Briefing progress"
        value={count}
        max={items.length || 1}
      />
      {count} of {items.length} read
      <button onClick={listen} disabled={!items.length}>
        {speaking ? <Square size={16} /> : <Headphones size={16} />}
        {speaking ? "Stop" : "Listen to headlines"}
      </button>
      {status}
    </div>
  );
}
export function More({
  automatic,
  load,
}: {
  automatic: boolean;
  load: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!automatic || !ref.current || !("IntersectionObserver" in window))
      return;
    const observer = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          observer.disconnect();
          load();
        }
      },
      { rootMargin: "320px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [automatic, load]);
  return (
    <button className="load" ref={ref} onClick={load}>
      Show more stories
    </button>
  );
}
