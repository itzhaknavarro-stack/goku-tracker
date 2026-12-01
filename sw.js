/* Service worker: deja la app y sus medios disponibles sin internet.
   Sube VERSION cada vez que cambies archivos para que el teléfono descargue la nueva versión. */
const VERSION = 'goku-v4-fase3-001';
const CORE = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/core.js', 'js/content-bank.js', 'js/content-bank-p1.js', 'js/content-bank-p2.js', 'js/content-bank-p3.js', 'js/content-lex.js', 'js/quest-engine.js', 'js/quest.js', 'js/ui.js', 'js/challenge.js', 'js/native.js', 'js/app.js', 'js/content-podcasts.js', 'js/content-questions.js',
  'icons/icon-192.png', 'icons/icon-512.png'
];
const MEDIA = [
  ...Array.from({ length: 20 }, (_, i) => `media_extraida/archivo_${i + 1}.png`),
  'media_extraida/archivo_21.webp', 'media_extraida/archivo_22.webp',
  'media_extraida/archivo_23.mp4', 'media_extraida/archivo_24.mp4', 'media_extraida/archivo_25.mp4',
  'media/podcasts/Frothers_Particles_and_Flotation_Circuit_Flow.m4a',
  'media/podcasts/How_WEMCO_Flotation_Cells_Draw_Air.m4a',
  'media/podcasts/How_Crushing_and_Grinding_Circuits_Work.m4a'
];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(CORE);
    // Los medios se guardan uno a uno: si falta alguno, la app igual se instala
    await Promise.all(MEDIA.map(u => c.add(u).catch(() => null)));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.headers.has('range')) { // audio/vídeo: responde desde caché con rango parcial
    e.respondWith(rangeFromCache(req));
    return;
  }
  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try { const res = await fetch(req); if (res.ok) (await caches.open(VERSION)).put(req, res.clone()); return res; }
    catch (err) { return (await caches.match('index.html')) || Response.error(); }
  })());
});
async function rangeFromCache(req) {
  const hit = await caches.match(req.url, { ignoreSearch: true });
  if (!hit) return fetch(req);
  const buf = await hit.arrayBuffer(), size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  const start = m && m[1] ? +m[1] : 0, end = m && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: { 'Content-Type': hit.headers.get('Content-Type') || 'application/octet-stream', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' }
  });
}
