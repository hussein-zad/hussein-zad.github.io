/* ميزانية البيت */
(function () {
'use strict';
var A = window.Android;
if (!A) {
  A = window.Android = {
    load: function () { return localStorage.getItem('miz_data') || ''; },
    save: function (j) { localStorage.setItem('miz_data', j); },
    getPin: function () { return ''; }, setPin: function () {},
    clearAll: function () { localStorage.clear(); },
    toast: function (m) { alert(m); }, exitApp: function () {},
    exportFile: function (n, c) { var b = new Blob([c], { type: 'application/json' }); var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; a.click(); return 'OK:تنزيل'; },
    importFile: function () { toast('الاستيراد من داخل التطبيق بس'); }
  };
}
var DEF = {
  v: 1,
  cats: [
    { id: 'k1', name: 'أكل وشرب', e: '🛒', budget: 4000 },
    { id: 'k2', name: 'فواتير', e: '💡', budget: 1200 },
    { id: 'k3', name: 'إيجار', e: '🏠', budget: 3500 },
    { id: 'k4', name: 'مواصلات', e: '🚌', budget: 800 },
    { id: 'k5', name: 'تعليم', e: '📚', budget: 600 },
    { id: 'k6', name: 'صحة وعلاج', e: '💊', budget: 700 },
    { id: 'k7', name: 'ترفيه', e: '🎬', budget: 500 },
    { id: 'k8', name: 'ديون', e: '📉', budget: 1000 }
  ],
  entries: [],
  budgets: {}
};
var S = null, tab = 'home', mk = ym(new Date()), editId = null, form = null;
var MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function ym(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1); }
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
function mLabel(k) { var p = k.split('-'); return MN[+p[1] - 1] + ' ' + p[0]; }
function shiftMonth(k, d) { var p = k.split('-'); return ym(new Date(+p[0], +p[1] - 1 + d, 1)); }
function prevKey(k) { return shiftMonth(k, -1); }
function dayLabel(d) {
  var p = d.split('-');
  if (d === todayStr()) return 'النهاردة';
  var y = new Date(); y.setDate(y.getDate() - 1);
  if (d === dstr(y)) return 'امبارح';
  return +p[2] + ' ' + MN[+p[1] - 1];
}
function toast(m) {
  var el = document.getElementById('toast');
  el.textContent = m; el.classList.remove('hidden');
  clearTimeout(el._t); el._t = setTimeout(function () { el.classList.add('hidden'); }, 2600);
}
function save() { A.save(JSON.stringify(S)); }
function load() {
  var raw = A.load();
  if (raw) { try { var o = JSON.parse(raw); if (o && o.cats) S = Object.assign({}, DEF, o); } catch (e) { S = null; } }
  if (!S) { S = JSON.parse(JSON.stringify(DEF)); save(); }
  if (!S.cats) S.cats = JSON.parse(JSON.stringify(DEF.cats));
  if (!S.entries) S.entries = [];
  if (!S.budgets) S.budgets = {};
}
function catById(id) { for (var i = 0; i < S.cats.length; i++) if (S.cats[i].id === id) return S.cats[i]; return null; }
function budgetsFor(key) {
  if (S.budgets[key]) { var c = {}; for (var k in S.budgets[key]) c[k] = S.budgets[key][k]; return c; }
  var keys = Object.keys(S.budgets).filter(function (k) { return k < key; }).sort();
  var src = null;
  if (keys.length) src = S.budgets[keys[keys.length - 1]];
  var out = {};
  S.cats.forEach(function (c) { out[c.id] = src && src[c.id] != null ? src[c.id] : num(c.budget); });
  return out;
}
function budgetOf(key, cid) { var b = budgetsFor(key); return num(b[cid]); }
function setBudget(key, cid, val) {
  if (!S.budgets[key]) S.budgets[key] = budgetsFor(key);
  S.budgets[key][cid] = num(val);
}
function monthEntries(key) { return S.entries.filter(function (e) { return String(e.d).slice(0, 7) === key; }); }
function spentOf(key, cid) {
  var t = 0;
  monthEntries(key).forEach(function (e) { if (e.cat === cid) t += num(e.a); });
  return t;
}
function monthSpent(key) { var t = 0; monthEntries(key).forEach(function (e) { t += num(e.a); }); return t; }
function monthBudget(key) { var b = budgetsFor(key), t = 0; S.cats.forEach(function (c) { t += num(b[c.id]); }); return t; }
function statusOf(sp, bd) {
  if (!bd) return { cls: '', pct: 0, label: '' };
  var r = sp / bd;
  if (r > 1.0001) return { cls: 'red', pct: 100, label: 'عدّيت الميزانية' };
  if (r >= 0.999) return { cls: 'amber', pct: 100, label: 'خلصت الميزانية' };
  if (r >= 0.8) return { cls: 'amber', pct: Math.round(r * 100), label: 'قربت تخلص' };
  return { cls: 'green', pct: Math.round(r * 100), label: '' };
}

/* ---------- الرئيسية ---------- */
function monthNav() {
  return '<div class="mnav"><button data-act="mnext">‹</button><div class="lbl">' + mLabel(mk) +
    '</div><button data-act="mprev">›</button></div>';
}
function viewHome() {
  var bd = monthBudget(mk), sp = monthSpent(mk), left = bd - sp;
  var st = statusOf(sp, bd);
  var h = monthNav();
  h += '<div class="hero"><div class="lbl">فاضل من ميزانية الشهر</div><div class="big">' + money(left) + '</div>' +
    '<div class="bar" style="background:rgba(255,255,255,.25);margin-top:12px"><i style="width:' + Math.min(100, bd ? Math.round(sp / bd * 100) : 0) + '%;background:#fff"></i></div>' +
    '<div class="split"><div><div class="k">الميزانية</div><div class="v">' + fmt(bd) + '</div></div>' +
    '<div><div class="k">اتصرف</div><div class="v">' + fmt(sp) + '</div></div></div></div>';

  var warn = [], bad = [];
  S.cats.forEach(function (c) {
    var b = budgetOf(mk, c.id), s2 = spentOf(mk, c.id);
    if (!b) return;
    if (s2 > b) bad.push(c.name);
    else if (s2 >= b * 0.8) warn.push(c.name);
  });
  if (bad.length) h += '<div class="alert bad"><span>⚠️</span><span>عدّيتي الميزانية في: ' + esc(bad.join('، ')) + '</span></div>';
  if (warn.length) h += '<div class="alert"><span>🔔</span><span>قربتي تخلصي: ' + esc(warn.join('، ')) + '</span></div>';

  h += '<div class="sec-title"><b>البنود</b><span>' + S.cats.length + ' بند</span></div>';
  if (!S.cats.length) h += '<div class="card empty"><span class="e">🧺</span>ضيفي بنود البيت الأول</div>';
  S.cats.forEach(function (c) {
    var b = budgetOf(mk, c.id), s2 = spentOf(mk, c.id);
    var stc = statusOf(s2, b);
    var leftc = b - s2;
    h += '<div class="bcat" data-cat="' + c.id + '">' +
      '<div class="top"><div class="av">' + (c.e || '•') + '</div><div class="nm">' + esc(c.name) + '</div>' +
      (stc.label ? '<span class="pill ' + (stc.cls === 'red' ? 'bad' : 'warn') + '">' + stc.label + '</span>' : '') +
      '</div>' +
      '<div class="bar ' + stc.cls + '" style="margin-top:10px"><i style="width:' + Math.max(b ? 4 : 0, stc.pct) + '%"></i></div>' +
      '<div class="nums"><span class="muted">اتصرف <b>' + fmt(s2) + '</b> من <b>' + fmt(b) + '</b></span>' +
      '<span style="color:' + (leftc < 0 ? 'var(--red)' : 'var(--muted)') + '">' + (leftc < 0 ? 'زيادة ' + fmt(-leftc) : 'فاضل ' + fmt(leftc)) + '</span></div></div>';
  });
  h += '<button class="btn" data-act="add" style="margin-top:6px">+ صرف جديد</button>';
  return h;
}

/* ---------- البنود ---------- */
function viewItems() {
  var bd = monthBudget(mk);
  var h = '<div class="card" style="background:linear-gradient(140deg,#8A3B0B,#E8890B);color:#fff;border-radius:22px">' +
    '<div style="font-size:12.5px;opacity:.88">إجمالي ميزانية ' + mLabel(mk) + '</div>' +
    '<div style="font-size:30px;font-weight:700;margin-top:2px">' + money(bd) + '</div></div>';
  h += '<div class="sec-title"><b>بنود البيت</b><span>اكتبي ميزانية كل بند</span></div>';
  h += '<div class="listcard">';
  S.cats.forEach(function (c) {
    var b = budgetOf(mk, c.id), s2 = spentOf(mk, c.id);
    var l = b - s2;
    h += '<div class="brow"><div class="av" style="width:36px;height:36px;border-radius:12px;background:var(--soft);display:flex;align-items:center;justify-content:center;font-size:17px;flex:0 0 auto">' + (c.e || '•') + '</div>' +
      '<div style="flex:1;min-width:0"><div class="nm">' + esc(c.name) + '</div>' +
      '<div class="muted" style="font-size:11px">اتصرف ' + fmt(s2) + ' · ' + (l < 0 ? 'زيادة ' + fmt(-l) : 'فاضل ' + fmt(l)) + '</div></div>' +
      '<input inputmode="decimal" data-bud="' + c.id + '" value="' + (b || '') + '" placeholder="0" style="width:88px;flex:0 0 auto">' +
      '<button class="iconbtn" style="width:32px;height:32px;flex:0 0 auto" data-editcat="' + c.id + '">✎</button></div>';
  });
  h += '</div>';
  h += '<button class="btn ghost" data-act="addcat" style="margin-top:12px">+ بند جديد</button>';
  h += '<div class="card tight" style="margin-top:12px"><div class="muted">الميزانية بتتنسخ للشهر الجديد لوحدها، وتقدري تغيريها لأي شهر.</div></div>';
  return h;
}

/* ---------- التقرير ---------- */
function viewReport() {
  var bd = monthBudget(mk), sp = monthSpent(mk), left = bd - sp;
  var psp = monthSpent(prevKey(mk));
  var h = monthNav();
  var pct = bd ? Math.round(sp / bd * 100) : 0;
  var diff = sp - psp;
  var color = diff > 0 ? 'var(--red)' : (diff < 0 ? 'var(--green)' : 'var(--muted)');
  h += '<div class="card"><div class="row"><div><div class="muted">اتصرف في ' + mLabel(mk) + '</div>' +
    '<div style="font-size:26px;font-weight:700">' + money(sp) + '</div></div>' +
    '<div style="text-align:left"><div class="muted">من ميزانية</div><div style="font-weight:700;font-size:15px">' + fmt(bd) + ' ج.م</div></div></div>' +
    '<div class="bar ' + statusOf(sp, bd).cls + '" style="margin-top:12px"><i style="width:' + Math.min(100, pct) + '%"></i></div>' +
    '<div class="row" style="margin-top:8px"><span class="muted">' + pct + '% من الميزانية</span>' +
    '<span style="font-weight:700;color:' + (left < 0 ? 'var(--red)' : 'var(--green)') + '">' + (left < 0 ? 'زيادة ' + fmt(-left) : 'فاضل ' + fmt(left)) + ' ج.م</span></div>' +
    '<div class="cmp" style="justify-content:space-between"><span class="muted" style="white-space:nowrap">عن ' + mLabel(prevKey(mk)) + '</span>' +
    '<span class="v" style="color:' + color + ';white-space:nowrap"><span dir="ltr">' + (diff > 0 ? '▲ ' : diff < 0 ? '▼ ' : '') + fmt(Math.abs(diff)) + '</span> ج.م ' + (diff > 0 ? 'أكتر' : diff < 0 ? 'أقل' : 'زي') + '</span></div></div>';

  h += '<div class="sec-title"><b>بند بند</b><span>ميزانية / اتصرف / فاضل</span></div>';
  h += '<div class="card">';
  var any = false;
  S.cats.forEach(function (c) {
    var b = budgetOf(mk, c.id), s2 = spentOf(mk, c.id);
    if (!b && !s2) return;
    any = true;
    var l = b - s2;
    h += '<div style="margin-bottom:13px">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
      '<span style="font-weight:700;font-size:13px">' + (c.e ? c.e + ' ' : '') + esc(c.name) + '</span>' +
      '<span style="font-size:12px;font-weight:700;direction:ltr">' + fmt(s2) + ' / ' + fmt(b) + '</span></div>' +
      '<div style="height:9px;border-radius:99px;background:#F5EDE1;overflow:hidden;margin-top:6px"><i style="display:block;height:100%;border-radius:99px;width:' +
      (b ? Math.min(100, Math.round(s2 / b * 100)) : 100) + '%;background:' + (s2 > b ? '#C2410C' : s2 >= b * 0.8 ? '#D97706' : '#15803D') + '"></i></div>' +
      '<div class="muted" style="font-size:11px;margin-top:4px">' + (l < 0 ? 'زيادة ' + fmt(-l) + ' ج.م' : 'فاضل ' + fmt(l) + ' ج.م') + '</div></div>';
  });
  if (!any) h += '<div class="muted">مفيش حركة الشهر ده</div>';
  h += '</div>';

  var arr = S.cats.map(function (c) { return { n: c.name, v: spentOf(mk, c.id) }; }).filter(function (x) { return x.v > 0; })
    .sort(function (a, b) { return b.v - a.v; });
  if (arr.length) {
    h += '<div class="card tight"><div class="row"><span class="muted">أكبر بند</span><span style="font-weight:700">' + esc(arr[0].n) + ' · ' + fmt(arr[0].v) + ' ج.م</span></div>' +
      '<div class="row" style="margin-top:6px"><span class="muted">متوسط الصرف في اليوم</span><span style="font-weight:700">' + fmt(Math.round(sp / 30)) + ' ج.م</span></div>' +
      '<div class="row" style="margin-top:6px"><span class="muted">عدد الحركات</span><span style="font-weight:700">' + monthEntries(mk).length + '</span></div></div>';
  }
  return h;
}

/* ---------- الشيتات ---------- */
function openSheet(html) {
  document.getElementById('sheet').innerHTML = html;
  document.getElementById('sheetWrap').classList.remove('hidden');
  document.getElementById('sheet').scrollTop = 0;
}
function closeSheet() { document.getElementById('sheetWrap').classList.add('hidden'); }
function syncForm() {
  if (!form) return;
  var a = document.getElementById('fAmt'); if (a) form.a = a.value;
  var n = document.getElementById('fNote'); if (n) form.n = n.value;
  var d = document.getElementById('fDate'); if (d) form.d = d.value || todayStr();
}
function renderEntry() {
  var chips = '';
  S.cats.forEach(function (c) {
    chips += '<button class="chip' + (c.id === form.cat ? ' on' : '') + '" data-act="fcat" data-id="' + c.id + '">' + (c.e ? c.e + ' ' : '') + esc(c.name) + '</button>';
  });
  var h = '<div class="grab"></div><h3>' + (editId ? 'تعديل الصرف' : 'صرف جديد') + '</h3>' +
    '<div class="field"><label>المبلغ (ج.م)</label><input class="inp amt" id="fAmt" inputmode="decimal" placeholder="0" value="' + esc(form.a) + '"></div>' +
    '<div class="field"><label>البند</label><div class="chips">' + chips + '<button class="chip" data-act="addcat">+ بند</button></div></div>' +
    '<div class="field"><label>التاريخ</label><input class="inp" id="fDate" type="date" value="' + esc(form.d) + '"></div>' +
    '<div class="field"><label>ملاحظة (اختياري)</label><input class="inp" id="fNote" placeholder="مثلاً: فراخ وخضار" value="' + esc(form.n) + '"></div>' +
    '<button class="btn" data-act="fsubmit">حفظ</button>';
  if (editId) h += '<button class="btn red" data-act="fdelete" style="margin-top:8px">حذف</button>';
  openSheet(h);
  var el = document.getElementById('fAmt');
  if (el && !editId) setTimeout(function () { el.focus(); }, 180);
}
function openEntry(id) {
  editId = id || null;
  var e = null;
  if (id) { for (var i = 0; i < S.entries.length; i++) if (S.entries[i].id === id) e = S.entries[i]; }
  form = {
    a: e ? String(e.a) : '',
    cat: e ? e.cat : (S.cats[0] || {}).id,
    n: e ? (e.n || '') : '',
    d: e ? e.d : todayStr()
  };
  renderEntry();
}
function sheetCat(id) {
  var c = id ? catById(id) : null;
  openSheet('<div class="grab"></div><h3>' + (c ? 'تعديل البند' : 'بند جديد') + '</h3>' +
    '<div class="field"><label>اسم البند</label><input class="inp" id="cName" value="' + esc(c ? c.name : '') + '" placeholder="مثلاً: مستلزمات البيت"></div>' +
    '<div class="field"><label>رمز (اختياري)</label><input class="inp" id="cEmoji" maxlength="2" value="' + esc(c ? c.e : '') + '" placeholder="🧺" style="text-align:center"></div>' +
    '<div class="field"><label>ميزانية الشهر (' + mLabel(mk) + ')</label><input class="inp amt" id="cBud" inputmode="decimal" value="' + (c ? (budgetOf(mk, c.id) || '') : '') + '" placeholder="0"></div>' +
    '<button class="btn" data-act="csave" data-id="' + (c ? c.id : '') + '">حفظ</button>' +
    (c ? '<button class="btn red" data-act="cdel" data-id="' + c.id + '" style="margin-top:8px">حذف البند</button>' : ''));
  setTimeout(function () { var el = document.getElementById('cName'); if (el) el.focus(); }, 180);
}
function askConfirm(title, text, okLabel, act) {
  openSheet('<div class="grab"></div><h3>' + esc(title) + '</h3>' +
    '<div class="muted" style="margin-bottom:16px">' + esc(text) + '</div>' +
    '<button class="btn red" data-act="' + act + '">' + esc(okLabel) + '</button>' +
    '<button class="btn ghost" data-act="cancelsheet" style="margin-top:8px">إلغاء</button>');
}
function sheetSettings() {
  var h = '<div class="grab"></div><h3>الإعدادات</h3>';
  h += '<div class="card tight" style="box-shadow:none;background:#FDF6EA"><div class="muted" style="margin-bottom:8px">نسخة احتياطية ونقل البيانات</div>' +
    '<button class="btn sm" data-act="expjson">تصدير ملف JSON</button> ' +
    '<button class="btn sm ghost" data-act="expcsv" style="margin-right:6px">تصدير CSV (إكسل)</button>' +
    '<div style="height:8px"></div><button class="btn sm ghost" data-act="imp">استيراد ملف</button>' +
    '<div class="muted" style="margin-top:8px">الاستيراد بيستبدل البيانات الحالية.</div></div>';
  h += '<div class="card tight" style="box-shadow:none;background:#FDF6EA;margin-top:10px"><div class="muted" style="margin-bottom:8px">مسح كل البيانات</div>' +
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
  var payload = { app: 'mizaniyat-alket', v: 1, at: new Date().toISOString(), data: S };
  exportRes(A.exportFile('mizaniya-' + todayStr() + '.json', JSON.stringify(payload), 'application/json'));
}
function exportCSV() {
  var rows = [['التاريخ', 'البند', 'المبلغ', 'ملاحظة']];
  S.entries.slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; }).forEach(function (e) {
    var c = catById(e.cat);
    rows.push([e.d, c ? c.name : '', e.a, e.n || '']);
  });
  var csv = rows.map(function (r) { return r.map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
  exportRes(A.exportFile('mizaniya-' + todayStr() + '.csv', '\ufeff' + csv, 'text/csv'));
}
function parseCSV(text) {
  var lines = text.replace(/^\ufeff/, '').split(/\r?\n/).filter(function (l) { return l.trim(); });
  var out = [];
  for (var i = 1; i < lines.length; i++) {
    var cells = [], cur = '', q = false;
    for (var j = 0; j < lines[i].length; j++) {
      var ch = lines[i][j];
      if (q) { if (ch === '"' && lines[i][j + 1] === '"') { cur += '"'; j++; } else if (ch === '"') q = false; else cur += ch; }
      else { if (ch === '"') q = true; else if (ch === ',') { cells.push(cur); cur = ''; } else cur += ch; }
    }
    cells.push(cur);
    if (cells.length < 3) continue;
    var amt = num(cells[2]);
    if (!(amt > 0)) continue;
    var nm = cells[1] || 'بدون بند';
    var cat = null;
    for (var k = 0; k < S.cats.length; k++) if (S.cats[k].name === nm) cat = S.cats[k];
    if (!cat) { cat = { id: uid(), name: nm, e: '•', budget: 0 }; S.cats.push(cat); }
    out.push({ id: uid(), a: amt, cat: cat.id, n: cells[3] || '', d: cells[0] || todayStr(), ts: Date.now() });
  }
  return out;
}
window.onExportResult = function (r) { exportRes(r); };
window.onImportContent = function (text) {
  if (text === '__CANCEL__') { toast('اتلغى'); return; }
  if (String(text).indexOf('__ERR__') === 0) { toast('مش قادر أقرا الملف'); return; }
  var obj = null;
  try { obj = JSON.parse(text); } catch (e) { obj = null; }
  if (obj && obj.data && obj.data.entries) {
    window._imp = obj.data;
    askConfirm('استيراد البيانات', 'هيتم استبدال كل البيانات الحالية. متأكد؟', 'استورد', 'impjson');
    return;
  }
  if (obj && obj.entries && obj.cats) {
    window._imp = obj;
    askConfirm('استيراد البيانات', 'هيتم استبدال كل البيانات الحالية. متأكد؟', 'استورد', 'impjson');
    return;
  }
  var rows = parseCSV(text);
  if (rows.length) {
    window._imp = { csv: rows };
    askConfirm('استيراد من CSV', 'هيتم إضافة ' + rows.length + ' حركة للبيانات الحالية. تمام؟', 'استورد', 'impjson');
    return;
  }
  toast('الملف مش مفهوم');
};
function applyImport() {
  var p = window._imp;
  if (!p) return;
  if (p.csv) { p.csv.forEach(function (e) { S.entries.push(e); }); }
  else {
    S = Object.assign({}, DEF, p);
    if (!S.cats) S.cats = JSON.parse(JSON.stringify(DEF.cats));
    if (!S.entries) S.entries = [];
    if (!S.budgets) S.budgets = {};
  }
  window._imp = null;
  save(); closeSheet(); render(); toast('تم الاستيراد');
}

/* ---------- الأحداث ---------- */
function submitEntry() {
  syncForm();
  var amt = num(form.a);
  if (!(amt > 0)) { toast('اكتبي المبلغ'); return; }
  if (!form.cat) { toast('اختاري البند'); return; }
  if (!form.d) form.d = todayStr();
  if (editId) {
    for (var i = 0; i < S.entries.length; i++) if (S.entries[i].id === editId) {
      var e = S.entries[i]; e.a = amt; e.cat = form.cat; e.n = (form.n || '').trim(); e.d = form.d;
    }
    toast('اتعدل');
  } else {
    S.entries.push({ id: uid(), a: amt, cat: form.cat, n: (form.n || '').trim(), d: form.d, ts: Date.now() });
    toast('اتسجل');
  }
  save(); closeSheet(); render();
}
document.addEventListener('click', function (ev) {
  var t = ev.target.closest('[data-act]');
  if (!t) {
    var er = ev.target.closest('[data-entry]');
    if (er) { openEntry(er.getAttribute('data-entry')); return; }
    var tb = ev.target.closest('#tabs button');
    if (tb) { tab = tb.getAttribute('data-tab'); render(); return; }
    return;
  }
  var act = t.getAttribute('data-act'), id = t.getAttribute('data-id');
  switch (act) {
    case 'mprev': mk = shiftMonth(mk, -1); render(); break;
    case 'mnext': mk = shiftMonth(mk, 1); render(); break;
    case 'add': openEntry(null); break;
    case 'addcat': sheetCat(null); break;
    case 'fcat': syncForm(); form.cat = id; renderEntry(); break;
    case 'fsubmit': submitEntry(); break;
    case 'fdelete': askConfirm('حذف الحركة', 'هتتشال من الشهر. متأكد؟', 'احذف', 'fdelok'); break;
    case 'fdelok':
      S.entries = S.entries.filter(function (e) { return e.id !== editId; });
      editId = null; save(); closeSheet(); render(); toast('اتحذف'); break;
    case 'csave': {
      var nm = document.getElementById('cName').value.trim();
      var em = document.getElementById('cEmoji').value.trim() || '•';
      var bd = num(document.getElementById('cBud').value);
      if (!nm) { toast('اكتبي اسم البند'); break; }
      if (id) {
        var c = catById(id); if (c) { c.name = nm; c.e = em; }
        setBudget(mk, id, bd);
      } else {
        var nc = { id: uid(), name: nm, e: em, budget: bd };
        S.cats.push(nc); setBudget(mk, nc.id, bd);
      }
      save(); closeSheet(); render(); toast('اتحفظ'); break;
    }
    case 'cdel': {
      var used = S.entries.some(function (e) { return e.cat === id; });
      if (used) { toast('البند ده فيه حركات، مش هينفع يتمسح'); break; }
      askConfirm('حذف البند', 'هيتشال من القائمة. متأكد؟', 'احذف', 'cdelok');
      window._delCat = id; break;
    }
    case 'cdelok':
      S.cats = S.cats.filter(function (c) { return c.id !== window._delCat; });
      save(); closeSheet(); render(); break;
    case 'cancelsheet': closeSheet(); break;
    case 'expjson': exportJSON(); break;
    case 'expcsv': exportCSV(); break;
    case 'imp': closeSheet(); A.importFile(); break;
    case 'impjson': applyImport(); break;
    case 'wipe': askConfirm('مسح كل البيانات', 'كل الحركات والبنود هتتشال خلاص. متأكد؟', 'امسح', 'wipeok'); break;
    case 'wipeok':
      S = JSON.parse(JSON.stringify(DEF)); save(); closeSheet(); render(); toast('اتمسح'); break;
  }
});
document.addEventListener('click', function (ev) {
  var ec = ev.target.closest('[data-editcat]');
  if (ec) { sheetCat(ec.getAttribute('data-editcat')); }
}, true);
document.addEventListener('change', function (ev) {
  var el = ev.target;
  if (el.hasAttribute && el.hasAttribute('data-bud')) {
    setBudget(mk, el.getAttribute('data-bud'), num(el.value));
    save();
    if (tab === 'items') render();
  }
});
document.getElementById('gearBtn').addEventListener('click', sheetSettings);
document.getElementById('sheetWrap').addEventListener('click', function (ev) { if (ev.target.id === 'sheetWrap') closeSheet(); });
window.appBack = function () {
  if (!document.getElementById('sheetWrap').classList.contains('hidden')) { closeSheet(); return; }
  if (tab !== 'home') { tab = 'home'; render(); return; }
  A.exitApp();
};
function render() {
  var v = document.getElementById('view');
  if (tab === 'home') v.innerHTML = viewHome();
  else if (tab === 'items') v.innerHTML = viewItems();
  else if (tab === 'report') v.innerHTML = viewReport();
  document.querySelectorAll('#tabs button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === tab); });
  window.scrollTo(0, 0);
}
load();
render();
})();
