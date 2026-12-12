/* Service worker: uygulamayı çevrimdışı da çalışır hale getirir.
 * Dosyaları değiştirdiğinde CACHE sürümünü artır ki kullanıcılar yeni sürümü alsın. */
const CACHE = 'bilgi-arenasi-v31';
const ASSETS = [
  './', './index.html', './manifest.json', './css/style.css',
  './fonts/geist-latin-wght-normal.woff2', './fonts/geist-latin-ext-wght-normal.woff2',
  './fonts/geist-mono-latin-wght-normal.woff2', './fonts/geist-mono-latin-ext-wght-normal.woff2',
  './js/core/utils.js', './js/core/config.js', './js/core/icons.js', './js/core/storage.js', './js/core/achievements.js', './js/core/daily.js', './js/core/sound.js', './js/core/duel.js', './js/core/legal.js', './js/core/questions.js',
  './js/data/passaparola.js', './js/data/pp_1.js', './js/data/pp_2.js', './js/data/pp_3.js', './js/data/pp_4.js', './js/data/pp_5.js', './js/data/pp_6.js', './js/data/pp_7.js',
  './js/data/quiz.js', './js/data/truefalse.js', './js/data/words.js', './js/data/millionaire.js',
  './js/data/flags.js', './js/data/maps.js', './js/data/hangman.js', './js/data/wordle.js', './js/data/taboo.js', './js/data/timeline.js', './js/data/draw.js',
  './js/app.js',
  './js/games/passaparola.js', './js/games/quiz.js', './js/games/millionaire.js', './js/games/truefalse.js', './js/games/wordgame.js', './js/games/wordchain.js',
  './js/games/flags.js', './js/games/hangman.js', './js/games/wordle.js', './js/games/math.js', './js/games/mathdoku.js', './js/games/taboo.js', './js/games/timeline.js',
  './js/games/drawguess.js', './js/games/chess.js', './js/games/backgammon.js',
  './js/games/conquer.js', './js/games/trivia_duel.js', './js/games/math_duel.js', './js/games/flags_duel.js', './js/games/hangman_duel.js', './js/games/passaparola_duel.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((u) => fetch(u, { cache: 'no-store' }).then((r) => (r.ok ? c.put(u, r) : null)).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Önce taze ağ (no-store), çevrimdışı ise önbellek (?v= sorgusunu yoksayarak eşleştir) */
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  if (new URL(e.request.url).pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-store' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html')))
  );
});
