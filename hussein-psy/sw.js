/* العلاج النفسي — service worker */
const V = 'v6';
const CORE = 'psy-core-' + V;
const AUDIO = 'psy-audio-v1';

const AUDIO_FILES = [
  './audio/01.mp3',
  './audio/02.mp3',
  './audio/03.mp3',
  './audio/04.mp3',
  './audio/05.mp3',
  './audio/06.mp3',
  './audio/07.mp3',
  './audio/08.mp3',
  './audio/09.mp3',
  './audio/10.mp3',
  './audio/11.mp3',
  './audio/12.mp3',
  './audio/13.mp3',
  './audio/v2/l01.mp3',
  './audio/v2/l02.mp3',
  './audio/v2/l03.mp3',
  './audio/v2/l04.mp3',
  './audio/v2/l05.mp3',
  './audio/v2/l06.mp3',
  './audio/v2/l07.mp3',
  './audio/v2/l08.mp3',
  './audio/v2/l09.mp3',
  './audio/v2/l10.mp3',
  './audio/v2/l11.mp3',
  './audio/v2/l12.mp3',
  './audio/v2/l13.mp3'
];

const CORE_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './og.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './pdf/shrah.pdf',
  './pdf/questions.pdf',
  './pdf/terms.pdf',
  './pdf/maps.pdf',
  './maps/m01.png', './maps/m02.png', './maps/m03.png', './maps/m04.png',
  './maps/m05.png', './maps/m06.png', './maps/m07.png', './maps/m08.png',
  './maps/m09.png', './maps/m10.png', './maps/m11.png', './maps/m12.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CORE)
      .then((c) => c.addAll(CORE_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== CORE && k !== AUDIO).map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // الصوت: من الكاش أولًا (بنرجّع الملف كامل، وده مقبول حتى لو الطلب بـRange)
  if (url.pathname.endsWith('.mp3')) {
    e.respondWith(
      caches.open(AUDIO).then((c) =>
        c.match(url.pathname).then((hit) => {
          if (hit) return hit;
          return fetch(req).then((res) => {
            if (res && res.status === 200) {
              c.put(url.pathname, res.clone()).catch(() => {});
            }
            return res;
          });
        })
      )
    );
    return;
  }

  // التنقل بين الصفحات: الشبكة أولًا عشان التحديثات توصل، والكاش لو مفيش نت
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CORE).then((c) => c.put('./index.html', copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // الباقي: كاش أولًا ثم الشبكة مع الحفظ
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CORE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});

/* الصوت كله محلي: بيتحمّل في الكاش في الخلفية بعد التثبيت، عشان يشتغل من غير نت */
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(AUDIO).then((c) =>
      c.keys().then((have) => {
        const got = {};
        have.forEach((r) => { got[new URL(r.url).pathname] = 1; });
        const list = AUDIO_FILES.filter((u) => !got[new URL(u, self.registration.scope).pathname]);
        let i = 0;
        const next = () => {
          if (i >= list.length) return Promise.resolve();
          const u = list[i++];
          return fetch(new Request(u, {cache: 'reload'}))
            .then((r) => (r && r.ok ? c.put(u, r).catch(() => {}) : null))
            .catch(() => {}).then(next);
        };
        return next();
      })
    )
  );
});
