import { useState } from "react";
import { label, time, type Article } from "../../shared/news";
import { registry } from "../../shared/registry";
import {
  groupStories,
  leading,
  movements,
  breadth,
  day,
} from "../services/edition";

export function Highlights({
  items,
  groups,
  now,
}: {
  items: Article[];
  groups: Map<string, Article[]>;
  now: number;
}) {
  const top = leading(items, groups, now);
  if (!top.length) return null;
  return (
    <aside className="highlights">
      <div className="sectionline">
        Top stories <small>By coverage</small>
      </div>
      {top.map((a, i) => (
        <div className="pick" key={a.url}>
          <b>0{i + 1}</b>
          <div>
            <a href={a.url} target="_blank" rel="noreferrer">
              {a.title}
            </a>
            <small>
              {a.source}
              {breadth(a, groups) > 1
                ? " · " + breadth(a, groups) + " sources"
                : ""}
            </small>
          </div>
        </div>
      ))}
    </aside>
  );
}

const markets = new Map(registry.map((r) => [r.name, r.country]));
markets.set("NASA", "US");
export function Radar({
  articles,
  now,
  open,
}: {
  articles: Article[];
  now: number;
  open: (topic: string) => void;
}) {
  const [country, setCountry] = useState("");
  const items = articles.filter(
    (a) => !country || markets.get(a.source) === country,
  );
  const recent = items.filter((a) => time(a) > now - day);
  const groups = groupStories(recent);
  const trends = movements(items, now);
  const peak = Math.max(1, ...trends.map((t) => t.count));
  const leaders = leading(recent, groups, now);
  const singles = recent.filter(
    (a) => groups.get(a.url)?.length === 0 && !leaders.includes(a),
  );
  return (
    <>
      <h1>News Radar</h1>
      <div className="row">
        <select
          aria-label="Publisher market"
          value={country}
          onChange={(e) => setCountry(e.target.value)}
        >
          <option value="">All publisher markets</option>
          {[...new Set(articles.map((a) => markets.get(a.source)))]
            .sort()
            .map((c) => c && <option key={c}>{c}</option>)}
        </select>
        <span>
          {recent.length} articles · {new Set(recent.map((a) => a.source)).size}{" "}
          publishers · past 24 hours
        </span>
      </div>
      <p className="meta">
        Based on dated headlines in this edition. Changes compare the preceding
        24 hours. Markets describe publishers, not event locations.
      </p>
      <div className="radarGrid">
        <section>
          <h2>Topic changes</h2>
          {trends.map((t) => (
            <button
              key={t.topic}
              className="trend"
              onClick={() => open(t.topic)}
            >
              {label(t.topic)}
              <span>
                <i style={{ width: (100 * t.count) / peak + "%" }} />
              </span>
              <b>{t.count}</b>
              <small>
                {t.change > 0 ? "+" : ""}
                {t.change}
              </small>
            </button>
          ))}
          {!recent.length && "No recent dated headlines."}
        </section>
        <div>
          <Highlights items={recent} groups={groups} now={now} />
          <section>
            <h2>Outside the spotlight</h2>
            <p>One matching publisher in this edition.</p>
            {singles.slice(0, 6).map((a) => (
              <p key={a.url}>
                <a href={a.url} target="_blank" rel="noreferrer">
                  {a.title}
                </a>{" "}
                · {a.source}
              </p>
            ))}
          </section>
        </div>
      </div>
    </>
  );
}
