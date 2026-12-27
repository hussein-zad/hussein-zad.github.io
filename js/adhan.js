/* ISL_ADHAN — مواقيت الصلاة والأذان (زَاد / أنيس)
   نفس حساب الطريقة المصرية اللي في التطبيق، فالأرقام متطابقة. */
(function () {
  "use strict";
  if (window.ISL_ADHAN) return;

  var RADIO_URL = "https://stream.radiojar.com/8s5u5tpdtwzuv";
  var ADHAN_URL = "adhan.mp3"; /* ملف زَاد نفسه — يشتغل أوفلاين من جوّه التطبيق */
  var NAMES = ["الفجر", "الشروق", "الظهر", "العصر", "المغرب", "العشاء"];
  var PRAYERS = [0, 2, 3, 4, 5]; /* الشروق مش أذان */

  var CITIES = [
    { n: "القاهرة", lat: 30.0444, lon: 31.2357, tz: 2 },
    { n: "الجيزة", lat: 30.0131, lon: 31.2089, tz: 2 },
    { n: "الإسكندرية", lat: 31.2001, lon: 29.9187, tz: 2 },
    { n: "طنطا", lat: 30.7865, lon: 31.0004, tz: 2 },
    { n: "المنصورة", lat: 31.0409, lon: 31.3785, tz: 2 },
    { n: "أسيوط", lat: 27.1809, lon: 31.1837, tz: 2 },
    { n: "أسوان", lat: 24.0889, lon: 32.8998, tz: 2 },
    { n: "بورسعيد", lat: 31.2653, lon: 32.3019, tz: 2 },
    { n: "الغردقة", lat: 27.2579, lon: 33.8116, tz: 2 },
    { n: "مكة المكرمة", lat: 21.4225, lon: 39.8262, tz: 3 },
    { n: "المدينة المنورة", lat: 24.4672, lon: 39.6111, tz: 3 },
    { n: "الرياض", lat: 24.7136, lon: 46.6753, tz: 3 },
    { n: "دبي", lat: 25.2048, lon: 55.2708, tz: 4 },
    { n: "الكويت", lat: 29.3759, lon: 47.9774, tz: 3 },
    { n: "الدوحة", lat: 25.2854, lon: 51.531, tz: 3 }
  ];

  function rad(d) { return d * Math.PI / 180; }
  function norm(h) { h = h % 24; if (h < 0) h += 24; return h; }
  function julian(y, m, d) {
    var Y = y, M = m;
    if (M <= 2) { Y -= 1; M += 12; }
    var A = Math.floor(Y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + d + B - 1524.5;
  }
  function hourAngle(alt, lat, decl) {
    var c = (Math.sin(rad(alt)) - Math.sin(rad(lat)) * Math.sin(decl)) /
            (Math.cos(rad(lat)) * Math.cos(decl));
    if (c > 1) c = 1; if (c < -1) c = -1;
    return Math.acos(c) * 180 / Math.PI / 15;
  }

  /* بيرجّع ٦ مواقيت بالساعات العشرية */
  function timesFor(city, date) {
    var y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
    var lat = city.lat, lon = city.lon, tz = city.tz;
    var D = julian(y, m, d) - 2451545.0;
    var g = rad(357.529 + 0.98560028 * D);
    var q = 280.459 + 0.98564736 * D;
    var L = rad(q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g));
    var e = rad(23.439 - 0.00000036 * D);
    var decl = Math.asin(Math.sin(e) * Math.sin(L));
    var ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) * 180 / Math.PI;
    var eqt = (q - ra) / 15;
    eqt = norm(eqt + 12) - 12;
    var dhuhr = 12 + tz - lon / 15 - eqt;
    var out = [];
    out[2] = dhuhr;
    out[1] = dhuhr - hourAngle(-0.833, lat, decl);
    out[4] = dhuhr + hourAngle(-0.833, lat, decl);
    out[0] = dhuhr - hourAngle(-19.5, lat, decl);
    out[5] = dhuhr + hourAngle(-17.5, lat, decl);
    var asrAlt = Math.atan(1 / (1 + Math.tan(Math.abs(rad(lat) - decl)))) * 180 / Math.PI;
    out[3] = dhuhr + hourAngle(asrAlt, lat, decl);
    for (var i = 0; i < 6; i++) out[i] = norm(out[i]);
    return out;
  }

  function minutesOf(h) { return Math.ceil(h * 60); }
  function fmt(min) {
    var h24 = Math.floor(min / 60) % 24, m = ((min % 60) + 60) % 60;
    var h = h24 % 12; if (h === 0) h = 12;
    return ar(h) + ":" + (m < 10 ? "٠" : "") + ar(m) + (h24 < 12 ? " ص" : " م");
  }
  function ar(n) {
    var d = "٠١٢٣٤٥٦٧٨٩", s = String(n), o = "";
    for (var i = 0; i < s.length; i++) o += d.charAt(+s.charAt(i));
    return o;
  }

  /* عدّاد الوقت الباقي — بيتحدّث لوحده كل ١٥ ثانية */
  function plural(n, one, two, few, many) {
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return few.replace("%", ar(n));
    return many.replace("%", ar(n));
  }
  function leftText(secs) {
    if (secs < 60) return "باقي أقل من دقيقة";
    var m = Math.floor(secs / 60), h = Math.floor(m / 60), mm = m % 60;
    if (h > 0) {
      var hs = plural(h, "ساعة", "ساعتين", "% ساعات", "% ساعة");
      if (mm === 0) return "باقي " + hs;
      return "باقي " + hs + " و" + plural(mm, "دقيقة", "دقيقتين", "% دقايق", "% دقيقة");
    }
    return "باقي " + plural(m, "دقيقة", "دقيقتين", "% دقايق", "% دقيقة");
  }
  function secsLeft(min) {
    var n = new Date();
    var left = min * 60 - (n.getHours() * 3600 + n.getMinutes() * 60 + n.getSeconds());
    if (left <= 0) left += 86400;
    return left;
  }

  var liveFns = [], liveTimer = null;
  function liveWatch(fn, node) {
    fn.node = node;
    liveFns.push(fn);
    if (liveTimer) return;
    liveTimer = setInterval(function () {
      for (var i = liveFns.length - 1; i >= 0; i--) {
        var f = liveFns[i];
        if (f.node && !document.body.contains(f.node)) { liveFns.splice(i, 1); continue; }
        try { f(); } catch (e) { }
      }
      if (!liveFns.length) { clearInterval(liveTimer); liveTimer = null; }
    }, 1000);
  }

  function store(k, v) {
    try { if (v === undefined) return localStorage.getItem("isl-adhan-" + k); localStorage.setItem("isl-adhan-" + k, v); } catch (e) { return null; }
  }

  function currentCity() {
    var name = store("city") || "القاهرة";
    for (var i = 0; i < CITIES.length; i++) if (CITIES[i].n === name) return CITIES[i];
    var lat = parseFloat(store("lat")), lon = parseFloat(store("lon")), tz = parseFloat(store("tz"));
    if (!isNaN(lat) && !isNaN(lon)) return { n: name, lat: lat, lon: lon, tz: isNaN(tz) ? 2 : tz };
    return CITIES[0];
  }
  function setCity(c) {
    store("city", c.n); store("lat", c.lat); store("lon", c.lon); store("tz", c.tz);
  }

  function native() { return (window.ZadNative && window.ZadNative.adhanInfo) ? window.ZadNative : null; }
  function nativeInfo() {
    var n = native();
    if (!n) return null;
    try { return JSON.parse(n.adhanInfo()); } catch (e) { return null; }
  }

  function todayTimes() {
    var ni = nativeInfo();
    if (ni && ni.times && ni.times.length) {
      return ni.times.map(function (t) {
        var p = String(t.t).split(":");
        return { n: t.n, min: parseInt(p[0], 10) * 60 + parseInt(p[1], 10) };
      });
    }
    var city = currentCity();
    var raw = timesFor(city, new Date());
    return raw.map(function (h, i) { return { n: NAMES[i], min: minutesOf(h) }; });
  }

  function nextPrayer(list) {
    var now = new Date();
    var mins = now.getHours() * 60 + now.getMinutes();
    for (var k = 0; k < PRAYERS.length; k++) {
      var idx = PRAYERS[k];
      if (list[idx].min > mins) return { i: idx, min: list[idx].min };
    }
    return { i: 0, min: list[0].min, tomorrow: true };
  }

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  /* شريط مختصر للرئيسية */
  function pad2(n) { return (n < 10 ? "٠" : "") + ar(n); }
  function hms(secs) {
    if (secs < 0) secs = 0;
    var h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
    return pad2(h) + ":" + pad2(m) + ":" + pad2(s);
  }
  function prevMin(list, idx) {
    var k = PRAYERS.indexOf(idx);
    var p = PRAYERS[(k - 1 + PRAYERS.length) % PRAYERS.length];
    var m = list[p].min;
    if (m >= list[idx].min) m -= 1440;
    return m;
  }

  function strip() {
    var list = todayTimes();
    var box = el("div", "prayer-strip");
    var left = el("div", "ps-l");

    var card = el("div", "ps-card");
    card.style.cssText = "display:flex;align-items:center;gap:10px;"
      + "background:rgba(201,162,39,.08);border:1px solid rgba(201,162,39,.42);"
      + "border-radius:12px;padding:7px 10px";

    var NS = "http://www.w3.org/2000/svg";
    var ring = document.createElementNS(NS, "svg");
    ring.setAttribute("width", "34"); ring.setAttribute("height", "34");
    ring.setAttribute("viewBox", "0 0 36 36");
    ring.style.flex = "0 0 auto";
    var track = document.createElementNS(NS, "circle");
    track.setAttribute("cx", "18"); track.setAttribute("cy", "18"); track.setAttribute("r", "15.5");
    track.setAttribute("fill", "none"); track.setAttribute("stroke", "rgba(15,61,46,.13)");
    track.setAttribute("stroke-width", "3");
    var arc = document.createElementNS(NS, "circle");
    arc.setAttribute("cx", "18"); arc.setAttribute("cy", "18"); arc.setAttribute("r", "15.5");
    arc.setAttribute("fill", "none"); arc.setAttribute("stroke", "#C9A227");
    arc.setAttribute("stroke-width", "3"); arc.setAttribute("stroke-linecap", "round");
    arc.setAttribute("stroke-dasharray", "97.4"); arc.setAttribute("stroke-dashoffset", "97.4");
    arc.setAttribute("transform", "rotate(-90 18 18)");
    ring.appendChild(track); ring.appendChild(arc);

    var mid = el("div");
    mid.style.cssText = "flex:1;min-width:0;text-align:right";
    var top = el("div");
    top.style.cssText = "display:flex;align-items:baseline;gap:7px;flex-wrap:wrap";
    var nameEl = el("span");
    nameEl.style.cssText = "font-size:17px;font-weight:700;color:var(--isl-ink,#0F3D2E);line-height:1.2";
    var timeEl = el("span");
    timeEl.style.cssText = "font-size:12.5px;color:var(--isl-soft,#6b7f74)";
    var cd = el("div");
    cd.style.cssText = "font-size:20px;font-weight:700;color:#B8901F;direction:ltr;"
      + "text-align:right;line-height:1.3;unicode-bidi:isolate";
    top.appendChild(nameEl); top.appendChild(timeEl);
    mid.appendChild(top); mid.appendChild(cd);
    card.appendChild(mid);
    card.appendChild(ring);
    left.appendChild(card);

    var row = el("div", "ps-times");
    var cells = [];
    PRAYERS.forEach(function (i) {
      var c = el("span", "ps-t", list[i].n + " " + fmt(list[i].min));
      cells.push({ i: i, e: c });
      row.appendChild(c);
    });
    left.appendChild(row);
    box.appendChild(left);
    var b = el("button", "ps-go", "›");
    box.appendChild(b);

    function paint() {
      var now = todayTimes();
      var nx = nextPrayer(now);
      var rest = secsLeft(nx.min);
      nameEl.textContent = now[nx.i].n;
      timeEl.textContent = fmt(nx.min);
      cd.textContent = hms(rest);
      var total = (nx.min - prevMin(now, nx.i)) * 60;
      var frac = total > 0 ? 1 - rest / total : 0;
      if (frac < 0) frac = 0; if (frac > 1) frac = 1;
      arc.setAttribute("stroke-dashoffset", (97.4 * (1 - frac)).toFixed(1));
      for (var k = 0; k < cells.length; k++) {
        cells[k].e.className = "ps-t" + (cells[k].i === nx.i ? " on" : "");
        cells[k].e.textContent = now[cells[k].i].n + " " + fmt(now[cells[k].i].min);
      }
    }
    paint();
    liveWatch(paint, box);
    return box;
  }

  /* الشاشة الكاملة */
  function view() {
    var wrap = el("div", "isl-wrap isl-adhan");
    var ni = nativeInfo();
    var city = currentCity();
    var list = todayTimes();
    var nx = nextPrayer(list);

    wrap.appendChild(el("h2", "isl-h2", "الأذان ومواقيت الصلاة"));
    wrap.appendChild(el("div", "isl-intro",
      "المواقيت بحساب الطريقة المصرية لمدينة " + (ni ? ni.city : city.n) + ". الأذان بصوت الشيخ نصر الدين طوبار."));

    var nextBox = el("div", "ad-next");
    nextBox.appendChild(el("div", "ad-next-l", "الأذان القادم"));
    nextBox.appendChild(el("div", "ad-next-n", list[nx.i].n));
    nextBox.appendChild(el("div", "ad-next-t", fmt(nx.min) + (nx.tomorrow ? " (بكرة)" : "")));
    wrap.appendChild(nextBox);

    var table = el("div", "ad-times");
    list.forEach(function (t, i) {
      if (i === 1) return; /* الشروق مش أذان — بنعرضه بس في الشريط */
      var r = el("div", "ad-row" + (i === nx.i ? " on" : ""));
      r.appendChild(el("span", "ad-n", t.n));
      r.appendChild(el("span", "ad-t", fmt(t.min)));
      table.appendChild(r);
    });
    wrap.appendChild(table);

    /* التشغيل */
    var playRow = el("div", "isl-acts");
    var play = el("button", "isl-btn", "▶ اسمع الأذان");
    play.onclick = function () {
      if (window.ISL) ISL.audio.toggle(ADHAN_URL, "الأذان — الشيخ نصر الدين طوبار", null, -1);
    };
    playRow.appendChild(play);
    wrap.appendChild(playRow);

    /* التبديل */
    var on = ni ? !!ni.enabled : true;
    var toggleRow = el("div", "ad-switch");
    var label = el("div", "ad-switch-l", "الأذان وقت الصلاة");
    var btn = el("button", "ad-toggle" + (on ? " on" : ""), on ? "شغال" : "متوقف");
    btn.onclick = function () {
      on = !on;
      btn.textContent = on ? "شغال" : "متوقف";
      btn.classList.toggle("on", on);
      var n = native();
      if (n && n.adhanEnable) n.adhanEnable(on);
    };
    toggleRow.appendChild(label);
    toggleRow.appendChild(btn);
    wrap.appendChild(toggleRow);

    if (!ni) {
      wrap.appendChild(el("div", "isl-note",
        "التشغيل في الخلفية (والأذان بيشتغل والتطبيق مقفول) محتاج تطبيق الأندرويد. من المتصفح تقدر تسمع الأذان هنا، وتشوف المواقيت."));
    } else {
      var bat = el("button", "isl-btn ghost", "خلّي التطبيق ميوقفش في الخلفية");
      bat.onclick = function () { if (native() && native().adhanBatteryExempt) native().adhanBatteryExempt(); };
      wrap.appendChild(bat);
      var test = el("button", "isl-btn ghost", "جرّب الأذان بعد دقيقة");
      test.onclick = function () {
        if (native() && native().adhanTest) {
          native().adhanTest(60);
          if (window.ISL) ISL.helpers.toast("هيشتغل بعد دقيقة — اقفل التطبيق واختبر");
        }
      };
      wrap.appendChild(test);
      wrap.appendChild(el("div", "isl-note",
        "لو الموبايل في وضع توفير البطارية، النظام ممكن يأخّر التنبيه. فعّل «خلّي التطبيق ميوقفش» فوق، وشيل التطبيق من قائمة توفير البطارية."));
    }

    /* المدينة */
    var cityBox = el("div", "ad-city");
    cityBox.appendChild(el("div", "ad-city-l", "المدينة"));
    var sel = el("select", "isl-rec-s");
    CITIES.forEach(function (c) {
      var o = el("option", null, c.n);
      o.value = c.n;
      if (c.n === (ni ? ni.city : city.n)) o.selected = true;
      sel.appendChild(o);
    });
    sel.onchange = function () {
      var c = null;
      for (var i = 0; i < CITIES.length; i++) if (CITIES[i].n === sel.value) c = CITIES[i];
      if (!c) return;
      setCity(c);
      var n = native();
      if (n && n.adhanCity) n.adhanCity(c.n, c.lat, c.lon, c.tz);
      if (window.ISL) ISL.helpers.toast("اتغيرت المدينة: " + c.n);
      setTimeout(function () { location.reload(); }, 400);
    };
    cityBox.appendChild(sel);
    wrap.appendChild(cityBox);

    var geo = el("button", "isl-btn ghost", "استخدم موقعي");
    geo.onclick = function () {
      if (!navigator.geolocation) { if (window.ISL) ISL.helpers.toast("المتصفح مش بيدعم الموقع"); return; }
      if (window.ISL) ISL.helpers.toast("بحدد موقعك…");
      navigator.geolocation.getCurrentPosition(function (pos) {
        var lat = pos.coords.latitude, lon = pos.coords.longitude;
        var tz = -new Date().getTimezoneOffset() / 60;
        var c = { n: "موقعي", lat: lat, lon: lon, tz: tz };
        setCity(c);
        var n = native();
        if (n && n.adhanCity) n.adhanCity(c.n, lat, lon, tz);
        if (window.ISL) ISL.helpers.toast("اتحدد موقعك");
        setTimeout(function () { location.reload(); }, 500);
      }, function () {
        if (window.ISL) ISL.helpers.toast("مقدرتش أجيب الموقع — اختار المدينة");
      }, { timeout: 12000, maximumAge: 600000 });
    };
    wrap.appendChild(geo);

    wrap.appendChild(el("div", "isl-note",
      "المواقيت حساب فلكي للطريقة المصرية (الفجر ١٩.٥° — العشاء ١٧.٥°). لو مسجدك بيختلف بدقيقة أو دقيقتين، اتبع أذان مسجدك."));

    /* إذاعة القرآن الكريم — الاستثناء الوحيد اللي محتاج نت */
    var radioRow = el("div", "isl-acts");
    var radioBtn = el("button", "isl-btn", "📻 إذاعة القرآن الكريم");
    radioBtn.onclick = function () {
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        if (window.ISL) ISL.helpers.toast("البث محتاج إنترنت");
        return;
      }
      if (window.ISL) ISL.audio.toggle(RADIO_URL, "إذاعة القرآن الكريم من القاهرة");
    };
    radioRow.appendChild(radioBtn);
    wrap.appendChild(radioRow);
    wrap.appendChild(el("div", "isl-note",
      "البث المباشر محتاج إنترنت — ده الاستثناء الوحيد في التطبيق، والباقي كله شغال أوفلاين."));

    /* لينك التطبيق التاني */
    var crossRow = el("div", "isl-acts");
    var crossBtn = el("button", "isl-btn ghost", "افتح أنيس");
    crossBtn.onclick = function () { window.location.href = "https://hussein-zad.github.io/hussein-anis/"; };
    crossRow.appendChild(crossBtn);
    wrap.appendChild(crossRow);
    wrap.appendChild(el("div", "isl-note", "أنيس: أذكار الصباح والمساء، قرآن وأدعية، ومواقيت الصلاة."));

    return wrap;
  }

  window.ISL_ADHAN = {
    view: view, strip: strip, todayTimes: todayTimes, nextPrayer: nextPrayer,
    cities: CITIES, adhanUrl: ADHAN_URL, fmt: fmt, ar: ar, leftText: leftText
  };
})();
