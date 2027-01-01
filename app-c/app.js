/* فلوسي — تطبيق مصاريف شخصي */
(function () {
'use strict';

/* ---------- جسر التخزين ---------- */
var A = window.Android;
if (!A) {
  A = window.Android = {
    load: function () { return localStorage.getItem('feloosi_data') || ''; },
    save: function (j) { localStorage.setItem('feloosi_data', j); },
    getPin: function () { return localStorage.getItem('feloosi_pin') || ''; },
    setPin: function (p) { localStorage.setItem('feloosi_pin', p || ''); },
    clearAll: function () { localStorage.clear(); },
    toast: function (m) { alert(m); },
    exitApp: function () {},
    exportFile: function (n, c) { var b = new Blob([c], { type: 'application/json' }); var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; a.click(); return 'OK:تنزيل'; },
    importFile: function () { toast('الاستيراد من داخل التطبيق بس'); }
  };
}

var DEF = {
  v: 1,
  who: 'me',
  accounts: [
    { id: 'acc1', name: 'انستا باي', initial: 0 },
    { id: 'acc2', name: 'المحفظة', initial: 0 },
    { id: 'acc3', name: 'كريدي أجريكول', initial: 0 }
  ],
  catsOut: [
    { id: 'o1', name: 'مصاريف يومية', e: '🛒' },
    { id: 'o2', name: 'مواصلات', e: '🚌' },
    { id: 'o3', name: 'قهوة', e: '☕' },
    { id: 'o4', name: 'طوارئ', e: '🚑' },
    { id: 'o5', name: 'صدقات', e: '🤲' }
  ],
  catsIn: [
    { id: 'i1', name: 'راتب', e: '💼' },
    { id: 'i2', name: 'دخل إضافي', e: '💡' },
    { id: 'i3', name: 'هدية', e: '🎁' }
  ],
  entries: [],
  goal: 0
};

var S = null;
var tab = 'home';
var today = new Date();
var mk = ym(today);
var editId = null;
var form = null;

/* ---------- أدوات ---------- */
function ym(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1); }
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function dstr(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function todayStr() { return dstr(new Date()); }
function uid() { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function num(v) { var n = parseFloat(String(v).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; }
function fmt(n) {
  n = Math.round((n || 0) * 100) / 100;
  var s = Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
  return n < 0 ? ('\u2066-' + s + '\u2069') : s;
}
function money(n) { return fmt(n) + ' ج.م'; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
function byName(b) { return b === 'wife' ? 'مراتي' : 'أنا'; }
var MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
function mLabel(key) { var p = key.split('-'); return MN[parseInt(p[1], 10) - 1] + ' ' + p[0]; }
function shiftMonth(key, delta) {
  var p = key.split('-'); var d = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1 + delta, 1);
  return ym(d);
}
function dayLabel(d) {
  var p = d.split('-'); var dt = new Date(+p[0], +p[1] - 1, +p[2]);
  var t = todayStr();
  if (d === t) return 'النهاردة';
  var y = new Date(); y.setDate(y.getDate() - 1);
  if (d === dstr(y)) return 'امبارح';
  return p[2] + ' ' + MN[+p[1] - 1];
}
function toast(m) {
  var el = document.getElementById('toast');
  el.textContent = m; el.classList.remove('hidden');
  clearTimeout(el._t); el._t = setTimeout(function () { el.classList.add('hidden'); }, 2600);
}

/* ---------- حساب ---------- */
function save() { A.save(JSON.stringify(S)); }
function load() {
  var raw = A.load();
  if (raw) {
    try {
      var o = JSON.parse(raw);
      if (o && typeof o === 'object') { S = Object.assign({}, DEF, o); }
    } catch (e) { S = null; }
  }
  if (!S) { S = JSON.parse(JSON.stringify(DEF)); save(); }
  if (!S.accounts || !S.accounts.length) S.accounts = JSON.parse(JSON.stringify(DEF.accounts));
  if (!S.catsOut || !S.catsOut.length) S.catsOut = JSON.parse(JSON.stringify(DEF.catsOut));
  if (!S.catsIn || !S.catsIn.length) S.catsIn = JSON.parse(JSON.stringify(DEF.catsIn));
  if (!S.entries) S.entries = [];
  if (S.goal == null) S.goal = 0;
  if (!S.who) S.who = 'me';
}
function accById(id) { for (var i = 0; i < S.accounts.length; i++) if (S.accounts[i].id === id) return S.accounts[i]; return null; }
function catById(t, id) {
  var arr = t === 'in' ? S.catsIn : S.catsOut;
  for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
  return null;
}
function balance(accId) {
  var a = accById(accId); var b = a ? num(a.initial) : 0;
  for (var i = 0; i < S.entries.length; i++) {
    var e = S.entries[i];
    if (e.acc !== accId) continue;
    if (e.t === 'in') b += num(e.a);
    else if (e.t === 'out') b -= num(e.a);
    else if (e.t === 'save') b -= num(e.a);
    else if (e.t === 'unsave') b += num(e.a);
  }
  return b;
}
function totalBalance() { var t = 0; S.accounts.forEach(function (a) { t += balance(a.id); }); return t; }
function savedTotal() {
  var t = 0;
  S.entries.forEach(function (e) { if (e.t === 'save') t += num(e.a); else if (e.t === 'unsave') t -= num(e.a); });
  return t;
}
function monthEntries(key) { return S.entries.filter(function (e) { return String(e.d).slice(0, 7) === key; }); }
function monthTotals(key) {
  var r = { in: 0, out: 0, save: 0, unsave: 0 };
  monthEntries(key).forEach(function (e) { r[e.t] = (r[e.t] || 0) + num(e.a); });
  return r;
}
function prevKey(key) { return shiftMonth(key, -1); }

/* ---------- الرقم السري ---------- */
var lockMode = 'unlock', lockBuf = '', lockFirst = '', lockAfter = '';
function hpin(p) {
  var s = 'feloosi|' + p, h = 5381;
  for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return 'h' + (h >>> 0).toString(36) + '-' + p.length;
}
function pinSet() { return !!A.getPin(); }
function lockShow(mode, sub, after) {
  lockMode = mode; lockBuf = ''; lockAfter = after || '';
  if (mode === 'set') lockFirst = '';
  document.getElementById('lock').classList.remove('hidden');
  document.getElementById('app').classList.add('hidden');
  document.getElementById('lockSub').textContent = sub || (mode === 'set' ? 'اختار رقم سري من ٤ أرقام' : 'اكتب الرقم السري');
  document.getElementById('lockMsg').textContent = '';
  var fb = document.getElementById('forgotBtn');
  if (fb) {
    fb.style.display = (mode === 'set' || mode === 'confirm') ? 'none' : 'block';
    fb.textContent = 'نسيت الرقم السري؟';
  }
  renderDots();
}
function renderDots() {
  var d = document.getElementById('lockDots');
  var h = '';
  for (var i = 0; i < 4; i++) h += '<i class="' + (i < lockBuf.length ? 'f' : '') + '"></i>';
  d.innerHTML = h;
}
function lockKey(k) {
  if (k === 'del') { lockBuf = lockBuf.slice(0, -1); renderDots(); return; }
  if (lockBuf.length >= 4) return;
  lockBuf += k; renderDots();
  if (lockBuf.length === 4) setTimeout(lockSubmit, 120);
}
function lockMsg(m) { document.getElementById('lockMsg').textContent = m; }
function lockSubmit() {
  var pin = A.getPin();
  if (lockMode === 'set') {
    lockFirst = lockBuf;
    lockShow('confirm', 'اكتب الرقم تاني للتأكيد');
    return;
  }
  if (lockMode === 'confirm') {
    if (lockBuf === lockFirst) {
      A.setPin(hpin(lockBuf));
      document.getElementById('lock').classList.add('hidden');
      document.getElementById('app').classList.remove('hidden');
      toast('الرقم السري اتفعّل');
      render();
      trySharedImport();
    } else {
      lockShow('set', 'الرقمين مش زي بعض. اختار من جديد');
    }
    return;
  }
  if (lockMode === 'unlock') {
    if (hpin(lockBuf) === pin) {
      document.getElementById('lock').classList.add('hidden');
      document.getElementById('app').classList.remove('hidden');
      render();
      trySharedImport();
    } else { lockMsg('الرقم غلط'); lockBuf = ''; renderDots(); }
    return;
  }
  if (lockMode === 'verify') {
    if (hpin(lockBuf) === pin) {
      if (lockAfter === 'remove') {
        A.setPin('');
        document.getElementById('lock').classList.add('hidden');
        document.getElementById('app').classList.remove('hidden');
        toast('القفل اتشال');
      } else {
        lockShow('set', 'اختار الرقم السري الجديد');
      }
    } else { lockMsg('الرقم غلط'); lockBuf = ''; renderDots(); }
  }
}
var forgotArm = 0;
function forgotTap() {
  var b = document.getElementById('forgotBtn');
  if (Date.now() - forgotArm < 5000) {
    A.clearAll(); S = null; load();
    document.getElementById('lock').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    forgotArm = 0;
    lockShow('set', 'اختار رقم سري جديد');
    render();
    toast('اتمسحت البيانات القديمة');
    return;
  }
  forgotArm = Date.now();
  lockMsg('لو نسيت الرقم، الحل الوحيد مسح كل البيانات. اضغط تاني خلال ٥ ثواني للتأكيد');
  if (b) b.textContent = 'اضغط تاني للمسح';
  setTimeout(function () { if (Date.now() - forgotArm >= 5000) { if (b) b.textContent = 'نسيت الرقم السري؟'; lockMsg(''); } }, 5200);
}
function buildPad() {
  var pad = document.getElementById('lockPad');
  var h = '';
  for (var i = 1; i <= 9; i++) h += '<button data-k="' + i + '">' + i + '</button>';
  h += '<button class="blank"></button><button data-k="0">0</button><button data-k="del">⌫</button>';
  pad.innerHTML = h;
  document.getElementById('forgotBtn').addEventListener('click', forgotTap);
  pad.addEventListener('click', function (ev) {
    var b = ev.target.closest('button[data-k]');
    if (b) lockKey(b.getAttribute('data-k'));
  });
}

/* ---------- واجهة عامة ---------- */
function render() {
  document.getElementById('whoSub').textContent = 'بيكتب: ' + byName(S.who);
  var v = document.getElementById('view');
  if (tab === 'home') v.innerHTML = viewHome();
  else if (tab === 'acc') v.innerHTML = viewAccounts();
  else if (tab === 'save') v.innerHTML = viewSavings();
  else if (tab === 'report') v.innerHTML = viewReport();
  else if (tab === 'tx') v.innerHTML = viewTx();
  document.querySelectorAll('#tabs button').forEach(function (b) {
    b.classList.toggle('on', b.getAttribute('data-tab') === tab);
  });
  window.scrollTo(0, 0);
}
function monthNav() {
  return '<div class="mnav"><button data-act="mnext">‹</button><div class="lbl">' + mLabel(mk) +
    '</div><button data-act="mprev">›</button></div>';
}
function entryRow(e, showMonth) {
  var isIn = e.t === 'in' || e.t === 'save';
  var isSave = e.t === 'save' || e.t === 'unsave';
  var c = isSave ? { name: e.t === 'save' ? 'توفير' : 'سحب من التوفير', e: e.t === 'save' ? '🏦' : '↩️' }
    : (catById(e.t === 'in' ? 'in' : 'out', e.cat) || { name: 'بدون تصنيف', e: '•' });
  var a = accById(e.acc);
  var sign = isIn ? '+' : '-';
  var cls = isIn ? 'in' : 'out';
  var sub = dayLabel(e.d) + ' · ' + (a ? a.name : 'حساب') + (e.n ? ' · ' + esc(e.n) : '');
  return '<div class="lrow" data-entry="' + e.id + '">' +
    '<div class="av">' + (c.e || '•') + '</div>' +
    '<div class="mid"><div class="t">' + esc(c.name) + ' <span class="tag' + (e.by === 'wife' ? ' w' : '') + '">' + byName(e.by) + '</span></div>' +
    '<div class="s">' + sub + '</div></div>' +
    '<div class="amt ' + cls + '"><span dir="ltr">' + sign + ' ' + fmt(e.a) + '</span></div></div>';
}

/* ---------- الرئيسية ---------- */
function viewHome() {
  var t = monthTotals(mk);
  var net = t.in - t.out;
  var saved = savedTotal();
  var goal = num(S.goal);
  var pct = goal > 0 ? Math.min(100, Math.round(saved / goal * 100)) : 0;
  var list = monthEntries(mk).slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }).slice(0, 8);
  var h = monthNav();
  if (!S.entries.length) {
    h += '<div class="card tight" data-act="imp" style="background:#FAF6EE;box-shadow:none;border:1.5px dashed var(--line);margin-bottom:12px">' +
      '<div style="font-weight:700;font-size:13.5px;margin-bottom:3px">عندك نسخة احتياطية؟</div>' +
      '<div class="muted" style="line-height:1.6">افتح ملف النسخة الاحتياطية من واتساب ← مشاركة ← فلوسي. أو اضغط هنا واختار الملف من الموبايل.</div></div>';
  }
  h += '<div class="hero"><div class="lbl">الباقي من الشهر</div><div class="big">' + money(net) + '</div>' +
    '<div class="split"><div><div class="k">المدخول</div><div class="v">' + fmt(t.in) + '</div></div>' +
    '<div><div class="k">المصروف</div><div class="v">' + fmt(t.out) + '</div></div></div></div>';

  h += '<div class="goal"><div class="row"><div><div class="muted">هدف التوفير</div>' +
    '<div style="font-weight:700;font-size:17px;margin-top:2px">' + (goal > 0 ? money(saved) + ' من ' + fmt(goal) : 'لسه محددتش هدف') + '</div></div>' +
    '<button class="btn sm soft" data-act="goal">' + (goal > 0 ? 'تعديل' : 'حدد هدف') + '</button></div>';
  if (goal > 0) {
    h += '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="row" style="margin-top:6px"><span class="muted">' + pct + '% خلص</span><span class="muted">فاضل ' + fmt(Math.max(0, goal - saved)) + ' ج.م</span></div>';
  }
  h += '</div>';

  h += '<div class="sec-title"><b>الحسابات</b><span>الإجمالي ' + money(totalBalance()) + '</span></div><div class="accts">';
  S.accounts.forEach(function (a) {
    h += '<div class="acc"><div class="n">' + esc(a.name) + '</div><div class="b">' + fmt(balance(a.id)) + '</div></div>';
  });
  h += '</div>';

  h += '<div class="sec-title" data-act="gotx"><b>آخر الحركات</b><span>' + mLabel(mk) + ' ›</span></div>';
  if (!list.length) {
    h += '<div class="card empty"><span class="e">🧾</span>مفيش حركات الشهر ده لسه</div>';
  } else {
    h += '<div class="listcard">' + list.map(function (e) { return entryRow(e); }).join('') + '</div>';
  }
  h += '<button class="btn" data-act="add" style="margin-top:14px">+ قيد جديد</button>';
  return h;
}

/* ---------- الحسابات ---------- */
function viewAccounts() {
  var h = '<div class="card" style="background:linear-gradient(140deg,#0B5F5A,#12A594);color:#fff;border-radius:22px">' +
    '<div style="font-size:12.5px;opacity:.85">إجمالي فلوسك في كل الأماكن</div>' +
    '<div style="font-size:30px;font-weight:700;margin-top:2px">' + money(totalBalance()) + '</div></div>';
  h += '<div class="sec-title"><b>الأرصدة</b><span>اضغط على الحساب للتعديل</span></div>';
  h += '<div class="listcard">';
  S.accounts.forEach(function (a) {
    var b = balance(a.id);
    h += '<div class="lrow" data-acc="' + a.id + '"><div class="av">🏦</div>' +
      '<div class="mid"><div class="t">' + esc(a.name) + '</div><div class="s">الرصيد الحالي</div></div>' +
      '<div class="amt ' + (b < 0 ? 'out' : '') + '">' + money(b) + '</div></div>';
  });
  h += '</div>';
  h += '<button class="btn ghost" data-act="addacc" style="margin-top:12px">+ حساب جديد</button>';
  h += '<div class="card tight" style="margin-top:12px"><div class="muted">لو صرفت من حساب، الرصيد بينقص لوحده. تقدر تعدّل الرصيد في أي وقت من غير ما الحركات القديمة تتغير.</div></div>';
  return h;
}

/* ---------- التوفير ---------- */
function viewSavings() {
  var saved = savedTotal();
  var goal = num(S.goal);
  var pct = goal > 0 ? Math.min(100, Math.round(saved / goal * 100)) : 0;
  var h = '<div class="card" style="background:linear-gradient(140deg,#0B5F5A,#12A594);color:#fff;border-radius:22px;padding:20px">' +
    '<div style="font-size:12.5px;opacity:.85">اللي جمعته لحد دلوقتي</div>' +
    '<div style="font-size:32px;font-weight:700;margin:2px 0 12px">' + money(saved) + '</div>' +
    '<div style="height:10px;border-radius:99px;background:rgba(255,255,255,.25);overflow:hidden">' +
    '<i style="display:block;height:100%;width:' + pct + '%;background:#fff;border-radius:99px"></i></div>' +
    '<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:12px;opacity:.9">' +
    '<span>' + (goal > 0 ? 'الهدف ' + fmt(goal) + ' ج.م' : 'مفيش هدف محدد') + '</span><span>' + pct + '%</span></div></div>';
  h += '<div class="row" style="gap:8px"><button class="btn" data-act="addsave" style="flex:1">+ أضف للتوفير</button>' +
    '<button class="btn ghost" data-act="withdraw" style="flex:0 0 34%">سحب</button></div>';
  h += '<div class="card tight" style="margin-top:12px"><div class="row"><span class="muted">هدف التوفير</span>' +
    '<button class="btn sm soft" data-act="goal">' + (goal > 0 ? 'تعديل الهدف' : 'حدد هدف') + '</button></div>' +
    (goal > 0 ? '<div class="muted" style="margin-top:6px">فاضل ' + fmt(Math.max(0, goal - saved)) + ' ج.م توصل للهدف</div>' : '') + '</div>';

  var mv = S.entries.filter(function (e) { return e.t === 'save' || e.t === 'unsave'; })
    .sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }).slice(0, 20);
  h += '<div class="sec-title"><b>حركة التوفير</b><span>' + mv.length + ' حركة</span></div>';
  if (!mv.length) h += '<div class="card empty"><span class="e">🏦</span>ابدأ تحوش أول مبلغ</div>';
  else h += '<div class="listcard">' + mv.map(function (e) { return entryRow(e); }).join('') + '</div>';
  return h;
}

/* ---------- التقرير ---------- */
function viewReport() {
  var t = monthTotals(mk);
  var p = monthTotals(prevKey(mk));
  var h = monthNav();
  var diff = t.out - p.out;
  var pct = p.out > 0 ? Math.round(Math.abs(diff) / p.out * 100) : (t.out > 0 ? 100 : 0);
  var word = diff > 0 ? 'أكتر' : (diff < 0 ? 'أقل' : 'زي');
  var color = diff > 0 ? 'var(--red)' : (diff < 0 ? 'var(--green)' : 'var(--muted)');
  var arrow = diff > 0 ? '▲' : (diff < 0 ? '▼' : '=');

  h += '<div class="card"><div class="row"><div><div class="muted">مصروف ' + mLabel(mk) + '</div>' +
    '<div style="font-size:26px;font-weight:700">' + money(t.out) + '</div></div>' +
    '<div style="text-align:left"><div class="muted">الشهر اللي فات</div><div style="font-weight:700;font-size:15px">' + fmt(p.out) + ' ج.م</div></div></div>' +
    '<div class="cmp" style="margin-top:12px"><span style="color:' + color + ';font-size:16px">' + arrow + '</span>' +
    '<span class="v" style="color:' + color + '">' + fmt(Math.abs(diff)) + ' ج.م ' + word + '</span>' +
    '<span class="muted">(' + (p.out > 0 ? pct + '%' : 'أول شهر') + ')</span></div></div>';

  // توزيع المصاريف
  var map = {};
  monthEntries(mk).forEach(function (e) {
    if (e.t !== 'out') return;
    var c = catById('out', e.cat) || { name: 'بدون تصنيف', e: '•' };
    if (!map[e.cat]) map[e.cat] = { name: c.name, e: c.e, v: 0 };
    map[e.cat].v += num(e.a);
  });
  var arr = Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return b.v - a.v; });
  h += '<div class="sec-title"><b>فلوسك رايحة فين</b><span>' + arr.length + ' تصنيف</span></div>';
  if (!arr.length) {
    h += '<div class="card empty"><span class="e">📊</span>مفيش مصاريف الشهر ده</div>';
  } else {
    h += '<div class="card">';
    arr.forEach(function (c) {
      var pc = t.out > 0 ? Math.round(c.v / t.out * 100) : 0;
      h += '<div class="catrow"><div class="nm">' + esc(c.name) + '</div>' +
        '<div class="tr"><i style="width:' + Math.max(3, pc) + '%"></i></div>' +
        '<div class="vl">' + fmt(c.v) + ' · ' + pc + '%</div></div>';
    });
    h += '<div class="muted" style="margin-top:6px">أكبر بند: ' + esc(arr[0].name) + ' (' + fmt(arr[0].v) + ' ج.م)</div></div>';
  }

  // المدخول
  var inMap = {};
  monthEntries(mk).forEach(function (e) {
    if (e.t !== 'in') return;
    var c = catById('in', e.cat) || { name: 'دخل', e: '💼' };
    if (!inMap[e.cat]) inMap[e.cat] = { name: c.name, v: 0 };
    inMap[e.cat].v += num(e.a);
  });
  var inArr = Object.keys(inMap).map(function (k) { return inMap[k]; }).sort(function (a, b) { return b.v - a.v; });
  h += '<div class="sec-title"><b>المدخول</b><span>' + money(t.in) + '</span></div>';
  h += '<div class="card tight">';
  if (!inArr.length) h += '<div class="muted">مفيش مدخول مسجل الشهر ده</div>';
  inArr.forEach(function (c) {
    h += '<div class="mini"><div class="l"><span class="e">💰</span><span>' + esc(c.name) + '</span></div>' +
      '<div class="amt in"><span dir="ltr">+' + fmt(c.v) + '</span></div></div>';
  });
  h += '</div>';

  // مين كتب إيه
  var mine = { n: 0, v: 0 }, hers = { n: 0, v: 0 };
  monthEntries(mk).forEach(function (e) {
    if (e.t !== 'out') return;
    if (e.by === 'wife') { hers.n++; hers.v += num(e.a); } else { mine.n++; mine.v += num(e.a); }
  });
  h += '<div class="sec-title"><b>مين صرف إيه</b><span>الشهر ده</span></div>';
  h += '<div class="stats" style="margin-bottom:0">' +
    '<div class="stat"><div class="k">أنا · ' + mine.n + ' قيد</div><div class="v">' + fmt(mine.v) + '</div></div>' +
    '<div class="stat"><div class="k">مراتي · ' + hers.n + ' قيد</div><div class="v">' + fmt(hers.v) + '</div></div></div>';

  if (t.save > 0) {
    h += '<div class="card tight" style="margin-top:12px"><div class="row"><span class="muted">اتحوش الشهر ده</span>' +
      '<span class="amt in">+' + fmt(t.save - t.unsave) + ' ج.م</span></div></div>';
  }
  h += '<button class="btn ghost" data-act="gotx" style="margin-top:14px">كل الحركات بالتفصيل</button>';
  return h;
}

/* ---------- كل الحركات ---------- */
function txNav() {
  return '<div class="mnav"><button data-act="mnext">‹</button>' +
    '<button class="lbl" data-act="mpick">' + mLabel(mk) + ' <span class="car">▾</span></button>' +
    '<button data-act="mprev">›</button></div>';
}
function txDay(d) {
  var p = String(d || '').split('-');
  if (p.length < 3) return { d: String(d || ''), m: '' };
  return { d: String(parseInt(p[2], 10)), m: MN[parseInt(p[1], 10) - 1] || '' };
}
function txRow(e) {
  var isIn = e.t === 'in' || e.t === 'save';
  var isSave = e.t === 'save' || e.t === 'unsave';
  var c = isSave ? { name: e.t === 'save' ? 'توفير' : 'سحب من التوفير' }
    : (catById(e.t === 'in' ? 'in' : 'out', e.cat) || { name: 'بدون تصنيف' });
  var a = accById(e.acc);
  var dl = txDay(e.d);
  var sub = [];
  if (e.n) sub.push(esc(e.n));
  sub.push(a ? esc(a.name) : 'حساب');
  return '<div class="lrow" data-entry="' + e.id + '">' +
    '<div class="dt"><b>' + dl.d + '</b><span>' + dl.m + '</span></div>' +
    '<div class="mid"><div class="t">' + esc(c.name) + ' <span class="tag' + (e.by === 'wife' ? ' w' : '') + '">' + byName(e.by) + '</span></div>' +
    '<div class="s">' + sub.join(' · ') + '</div></div>' +
    '<div class="amt ' + (isIn ? 'in' : 'out') + '"><span dir="ltr">' + (isIn ? '+' : '-') + ' ' + fmt(e.a) + '</span></div></div>';
}
function txSort(a, b) {
  var x = String(a.d || ''), y = String(b.d || '');
  if (x !== y) return x < y ? 1 : -1;
  return (b.ts || 0) - (a.ts || 0);
}
function viewTx() {
  var list = monthEntries(mk).slice().sort(txSort);
  var t = monthTotals(mk);
  var net = t.in - t.out;
  var h = txNav();
  if (!list.length) {
    h += '<div class="card empty"><span class="e">🧾</span>مفيش حركات في الشهر ده</div>';
    return h;
  }
  h += '<div class="sec-title"><b>كل الحركات</b><span>' + list.length + ' حركة</span></div>';
  h += '<div class="listcard">' + list.map(txRow).join('') + '</div>';
  h += '<div class="card" style="margin-top:12px">' +
    '<div class="row"><b>مجموع الشهر</b><span class="muted">' + list.length + ' حركة</span></div>' +
    '<div class="row" style="margin-top:10px"><span class="muted">المدخول</span><span class="amt in"><span dir="ltr">+ ' + fmt(t.in) + '</span></span></div>' +
    '<div class="row" style="margin-top:6px"><span class="muted">المصروف</span><span class="amt out"><span dir="ltr">- ' + fmt(t.out) + '</span></span></div>' +
    (t.save || t.unsave ? '<div class="row" style="margin-top:6px"><span class="muted">اتحوش</span><span class="amt in"><span dir="ltr">+ ' + fmt(t.save - t.unsave) + '</span></span></div>' : '') +
    '<div class="row" style="margin-top:10px;border-top:1px solid var(--line);padding-top:10px"><b>الباقي</b>' +
    '<b class="amt ' + (net < 0 ? 'out' : 'in') + '"><span dir="ltr">' + (net < 0 ? '- ' : '+ ') + fmt(Math.abs(net)) + '</span></b></div>' +
    '</div>';
  return h;
}
function sheetMonths() {
  var cnt = {};
  S.entries.forEach(function (e) {
    var k = String(e.d || '').slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(k)) cnt[k] = (cnt[k] || 0) + 1;
  });
  if (!cnt[mk]) cnt[mk] = 0;
  var cur = ym(new Date());
  if (!cnt[cur]) cnt[cur] = 0;
  var arr = Object.keys(cnt).sort().reverse();
  var h = '<div class="grab"></div><h3>اختار الشهر</h3><div class="listcard">';
  arr.forEach(function (k) {
    var t = monthTotals(k);
    h += '<div class="lrow" data-act="mpickgo" data-id="' + k + '">' +
      '<div class="mid"><div class="t">' + mLabel(k) + '</div>' +
      '<div class="s">' + cnt[k] + ' حركة · مصروف ' + fmt(t.out) + ' ج.م</div></div>' +
      (k === mk ? '<span class="tag">ظاهر دلوقتي</span>' : '') + '</div>';
  });
  h += '</div><div class="muted" style="margin-top:10px;text-align:center">اضغط على أي شهر تفتحه</div>';
  openSheet(h);
}

/* ---------- الشيتات ---------- */
function openSheet(html) {
  document.getElementById('sheet').innerHTML = html;
  document.getElementById('sheetWrap').classList.remove('hidden');
  document.getElementById('sheet').scrollTop = 0;
}
function closeSheet() { document.getElementById('sheetWrap').classList.add('hidden'); }
function syncFormFromDOM() {
  if (!form) return;
  var a = document.getElementById('fAmt'); if (a) form.a = a.value;
  var n = document.getElementById('fNote'); if (n) form.n = n.value;
  var d = document.getElementById('fDate'); if (d) form.d = d.value || todayStr();
}
function chipList(arr, cur, act) {
  var h = '';
  arr.forEach(function (c) {
    h += '<button class="chip' + (c.id === cur ? ' on' : '') + '" data-act="' + act + '" data-id="' + c.id + '">' + (c.e ? c.e + ' ' : '') + esc(c.name) + '</button>';
  });
  return h;
}
function renderEntrySheet() {
  var isSav = form.t === 'save' || form.t === 'unsave';
  var title = isSav ? (form.t === 'save' ? 'أضف للتوفير' : 'سحب من التوفير') : (editId ? 'تعديل القيد' : 'قيد جديد');
  var accChips = '';
  S.accounts.forEach(function (a) {
    accChips += '<button class="chip' + (a.id === form.acc ? ' on' : '') + '" data-act="facc" data-id="' + a.id + '">' + esc(a.name) + ' · ' + fmt(balance(a.id)) + '</button>';
  });
  var h = '<div class="grab"></div><h3>' + title + '</h3>';
  if (!isSav) {
    h += '<div class="seg">' +
      '<button class="' + (form.t === 'out' ? 'on out' : '') + '" data-act="ftype" data-id="out">مصروف</button>' +
      '<button class="' + (form.t === 'in' ? 'on in' : '') + '" data-act="ftype" data-id="in">مدخول</button></div>';
  }
  h += '<div class="field"><label>المبلغ (ج.م)</label><input class="inp amt" id="fAmt" inputmode="decimal" placeholder="0" value="' + esc(form.a) + '"></div>';
  if (!isSav) {
    h += '<div class="field"><label>التصنيف</label><div class="chips">' +
      chipList(form.t === 'in' ? S.catsIn : S.catsOut, form.cat, 'fcat') +
      '<button class="chip" data-act="addcat">+ تصنيف</button></div></div>';
  }
  h += '<div class="field"><label>من / إلى حساب</label><div class="chips">' + accChips + '</div></div>';
  h += '<div class="field"><label>التاريخ</label><input class="inp" id="fDate" type="date" value="' + esc(form.d) + '"></div>';
  h += '<div class="field"><label>ملاحظة (اختياري)</label><input class="inp" id="fNote" placeholder="مثلاً: قهوة مع أصحابي" value="' + esc(form.n) + '"></div>';
  h += '<div class="field"><label>مين بيكتب</label><div class="chips">' +
    '<button class="chip' + (form.by === 'me' ? ' on' : '') + '" data-act="fby" data-id="me">أنا</button>' +
    '<button class="chip' + (form.by === 'wife' ? ' on' : '') + '" data-act="fby" data-id="wife">مراتي</button></div></div>';
  h += '<button class="btn" data-act="fsubmit">حفظ</button>';
  if (editId) h += '<button class="btn red" data-act="fdelete" style="margin-top:8px">حذف القيد</button>';
  openSheet(h);
  var el = document.getElementById('fAmt');
  if (el && !editId) setTimeout(function () { el.focus(); }, 180);
}
function openEntry(id, forceType) {
  editId = id || null;
  var e = null;
  if (id) { for (var i = 0; i < S.entries.length; i++) if (S.entries[i].id === id) e = S.entries[i]; }
  form = {
    t: e ? e.t : (forceType || 'out'),
    a: e ? String(e.a) : '',
    cat: e ? e.cat : ((forceType === 'in' ? S.catsIn[0] : S.catsOut[0]) || {}).id,
    acc: e ? e.acc : (S.accounts[0] || {}).id,
    n: e ? (e.n || '') : '',
    d: e ? e.d : todayStr(),
    by: e ? e.by : S.who
  };
  renderEntrySheet();
}
function sheetAddCat(t, from) {
  if (!form) form = { t: 'out' };
  syncFormFromDOM();
  form._addCatFrom = from || 'entry';
  openSheet('<div class="grab"></div><h3>تصنيف جديد</h3>' +
    '<div class="field"><label>الاسم</label><input class="inp" id="ncName" placeholder="مثلاً: أدوية"></div>' +
    '<div class="field"><label>رمز (اختياري)</label><input class="inp" id="ncEmoji" maxlength="2" placeholder="💊" style="text-align:center"></div>' +
    '<button class="btn" data-act="ncsave">أضف التصنيف</button>' +
    '<button class="btn ghost" data-act="nccancel" style="margin-top:8px">رجوع</button>');
  form._addCatType = t;
  setTimeout(function () { var el = document.getElementById('ncName'); if (el) el.focus(); }, 180);
}
function sheetGoal() {
  openSheet('<div class="grab"></div><h3>هدف التوفير</h3>' +
    '<div class="field"><label>المبلغ اللي عايز توصله</label><input class="inp amt" id="gVal" inputmode="decimal" value="' + (num(S.goal) || '') + '" placeholder="0"></div>' +
    '<button class="btn" data-act="gsave">حفظ الهدف</button>' +
    '<button class="btn ghost" data-act="gclear" style="margin-top:8px">شيل الهدف</button>');
  setTimeout(function () { var el = document.getElementById('gVal'); if (el) el.focus(); }, 180);
}
function sheetAcc(id) {
  var a = id ? accById(id) : null;
  var cur = a ? balance(a.id) : 0;
  openSheet('<div class="grab"></div><h3>' + (a ? 'تعديل الحساب' : 'حساب جديد') + '</h3>' +
    '<div class="field"><label>الاسم</label><input class="inp" id="acName" value="' + esc(a ? a.name : '') + '" placeholder="مثلاً: بنك مصر"></div>' +
    '<div class="field"><label>الرصيد الحالي</label><input class="inp amt" id="acBal" inputmode="decimal" value="' + (a ? cur : '') + '" placeholder="0"></div>' +
    '<button class="btn" data-act="acsave" data-id="' + (a ? a.id : '') + '">حفظ</button>' +
    (a ? '<button class="btn red" data-act="acdel" data-id="' + a.id + '" style="margin-top:8px">حذف الحساب</button>' : ''));
  setTimeout(function () { var el = document.getElementById('acName'); if (el) el.focus(); }, 180);
}
function askConfirm(title, text, okLabel, act) {
  openSheet('<div class="grab"></div><h3>' + esc(title) + '</h3>' +
    '<div class="muted" style="margin-bottom:16px">' + esc(text) + '</div>' +
    '<button class="btn red" data-act="' + act + '">' + esc(okLabel) + '</button>' +
    '<button class="btn ghost" data-act="cancelsheet" style="margin-top:8px">إلغاء</button>');
}
function sheetSettings() {
  var catsH = function (arr, t) {
    var h = '<div class="muted" style="margin:10px 0 6px">' + (t === 'in' ? 'تصنيفات المدخول' : 'تصنيفات المصاريف') + '</div>';
    arr.forEach(function (c) {
      h += '<div class="row" style="margin-bottom:7px"><input class="inp" style="padding:9px 11px" data-cat="' + t + ':' + c.id + '" value="' + esc(c.name) + '">' +
        '<button class="iconbtn" style="width:36px;height:36px;flex:0 0 auto" data-act="catdel" data-id="' + t + ':' + c.id + '">🗑</button></div>';
    });
    h += '<button class="btn sm soft" data-act="catadd" data-id="' + t + '">+ أضف تصنيف</button>';
    return h;
  };
  var h = '<div class="grab"></div><h3>الإعدادات</h3>';
  h += '<div class="card tight" style="box-shadow:none;background:#FAF6EE"><div class="muted" style="margin-bottom:8px">مين بيكتب دلوقتي</div>' +
    '<div class="chips"><button class="chip' + (S.who === 'me' ? ' on' : '') + '" data-act="who" data-id="me">أنا</button>' +
    '<button class="chip' + (S.who === 'wife' ? ' on' : '') + '" data-act="who" data-id="wife">مراتي</button></div></div>';
  h += '<div class="card tight" style="box-shadow:none;background:#FAF6EE;margin-top:10px"><div class="muted" style="margin-bottom:8px">القفل</div>' +
    '<button class="btn sm soft" data-act="pinchange">' + (pinSet() ? 'تغيير الرقم السري' : 'حط رقم سري') + '</button>' +
    (pinSet() ? ' <button class="btn sm red" data-act="pinremove" style="margin-right:6px">شيل القفل</button>' : '') + '</div>';
  h += '<div class="card tight" style="box-shadow:none;background:#FAF6EE;margin-top:10px"><div class="muted" style="margin-bottom:8px">التصنيفات (تقدر تعدّل الاسم)</div>' +
    catsH(S.catsOut, 'out') + catsH(S.catsIn, 'in') + '</div>';
  h += '<div class="card tight" style="box-shadow:none;background:#FAF6EE;margin-top:10px"><div class="muted" style="margin-bottom:8px">نقل الأرقام بين تليفونين</div>' +
    '<button class="btn sm" data-act="expjson">تصدير ملف JSON</button> ' +
    '<button class="btn sm ghost" data-act="expcsv" style="margin-right:6px">تصدير CSV (إكسل)</button>' +
    '<div style="height:8px"></div>' +
    '<button class="btn sm ghost" data-act="imp">استيراد ملف</button>' +
    '<div class="muted" style="margin-top:8px">صدّر من تليفون، وابعت الملف للتانِي، واستورده هناك. الاستيراد بيستبدل البيانات الحالية.</div></div>';
  h += '<div class="card tight" style="box-shadow:none;background:#FAF6EE;margin-top:10px"><div class="muted" style="margin-bottom:8px">مسح كل البيانات</div>' +
    '<button class="btn sm red" data-act="wipe">امسح كل حاجة</button></div>';
  h += '<button class="btn ghost" data-act="cancelsheet" style="margin-top:12px">قفل النافذة</button>';
  openSheet(h);
}

/* ---------- تصدير واستيراد ---------- */
function exportRes(res) {
  if (res === 'PENDING') { toast('وافق على إذن التخزين وبعدها اضغط تصدير تاني'); return; }
  if (String(res).indexOf('OK:') === 0) toast('اتحفظ في ' + res.slice(3));
  else toast('مش قادر أحفظ الملف');
}
function exportJSON() {
  var payload = { app: 'feloosi', v: 1, at: new Date().toISOString(), data: S };
  var name = 'feloosi-' + todayStr() + '.json';
  exportRes(A.exportFile(name, JSON.stringify(payload), 'application/json'));
}
function exportCSV() {
  var rows = [['التاريخ', 'النوع', 'التصنيف', 'المبلغ', 'الحساب', 'الكاتب', 'ملاحظة']];
  var tname = { out: 'مصروف', in: 'مدخول', save: 'توفير', unsave: 'سحب من التوفير' };
  S.entries.slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; }).forEach(function (e) {
    var c = catById(e.t === 'in' ? 'in' : 'out', e.cat);
    rows.push([e.d, tname[e.t] || e.t, c ? c.name : '', e.a, (accById(e.acc) || {}).name || '', byName(e.by), e.n || '']);
  });
  var csv = rows.map(function (r) {
    return r.map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(',');
  }).join('\r\n');
  var name = 'feloosi-' + todayStr() + '.csv';
  exportRes(A.exportFile(name, '\ufeff' + csv, 'text/csv'));
}
function parseCSV(text) {
  var lines = text.replace(/^\ufeff/, '').split(/\r?\n/).filter(function (l) { return l.trim(); });
  var out = [];
  for (var i = 1; i < lines.length; i++) {
    var cells = []; var cur = ''; var q = false;
    for (var j = 0; j < lines[i].length; j++) {
      var ch = lines[i][j];
      if (q) {
        if (ch === '"' && lines[i][j + 1] === '"') { cur += '"'; j++; }
        else if (ch === '"') q = false;
        else cur += ch;
      } else {
        if (ch === '"') q = true;
        else if (ch === ',') { cells.push(cur); cur = ''; }
        else cur += ch;
      }
    }
    cells.push(cur);
    if (cells.length < 4) continue;
    var tmap = { 'مصروف': 'out', 'مدخول': 'in', 'توفير': 'save', 'سحب من التوفير': 'unsave' };
    var t = tmap[cells[1]] || 'out';
    var amt = num(cells[3]);
    if (!(amt > 0)) continue;
    var catName = cells[2] || '';
    var arr = t === 'in' ? S.catsIn : S.catsOut;
    var cat = null;
    for (var k = 0; k < arr.length; k++) if (arr[k].name === catName) cat = arr[k];
    if (!cat) { cat = { id: uid(), name: catName || 'بدون تصنيف', e: '•' }; arr.push(cat); }
    var accName = cells[4] || '';
    var acc = null;
    for (var m = 0; m < S.accounts.length; m++) if (S.accounts[m].name === accName) acc = S.accounts[m];
    if (!acc) acc = S.accounts[0] || { id: 'acc1', name: 'حساب', initial: 0 };
    var by = cells[5] === 'مراتي' ? 'wife' : 'me';
    out.push({ id: uid(), t: t, a: amt, cat: cat.id, acc: acc.id, n: cells[6] || '', d: cells[0] || todayStr(), by: by, ts: Date.now() });
  }
  return out;
}
window.onExportResult = function (res) { exportRes(res); };
window.onImportContent = function (text) {
  if (text === '__CANCEL__') { toast('اتلغى'); return; }
  if (String(text).indexOf('__ERR__') === 0) { toast('مش قادر أقرا الملف'); return; }
  var obj = null;
  try { obj = JSON.parse(text); } catch (e) { obj = null; }
  if (obj && obj.data && obj.data.entries) {
    askConfirm('استيراد البيانات', 'هيتم استبدال كل البيانات الحالية باللي في الملف. متأكد؟', 'استورد', 'impjson');
    window._pendingImport = obj.data;
    return;
  }
  if (obj && obj.entries && obj.accounts) {
    window._pendingImport = obj;
    askConfirm('استيراد البيانات', 'هيتم استبدال كل البيانات الحالية باللي في الملف. متأكد؟', 'استورد', 'impjson');
    return;
  }
  var rows = parseCSV(text);
  if (rows.length) {
    window._pendingImport = { csv: rows };
    askConfirm('استيراد من CSV', 'هيتم إضافة ' + rows.length + ' قيد للبيانات الحالية. تمام؟', 'استورد', 'impjson');
    return;
  }
  toast('الملف مش مفهوم');
};
function applyImport() {
  var p = window._pendingImport;
  if (!p) return;
  if (p.csv) {
    p.csv.forEach(function (e) { S.entries.push(e); });
  } else {
    S = Object.assign({}, DEF, p);
    if (!S.accounts || !S.accounts.length) S.accounts = JSON.parse(JSON.stringify(DEF.accounts));
    if (!S.catsOut || !S.catsOut.length) S.catsOut = JSON.parse(JSON.stringify(DEF.catsOut));
    if (!S.catsIn || !S.catsIn.length) S.catsIn = JSON.parse(JSON.stringify(DEF.catsIn));
    if (!S.entries) S.entries = [];
  }
  var imported = p.csv ? p.csv.length : ((S.entries || []).length);
  window._pendingImport = null;
  tab = 'home';
  save(); closeSheet(); render();
  toast(p.csv ? ('اتضاف ' + imported + ' قيد') : ('تم استيراد ' + imported + ' حركة من النسخة الاحتياطية'));
}

/* ---------- استيراد من «مشاركة» في أندرويد ---------- */
var sharedPending = null;
function isLocked() { return !document.getElementById('lock').classList.contains('hidden'); }
window.onSharedImport = function (text) {
  if (text == null) return;
  sharedPending = String(text);
  trySharedImport();
};
function trySharedImport() {
  if (sharedPending == null) return;
  if (isLocked()) return;
  var t = sharedPending;
  sharedPending = null;
  window.onImportContent(t);
}

/* ---------- الأحداث ---------- */
function submitEntry() {
  syncFormFromDOM();
  var amt = num(form.a);
  if (!(amt > 0)) { toast('اكتب مبلغ صح'); return; }
  if (!form.acc) { toast('اختار حساب'); return; }
  if (!form.d) form.d = todayStr();
  if (editId) {
    for (var i = 0; i < S.entries.length; i++) {
      if (S.entries[i].id === editId) {
        var e = S.entries[i];
        e.t = form.t; e.a = amt; e.cat = form.cat; e.acc = form.acc; e.n = (form.n || '').trim(); e.d = form.d; e.by = form.by;
      }
    }
    toast('اتعدل');
  } else {
    S.entries.push({ id: uid(), t: form.t, a: amt, cat: form.cat, acc: form.acc, n: (form.n || '').trim(), d: form.d, by: form.by, ts: Date.now() });
    toast('اتسجل');
  }
  save(); closeSheet(); render();
}
document.addEventListener('click', function (ev) {
  var t = ev.target.closest('[data-act]');
  if (!t) {
    var er = ev.target.closest('[data-entry]');
    if (er) { openEntry(er.getAttribute('data-entry')); return; }
    var ar = ev.target.closest('[data-acc]');
    if (ar) { sheetAcc(ar.getAttribute('data-acc')); return; }
    var tabBtn = ev.target.closest('#tabs button');
    if (tabBtn) { tab = tabBtn.getAttribute('data-tab'); render(); }
    return;
  }
  var act = t.getAttribute('data-act');
  var id = t.getAttribute('data-id');
  switch (act) {
    case 'mprev': mk = shiftMonth(mk, -1); render(); break;
    case 'mnext': mk = shiftMonth(mk, 1); render(); break;
    case 'gotx': tab = 'tx'; render(); break;
    case 'mpick': sheetMonths(); break;
    case 'mpickgo': mk = id; closeSheet(); render(); break;
    case 'add': openEntry(null, 'out'); break;
    case 'addsave': openEntry(null, 'save'); break;
    case 'withdraw': openEntry(null, 'unsave'); break;
    case 'goal': sheetGoal(); break;
    case 'addacc': sheetAcc(null); break;
    case 'gsave':
      S.goal = num(document.getElementById('gVal').value); save(); closeSheet(); render(); toast('اتحفظ الهدف'); break;
    case 'gclear':
      S.goal = 0; save(); closeSheet(); render(); break;
    case 'acsave': {
      var nm = document.getElementById('acName').value.trim();
      var bal = num(document.getElementById('acBal').value);
      if (!nm) { toast('اكتب اسم الحساب'); break; }
      if (id) {
        var a = accById(id);
        if (a) {
          var mv = balance(a.id) - num(a.initial);
          a.name = nm; a.initial = bal - mv;
        }
      } else {
        S.accounts.push({ id: 'acc' + uid(), name: nm, initial: bal });
      }
      save(); closeSheet(); render(); toast('اتحفظ'); break;
    }
    case 'acdel': {
      var used = S.entries.some(function (e) { return e.acc === id; });
      if (used) { toast('الحساب ده فيه حركات، مش هينفع يتمسح'); break; }
      askConfirm('حذف الحساب', 'هيتشال من القائمة. متأكد؟', 'احذف', 'acdelok');
      window._delAcc = id; break;
    }
    case 'acdelok':
      S.accounts = S.accounts.filter(function (a) { return a.id !== window._delAcc; });
      save(); closeSheet(); render(); break;
    case 'ftype': syncFormFromDOM(); form.t = id; form.cat = (id === 'in' ? S.catsIn[0] : S.catsOut[0] || {}).id; renderEntrySheet(); break;
    case 'fcat': syncFormFromDOM(); form.cat = id; renderEntrySheet(); break;
    case 'facc': syncFormFromDOM(); form.acc = id; renderEntrySheet(); break;
    case 'fby': syncFormFromDOM(); form.by = id; renderEntrySheet(); break;
    case 'addcat': sheetAddCat(form.t === 'in' ? 'in' : 'out'); break;
    case 'ncsave': {
      var n = document.getElementById('ncName').value.trim();
      var em = document.getElementById('ncEmoji').value.trim() || '•';
      if (!n) { toast('اكتب اسم التصنيف'); break; }
      var arr2 = form._addCatType === 'in' ? S.catsIn : S.catsOut;
      var nc = { id: uid(), name: n, e: em };
      arr2.push(nc); save();
      if (form._addCatFrom === 'settings') { sheetSettings(); } else { form.cat = nc.id; renderEntrySheet(); }
      break;
    }
    case 'nccancel': renderEntrySheet(); break;
    case 'fsubmit': submitEntry(); break;
    case 'fdelete':
      askConfirm('حذف القيد', 'هيتشال من الحساب والتقرير. متأكد؟', 'احذف', 'fdelok'); break;
    case 'fdelok':
      S.entries = S.entries.filter(function (e) { return e.id !== editId; });
      editId = null; save(); closeSheet(); render(); toast('اتحذف'); break;
    case 'cancelsheet': closeSheet(); break;
    case 'who': S.who = id; save(); render(); sheetSettings(); break;
    case 'catdel': {
      var parts = id.split(':');
      var tp = parts[0], cid = parts[1];
      var lst = tp === 'in' ? S.catsIn : S.catsOut;
      var has = S.entries.some(function (e) { return e.cat === cid; });
      if (has) { toast('التصنيف ده مستخدم في قيود، مش هينفع يتمسح'); break; }
      if (tp === 'in') S.catsIn = lst.filter(function (c) { return c.id !== cid; });
      else S.catsOut = lst.filter(function (c) { return c.id !== cid; });
      save(); sheetSettings(); break;
    }
    case 'catadd': sheetAddCat(id, 'settings'); break;
    case 'pinchange':
      closeSheet();
      if (pinSet()) lockShow('verify', 'اكتب الرقم السري الحالي', 'change');
      else lockShow('set', 'اختار رقم سري من ٤ أرقام');
      break;
    case 'pinremove':
      closeSheet(); lockShow('verify', 'اكتب الرقم السري الحالي', 'remove'); break;
    case 'expjson': exportJSON(); break;
    case 'expcsv': exportCSV(); break;
    case 'imp': closeSheet(); A.importFile(); break;
    case 'impjson': applyImport(); break;
    case 'wipe':
      askConfirm('مسح كل البيانات', 'كل القيود والحسابات هتتشال خلاص. متأكد؟', 'امسح', 'wipeok'); break;
    case 'wipeok':
      S = JSON.parse(JSON.stringify(DEF)); save(); closeSheet(); render(); toast('اتمسح'); break;
  }
});
document.addEventListener('input', function (ev) {
  var el = ev.target;
  if (el.hasAttribute && el.hasAttribute('data-cat')) {
    var parts = el.getAttribute('data-cat').split(':');
    var arr = parts[0] === 'in' ? S.catsIn : S.catsOut;
    for (var i = 0; i < arr.length; i++) if (arr[i].id === parts[1]) arr[i].name = el.value;
    save();
  }
});
document.getElementById('gearBtn').addEventListener('click', sheetSettings);
document.getElementById('sheetWrap').addEventListener('click', function (ev) {
  if (ev.target.id === 'sheetWrap') closeSheet();
});
window.onAppResume = function () {
  if (window._pendingImport) return;
  if (!pinSet()) return;
  closeSheet();
  lockShow('unlock', 'اكتب الرقم السري');
};
window.appBack = function () {
  if (!document.getElementById('sheetWrap').classList.contains('hidden')) { closeSheet(); return; }
  if (tab !== 'home') { tab = 'home'; render(); return; }
  A.exitApp();
};

/* ---------- بدء ---------- */
load();
buildPad();
if (pinSet()) { lockShow('unlock'); } else { lockShow('set'); }
render();
trySharedImport();
})();
