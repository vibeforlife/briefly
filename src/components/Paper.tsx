import { useState, useEffect, useRef } from "react";
import { type Article, label } from "../../shared/news";
import { type Profile, toggle } from "../services/reader";
import { controls, neutral, topicsToExplore } from "../services/paper";
import { day } from "../services/edition";
import { marketName, markets } from "../services/desk";
import type { Update } from "./StoryCard";
import {
  Headphones,
  SkipBack,
  SkipForward,
  Square,
  Pause,
  Play,
} from "lucide-react";
type Personal = { p: Profile; update: Update };
export function Mix({ p, update }: Personal) {
  return (
    <section>
      <h2>Your news mix</h2>
      <p>
        For you uses reading history, interests and these preferences on this
        device. Local uses your saved places or Canada by default. Publisher
        type describes reporting style, not ownership.
      </p>
      <div className="panels">
        {controls.map((name, i) => (
          <label className="tile" key={name}>
            {name}
            <input
              type="range"
              value={p.mix[i]}
              onChange={(e) =>
                update({
                  mix: p.mix.map((v, k) => (k === i ? +e.target.value : v)),
                })
              }
            />
          </label>
        ))}
      </div>
      <button onClick={() => update({ mix: [...neutral] })}>Reset mix</button>
      <button
        aria-pressed={p.uplift}
        onClick={() => update({ uplift: !p.uplift })}
      >
        Leave me smiling
      </button>
      <p>
        Swipe right to save, left to dismiss and hold a card for options. Pull
        down to refresh. Double tap the logo to return to the top. On desktop
        use J and K to move, B to bookmark and / to search.
      </p>
      {document.fullscreenEnabled && (
        <button
          onClick={() =>
            void (
              document.fullscreenElement
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen()
            ).catch(() => {})
          }
        >
          Toggle full screen
        </button>
      )}
    </section>
  );
}
export function Dashboard({
  p,
  now,
  explore,
}: {
  p: Profile;
  now: number;
  explore: () => void;
}) {
  const rows = p.history.filter((h) => h.at > now - day * 7);
  const tally = (names: string[]) => {
    const counts = new Map<string, number>();
    for (const n of names) counts.set(n, (counts.get(n) || 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]);
  };
  const pubs = tally(rows.map((h) => h.article.source)),
    subjects = tally(rows.flatMap((h) => h.article.topics)),
    countries = tally(
      rows.map((h) => markets.get(h.article.source) || "").filter(Boolean),
    );
  return (
    <details>
      <summary>Reading dashboard · Last 7 days</summary>
      <div className="panels">
        <div className="tile">
          <strong>{rows.length} stories</strong>
          {pubs.length} publishers · {countries.length} markets
          <p>{countries.map(([c]) => marketName(c)).join(" · ")}</p>
        </div>
        <div className="tile">
          <strong>Most read</strong>
          {pubs
            .slice(0, 3)
            .map(([n, c]) => n + " (" + c + ")")
            .join(" · ") || "Mark a story read to start"}
          <p>
            {subjects
              .slice(0, 4)
              .map(([n, c]) => label(n) + " (" + c + ")")
              .join(" · ")}
          </p>
        </div>
        <div className="tile">
          <strong>Daily reads</strong>
          {Array.from({ length: 7 }, (_, i) => {
            const date = new Date(now - (6 - i) * day);
            return (
              <div key={i}>
                {date.toLocaleDateString(undefined, { weekday: "short" })}{" "}
                <meter
                  min={0}
                  max={Math.max(1, rows.length)}
                  value={
                    rows.filter(
                      (h) =>
                        new Date(h.at).toDateString() === date.toDateString(),
                    ).length
                  }
                />
              </div>
            );
          })}
        </div>
      </div>
      <button onClick={explore}>Broaden my horizons</button>
    </details>
  );
}
export function AtlasTools({
  p,
  update,
  country,
  items,
  find,
}: {
  country: string;
  items: Article[];
  find: (q: string) => void;
} & Personal) {
  const terms = topicsToExplore(items);
  const name = country && marketName(country);
  return (
    <div>
      {country && (
        <div className="row">
          <button
            aria-pressed={p.watch.includes(country)}
            onClick={() => update({ watch: toggle(p.watch, country) })}
          >
            {p.watch.includes(country) ? "Watching" : "Watch"} {name}
          </button>
          <button onClick={() => find(name)}>
            Headlines mentioning {name}
          </button>
        </div>
      )}
      {p.watch.length > 0 && (
        <p>Watching · {p.watch.map(marketName).join(", ")}</p>
      )}
      {terms.length > 0 && (
        <>
          <h2>Names in the news</h2>
          <div className="bulletin">
            {terms.map(([term, s]) => (
              <button key={term} onClick={() => find(term)}>
                {term} · {s.size} publishers
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
export function Player({ items }: { items: Article[] }) {
  const synth = window.speechSynthesis;
  const [index, setIndex] = useState(-1),
    [paused, pause] = useState(false),
    [rate, speed] = useState(1),
    [voice, select] = useState(""),
    [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]),
    [minutes, timer] = useState(0),
    [status, say] = useState("");
  const current = items[index];
  const queue = useRef(items);
  useEffect(() => {
    queue.current = items;
  }, [items]);
  useEffect(() => {
    if (!synth) return;
    const load = () =>
      setVoices(
        synth
          .getVoices()
          .filter((v) => v.localService && v.lang.startsWith("en")),
      );
    load();
    synth.addEventListener("voiceschanged", load);
    return () => synth.removeEventListener("voiceschanged", load);
  }, [synth]);
  const playing = index >= 0;
  useEffect(() => {
    if (!playing || !minutes) return;
    const t = setTimeout(() => {
      setIndex(-1);
      pause(false);
    }, minutes * 60000);
    return () => clearTimeout(t);
  }, [minutes, playing]);
  const selected = voices.find((v) => v.voiceURI === voice) || voices[0];
  useEffect(() => {
    if (!synth || !current || !selected) return;
    const u = new SpeechSynthesisUtterance(
      current.source + ". " + current.title,
    );
    u.voice = selected;
    u.rate = rate;
    u.onend = () =>
      setIndex((n) => (n + 1 < queue.current.length ? n + 1 : -1));
    u.onerror = () => {
      say("Playback stopped. Check your device voice settings.");
      setIndex(-1);
    };
    synth.speak(u);
    return () => {
      u.onend = null;
      u.onerror = null;
      synth.cancel();
    };
  }, [synth, current, selected, rate, index]);
  function jump(n: number) {
    pause(false);
    setIndex(n);
    say("");
  }
  return (
    <div className="audio">
      <div className="row">
        <button
          disabled={!items.length}
          onClick={() =>
            selected
              ? jump(current ? -1 : 0)
              : say("No local English voice available on this device.")
          }
        >
          {current ? <Square size={16} /> : <Headphones size={16} />}
          {current ? "Stop" : "Listen to headlines"}
        </button>
        {current && (
          <>
            <button
              aria-label="Previous headline"
              disabled={!index}
              onClick={() => jump(index - 1)}
            >
              <SkipBack size={16} />
            </button>
            <button
              aria-label={paused ? "Resume" : "Pause"}
              onClick={() => {
                if (paused) synth.resume();
                else synth.pause();
                pause(!paused);
              }}
            >
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
            <button
              aria-label="Next headline"
              disabled={index + 1 === items.length}
              onClick={() => jump(index + 1)}
            >
              <SkipForward size={16} />
            </button>
            {index + 1}/{items.length} · {current.title}
          </>
        )}
        {status}
      </div>
      <details>
        <summary>Voice, speed and listening queue</summary>
        <div className="row">
          <select
            aria-label="Device voice"
            value={selected?.voiceURI || ""}
            onChange={(e) => {
              select(e.target.value);
              pause(false);
            }}
          >
            {voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Playback speed"
            value={rate}
            onChange={(e) => {
              speed(+e.target.value);
              pause(false);
            }}
          >
            {[0.75, 1, 1.25, 1.5, 2].map((x) => (
              <option key={x} value={x}>
                {x}×
              </option>
            ))}
          </select>
          <select
            aria-label="Sleep timer"
            value={minutes}
            onChange={(e) => timer(+e.target.value)}
          >
            {[0, 5, 10, 15, 30].map((x) => (
              <option key={x} value={x}>
                {x ? "Stop after " + x + " min" : "Timer off"}
              </option>
            ))}
          </select>
        </div>
        {items.map((a, i) => (
          <button
            key={a.url}
            disabled={!selected}
            aria-pressed={i === index}
            onClick={() => jump(i)}
          >
            {i + 1}. {a.title}
          </button>
        ))}
      </details>
    </div>
  );
}
