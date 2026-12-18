// Offline support: cache the whole app on first visit. Bump VERSION after changing files.
const VERSION = 'popo-v8';
const FILES = [
  './', 'index.html', 'style.css', 'app.js', 'manifest.json',
  'assets/icon-192.png', 'assets/icon-512.png', 'assets/film_poster.webp', 'assets/bunny_poster.webp', 'assets/story_rain.webp', 'assets/story_apples.webp',
  'assets/hub_play.webp', 'assets/art_icon_words.webp', 'assets/hub_watch.webp', 'assets/hub_gift.webp', 'assets/rainbow.webp',
  ...['red', 'yellow', 'blue', 'purple'].map(c => `assets/balloon_${c}.webp`),
  ...['apple', 'bug', 'star', 'flower', 'heart', 'sun', 'cloud', 'tree', 'house', 'icecream', 'cupcake', 'fish', 'moon',
    'rocket', 'car', 'umbrella', 'crown', 'rainbow'].map(s => `assets/st_${s}.webp`),
  ...['idle', 'wave', 'cheer', 'think', 'oops', 'talk'].map(p => `assets/popo_${p}.webp`),
  ...['idle', 'wave', 'cheer', 'dance'].map(c => `assets/bunny_${c}.webp`),
  ...['icon_abc', 'icon_letters', 'icon_trace', 'icon_dots', 'icon_animals', 'hills', 'cloud'].map(a => `assets/art_${a}.webp`),
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // the film streams in parts (range requests): leave it to the browser, it isn't cached for offline use
  if (e.request.headers.has('range') || e.request.url.endsWith('.mp4')) return;
  // network first (always fresh when online), cached copy when offline
  e.respondWith(
    fetch(e.request)
      .then(res => {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
