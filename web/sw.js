// No caching of documents, API responses or law editions.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.mode === "navigate")
    e.respondWith(
      fetch(e.request).catch(
        () =>
          new Response(
            "Pocket Lawyer — запустите локальный сервер / Start the local server.",
            { headers: { "Content-Type": "text/plain; charset=utf-8" } },
          ),
      ),
    );
});
