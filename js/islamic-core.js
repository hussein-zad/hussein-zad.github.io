/* ISL — محرّك الصوت والواجهات المشتركة (الأذكار / زَاد / أنيس)
   صوت واحد فقط في الصفحة، وضع «واحد واحد» ووضع «ورا بعض».
   كل الأصوات بتُشغَّل من الإنترنت (https) ومش بتتحمّل على الجهاز. */
(function () {
  "use strict";
  if (window.ISL) return;

  var D = window.ISL_DATA || {};

  /* ---------------------------------------------------------- الصوت */
  var audio = document.createElement("audio");
  audio.preload = "none";
  audio.setAttribute("playsinline", "");
  audio.id = "isl-audio";
  audio.style.display = "none";
  try { document.body.appendChild(audio); } catch (e) {}
  var st = { list: null, i: -1, cur: null, want: false };
  var listeners = [];

  function notify() {
    for (var k = 0; k < listeners.length; k++) { try { listeners[k](state()); } catch (e) {} }
  }
  function state() {
    return { cur: st.cur, playing: st.want && !audio.paused, list: st.list, i: st.i };
  }

  function reciter() {
    try { return localStorage.getItem("isl-reciter") || "alafasy"; } catch (e) { return "alafasy"; }
  }
  function setReciter(r) {
    try { localStorage.setItem("isl-reciter", r); } catch (e) {}
    notify();
  }

  function playUrl(url, title, list, idx) {
    if (!url) { toast("الصوت مش متاح للذكر ده"); return; }
    st.cur = { url: url, title: title || "" };
    st.list = list || null;
    st.i = (typeof idx === "number") ? idx : -1;
    st.want = true;
    audio.src = (window.ZAD_AUDIO_MAP && window.ZAD_AUDIO_MAP[url]) || url;
    var p = audio.play();
    if (p && p.catch) p.catch(function () { st.want = false; toast("مش قادر يشغّل الصوت"); notify(); });
    notify();
  }

  function toggle(url, title, list, idx) {
    if (st.cur && st.cur.url === url && !audio.paused) { audio.pause(); st.want = false; notify(); return; }
    if (st.cur && st.cur.url === url && audio.paused && audio.currentTime > 0) {
      st.want = true; audio.play(); notify(); return;
    }
    playUrl(url, title, list, idx);
  }

  function playList(items, start) {
    var arr = (items || []).filter(function (x) { return x && x.url; });
    if (!arr.length) { toast("مفيش أصوات في القسم ده"); return; }
    var i = start || 0;
    st.list = arr;
    playUrl(arr[i].url, arr[i].title, arr, i);
  }

  function stop() {
    st.want = false; st.list = null; st.i = -1; st.cur = null;
    try { audio.pause(); audio.removeAttribute("src"); audio.load(); } catch (e) {}
    notify();
  }
  function next() {
    if (!st.list || st.i < 0) return;
    var n = st.i + 1;
    if (n >= st.list.length) { stop(); return; }
    playUrl(st.list[n].url, st.list[n].title, st.list, n);
  }
  function prev() {
    if (!st.list || st.i <= 0) return;
    var n = st.i - 1;
    playUrl(st.list[n].url, st.list[n].title, st.list, n);
  }

  audio.addEventListener("ended", function () { if (st.list) next(); else { st.want = false; notify(); } });
  audio.addEventListener("pause", notify);
  audio.addEventListener("play", notify);
  audio.addEventListener("error", function () {
    if (st.want) { toast("الملف الصوتي مش راضي يفتح — جرّب تاني"); st.want = false; notify(); }
  });

  /* ---------------------------------------------------------- أدوات */
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  var toastTimer = null;
  function toast(msg) {
    var t = document.getElementById("isl-toast");
    if (!t) { t = el("div", "isl-toast"); t.id = "isl-toast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("on"); }, 2600);
  }
  function arNum(n) {
    var d = "٠١٢٣٤٥٦٧٨٩", s = String(n), o = "";
    for (var i = 0; i < s.length; i++) { var c = d.charAt(s.charCodeAt(i) - 48); o += (c || s.charAt(i)); }
    return o;
  }

  /* ---------------------------------------------------------- شريط التشغيل */
  var bar = null, barTitle = null, barBtn = null, barProg = null, barSub = null;
  function buildBar() {
    if (bar) return bar;
    bar = el("div", "isl-bar");
    bar.id = "isl-bar";
    barTitle = el("div", "isl-bar-t", "");
    barSub = el("div", "isl-bar-s", "");
    barBtn = el("button", "isl-bar-b", "⏸");
    var nx = el("button", "isl-bar-b", "⏭");
    var pv = el("button", "isl-bar-b", "⏮");
    var x = el("button", "isl-bar-b isl-bar-x", "✕");
    barProg = el("div", "isl-bar-p");
    var inner = el("div", "isl-bar-pi");
    barProg.appendChild(inner);
    var txt = el("div", "isl-bar-m");
    txt.appendChild(barTitle); txt.appendChild(barSub);
    var ctl = el("div", "isl-bar-c");
    ctl.appendChild(pv); ctl.appendChild(barBtn); ctl.appendChild(nx); ctl.appendChild(x);
    bar.appendChild(txt); bar.appendChild(ctl); bar.appendChild(barProg);
    document.body.appendChild(bar);
    barBtn.onclick = function () { if (!st.cur) return; if (audio.paused) { st.want = true; audio.play(); } else { audio.pause(); st.want = false; } };
    nx.onclick = next; pv.onclick = prev; x.onclick = stop;
    audio.addEventListener("timeupdate", function () {
      if (!audio.duration) return;
      var p = (audio.currentTime / audio.duration) * 100;
      inner.style.width = p + "%";
      barSub.textContent = mmss(audio.currentTime) + " / " + mmss(audio.duration);
    });
    return bar;
  }
  function mmss(s) {
    if (!isFinite(s)) return "٠:٠٠";
    var m = Math.floor(s / 60), r = Math.floor(s % 60);
    return arNum(m) + ":" + (r < 10 ? "٠" : "") + arNum(r);
  }
  function syncBar() {
    buildBar();
    if (!st.cur) { bar.classList.remove("on"); return; }
    bar.classList.add("on");
    barTitle.textContent = st.cur.title || "تشغيل";
    barBtn.textContent = audio.paused ? "▶" : "⏸";
    if (st.list) barSub.textContent = arNum(st.i + 1) + " من " + arNum(st.list.length);
  }
  listeners.push(syncBar);

  /* ---------------------------------------------------------- أزرار التشغيل */
  function playBtn(url, title, list, idx, cls) {
    var b = el("button", "isl-play " + (cls || ""), "▶");
    b.type = "button";
    b.setAttribute("aria-label", "تشغيل الصوت");
    b.onclick = function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      toggle(url, title, list, idx);
      return false;
    };
    listeners.push(function (s) {
      var on = s.cur && s.cur.url === url && s.playing;
      b.textContent = on ? "⏸" : "▶";
      b.classList.toggle("on", !!on);
    });
    return b;
  }

  /* ---------------------------------------------------------- العدّاد (بدون رجوع لفوق) */
  function counter(key, max, label) {
    var b = el("button", "isl-count", "");
    b.type = "button";
    function read() { try { return parseInt(localStorage.getItem("isl-c-" + key) || "0", 10) || 0; } catch (e) { return 0; } }
    function paint(v) {
      if (v >= max) { b.textContent = "✓ تم"; b.classList.add("done"); }
      else { b.textContent = (label || "قريت") + (max > 1 ? " (" + arNum(v) + "/" + arNum(max) + ")" : ""); b.classList.remove("done"); }
    }
    var v = read(); paint(v);
    b.onclick = function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      v = Math.min(max, read() + 1);
      try { localStorage.setItem("isl-c-" + key, String(v)); } catch (e) {}
      paint(v);
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
      if (v >= max) toast("تم ✓");
      return false;
    };
    return b;
  }

  /* ---------------------------------------------------------- السور */
  function reciterSelect() {
    var wrap = el("div", "isl-rec");
    wrap.appendChild(el("span", "isl-rec-l", "القارئ:"));
    var names = { alafasy: "مشاري العفاسي", bulushi: "هزاع البلوشي", abdulbasit: "عبد الباسط", banna: "محمود علي البنا" };
    var sel = el("select", "isl-rec-s");
    Object.keys(names).forEach(function (k) {
      var o = el("option", null, names[k]); o.value = k;
      if (k === reciter()) o.selected = true;
      sel.appendChild(o);
    });
    sel.onchange = function () { setReciter(sel.value); toast("اتغيّر القارئ — شغّل تاني"); };
    wrap.appendChild(sel);
    return wrap;
  }

  function surahBlock(s) {
    var card = el("div", "isl-card");
    var head = el("div", "isl-card-h");
    head.appendChild(el("div", "isl-t", "سورة " + s.name));
    var rep = el("div", "isl-badge", s.repeat > 1 ? "تُقرأ " + arNum(s.repeat) + " مرات" : "");
    if (s.repeat > 1) head.appendChild(rep);
    card.appendChild(head);

    if (s.bismillah) card.appendChild(el("div", "isl-bismillah", s.bismillah));
    var body = el("div", "isl-quran");
    s.ayahs.forEach(function (a) {
      var line = el("div", "isl-ayah");
      line.appendChild(el("span", "isl-ayah-n", arNum(a.n)));
      line.appendChild(el("span", "isl-ayah-t", a.t));
      body.appendChild(line);
    });
    card.appendChild(body);

    var acts = el("div", "isl-acts");
    var surahAudio = s.surahAudio || {};
    var ayahAudio = s.ayahAudio || {};
    var playS = el("button", "isl-btn", "▶ السورة كاملة");
    playS.onclick = function () {
      var r = reciter();
      playUrl(surahAudio[r] || surahAudio.alafasy, "سورة " + s.name + " — " + "القارئ", null, -1);
    };
    acts.appendChild(playS);

    var list = s.ayahs.map(function (a) {
      var key = ("00" + s.n).slice(-3) + ("00" + a.n).slice(-3) + ".mp3";
      return { url: (ayahAudio.alafasy || "").replace(/[^/]+$/, key), title: "سورة " + s.name + " — آية " + arNum(a.n) };
    });
    var playA = el("button", "isl-btn ghost", "▶ آية آية");
    playA.onclick = function () {
      var r = reciter();
      var base = ayahAudio[r] || ayahAudio.alafasy;
      var l = list.map(function (x, i) { return { url: base.replace(/[^/]+$/, ("00" + s.n).slice(-3) + ("00" + s.ayahs[i].n).slice(-3) + ".mp3"), title: x.title }; });
      playList(l, 0);
    };
    acts.appendChild(playA);
    if (s.repeat > 1) {
      acts.appendChild(counter("sura" + s.n, s.repeat, "قريتها"));
    }
    card.appendChild(acts);
    return card;
  }

  /* ---------------------------------------------------------- للمهموم والحزين */
  function mahmoum(backHash) {
    var M = D.mahmoum;
    var wrap = el("div", "isl-wrap isl-mahmoum");
    if (!M) { wrap.appendChild(el("div", "isl-intro", "المحتوى مش متحمّل")); return wrap; }

    var top = el("div", "isl-head");
    top.appendChild(el("h2", "isl-h2", M.title));
    wrap.appendChild(top);
    wrap.appendChild(el("div", "isl-intro", M.intro));

    var nav = el("div", "isl-chips");
    M.topics.forEach(function (t, i) {
      var c = el("button", "isl-chip", t.ic + " " + t.t);
      c.onclick = function () {
        var target = document.getElementById("isl-tp-" + t.id);
        if (target) {
          var y = target.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop) - 8;
          window.scrollTo(0, y);
        }
      };
      nav.appendChild(c);
    });
    wrap.appendChild(nav);

    var recSel = reciterSelect();
    wrap.appendChild(recSel);

    M.topics.forEach(function (t) {
      var card = el("div", "isl-card isl-topic");
      card.id = "isl-tp-" + t.id;
      var h = el("div", "isl-card-h");
      h.appendChild(el("div", "isl-t", t.ic + "  " + t.t));
      card.appendChild(h);
      if (t.lead) card.appendChild(el("p", "isl-lead", t.lead));

      /* الآيات */
      var ay = el("div", "isl-sec");
      ay.appendChild(el("div", "isl-sec-h", "من القرآن"));
      (t.ayahText || []).forEach(function (v) {
        var box = el("div", "isl-ayahbox");
        box.appendChild(el("div", "isl-ayah-t", v.text));
        var ref = el("div", "isl-ref", "سورة " + suraName(v.ref) + " — الآية " + arNum(v.ref.split(":")[1]));
        box.appendChild(ref);
        var b = playBtn(ayahUrl(v.ref), "آية " + v.ref, null, -1, "sm");
        box.appendChild(b);
        ay.appendChild(box);
      });
      card.appendChild(ay);

      /* القصص */
      if (t.stories && t.stories.length) {
        var sc = el("div", "isl-sec");
        sc.appendChild(el("div", "isl-sec-h", "قصة من القرآن"));
        t.stories.forEach(function (s) {
          var box = el("div", "isl-story");
          box.appendChild(el("div", "isl-story-t", s.t));
          box.appendChild(el("p", "isl-story-b", s.body));
          if (s.ref) box.appendChild(el("div", "isl-ref", s.ref));
          sc.appendChild(box);
        });
        card.appendChild(sc);
      }

      /* الأدعية */
      if (t.duas && t.duas.length) {
        var dc = el("div", "isl-sec");
        dc.appendChild(el("div", "isl-sec-h", "دعاء تقوله"));
        var dlist = [];
        t.duas.forEach(function (d, i) {
          var box = el("div", "isl-dua");
          box.appendChild(el("div", "isl-dua-t", d.text));
          var foot = el("div", "isl-dua-f");
          foot.appendChild(el("span", "isl-ref", d.src || ""));
          if (d.n > 1) foot.appendChild(el("span", "isl-badge", "× " + arNum(d.n)));
          if (d.audio) {
            dlist.push({ url: d.audio, title: (d.src || "دعاء") + " — " + (i + 1) });
            foot.appendChild(playBtn(d.audio, (d.src || "دعاء") + " — " + (i + 1), dlist, dlist.length - 1, "sm"));
          }
          box.appendChild(foot);
          dc.appendChild(box);
        });
        if (dlist.length > 1) {
          var all = el("button", "isl-btn ghost", "▶ شغّل الأدعية ورا بعض");
          all.onclick = function () { playList(dlist, 0); };
          dc.appendChild(all);
        }
        card.appendChild(dc);
      }

      /* خطوات */
      if (t.steps && t.steps.length) {
        var stc = el("div", "isl-sec");
        stc.appendChild(el("div", "isl-sec-h", "خطوات تعملها"));
        var ul = el("ul", "isl-steps");
        t.steps.forEach(function (s) { ul.appendChild(el("li", null, s)); });
        stc.appendChild(ul);
        card.appendChild(stc);
      }
      wrap.appendChild(card);
    });

    wrap.appendChild(el("div", "isl-note", "الآيات مكتوبة من مصحف إلكتروني موثّق، والأدعية من «حصن المسلم» بنصّها. الصوت بيتشغّل من الإنترنت."));
    return wrap;
  }

  function suraName(ref) {
    var s = parseInt(ref.split(":")[0], 10);
    var names = { 2: "البقرة", 3: "آل عمران", 9: "التوبة", 11: "هود", 12: "يوسف", 13: "الرعد", 14: "إبراهيم", 21: "الأنبياء", 25: "الفرقان", 28: "القصص", 29: "العنكبوت", 34: "سبأ", 37: "الصافات", 39: "الزمر", 40: "غافر", 51: "الذاريات", 65: "الطلاق", 66: "التحريم", 93: "الضحى", 94: "الشرح", 112: "الإخلاص", 113: "الفلق", 114: "الناس" };
    return names[s] || ("سورة " + arNum(s));
  }
  function ayahUrl(ref) {
    var p = ref.split(":"), s = parseInt(p[0], 10), a = parseInt(p[1], 10);
    var key = ("00" + s).slice(-3) + ("00" + a).slice(-3) + ".mp3";
    var r = reciter();
    var bases = {
      alafasy: "https://everyayah.com/data/Alafasy_128kbps/",
      abdulbasit: "https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/",
      husary: "https://everyayah.com/data/Husary_128kbps/"
    };
    return (bases[r] || bases.alafasy) + key;
  }

  /* ---------------------------------------------------------- السور الكاملة */
  function surahs(backHash) {
    var wrap = el("div", "isl-wrap");
    var top = el("div", "isl-head");
    top.appendChild(el("h2", "isl-h2", "السور كاملة"));
    wrap.appendChild(top);
    wrap.appendChild(el("div", "isl-intro", "السور مكتوبة كاملة بتشكيلها، عشان اللي مش حافظهم يقراها من هنا. اضغط ▶ تسمعها بقارئ، أو «آية آية» تسمعها وتتابع بعينك."));
    wrap.appendChild(reciterSelect());
    (D.surahs || []).forEach(function (s) { wrap.appendChild(surahBlock(s)); });
    wrap.appendChild(el("div", "isl-note", "نص السور من مصحف إلكتروني موثّق، والصوت من تسجيلات القرّاء المنشورة."));
    return wrap;
  }

  /* ---------------------------------------------------------- حصن المسلم */
  function hisnIndex(backHash) {
    var wrap = el("div", "isl-wrap");
    var top = el("div", "isl-head");
    top.appendChild(el("h2", "isl-h2", "حصن المسلم"));
    wrap.appendChild(top);
    wrap.appendChild(el("div", "isl-intro", "كل أبواب حصن المسلم — " + arNum((D.hisn || []).length) + " بابًا، بنصّها وعدد مراتها وصوتها. الأبواب المهمة في الأول، وكل الأبواب تحت."));

    var feat = el("div", "isl-chips");
    (D.featured || []).forEach(function (f) {
      var c = el("button", "isl-chip", f.t);
      c.onclick = function () { openChapter(f.ch[0]); };
      feat.appendChild(c);
    });
    wrap.appendChild(feat);

    var list = el("div", "isl-chlist");
    (D.hisn || []).forEach(function (c) {
      var row = el("button", "isl-chrow");
      row.appendChild(el("span", "isl-chn", arNum(c.id)));
      row.appendChild(el("span", "isl-cht", c.t));
      row.appendChild(el("span", "isl-chc", arNum(c.items.length)));
      row.onclick = function () { openChapter(c.id); };
      list.appendChild(row);
    });
    wrap.appendChild(list);
    wrap.appendChild(el("div", "isl-note", "المصدر: «حصن المسلم من أذكار الكتاب والسنة» — سعيد بن علي بن وهف القحطاني. النص والصوت من نسخة منشورة من الكتاب."));
    return wrap;
  }

  var openChapter = null;

  function hisnChapter(id) {
    var wrap = el("div", "isl-wrap");
    var c = null;
    (D.hisn || []).forEach(function (x) { if (x.id === id) c = x; });
    if (!c) { wrap.appendChild(el("div", "isl-intro", "الباب مش موجود")); return wrap; }

    var top = el("div", "isl-head");
    var back = el("button", "isl-back", "‹ رجوع");
    back.onclick = function () { openChapter(null); };
    top.appendChild(back);
    wrap.appendChild(top);
    wrap.appendChild(el("h2", "isl-h2", c.t));
    wrap.appendChild(el("div", "isl-intro", "اضغط «قريت» لتحسب كل ذكر، و▶ تسمعه."));

    var list = [];
    c.items.forEach(function (it, i) {
      if (it.a) list.push({ url: it.a, title: c.t + " — " + arNum(i + 1) });
    });
    if (list.length > 1) {
      var all = el("button", "isl-btn", "▶ شغّل الباب كله ورا بعض");
      all.onclick = function () { playList(list, 0); };
      wrap.appendChild(all);
    }

    c.items.forEach(function (it, i) {
      var card = el("div", "isl-card isl-dhikr");
      var h = el("div", "isl-card-h");
      h.appendChild(el("div", "isl-badge", it.n > 1 ? "× " + arNum(it.n) : "مرة"));
      h.appendChild(el("div", "isl-chnum", arNum(i + 1)));
      card.appendChild(h);
      card.appendChild(el("div", "isl-dua-t", it.t));
      var foot = el("div", "isl-dua-f");
      foot.appendChild(counter("h" + c.id + "-" + i, it.n, "قريت"));
      if (it.a) foot.appendChild(playBtn(it.a, c.t + " — " + arNum(i + 1), list, i, "sm"));
      card.appendChild(foot);
      wrap.appendChild(card);
    });
    wrap.appendChild(el("div", "isl-note", "المصدر: حصن المسلم — " + c.t));
    return wrap;
  }

  /* ---------------------------------------------------------- تواشيح وإنشاد */
  function anasheed(backHash) {
    var wrap = el("div", "isl-wrap");
    var top = el("div", "isl-head");
    top.appendChild(el("h2", "isl-h2", "تواشيح وإنشاد"));
    wrap.appendChild(top);
    wrap.appendChild(el("div", "isl-intro", "ابتهالات وتواشيح بصوت الشيخ سيد النقشبندي والشيخ نصر الدين طوبار — تسجيلاتهم الأصلية، مش مُعاد تصنيعها."));

    var items = (D.anasheed || []).map(function (a) { return { url: a.u, title: a.t + " — " + a.m }; });
    var playAll = el("button", "isl-btn", "▶ شغّل الكل ورا بعض");
    playAll.onclick = function () { playList(items, 0); };
    wrap.appendChild(playAll);

    var byMunshid = {};
    (D.anasheed || []).forEach(function (a, i) {
      if (!byMunshid[a.m]) byMunshid[a.m] = [];
      byMunshid[a.m].push({ a: a, i: i });
    });
    Object.keys(byMunshid).forEach(function (m) {
      wrap.appendChild(el("div", "isl-sec-h", m));
      byMunshid[m].forEach(function (x) {
        var card = el("div", "isl-card isl-nsh");
        var t = el("div", "isl-nsh-t", x.a.t);
        card.appendChild(t);
        var f = el("div", "isl-dua-f");
        if (x.a.d) f.appendChild(el("span", "isl-ref", mmss(x.a.d)));
        f.appendChild(playBtn(x.a.u, x.a.t + " — " + m, items, x.i, "sm"));
        card.appendChild(f);
        wrap.appendChild(card);
      });
    });
    wrap.appendChild(el("div", "isl-note", "التسجيلات من أرشيف الإنترنت (archive.org) — بتشتغل بإنترنت."));
    return wrap;
  }


  /* ---------------------------------------------------------- الرقية والأدعية */
  function ruqyaView(R) {
    var wrap = el("div", "isl-wrap isl-mahmoum");
    if (!R) { wrap.appendChild(el("div", "isl-intro", "المحتوى مش متحمّل")); return wrap; }
    var head = el("div", "isl-head");
    head.appendChild(el("h2", "isl-h2", R.title));
    wrap.appendChild(head);
    wrap.appendChild(el("div", "isl-intro", R.intro));

    var nav = el("div", "isl-chips");
    R.chapters.forEach(function (c) {
      var b = el("button", "isl-chip", c.ic + " " + c.t);
      b.onclick = function () {
        var t = document.getElementById("isl-rq-" + c.id);
        if (t) {
          var y = t.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop) - 8;
          window.scrollTo(0, y);
        }
      };
      nav.appendChild(b);
    });
    wrap.appendChild(nav);

    R.chapters.forEach(function (c) {
      var card = el("div", "isl-card isl-topic");
      card.id = "isl-rq-" + c.id;
      var h = el("div", "isl-card-h");
      h.appendChild(el("div", "isl-t", c.ic + "  " + c.t));
      card.appendChild(h);
      if (c.lead) card.appendChild(el("p", "isl-lead", c.lead));

      c.groups.forEach(function (g) {
        var sec = el("div", "isl-sec");
        sec.appendChild(el("div", "isl-sec-h", g.t));
        if (g.note) sec.appendChild(el("div", "isl-note", g.note));
        g.blocks.forEach(function (b) {
          if (b.k === "a") {
            var box = el("div", "isl-ayahbox");
            if (b.label) box.appendChild(el("div", "isl-lead", b.label));
            b.parts.forEach(function (p) {
              box.appendChild(el("div", "isl-ayah-t", p.text));
              box.appendChild(el("div", "isl-ref", p.refLabel));
            });
            sec.appendChild(box);
          } else if (b.k === "d") {
            var dbox = el("div", "isl-dua");
            if (b.label) dbox.appendChild(el("div", "isl-lead", b.label));
            dbox.appendChild(el("div", "isl-dua-t", b.text));
            var foot = el("div", "isl-dua-f");
            foot.appendChild(el("span", "isl-ref", b.src || ""));
            dbox.appendChild(foot);
            sec.appendChild(dbox);
          } else if (b.k === "aud") {
            var abox = el("div", "isl-ayahbox isl-audbox");
            if (b.label) abox.appendChild(el("div", "isl-lead", b.label));
            if (b.note) abox.appendChild(el("div", "isl-note", b.note));
            var arow = el("div", "isl-audrow");
            arow.appendChild(playBtn(b.src, b.label || "تشغيل", null, 0, "isl-audbtn"));
            if (b.dur) arow.appendChild(el("span", "isl-audlbl", b.dur));
            abox.appendChild(arow);
            sec.appendChild(abox);
          } else {
            var sbox = el("div", "isl-story");
            sbox.appendChild(el("div", "isl-story-t", b.label));
            sbox.appendChild(el("p", "isl-story-b", b.body));
            if (b.src) sbox.appendChild(el("div", "isl-ref", b.src));
            sec.appendChild(sbox);
          }
        });
        card.appendChild(sec);
      });
      wrap.appendChild(card);
    });

    return wrap;
  }
  function ruqya() { return ruqyaView(window.ISL_RUQYA); }
  function dhikr() { return ruqyaView(window.ISL_DHIKR); }

  /* ---------------------------------------------------------- التصدير */
  window.ISL = {
    data: D,
    audio: {
      play: playUrl, toggle: toggle, playList: playList, stop: stop, next: next, prev: prev,
      state: state, on: function (fn) { listeners.push(fn); },
      reciter: reciter, setReciter: setReciter
    },
    ui: {
      mahmoum: mahmoum, ruqya: ruqya, dhikr: dhikr, surahs: surahs, hisnIndex: hisnIndex, hisnChapter: hisnChapter,
      anasheed: anasheed, counter: counter, playBtn: playBtn, reciterSelect: reciterSelect
    },
    helpers: { el: el, toast: toast, arNum: arNum, suraName: suraName, ayahUrl: ayahUrl },
    openChapter: function (id) { if (openChapter) openChapter(id); },
    bindChapter: function (fn) { openChapter = fn; }
  };
})();

/* ---------------------------------------------------- زر «نسخ» لكل ذكر ودعاء */
(function () {
  if (window.__ISL_COPY) return;
  window.__ISL_COPY = 1;
  var SEL = ".isl-card:not(.isl-nsh), .acard2, .it";
  var MIN = 12;
  var st = document.createElement("style");
  st.textContent =
    ".cp-btn{font:inherit;font-size:13px;background:#fff;border:1px solid #d9d2c0;color:#0F3D2E;" +
    "border-radius:10px;padding:6px 12px;cursor:pointer;margin-inline-start:8px;line-height:1.4}" +
    ".cp-btn:active{background:#f3efe3}" +
    ".cp-toast{position:fixed;inset-inline:0;bottom:26px;margin:auto;width:max-content;max-width:80%;" +
    "background:#0F3D2E;color:#fff;padding:10px 18px;border-radius:999px;font-size:14px;z-index:99999;" +
    "opacity:0;transition:opacity .18s;pointer-events:none}" +
    ".cp-toast.on{opacity:.95}";
  document.head.appendChild(st);

  var tEl = null, tTimer = null;
  function say(msg) {
    if (!tEl) { tEl = document.createElement("div"); tEl.className = "cp-toast"; document.body.appendChild(tEl); }
    tEl.textContent = msg;
    tEl.classList.add("on");
    clearTimeout(tTimer);
    tTimer = setTimeout(function () { tEl.classList.remove("on"); }, 1500);
  }
  var BLOCK = /^(DIV|P|LI|H1|H2|H3|H4|H5|SECTION|ARTICLE|TR|TD|HEADER|FOOTER)$/;
  function walk(n, out) {
    for (var c = n.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) out.push(c.nodeValue);
      else if (c.nodeType === 1) {
        var tag = c.tagName.toUpperCase();
        if (tag === "BR") { out.push("\n"); continue; }
        if (c.classList && (c.classList.contains("isl-acts") || c.classList.contains("a2foot") ||
            c.classList.contains("cp-btn") || tag === "BUTTON")) continue;
        var blk = BLOCK.test(tag);
        if (blk) out.push("\n");
        walk(c, out);
        if (blk) out.push("\n");
      }
    }
    return out;
  }
  function cardText(card) {
    var raw = walk(card, []).join("").replace(/\u00a0/g, " ");
    return raw.split("\n").map(function (x) { return x.replace(/[ \t]+/g, " ").trim(); })
      .filter(function (x) { return x.length; }).join("\n");
  }
  function fallback(txt, ok) {
    var ta = document.createElement("textarea");
    ta.value = txt; ta.setAttribute("readonly", "");
    ta.style.position = "fixed"; ta.style.top = "-1000px"; ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select(); try { ta.setSelectionRange(0, txt.length); } catch (e) {}
    var done = false;
    try { done = document.execCommand("copy"); } catch (e) { done = false; }
    document.body.removeChild(ta);
    ok(done);
  }
  function copy(txt, ok) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { ok(true); }, function () { fallback(txt, ok); });
    } else fallback(txt, ok);
  }
  function addBtn(card) {
    if (card.getAttribute("data-cp")) return;
    if (cardText(card).length < MIN) return;
    card.setAttribute("data-cp", "1");
    var b = document.createElement("button");
    b.type = "button"; b.className = "cp-btn"; b.textContent = "نسخ";
    b.addEventListener("click", function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      var txt = cardText(card);
      if (!txt) return;
      copy(txt, function (ok) { say(ok ? "اتنسخ" : "مش قادر أنسخ، حدّد النص بإيدك"); });
    });
    var acts = card.querySelector(".isl-acts, .a2foot");
    if (acts) acts.appendChild(b); else card.appendChild(b);
  }
  function scan(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.matches && root.matches(SEL)) addBtn(root);
    if (root.querySelectorAll) {
      var xs = root.querySelectorAll(SEL);
      for (var i = 0; i < xs.length; i++) addBtn(xs[i]);
    }
  }
  function boot() {
    scan(document.body);
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++)
        for (var j = 0; j < ms[i].addedNodes.length; j++) scan(ms[i].addedNodes[j]);
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

/* ------------------------------------ زر تشغيل الأدعية المسجّلة (صوت مسجّل) */
(function () {
  if (window.__ISL_TTSBTN) return;
  window.__ISL_TTSBTN = 1;
  function norm(s) {
    return String(s || "")
      .replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g, "")
      .replace(/[إأآٱ]/g, "ا")
      .replace(/[^\w\u0600-\u06FF]+/g, " ")
      .replace(/\s+/g, " ").trim();
  }
  function findTts(text) {
    var L = window.ISL_TTS;
    if (!L || !L.length) return null;
    var n = norm(text);
    for (var i = 0; i < L.length; i++) {
      if (L[i] && L[i].t && L[i].t.length > 15 && n.indexOf(L[i].t) >= 0) return L[i];
    }
    return null;
  }
  function cardText(card) {
    var c = card.cloneNode(true);
    var kill = c.querySelectorAll("button, .isl-acts, .a2foot, .cp-btn");
    for (var i = 0; i < kill.length; i++) if (kill[i].parentNode) kill[i].parentNode.removeChild(kill[i]);
    return (c.innerText || c.textContent || "");
  }
  function addPlay(card) {
    if (card.getAttribute("data-tts")) return;
    var e = findTts(cardText(card));
    if (!e) return;
    card.setAttribute("data-tts", "1");
    var b = document.createElement("button");
    b.type = "button"; b.className = "cp-btn tts-btn"; b.textContent = "\u25B6";
    b.setAttribute("aria-label", "تشغيل الصوت");
    b.addEventListener("click", function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      try {
        if (window.ISL && ISL.audio && ISL.audio.toggle) ISL.audio.toggle(e.f, "دعاء");
        else { var a = new Audio(e.f); a.play(); }
      } catch (err) {}
    });
    var acts = card.querySelector(".isl-acts, .a2foot");
    if (acts) acts.insertBefore(b, acts.firstChild);
    else card.insertBefore(b, card.firstChild);
  }
  function scan(root) {
    if (!root || root.nodeType !== 1) return;
    var sel = ".isl-card:not(.isl-nsh), .acard2, .it, .dhikr";
    if (root.matches && root.matches(sel)) addPlay(root);
    if (root.querySelectorAll) {
      var xs = root.querySelectorAll(sel);
      for (var i = 0; i < xs.length; i++) addPlay(xs[i]);
    }
  }
  function boot() {
    scan(document.body);
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++)
        for (var j = 0; j < ms[i].addedNodes.length; j++) scan(ms[i].addedNodes[j]);
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
