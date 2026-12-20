// Only cache the versioned public reader shell. Saved headlines stay in browser storage.
const files = __SHELL__;
const cacheName =
  "briefly-shell-" +
  files
    .filter((path) => path.endsWith(".js") || path.endsWith(".css"))
    .join("-");
self.addEventListener("install", (event) =>
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(files))),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith("briefly-shell-") && name !== cacheName)
          await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    !url.href.startsWith(self.registration.scope)
  )
    return;
  const path = url.pathname.slice(
    new URL(self.registration.scope).pathname.length,
  );
  if (path === "" || path === "index.html") {
    event.respondWith(
      fetch(event.request).catch(async () =>
        (await caches.open(cacheName)).match("index.html"),
      ),
    );
  } else if (files.includes(path)) {
    event.respondWith(
      caches
        .open(cacheName)
        .then(
          async (cache) => (await cache.match(path)) || fetch(event.request),
        ),
    );
  }
});
self.addEventListener("message", (event) => {
  if (event.data === "activate") event.waitUntil(self.skipWaiting());
});
