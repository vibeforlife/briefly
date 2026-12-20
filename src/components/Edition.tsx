import { AtlasTools } from "./Paper";
import type { Profile } from "../services/reader";
import type { Update } from "./StoryCard";
import { useState } from "react";
import { label, time, type Article } from "../../shared/news";
import { markets, daysBack, marketName } from "../services/desk";
import shapes from "../data/markets.json";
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

export function Radar({
  p,
  update,
  find,
  articles,
  now,
  open,
}: {
  p: Profile;
  update: Update;
  find: (q: string) => void;
  articles: Article[];
  now: number;
  open: (topic: string, country: string) => void;
}) {
  const [country, setCountry] = useState("");
  const items = articles.filter(
    (a) => !country || markets.get(a.source) === country,
  );
  const totals = new Map<string, number>();
  for (const item of articles) {
    const code = markets.get(item.source);
    if (code) totals.set(code, (totals.get(code) || 0) + 1);
  }
  const history = daysBack(items, now);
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
          {[...new Set(articles.map((a) => markets.get(a.source)))].sort().map(
            (c) =>
              c && (
                <option key={c} value={c}>
                  {marketName(c)}
                </option>
              ),
          )}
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
      <section className="atlas">
        <div>
          <h2>
            {country ? marketName(country) : "Explore by publisher market"}
          </h2>
          <svg viewBox="0 0 860 425" aria-label="Publisher markets">
            <g>
              {shapes.map((shape) => {
                const n = totals.get(shape.code) || 0;
                return (
                  <path
                    key={shape.title}
                    d={shape.path}
                    className={
                      country === shape.code && country
                        ? "selected"
                        : n
                          ? "populated"
                          : ""
                    }
                    onClick={() =>
                      n && setCountry(country === shape.code ? "" : shape.code)
                    }
                  >
                    <title>
                      {shape.title} · {n} articles
                    </title>
                  </path>
                );
              })}
            </g>
          </svg>
        </div>
        <div>
          <h2>Last seven days</h2>
          <p>Dated stories in the current sample, oldest first</p>
          <div className="history-bars">
            {history.map((n, i) => (
              <span key={i}>
                {n}
                <i
                  style={{ height: (100 * n) / Math.max(1, ...history) + "px" }}
                />
                <small>
                  {new Date(now - (6 - i) * day).toLocaleDateString(undefined, {
                    weekday: "short",
                  })}
                </small>
              </span>
            ))}
          </div>
          <button onClick={() => open("all", country)}>
            Browse {country ? marketName(country) : "all markets"}
          </button>
        </div>
      </section>
      <AtlasTools {...{ p, update, country, items, find }} />
      <div className="radarGrid">
        <section>
          <h2>Topic changes</h2>
          {trends.map((t) => (
            <button
              key={t.topic}
              className="trend"
              onClick={() => open(t.topic, country)}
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
