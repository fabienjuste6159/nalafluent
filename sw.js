// Service worker : met l'app en cache pour qu'elle marche hors connexion.
// À chaque mise en ligne, changer VERSION, sinon les téléphones gardent l'ancienne version.
const VERSION = 'nalafluent-2027-01-02b';
const FILES = [
  './', 'index.html', 'manifest.json', 'css/style.css',
  'js/app.js', 'js/avatar.js', 'js/nala-svg.js', 'js/accessories.js', 'js/speech.js', 'js/storage.js', 'js/srs.js', 'js/levels.js', 'js/modules/verbs.js',
  'js/modules/vocab.js', 'js/modules/grammar.js', 'js/modules/talk.js', 'js/modules/session.js',
  'js/modules/challenges.js', 'js/modules/progress.js', 'js/modules/settings.js', 'js/modules/rewards.js',
  'data/verbs.json', 'data/challenges.json', 'data/vocab.json', 'data/levels.json', 'data/grammar.json', 'data/conversation.json',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  // cache: 'reload' : on prend les fichiers sur le serveur, jamais une vieille copie du navigateur.
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache d'abord : l'app s'ouvre même en mode avion.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
      return res;
    }))
  );
});
