/* الأذكار اليومية (صباح / مساء / نوم / بعد الصلاة / رقية) — نفس نصّ ونفس عدّاد أنيس */
(function () {
  "use strict";

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  /* صوت الأذكار الجديد: ملف لكل ذكر — adhkar-subh-01 … adhkar-masa-17 */
  function newAudio(gi, ii) {
    var R = window.ADHKAR_AUDIO_READY || {};
    var pre = gi === 0 ? "subh" : (gi === 1 ? "masa" : null);
    if (!pre) return null;
    var max = R[pre] || 0;
    var n = ii + 1;
    if (n > max) return null;
    return "audio/adhkar/adhkar-" + pre + "-" + (n < 10 ? "0" + n : "" + n) + ".mp3";
  }
  function downloadSection(gi, toast) {
    var pre = gi === 0 ? "subh" : (gi === 1 ? "masa" : null);
    if (!pre) return;
    var R = window.ADHKAR_AUDIO_READY || {};
    if (!(R[pre] || 0)) { if (toast) toast("الصوت لسه مش متاح"); return; }
    if (/appassets\.local/.test(location.host) || window.Android) {
      if (toast) toast("الصوت محفوظ جوّه التطبيق — شغّال من غير نت");
      return;
    }
    window.open("audio/adhkar/" + pre + ".zip", "_blank");
  }

  function k(gi, ii) { return "isl-daily-" + gi + "-" + ii; }
  function read(gi, ii) { try { return parseInt(localStorage.getItem(k(gi, ii)) || "0", 10) || 0; } catch (e) { return 0; } }

  function progress(gi) {
    var D = window.DATA.adhkar, g = D.groups[gi], done = 0;
    g.items.forEach(function (it, ii) { if (read(gi, ii) >= it.n) done++; });
    return { done: done, total: g.items.length, pct: g.items.length ? Math.round(done / g.items.length * 100) : 0 };
  }
  window.DAILY_PROGRESS = progress;

  window.DAILY_ADHKAR_VIEW = function (gi) {
    var D = window.DATA.adhkar, g = D.groups[gi];
    var wrap = el("div", "isl-wrap");
    if (!g) { wrap.appendChild(el("div", "isl-intro", "القسم مش موجود")); return wrap; }

    var head = el("div", "isl-head");
    head.appendChild(el("h2", "isl-h2", g.t));
    wrap.appendChild(head);
    if (g.note) wrap.appendChild(el("div", "isl-intro", g.note));

    var pr = progress(gi);
    var bar = el("div", "grp-bar");
    var lab = el("div", "grp-prog");
    lab.id = "daily-progress";
    lab.textContent = pr.done + " / " + pr.total;
    bar.appendChild(lab);

    var map = window.ANIS_ADHKAR_AUDIO || {};
    var list = [];
    g.items.forEach(function (it, ii) {
      var u = newAudio(gi, ii) || map[gi + "-" + ii];
      if (u) list.push({ url: u, title: it.t || g.t });
    });
    if (list.length > 1) {
      var all = el("button", "isl-btn ghost", "▶ اسمع القسم كله ورا بعض");
      all.onclick = function () { ISL.audio.playList(list, 0); };
      bar.appendChild(all);
    }
    if (gi === 0 || gi === 1) {
      var dl = el("button", "isl-btn ghost", gi === 0 ? "⤓ تحميل صوت الصباح" : "⤓ تحميل صوت المساء");
      dl.onclick = function () { downloadSection(gi, ISL.helpers.toast); };
      bar.appendChild(dl);
    }
    wrap.appendChild(bar);
    if (gi === 4 && location.pathname.indexOf("/adhkar") > -1) {
      var rcard = el("div", "isl-card isl-audbox");
      var rh = el("div", "isl-card-h");
      rh.appendChild(el("div", "isl-t", "الرقية الشرعية كاملة — بصوت القارئ إسلام صبحي"));
      rcard.appendChild(rh);
      rcard.appendChild(el("div", "isl-intro", "التسجيل الرسمي الكامل (٢٦:٥٧ دقيقة)، مضمّن جوّه التطبيق وشغّال من غير نت."));
      var rbtn = el("button", "isl-btn", "▶ تشغيل الرقية كاملة");
      var rau = document.createElement("audio");
      rau.preload = "none";
      rau.src = "/audio/ruqya-islam-sobhi.mp3";
      rbtn.onclick = function () {
        if (rau.paused) { rau.play(); rbtn.textContent = "⏸ إيقاف"; }
        else { rau.pause(); rbtn.textContent = "▶ تشغيل الرقية كاملة"; }
      };
      rau.onended = function () { rbtn.textContent = "▶ تشغيل الرقية كاملة"; };
      rcard.appendChild(rbtn);
      rcard.appendChild(rau);
      wrap.appendChild(rcard);
    }


    var audioIdx = 0;
    g.items.forEach(function (it, ii) {
      var card = el("div", "isl-card isl-dhikr");
      var top = el("div", "isl-card-h");
      top.appendChild(el("div", "isl-t", it.t || ("ذكر " + (ii + 1))));
      top.appendChild(el("div", "isl-badge", it.n > 1 ? "× " + ISL.helpers.arNum(it.n) : "مرة"));
      card.appendChild(top);

      var body = el("div", "isl-dua-t");
      String(it.body || "").split("\n").forEach(function (line, n) {
        if (n > 0) body.appendChild(document.createElement("br"));
        body.appendChild(document.createTextNode(line));
      });
      card.appendChild(body);
      if (it.src) card.appendChild(el("div", "isl-ref", it.src));

      var foot = el("div", "isl-dua-f");
      var btn = ISL.ui.counter("d" + gi + "-" + ii, it.n, "قريت");
      foot.appendChild(btn);

      var u = newAudio(gi, ii) || map[gi + "-" + ii];
      if (u) {
        var myIdx = audioIdx++;
        foot.appendChild(ISL.ui.playBtn(u, it.t || g.t, list, myIdx, "sm"));
      }
      card.appendChild(foot);
      wrap.appendChild(card);
    });

    wrap.appendChild(el("div", "isl-note", "المصدر: «حصن المسلم» والتسجيلات المنشورة له."));
    return wrap;
  };
})();
