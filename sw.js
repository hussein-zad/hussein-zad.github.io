/* زَاد – service worker: التطبيق والمكتبة يفتحوا أوفلاين بعد أول زيارة */
var CACHE = 'zad-v10';
var SHELL = [
"./",
"index.html",
"manifest.webmanifest",
"css/app.css",
"css/theme-islamic.css",
"fonts/amiri-700.ttf",
"fonts/kufi-400.ttf",
"fonts/kufi-700.ttf",
"fonts/naskh-400.ttf",
"fonts/naskh-700.ttf",
"icons/icon-192.png",
"icons/icon-512.png",
"icons/icon-maskable-512.png",
"icons/icon-180.png",
"js/adhkar.js",
"js/app.js",
"js/content.js",
"js/core.js",
"js/lib.js",
"js/libdata.js",
"js/quran.js",
"js/sections1.js",
"js/sections2.js",
"js/tasbih.js",
"css/islamic-core.css",
"js/islamic-data.js",
"js/islamic-core.js",
"js/zad-islamic.js",
"js/adhan.js"
];
var BOOKS = [
"books/adiya-nabi.pdf",
"books/amal-manasik.pdf",
"books/kayfa-tunmi.pdf",
"books/khawatir.pdf",
"books/la-yasa.pdf",
"books/manasik-hajj.pdf",
"books/mushaf-baqarah.pdf",
"books/sifat-alomrah.pdf",
"books/talaq.pdf",
"books/tuhfat-al-kiram.pdf"
];
var REPORT_KEY = '__zad_report';

function put(cache, url) {
  return cache.add(new Request(url, {cache: 'reload'})).catch(function (err) {
    return String(url);
  });
}

self.addEventListener('install', function (e) {
  /* تثبيت سريع: مفيش أي انتظار لتحميل الكتب. الواجهة بس، ولو فشل حاجة بنسجّلها. */
  self.skipWaiting();
  e.waitUntil((async function () {
    var c = await caches.open(CACHE);
    var failed = [];
    var i;
    for (i = 0; i < SHELL.length; i++) {
      var r = await put(c, SHELL[i]);
      if (typeof r === 'string') failed.push(r);
    }
    var report = {failed: failed, books: 0, shell: SHELL.length, mode: 'shell-only', at: Date.now()};
    try { await c.put(REPORT_KEY, new Response(JSON.stringify(report), {headers: {'Content-Type': 'application/json'}})); } catch (err) {}
    if (failed.length) console.warn('[zad] لم تُحفظ أوفلاين:', failed);
  })());
});

self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    var ks = await caches.keys();
    /* يمسح نسخ زَاد القديمة بس — مش كاشات باقي التطبيقات على نفس الدومين */
    await Promise.all(ks.filter(function (k) { return k.indexOf('zad-') === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
    await self.clients.claim();
    var c = await caches.open(CACHE);
    var rep = await c.match(REPORT_KEY);
    var report = rep ? await rep.json() : {failed: [], books: BOOKS.length};
    var cls = await self.clients.matchAll({includeUncontrolled: true});
    cls.forEach(function (cl) { cl.postMessage({type: 'zad-cache-report', report: report}); });
  })());
});

self.addEventListener('message', function (e) {
  if (!e.data || e.data.type !== 'zad-cache-report') return;
  e.waitUntil((async function () {
    var c = await caches.open(CACHE);
    var rep = await c.match(REPORT_KEY);
    var report = rep ? await rep.json() : {failed: [], books: BOOKS.length};
    if (e.source) e.source.postMessage({type: 'zad-cache-report', report: report});
  })());
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/.netlify/') === 0) {
    e.respondWith(new Response('', {headers: {'Content-Type': 'application/javascript'}}));
    return;
  }
  var isBook = url.pathname.indexOf('/books/') !== -1;
  e.respondWith((async function () {
    var c = await caches.open(CACHE);
    if (isBook) {
      var hit = await c.match(req, {ignoreSearch: true});
      if (hit) return hit;
    }
    try {
      var res = await fetch(req);
      if (res && res.ok) {
        c.put(req, res.clone()).then(function () {
          if (isBook && self.clients) self.clients.matchAll({includeUncontrolled: true}).then(function (cls) {
            cls.forEach(function (cl) { cl.postMessage({type: 'zad-book-cached', url: url.pathname}); });
          });
        }).catch(function () {});
      }
      return res;
    } catch (err) {
      var cached = await c.match(req, {ignoreSearch: true});
      if (cached) return cached;
      if (req.mode === 'navigate') {
        var idx = await c.match('index.html');
        if (idx) return idx;
      }
      return new Response('', {status: 504, statusText: 'offline'});
    }
  })());
});
