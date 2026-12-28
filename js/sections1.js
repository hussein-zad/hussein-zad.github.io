/* زَاد – الأقسام: الرحلة، اليوم، القرآن، الأذكار */
(function () {
  "use strict";
  var Z = window.ZAD, C = window.ZAD_CONTENT, D = window.ZAD_DATA;
  var esc = Z.esc, num = Z.num;

  /* ================= الرحلة ================= */
  Z.routes.journey = function () {
    var md = Z.S.settings.monthDays, ti = Z.todayIndex();
    var html = Z.sectionTitle("رحلة ٣٠ يومًا", "#/stats", "الإحصائيات");
    html += '<div class="card emerald"><div class="row between"><div>' +
      '<div style="font-weight:700;font-size:16px">برنامج يومي متدرّج</div>' +
      '<div class="sub">هدف اليوم + مهمة عملية + تأمل إيماني + محاسبة</div></div>' +
      '<div style="text-align:left"><b style="font-size:20px">' + num(Z.overallPct()) + '%</b><div class="sub">إنجاز</div></div></div>' +
      '<div class="bar gold" style="margin-top:12px;background:rgba(255,255,255,.2)"><i style="width:' + Z.overallPct() + '%"></i></div></div>';

    html += '<div class="card"><h3>التقويم الرمضاني</h3><div class="sub" style="margin-bottom:10px">اضغط على أي يوم لفتحه</div><div class="cal">';
    for (var i = 1; i <= md; i++) {
      var p = Z.dayPct(i);
      var cls = p >= 100 ? "done" : (p > 0 ? "part" : "");
      if (i === ti) cls += " today";
      if (i > ti) cls += " future";
      html += '<a class="' + cls + '" href="#/day/' + i + '">' + num(i) + '<small>' + (p >= 100 ? "كامل" : (p > 0 ? num(p) + "%" : "")) + '</small></a>';
    }
    html += '</div></div>';

    html += '<div class="section-title"><h2>أيام الرحلة</h2></div><div class="card" style="padding:6px 14px">';
    C.journey.slice(0, md).forEach(function (d) {
      var st = Z.dayPct(d.n);
      html += '<a class="item" href="#/day/' + d.n + '">' +
        '<div class="num" style="' + (st >= 100 ? "background:var(--emerald);color:#fff" : (st > 0 ? "background:var(--gold-soft);color:#5c4708" : "")) + '">' + num(d.n) + '</div>' +
        '<div class="body"><b>' + esc(d.title) + '</b><p>' + esc(d.goal) + '</p></div>' +
        '<div style="color:var(--ink-3)">‹</div></a>';
    });
    html += '</div>';
    return html;
  };

  /* ================= يوم ================= */
  Z.routes.day = function (arg) {
    var n = Math.max(1, Math.min(+arg || 1, Z.S.settings.monthDays));
    var j = C.journey[n - 1] || C.journey[0];
    var d = Z.day(n);
    var html = Z.backLink("#/journey", "الرحلة");
    html += '<div class="card emerald"><div class="sub" style="color:var(--gold-l)">اليوم ' + num(n) + ' من ' + num(Z.S.settings.monthDays) + '</div>' +
      '<h1 style="color:#fff">' + esc(j.title) + '</h1>' +
      '<div class="sub">' + esc(Z.gregOf(n)) + '</div></div>';

    html += '<div class="card gold"><h3>هدف اليوم</h3><p>' + esc(j.goal) + '</p>' +
      '<div class="hr"></div><h3>المهمة العملية</h3><p>' + esc(j.task) + '</p></div>';

    html += Z.verseCard(j.ayah, "التأمل الإيماني");
    html += '<div class="card"><h3>تأمل اليوم بكلماتك</h3>' +
      '<textarea id="vnote" placeholder="ما الذي لمس قلبك في هذه الآية اليوم؟">' + esc(d.verseNote || "") + '</textarea>' +
      '<button class="btn block sm" style="margin-top:10px" data-act="saveVerseNote" data-day="' + n + '">حفظ التأمل</button></div>';

    html += Z.hadithCard(Z.hadithOfDay(n), "حديث اليوم");

    html += Z.sectionTitle("مهام اليوم");
    html += '<div class="card" style="padding:6px 14px">' +
      Z.taskRow(n, "journey", "أتممت هدف اليوم ومهمته", j.title) +
      Z.taskRow(n, "quran", "ورد القرآن", "الجزء " + num(Math.min(n, 30))) +
      Z.taskRow(n, "adhkar", "أذكار الصباح والمساء", "من قسم الأذكار") +
      Z.taskRow(n, "muhasaba", "محاسبة النفس", "أسفل الصفحة") +
      Z.taskRow(n, "tahdhib", "تحدي التهذيب", C.tahdhib[n - 1] || "") +
      Z.taskRow(n, "sadaqah", "صدقة أو عمل صالح", "اختياري", true) +
      '</div>';

    html += '<div class="card"><h3>تحدي تهذيب السلوك</h3><p class="muted">' + esc(C.tahdhib[n - 1] || "") + '</p></div>';

    html += '<div class="card"><h3>محاسبة النفس</h3><div class="sub" style="margin-bottom:8px">أجب بصدق، ولا تجلد نفسك.</div>';
    C.muhasaba.forEach(function (q) {
      html += '<label class="f">' + esc(q.q) + '</label>' +
        '<textarea data-mh="' + q.id + '" data-day="' + n + '" placeholder="اكتب باختصار…">' + esc(d.muhasaba[q.id] || "") + '</textarea>';
    });
    html += '<button class="btn block" style="margin-top:12px" data-act="saveMuhasaba" data-day="' + n + '">حفظ المحاسبة</button></div>';

    html += '<div class="card"><h3>يوميات اليوم ' + num(n) + '</h3>' +
      '<textarea id="jrn" data-day="' + n + '" placeholder="ماذا تعلمت اليوم؟">' + esc(d.journal || "") + '</textarea>' +
      '<button class="btn ghost block sm" style="margin-top:10px" data-act="saveJournal" data-day="' + n + '">حفظ التدوينة</button></div>';

    html += '<div class="row" style="gap:8px">' +
      (n > 1 ? '<a class="btn ghost grow" href="#/day/' + (n - 1) + '">اليوم السابق</a>' : '') +
      (n < Z.S.settings.monthDays ? '<a class="btn grow" href="#/day/' + (n + 1) + '">اليوم التالي</a>' : '') + '</div>';
    return html;
  };

  /* ================= القرآن ================= */
  Z.routes.quran = function () {
    var ti = Z.todayIndex(), md = Z.S.settings.monthDays;
    var juz = Math.min(Math.max(ti, 1), 30);
    var jinfo = D.juzs[juz - 1] || { surah: "", ayah: 1 };
    var html = Z.sectionTitle("القرآن الكريم", "#/stats", "الختمة");
    html += '<div class="card emerald"><div class="row between"><div><div class="sub" style="color:var(--gold-l)">ورد اليوم</div>' +
      '<div style="font-weight:700;font-size:17px">الجزء ' + num(juz) + '</div>' +
      '<div class="sub">يبدأ من ' + esc(jinfo.surah) + ' – الآية ' + num(jinfo.ayah) + '</div></div>' +
      '<div style="text-align:left"><b style="font-size:20px">' + num(Z.juzCount()) + '/٣٠</b><div class="sub">أجزاء</div></div></div>' +
      '<button class="btn gold block" style="margin-top:12px" data-act="tickJuz" data-juz="' + juz + '">' +
      (Z.S.khatma[juz] ? "تم ورد اليوم — إلغاء" : "أتممت ورد اليوم") + '</button></div>';

    html += '<div class="card"><div class="row between"><h3 style="margin:0">متابعة الختمة</h3><span class="sub">' + num(Z.juzCount()) + ' من ٣٠</span></div>' +
      '<div class="bar gold" style="margin:10px 0"><i style="width:' + Math.round(Z.juzCount() / 30 * 100) + '%"></i></div>' +
      '<div class="cal">';
    for (var i = 1; i <= 30; i++) {
      var on = !!Z.S.khatma[i];
      html += '<a class="' + (on ? "done" : "") + '" href="javascript:void(0)" data-act="tickJuz" data-juz="' + i + '">' + num(i) + '</a>';
    }
    html += '</div><div class="sub" style="margin-top:8px">اضغط على الجزء لتسجيل إتمامه</div></div>';

    html += Z.verseCard((C.journey[Math.max(ti, 1) - 1] || C.journey[0]).ayah, "آية اليوم");
    html += Z.hadithCard(Z.hadithOfDay(Math.max(ti, 1)), "فضل القرآن والنية");

    html += '<div class="card"><h3>آية تدبّرتها</h3>' +
      '<label class="f">اختر الآية</label><select id="vref">';
    Object.keys(D.ayahs).forEach(function (k) {
      var a = D.ayahs[k];
      html += '<option value="' + k + '">' + esc(a.surah) + ' – ' + num(a.ayah) + '</option>';
    });
    html += '</select>' +
      '<label class="f">ملاحظتك</label><textarea id="vtext" placeholder="ما الفائدة التي وقفت عليها؟"></textarea>' +
      '<button class="btn block" style="margin-top:10px" data-act="addVerseNote">إضافة إلى الآيات المتدبرة</button></div>';

    html += '<div class="section-title"><h2>الآيات المتدبرة</h2><span class="sub">' + num(Z.S.verseNotes.length) + '</span></div><div class="card notes-list">';
    if (!Z.S.verseNotes.length) html += '<p class="muted">لم تسجّل تدبرًا بعد.</p>';
    Z.S.verseNotes.slice().reverse().forEach(function (v) {
      var a = D.ayahs[v.ref];
      html += '<div class="item"><div class="body"><b>' + esc(a ? a.surah : v.ref) + (a ? " – " + num(a.ayah) : "") + '</b>' +
        '<p>' + esc(v.note) + '</p><p class="sub">' + esc(v.date) + '</p></div>' +
        '<button class="chip" data-act="delVerseNote" data-id="' + esc(v.id) + '">حذف</button></div>';
    });
    html += '</div>';

    html += '<div class="card"><h3>فوائد دونتها</h3>' +
      '<textarea id="ftext" placeholder="فائدة من درس، أو خطبة، أو تدبر…"></textarea>' +
      '<button class="btn block sm" style="margin-top:10px" data-act="addFawaid">حفظ الفائدة</button></div>';
    html += '<div class="card notes-list">';
    if (!Z.S.fawaid.length) html += '<p class="muted">لا فوائد محفوظة بعد.</p>';
    Z.S.fawaid.slice().reverse().forEach(function (f) {
      html += '<div class="item"><div class="body"><p>' + esc(f.text) + '</p><p class="sub">' + esc(f.date) + '</p></div>' +
        '<button class="chip" data-act="delFawaid" data-id="' + esc(f.id) + '">حذف</button></div>';
    });
    html += '</div>';
    return html;
  };

  /* ================= الأذكار ================= */
  var adhTab = "morning";
  /* وقت الأذكار: الصباح من الفجر للمغرب، والمساء من المغرب للفجر */
  function adhkarWindowTab() {
    try {
      var T = (window.ISL_ADHAN && window.ISL_ADHAN.todayTimes) ? window.ISL_ADHAN.todayTimes() : null;
      if (!T || !T.length) return null;
      var f = -1, mg = -1;
      T.forEach(function (t, i) {
        if (!t || !t.n) return;
        if (f < 0 && t.n.indexOf("فجر") >= 0) f = i;
        if (mg < 0 && t.n.indexOf("مغرب") >= 0) mg = i;
      });
      if (f < 0) f = 0;
      if (mg < 0) mg = 4;
      if (!T[f] || !T[mg]) return null;
      var d = new Date(), now = d.getHours() * 60 + d.getMinutes();
      return (now >= T[f].min && now < T[mg].min) ? "morning" : "evening";
    } catch (e) { return null; }
  }

  var TAB_NAMES = { morning: "أذكار الصباح", evening: "أذكار المساء", sleep: "أذكار النوم", prayer: "بعد الصلاة", duas: "أدعية مأثورة" };

  function counts() {
    var a = Z.S.adhkarCounts;
    if (!a || typeof a !== "object" || !a.date) a = Z.S.adhkarCounts = { date: todayStr(), c: {} };
    if (a.date !== todayStr()) { a.date = todayStr(); a.c = {}; Z.save(); }
    if (!a.c) a.c = {};
    return a.c;
  }
  function todayStr() {
    var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function catItems(tab) { return C.adhkar[tab] || []; }
  function catDone(tab) {
    var c = counts(), items = catItems(tab);
    if (!items.length) return false;
    return items.every(function (it) { return (c[it.id] || 0) >= it.count; });
  }

  Z.routes.adhkar = function (arg) {
    if (arg === "subh") adhTab = "morning";
    else if (arg === "masa") adhTab = "evening";
    var html = Z.sectionTitle("الأذكار والدعاء");
    /* أبواب الأذكار الموسّعة */
    html += '<div class="card" style="padding:12px 14px">' +
      '<a class="item" href="#/adhkar/subh" style="display:flex"><div class="body"><b>☀ أذكار الصباح</b><p>فولدر لوحده بترتيب السنة — تشغيل ذكر ذكر أو الكل، وتحميل الصوت</p></div><div style="color:var(--ink-3)">‹</div></a>' +
      '<a class="item" href="#/adhkar/masa" style="display:flex"><div class="body"><b>☾ أذكار المساء</b><p>فولدر لوحده بترتيب السنة — تشغيل ذكر ذكر أو الكل، وتحميل الصوت</p></div><div style="color:var(--ink-3)">‹</div></a>' +
      '</div><div class="card" style="padding:12px 14px">' +
      '<a class="item" href="#/mahmoum" style="display:flex"><div class="body"><b>للمهموم والحزين</b><p>الهم، الرزق، الأولاد، السعي، فقد طفل — بآيات وقصص الأنبياء</p></div><div style="color:var(--ink-3)">‹</div></a>' +
      '<a class="item" href="#/ruqya" style="display:flex"><div class="body"><b>الرقية والأدعية</b><p>الرقية الشرعية، أدعية الذرية، الدنيا والآخرة، والرزق — بمصادرها</p></div><div style="color:var(--ink-3)">‹</div></a>' +
      '<a class="item" href="#/dhikr" style="display:flex"><div class="body"><b>الاستغفار والحمد</b><p>صيغ الاستغفار والحمد والتسبيح والصلاة على النبي ﷺ بمصادرها</p></div><div style="color:var(--ink-3)">‹</div></a>' +
      '<a class="item" href="#/hisn" style="display:flex"><div class="body"><b>حصن المسلم كامل</b><p>١٣٢ بابًا بنصّها وعددها وصوتها</p></div><div style="color:var(--ink-3)">‹</div></a>' +
      '<a class="item" href="#/surahs" style="display:flex"><div class="body"><b>السور كاملة</b><p>الإخلاص ٣ مرات، والفلق، والناس — مكتوبة كاملة</p></div><div style="color:var(--ink-3)">‹</div></a>' +
      '<a class="item" href="#/anasheed" style="display:flex"><div class="body"><b>تواشيح وإنشاد</b><p>النقشبندي وطوبار</p></div><div style="color:var(--ink-3)">‹</div></a>' +
      '</div>';
    var nowTab = adhkarWindowTab();
    if (nowTab) {
      html += '<div class="sub" style="margin:2px 0 8px">' + (nowTab === "morning"
        ? "دلوقتي وقت أذكار الصباح (من الفجر للمغرب)"
        : "دلوقتي وقت أذكار المساء (من المغرب للفجر)") + '</div>';
    }
    html += '<div class="chips">';
    Object.keys(TAB_NAMES).forEach(function (k) {
      var lbl = esc(TAB_NAMES[k]) + (nowTab === k ? ' · دلوقتي' : '');
      html += '<button class="chip ' + (adhTab === k ? "on" : "") + '" data-act="adhTab" data-tab="' + k + '">' + lbl + '</button>';
    });
    html += '</div>';

    var items = catItems(adhTab), c = counts();
    var doneAll = catDone(adhTab);
    html += '<div class="card"><div class="row between"><h3 style="margin:0">' + esc(TAB_NAMES[adhTab]) + '</h3>' +
      '<span class="sub" id="adhProgress">' + num(items.filter(function (it) { return (c[it.id] || 0) >= it.count; }).length) + ' / ' + num(items.length) + '</span></div>' +
      '<button class="btn ' + (doneAll ? "soft" : "ghost") + ' block sm" style="margin-top:10px" data-act="markAdhkar" data-tab="' + adhTab + '">' +
      (doneAll ? "أتممت هذا القسم اليوم" : "تسجيل إتمام هذا القسم") + '</button>' +
      '<button class="btn ghost block sm" style="margin-top:8px" data-act="playTab" data-tab="' + adhTab + '">▶ اسمع القسم كله ورا بعض</button>' +
      ((adhTab === "morning" || adhTab === "evening") ? '<button class="btn ghost block sm" style="margin-top:8px" data-act="dlTab" data-tab="' + adhTab + '">⤓ تحميل صوت ' + (adhTab === "morning" ? "الصباح" : "المساء") + '</button>' : '') +
      '</div>';

    items.forEach(function (it, idx) {
      var cnt = c[it.id] || 0;
      var done = cnt >= it.count;
      var ayah = it.ref ? ((window.ZAD_DATA.ayahs || {})[it.ref] || null) : null;
      var body = ayah ? ayah.text : it.text;
      var src = it.src || (ayah ? (ayah.surah + ' – الآية ' + num(ayah.ayah)) : '');
      html += '<div class="dhikr"><div class="row between" style="margin-bottom:6px"><span class="sub">' + num(idx + 1) + '</span>' +
        '<span class="sub">' + (it.count > 1 ? "يُقال " + num(it.count) + " مرة" : "مرة واحدة") + '</span></div>' +
        '<div class="txt">' + esc(body) + '</div>' +
        (src ? '<div class="src">' + esc(src) + '</div>' : '') +
        '<div class="foot">' +
        (adhTab === "duas" ? '<button class="count-btn ' + (cnt ? "done" : "") + '" data-act="incDhikr" data-id="' + it.id + '" data-max="' + it.count + '">' + (cnt ? "تم الدعاء" : "دعوتُ بها") + '</button>'
          : '<button class="count-btn ' + (done ? "done" : "") + '" data-act="incDhikr" data-id="' + it.id + '" data-max="' + it.count + '">' + (done ? "تم" : num(cnt) + " / " + num(it.count)) + '</button>') +
        ((window.ZAD_ADHKAR_NEW && ZAD_ADHKAR_NEW(adhTab, idx)) || (window.ZAD_ADHKAR_AUDIO && ZAD_ADHKAR_AUDIO.has(it.id)) ? '<button class="count-btn" data-act="playDhikr" data-id="' + it.id + '" data-tab="' + adhTab + '" data-idx="' + idx + '" data-title="' + esc(src || "ذكر") + '">▶</button>' : '') +
        (cnt > 0 && !done ? '<span class="sub">اضغط للتسبيح</span>' : '') +
        '</div></div>';
    });

    /* المسبحة: رابط للشاشة المخصصة */
    var t = Z.S.tasbih || { count: 0, target: 33, total: 0 };
    html += Z.sectionTitle("المسبحة الإلكترونية");
    html += '<a class="card tasbih-cta" href="#/tasbih">' +
      '<div class="row between"><div><b style="font-size:16px">افتح السبحة</b>' +
      '<div class="sub">عدّاد كبير + اهتزاز مع كل عدّة</div></div>' +
      '<div class="tc-num">' + num(t.count || 0) + '</div></div>' +
      '<div class="sub" style="margin-top:6px">الهدف ' + num(t.target || 33) + ' • الإجمالي ' + num(t.total || 0) + '</div></a>';
    html += '<div class="notice">الأذكار الواردة من الصحيحين والسنن مع ذكر المصدر. ما لم يثبت مصدره لم يُذكر هنا.</div>';
    return html;
  };

  /* ================= actions ================= */
  Object.assign(Z.actions, {
    saveVerseNote: function (el) {
      var n = +el.getAttribute("data-day"), ta = document.getElementById("vnote");
      if (!ta) return;
      Z.day(n).verseNote = ta.value; Z.save(); Z.toast("تم حفظ التأمل");
    },
    saveMuhasaba: function (el) {
      var n = +el.getAttribute("data-day"), d = Z.day(n), any = false;
      document.querySelectorAll("[data-mh]").forEach(function (ta) { d.muhasaba[ta.getAttribute("data-mh")] = ta.value; if (ta.value.trim()) any = true; });
      if (any) d.tasks.muhasaba = true;
      Z.save(); Z.toast("تم حفظ المحاسبة" + (any ? " وتسجيل المهمة" : "")); Z.route();
    },
    tickJuz: function (el) {
      var j = +el.getAttribute("data-juz");
      Z.S.khatma[j] = !Z.S.khatma[j];
      if (Z.S.khatma[j]) {
        var n = Z.todayIndex();
        if (n >= 1 && n <= Z.S.settings.monthDays) Z.day(n).tasks.quran = true;
        Z.toast("تم تسجيل الجزء " + num(j));
      }
      Z.save(); Z.haptic(); Z.route();
    },
    addVerseNote: function () {
      var sel = document.getElementById("vref"), ta = document.getElementById("vtext");
      if (!sel || !ta || !ta.value.trim()) { Z.toast("اكتب ملاحظتك أولًا"); return; }
      Z.S.verseNotes.push({ id: "v" + Date.now(), ref: sel.value, note: ta.value.trim(), date: todayStr() });
      Z.save(); Z.toast("أُضيفت الآية المتدبرة"); Z.route();
    },
    delVerseNote: function (el) {
      var id = el.getAttribute("data-id");
      Z.S.verseNotes = Z.S.verseNotes.filter(function (v) { return v.id !== id; });
      Z.save(); Z.route();
    },
    addFawaid: function () {
      var ta = document.getElementById("ftext");
      if (!ta || !ta.value.trim()) { Z.toast("اكتب الفائدة أولًا"); return; }
      Z.S.fawaid.push({ id: "f" + Date.now(), text: ta.value.trim(), date: todayStr() });
      Z.save(); Z.toast("حُفظت الفائدة"); Z.route();
    },
    delFawaid: function (el) {
      var id = el.getAttribute("data-id");
      Z.S.fawaid = Z.S.fawaid.filter(function (f) { return f.id !== id; });
      Z.save(); Z.route();
    },
    adhTab: function (el) { adhTab = el.getAttribute("data-tab"); Z.route(); },
    incDhikr: function (el) {
      var id = el.getAttribute("data-id"), max = +el.getAttribute("data-max") || 1;
      var c = counts();
      c[id] = Math.min((c[id] || 0) + 1, max);
      Z.save(); Z.haptic(12);
      var done = c[id] >= max;
      /* التحديث في مكانه: الصفحة ما تترسمش تاني، فمافيش رجوع لفوق */
      if (adhTab === "duas") {
        el.textContent = done ? "تم الدعاء" : "دعوتُ بها";
      } else {
        el.textContent = done ? "تم" : num(c[id]) + " / " + num(max);
      }
      if (done) el.classList.add("done"); else el.classList.remove("done");
      var prog = document.getElementById("adhProgress");
      if (prog) {
        var its = catItems(adhTab), got = 0;
        for (var i = 0; i < its.length; i++) { if ((c[its[i].id] || 0) >= its[i].count) got++; }
        prog.textContent = num(got) + " / " + num(its.length);
      }
      if (done) {
        Z.toast("تم ✓");
        if (catDone(adhTab)) {
          var n = Z.todayIndex();
          if (n >= 1 && n <= Z.S.settings.monthDays) { Z.day(n).tasks.adhkar = true; Z.save(); }
        }
      }
    },
    markAdhkar: function (el) {
      var tab = el.getAttribute("data-tab"), c = counts();
      var done = catDone(tab);
      catItems(tab).forEach(function (it) { c[it.id] = done ? 0 : it.count; });
      var n = Z.todayIndex();
      if (!done && n >= 1 && n <= Z.S.settings.monthDays && (tab === "morning" || tab === "evening")) {
        Z.day(n).tasks.adhkar = true;
      }
      Z.save(); Z.toast(done ? "تم إلغاء التسجيل" : "تم تسجيل الأذكار"); Z.route();
    },
    setTarget: function (el) { Z.S.tasbih.target = +el.getAttribute("data-target"); Z.save(); Z.route(); },
    tasbihTap: function () {
      var t = Z.S.tasbih;
      t.count = (t.count || 0) + 1; t.total = (t.total || 0) + 1;
      Z.save(); Z.haptic(10);
      if (t.count >= t.target) { Z.toast("بلغت " + num(t.target) + " — تقبّل الله"); t.count = 0; Z.save(); }
      var el = document.querySelector(".tasbih .num");
      if (el) el.textContent = num(t.count);
    },
    tasbihReset: function () { Z.S.tasbih.count = 0; Z.save(); Z.route(); }
  });
})();
