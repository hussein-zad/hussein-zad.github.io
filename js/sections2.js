/* زَاد – الأقسام: تزكية النفس، الصحة النفسية، المحاسبة، التهذيب، الأسرة، الصدقة، العشر، العيد */
(function () {
  "use strict";
  var Z = window.ZAD, C = window.ZAD_CONTENT;
  var esc = Z.esc, num = Z.num;

  function tstr() {
    var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function ti() { var n = Z.todayIndex(); return (n >= 1 && n <= Z.S.settings.monthDays) ? n : 0; }

  /* ================= تزكية النفس ================= */
  Z.routes.tazkiya = function () {
    var html = Z.sectionTitle("تزكية النفس", "#/mental", "الصحة النفسية");
    html += '<div class="card emerald"><div style="font-weight:700;font-size:16px">برنامج عملي</div>' +
      '<div class="sub">أمراض القلب تُعالَج بالعلم والعمل والمجاهدة، لا بالتمني. اختر خُلُقًا واحدًا هذا الأسبوع واعمل عليه.</div></div>';
    html += '<div class="section-title"><h2>ما يُطهَّر منه</h2></div><div class="card" style="padding:6px 14px">';
    C.tazkiya.filter(function (t) { return t.type === "vice"; }).forEach(function (t) {
      var st = Z.S.tazkiya[t.id];
      html += '<a class="item" href="#/trait/' + t.id + '"><div class="num">' +
        (st && st.count ? num(st.count) : "•") + '</div><div class="body"><b>' + esc(t.name) + '</b><p>' + esc(t.desc) + '</p></div><div style="color:var(--ink-3)">‹</div></a>';
    });
    html += '</div>';
    html += '<div class="section-title"><h2>ما يُتحلّى به</h2></div><div class="card" style="padding:6px 14px">';
    C.tazkiya.filter(function (t) { return t.type === "virtue"; }).forEach(function (t) {
      var st = Z.S.tazkiya[t.id];
      html += '<a class="item" href="#/trait/' + t.id + '"><div class="num" style="background:var(--gold-soft);color:#5c4708">' +
        (st && st.count ? num(st.count) : "•") + '</div><div class="body"><b>' + esc(t.name) + '</b><p>' + esc(t.desc) + '</p></div><div style="color:var(--ink-3)">‹</div></a>';
    });
    html += '</div>';
    html += Z.verseCard("91:9", "قاعدة الباب");
    return html;
  };

  Z.routes.trait = function (id) {
    var t = C.tazkiya.filter(function (x) { return x.id === id; })[0];
    if (!t) return Z.backLink("#/tazkiya", "تزكية النفس") + '<div class="card">لم يُعثر على الخلق المطلوب.</div>';
    var st = Z.S.tazkiya[t.id] || { count: 0, last: "" };
    var html = Z.backLink("#/tazkiya", "تزكية النفس");
    html += '<div class="card emerald"><div class="sub" style="color:var(--gold-l)">' + (t.type === "vice" ? "تطهير" : "تحلٍّ") + '</div>' +
      '<h1 style="color:#fff">' + esc(t.name) + '</h1><div class="sub">' + esc(t.desc) + '</div></div>';
    html += '<div class="card"><h3>علاماته في نفسي</h3>';
    t.signs.forEach(function (s) { html += '<div class="item"><div class="num">✓</div><div class="body"><p>' + esc(s) + '</p></div></div>'; });
    html += '</div>';
    html += '<div class="card gold"><h3>خطوات عملية</h3>';
    t.steps.forEach(function (s, i) { html += '<div class="item"><div class="num">' + num(i + 1) + '</div><div class="body"><p>' + esc(s) + '</p></div></div>'; });
    html += '</div>';
    html += '<div class="card"><div class="hadith">«' + esc(t.ev.text) + '»</div><div class="hadith-ref">' + esc(t.ev.ref) + '</div></div>';
    html += '<div class="card"><h3>تسجيل العمل عليه</h3><p class="sub">عدد المرات التي عملت فيها على هذا الخلق: ' + num(st.count || 0) + (st.last ? ' • آخر مرة ' + esc(st.last) : '') + '</p>' +
      '<button class="btn block" data-act="traitWork" data-id="' + t.id + '">عملت على هذا اليوم</button></div>';
    return html;
  };

  /* ================= الصحة النفسية ================= */
  var breathTimer = null;
  function stopBreath() { if (breathTimer) { clearTimeout(breathTimer); clearInterval(breathTimer); breathTimer = null; } }
  window.addEventListener("hashchange", stopBreath);

  Z.routes.mental = function () {
    var m = C.mental, S = Z.S.mental, today = tstr(), n = ti();
    var mood = (S.mood && S.mood[today]) || 0;
    var gr = (S.gratitude && S.gratitude[today]) || { g1: "", g2: "", g3: "" };
    var html = Z.sectionTitle("الصحة النفسية في رمضان");
    html += '<div class="notice danger">' + esc(m.disclaimer) + '</div>';

    html += '<div class="card"><h3>كيف حالك اليوم؟</h3><div class="sub" style="margin-bottom:8px">قيّم شعورك العام من ١ إلى ١٠</div>' +
      '<div class="chips">';
    for (var i = 1; i <= 10; i++) {
      html += '<button class="chip ' + (mood === i ? "on" : "") + '" data-act="setMood" data-v="' + i + '">' + num(i) + '</button>';
    }
    html += '</div>' + (mood ? '<p class="sub">سُجّل اليوم: ' + num(mood) + ' / ١٠</p>' : '') + '</div>';

    html += '<div class="card"><h3>الامتنان</h3><p class="sub">ثلاثة أشياء تشكر الله عليها اليوم</p>';
    m.gratitude.forEach(function (q, idx) {
      var key = "g" + (idx + 1);
      html += '<label class="f">' + esc(q) + '</label><input type="text" data-gr="' + key + '" value="' + esc(gr[key] || "") + '" placeholder="اكتب هنا…">';
    });
    html += '<button class="btn block" style="margin-top:12px" data-act="saveGratitude">حفظ الامتنان</button></div>';

    html += '<div class="card"><h3>تسجيل الفكرة (CBT)</h3><p class="sub">عندما تضيق بك فكرة، اكتبها وحلّلها خطوة بخطوة.</p>';
    m.thoughtRecord.fields.forEach(function (f) {
      html += '<label class="f">' + esc(f.label) + '</label>' +
        (f.id === "situation" || f.id === "thought" ? '<textarea id="tr_' + f.id + '" placeholder="' + esc(f.ph) + '"></textarea>'
          : '<input type="text" id="tr_' + f.id + '" placeholder="' + esc(f.ph) + '">');
    });
    html += '<button class="btn block" style="margin-top:12px" data-act="saveThought">حفظ التسجيل</button></div>';

    if (S.thoughts && S.thoughts.length) {
      html += '<div class="section-title"><h2>تسجيلاتي</h2><span class="sub">' + num(S.thoughts.length) + '</span></div><div class="card notes-list">';
      S.thoughts.slice().reverse().forEach(function (t) {
        html += '<div class="item"><div class="body"><b>' + esc(t.situation || "تسجيل") + '</b>' +
          '<p><b>الفكرة:</b> ' + esc(t.thought || "") + '</p>' +
          (t.balanced ? '<p><b>الفكرة المتوازنة:</b> ' + esc(t.balanced) + '</p>' : '') +
          '<p class="sub">' + esc(t.date) + (t.emotion ? ' • الشعور: ' + esc(t.emotion) : '') + (t.after ? ' • بعد التمرين: ' + esc(t.after) : '') + '</p></div>' +
          '<button class="chip" data-act="delThought" data-id="' + esc(t.id) + '">حذف</button></div>';
      });
      html += '</div>';
    }

    html += '<div class="card"><h3>تمارين التنفّس</h3><div class="breath" id="breath">اضغط «ابدأ»</div>' +
      '<div class="sub center" id="breathInfo">' + esc(m.breathing.name) + ': شهيق ٤ • حبس ٧ • زفير ٨</div>' +
      '<div class="row" style="gap:8px;margin-top:12px"><button class="btn grow" data-act="startBreath">ابدأ التمرين</button>' +
      '<button class="btn ghost" data-act="stopBreath">إيقاف</button></div></div>';

    html += '<div class="card"><h3>مهارات من DBT</h3>';
    m.dbt.forEach(function (d) { html += '<div class="item"><div class="body"><b>' + esc(d.t) + '</b><p>' + esc(d.d) + '</p></div></div>'; });
    html += '</div>';
    html += '<div class="card gold"><h3>تذكير</h3><p class="muted">الهدف من التمارين ليس إنكار المشاعر، بل تنظيمها والتصرف بحكمة. من حقّك أن تطلب مساعدة متخصصة، وطلبها قوة لا ضعف.</p></div>';
    return html;
  };

  /* ================= محاسبة النفس ================= */
  Z.routes.muhasaba = function () {
    var n = ti(), md = Z.S.settings.monthDays;
    var html = Z.sectionTitle("محاسبة النفس");
    html += '<div class="card emerald"><div style="font-weight:700">خمسة أسئلة كل ليلة</div>' +
      '<div class="sub">محاسبة بلا قسوة: اعترف، صحّح، وابدأ من جديد.</div></div>';
    if (!n) {
      html += '<div class="card"><p class="muted">لم يبدأ الشهر بعد. اضبط تاريخ البداية من الإعدادات.</p><a class="btn block" href="#/settings">الإعدادات</a></div>';
    } else {
      var d = Z.day(n);
      html += '<div class="card"><h3>اليوم ' + num(n) + '</h3>';
      C.muhasaba.forEach(function (q) {
        html += '<label class="f">' + esc(q.q) + '</label><textarea data-mh="' + q.id + '" data-day="' + n + '">' + esc(d.muhasaba[q.id] || "") + '</textarea>';
      });
      html += '<button class="btn block" style="margin-top:12px" data-act="saveMuhasaba" data-day="' + n + '">حفظ محاسبة اليوم</button></div>';
      html += '<div class="card"><h3>خطوة الغد</h3><textarea id="tomorrow" placeholder="ما الخطوة الواحدة التي سأفعلها غدًا؟">' + esc(d.tomorrow || "") + '</textarea>' +
        '<button class="btn ghost block sm" style="margin-top:10px" data-act="saveTomorrow" data-day="' + n + '">حفظ</button></div>';
    }
    html += '<div class="section-title"><h2>آخر المحاسبات</h2></div><div class="card notes-list">';
    var any = false;
    for (var i = md; i >= 1 && i >= (n || 1) - 7; i--) {
      var dd = Z.S.days[i];
      if (dd && dd.muhasaba && Object.keys(dd.muhasaba).some(function (k) { return (dd.muhasaba[k] || "").trim(); })) {
        any = true;
        html += '<div class="item"><div class="num">' + num(i) + '</div><div class="body">';
        C.muhasaba.forEach(function (q) {
          if ((dd.muhasaba[q.id] || "").trim()) html += '<p><b>' + esc(q.q) + '</b> ' + esc(dd.muhasaba[q.id]) + '</p>';
        });
        html += '</div></div>';
      }
    }
    if (!any) html += '<p class="muted">لم تُسجّل محاسبة بعد.</p>';
    html += '</div>';
    html += Z.hadithCard({ text: "حَاسِبُوا أَنْفُسَكُمْ قَبْلَ أَنْ تُحَاسَبُوا", ref: "أثر عن عمر بن الخطاب — يُذكر في كتب الرقائق، وليس حديثًا مرفوعًا" }, "أصل الباب");
    return html;
  };

  /* ================= تهذيب السلوك ================= */
  Z.routes.tahdhib = function () {
    var n = ti();
    var html = Z.sectionTitle("تهذيب السلوك");
    html += '<div class="card emerald"><div style="font-weight:700">تحدٍّ كل يوم</div>' +
      '<div class="sub">السلوك يُهذّب بالتكرار لا بالنية وحدها. علّم على التحدي إذا أتممته.</div></div>';
    html += '<div class="card" style="padding:6px 14px">';
    C.tahdhib.slice(0, Z.S.settings.monthDays).forEach(function (t, idx) {
      var d = idx + 1, on = Z.dayPct(d) >= 0 && (Z.S.days[d] && Z.S.days[d].tasks && Z.S.days[d].tasks.tahdhib);
      html += '<div class="task ' + (on ? "done" : "") + '" data-act="tick" data-day="' + d + '" data-key="tahdhib">' +
        '<div class="tick"><svg><use href="#i-check"/></svg></div>' +
        '<div class="t-main"><b>اليوم ' + num(d) + '</b><span>' + esc(t) + '</span></div></div>';
    });
    html += '</div>';
    html += '<div class="notice">إذا لم تُكمل تحدي اليوم فلا بأس؛ أعِد المحاولة غدًا. المقصود الاستمرار لا الكمال.</div>';
    return html;
  };

  /* ================= الأسرة ================= */
  Z.routes.family = function () {
    var html = Z.sectionTitle("الأسرة والعلاقات");
    html += '<div class="card emerald"><div style="font-weight:700">البيت أول ميدان للتزكية</div>' +
      '<div class="sub">حسن الخلق يبدأ بمن هم أقرب الناس إليك.</div></div>';
    html += '<div class="card" style="padding:6px 14px">';
    C.family.forEach(function (f, i) {
      var on = !!(Z.S.family[i]);
      html += '<div class="task ' + (on ? "done" : "") + '" data-act="famCheck" data-idx="' + i + '">' +
        '<div class="tick"><svg><use href="#i-check"/></svg></div>' +
        '<div class="t-main"><b>' + esc(f.t) + '</b><span style="white-space:normal">' + esc(f.d) + '</span></div></div>';
    });
    html += '</div>';
    html += Z.hadithCard({ text: "خَيْرُكُمْ خَيْرُكُمْ لِأَهْلِهِ", ref: "رواه الترمذي وابن ماجه، وصححه الألباني" }, "في حق الأهل");
    html += Z.hadithCard({ text: "اسْتَوْصُوا بِالنِّسَاءِ خَيْرًا", ref: "صحيح البخاري ٤٩٧٨، وصحيح مسلم ٣٥٢٤" }, "الوصية بالزوجة");
    html += '<div class="card"><h3>بر الوالدين</h3><p class="muted">اتصال، أو زيارة، أو خدمة صغيرة. سجّلها في يومياتك ولا تنتظر مناسبة.</p>' +
      '<a class="btn soft block" href="#/journal">دوّن اليوم</a></div>';
    return html;
  };

  /* ================= الصدقة ================= */
  Z.routes.sadaqah = function () {
    var list = Z.S.sadaqah || [];
    var html = Z.sectionTitle("الصدقة والعمل الصالح");
    html += '<div class="card emerald"><div class="row between"><div><div style="font-weight:700">سجل الصدقات</div>' +
      '<div class="sub">الصدقة لا تُنقص المال، وتُطهّر القلب</div></div>' +
      '<div style="text-align:left"><b style="font-size:22px">' + num(list.length) + '</b><div class="sub">عمل</div></div></div></div>';
    html += '<div class="card"><h3>تسجيل صدقة أو عمل صالح</h3>' +
      '<label class="f">النوع</label><select id="sadType">' +
      C.sadaqah.ideas.map(function (i) { return '<option>' + esc(i) + '</option>'; }).join("") + '</select>' +
      '<label class="f">ملاحظة (اختياري)</label><input type="text" id="sadNote" placeholder="لمن؟ وكيف؟">' +
      '<button class="btn block" style="margin-top:12px" data-act="addSadaqah">تسجيل</button></div>';
    html += '<div class="card notes-list">';
    if (!list.length) html += '<p class="muted">لا توجد صدقات مسجلة بعد.</p>';
    list.slice().reverse().forEach(function (s) {
      html += '<div class="item"><div class="body"><b>' + esc(s.type) + '</b>' +
        (s.note ? '<p>' + esc(s.note) + '</p>' : '') + '<p class="sub">' + esc(s.date) + '</p></div>' +
        '<button class="chip" data-act="delSadaqah" data-id="' + esc(s.id) + '">حذف</button></div>';
    });
    html += '</div>';
    html += '<div class="section-title"><h2>أفكار للصدقة</h2></div><div class="card"><div class="chips">';
    C.sadaqah.ideas.forEach(function (i) { html += '<span class="chip">' + esc(i) + '</span>'; });
    html += '</div></div>';
    C.sadaqah.evidences.forEach(function (e) { html += Z.hadithCard(e, "من فضل الصدقة"); });
    return html;
  };

  /* ================= العشر الأواخر ================= */
  Z.routes.lastten = function () {
    var L = C.lastTen, S = Z.S.lastTen;
    var html = Z.sectionTitle("العشر الأواخر");
    html += '<div class="card emerald"><div style="font-weight:700">اجتهد في العشر كلها</div><div class="sub">' + esc(L.intro) + '</div></div>';
    html += Z.hadithCard({ text: "تَحَرَّوْا لَيْلَةَ الْقَدْرِ فِي الْعَشْرِ الْأَوَاخِرِ مِنْ رَمَضَانَ", ref: "صحيح البخاري ١٩٤٧، وصحيح مسلم ٢٦٦٠" }, "تحرّي ليلة القدر");
    html += '<div class="card"><h3>ليالي العشر</h3><div class="sub" style="margin-bottom:8px">علّم ما أتممته في كل ليلة</div>';
    L.nights.forEach(function (nt) {
      var k = String(nt.id).replace("n", "");
      var st = S.nights[k] || {};
      html += '<div class="item" style="align-items:center"><div class="num">' + num(k) + '</div><div class="body">' +
        '<div class="chips" style="margin:0">' +
        ['qiyam', 'dua', 'sadaqah'].map(function (f) {
          var label = f === "qiyam" ? "قيام" : (f === "dua" ? "دعاء" : "صدقة");
          return '<button class="chip ' + (st[f] ? "on" : "") + '" data-act="lastNight" data-night="' + k + '" data-f="' + f + '">' + label + '</button>';
        }).join("") + '</div></div></div>';
    });
    html += '</div>';
    html += '<div class="card"><h3>أعمال العشر</h3><div class="chips">';
    L.deeds.forEach(function (d) {
      html += '<button class="chip ' + (S.deeds[d.id] ? "on" : "") + '" data-act="lastDeed" data-id="' + d.id + '">' + esc(d.t) + '</button>';
    });
    html += '</div></div>';
    html += '<div class="card gold"><h3>دعاء ليلة القدر</h3><div class="hadith">«اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي»</div>' +
      '<div class="hadith-ref">رواه الترمذي وقال: حديث حسن صحيح</div></div>';
    html += '<div class="card"><h3>خطة العشر</h3><p class="muted">حدد وقتًا ثابتًا للقيام، ووقتًا للدعاء، وصدقة يومية ولو صغيرة. الاجتهاد في العشر لا يحتاج يومًا كاملًا، بل نية صادقة ووقتًا محفوظًا.</p>' +
      '<a class="btn soft block" href="#/journal">اكتب خطتك في اليوميات</a></div>';
    return html;
  };

  /* ================= العيد ================= */
  Z.routes.eid = function () {
    var E = C.eid, bs = Z.badgeState(), earned = Z.earnedBadges();
    var html = Z.sectionTitle("عيد الفطر");
    html += '<div class="card emerald center"><div class="brand" style="font-size:24px;color:#fff">تقبّل الله منك</div>' +
      '<div class="sub">' + esc(E.intro) + '</div></div>';

    html += '<div class="card"><h3>تقييم رحلة الثلاثين</h3>' +
      '<div class="kv"><span>أيام كاملة</span><b>' + num(Z.fullDays()) + ' / ' + num(Z.S.settings.monthDays) + '</b></div>' +
      '<div class="kv"><span>نسبة الإنجاز العامة</span><b>' + num(Z.overallPct()) + '%</b></div>' +
      '<div class="kv"><span>أيام القرآن</span><b>' + num(Z.countDays("quran")) + '</b></div>' +
      '<div class="kv"><span>أيام الأذكار</span><b>' + num(Z.countDays("adhkar")) + '</b></div>' +
      '<div class="kv"><span>أيام المحاسبة</span><b>' + num(Z.countDays("muhasaba")) + '</b></div>' +
      '<div class="kv"><span>أجزاء الختمة</span><b>' + num(Z.juzCount()) + ' / ٣٠</b></div>' +
      '<div class="kv"><span>الشارات</span><b>' + num(earned.length) + ' / ' + num(C.badges.length) + '</b></div>' +
      '<p class="sub" style="margin-top:10px">التقييم للمراجعة لا للحكم على نفسك. ما نقص يُستدرك، وما تم يُثبَّت.</p></div>';

    html += '<div class="card gold"><h3>خطة الاستمرار بعد رمضان</h3><div class="sub" style="margin-bottom:8px">اختر ما ستستمر عليه فعلًا — القليل الدائم خير من الكثير المنقطع.</div><div class="chips">';
    E.habits.forEach(function (h) {
      html += '<button class="chip ' + (Z.S.eid.plan[h.id] ? "on" : "") + '" data-act="eidPlan" data-id="' + h.id + '">' + esc(h.t) + '</button>';
    });
    html += '</div>';
    html += '<label class="f">ملاحظة على الخطة</label><textarea id="eidNote" placeholder="ماذا تعلمت من هذا الشهر؟ وما أهم عادة ستستمر عليها؟">' + esc(Z.S.eid.note || "") + '</textarea>' +
      '<button class="btn block" style="margin-top:12px" data-act="saveEid">حفظ الخطة</button></div>';

    html += Z.hadithCard({ text: "مَنْ صَامَ رَمَضَانَ ثُمَّ أَتْبَعَهُ سِتًّا مِنْ شَوَّالٍ كَانَ كَصِيَامِ الدَّهْرِ", ref: "صحيح مسلم ٢٦٤٢" }, "بعد العيد");
    html += '<div class="card"><h3>زكاة الفطر</h3><p class="muted">' + esc(E.zakatNote) + '</p></div>';
    html += '<div class="card"><h3>الأيام الست من شوال</h3><p class="muted">صيام ستة أيام من شوال بعد العيد سنة وردت في صحيح مسلم. اختر أيامًا تناسبك ولا تُلزم نفسك بها في وقت واحد.</p>' +
      '<button class="btn soft block" data-act="eidPlan" data-id="h_six">سأصومها إن شاء الله</button></div>';
    return html;
  };

  /* ================= actions ================= */
  Object.assign(Z.actions, {
    traitWork: function (el) {
      var id = el.getAttribute("data-id");
      var st = Z.S.tazkiya[id] || { count: 0, last: "" };
      st.count = (st.count || 0) + 1; st.last = tstr();
      Z.S.tazkiya[id] = st; Z.save(); Z.toast("سُجّل عمل اليوم على " + num(st.count) + " مرة"); Z.route();
    },
    setMood: function (el) {
      var v = +el.getAttribute("data-v");
      if (!Z.S.mental.mood) Z.S.mental.mood = {};
      Z.S.mental.mood[tstr()] = v; Z.save(); Z.toast("سُجّل شعورك اليوم"); Z.route();
    },
    saveGratitude: function () {
      var g = {}, any = false;
      document.querySelectorAll("[data-gr]").forEach(function (inp) { g[inp.getAttribute("data-gr")] = inp.value; if (inp.value.trim()) any = true; });
      if (!Z.S.mental.gratitude) Z.S.mental.gratitude = {};
      Z.S.mental.gratitude[tstr()] = g; Z.save(); Z.toast(any ? "تم حفظ الامتنان" : "اكتب شيئًا واحدًا على الأقل");
    },
    saveThought: function () {
      var rec = { id: "t" + Date.now(), date: tstr() }, any = false;
      C.mental.thoughtRecord.fields.forEach(function (f) {
        var el = document.getElementById("tr_" + f.id);
        rec[f.id] = el ? el.value.trim() : "";
        if (rec[f.id]) any = true;
      });
      if (!any) { Z.toast("اكتب الفكرة أولًا"); return; }
      Z.S.mental.thoughts.push(rec); Z.save(); Z.toast("تم حفظ التسجيل"); Z.route();
    },
    delThought: function (el) {
      var id = el.getAttribute("data-id");
      Z.S.mental.thoughts = Z.S.mental.thoughts.filter(function (t) { return t.id !== id; });
      Z.save(); Z.route();
    },
    startBreath: function () {
      stopBreath();
      var el = document.getElementById("breath"), info = document.getElementById("breathInfo");
      if (!el) return;
      var phases = [["in", 4000, "شهيق…"], ["hold", 7000, "احبس…"], ["out", 8000, "زفير…"]];
      var idx = 0, cycle = 1;
      function step() {
        var p = phases[idx % 3];
        el.className = "breath " + p[0];
        el.textContent = p[2];
        if (info) info.textContent = "الدورة " + num(cycle) + " من ٤";
        idx++;
        if (idx % 3 === 0) cycle++;
        if (cycle > 4) { stopBreath(); el.className = "breath"; el.textContent = "أحسنت"; if (info) info.textContent = "تم التمرين — اجلس بهدوء لحظة"; return; }
        breathTimer = setTimeout(step, p[1]);
      }
      step();
    },
    stopBreath: function () {
      stopBreath();
      var el = document.getElementById("breath");
      if (el) { el.className = "breath"; el.textContent = "اضغط «ابدأ»"; }
    },
    saveTomorrow: function (el) {
      var n = +el.getAttribute("data-day"), ta = document.getElementById("tomorrow");
      if (!ta) return;
      Z.day(n).tomorrow = ta.value; Z.save(); Z.toast("حُفظت خطوة الغد");
    },
    famCheck: function (el) {
      var i = el.getAttribute("data-idx");
      Z.S.family[i] = !Z.S.family[i]; Z.save(); el.classList.toggle("done", !!Z.S.family[i]);
    },
    addSadaqah: function () {
      var t = document.getElementById("sadType"), nt = document.getElementById("sadNote");
      var rec = { id: "s" + Date.now(), type: t ? t.value : "صدقة", note: nt ? nt.value.trim() : "", date: tstr() };
      Z.S.sadaqah.push(rec);
      var n = ti(); if (n) Z.day(n).tasks.sadaqah = true;
      Z.save(); Z.toast("سُجّلت الصدقة — تقبّل الله"); Z.route();
    },
    delSadaqah: function (el) {
      var id = el.getAttribute("data-id");
      Z.S.sadaqah = Z.S.sadaqah.filter(function (s) { return s.id !== id; });
      Z.save(); Z.route();
    },
    lastNight: function (el) {
      var k = el.getAttribute("data-night"), f = el.getAttribute("data-f");
      if (!Z.S.lastTen.nights[k]) Z.S.lastTen.nights[k] = {};
      Z.S.lastTen.nights[k][f] = !Z.S.lastTen.nights[k][f];
      Z.save(); el.classList.toggle("on", !!Z.S.lastTen.nights[k][f]);
    },
    lastDeed: function (el) {
      var id = el.getAttribute("data-id");
      Z.S.lastTen.deeds[id] = !Z.S.lastTen.deeds[id];
      Z.save(); el.classList.toggle("on", !!Z.S.lastTen.deeds[id]);
    },
    eidPlan: function (el) {
      var id = el.getAttribute("data-id");
      Z.S.eid.plan[id] = !Z.S.eid.plan[id];
      Z.save(); el.classList.toggle("on", !!Z.S.eid.plan[id]);
      if (Z.S.eid.plan[id]) Z.toast("أُضيفت إلى خطتك");
    },
    saveEid: function () {
      var ta = document.getElementById("eidNote");
      if (ta) Z.S.eid.note = ta.value;
      Z.save(); Z.toast("حُفظت خطة الاستمرار");
    }
  });
})();
