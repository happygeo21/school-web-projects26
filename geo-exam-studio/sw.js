const cacheName = "geo-exam-studio-v1";
const files = [
  "./",
  "index.html",
  "styles.css",
  "app.js",
  "data/schema.md",
  "data/standards.js",
  "data/source-catalog.js",
  "data/sample-items.js",
  ...["core", "bank", "author", "set-builder", "annotator", "grapher"].map(
    (n) => "modules/" + n + ".js",
  ),
];
self.oninstall = (e) =>
  e.waitUntil(caches.open(cacheName).then((c) => c.addAll(files)));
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
