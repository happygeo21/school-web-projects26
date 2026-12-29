const cachePrefix = "geo-exam-studio-";
const cacheName = cachePrefix + "easy-v2";
const files = [
  "./",
  "index.html",
  "styles.css",
  "app.js",
  "data/schema.md",
  "data/examples.js",
  "data/geography.js",
  "data/standards.js",
  "data/source-catalog.js",
  "data/sample-items.js",
  ...[
    "archive",
    "exam",
    "review",
    "hwpx-export",
    "office",
    "map-core",
    "map-studio",
    "blank-map-pin",
    "graph-grid",
    "quick",
    "core",
    "bank",
    "author",
    "set-builder",
    "annotator",
    "grapher",
  ].map((n) => "modules/" + n + ".js"),
];
self.oninstall = (e) =>
  e.waitUntil(caches.open(cacheName).then((c) => c.addAll(files)));
self.onactivate = (e) =>
  e.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names
          .filter((name) => name.startsWith(cachePrefix) && name !== cacheName)
          .map((name) => caches.delete(name)),
      ),
    ),
  );
self.onfetch = (e) => {
  if (
    e.request.method === "GET" &&
    e.request.url.startsWith(self.registration.scope)
  )
    e.respondWith(
      caches
        .open(cacheName)
        .then(
          async (c) =>
            (await c.match(e.request, { ignoreSearch: true })) ||
            fetch(e.request),
        ),
    );
};
