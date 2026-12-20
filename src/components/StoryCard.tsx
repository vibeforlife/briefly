import { markets, marketName } from "../services/desk";
import { registry } from "../../shared/registry";
import { imageUrl } from "../../shared/images";
import {
  Bookmark,
  Clock,
  CheckCircle2,
  Radio,
  ArrowUpRight,
  MoreHorizontal,
} from "lucide-react";
import { useRef, useState } from "react";
import { related } from "../services/coverage";
import { type Article, canonicalUrl, label, newest } from "../../shared/news";
import { type Profile, toggle, happy, visible } from "../services/reader";
import { isLikelyPaywalled } from "../services/paywallService";

export type Update = (patch: Partial<Profile>) => void;
function date(a: Article) {
  return a.publishedAt
    ? new Date(a.publishedAt).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "Date unavailable";
}
export function StoryCard({
  photo,
  focus,
  dismiss,
  a,
  lead,
  group,
  reason,
  p,
  update,
  feed,
  read,
  now,
}: {
  photo: boolean;
  focus?: () => void;
  dismiss?: () => void;
  a: Article;
  lead: boolean;
  group?: Article[];
  reason?: string;
  p: Profile;
  update: Update;
  feed: Article[];
  read: (a: Article) => void;
  now: number;
}) {
  const saved = p.saved.some((b) => b.url === a.url),
    later = p.later.some((b) => b.url === a.url),
    seen = p.history.some((h) => h.article.url === a.url);
  const star = (k: "saved" | "later", on: boolean) =>
    update({ [k]: on ? p[k].filter((b) => b.url !== a.url) : [a, ...p[k]] });
  const publisher = registry.find((r) => r.name === a.source);
  const others = group ?? related(a, feed).sort(newest);
  const tracked = p.stories.find((s) => s.items.some((b) => b.url === a.url));
  const timeline = [
    ...new Map(
      [...(tracked?.items || []), ...others]
        .filter((b) => b.url !== a.url && visible(b, p, now))
        .map((b) => [b.url, b]),
    ).values(),
  ].sort(newest);
  const [failed, setFailed] = useState("");
  const image =
    (photo || !p.compact) &&
    a.image &&
    a.image.url !== failed &&
    imageUrl(a.source, a.image.url)
      ? a.image
      : undefined;
  const sample = new URL(a.url).hostname.endsWith(".invalid");
  const link = (b: Article) =>
    new URL(b.url).hostname.endsWith(".invalid") ? (
      <button className="text" title="Test fixture only">
        {b.title}
      </button>
    ) : (
      <a
        href={canonicalUrl(b.url) ?? undefined}
        target="_blank"
        rel="noreferrer"
      >
        {b.title}
      </a>
    );
  const touch = useRef<{ x: number; y: number; timer: number } | null>(null);
  const options = useRef<HTMLDetailsElement>(null);
  function cancel() {
    if (touch.current) clearTimeout(touch.current.timer);
    touch.current = null;
  }
  return (
    <article
      tabIndex={-1}
      onTouchStart={(e) => {
        cancel();
        if (
          e.touches.length !== 1 ||
          (e.target as Element).closest("button,input,details,select,textarea")
        )
          return;
        const { clientX: x, clientY: y } = e.touches[0];
        touch.current = {
          x,
          y,
          timer: (e.target as Element).closest("a")
            ? 0
            : window.setTimeout(() => {
                if (options.current) options.current.open = true;
                cancel();
              }, 600),
        };
      }}
      onTouchMove={(e) => {
        const t = touch.current;
        if (!t) return;
        const b = e.touches[0];
        if (Math.abs(b.clientY - t.y) > 32) cancel();
        else if (Math.abs(b.clientX - t.x) > 10) clearTimeout(t.timer);
      }}
      onTouchCancel={cancel}
      onTouchEnd={(e) => {
        const t = touch.current;
        cancel();
        if (!t) return;
        const dx = e.changedTouches[0].clientX - t.x;
        if (dx > 70 && !saved) star("saved", false);
        if (dx < -70) dismiss?.();
      }}

      data-story={a.url}
      className={"story" + (seen ? " seen" : "") + (lead ? " lead" : "")}
    >
      <div className="story-top">
        {image && !sample && (
          <a
            className="art"
            tabIndex={-1}
            aria-hidden="true"
            href={a.url}
            target="_blank"
            rel="noreferrer"
          >
            <img
              className="cover"
              src={image.url}
              alt=""
              referrerPolicy="no-referrer"
              decoding="async"
              fetchPriority={lead ? "high" : "auto"}
              loading={lead ? "eager" : "lazy"}
              onError={() => setFailed(image.url)}
            />
          </a>
        )}
        <div className="copy">
          {reason && <small className="reason">{reason}</small>}
          <div className="meta">
            <strong>{a.source}</strong> · {date(a)}{" "}
            {a.region && " · " + a.region} {seen && " · Read"}{" "}
            {p.pins.includes(a.source) && " · Pinned"}
          </div>
          <h2>{link(a)}</h2>
          {a.byline && <p className="byline">By {a.byline}</p>}
          {a.license?.startsWith("https://creativecommons.org/") && (
            <a href={a.license} target="_blank" rel="noreferrer">
              Headline license
            </a>
          )}
          {image && (
            <details className="credit">
              <summary>Image credit</summary>
              {image.credit}{" "}
              {image.license?.startsWith("https://creativecommons.org/") && (
                <a href={image.license} rel="noreferrer" target="_blank">
                  License
                </a>
              )}
            </details>
          )}
          <div className="tags">
            {a.topics.slice(0, 2).map((t) => (
              <span key={t}>{label(t)}</span>
            ))}
            {a.kind !== "Unknown" && <span>{a.kind}</span>}
            {isLikelyPaywalled(a.url) && <span>May require subscription</span>}
            {happy(a, p) && <span>Happy pick</span>}
          </div>
          {!sample && (
            <a className="open" href={a.url} target="_blank" rel="noreferrer">
              Read at {a.source} <ArrowUpRight size={17} />
            </a>
          )}
        </div>
      </div>
      {timeline.length > 0 && (
        <details>
          <summary>
            Compare coverage ·{" "}
            {new Set([a, ...timeline].map((b) => b.source)).size} publishers ·{" "}
            {
              new Set([a, ...timeline].map((b) => b.region).filter(Boolean))
                .size
            }{" "}
            source regions
          </summary>
          <p>
            Similar headlines may describe different events or repeat one
            report. They do not confirm each other.
          </p>
          <p>
            {
              new Set([a, ...timeline].map((x) => x.syndicatedBy || x.source))
                .size
            }{" "}
            distinct source credits ·{" "}
            {Array.from(
              new Set(
                [a, ...timeline]
                  .map((b) => markets.get(b.source))
                  .filter(Boolean),
              ),
            )
              .map((c) => marketName(c!))
              .join(", ") || "Market unknown"}
          </p>
          <div className="perspectives">
            {[a, ...timeline]
              .sort((a, b) => newest(b, a))
              .map((b) => (
                <p key={b.url}>
                  <strong>
                    {markets.get(b.source)
                      ? marketName(markets.get(b.source)!)
                      : b.region}
                  </strong>{" "}
                  · {date(b)} · {b.source}{" "}
                  {b.syndicatedBy && "via " + b.syndicatedBy}{" "}
                  {["Institution", "Government agency", "Judicial"].includes(
                    b.kind,
                  ) && " · Primary source"}{" "}
                  {tracked && !tracked.seen.includes(b.url) && <b>New</b>}
                  <br />
                  {link(b)}
                </p>
              ))}
          </div>
        </details>
      )}
      <div className="row actions">
        <button
          title={saved ? "Remove bookmark" : "Bookmark"}
          aria-pressed={saved}
          onClick={() => star("saved", saved)}
        >
          <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
          <span>{saved ? "Bookmarked" : "Bookmark"}</span>
        </button>
        <button
          title="Read later"
          aria-pressed={later}
          onClick={() => star("later", later)}
        >
          <Clock size={17} />
          <span>Read later</span>
        </button>
        <button
          title={seen ? "Mark unread" : "Mark read"}
          onClick={() =>
            seen
              ? update({
                  history: p.history.filter((h) => h.article.url !== a.url),
                })
              : read(a)
          }
        >
          <CheckCircle2 size={17} />
          <span>{seen ? "Mark unread" : "Mark read"}</span>
        </button>
        <button
          title={tracked ? "Unfollow story" : "Follow story"}
          aria-pressed={!!tracked}
          onClick={() =>
            update({
              stories: tracked
                ? p.stories.filter((s) => s !== tracked)
                : [
                    {
                      seed: a,
                      items: [a, ...others].sort(newest),
                      seen: [a, ...others].map((b) => b.url),
                    },
                    ...p.stories,
                  ],
            })
          }
        >
          <Radio size={17} />
          <span>{tracked ? "Unfollow story" : "Follow story"}</span>
        </button>
      </div>
      <details className="options" ref={options}>
        <summary title="Source & reading options">
          <MoreHorizontal size={17} />
          Source &amp; reading options
        </summary>
        {focus && <button onClick={focus}>Focus on this story</button>}
        {dismiss && <button onClick={dismiss}>Dismiss for this session</button>}
        <p>
          {publisher?.country &&
            "Publisher market · " + publisher.country + " · "}
          {a.syndicatedBy
            ? "Syndicated from " + a.syndicatedBy
            : "Original reporting status unknown"}
        </p>
        <p>Adjust recommendations for {a.source}</p>
        {[-1, 0, 1].map((weight) => (
          <button
            key={weight}
            aria-pressed={(p.weights[a.source] || 0) === weight}
            onClick={() =>
              update({ weights: { ...p.weights, [a.source]: weight } })
            }
          >
            {["Less like this", "Neutral", "More like this"][weight + 1]}
          </button>
        ))}
        {a.source === "Global Voices" && (
          <a
            target="_blank"
            rel="noreferrer"
            href="https://creativecommons.org/licenses/by/3.0/"
          >
            Global Voices · CC BY 3.0 · original headline
          </a>
        )}
        <p>
          {a.source} · {a.kind} · {a.region || "Region unknown"} · {a.language}{" "}
          · {date(a)}
        </p>
        <p>
          {sample ? "Sample address" : "Original URL"} · {a.url}
        </p>
        <p>
          Provider · {a.providers.join(", ")}{" "}
          {a.syndicatedBy && " · Feed credits " + a.syndicatedBy}. Access terms
          unknown unless confirmed by the publisher.
        </p>
        {a.also?.map((url) => (
          <p key={url}>Possible duplicate · {url}</p>
        ))}
        <div className="row">
          {(["publishers", "pins", "blocked"] as const).map((key, i) => (
            <button
              key={key}
              aria-pressed={p[key].includes(a.source)}
              onClick={() => update({ [key]: toggle(p[key], a.source) })}
            >
              {["Follow publisher", "Pin publisher", "Mute publisher"][i]}
            </button>
          ))}
          <button
            onClick={() =>
              update({
                snooze: { ...p.snooze, [a.source]: Date.now() + 86400000 },
              })
            }
          >
            Snooze 24h
          </button>
          <button
            onClick={() =>
              update({ ratings: { ...p.ratings, [a.url]: !happy(a, p) } })
            }
          >
            {happy(a, p) ? "Not Happy News" : "Mark as Happy News"}
          </button>
          {window.speechSynthesis?.getVoices().some((v) => v.localService) && (
            <button
              onClick={() => {
                const voice = speechSynthesis
                  .getVoices()
                  .find((v) => v.localService);
                if (voice) {
                  const u = new SpeechSynthesisUtterance(a.title);
                  u.voice = voice;
                  speechSynthesis.cancel();
                  speechSynthesis.speak(u);
                }
              }}
            >
              Listen locally
            </button>
          )}
        </div>
        {saved && (
          <>
            <label>
              Folder
              <input
                maxLength={50}
                value={p.folders[a.url] || ""}
                onChange={(e) =>
                  update({ folders: { ...p.folders, [a.url]: e.target.value } })
                }
              />
            </label>
            <label>
              Tags
              <input
                placeholder="Separate with commas"
                maxLength={180}
                value={p.tags[a.url] || ""}
                onChange={(e) =>
                  update({ tags: { ...p.tags, [a.url]: e.target.value } })
                }
              />
            </label>
            <label>
              Private note
              <textarea
                aria-label="Private note"
                maxLength={500}
                value={p.notes[a.url] || ""}
                onChange={(e) =>
                  update({ notes: { ...p.notes, [a.url]: e.target.value } })
                }
              />
            </label>
          </>
        )}
      </details>
    </article>
  );
}
