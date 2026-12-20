import { useState } from "react";
import { topics, label } from "../../shared/news";
import { type Profile, toggle } from "../services/reader";
import type { Update } from "./StoryCard";
export function Settings({
  p,
  update,
  now,
  languages,
}: {
  p: Profile;
  update: Update;
  now: number;
  languages: string[];
}) {
  const [phrase, setPhrase] = useState("");
  return (
    <section>
      <h1>Reading preferences</h1>
      <p>
        Filters use simple headline rules. Happy News and graphic content
        filters can miss or misclassify stories. Correct Happy picks in reading
        options.
      </p>
      <div className="row">
        {(
          [
            "dark",
            "compact",
            "graphic",
            "paywalls",
            "hideRead",
            "alerts",
          ] as const
        ).map((k, i) => (
          <button
            key={k}
            aria-pressed={p[k]}
            onClick={() =>
              k === "compact"
                ? update({
                    compact: !p.compact,
                    view: p.compact ? "Magazine" : "Compact",
                  })
                : update({ [k]: !p[k] })
            }
          >
            {
              [
                "Dark theme",
                "Compact cards",
                "Hide graphic headlines",
                "Hide likely paywalls",
                "Hide read",
                "In-app interest alerts",
              ][i]
            }
          </button>
        ))}
      </div>
      <h2>Interests</h2>
      <div className="row">
        {topics.slice(2).map((t) => (
          <button
            key={t}
            aria-pressed={p.interests.includes(t)}
            onClick={() => update({ interests: toggle(p.interests, t) })}
          >
            {label(t)}
          </button>
        ))}
      </div>
      <div className="fields">
        {(["follow", "mute", "local"] as const).map((k, i) => (
          <label key={k}>
            {["Follow keywords", "Mute keywords", "Local places"][i]}
            <input
              placeholder="Separate with commas"
              maxLength={300}
              value={p[k]}
              onChange={(e) => update({ [k]: e.target.value })}
            />
          </label>
        ))}
        <label>
          Language
          <select
            value={p.language}
            onChange={(e) => update({ language: e.target.value })}
          >
            <option value="">All languages</option>
            {languages.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Daily reading goal (0 disables)
          <input
            type="number"
            min="0"
            max="100"
            value={p.goal}
            onChange={(e) =>
              update({
                goal: Math.max(0, Math.min(100, Math.trunc(+e.target.value))),
              })
            }
          />
        </label>
      </div>
      <h2>Temporary keyword mutes</h2>
      <div className="row">
        <input
          aria-label="Pause keyword"
          placeholder="Topic, person or place"
          value={phrase}
          maxLength={60}
          onChange={(e) => setPhrase(e.target.value)}
        />
        {[1, 7].map((d) => (
          <button
            key={d}
            disabled={!phrase.trim()}
            onClick={() => {
              update({
                quiet: { ...p.quiet, [phrase.trim()]: now + d * 86400000 },
              });
              setPhrase("");
            }}
          >
            Mute {d === 1 ? "24 hours" : "7 days"}
          </button>
        ))}
      </div>
      {Object.entries(p.quiet)
        .filter(([, until]) => until > now)
        .map(([word]) => (
          <button
            key={word}
            onClick={() => update({ quiet: { ...p.quiet, [word]: 0 } })}
          >
            Resume {word}
          </button>
        ))}
      <h2>Briefing mix</h2>
      <p>
        Targets when enough stories match · {100 - p.preference - p.discovery}%
        general
      </p>
      <label>
        Interests {p.preference}%
        <input
          type="range"
          step="10"
          max={100 - p.discovery}
          value={p.preference}
          onChange={(e) => update({ preference: +e.target.value })}
        />
      </label>
      <label>
        Discovery {p.discovery}%
        <input
          type="range"
          step="10"
          max={100 - p.preference}
          value={p.discovery}
          onChange={(e) => update({ discovery: +e.target.value })}
        />
      </label>
      <h2>Manage publishers</h2>
      {(["pins", "publishers", "blocked"] as const).map((k, i) => (
        <div key={k}>
          {["Pinned", "Followed", "Muted"][i]} · {p[k].length}{" "}
          {p[k].map((s) => (
            <button key={s} onClick={() => update({ [k]: toggle(p[k], s) })}>
              Remove {s}
            </button>
          ))}
        </div>
      ))}
      {Object.entries(p.snooze)
        .filter(([, until]) => until > now)
        .map(([s]) => (
          <button
            key={s}
            onClick={() => update({ snooze: { ...p.snooze, [s]: 0 } })}
          >
            Resume {s}
          </button>
        ))}
    </section>
  );
}
