/* IG Studio: guarda o app para abrir sem internet e recebe arquivos do "Compartilhar" (reserva do Chrome). */
var CACHE = 'igs-app-0.12.0';
var ARQUIVOS = ['./', 'index.html', 'app.js', 'core.js', 'estilo.css', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'logo-256.png', 'fonte/sans.woff2', 'fonte/serif.woff2', 'fonte/serif-italico.woff2'];

self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ARQUIVOS); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('igs-app-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) { if (e.data === 'atualizar') self.skipWaiting(); });

self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.pathname.endsWith('/receber')) {
    e.respondWith(e.request.formData().then(function (fd) {
      var files = fd.getAll('arquivo');
      return caches.open('igs-recebidos').then(function (c) {
        return Promise.all(files.map(function (f, i) {
          return f.text().then(function (t) {
            JSON.parse(t); // só aceita JSON
            return c.put(new Request('./recebido/' + Date.now() + '_' + i), new Response(t, { headers: { 'Content-Type': 'application/json' } }));
          }).catch(function () {});
        }));
      });
    }).then(function () { return Response.redirect('./?recebido=1', 303); }));
    return;
  }
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // app: cache primeiro (abre sem internet); a atualização vem pelo service worker novo.
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || fetch(e.request); }));
});
