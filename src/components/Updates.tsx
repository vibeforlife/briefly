import { useEffect, useState, useEffectEvent } from "react";
import { ArrowUp, X } from "lucide-react";
import type { Feed } from "../services/feed";
import { pagesBuild } from "../environment";

export function Updates({
  feed,
  error,
  loading,
  reload,
}: {
  feed?: Feed;
  error: boolean;
  loading: boolean;
  reload: () => void;
}) {
  const [up, top] = useState(false),
    [next, offer] = useState(""),
    [welcome, guide] = useState(() => !localStorage.getItem("briefly:guide:1"));
  const refreshStale = useEffectEvent(reload);
  const [worker, upgrade] = useState<ServiceWorker>();
  useEffect(() => {
    const scroll = () => top(window.scrollY > window.innerHeight * 1.5);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, []);
  useEffect(() => {
    if (!pagesBuild || !("serviceWorker" in navigator)) return;
    let active = true;
    navigator.serviceWorker.ready.then((reg) => {
      const check = () => {
        if (active && reg.waiting && navigator.serviceWorker.controller)
          upgrade(reg.waiting);
      };
      check();
      reg.onupdatefound = () =>
        reg.installing?.addEventListener("statechange", check);
    });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!pagesBuild || loading || error || !feed?.edition) return;
    const controller = new AbortController();
    let last = Date.now();
    async function check() {
      if (document.hidden || Date.now() - last < 900000) return;
      last = Date.now();
      try {
        const r = await fetch(import.meta.env.BASE_URL + "edition.json", {
          cache: "no-cache",
          redirect: "error",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(10000),
          ]),
        });
        if (!r.ok) return;
        const info = await r.json();
        if (
          info.edition === feed?.edition &&
          info.generatedAt > (feed?.generatedAt || 0) &&
          Date.now() - (feed?.generatedAt || 0) > 10800000
        ) {
          refreshStale();
          return;
        }
        if (
          info.edition &&
          info.generatedAt > (feed?.generatedAt || 0) &&
          info.edition !== feed?.edition
        )
          offer(info.edition);
      } catch {
        /* A failed background check leaves the active edition alone. */
      }
    }
    const timer = setInterval(check, 60000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      controller.abort();
      document.removeEventListener("visibilitychange", check);
    };
  }, [feed, loading, error]);
  return (
    <>
      {welcome && pagesBuild && (
        <div className="tips">
          <span>
            Tap a headline to read. Swipe right to bookmark or left to dismiss.
            Browse <b>Editions</b> for your daily paper.
          </span>
          <button
            aria-label="Dismiss tips"
            onClick={() => {
              guide(false);
              localStorage.setItem("briefly:guide:1", "seen");
            }}
          >
            <X size={17} />
          </button>
        </div>
      )}
      {worker && worker.state === "installed" && (
        <button
          className="editionUpdate"
          onClick={() => {
            navigator.serviceWorker.addEventListener(
              "controllerchange",
              () => location.reload(),
              { once: true },
            );
            worker.postMessage("activate");
          }}
        >
          Update Briefly4U and reload
        </button>
      )}
      {!worker && next && next !== feed?.edition && !loading && (
        <button
          className="editionUpdate"
          onClick={() => {
            offer("");
            reload();
            window.scrollTo(0, 0);
          }}
        >
          New headlines available ↑
        </button>
      )}
      {up && (
        <button
          className="toTop"
          aria-label="Back to top"
          onClick={() => window.scrollTo(0, 0)}
        >
          <ArrowUp size={19} />
        </button>
      )}
    </>
  );
}
