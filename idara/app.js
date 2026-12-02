/* منصة سجلات المدرسة — لوحة المدير (قراءة فقط)
   كل سجل في config.js يُسأل عن بياناته عبر principalApi_ في خادمه. لا توجد أي دالة كتابة هنا. */
"use strict";
(() => {
const CFG = window.PLATFORM;
const DEMO = new URLSearchParams(location.search).has('demo');
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ar = n => (n == null || isNaN(n)) ? '—' : String(Math.round(n));
const toast = (m, ms = 2800) => { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => t.hidden = true, ms); };

const REC = CFG.records.map(r => ({ ...r, token: null, data: null, status: r.url ? 'idle' : 'off', error: '' }));
let SEM = 1;
const ss = { get(k) { try { return sessionStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { sessionStorage.setItem(k, v) } catch (e) { } }, clear() { try { sessionStorage.clear() } catch (e) { } } };

/* ---------- الاتصال بالخوادم ---------- */
async function call(rec, body) {
  if (DEMO) return demoCall(rec, body);
  const r = await fetch(rec.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' });
  const txt = await r.text();
  try { return JSON.parse(txt); } catch (e) { throw new Error('الخادم لم يُفعَّل فيه ملف المدير بعد'); }
}

/* ---------- الدخول ---------- */
document.title = CFG.title; $('lgTitle').textContent = CFG.title; $('hdTitle').textContent = CFG.title;
$('lgSchool').textContent = CFG.school + ' · بوابة الإدارة';
const bx = $('boxes');
bx.innerHTML = Array.from({ length: 6 }, (_, i) => `<input inputmode="numeric" pattern="[0-9]*" maxlength="1" autocomplete="off" aria-label="الرقم ${i + 1}">`).join('');
const ins = [...bx.querySelectorAll('input')];
ins.forEach((el, i) => {
  el.addEventListener('input', () => { el.value = el.value.replace(/\D/g, '').slice(-1); if (el.value && i < 5) ins[i + 1].focus(); if (ins.every(x => x.value)) $('pinForm').requestSubmit(); });
  el.addEventListener('keydown', e => { if (e.key === 'Backspace' && !el.value && i > 0) ins[i - 1].focus(); });
  el.addEventListener('paste', e => { const d = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6); if (d.length) { e.preventDefault(); d.split('').forEach((c, k) => ins[k] && (ins[k].value = c)); (ins[d.length] || ins[5]).focus(); if (d.length === 6) $('pinForm').requestSubmit(); } });
});
const shake = () => { bx.classList.remove('bad'); void bx.offsetWidth; bx.classList.add('bad'); };
const clearPin = () => { ins.forEach(x => x.value = ''); ins[0].focus(); };

let busy = false;
$('pinForm').addEventListener('submit', async e => {
  e.preventDefault(); if (busy) return;
  const pin = ins.map(x => x.value).join('');
  if (!/^\d{6}$/.test(pin)) { shake(); return; }
  busy = true; $('goBtn').disabled = true; const m = $('lgMsg'); m.className = 'msg ok'; m.textContent = 'جارٍ التحقق من الرقم…';
  const live = REC.filter(r => r.url);
  const res = await Promise.all(live.map(r => call(r, { principal: 'login', pin }).catch(err => ({ ok: false, code: 'NET', error: err.message }))));
  busy = false; $('goBtn').disabled = false;
  let okCount = 0;
  res.forEach((x, i) => { const r = live[i]; if (x.ok) { r.token = x.token; okCount++; r.status = 'loading'; } else { r.token = null; r.status = x.code === 'PIN' ? 'pin' : x.code === 'SETUP' || x.code === 'NET' ? 'setup' : 'err'; r.error = x.error || ''; } });
  if (!okCount) {
    shake(); clearPin(); m.className = 'msg';
    const locked = res.find(x => x.code === 'LOCKED'), wrong = res.filter(x => x.code === 'PIN');
    if (locked) m.textContent = locked.error;
    else if (wrong.length) { const left = Math.min(...wrong.map(x => x.left ?? 5)); m.textContent = 'الرقم السري غير صحيح' + (left > 0 ? ` · بقي ${left} محاولات` : ''); }
    else m.textContent = 'لم تُفعَّل بوابة المدير في السجلات بعد، أو لا يوجد اتصال بالإنترنت';
    return;
  }
  m.textContent = ''; clearPin();
  ss.set('tok', JSON.stringify(Object.fromEntries(REC.filter(r => r.token).map(r => [r.key, r.token]))));
  openApp();
});

function openApp() {
  $('login').hidden = true; $('app').hidden = false; scrollTo(0, 0);
  const h = new Date().getHours();
  $('hello').textContent = (h < 12 ? 'صباح الخير، ' : 'مساء الخير، ') + CFG.principalTitle;
  $('foot').textContent = CFG.school + ' · المنصة للعرض فقط، والدرجات تُعدَّل من سجل كل معلم' + (DEMO ? ' · نسخة تجريبية ببيانات وهمية' : '');
  loadAll(); armIdle();
}
function logout(msg) {
  REC.forEach(r => { r.token = null; r.data = null; r.status = r.url ? 'idle' : 'off'; });
  ss.clear(); $('app').hidden = true; $('login').hidden = false; showHome(); clearPin();
  if (msg) { $('lgMsg').className = 'msg'; $('lgMsg').textContent = msg; }
}
$('out').onclick = () => logout();
let idleT; function armIdle() { clearTimeout(idleT); idleT = setTimeout(() => logout('خرجت تلقائيًا بعد ' + CFG.idleMinutes + ' دقيقة بلا نشاط'), CFG.idleMinutes * 60000); }
['click', 'keydown', 'scroll', 'touchstart'].forEach(ev => addEventListener(ev, () => { if (!$('app').hidden) armIdle(); }, { passive: true }));

/* استعادة الجلسة داخل نفس التبويب فقط */
try { const t = JSON.parse(ss.get('tok') || 'null'); if (t && Object.keys(t).length) { REC.forEach(r => { if (t[r.key]) { r.token = t[r.key]; r.status = 'loading'; } else if (r.url) r.status = 'setup'; }); openApp(); } else ins[0].focus(); } catch (e) { ins[0].focus(); }

/* ---------- البيانات ---------- */
async function loadAll() {
  REC.filter(r => r.token).forEach(r => { r.status = 'loading'; });
  render();
  await Promise.all(REC.filter(r => r.token).map(async r => {
    try {
      const x = await call(r, { principal: 'summary', token: r.token });
      if (x.ok) { r.data = x.result; r.status = 'ok'; }
      else if (x.code === 'AUTH') { r.status = 'auth'; r.error = x.error; }
      else { r.status = 'err'; r.error = x.error; }
    } catch (e) { r.status = 'err'; r.error = e.message; }
    render();
  }));
  if (REC.some(r => r.status === 'auth') && !REC.some(r => r.status === 'ok')) logout('انتهت الجلسة، ادخل برقمك السري مرة أخرى');
  $('stamp').textContent = 'آخر تحديث للبيانات: ' + new Date().toLocaleString('ar-OM', { weekday: 'long', hour: 'numeric', minute: '2-digit' });
}
$('refresh').onclick = () => { loadAll(); toast('جارٍ تحديث البيانات من السجلات'); };

/* حساب الطالب والصف: بنود التقويم المستمر + الاختبار القصير/النهائي إن وُجد */
const isNum = v => typeof v === 'number' || (typeof v === 'string' && v !== '' && v !== 'AB' && !isNaN(+v));
function studentStats(c, s) {
  let got = 0, max = 0, filled = 0, total = c.comps.length + (c.testMax ? 1 : 0);
  c.comps.forEach(k => { const v = s.m[k.key]; if (v != null && v !== '') { filled++; if (isNum(v)) { got += +v; max += +k.max; } } });
  if (c.testMax) { const v = s.test; if (v != null && v !== '') { filled++; if (isNum(v)) { got += +v; max += +c.testMax; } } }
  return { pct: max ? got / max * 100 : null, filled, total, got, max };
}
function classStats(c) {
  const st = c.students.map(s => ({ s, ...studentStats(c, s) }));
  const cells = st.reduce((a, x) => a + x.total, 0), filled = st.reduce((a, x) => a + x.filled, 0);
  const sc = st.filter(x => x.pct != null);
  const avg = sc.length ? sc.reduce((a, x) => a + x.pct, 0) / sc.length : null;
  const low = sc.filter(x => x.pct < 50 && x.filled >= 3).sort((a, b) => a.pct - b.pct);
  const comps = c.comps.map(k => { const v = c.students.map(s => s.m[k.key]).filter(isNum).map(Number); return { ...k, n: v.length, avg: v.length ? v.reduce((a, b) => a + b, 0) / v.length / k.max * 100 : null }; });
  if (c.testMax) { const v = c.students.map(s => s.test).filter(isNum).map(Number); comps.push({ key: 'test', label: 'الاختبار', max: c.testMax, n: v.length, avg: v.length ? v.reduce((a, b) => a + b, 0) / v.length / c.testMax * 100 : null }); }
  const bands = [0, 0, 0, 0, 0]; sc.forEach(x => bands[x.pct >= 90 ? 0 : x.pct >= 80 ? 1 : x.pct >= 65 ? 2 : x.pct >= 50 ? 3 : 4]++);
  return { st, completion: cells ? filled / cells * 100 : 0, avg, low, comps, bands, n: c.students.length };
}
const classesOf = r => (r.data?.classes || []).filter(c => +c.sem === SEM).sort((a, b) => a.level - b.level || a.section - b.section);
const gradeName = c => c.grade || `${c.level}/${c.section}`;
function subjectStats(r) {
  const cls = classesOf(r).map(c => ({ c, ...classStats(c) }));
  const withAvg = cls.filter(x => x.avg != null);
  const teachers = [...new Set(cls.map(x => x.c.teacher).filter(Boolean))];
  return {
    cls, teachers,
    completion: cls.length ? cls.reduce((a, x) => a + x.completion, 0) / cls.length : 0,
    avg: withAvg.length ? withAvg.reduce((a, x) => a + x.avg, 0) / withAvg.length : null,
    low: cls.reduce((a, x) => a + x.low.length, 0)
  };
}
const daysAgo = d => { if (!d) return null; const t = new Date(d).getTime(); return isNaN(t) ? null : Math.floor((Date.now() - t) / 864e5); };

/* ---------- العرض ---------- */
function render() {
  document.querySelectorAll('#semSeg button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.sem === SEM)));
  const live = REC.filter(r => r.status === 'ok').map(r => ({ r, ...subjectStats(r) }));
  // المؤشرات
  const allCls = live.flatMap(x => x.cls);
  const comp = allCls.length ? allCls.reduce((a, x) => a + x.completion, 0) / allCls.length : null;
  const av = allCls.filter(x => x.avg != null); const sAvg = av.length ? av.reduce((a, x) => a + x.avg, 0) / av.length : null;
  const lows = live.reduce((a, x) => a + x.low, 0);
  const alerts = buildAlerts(live);
  $('kpis').innerHTML = [[comp == null ? '—' : ar(comp) + '%', 'إدخال الدرجات'], [ar(sAvg), 'متوسط المدرسة'], [lows, 'حالة دون 50%', lows > 0], [alerts.filter(a => a.lvl < 2).length, 'تنبيهات تحتاج متابعة', alerts.some(a => a.lvl === 0)]]
    .map(k => `<div class="kpi${k[2] ? ' warn' : ''}"><div class="num">${k[0]}</div><small>${k[1]}</small></div>`).join('');
  // بطاقات المواد
  const ring = (p, c) => { const R = 28, L = 2 * Math.PI * R; return `<svg viewBox="0 0 66 66" aria-hidden="true"><circle cx="33" cy="33" r="${R}" fill="none" stroke="color-mix(in srgb,${c} 15%,transparent)" stroke-width="7"/><circle cx="33" cy="33" r="${R}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${L * p / 100} ${L}" transform="rotate(-90 33 33)"/></svg>`; };
  $('subs').innerHTML = REC.map(r => {
    const st = { off: 'قريبًا · لم يُربط سجل هذه المادة بعد', idle: '', loading: '', setup: 'بوابة المدير غير مفعّلة في هذا السجل بعد', pin: 'رقم المدير في هذا السجل مختلف', auth: 'انتهت الجلسة لهذا السجل', err: 'تعذّر جلب البيانات: ' + r.error }[r.status];
    if (r.status === 'loading' || r.status === 'idle') return `<article class="sub" style="--c:${r.color}"><h3>${esc(r.name)}</h3><div class="skel"></div><div class="skel" style="width:70%"></div><div class="state">جارٍ جلب البيانات…</div></article>`;
    if (r.status !== 'ok') return `<article class="sub off ${r.status === 'err' ? 'err' : ''}" style="--c:${r.color}"><h3>${esc(r.name)}</h3><div class="state">${esc(st)}</div></article>`;
    const s = live.find(x => x.r === r);
    if (!s.cls.length) return `<button type="button" class="sub" data-sub="${r.key}" style="--c:${r.color}"><h3>${esc(r.name)}</h3><div class="state">لا توجد صفوف في هذا الفصل</div></button>`;
    const missing = s.cls.filter(x => x.completion < 99.5).length;
    return `<button type="button" class="sub" data-sub="${r.key}" style="--c:${r.color}">
      <h3>${esc(r.name)}</h3><div class="who">${esc(s.teachers.join('، ') || '')}</div>
      <div class="ring">${ring(s.completion, r.color)}<div><div class="num">${ar(s.completion)}%</div><small class="meta">مكتمل الإدخال</small></div></div>
      <div class="meta"><span>متوسط الصفوف</span><b>${ar(s.avg)} / 100</b></div>
      <div class="bar"><i style="width:${s.avg ?? 0}%"></i></div>
      <div class="meta"><span>${s.cls.length} صفوف</span><span>${missing ? 'ناقص في ' + missing + (missing > 2 && missing < 11 ? ' صفوف' : ' صفًا') : 'مكتمل ✓'}</span></div></button>`;
  }).join('');
  // خريطة الأداء
  const grades = [...new Set(live.flatMap(x => x.cls.map(y => gradeName(y.c))))].sort((a, b) => { const p = s => s.split('/').map(Number); const [a1, a2] = p(a), [b1, b2] = p(b); return a1 - b1 || a2 - b2; });
  const col = v => v == null ? 'var(--h0)' : v < 50 ? 'var(--h1)' : v < 65 ? 'var(--h2)' : v < 80 ? 'var(--h3)' : v < 90 ? 'var(--h4)' : 'var(--h5)';
  $('heat').innerHTML = live.length ? `<thead><tr><th></th>${live.map(x => `<th style="color:${x.r.color}">${esc(x.r.name.replace(/^(اللغة|التربية|الدراسات) /, ''))}</th>`).join('')}</tr></thead><tbody>${grades.map(g => `<tr><td class="cls">${esc(g)}</td>${live.map(x => { const y = x.cls.find(z => gradeName(z.c) === g); if (!y) return `<td class="cell na" style="background:transparent">·</td>`; const v = y.avg; return `<td class="cell${v == null ? ' na' : ''}" style="background:${col(v)}" title="${esc(x.r.name)} · ${esc(g)} · مكتمل ${ar(y.completion)}%">${v == null ? '—' : ar(v)}</td>`; }).join('')}</tr>`).join('')}</tbody>` : '<tr><td class="empty">تظهر الخريطة بعد جلب بيانات السجلات</td></tr>';
  // التنبيهات
  $('alCount').textContent = alerts.length ? alerts.length + ' تنبيهًا' : '';
  $('alerts').innerHTML = alerts.length ? alerts.slice(0, 40).map(a => `<li class="al" style="--k:${a.k}"><span class="dot">${a.i}</span><div><b>${esc(a.t)}</b><small>${esc(a.d)}</small></div></li>`).join('') : '<li class="empty">لا توجد تنبيهات حاليًا</li>';
  // التنزيلات
  $('files').innerHTML = live.map(x => `
    <div class="file" style="--c:${x.r.color}"><span class="ic">XLS</span><div><b>كشف الدرجات · ${esc(x.r.name)}</b><small>كل الصفوف، صفحة لكل صف</small></div><button type="button" class="dl" data-dl="grades" data-k="${x.r.key}">تنزيل</button></div>
    <div class="file" style="--c:${x.r.color}"><span class="ic">XLS</span><div><b>التحليل · ${esc(x.r.name)}</b><small>متوسط البنود والمستويات ومن يحتاج متابعة</small></div><button type="button" class="dl" data-dl="analysis" data-k="${x.r.key}">تنزيل</button></div>
    <div class="file" style="--c:${x.r.color}"><span class="ic">XLSX</span><div><b>السجل الأصلي · ${esc(x.r.name)}</b><small>${esc(x.r.data.fileName || 'ملف السجل كما رفعه المنسق')}</small></div><button type="button" class="dl" data-dl="workbook" data-k="${x.r.key}">تنزيل</button></div>`).join('') || '<div class="empty">تظهر الملفات بعد جلب البيانات</div>';
  if (!$('detail').hidden && OPEN) renderDetail(OPEN);
}

function buildAlerts(live) {
  const A = [];
  live.forEach(x => x.cls.forEach(y => {
    const g = gradeName(y.c), t = y.c.teacher ? ' · ' + y.c.teacher : '';
    const age = daysAgo(y.c.updatedAt);
    if (y.avg != null && y.avg < 60) A.push({ lvl: 0, k: 'var(--red)', i: '!', t: `${x.r.name}: متوسط الصف ${g} منخفض (${ar(y.avg)})`, d: `${y.low.length} طالب دون 50%${t}` });
    if (y.low.length >= 3 && !(y.avg != null && y.avg < 60)) A.push({ lvl: 0, k: 'var(--red)', i: y.low.length, t: `${x.r.name}: ${y.low.length} طلاب دون 50% في الصف ${g}`, d: y.low.slice(0, 3).map(z => z.s.name.split(' ').slice(0, 2).join(' ')).join('، ') + (y.low.length > 3 ? '…' : '') });
    if (y.completion < 50) A.push({ lvl: 1, k: 'var(--amber)', i: ar(y.completion) + '%', t: `${x.r.name}: إدخال الدرجات للصف ${g} ناقص`, d: (age != null ? `آخر إدخال قبل ${age} يوم` : 'لم تُدخل درجات بعد') + t });
    else if (y.completion < 99.5 && age != null && age >= 7) A.push({ lvl: 1, k: 'var(--amber)', i: age, t: `${x.r.name}: لم يُحدَّث سجل الصف ${g} منذ ${age} أيام`, d: `مكتمل ${ar(y.completion)}%${t}` });
  }));
  live.forEach(x => { const done = x.cls.length && x.cls.every(y => y.completion >= 99.5); if (done) A.push({ lvl: 2, k: 'var(--green)', i: '✓', t: `اكتمل إدخال درجات ${x.r.name}`, d: `${x.cls.length} صفوف · المتوسط ${ar(x.avg)}` }); });
  return A.sort((a, b) => a.lvl - b.lvl);
}

/* ---------- صفحة المادة ---------- */
let OPEN = null;
function showHome() { OPEN = null; $('detail').hidden = true; $('home').hidden = false; }
function renderDetail(key) {
  const r = REC.find(x => x.key === key); if (!r || r.status !== 'ok') return showHome();
  OPEN = key; const s = subjectStats(r); const d = $('detail');
  d.style.setProperty('--c', r.color);
  d.innerHTML = `<button type="button" class="back" id="back">→ كل السجلات</button>
  <div class="dhead"><div><h1>${esc(r.name)}</h1><p style="margin:4px 0 0;color:var(--mute)">${esc(s.teachers.join('، '))} · ${s.cls.length} صفوف · الفصل ${SEM === 1 ? 'الأول' : 'الثاني'}</p></div>
  <div class="bulk"><button type="button" data-dl="grades" data-k="${key}">كشف الدرجات</button><button type="button" data-dl="analysis" data-k="${key}">التحليل</button><button type="button" data-dl="workbook" data-k="${key}">السجل الأصلي</button></div></div>
  <section><div class="scroll"><table class="tbl"><thead><tr><th>الصف</th><th>المعلم</th><th>الطلاب</th><th>الإدخال</th><th>المتوسط</th><th>دون 50%</th><th>آخر تحديث</th><th></th></tr></thead><tbody>
  ${s.cls.map(y => { const age = daysAgo(y.c.updatedAt); return `<tr><td><b>${esc(gradeName(y.c))}</b></td><td>${esc(y.c.teacher)}</td><td class="n">${y.n}</td>
   <td class="n">${ar(y.completion)}%<span class="mini"><i style="width:${y.completion}%"></i></span></td>
   <td class="n">${ar(y.avg)}</td><td>${y.low.length ? `<span class="pill r">${y.low.length}</span>` : '<span class="pill g">0</span>'}</td>
   <td>${age == null ? '—' : age === 0 ? 'اليوم' : `قبل ${age} يوم`}</td>
   <td><button type="button" class="dl" data-cls="${esc(y.c.id)}">التفاصيل</button></td></tr>`; }).join('')}
  </tbody></table></div></section><div id="clsBox"></div>`;
  $('back').onclick = () => { showHome(); scrollTo(0, 0); };
}
function renderClass(key, id) {
  const r = REC.find(x => x.key === key), c = classesOf(r).find(x => String(x.id) === String(id)); if (!c) return;
  const y = classStats(c), B = ['أ (90+)', 'ب (80–89)', 'ج (65–79)', 'د (50–64)', 'هـ (دون 50)'];
  $('clsBox').innerHTML = `<section class="two">
   <div class="panel"><div class="sh"><h2>الصف ${esc(gradeName(c))} · متوسط البنود</h2><span>${esc(c.teacher)}</span></div>
     <div class="cbar">${y.comps.map(k => `<div><span>${esc(k.label)}${k.sub ? ' <small style="color:var(--mute)">' + esc(k.sub) + '</small>' : ''}</span><span class="bar"><i style="width:${k.avg ?? 0}%"></i></span><b class="num">${k.avg == null ? '—' : ar(k.avg) + '%'}</b></div>`).join('')}</div></div>
   <div class="panel"><div class="sh"><h2>توزيع المستويات</h2><span>${y.st.filter(x => x.pct != null).length} طالبًا لهم درجات</span></div>
     <div class="cbar">${y.bands.map((n, i) => `<div><span>${B[i]}</span><span class="bar"><i style="width:${y.n ? n / y.n * 100 : 0}%;background:${['var(--h5)', 'var(--h4)', 'var(--h3)', 'var(--h2)', 'var(--h1)'][i]}"></i></span><b class="num">${n}</b></div>`).join('')}</div>
     <h3 style="font-size:16px;margin:16px 0 6px">يحتاجون متابعة</h3>
     ${y.low.length ? `<ol class="lowlist">${y.low.map(x => `<li>${esc(x.s.name)} <b class="num">${ar(x.pct)}%</b></li>`).join('')}</ol>` : '<div class="empty">لا يوجد طالب دون 50%</div>'}</div></section>`;
  $('clsBox').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- التنزيلات (ملفات تُنشأ في المتصفح من بيانات القراءة فقط) ---------- */
const stamp = () => new Date().toISOString().slice(0, 10);
const semName = () => SEM === 1 ? 'ف1' : 'ف2';
const sheetName = s => String(s).replace(/[\\\/\?\*\[\]:]/g, '-').slice(0, 31);
function needX() { if (!window.XLSX) { toast('مكتبة الملفات لم تُحمَّل بعد، حاول بعد ثوانٍ'); return false; } return true; }
function saveBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
function saveWb(wb, name) { wb.Workbook = { Views: [{ RTL: true }] }; const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }); saveBlob(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name); toast('تم تنزيل «' + name + '»'); }
function gradeRows(c) {
  const head = ['م', 'اسم الطالب', ...c.comps.map(k => `${k.label} (${k.max})`)];
  if (c.testMax) head.push(`الاختبار (${c.testMax})`);
  head.push('المجموع', 'من', 'النسبة %');
  const rows = c.students.map((s, i) => { const st = studentStats(c, s); const row = [i + 1, s.name, ...c.comps.map(k => s.m[k.key] ?? '')]; if (c.testMax) row.push(s.test ?? ''); row.push(st.max ? st.got : '', st.max || '', st.pct == null ? '' : Math.round(st.pct * 10) / 10); return row; });
  return [[`${gradeName(c)} · ${c.teacher || ''} · ${c.year || ''}`], head, ...rows];
}
function sheetOf(rows, widths) { const ws = XLSX.utils.aoa_to_sheet(rows); if (widths) ws['!cols'] = widths.map(w => ({ wch: w })); return ws; }
function dlGrades(r, wb) {
  const own = !wb; wb = wb || XLSX.utils.book_new();
  classesOf(r).forEach(c => XLSX.utils.book_append_sheet(wb, sheetOf(gradeRows(c), [4, 34]), sheetName((own ? '' : r.key + ' ') + gradeName(c))));
  if (own) saveWb(wb, `كشف درجات ${r.name} ${semName()} ${stamp()}.xlsx`);
}
function dlAnalysis(r) {
  const wb = XLSX.utils.book_new(); const s = subjectStats(r);
  const sum = [[`تحليل نتائج ${r.name} · الفصل ${SEM === 1 ? 'الأول' : 'الثاني'} · ${stamp()}`], ['الصف', 'المعلم', 'عدد الطلاب', 'نسبة الإدخال %', 'المتوسط', 'أ', 'ب', 'ج', 'د', 'هـ', 'دون 50%']];
  s.cls.forEach(y => sum.push([gradeName(y.c), y.c.teacher, y.n, Math.round(y.completion), y.avg == null ? '' : Math.round(y.avg * 10) / 10, ...y.bands, y.low.length]));
  XLSX.utils.book_append_sheet(wb, sheetOf(sum, [10, 24, 10, 12, 10, 5, 5, 5, 5, 5, 10]), 'ملخص');
  s.cls.forEach(y => {
    const rows = [[`الصف ${gradeName(y.c)} · ${y.c.teacher || ''}`], ['البند', 'من', 'عدد الدرجات', 'المتوسط %']];
    y.comps.forEach(k => rows.push([k.label + (k.sub ? ' — ' + k.sub : ''), k.max, k.n, k.avg == null ? '' : Math.round(k.avg * 10) / 10]));
    rows.push([], ['يحتاجون متابعة (دون 50%)', 'النسبة %']); y.low.forEach(x => rows.push([x.s.name, Math.round(x.pct * 10) / 10]));
    XLSX.utils.book_append_sheet(wb, sheetOf(rows, [40, 8, 12, 12]), sheetName(gradeName(y.c)));
  });
  saveWb(wb, `التحليل ${r.name} ${semName()} ${stamp()}.xlsx`);
}
async function dlWorkbook(r) {
  toast('جارٍ جلب ملف السجل…');
  try {
    const x = await call(r, { principal: 'workbook', token: r.token });
    if (!x.ok) return toast(x.error || 'تعذّر التنزيل');
    if (!x.result) return toast('لا يوجد ملف سجل مرفوع لهذه المادة');
    const bin = atob(x.result.b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    saveBlob(new Blob([u], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), x.result.name || (r.name + '.xlsx')); toast('تم تنزيل السجل الأصلي');
  } catch (e) { toast('تعذّر التنزيل: ' + e.message); }
}
function dlStats() {
  const live = REC.filter(r => r.status === 'ok').map(r => ({ r, ...subjectStats(r) }));
  const grades = [...new Set(live.flatMap(x => x.cls.map(y => gradeName(y.c))))].sort((a, b) => { const p = s => s.split('/').map(Number); const [a1, a2] = p(a), [b1, b2] = p(b); return a1 - b1 || a2 - b2; });
  const wb = XLSX.utils.book_new();
  const m1 = [[`${CFG.school} · متوسطات الصفوف · الفصل ${SEM === 1 ? 'الأول' : 'الثاني'} · ${stamp()}`], ['الصف', ...live.map(x => x.r.name)]];
  grades.forEach(g => m1.push([g, ...live.map(x => { const y = x.cls.find(z => gradeName(z.c) === g); return y && y.avg != null ? Math.round(y.avg * 10) / 10 : ''; })]));
  m1.push(['متوسط المادة', ...live.map(x => x.avg == null ? '' : Math.round(x.avg * 10) / 10)]);
  XLSX.utils.book_append_sheet(wb, sheetOf(m1, [12, ...live.map(() => 16)]), 'المتوسطات');
  const m2 = [['نسبة إدخال الدرجات %'], ['الصف', ...live.map(x => x.r.name)]];
  grades.forEach(g => m2.push([g, ...live.map(x => { const y = x.cls.find(z => gradeName(z.c) === g); return y ? Math.round(y.completion) : ''; })]));
  XLSX.utils.book_append_sheet(wb, sheetOf(m2, [12, ...live.map(() => 16)]), 'الإدخال');
  const m3 = [['المادة', 'الصف', 'المعلم', 'الطالب', 'النسبة %']];
  live.forEach(x => x.cls.forEach(y => y.low.forEach(z => m3.push([x.r.name, gradeName(y.c), y.c.teacher, z.s.name, Math.round(z.pct * 10) / 10]))));
  XLSX.utils.book_append_sheet(wb, sheetOf(m3, [18, 8, 22, 36, 10]), 'يحتاجون متابعة');
  saveWb(wb, `الإحصاءات العامة ${semName()} ${stamp()}.xlsx`);
}
function dlAll() { const wb = XLSX.utils.book_new(); REC.filter(r => r.status === 'ok').forEach(r => dlGrades(r, wb)); if (!wb.SheetNames.length) return toast('لا توجد بيانات بعد'); saveWb(wb, `كل الدرجات ${semName()} ${stamp()}.xlsx`); }

document.addEventListener('click', e => {
  const sub = e.target.closest('[data-sub]'); if (sub) { $('home').hidden = true; $('detail').hidden = false; renderDetail(sub.dataset.sub); scrollTo(0, 0); return; }
  const cl = e.target.closest('[data-cls]'); if (cl && OPEN) { renderClass(OPEN, cl.dataset.cls); return; }
  const sb = e.target.closest('#semSeg [data-sem]'); if (sb) { SEM = +sb.dataset.sem; render(); return; }
  const b = e.target.closest('[data-dl]'); if (!b) return;
  const r = REC.find(x => x.key === b.dataset.k), t = b.dataset.dl;
  if (t === 'workbook') return dlWorkbook(r);
  if (!needX()) return;
  if (t === 'grades') dlGrades(r); else if (t === 'analysis') dlAnalysis(r); else if (t === 'stats') dlStats(); else if (t === 'allgrades') dlAll();
});

/* الوضع الليلي */
const root = document.documentElement;
const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
const label = () => $('theme').textContent = isDark() ? 'الوضع النهاري' : 'الوضع الليلي';
try { const t = localStorage.getItem('theme'); if (t) root.dataset.theme = t; } catch (e) { }
$('theme').onclick = () => { root.dataset.theme = isDark() ? 'light' : 'dark'; try { localStorage.setItem('theme', root.dataset.theme); } catch (e) { } label(); }; label();

/* ---------- بيانات تجريبية (?demo) — لا تتصل بأي خادم ---------- */
function demoCall(rec, body) {
  return new Promise(res => setTimeout(() => {
    if (body.principal === 'login') return res(/^\d{6}$/.test(body.pin) ? { ok: true, token: 'demo' } : { ok: false, code: 'PIN', error: 'خطأ', left: 4 });
    if (body.principal === 'workbook') return res({ ok: true, result: null });
    let seed = [...rec.name].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 2147483646 + 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const T = { en: ['Ali AlBalushi', 'Ahmed Ali AlBalushi'], ar: ['أ. سالم', 'أ. محمد'], ma: ['أ. خالد'], is: ['أ. يوسف'] }[rec.key] || ['أ. معلم'];
    const comps = Array.from({ length: 8 }, (_, i) => ({ key: 'c' + (i + 3), label: 'بند ' + (i + 1), max: i % 3 ? 5 : 10 }));
    const classes = [];
    [5, 6, 7, 8, 9, 10].forEach((lv, li) => [1, 2].forEach(sec => [1, 2].forEach(sem => {
      const fill = sem === 2 ? 0.15 : (rnd() < .15 ? .35 : .95), skill = .55 + rnd() * .35;
      classes.push({ id: `${lv}.${sec}${sem === 2 ? ' (B)' : ''}`, grade: `${lv}/${sec}`, level: lv, section: sec, sem, teacher: T[li % T.length], caMax: 60, testMax: 40, comps,
        students: Array.from({ length: 22 }, (_, i) => { const k = Math.min(1, Math.max(.15, skill + (rnd() - .5) * .6)); const m = {}; comps.forEach(c => { if (rnd() < fill) m[c.key] = Math.round(c.max * Math.min(1, k + (rnd() - .5) * .2)); }); return { name: `طالب ${i + 1} من ${lv}/${sec}`, m, test: rnd() < fill * .8 ? Math.round(40 * k) : null }; }),
        updatedAt: new Date(Date.now() - rnd() * 12 * 864e5).toISOString(), updatedBy: T[0] });
    })));
    res({ ok: true, result: { generatedAt: new Date().toISOString(), fileName: 'سجل ' + rec.name + ' (تجريبي).xlsx', classes } });
  }, 300 + Math.random() * 700));
}
})();
