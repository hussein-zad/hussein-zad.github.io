/* زَاد — ربط قسم الأذكار الموسّع: للمهموم، حصن المسلم، السور، التواشيح
   + صوت لكل ذكر في قسم الأذكار (تسجيلات حقيقية) */
(function () {
  "use strict";
  var Z = window.ZAD;
  if (!Z || !window.ISL) return;
  var ISL = window.ISL;

  /* ---------- خرائط الصوت: كل ذكر في قسم الأذكار له تسجيل حقيقي ---------- */
  var HISN = "https://raw.githubusercontent.com/rn0x/Adhkar-json/main";
  var AUDIO = {
    m1: HISN + "/audio/75.mp3", m2: HISN + "/audio/76.mp3", m3: HISN + "/audio/77.mp3",
    m4: HISN + "/audio/79.mp3", m5: HISN + "/audio/121.mp3", m6: HISN + "/audio/82.mp3",
    m7: HISN + "/audio/86.mp3", m8: HISN + "/audio/87.mp3", m9: HISN + "/audio/83.mp3",
    m10: HISN + "/audio/92.mp3", m11: HISN + "/audio/91.mp3", m12: HISN + "/audio/96.mp3",
    m13: HISN + "/audio/88.mp3", m14: HISN + "/audio/97.mp3", m15: HISN + "/audio/82.mp3",
    m16: HISN + "/audio/95.mp3", m17: HISN + "/audio/81.mp3", m18: HISN + "/audio/84.mp3",
    e1: HISN + "/audio/75.mp3", e2: HISN + "/audio/76.mp3", e3: HISN + "/audio/77.mp3",
    e4: HISN + "/audio/97.mp3", e5: HISN + "/audio/78.mp3", e6: HISN + "/audio/121.mp3",
    e7: HISN + "/audio/250.mp3", e8: HISN + "/audio/94.mp3", e9: HISN + "/audio/82.mp3",
    e10: HISN + "/audio/86.mp3", e11: HISN + "/audio/92.mp3", e12: HISN + "/audio/96.mp3",
    e13: HISN + "/audio/82.mp3", e14: HISN + "/audio/84.mp3",
    s1: HISN + "/audio/105.mp3", s2: HISN + "/audio/75.mp3", s4: HISN + "/audio/106.mp3",
    s5: HISN + "/audio/111.mp3", s6: HISN + "/audio/108.mp3", s7: HISN + "/audio/104.mp3",
    s8: HISN + "/audio/31.mp3",
    p1: HISN + "/audio/66.mp3", p2: HISN + "/audio/66.mp3", p3: HISN + "/audio/69.mp3",
    p4: HISN + "/audio/69.mp3", p5: HISN + "/audio/69.mp3", p6: HISN + "/audio/68.mp3",
    p7: HISN + "/audio/71.mp3",
    d2: HISN + "/audio/121.mp3", d15: HISN + "/audio/116.mp3", d16: HISN + "/audio/74.mp3"
  };
  /* الأدعية اللي أصلها آية: تتشغّل بصوت القارئ المختار من EveryAyah */
  var REF = {
    d3: "2:201", d4: "20:25", d5: "20:26", d6: "25:74", d7: "3:8", d8: "7:23",
    d9: "21:83", d10: "23:97", d11: "59:10", d12: "14:40", d13: "2:286",
    m1r: "2:255", e1r: "2:255", s2r: "2:255", p7r: "2:255"
  };
  function urlFor(id) {
    if (REF[id]) return ISL.helpers.ayahUrl(REF[id]);
    return AUDIO[id] || "";
  }
  window.ZAD_ADHKAR_AUDIO = {
    url: urlFor,
    has: function (id) { return !!(REF[id] || AUDIO[id]); }
  };

  /* صوت الأذكار الجديد: ملف لكل ذكر — adhkar-subh-01 … adhkar-masa-17 */
  function newAdhkarUrl(tab, idx) {
    var R = window.ADHKAR_AUDIO_READY || {};
    var pre = tab === "morning" ? "subh" : (tab === "evening" ? "masa" : null);
    if (!pre) return "";
    var max = R[pre] || 0;
    var n = idx + 1;
    if (n > max) return "";
    return "audio/adhkar/adhkar-" + pre + "-" + (n < 10 ? "0" + n : "" + n) + ".mp3";
  }
  window.ZAD_ADHKAR_NEW = newAdhkarUrl;

  /* ---------- صفحات جديدة ---------- */
  var MOUNT = '<div class="isl-wrap" id="isl-mount" style="padding:0 0 24px"></div>';

  function mount(builder) {
    var m = document.getElementById("isl-mount");
    if (!m) return;
    m.innerHTML = "";
    try { m.appendChild(builder()); } catch (e) {}
  }

  Z.routes.mahmoum = function () { return MOUNT; };
  Z.routes["mahmoum:after"] = function () { mount(function () { return ISL.ui.mahmoum(); }); };

  Z.routes.ruqya = function () { return MOUNT; };
  Z.routes["ruqya:after"] = function () { mount(function () { return ISL.ui.ruqya(); }); };

  Z.routes.dhikr = function () { return MOUNT; };
  Z.routes["dhikr:after"] = function () { mount(function () { return ISL.ui.dhikr(); }); };

  Z.routes.surahs = function () { return MOUNT; };
  Z.routes["surahs:after"] = function () { mount(function () { return ISL.ui.surahs(); }); };

  Z.routes.anasheed = function () { return MOUNT; };
  Z.routes["anasheed:after"] = function () { mount(function () { return ISL.ui.anasheed(); }); };

  Z.routes.adhan = function () { return MOUNT; };
  Z.routes["adhan:after"] = function () {
    if (window.ISL_ADHAN) mount(function () { return ISL_ADHAN.view(); });
  };
  Z.routes["home:after"] = function () {
    var box = document.getElementById("adhan-strip");
    if (!box || !window.ISL_ADHAN) return;
    box.innerHTML = "";
    box.appendChild(ISL_ADHAN.strip());
    var go = box.querySelector(".ps-go");
    if (go) go.onclick = function () { location.hash = "#/adhan"; };
    box.querySelector(".prayer-strip").onclick = function () { location.hash = "#/adhan"; };
    addAppsCard();
  };

  /* كارت «تطبيقات تانية» في آخر الصفحة الرئيسية */
  var OTHER_APPS = [
    ["حمّل زَاد — أحدث نسخة (APK)", "https://github.com/hussein-zad/hussein-zad.github.io/releases/download/zad-2.22/zad.apk"],
    ["أنيس المسلم", "https://hussein-zad.github.io/hussein-anis/"],
    ["أذكاري حياتي نجاتي", "https://hussein-zad.github.io/adhkar/"],
    ["صلاتي حياتي", "https://hussein-zad.github.io/hussein-salahi/"],
    ["نَفَحات — دعاء عند فتح التليفون", "https://hussein-zad.github.io/dl/nafahat.apk"],
    ["إذاعة القرآن الكريم", "https://hussein-quran.surge.sh/"]
  ];
  function addAppsCard() {
    try {
      var view = document.querySelector(".view") || document.querySelector("main");
      if (!view || view.querySelector(".apps-x")) return;
      var w = document.createElement("div");
      w.className = "apps-x";
      var t = document.createElement("div");
      t.className = "apps-x-t";
      t.textContent = "تطبيقات تانية";
      w.appendChild(t);
      OTHER_APPS.forEach(function (x) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "apps-x-b";
        var n = document.createElement("span");
        n.className = "apps-x-n";
        n.textContent = x[0];
        var a = document.createElement("span");
        a.className = "apps-x-a";
        a.textContent = "\u2197";
        b.appendChild(n); b.appendChild(a);
        b.onclick = function () {
          if (window.ZadNative && window.ZadNative.openUrl) { window.ZadNative.openUrl(x[1]); return; }
          window.open(x[1], "_blank");
        };
        w.appendChild(b);
      });
      view.appendChild(w);
    } catch (e) {}
  }

  Z.routes.hisn = function (arg) { return MOUNT; };
  Z.routes["hisn:after"] = function (arg) {
    var id = parseInt(arg, 10);
    mount(function () { return id ? ISL.ui.hisnChapter(id) : ISL.ui.hisnIndex(); });
  };

  ISL.bindChapter(function (id) {
    location.hash = id ? "#/hisn/" + id : "#/hisn";
  });

  /* ---------- تشغيل الأذكار من قسم الأذكار ---------- */
  Object.assign(Z.actions, {
    playDhikr: function (el) {
      var id = el.getAttribute("data-id");
      var tab = el.getAttribute("data-tab") || "";
      var idx = parseInt(el.getAttribute("data-idx"), 10);
      var u = (!isNaN(idx) ? newAdhkarUrl(tab, idx) : "") || urlFor(id);
      if (!u) { Z.toast("الصوت مش متاح للذكر ده"); return; }
      var title = el.getAttribute("data-title") || "ذكر";
      ISL.audio.toggle(u, title);
    },
    dlTab: function (el) {
      var tab = el.getAttribute("data-tab");
      var pre = tab === "morning" ? "subh" : (tab === "evening" ? "masa" : null);
      if (!pre) { Z.toast("مفيش ملف صوت للقسم ده"); return; }
      var R = window.ADHKAR_AUDIO_READY || {};
      if (!(R[pre] || 0)) { Z.toast("الصوت لسه مش متاح"); return; }
      if (/appassets\.local/.test(location.host) || window.ZadNative) {
        Z.toast("الصوت محفوظ جوّه التطبيق — شغّال من غير نت");
        return;
      }
      window.open("audio/adhkar/" + pre + ".zip", "_blank");
    },
    playTab: function (el) {
      var tab = el.getAttribute("data-tab");
      var items = (window.ZAD_CONTENT && ZAD_CONTENT.adhkar && ZAD_CONTENT.adhkar[tab]) || [];
      var list = [];
      items.forEach(function (it, i) {
        var u = newAdhkarUrl(tab, i) || urlFor(it.id);
        if (u) list.push({ url: u, title: "ذكر " + (i + 1) });
      });
      if (!list.length) { Z.toast("مفيش أصوات في القسم ده"); return; }
      ISL.audio.playList(list, 0);
    }
  });
})();
