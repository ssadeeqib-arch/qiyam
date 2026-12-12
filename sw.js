// Qiyam service worker: the app, the Quran text and tafsir you open, and any audio you download work offline.
const SHELL = 'qiyam-shell-v32';
const DATA = 'qiyam-data-v1';
const AUDIO = 'qiyam-audio-v1';
const MUSHAF = 'qiyam-mushaf-v1';
const FILES = ['./', 'index.html', 'app.js', 'manifest.webmanifest', 'qiyam-ring-48.png', 'qiyam-ring-192.png', 'qiyam-ring-512.png', 'data/mushaf.json', 'img/paper-light.webp', 'img/paper-dark.webp', 'img/flowers.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => ![SHELL, DATA, AUDIO, MUSHAF].includes(k)).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

// Serve a downloaded audio file, answering the player's byte-range requests from the saved copy.
// The saved file is sliced in place (never copied whole), so play, pause and seeking stay instant
// even for a 60 MB surah. The last few files used are kept at hand.
const recent = new Map();
let audioCache = null;
const audioStore = () => caches.open(AUDIO);
async function audioResponse(req, url) {
  const range = req.headers.get('range');
  let blob = recent.get(url);
  if (blob) { recent.delete(url); recent.set(url, blob); }
  else {
    const hit = await (await audioStore()).match(url, { ignoreVary: true });
    if (!hit) return fetch(req);
    if (!range || hit.type === 'opaque' || hit.status !== 200) return hit;
    blob = await hit.blob();
    recent.set(url, blob); if (recent.size > 4) recent.delete(recent.keys().next().value);
  }
  const size = blob.size, type = blob.type || 'audio/mpeg';
  if (!range) return new Response(blob, { status: 200, headers: { 'Content-Type': type, 'Content-Length': String(size), 'Accept-Ranges': 'bytes' } });
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let start = m[1] ? +m[1] : 0, end = m[2] ? +m[2] : size - 1;
  if (!m[1] && m[2]) { start = Math.max(0, size - +m[2]); end = size - 1; }
  end = Math.min(end, size - 1);
  if (start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' }
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Audio: downloaded copies first, otherwise stream from the internet.
  if (url.hostname.endsWith('everyayah.com') || (url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3'))) {
    e.respondWith(audioResponse(req, url.href));
    return;
  }

  // Mushaf pages never change: saved copy first; each page you open is kept for offline reading.
  if (url.origin === self.location.origin && /\/mushaf\/\d{3}\.webp$/.test(url.pathname)) {
    e.respondWith(caches.open(MUSHAF).then(async c => {
      const hit = await c.match(url.href, { ignoreSearch: true, ignoreVary: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(url.href, res.clone());
      return res;
    }));
    return;
  }

  // Quran text, tafsir and fonts never change: cache first.
  if (url.hostname === 'api.alquran.cloud' || url.hostname === 'cdn.jsdelivr.net' ||
      url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(DATA).then(async c => {
      const hit = await c.match(req, { ignoreVary: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }));
    return;
  }

  // The app and its index files: network first so updates arrive, saved copy when offline.
  if (url.origin === self.location.origin) {
    // the app's own pages and code: always ask the server for the newest copy (bypassing the phone's web cache)
    const fresh = req.mode === 'navigate' || /\.(html|js|json|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/');
    e.respondWith((fresh ? fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req)).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(url.pathname.includes('/audio/') ? DATA : SHELL).then(c => c.put(req, copy)); }
      return res;
    }).catch(async () => (await caches.match(req, { ignoreSearch: true, ignoreVary: true })) ||
      (req.mode === 'navigate' ? caches.match('index.html', { ignoreSearch: true, ignoreVary: true }) : Response.error())));
  }
});
