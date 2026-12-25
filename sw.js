// The Peak: plays offline. The page comes from the network when there is one (so updates arrive) and from the phone when there isn't, or when the signal is too weak to answer in time.
// Everything else is saved on the first visit. The music has a cache of its own, so a new version of the game doesn't download it again.
const PAGE = 'the-peak-2cf5b4504b', MUSIC = 'the-peak-music-a5b3fb9e9d', WAIT = 4000;
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png', 'favicon-32.png', 'favicon-64.png'], AUDIO = ["audio/basecamp.mp3", "audio/flags.mp3", "audio/ridge.mp3", "audio/thinair.mp3", "audio/whiteout.mp3"];
const music = async () => { const c = await caches.open(MUSIC); await Promise.all(AUDIO.map(async u => { try { if (!await c.match(u)) await c.add(u); } catch (e) {} })); };   // best effort: whatever fails is tried again on the next start
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(PAGE); await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))); await self.skipWaiting(); })()));   // reload: never save an old copy the browser still had lying around
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('the-peak-') && k !== PAGE && k !== MUSIC) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', e => { if (e.data === 'music') e.waitUntil(music()); });
async function page(r) {
  const c = await caches.open(PAGE), old = await c.match('index.html'), net = fetch(r).then(res => { if (res.ok && !res.redirected) c.put('index.html', res.clone()); return res; });
  if (!old) return net;
  net.catch(() => {}); return Promise.race([net.then(res => res.ok ? res : old, () => old), new Promise(ok => setTimeout(() => ok(old), WAIT))]);
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') return e.respondWith(page(r));
  e.respondWith((async () => { const m = await caches.match(r); if (m) return m; const res = await fetch(r); if (res.status === 200) { const cp = res.clone(); caches.open(u.pathname.endsWith('.mp3') ? MUSIC : PAGE).then(c => c.put(r, cp)); } return res; })());
});
