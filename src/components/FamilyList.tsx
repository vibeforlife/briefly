import { useState, useEffect, useRef } from "react";
import { canonicalUrl, type Article } from "../../shared/news";
import { family } from "../services/familyStore";
import type { Action, Family, Entry } from "../services/family";
export function FamilyList({ uid, saved }: { uid: string; saved: Article[] }) {
  const [group, setGroup] = useState(""),
    [active, setActive] = useState(""),
    [data, set] = useState<Family>(),
    [error, warn] = useState(""),
    [invite, target] = useState(""),
    [selected, select] = useState(""),
    [note, write] = useState(""),
    [weekly, filter] = useState(false),
    [busy, wait] = useState(false);
  const seq = useRef(0);
  const run = async (
    action: Action | "create",
    id = active,
    subject = "",
    item?: Entry,
  ) => {
    const n = ++seq.current;
    wait(true);
    warn("");
    try {
      const f = await family(uid, id, action, subject, item);
      if (seq.current === n) {
        set(f);
        setGroup(id);
        setActive(id);
        write("");
        select("");
        target("");
      }
    } catch (e) {
      if (seq.current === n) {
        set(undefined);
        setActive("");
        warn(e instanceof Error ? e.message : "Unavailable");
      }
    } finally {
      if (seq.current === n) wait(false);
    }
  };
  useEffect(() => {
    if (!active) return;
    const n = seq.current;
    const refresh = () => {
      if (n === seq.current)
        family(uid, active, "open")
          .then((f) => {
            if (n === seq.current) set(f);
          })
          .catch(() => {
            if (n === seq.current) {
              set(undefined);
              setActive("");
              warn("Membership unavailable");
            }
          });
    };
    const timer = setInterval(refresh, 60000);
    window.addEventListener("storage", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", refresh);
    };
  }, [uid, active, data]);
  const a = saved.find((x) => x.url === selected);
  const admin = data?.owner === uid;
  return (
    <section>
      <h1>Family reading room</h1>
      <p>Account ID · {uid}</p>
      <p>
        Share the family ID privately. Only invited accounts can join. Private
        notes and history stay personal.
      </p>
      <fieldset disabled={busy}>
        <button onClick={() => run("create", crypto.randomUUID())}>
          Create family
        </button>
        <label>
          Family ID
          <input
            value={group}
            onChange={(e) => {
              setGroup(e.target.value);
              setActive("");
              set(undefined);
              write("");
              select("");
            }}
          />
        </label>
        <button onClick={() => run("open", group)}>Open family</button>
        <button onClick={() => run("accept", group)}>Accept invitation</button>
        {error && <p role="alert">{error}</p>}
        {data && (
          <>
            <h2>Members</h2>
            {data.members.map((m) => (
              <p key={m}>
                {m}{" "}
                {m === data.owner
                  ? "· Owner"
                  : admin && (
                      <button onClick={() => run("remove", active, m)}>
                        Remove member
                      </button>
                    )}
              </p>
            ))}
            {admin && (
              <>
                <label>
                  Account to invite
                  <input
                    value={invite}
                    onChange={(e) => target(e.target.value)}
                  />
                </label>
                <button
                  disabled={!/^[\w-]{1,128}$/.test(invite)}
                  onClick={() => run("invite", active, invite)}
                >
                  Invite
                </button>
                {data.invites.map((m) => (
                  <p key={m}>
                    {m}
                    <button onClick={() => run("revoke", active, m)}>
                      Revoke invitation
                    </button>
                  </p>
                ))}
              </>
            )}
            <h2>Share a bookmark</h2>
            <select
              aria-label="Bookmark to share"
              value={selected}
              onChange={(e) => select(e.target.value)}
            >
              <option value="">Choose a bookmark</option>
              {saved.map((x) => (
                <option key={x.url} value={x.url}>
                  {x.title}
                </option>
              ))}
            </select>
            <label>
              Shared note (optional)
              <input
                value={note}
                maxLength={500}
                onChange={(e) => write(e.target.value)}
              />
            </label>
            <button
              disabled={!a}
              onClick={() =>
                a &&
                run("share", active, "", {
                  id: crypto.randomUUID(),
                  url: a.url,
                  title: a.title,
                  source: a.source,
                  addedBy: uid,
                  created: Date.now(),
                  note,
                })
              }
            >
              Share with family
            </button>
            <h2>Shared list</h2>
            <button aria-pressed={weekly} onClick={() => filter(!weekly)}>
              Weekly digest
            </button>
            {data.items
              .filter((i) => !weekly || i.created > Date.now() - 604800000)
              .sort((x, y) => y.created - x.created)
              .map((i) => (
                <article key={i.id}>
                  {i.source} · {new Date(i.created).toLocaleDateString()}
                  <h3>
                    {canonicalUrl(i.url) &&
                      (new URL(i.url).hostname.endsWith(".invalid") ? (
                        i.title
                      ) : (
                        <a href={i.url} rel="noreferrer" target="_blank">
                          {i.title}
                        </a>
                      ))}
                  </h3>
                  {i.note}
                  <p>Shared by {i.addedBy}</p>
                  {(admin || uid === i.addedBy) && (
                    <button onClick={() => run("unshare", active, i.id)}>
                      Remove article
                    </button>
                  )}
                </article>
              ))}
          </>
        )}
      </fieldset>
    </section>
  );
}
