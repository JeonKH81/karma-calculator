// KARMA Calculator service worker: caches the app shell for offline use.
// The model is embedded in index.html, so no network is needed after the first visit.
var CACHE = "karma-v2.2.1";
// Pretendard font files (stylesheet + woff2 from jsDelivr) are kept in their own cache once fetched.
var FONTS = "karma-fonts-v1";
var FONT_HOST = "https://cdn.jsdelivr.net";
var FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "assets/cathlab.jpg",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-192.png",
  "icons/maskable-512.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== FONTS; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// The page sends the font URLs it fetched before this worker was in control.
self.addEventListener("message", function (e) {
  var urls = (e.data && e.data.fonts) || [];
  urls = urls.filter(function (u) { return typeof u === "string" && u.indexOf(FONT_HOST + "/gh/orioncactus/pretendard@") === 0; });
  e.waitUntil(caches.open(FONTS).then(function (c) {
    return Promise.all(urls.map(function (u) {
      return c.match(u).then(function (hit) {
        return hit || fetch(u, { mode: "cors" }).then(function (res) { if (res.ok) return c.put(u, res); }).catch(function () {});
      });
    }));
  }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);

  // Font: cache first; if the network fails the page simply falls back to system fonts.
  if (url.origin === FONT_HOST && url.pathname.indexOf("/gh/orioncactus/pretendard@") === 0) {
    e.respondWith(caches.open(FONTS).then(function (c) {
      return c.match(req).then(function (hit) {
        return hit || fetch(req).then(function (res) {
          if (res.ok || res.type === "opaque") c.put(req, res.clone());
          return res;
        }).catch(function () { return Response.error(); });
      });
    }));
    return;
  }

  // App files: cache first, then network; only same-origin requests.
  if (url.origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () {
      return req.mode === "navigate" ? caches.match("index.html") : Response.error();
    });
  }));
});
