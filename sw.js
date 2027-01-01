// Uygulama dosyalarını önbelleğe alır; haber verisi her zaman internetten taze çekilir.
var ONBELLEK = "gazete-v1";
var DOSYALAR = ["./", "index.html", "gazete.css", "render.js", "app.js", "chess.js", "manifest.webmanifest",
  "fonts/LiberationSerif-Regular.ttf", "fonts/LiberationSerif-Bold.ttf", "fonts/LiberationSerif-Italic.ttf",
  "fonts/LiberationSerif-BoldItalic.ttf", "fonts/DejaVuSans.ttf", "fonts/DejaVuSans-Bold.ttf", "fonts/DejaVuSerif-Bold.ttf"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(ONBELLEK).then(function (c) { return c.addAll(DOSYALAR); })); });
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== ONBELLEK; }).map(function (x) { return caches.delete(x); })); }));
});
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (u.origin !== location.origin || u.pathname.indexOf("/data/") >= 0) return;   // veriler önbelleğe alınmaz
  e.respondWith(caches.match(e.request).then(function (r) { return r || fetch(e.request); }));
});
