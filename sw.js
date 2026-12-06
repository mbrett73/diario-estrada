// Service worker: guarda o app no celular (funciona sem sinal) e os trechos do mapa já vistos.
// A cada mudança no app, suba VERSION aqui e APP_VERSION em app.js (os dois iguais).
const VERSION = '1.9';
const V = 'de-app-' + VERSION;
const SHELL = ['./', './index.html', './app.js', './manifest.webmanifest', './lib/leaflet.js', './lib/leaflet.css', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/logo.png', './icons/motohacks.png'];
const TILES = 'de-tiles', FONTS = 'de-fonts', MAX_TILES = 4000;

// Baixa a versão nova inteira (ignorando o cache do navegador) e espera o usuário tocar em "Atualizar".
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('de-app-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function trim() {
  const c = await caches.open(TILES); const ks = await c.keys();
  if (ks.length > MAX_TILES) for (const k of ks.slice(0, ks.length - MAX_TILES + 300)) await c.delete(k);
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('tile.openstreetmap.org')) {
    e.respondWith(caches.open(TILES).then(async c => {
      const hit = await c.match(req); if (hit) return hit;
      try { const r = await fetch(req); if (r.ok || r.type === 'opaque') { c.put(req, r.clone()); if (Math.random() < .05) trim(); } return r; }
      catch { return new Response('', { status: 504 }); }
    }));
    return;
  }
  if (url.hostname.includes('fonts.googleapis.com') || url.hostname.includes('fonts.gstatic.com')) {
    e.respondWith(caches.open(FONTS).then(async c => { const hit = await c.match(req); const net = fetch(req).then(r => { c.put(req, r.clone()); return r; }).catch(() => hit); return hit || net; }));
    return;
  }
  if (url.origin === location.origin) {
    // Arquivos do app: sempre da versão guardada (rápido e offline). Versões novas chegam pelo aviso de atualização.
    e.respondWith((async () => {
      const c = await caches.open(V);
      const hit = req.mode === 'navigate' ? await c.match('./index.html') : await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      try { return await fetch(req); } catch { return (await c.match('./index.html')) || new Response('Sem conexão', { status: 503 }); }
    })());
  }
});
