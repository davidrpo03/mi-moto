// Sube este número en cada actualización para que los celulares reciban el cambio.
const VERSION = 'mimoto-v5';
const ARCHIVOS = [
  './', 'index.html', 'app.css', 'manifest.json',
  'iconos/moto-180.png', 'iconos/moto-192.png', 'iconos/moto-512.png', 'iconos/moto-maskable-512.png',
  'fonts/Geist-Variable.woff2', 'fonts/GeistMono-Variable.woff2',
  'js/util.js', 'js/store.js', 'js/calc.js', 'js/ui.js', 'js/inicio.js', 'js/mant.js',
  'js/gas.js', 'js/costos.js', 'js/docs.js', 'js/registrar.js', 'js/ajustes.js',
  'js/onboarding.js', 'js/app.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(x => x !== VERSION).map(x => caches.delete(x))))
    .then(() => self.clients.claim()));
});

// Red primero; si no hay internet, la copia guardada.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then(r => {
        if (r.ok) { const copia = r.clone(); caches.open(VERSION).then(c => c.put(req, copia)); }
        return r;
      })
      .catch(() => caches.match(req, { ignoreSearch: true })
        .then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined)))
  );
});
