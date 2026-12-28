/* زَاد – السبحة الإلكترونية */
(function () {
  "use strict";
  var Z = window.ZAD, C = window.ZAD_CONTENT;
  var esc = Z.esc, num = Z.num;

  function todayStr() {
    var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function T() {
    var S = Z.S;
    if (!S.tasbih) S.tasbih = { count: 0, target: 33, total: 0, cycles: 0, phrase: "subhan", date: todayStr() };
    var t = S.tasbih;
    if (t.target === undefined) t.target = 33;
    if (t.total === undefined) t.total = 0;
    if (t.cycles === undefined) t.cycles = 0;
    if (!t.phrase) t.phrase = "subhan";
    if (t.date !== todayStr()) { t.date = todayStr(); t.total = 0; t.cycles = 0; Z.save(); }
    return t;
  }
  function phrase() {
    var t = T();
    for (var i = 0; i < (C.tasbihPhrases || []).length; i++) if (C.tasbihPhrases[i].id === t.phrase) return C.tasbihPhrases[i];
    return { id: "subhan", text: "سُبْحَانَ اللَّهِ", short: "سبحان الله" };
  }

  Z.routes.tasbih = function () {
    var t = T(), ph = phrase();
    var pct = t.target > 0 ? Math.min(100, Math.round(t.count / t.target * 100)) : 0;
    var html = Z.sectionTitle("السبحة الإلكترونية", "#/adhkar", "الأذكار");
    html += '<div class="chips" style="margin-bottom:12px">';
    (C.tasbihPhrases || []).forEach(function (p) {
      html += '<button class="chip ' + (t.phrase === p.id ? "on" : "") + '" data-act="tsPhrase" data-id="' + p.id + '">' + esc(p.short) + '</button>';
    });
    html += '</div>';

    html += '<div class="card tasbih-screen">' +
      '<div class="ts-phrase">' + esc(ph.text) + '</div>' +
      '<div class="ts-ring" id="tsRing" style="--p:' + pct + '" data-act="tsTap">' +
      '<div class="ts-inner"><div class="ts-count" id="tsCount">' + num(t.count) + '</div>' +
      '<div class="ts-target" id="tsTarget">' + (t.target > 0 ? "من " + num(t.target) : "عدّ حر") + '</div></div>' +
      '</div>' +
      '<div class="sub center" style="margin-top:10px">اضغط الدائرة للتسبيح — اهتزاز خفيف مع كل عدّة</div>' +
      '<div class="chips" style="justify-content:center;margin-top:12px">' +
      [33, 99, 1000, 0].map(function (v) {
        var label = v === 0 ? "حر" : num(v);
        return '<button class="chip gold ' + (t.target === v ? "on" : "") + '" data-act="tsTarget" data-v="' + v + '">' + label + '</button>';
      }).join("") + '</div>' +
      '<div class="row" style="gap:8px;margin-top:12px">' +
      '<button class="btn ghost grow" data-act="tsReset">تصفير العدّاد</button>' +
      '<button class="btn grow" data-act="tsSave">حفظ</button></div>' +
      '</div>';

    html += '<div class="card"><div class="kv"><span>الجولات المكتملة اليوم</span><b id="tsCycles">' + num(t.cycles) + '</b></div>' +
      '<div class="kv"><span>إجمالي التسبيح اليوم</span><b id="tsTotal">' + num(t.total) + '</b></div>' +
      '<div class="kv"><span>الهدف الحالي</span><b id="tsTargetRow">' + (t.target > 0 ? num(t.target) : "حر") + '</b></div>' +
      '<p class="sub" style="margin-top:10px">العدّاد محفوظ على جهازك، ولو قفلت التطبيق وفتحته تاني هتلاقي العدد زي ما هو. الإجمالي والجولات بيبدأوا من جديد كل يوم.</p></div>';

    html += '<div class="notice">فضل التسبيح: «كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ، ثَقِيلَتَانِ فِي الْمِيزَانِ» — رواه مسلم ٦٦٨٠</div>';
    return html;
  };

  function paint() {
    var t = T(), ph = phrase();
    var c = document.getElementById("tsCount");
    var tg = document.getElementById("tsTarget");
    var ring = document.getElementById("tsRing");
    var cy = document.getElementById("tsCycles");
    var tot = document.getElementById("tsTotal");
    var row = document.getElementById("tsTargetRow");
    var pct = t.target > 0 ? Math.min(100, Math.round(t.count / t.target * 100)) : 0;
    if (c) c.textContent = num(t.count);
    if (tg) tg.textContent = t.target > 0 ? "من " + num(t.target) : "عدّ حر";
    if (ring) ring.style.setProperty("--p", pct);
    if (cy) cy.textContent = num(t.cycles);
    if (tot) tot.textContent = num(t.total);
    if (row) row.textContent = t.target > 0 ? num(t.target) : "حر";
    var phEl = document.querySelector(".ts-phrase");
    if (phEl) phEl.textContent = ph.text;
  }

  Object.assign(Z.actions, {
    tsTap: function () {
      var t = T();
      t.count = (t.count || 0) + 1;
      t.total = (t.total || 0) + 1;
      Z.haptic(12);
      var completed = false;
      if (t.target > 0 && t.count >= t.target) {
        t.cycles = (t.cycles || 0) + 1;
        t.count = 0;
        completed = true;
      }
      Z.save();
      if (completed) { Z.haptic(60); Z.toast("تمت الجولة " + num(t.cycles) + " — تقبّل الله"); }
      paint();
    },
    tsTarget: function (el) {
      var v = +el.getAttribute("data-v");
      var t = T();
      t.target = v; t.count = 0;
      Z.save(); Z.route();
    },
    tsPhrase: function (el) {
      var t = T();
      t.phrase = el.getAttribute("data-id");
      Z.save(); Z.route();
    },
    tsReset: function () {
      var t = T();
      t.count = 0;
      Z.save(); Z.toast("تم تصفير العدّاد"); Z.route();
    },
    tsSave: function () { Z.saveNow(); Z.toast("تم حفظ العدد على جهازك"); }
  });
})();
