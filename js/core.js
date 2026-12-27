/* زَاد – النواة: الحالة، التخزين، التوجيه، الشاشة الرئيسية والإحصاءات */
(function () {
  "use strict";
  var C = window.ZAD_CONTENT, D = window.ZAD_DATA;
  var KEY = "zad_state_v1";
  var CORE = ["journey", "quran", "adhkar", "muhasaba", "tahdhib"];

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function todayKey(d) { d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }

  function defaults() {
    return {
      v: 1,
      settings: { startDate: "2027-02-08", monthDays: 30, notif: false, morning: "05:00", evening: "18:30" },
      days: {},
      khatma: {},
      adhkarCounts: {},
      adhkarDay: {},
      tasbih: { count: 0, target: 33, total: 0 },
      tazkiya: {},
      mental: { thoughts: [], gratitude: {}, mood: {} },
      sadaqah: [],
      lastTen: { nights: {}, deeds: {} },
      eid: { plan: {}, note: "" },
      verseNotes: [],
      fawaid: [],
      family: {},
      seenBadges: {}
    };
  }
  function merge(base, saved) {
    if (!saved || typeof saved !== "object") return base;
    Object.keys(saved).forEach(function (k) {
      var sv = saved[k], bv = base[k];
      if (bv && typeof bv === "object" && !Array.isArray(bv) && sv && typeof sv === "object" && !Array.isArray(sv)) {
        base[k] = merge(bv, sv);
      } else if (sv !== undefined) {
        base[k] = sv;
      }
    });
    return base;
  }
  var S = defaults();
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) S = merge(defaults(), JSON.parse(raw));
  } catch (e) { console.warn("load failed", e); }

  var saveTimer = null;
  function save() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.warn("save failed", e); }
    }, 60);
  }
  function saveNow() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function num(n) { return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; }); }

  function parseDate(str) {
    if (!str) return null;
    var p = String(str).split("-");
    if (p.length !== 3) return null;
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return isNaN(d.getTime()) ? null : d;
  }
  function todayIndex() {
    var st = parseDate(S.settings.startDate);
    if (!st) return 0;
    var now = new Date();
    var a = new Date(st.getFullYear(), st.getMonth(), st.getDate());
    var b = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var n = Math.round((b - a) / 86400000) + 1;
    if (n < 1) return 0;
    if (n > S.settings.monthDays) return S.settings.monthDays + 1;
    return n;
  }
  function gregOf(n) {
    var st = parseDate(S.settings.startDate);
    if (!st) return "";
    var d = new Date(st.getFullYear(), st.getMonth(), st.getDate() + (n - 1));
    try {
      return d.toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    } catch (e) { return todayKey(d); }
  }
  function day(n) {
    if (!S.days[n]) S.days[n] = { tasks: {}, muhasaba: {}, journal: "", verseNote: "" };
    var d = S.days[n];
    if (!d.tasks) d.tasks = {};
    if (!d.muhasaba) d.muhasaba = {};
    return d;
  }
  function isTaskDone(n, k) { var d = S.days[n]; return !!(d && d.tasks && d.tasks[k]); }
  function coreDone(n) { var c = 0; CORE.forEach(function (k) { if (isTaskDone(n, k)) c++; }); return c; }
  function dayPct(n) { return Math.round(coreDone(n) / CORE.length * 100); }
  function elapsedDays() { var t = todayIndex(); if (t === 0) return 0; return Math.min(t, S.settings.monthDays); }
  function overallPct() {
    var e = elapsedDays(); if (!e) return 0;
    var done = 0;
    for (var i = 1; i <= e; i++) done += coreDone(i);
    return Math.round(done / (e * CORE.length) * 100);
  }
  function fullDays() { var c = 0, e = elapsedDays(); for (var i = 1; i <= e; i++) if (coreDone(i) === CORE.length) c++; return c; }
  function streak() {
    var e = elapsedDays(); if (!e) return 0;
    var c = 0;
    for (var i = e; i >= 1; i--) { if (dayPct(i) >= 60) c++; else break; }
    return c;
  }
  function countDays(k) { var c = 0; for (var i = 1; i <= S.settings.monthDays; i++) if (isTaskDone(i, k)) c++; return c; }
  function juzCount() { return Object.keys(S.khatma).filter(function (k) { return S.khatma[k]; }).length; }
  function journalCount() { var c = 0; for (var i = 1; i <= S.settings.monthDays; i++) if (S.days[i] && S.days[i].journal && S.days[i].journal.trim().length > 3) c++; return c; }
  function badgeState() {
    var m = {};
    m.b1 = fullDays() >= 1 || countDays("journey") >= 1;
    m.b2 = fullDays() >= 7 || streak() >= 7;
    m.b3 = fullDays() >= 15 || countDays("journey") >= 15;
    m.b4 = countDays("journey") >= 30 || fullDays() >= 30;
    m.b5 = countDays("quran") >= 10;
    m.b6 = juzCount() >= 30;
    m.b7 = countDays("adhkar") >= 10;
    m.b8 = countDays("muhasaba") >= 10;
    m.b9 = (S.sadaqah || []).length >= 5;
    m.b10 = Object.keys(S.lastTen.nights || {}).filter(function (k) { return S.lastTen.nights[k] && S.lastTen.nights[k].qiyam; }).length >= 5;
    m.b11 = journalCount() >= 7;
    m.b12 = countDays("tahdhib") >= 10;
    return m;
  }
  function earnedBadges() { var b = badgeState(), out = []; C.badges.forEach(function (x) { if (b[x.id]) out.push(x); }); return out; }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2200);
  }
  function haptic(ms) {
    try {
      if (window.ZadNative && window.ZadNative.vibrate) window.ZadNative.vibrate(ms || 18);
      else if (navigator.vibrate) navigator.vibrate(ms || 18);
    } catch (e) {}
  }

  /* ---------- router ---------- */
  var routes = {};
  var TITLES = {
    home: "زَاد", journey: "رحلة ٣٠ يومًا", quran: "القرآن الكريم", adhkar: "الأذكار والدعاء",
    more: "المزيد", tazkiya: "تزكية النفس", mental: "الصحة النفسية", muhasaba: "محاسبة النفس",
    tahdhib: "تهذيب السلوك", family: "الأسرة والعلاقات", sadaqah: "الصدقة والعمل الصالح",
    lastten: "العشر الأواخر", eid: "عيد الفطر", stats: "الإحصائيات والشارات", journal: "اليوميات",
    settings: "الإعدادات", about: "عن التطبيق", library: "المكتبة", book: "قارئ الكتب", tasbih: "السبحة الإلكترونية", day: "يوم من الرحلة", trait: "تزكية النفس"
  };
  var TABS = { home: "home", journey: "journey", quran: "quran", adhkar: "adhkar", more: "more" };

  var lastRouteKey = null;
  function route() {
    var h = (location.hash || "#/home").replace(/^#\/?/, "");
    var parts = h.split("/");
    var name = parts[0] || "home";
    var arg = parts[1] || "";
    if (!routes[name]) { name = "home"; arg = ""; }
    var view = document.getElementById("view");
    var sameView = (lastRouteKey === h);
    var keepView = view.scrollTop, keepWin = window.pageYOffset || 0;
    view.innerHTML = routes[name](arg);
    if (sameView) { view.scrollTop = keepView; window.scrollTo(0, keepWin); }
    else { view.scrollTop = 0; window.scrollTo(0, 0); }
    lastRouteKey = h;
    var t = document.getElementById("topbar");
    var back = document.getElementById("backBtn");
    back.hidden = !(TABS[name] === undefined || (name === "day" || name === "trait"));
    document.querySelectorAll("#tabs a").forEach(function (a) {
      a.classList.toggle("on", a.getAttribute("data-tab") === (TABS[name] || ""));
    });
    var tb = document.getElementById("tbDay");
    var ti = todayIndex();
    tb.textContent = ti === 0 ? "قبل رمضان" : (ti > S.settings.monthDays ? "انتهى الشهر" : "اليوم " + num(ti) + " من " + num(S.settings.monthDays));
    document.body.classList.toggle("reading", name === "book");
    document.title = (TITLES[name] || "زَاد") + " – زَاد";
    if (routes[name + ":after"]) routes[name + ":after"](arg);
  }
  function go(hash) { location.hash = hash; }

  /* ---------- shared fragments ---------- */
  function verseCard(ref, label) {
    var a = D.ayahs[ref];
    if (!a) return "";
    return '<div class="card gold ayah-box">' +
      '<div class="sub" style="margin-bottom:6px">' + esc(label || "آية اليوم") + '</div>' +
      '<div class="verse">' + esc(a.text) + '</div>' +
      '<div class="verse-ref">' + esc(a.surah) + ' – الآية ' + num(a.ayah) + '</div></div>';
  }
  function hadithCard(h, label) {
    if (!h) return "";
    return '<div class="card">' +
      '<div class="sub" style="margin-bottom:6px">' + esc(label || "حديث اليوم") + '</div>' +
      '<div class="hadith">«' + esc(h.text) + '»</div>' +
      '<div class="hadith-ref">' + esc(h.ref) + '</div></div>';
  }
  function hadithOfDay(n) { return D.hadiths[(n - 1) % D.hadiths.length]; }
  function progressRing(pct, sub) {
    return '<div class="ring" style="--p:' + pct + '"><b>' + num(pct) + '%<small>' + esc(sub || "") + '</small></b></div>';
  }
  function taskRow(n, key, title, sub, bonus) {
    var on = isTaskDone(n, key);
    return '<div class="task ' + (on ? "done" : "") + '" data-act="tick" data-day="' + n + '" data-key="' + key + '">' +
      '<div class="tick"><svg><use href="#i-check"/></svg></div>' +
      '<div class="t-main"><b>' + esc(title) + '</b><span>' + esc(sub) + '</span></div>' +
      (bonus ? '<div class="t-badge">إضافي</div>' : '') + '</div>';
  }
  function sectionTitle(t, link, linkText) {
    return '<div class="section-title"><h2>' + esc(t) + '</h2>' +
      (link ? '<a class="link" href="' + link + '">' + esc(linkText || "الكل") + '</a>' : '') + '</div>';
  }
  function backLink(hash, text) {
    return '<div style="margin-bottom:10px"><a class="chip back" href="' + hash + '"><svg><use href="#i-back"/></svg>' + esc(text) + '</a></div>';
  }

  /* ---------- HOME ---------- */
  routes.home = function () {
    var n = todayIndex(), md = S.settings.monthDays;
    var pct = overallPct();
    var html = '<div id="adhan-strip"></div>';
    if (n === 0) {
      var st = parseDate(S.settings.startDate);
      var days = st ? Math.max(0, Math.ceil((st - new Date()) / 86400000)) : 0;
      html += '<div class="hero"><div class="hero-top"><div>' +
        '<h1>رمضان ١٤٤٨</h1>' +
        '<div class="greg">يبدأ ' + esc(gregOf(1)) + '</div>' +
        '</div><div class="ring" style="--p:0"><b>' + num(days) + '<small>يوم</small></b></div></div>' +
        '<div class="hero-meta"><span class="pill">الشهر لم يبدأ بعد</span>' +
        '<span class="pill gold">تقدير فلكي — راجع الإعدادات</span></div></div>';
      html += '<div class="card gold"><h3>استعد قبل البداية</h3>' +
        '<div class="item"><div class="num">١</div><div class="body"><p>اضبط تاريخ أول يوم صيام من الإعدادات بعد إعلان دار الإفتاء (الافتراضي ٨ فبراير ٢٠٢٧).</p></div></div>' +
        '<div class="item"><div class="num">٢</div><div class="body"><p>اقرأ أيام الرحلة الـ٣٠ لتعرف خط سير الشهر.</p></div></div>' +
        '<div class="item"><div class="num">٣</div><div class="body"><p>جدّد النية وحدد وردًا للقرآن قبل اليوم الأول.</p></div></div>' +
        '<div class="row" style="gap:8px;margin-top:12px"><a class="btn grow" href="#/journey">الرحلة</a>' +
        '<a class="btn ghost" href="#/settings">الإعدادات</a></div></div>';
      html += verseCard("2:183", "استعداد للشهر");
      html += hadithCard(hadithOfDay(1), "حديث");
      return html;
    }
    if (n > md) {
      html += '<div class="hero"><div class="hero-top"><div><h1>تقبّل الله منك</h1>' +
        '<div class="greg">انتهت أيام ' + num(md) + ' من رمضان</div></div>' + progressRing(overallPct(), "الإنجاز") + '</div>' +
        '<div class="hero-meta"><span class="pill">' + num(fullDays()) + ' يوم كامل</span><span class="pill gold">' + num(earnedBadges().length) + ' شارة</span></div></div>';
      html += '<div class="card"><h3>لا تنتهِ الرحلة هنا</h3><p class="muted">افتح قسم العيد لتقييم الشهر وبناء خطة الاستمرار بعده.</p>' +
        '<a class="btn block" href="#/eid" style="margin-top:10px">تقييم الرحلة وخطة الاستمرار</a></div>';
      html += '<div class="section-title"><h2>ملخص الشهر</h2><a class="link" href="#/stats">الإحصائيات</a></div>';
      html += '<div class="card">' + summaryRows() + '</div>';
      return html;
    }
    var j = C.journey[n - 1];
    html += '<div class="hero"><div class="hero-top"><div>' +
      '<h1>رمضان ١٤٤٨</h1>' +
      '<div class="greg">' + esc(gregOf(n)) + '</div>' +
      '<div class="greg" style="margin-top:4px">اليوم ' + num(n) + ' من ' + num(md) + ' • ' + esc(j ? j.title : "") + '</div></div>' +
      progressRing(pct, "التقدّم") + '</div>' +
      '<div class="hero-meta"><span class="pill">' + (streak() > 0 ? num(streak()) + ' يوم متتابع' : 'ابدأ التتابع') + '</span>' +
      '<span class="pill gold">' + num(coreDone(n)) + '/' + num(CORE.length) + ' مهام اليوم</span></div></div>';

    html += sectionTitle("مهام اليوم", "#/journey", "الرحلة");
    html += '<div class="card" style="padding:6px 14px">' +
      taskRow(n, "journey", "رحلة اليوم: " + (j ? j.title : ""), j ? j.goal : "") +
      taskRow(n, "quran", "ورد القرآن", "الجزء " + num(Math.min(n, 30)) + " • متابعة الختمة") +
      taskRow(n, "adhkar", "أذكار الصباح والمساء", "من قسم الأذكار") +
      taskRow(n, "muhasaba", "محاسبة النفس", "خمسة أسئلة في نهاية اليوم") +
      taskRow(n, "tahdhib", "تحدي تهذيب السلوك", (C.tahdhib[n - 1] || "")) +
      taskRow(n, "sadaqah", "صدقة اليوم", "اختيارية — أي عمل صالح", true) +
      '</div>';

    html += '<div class="row" style="gap:8px"><a class="btn grow" href="#/day/' + n + '">افتح يومي</a>' +
      '<a class="btn ghost" href="#/journal">اليوميات</a></div>';

    if (j) html += verseCard(j.ayah, "تأمل اليوم");
    html += hadithCard(hadithOfDay(n), "حديث اليوم");

    html += sectionTitle("وصول سريع");
    html += '<div class="quick">' +
      quickLink("#/journey", "i-journey", "الرحلة") +
      quickLink("#/quran", "i-quran", "القرآن") +
      quickLink("#/adhkar", "i-beads", "الأذكار") +
      quickLink("#/tasbih", "i-beads", "السبحة") +
      quickLink("#/tazkiya", "i-heart", "تزكية النفس") +
      quickLink("#/mental", "i-moon", "الصحة النفسية") +
      quickLink("#/muhasaba", "i-mirror", "المحاسبة") +
      quickLink("#/sadaqah", "i-hand", "الصدقة") +
      quickLink("#/lastten", "i-moon", "العشر الأواخر") +
      '</div>';
    return html;
  };
  function quickLink(href, icon, label) {
    return '<a href="' + href + '"><svg><use href="#' + icon + '"/></svg><span>' + esc(label) + '</span></a>';
  }
  function summaryRows() {
    return '<div class="kv"><span>أيام مكتملة</span><b>' + num(fullDays()) + '</b></div>' +
      '<div class="kv"><span>أيام القرآن</span><b>' + num(countDays("quran")) + '</b></div>' +
      '<div class="kv"><span>أيام الأذكار</span><b>' + num(countDays("adhkar")) + '</b></div>' +
      '<div class="kv"><span>أيام المحاسبة</span><b>' + num(countDays("muhasaba")) + '</b></div>' +
      '<div class="kv"><span>أجزاء الختمة</span><b>' + num(juzCount()) + ' / ٣٠</b></div>' +
      '<div class="kv"><span>صدقات مسجلة</span><b>' + num((S.sadaqah || []).length) + '</b></div>' +
      '<div class="kv"><span>تدوينات اليوميات</span><b>' + num(journalCount()) + '</b></div>';
  }

  /* ---------- MORE ---------- */
  routes.more = function () {
    var items = [
      ["#/adhan", "i-moon", "الأذان ومواقيت الصلاة", "مواقيت اليوم والأذان بصوت الشيخ نصر الدين طوبار"],
      ["#/mahmoum", "i-heart", "للمهموم والحزين", "الهم، الرزق، الأولاد، السعي، فقد طفل — بآيات وقصص الأنبياء"],
      ["#/ruqya", "i-shield", "الرقية والأدعية", "الرقية الشرعية، أدعية الأبناء والذرية، الدنيا والآخرة، والرزق — بمصادرها"],
      ["#/dhikr", "i-beads", "الاستغفار والحمد والصلاة على النبي", "صيغ الاستغفار والحمد والتسبيح والصلاة على النبي ﷺ بمصادرها"],
      ["#/hisn", "i-beads", "حصن المسلم كامل", "١٣٢ بابًا بنصّها وعددها وصوتها"],
      ["#/surahs", "i-quran", "السور كاملة", "الإخلاص ٣ مرات، والفلق، والناس — مكتوبة كاملة"],
      ["#/anasheed", "i-moon", "تواشيح وإنشاد", "النقشبندي وطوبار — تسجيلاتهم الأصلية"],
      ["#/tasbih", "i-beads", "السبحة الإلكترونية", "عدّاد تسبيح كبير مع اهتزاز وحفظ للعدد"],
      ["#/library", "i-book", "المكتبة", "كتب إسلامية ومقالات بقارئ وفهرس وبحث"],
      ["#/tazkiya", "i-heart", "تزكية النفس", "الكبر، الحسد، الغضب… وعلاجها العملي"],
      ["#/mental", "i-moon", "الصحة النفسية", "CBT وDBT، تنفّس، امتنان، مزاج"],
      ["#/muhasaba", "i-mirror", "محاسبة النفس", "خمسة أسئلة يومية"],
      ["#/tahdhib", "i-shield", "تهذيب السلوك", "٣٠ تحديًا يوميًا"],
      ["#/family", "i-family", "الأسرة والعلاقات", "بر، صلة رحم، زوجية، أبناء"],
      ["#/sadaqah", "i-hand", "الصدقة والعمل الصالح", "سجل الصدقات والأفكار"],
      ["#/lastten", "i-moon", "العشر الأواخر", "قيام، دعاء، تحرّي ليلة القدر"],
      ["#/eid", "i-gift", "عيد الفطر", "تقييم الرحلة وخطة الاستمرار"],
      ["#/stats", "i-chart", "الإحصائيات والشارات", "تقدّمك أسبوعيًا وشهريًا"],
      ["#/journal", "i-pen", "اليوميات", "تدويناتك الخاصة على جهازك"],
      ["#/settings", "i-gear", "الإعدادات", "تاريخ البداية، التنبيهات، النسخ"],
      ["#/about", "i-info", "عن التطبيق", "المصادر والتنبيهات المهمة"]
    ];
    var html = sectionTitle("كل الأقسام");
    html += '<div class="card" style="padding:6px 14px">';
    items.forEach(function (it) {
      html += '<a class="item" href="' + it[0] + '" style="display:flex">' +
        '<div class="num" style="background:var(--mint)"><svg style="width:15px;height:15px"><use href="#' + it[1] + '"/></svg></div>' +
        '<div class="body"><b>' + esc(it[2]) + '</b><p>' + esc(it[3]) + '</p></div>' +
        '<div style="color:var(--ink-3)">‹</div></a>';
    });
    html += '</div>';
    html += '<div class="card emerald"><h3 style="color:#fff">معلومة مهمة</h3>' +
      '<p class="sub">هذا التطبيق أداة تربوية للمساعدة الذاتية، وليس بديلًا عن العلاج النفسي أو عن سؤال أهل العلم.</p></div>';
    return html;
  };

  /* ---------- STATS ---------- */
  routes.stats = function () {
    var e = elapsedDays(), md = S.settings.monthDays;
    var bs = badgeState();
    var html = sectionTitle("تقدّمك");
    html += '<div class="card"><div class="row between"><div><b style="font-size:22px;color:var(--emerald)">' + num(overallPct()) + '%</b>' +
      '<div class="sub">من مهام الأيام المنقضية</div></div>' +
      '<div class="sub" style="text-align:left">أيام منقضية: ' + num(e) + '<br>أيام كاملة: ' + num(fullDays()) + '<br>تتابع: ' + num(streak()) + ' يوم</div></div>' +
      '<div class="bar" style="margin-top:12px"><i style="width:' + overallPct() + '%"></i></div></div>';

    html += sectionTitle("آخر ٧ أيام");
    html += '<div class="card"><div class="week">';
    var start = e > 0 ? Math.max(1, e - 6) : 1;
    for (var i = start; i <= Math.max(e, 1); i++) {
      var p = dayPct(i);
      html += '<div class="col"><div class="b ' + (p >= 60 ? "on" : "") + '" style="height:' + Math.max(6, p) + '%"></div>' +
        '<small>' + num(i) + '</small></div>';
    }
    html += '</div><div class="sub center" style="margin-top:8px">نسبة إنجاز المهام الأساسية في كل يوم</div></div>';

    html += sectionTitle("ملخص الشهر");
    html += '<div class="card">' + summaryRows() + '</div>';

    html += sectionTitle("الشارات", "#/eid", "خطة الاستمرار");
    html += '<div class="badges">';
    C.badges.forEach(function (b, idx) {
      var on = !!bs[b.id];
      html += '<div class="badge ' + (on ? "on" : "") + '"><div class="ico">' + num(idx + 1) + '</div>' +
        '<b>' + esc(b.t) + '</b><small>' + esc(b.d) + '</small></div>';
    });
    html += '</div>';
    html += '<div class="notice">الشارات تقدير للاستمرار لا للمقارنة. يوم لم تكتمل فيه المهام ليس فشلًا؛ أكمِل من الغد بلا جلد للنفس.</div>';
    return html;
  };

  /* ---------- JOURNAL ---------- */
  routes.journal = function () {
    var md = S.settings.monthDays, html = sectionTitle("اليوميات", "#/home", "الرئيسية");
    html += '<div class="notice">كل ما تكتبه هنا يُحفظ على جهازك فقط. لا يُرسل إلى أي خادم ولا يطلع عليه أحد.</div>';
    var n = todayIndex();
    if (n >= 1 && n <= md) {
      var d = day(n);
      html += '<div class="card"><h3>تدوينة اليوم ' + num(n) + '</h3>' +
        '<div class="sub" style="margin-bottom:8px">' + esc(gregOf(n)) + '</div>' +
        '<textarea id="jrn" data-day="' + n + '" placeholder="اكتب ما تشعر به، وما تعلمته، وما تريد تغييره…">' + esc(d.journal || "") + '</textarea>' +
        '<button class="btn block" style="margin-top:10px" data-act="saveJournal" data-day="' + n + '">حفظ التدوينة</button></div>';
    }
    html += '<div class="section-title"><h2>التدوينات السابقة</h2></div><div class="card notes-list">';
    var any = false;
    for (var i = md; i >= 1; i--) {
      var dd = S.days[i];
      if (dd && dd.journal && dd.journal.trim().length > 1) {
        any = true;
        html += '<div class="item"><div class="num">' + num(i) + '</div><div class="body"><b>اليوم ' + num(i) + '</b>' +
          '<p>' + esc(dd.journal) + '</p></div></div>';
      }
    }
    if (!any) html += '<p class="muted">لا توجد تدوينات بعد. ابدأ بتدوينة قصيرة اليوم.</p>';
    html += '</div>';
    return html;
  };

  /* ---------- SETTINGS ---------- */
  routes.settings = function () {
    var s = S.settings;
    var html = sectionTitle("الإعدادات");
    html += '<div class="card"><h3>بداية رمضان</h3>' +
      '<p class="sub">التقدير الفلكي لرمضان ١٤٤٨: الاثنين ٨ فبراير ٢٠٢٧. البداية الرسمية تُعلنها دار الإفتاء بعد استطلاع الهلال — عدّل التاريخ هنا عند الإعلان.</p>' +
      '<label class="f">تاريخ أول يوم صيام</label>' +
      '<input type="date" id="startDate" value="' + esc(s.startDate) + '">' +
      '<label class="f">عدد أيام الشهر</label>' +
      '<select id="monthDays"><option value="30"' + (s.monthDays === 30 ? " selected" : "") + '>٣٠ يومًا</option>' +
      '<option value="29"' + (s.monthDays === 29 ? " selected" : "") + '>٢٩ يومًا</option></select>' +
      '<button class="btn block" style="margin-top:12px" data-act="saveSettings">حفظ</button></div>';

    html += '<div class="card"><h3>تنبيهات اختيارية</h3>' +
      '<p class="sub">تذكير يومي بأذكار الصباح والمساء والمهام. يمكن إيقافها في أي وقت.</p>' +
      '<div class="chips"><button class="chip ' + (s.notif ? "on" : "") + '" data-act="toggleNotif">' + (s.notif ? "التنبيهات مفعّلة" : "التنبيهات متوقفة") + '</button></div>' +
      '<div class="row" style="gap:10px"><div class="grow"><label class="f">وقت تذكير الصباح</label><input type="time" id="morning" value="' + esc(s.morning) + '"></div>' +
      '<div class="grow"><label class="f">وقت تذكير المساء</label><input type="time" id="evening" value="' + esc(s.evening) + '"></div></div>' +
      '<button class="btn block" style="margin-top:12px" data-act="saveSettings">حفظ أوقات التنبيه</button>' +
      '<button class="btn ghost block sm" style="margin-top:8px" data-act="testNotif">تجربة تنبيه الآن</button></div>';

    html += '<div class="card"><h3>النسخ الاحتياطي</h3>' +
      '<p class="sub">بياناتك محفوظة على جهازك. صدّر نسخة قبل تحديث التطبيق أو تغيير الهاتف.</p>' +
      '<p class="sub" style="margin-top:2px">للنقل بين الأجهزة أو بين نسخة الويب والتطبيق: اضغط «تصدير التقدم» فينزل ملف صغير، وفي الجهاز التاني اختار «استيراد من ملف» واختار نفس الملف.</p>' +
      '<button class="btn soft block" data-act="exportData">تصدير التقدم (ملف)</button>' +
      '<label class="btn ghost block" style="margin-top:8px;text-align:center;cursor:pointer">استيراد من ملف<input type="file" id="importFile" accept=".json,application/json" style="display:none"></label>' +
      '<label class="f">أو الصق كود النسخة</label>' +
      '<textarea id="importBox" placeholder="الصق محتوى النسخة هنا…"></textarea>' +
      '<button class="btn ghost block sm" style="margin-top:8px" data-act="importData">استيراد واستبدال</button>' +
      '<div class="sub" id="cacheStatus" style="margin-top:10px">المكتبة كلها (١٠ كتب) بتتحفظ على جهازك تلقائيًا بعد أول فتح، وبتشتغل بدون إنترنت.</div></div>';

    html += '<div class="card"><h3>إعادة الضبط</h3><p class="sub">سيتم حذف كل التقدّم والتدوينات من هذا الجهاز.</p>' +
      '<button class="btn danger block" data-act="resetData">حذف كل البيانات</button></div>';
    html += '<div class="card"><a class="row between" href="#/about"><span>عن التطبيق والمصادر</span><span>‹</span></a></div>';
    return html;
  };

  /* ---------- ABOUT ---------- */
  routes.about = function () {
    var a = C.about;
    var html = '<div class="card emerald center"><div class="brand" style="font-size:26px">زَاد</div>' +
      '<div class="sub" style="color:var(--gold-l);margin-bottom:10px">رحلة تزكية النفس</div>' +
      '<div style="font-weight:700">' + esc(C.supervisor) + '</div>' +
      '<div class="sub">' + esc(C.supervisorTitle) + '</div>' +
      '<div class="sub" style="margin-top:8px">الإصدار ' + esc(a.version) + ' • يعمل بدون إنترنت</div></div>';
    html += '<div class="card"><h3>الهدف</h3><p class="muted">تطبيق يعين المسلم على استثمار رمضان في تزكية النفس وتقوية الصلة بالله وتهذيب الأخلاق وبناء العادات الإيجابية، مع مراعاة الجانب النفسي والروحي معًا.</p></div>';
    html += '<div class="card"><h3>المصادر والتوثيق</h3>';
    a.sources.forEach(function (s) { html += '<div class="item"><div class="body"><p>' + esc(s) + '</p></div></div>'; });
    html += '</div>';
    html += '<div class="card"><h3>تنبيهات مهمة</h3>';
    a.notes.forEach(function (s) { html += '<div class="item"><div class="body"><p>' + esc(s) + '</p></div></div>'; });
    html += '</div>';
    html += '<div class="card"><h3>الخصوصية</h3><p class="muted">لا يطلب التطبيق أي بيانات شخصية، ولا يحتوي على إعلانات أو تحليلات، ولا يرسل أي شيء إلى الإنترنت. الصلاحيات المطلوبة: التنبيهات (اختيارية) والاهتزاز فقط.</p></div>';
    return html;
  };

  /* ---------- shared actions ---------- */
  var actions = {
    tick: function (el) {
      var n = +el.getAttribute("data-day"), k = el.getAttribute("data-key");
      var d = day(n);
      d.tasks[k] = !d.tasks[k];
      save();
      haptic(14);
      el.classList.toggle("done", !!d.tasks[k]);
      var ti = todayIndex();
      if (n === ti) {
        var pill = document.querySelector(".hero-meta .pill.gold");
        if (pill) pill.textContent = num(coreDone(ti)) + "/" + num(CORE.length) + " مهام اليوم";
        var ring = document.querySelector(".ring b");
        if (ring) ring.innerHTML = num(overallPct()) + "%<small>التقدّم</small>";
      }
      if (d.tasks[k]) toast(k === "sadaqah" ? "سُجّل عمل صالح اليوم" : "أحسنت، تم تسجيل المهمة");
    },
    saveJournal: function (el) {
      var n = +el.getAttribute("data-day"), ta = document.getElementById("jrn");
      if (!ta) return;
      day(n).journal = ta.value;
      save(); toast("تم حفظ التدوينة على جهازك");
    },
    saveSettings: function () {
      var sd = document.getElementById("startDate"), mdd = document.getElementById("monthDays"),
        mo = document.getElementById("morning"), ev = document.getElementById("evening");
      if (sd && sd.value) S.settings.startDate = sd.value;
      if (mdd) S.settings.monthDays = +mdd.value;
      if (mo && mo.value) S.settings.morning = mo.value;
      if (ev && ev.value) S.settings.evening = ev.value;
      saveNow(); syncReminders(); toast("تم حفظ الإعدادات"); route();
    },
    toggleNotif: function (el) {
      S.settings.notif = !S.settings.notif;
      saveNow(); syncReminders();
      el.classList.toggle("on", S.settings.notif);
      el.textContent = S.settings.notif ? "التنبيهات مفعّلة" : "التنبيهات متوقفة";
      if (S.settings.notif) toast("سيصلك تذكير يومي بأذكار الصباح والمساء");
    },
    testNotif: function () {
      if (window.ZadNative && window.ZadNative.notifyNow) {
        window.ZadNative.notifyNow("زَاد", "هذا تذكير تجريبي: أذكار الصباح والمساء");
        toast("أُرسل تنبيه تجريبي");
      } else toast("التنبيهات تعمل داخل تطبيق الأندرويد فقط");
    },
    exportData: function () {
      var txt = JSON.stringify(S);
      if (window.ZadNative && window.ZadNative.share) { window.ZadNative.share("نسخة زَاد الاحتياطية", txt); return; }
      try {
        var blob = new Blob([txt], { type: "application/json" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "zad-backup.json";
        document.body.appendChild(a); a.click(); a.remove();
        toast("تم تنزيل النسخة");
      } catch (e) { toast("تعذّر التصدير هنا؛ استخدم تطبيق الأندرويد"); }
    },
    importData: function () {
      var box = document.getElementById("importBox");
      if (!box || !box.value.trim()) { toast("الصق محتوى النسخة أولًا"); return; }
      applyImport(box.value);
    },
    resetData: function () {
      if (!confirm("سيتم حذف كل التقدّم والتدوينات من هذا الجهاز. متابعة؟")) return;
      S = defaults(); saveNow(); toast("تم حذف البيانات"); route();
    }
  };

  function applyImport(txt) {
    try {
      var obj = JSON.parse(txt);
      if (!obj || typeof obj !== "object") throw new Error("bad");
      S = merge(defaults(), obj);
      saveNow(); toast("تم الاستيراد بنجاح"); route();
    } catch (e) { toast("الملف غير صالح — تأكد إنه ملف نسخة زَاد"); }
  }
  document.addEventListener("change", function (ev) {
    var f = ev.target;
    if (!f || f.id !== "importFile" || !f.files || !f.files.length) return;
    var fr = new FileReader();
    fr.onload = function () { applyImport(String(fr.result || "")); };
    fr.onerror = function () { toast("تعذّرت قراءة الملف"); };
    fr.readAsText(f.files[0]);
  });

  routes["settings:after"] = function () {
    var el = document.getElementById("cacheStatus");
    if (!el) return;
    function show() {
      if (!("caches" in window)) { el.textContent = "التخزين بدون إنترنت غير مدعوم في هذا المتصفح."; return; }
      caches.keys().then(function (keys) {
        var k = keys.filter(function (x) { return x.indexOf("zad-v") === 0; })[0];
        if (!k) { el.textContent = "لسه بيتجهّز — افتح التطبيق والنت شغال مرة تانية."; return; }
        return caches.open(k).then(function (c) { return c.keys(); }).then(function (reqs) {
          var n = reqs.filter(function (r) { return r.url.indexOf("/books/") !== -1; }).length;
          el.textContent = "الكتب المحفوظة بدون إنترنت: " + num(n) + " من " + num((window.ZAD_BOOKS_TOTAL || 10)) +
            " — كل كتاب بيتحفظ أول مرة تفتحه.";
        });
      }).catch(function () { el.textContent = "تعذّر فحص التخزين."; });
    }
    window.ZAD_CACHE_SHOW = show;
    show();
  };

  function syncReminders() {
    try {
      if (window.ZadNative && window.ZadNative.setReminders) {
        window.ZadNative.setReminders(!!S.settings.notif, S.settings.morning, S.settings.evening);
      }
    } catch (e) {}
  }

  /* ---------- delegation ---------- */
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest("[data-act]");
    if (!el) return;
    var act = el.getAttribute("data-act");
    if (actions[act]) { ev.preventDefault(); actions[act](el, ev); }
  });
  document.addEventListener("change", function (ev) {
    var t = ev.target;
    if (t && t.id === "monthDays") { S.settings.monthDays = +t.value; saveNow(); }
  });
  window.addEventListener("hashchange", route);
  window.addEventListener("beforeunload", saveNow);

  var backBtn = document.getElementById("backBtn");
  if (backBtn) backBtn.addEventListener("click", function () { window.zadHandleBack(); });

  window.zadHandleBack = function () {
    var h = (location.hash || "#/home").replace(/^#\/?/, "");
    var name = h.split("/")[0] || "home";
    if (TABS[name] !== undefined) return false;
    go("#/home");
    return true;
  };

  window.ZAD = {
    get S() { return S; }, set S(v) { S = v; },
    save: save, saveNow: saveNow, esc: esc, num: num, toast: toast, haptic: haptic, go: go,
    todayIndex: todayIndex, day: day, gregOf: gregOf, coreDone: coreDone, dayPct: dayPct,
    overallPct: overallPct, streak: streak, elapsedDays: elapsedDays, juzCount: juzCount,
    countDays: countDays, badgeState: badgeState, earnedBadges: earnedBadges, journalCount: journalCount,
    fullDays: fullDays, CORE: CORE, routes: routes, actions: actions, route: route,
    verseCard: verseCard, hadithCard: hadithCard, hadithOfDay: hadithOfDay, progressRing: progressRing,
    taskRow: taskRow, sectionTitle: sectionTitle, backLink: backLink, syncReminders: syncReminders,
    quickLink: quickLink, parseDate: parseDate
  };

  /* التوجيه يبدأ من app.js بعد تحميل كل الأقسام */
})();
