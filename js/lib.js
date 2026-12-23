/* زَاد – المكتبة: رف الكتب والقارئ (pdf.js داخل WebView، بدون محرّك أندرويد) */
(function () {
  "use strict";
  var Z = window.ZAD, L = window.ZAD_LIB || { books: [] }, T = window.ZAD_LIB_TEXT || {};
  var esc = Z.esc, num = Z.num, R = Z.routes;
  var tab = "islamic";
  var cur = { id: null, page: 0, zoom: 1, night: false, drawer: "", q: "" };
  var DOCS = {};          // id -> pdfjs document
  var LOADING = {};       // id -> Promise
  var renderToken = 0;

  function lib() {
    var S = Z.S;
    if (!S.library) S.library = { bookmarks: {}, last: {}, read: {} };
    if (!S.library.bookmarks) S.library.bookmarks = {};
    if (!S.library.last) S.library.last = {};
    if (!S.library.read) S.library.read = {};
    return S.library;
  }
  function book(id) { for (var i = 0; i < L.books.length; i++) if (L.books[i].id === id) return L.books[i]; return null; }
  function pageText(id, p) { var a = T[id]; return (a && a[p]) || ""; }

  /* ================= تحميل ملف الكتاب وفتحه ================= */
  function b64ToBytes(b64) {
    var bin = atob(b64), n = bin.length, out = new Uint8Array(n);
    for (var i = 0; i < n; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function loadBytes(id) {
    return new Promise(function (resolve, reject) {
      try {
        if (window.ZadNative && window.ZadNative.bookSize) {
          var size = window.ZadNative.bookSize(id) | 0;
          if (!size || size < 1000) { reject(new Error("empty book")); return; }
          var CH = 384 * 1024, parts = [], total = 0, off = 0;
          while (off < size) {
            var b64 = window.ZadNative.bookChunk(id, off, Math.min(CH, size - off));
            if (!b64) break;
            var arr = b64ToBytes(b64);
            parts.push(arr); total += arr.length; off += CH;
          }
          var all = new Uint8Array(total), pos = 0;
          for (var i = 0; i < parts.length; i++) { all.set(parts[i], pos); pos += parts[i].length; }
          resolve(all);
          return;
        }
      } catch (e) { /* fall through to fetch */ }
      // متصفح / اختبار: ملف على نفس المسار
      var paths = ["books/" + id + ".pdf", "mock-pdf/" + id + ".pdf"];
      (function tryNext(i) {
        if (i >= paths.length) { reject(new Error("book fetch failed")); return; }
        fetch(paths[i]).then(function (r) {
          if (!r.ok) throw new Error("http " + r.status);
          return r.arrayBuffer();
        }).then(function (buf) { resolve(new Uint8Array(buf)); })
          .catch(function () { tryNext(i + 1); });
      })(0);
    });
  }
  /* تحميل pdf.js عند الحاجة فقط (مش وقت فتح التطبيق) */
  function ensurePdf() {
    if (window.pdfjsLib) return Promise.resolve();
    if (window.__zadPdfLoad) return window.__zadPdfLoad;
    window.__zadPdfLoad = new Promise(function (resolve, reject) {
      var a = document.createElement("script");
      a.src = "js/pdf.min.js";
      a.onload = function () {
        var b = document.createElement("script");
        b.src = "js/pdf.worker.min.js";
        b.onload = function () { resolve(); };
        b.onerror = reject;
        document.head.appendChild(b);
      };
      a.onerror = reject;
      document.head.appendChild(a);
    });
    return window.__zadPdfLoad;
  }

  function getDoc(id) {
    return ensurePdf().then(function () { return getDoc2(id); });
  }
  function getDoc2(id) {
    if (DOCS[id]) return Promise.resolve(DOCS[id]);
    if (LOADING[id]) return LOADING[id];
    LOADING[id] = loadBytes(id).then(function (bytes) {
      var task = window.pdfjsLib.getDocument({ data: bytes, disableFontFace: false, isEvalSupported: false });
      return task.promise;
    }).then(function (doc) {
      DOCS[id] = doc;
      delete LOADING[id];
      return doc;
    }).catch(function (e) {
      delete LOADING[id];
      throw e;
    });
    return LOADING[id];
  }

  /* ================= رف الكتب ================= */
  R.library = function () {
    var bs = L.books, marks = lib().bookmarks, last = lib().last;
    var list = bs.filter(function (b) { return b.category === tab; });
    var html = Z.sectionTitle("المكتبة", "#/more", "المزيد");
    html += '<div class="chips">' +
      '<button class="chip ' + (tab === "islamic" ? "on" : "") + '" data-act="libTab" data-tab="islamic">مكتبة إسلامية</button>' +
      '<button class="chip ' + (tab === "articles" ? "on" : "") + '" data-act="libTab" data-tab="articles">كتب ومقالات</button>' +
      '</div>';
    html += '<div class="shelf">';
    list.forEach(function (b) {
      var lp = last[b.id];
      var nmarks = (marks[b.id] || []).length;
      var alt = b.category === "articles" ? " alt" : "";
      html += '<a class="bk" href="#/book/' + b.id + '">' +
        '<div class="bk-cover' + alt + '"><div class="bk-frame">' +
        '<div class="bk-badge">' + (b.category === "articles" ? "مقالات" : "مكتبة إسلامية") + '</div>' +
        '<div class="bk-t">' + esc(b.title) + '</div>' +
        '<svg class="bk-orn"><use href="#i-moon"/></svg>' +
        (b.author ? '<div class="bk-a">' + esc(b.author) + '</div>' : '<div class="bk-a">&nbsp;</div>') +
        '<div class="bk-pages">' + num(b.pages) + ' صفحة</div>' +
        '</div></div>' +
        '<div class="bk-info">' +
        (b.author ? '<span class="sub">' + esc(b.author) + '</span>' : '') +
        '<span class="sub">' + num(b.pages) + ' صفحة' + (nmarks ? ' • ' + num(nmarks) + ' علامة' : '') + '</span>' +
        (lp !== undefined ? '<span class="bk-prog">أنت عند صفحة ' + num(lp + 1) + '</span>' : '') +
        '</div></a>';
    });
    html += '</div>';
    html += '<div class="notice">الكتب تُعرض بصور صفحاتها كما هي في المصدر، والبحث يعمل على نص مستخرج آليًا (بحث ضوئي) فقد يختلف يسيرًا عن النص المطبوع.</div>';
    return html;
  };

  /* ================= القارئ ================= */
  R.book = function (id) {
    var b = book(id);
    if (!b) return Z.backLink("#/library", "المكتبة") + '<div class="card">الكتاب غير موجود.</div>';
    var st = lib();
    cur.id = id;
    cur.page = (st.last[id] !== undefined) ? st.last[id] : 0;
    cur.night = !!st.night;
    cur.drawer = "";
    cur.q = "";
    var html = '<div class="reader ' + (cur.night ? "night" : "") + '" id="reader">' +
      '<div class="rd-bar"><a class="rd-btn" href="#/library"><svg><use href="#i-back"/></svg></a>' +
      '<div class="rd-title">' + esc(b.title) + '</div>' +
      '<button class="rd-btn" data-act="rdMark" id="markBtn" title="علامة مرجعية"><svg><use href="#i-mark"/></svg></button>' +
      '<button class="rd-btn" data-act="rdMenu" title="فهرس وبحث"><svg><use href="#i-menu"/></svg></button>' +
      '</div>' +
      '<div class="rd-drawer" id="rdDrawer" hidden></div>' +
      '<div class="rd-stage" id="rdStage"><div class="rd-loading" id="rdLoading">جارٍ تحضير الصفحة…<span class="rd-hint">الكتاب هيتحمّل ويتشتغل بدون إنترنت بعد كده.</span></div></div>' +
      '<div class="rd-foot"><button class="rd-btn sm" data-act="rdPrev">السابق</button>' +
      '<div class="rd-pos"><span id="rdNum">' + num(cur.page + 1) + ' / ' + num(b.pages) + '</span>' +
      '<input type="range" id="rdSlider" min="1" max="' + b.pages + '" value="' + (cur.page + 1) + '"></div>' +
      '<button class="rd-btn sm" data-act="rdNext">التالي</button></div>' +
      '</div>';
    return html;
  };
  R["book:after"] = function () { mountReader(); };

  function mountReader() {
    if (!cur.id) return;
    var b = book(cur.id); if (!b) return;
    showPage(cur.page);
    var sl = document.getElementById("rdSlider");
    if (sl) sl.addEventListener("input", function () {
      cur.page = Math.max(0, Math.min(b.pages - 1, (+sl.value || 1) - 1));
      showPage(cur.page);
    });
    var stage = document.getElementById("rdStage");
    if (stage) bindGestures(stage, b);
    updateMark();
  }

  function setLoading(msg) {
    var el = document.getElementById("rdLoading");
    if (!el) return;
    if (msg === null) { el.hidden = true; return; }
    el.hidden = false;
    el.textContent = msg;
  }

  function showPage(p) {
    var b = book(cur.id); if (!b) return;
    p = Math.max(0, Math.min(b.pages - 1, p));
    cur.page = p;
    var stage = document.getElementById("rdStage");
    if (!stage) return;
    var token = ++renderToken;
    var width = Math.min(window.innerWidth || 412, 760) * (window.devicePixelRatio || 2);
    width = Math.max(700, Math.min(1600, Math.round(width)));

    var n = document.getElementById("rdNum");
    if (n) n.textContent = num(p + 1) + " / " + num(b.pages);
    var sl = document.getElementById("rdSlider");
    if (sl && +sl.value !== p + 1) sl.value = p + 1;

    var st = lib();
    st.last[cur.id] = p;
    if (!st.read[cur.id]) st.read[cur.id] = {};
    st.read[cur.id][p] = 1;
    Z.save();
    updateMark();
    if (cur.drawer === "pages") drawDrawer();

    setLoading("جارٍ تحضير الصفحة…");
    getDoc(cur.id).then(function (doc) {
      if (token !== renderToken) return;
      return doc.getPage(p + 1).then(function (page) {
        if (token !== renderToken) return;
        var vp0 = page.getViewport({ scale: 1 });
        var scale = width / vp0.width;
        var vp = page.getViewport({ scale: scale });
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(vp.width);
        canvas.height = Math.round(vp.height);
        canvas.className = "rd-page";
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        return page.render({ canvasContext: ctx, viewport: vp }).promise.then(function () {
          if (token !== renderToken) return;
          stage.innerHTML = "";
          var wrap = document.createElement("div");
          wrap.className = "rd-canvas-wrap";
          wrap.appendChild(canvas);
          stage.appendChild(wrap);
          applyZoom(wrap);
          setLoading(null);
        });
      });
    }).catch(function (err) {
      if (token !== renderToken) return;
      nativeFallback(stage, p, width, err);
    });
  }

  function nativeFallback(stage, p, width, err) {
    try {
      if (window.ZadNative && window.ZadNative.renderPage) {
        var r = JSON.parse(window.ZadNative.renderPage(cur.id, p, width));
        if (r && r.path) {
          var img = document.createElement("img");
          img.className = "rd-page";
          img.onload = function () { setLoading(null); };
          img.onerror = function () { setLoading("تعذّر عرض الصفحة"); };
          stage.innerHTML = "";
          stage.appendChild(img);
          img.src = "file://" + r.path;
          return;
        }
      }
    } catch (e) { }
    setLoading("تعذّر عرض الصفحة — أعد فتح الكتاب");
    console.warn("render failed", err);
  }

  function applyZoom(wrap) {
    var canvas = wrap.firstChild;
    if (!canvas) return;
    canvas.style.transform = cur.zoom > 1 ? "scale(" + cur.zoom + ")" : "";
  }

  function updateMark() {
    var btn = document.getElementById("markBtn");
    if (!btn) return;
    var marks = lib().bookmarks[cur.id] || [];
    btn.classList.toggle("on", marks.indexOf(cur.page) >= 0);
  }

  function bindGestures(stage, b) {
    var x0 = null, y0 = null, t0 = 0, lastTap = 0;
    stage.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now();
    }, { passive: true });
    stage.addEventListener("touchend", function (e) {
      var now = Date.now();
      if (now - lastTap < 320) { cur.zoom = cur.zoom > 1 ? 1 : 1.9; var w = stage.querySelector(".rd-canvas-wrap"); if (w) applyZoom(w); }
      lastTap = now;
      if (x0 === null) return;
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0, dt = now - t0;
      x0 = null;
      if (cur.zoom > 1) return;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4 && dt < 700) {
        if (dx > 0) showPage(cur.page - 1); else showPage(cur.page + 1);
      }
    }, { passive: true });
    stage.addEventListener("click", function (e) {
      if (cur.zoom > 1) { cur.zoom = 1; var w = stage.querySelector(".rd-canvas-wrap"); if (w) applyZoom(w); return; }
      var r = stage.getBoundingClientRect();
      var x = e.clientX - r.left;
      if (x < r.width * 0.3) showPage(cur.page + 1);
      else if (x > r.width * 0.7) showPage(cur.page - 1);
    });
  }

  /* ================= الدرج ================= */
  function drawDrawer() {
    var d = document.getElementById("rdDrawer");
    if (!d) return;
    if (!cur.drawer) { d.hidden = true; d.innerHTML = ""; return; }
    var b = book(cur.id), st = lib(), html = "";
    html += '<div class="chips">' +
      '<button class="chip ' + (cur.drawer === "toc" ? "on" : "") + '" data-act="rdTab" data-t="toc">الفهرس</button>' +
      '<button class="chip ' + (cur.drawer === "search" ? "on" : "") + '" data-act="rdTab" data-t="search">بحث</button>' +
      '<button class="chip ' + (cur.drawer === "marks" ? "on" : "") + '" data-act="rdTab" data-t="marks">علاماتي</button>' +
      '<button class="chip ' + (cur.drawer === "pages" ? "on" : "") + '" data-act="rdTab" data-t="pages">الصفحات</button>' +
      '<button class="chip" data-act="rdClose">إغلاق</button></div>';

    if (cur.drawer === "toc") {
      var toc = b.toc || [];
      if (!toc.length) html += '<p class="sub">لا يوجد فهرس مطبوع في هذا الملف. استخدم «الصفحات» أو علاماتك.</p>';
      else {
        html += '<div class="rd-list">';
        toc.forEach(function (t) {
          html += '<button class="rd-item" data-act="rdGoto" data-p="' + t.p + '">' +
            '<span>' + esc(t.t) + '</span><b>' + num(t.p + 1) + '</b></button>';
        });
        html += '</div>';
      }
    } else if (cur.drawer === "marks") {
      var marks = (st.bookmarks[cur.id] || []).slice().sort(function (a, b2) { return a - b2; });
      if (!marks.length) html += '<p class="sub">لا علامات بعد. اضغط أيقونة العلامة أعلى الصفحة لحفظ موضعك.</p>';
      else {
        html += '<div class="rd-list">';
        marks.forEach(function (p) {
          html += '<button class="rd-item" data-act="rdGoto" data-p="' + p + '"><span>صفحة ' + num(p + 1) + '</span>' +
            '<b data-act="rdUnmark" data-p="' + p + '">حذف</b></button>';
        });
        html += '</div>';
      }
    } else if (cur.drawer === "search") {
      html += '<div class="rd-search"><input type="text" id="rdQuery" placeholder="ابحث داخل الكتاب…" value="' + esc(cur.q || "") + '">' +
        '<button class="btn sm" data-act="rdSearch">بحث</button></div><div id="rdResults"></div>';
    } else if (cur.drawer === "pages") {
      html += '<div class="cal">';
      for (var i = 0; i < b.pages; i++) {
        html += '<a class="' + (i === cur.page ? "done" : "") + '" href="javascript:void(0)" data-act="rdGoto" data-p="' + i + '">' + num(i + 1) + '</a>';
      }
      html += '</div>';
    }
    d.innerHTML = html;
    d.hidden = false;
    if (cur.drawer === "search") {
      var inp = document.getElementById("rdQuery");
      if (inp) inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { cur.q = inp.value; runSearch(); } });
      if (cur.q) runSearch();
    }
  }

  function norm(s) {
    return String(s || "").replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, "")
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
      .replace(/[^\w\u0600-\u06FF\s]/g, " ").replace(/\s+/g, " ").trim();
  }
  function runSearch() {
    var box = document.getElementById("rdResults");
    if (!box) return;
    var q = norm(cur.q || "");
    if (q.length < 2) { box.innerHTML = '<p class="sub">اكتب كلمتين على الأقل.</p>'; return; }
    var b = book(cur.id), hits = [];
    for (var p = 0; p < b.pages && hits.length < 80; p++) {
      var t = pageText(cur.id, p);
      if (!t) continue;
      var n = norm(t), idx = n.indexOf(q);
      if (idx >= 0) hits.push({ p: p, snip: n.slice(Math.max(0, idx - 40), idx + q.length + 60) });
    }
    if (!hits.length) { box.innerHTML = '<p class="sub">لا نتائج. جرّب كلمة أخرى (البحث ضوئي فقد يفوت بعض الكلمات).</p>'; return; }
    var html = '<p class="sub">' + num(hits.length) + ' نتيجة</p><div class="rd-list">';
    hits.forEach(function (h) {
      html += '<button class="rd-item" data-act="rdGoto" data-p="' + h.p + '">' +
        '<span>صفحة ' + num(h.p + 1) + '<em class="snip">' + esc(h.snip) + '</em></span><b>' + num(h.p + 1) + '</b></button>';
    });
    box.innerHTML = html + "</div>";
  }

  /* ================= actions ================= */
  Object.assign(Z.actions, {
    libTab: function (el) { tab = el.getAttribute("data-tab"); Z.route(); },
    rdPrev: function () { showPage(cur.page - 1); },
    rdNext: function () { showPage(cur.page + 1); },
    rdMark: function () {
      var st = lib(), marks = st.bookmarks[cur.id] || [];
      var i = marks.indexOf(cur.page);
      if (i >= 0) { marks.splice(i, 1); Z.toast("حُذفت العلامة"); }
      else { marks.push(cur.page); Z.toast("حُفظت العلامة عند صفحة " + num(cur.page + 1)); }
      st.bookmarks[cur.id] = marks;
      Z.save(); updateMark(); Z.haptic();
    },
    rdUnmark: function (el, ev) {
      ev.stopPropagation();
      var p = +el.getAttribute("data-p"), st = lib();
      st.bookmarks[cur.id] = (st.bookmarks[cur.id] || []).filter(function (x) { return x !== p; });
      Z.save(); drawDrawer(); Z.toast("حُذفت العلامة");
    },
    rdMenu: function () { cur.drawer = cur.drawer ? "" : "toc"; drawDrawer(); },
    rdClose: function () { cur.drawer = ""; drawDrawer(); },
    rdTab: function (el) { cur.drawer = el.getAttribute("data-t"); drawDrawer(); },
    rdGoto: function (el) { showPage(+el.getAttribute("data-p")); cur.drawer = ""; drawDrawer(); },
    rdSearch: function () { var inp = document.getElementById("rdQuery"); cur.q = inp ? inp.value : ""; runSearch(); },
    rdNight: function () {
      cur.night = !cur.night;
      lib().night = cur.night; Z.save();
      var r = document.getElementById("reader");
      if (r) r.classList.toggle("night", cur.night);
    }
  });
})();
