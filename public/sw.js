const version = "teach-01";
self.addEventListener("install", (e) => e.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("message", (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((c) =>
        c.addAll(
          e.data.filter(
            (x) =>
              new URL(x, location).origin === location.origin &&
              !x.includes("/api/"),
          ),
        ),
      ),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (
    url.origin !== location.origin ||
    url.pathname.startsWith("/api/") ||
    e.request.method !== "GET"
  )
    return;
  e.respondWith(
    (async () => {
      const c = await caches.open(version);
      const hit = await c.match(e.request);
      if (hit && /^\/(assets|original)\//.test(url.pathname)) return hit;
      try {
        const r = await fetch(e.request);
        if (r.ok) await c.put(e.request, r.clone());
        return r;
      } catch {
        return hit || Response.error();
      }
    })(),
  );
});
