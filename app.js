'use strict';
(() => {
const E = SharjahEngine, $ = id => document.getElementById(id), $$ = (s, r = document) => [...r.querySelectorAll(s)];
E.init(SN_EPHEM, SN_SUPPORT);

/* ---------- icons and navigation ---------- */
const I = {
  home: '<path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  point: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
  countries: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
  report: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
  compare: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>',
  sunline: '<path d="M3 18h18M7 18a5 5 0 0110 0M12 5v4M5 9l2 2M19 9l-2 2M8 22h8"/>',
  lab: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3M7 15h10"/>',
  about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.5"/>'
};
const PAGES = {
  home: ['الرئيسية', '#6d8dff', '#2f43b8'], map: ['الخريطة 2D', '#36c98f', '#0d6e78'], globe: ['الكرة 3D', '#35a8ff', '#1747b5'], point: ['تحليل موقع', '#ff6b7a', '#b3245c'],
  countries: ['دول العالم', '#ffb340', '#d0561c'], report: ['التقارير', '#b58cff', '#5a2fc0'], compare: ['المقارنة', '#4fd8e8', '#1572a8'], sunline: ['خط الغروب', '#ffcf4d', '#e0662a'],
  lab: ['المختبر', '#6fe36a', '#17894f'], about: ['حول', '#9fb0c8', '#4b5d7c']
};
const icon = k => `<span class="ic" style="--c:${PAGES[k][1]};--c2:${PAGES[k][2]}"><svg viewBox="0 0 24 24">${I[k]}</svg></span>`;
$('tiles').innerHTML = ['map', 'globe', 'point', 'countries', 'report', 'compare', 'sunline', 'lab'].map(k => `<button class="tile" data-go="${k}" style="--c:${PAGES[k][1]}">${icon(k)}<b>${PAGES[k][0]}</b></button>`).join('');
$('menugrid').innerHTML = Object.keys(PAGES).map(k => `<button data-go="${k}">${icon(k)}${PAGES[k][0]}</button>`).join('');
$('tabbar').innerHTML = [['home', 'الرئيسية'], ['map', '2D'], ['globe', '3D'], ['report', 'التقرير']].map(([k, n]) => `<button data-go="${k}" data-tab="${k}"><svg viewBox="0 0 24 24">${I[k]}</svg>${n}</button>`).join('');

/* ---------- criteria ---------- */
const COL = { A: [22, 163, 90], B: [138, 204, 74], C: [245, 196, 35], D: [247, 135, 55], E: [214, 54, 66], F: [128, 30, 52], PRE: [150, 158, 175], OLD: [118, 98, 150], NONE: [66, 76, 94], POLAR: [96, 118, 142] };
const LABEL = { A: 'بالعين مرجح', B: 'بالعين ممكن', C: 'أي رؤية ≥ 50%، العين < 50%', D: 'أي رؤية 10–50%', E: 'غير مرئي غالباً' };
const NAME = 'الشارقة المصحح';
/* zones listed from the lowest drawn zone upwards; margins(g)[i] >= 0 means "at least ZONES[i]" */
const ZONES = ['D', 'C', 'B', 'A'];
const margins = g => E.margins(g.arcv, g.w);
const STATUS = { INVALID_INPUT: 'مدخلات غير صالحة', OUT_OF_RANGE: 'خارج المدى الزمني', NO_CIVIL_DATE: 'تاريخ مدني غير موجود', NO_SUNSET: 'لا يوجد غروب', MOON_BELOW_AT_SUNSET: 'القمر يغرب قبل الشمس', NO_NEXT_SUNRISE: 'لا يوجد شروق تالٍ', NO_MOONSET_BEFORE_SUNRISE: 'القمر لا يغرب قبل الشروق', NONPOSITIVE_LAG: 'لا يوجد مكث' };
const rgb = c => `rgb(${c})`;
const shown = g => g.status === 'PASS' && !g.beforeConjunction && !g.notCrescent;
const verdictOf = g => g.status !== 'PASS' ? { z: '—', c: COL.NONE, t: STATUS[g.status] || g.status } : g.beforeConjunction ? { z: '—', c: COL.PRE, t: 'قبل الاقتران' } : g.notCrescent ? { z: '—', c: COL.OLD, t: 'ليس هلال بداية شهر' } : { z: g.zone, c: COL[g.zone], t: LABEL[g.zone] };

/* ---------- state ---------- */
const CITIES = [['بغداد', 33.3152, 44.3661, 'Asia/Baghdad'], ['البصرة', 30.5085, 47.7804, 'Asia/Baghdad'], ['الموصل', 36.34, 43.13, 'Asia/Baghdad'], ['النجف', 31.996, 44.3148, 'Asia/Baghdad'], ['أربيل', 36.1911, 44.0092, 'Asia/Baghdad'], ['الشارقة', 25.3463, 55.4209, 'Asia/Dubai'], ['مكة المكرمة', 21.4225, 39.8262, 'Asia/Riyadh']];
const S = { loc: { name: CITIES[0][0], lat: CITIES[0][1], lon: CITIES[0][2], tz: CITIES[0][3] }, date: '', date2: '', step: 2, sup: true, dan: false, page: '' };
const save = () => { try { localStorage.setItem('sa_state13', JSON.stringify({ loc: S.loc, step: S.step, sup: S.sup, dan: S.dan })); } catch (e) {} };
try { const o = JSON.parse(localStorage.getItem('sa_state13') || '{}');
  if (o.loc && Number.isFinite(o.loc.lat) && Math.abs(o.loc.lat)<=90 && Number.isFinite(o.loc.lon) && Math.abs(o.loc.lon)<=180 && typeof o.loc.name==='string') S.loc = o.loc; if ([1, 2, 4].includes(o.step)) S.step = o.step;
  if (typeof o.sup === 'boolean') S.sup = o.sup; if (typeof o.dan === 'boolean') S.dan = o.dan; } catch (e) {}
const iso = ms => new Date(ms).toISOString().slice(0, 10), addDays = (d, n) => iso(Date.parse(d) + n * 864e5);
const inRange = d => typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= '2008-02-01' && d <= '2050-11-30' && Number.isFinite(Date.parse(d)) && iso(Date.parse(d))===d;
/* first evening after the first conjunction whose evening is later than the given date */
function nextNewMoonEvening(after) {
  let t = E.conjunction(E.fromMs(Date.parse(after + 'T12:00:00Z')));
  for (let k = 0; k < 3; k++) { const d = iso(E.toMs(t) + 432e5); if (d > after) return d; t = E.conjunction(t + 29.53 * 86400); }
  return after;
}
/* today on the device's own calendar (not the UTC date) */
const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
let followToday = true;
S.date = inRange(today()) ? today() : '2026-12-09'; S.date2 = inRange(addDays(S.date, 1)) ? addDays(S.date, 1) : S.date;
const dateText = (d, o = {}) => { try { return new Intl.DateTimeFormat('ar-IQ-u-nu-latn', Object.assign({ day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }, o)).format(new Date(d + 'T12:00:00Z')); } catch (e) { return d; } };
const hashDate = new URLSearchParams(location.search).get('date'); if (hashDate && inRange(hashDate)) { S.date = hashDate; S.date2 = inRange(addDays(hashDate, 1)) ? addDays(hashDate, 1) : hashDate; followToday = false; }

let toastT; const toast = (t, ms = 2400) => { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, ms); };

/* ---------- formatting ---------- */
function fmtTime(t, withDate) {
  if (!isFinite(t)) return '—'; const d = new Date(E.toMs(t) + (S.loc.tz ? 0 : S.loc.lon * 240000));
  try { return new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: S.loc.tz || 'UTC', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, withDate ? { day: '2-digit', month: '2-digit' } : {})).format(d); }
  catch (e) { return d.toISOString().slice(11, 16) + ' UT'; }
}
const pct = p => p < .001 ? '<0.1%' : (100 * p).toFixed(p < .1 ? 1 : 0) + '%';
const html = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fx = (x, n = 2) => Number.isFinite(x) ? x.toFixed(n) : '—';

const zoneLabel = () => S.loc.tz || 'الزمن الشمسي المتوسط (خط الطول)';
const analyse = (date = S.date, loc = S.loc) => E.evening(date, loc.lat, loc.lon, {timeZone:loc.tz || undefined, apparent:true});

/* ---------- shared controls ---------- */
function locOptions() {
  const o = (v, n) => `<option value="${v}">${html(n)}</option>`;
  return o('cur', S.loc.name) + o('gps', '⌖ موقعي') + o('man', '✎ إحداثيات') +
    `<optgroup label="مدن">${CITIES.map((c, i) => o('c' + i, c[0])).join('')}</optgroup><optgroup label="عواصم">${SN_CAPITALS.map((c, i) => o('k' + i, c[1] + ' — ' + c[0])).join('')}</optgroup>`;
}
function controls(host, map) {
  $(host).innerHTML = `<div class="card"><div class="row2"><label class="field"><span>الموقع</span><select class="loc"></select></label><label class="field datef"><span>التاريخ</span><b></b><input class="date" type="date" min="2008-02-01" max="2050-11-30" aria-label="التاريخ"></label></div>
    <div class="manual row2" hidden><input class="plain mlat" type="number" step="any" placeholder="خط العرض" aria-label="خط العرض"><input class="plain mlon" type="number" step="any" placeholder="خط الطول" aria-label="خط الطول"></div>
    <div class="datebar"><button data-day="-1">السابق</button><button data-today>اليوم</button><button data-newmoon>● الهلال القادم</button><button data-day="1">التالي</button></div>
    ${map ? `<div class="seg" data-seg="step"><button data-v="4">سريع</button><button data-v="2">دقيق</button><button data-v="1">فائق</button></div>
    <div class="switches"><label class="switch"><input type="checkbox" data-sw="sup">خارج البيانات</label><label class="switch"><input type="checkbox" data-sw="dan">حد دانجون</label></div>
    <button class="go">احسب الخريطة</button><div class="progress"><i></i></div>` : ''}</div>`;
}
function syncControls() {
  $$('.loc').forEach(s => { s.innerHTML = locOptions(); s.value = 'cur'; });
  $$('input.date').forEach(i => i.value = S.date); $('date2').value = S.date2;
  $$('.datef').forEach(f => f.querySelector('b').textContent = dateText(f.querySelector('input').value));
  notice();
  $$('[data-seg] button').forEach(b => b.setAttribute('aria-pressed', String(S[b.parentNode.dataset.seg]) === b.dataset.v));
  $$('[data-sw]').forEach(c => c.checked = S[c.dataset.sw]);
}
const ACTIONS = {};
function setLoc(name, lat, lon, tz) { S.loc = { name, lat, lon, tz }; save(); syncControls(); }
function setDate(d) { S.date = d; S.date2 = inRange(addDays(d, 1)) ? addDays(d, 1) : d; followToday = d === today(); cancelJob(); syncControls(); refresh(); }
const ageDays = (date, lon = 0) => { const t = E.fromMs(Date.parse(date + 'T18:00:00Z') - lon * 240000); return (t - E.conjunction(t)) / 86400; };
/* a map is meaningful only from the conjunction evening to the following few evenings */
const mappable = date => { const a = ageDays(date); return a > -1.25 && a < 4.5; };
/* tells the user when the chosen evening is not a new-crescent evening */
function notice() {
  let show = false, text = '';
  if (!['home', 'lab', 'about', ''].includes(S.page)) try {
    show = ['map', 'globe', 'report'].includes(S.page) ? !mappable(S.date) : ageDays(S.date, S.loc.lon) < -.5 || ageDays(S.date, S.loc.lon) > 4; if (show) { const n = nextNewMoonEvening(addDays(S.date, -1)); text = n; }
  } catch (e) {}
  $('notice').hidden = !show; if (!show) return;
  $('notice').querySelector('span').textContent = `${S.date === today() ? 'اليوم' : 'هذا التاريخ'} ليس موعد تحرّي هلال جديد`;
  $('notice').querySelector('button').textContent = `انتقل إلى ${dateText(text, { year: undefined })}`;
}
const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
document.addEventListener('change', e => {
  const t = e.target;
  if (t.classList.contains('loc')) {
    const v = t.value, card = t.closest('.card');
    if (v === 'man') { const m = card.querySelector('.manual'); m.hidden = false; m.querySelector('.mlat').value = S.loc.lat; m.querySelector('.mlon').value = S.loc.lon; return; }
    if (v === 'gps') return gps();
    const c = v[0] === 'c' ? CITIES[+v.slice(1)] : null, k = v[0] === 'k' ? SN_CAPITALS[+v.slice(1)] : null;
    if (c) setLoc(c[0], c[1], c[2], c[3]); else if (k) setLoc(k[1], k[2], k[3], k[4]);
    card.querySelector('.manual').hidden = true; refresh();
  } else if (t.classList.contains('mlat') || t.classList.contains('mlon')) {
    const m = t.closest('.manual'), a = m.querySelector('.mlat').value.trim(), b = m.querySelector('.mlon').value.trim(), lat = Number(a), lon = Number(b);
    if (a === '' || b === '' || !(Math.abs(lat) <= 89.9) || !(Math.abs(lon) <= 180)) return toast('إحداثيات غير صالحة');
    setLoc(`\u2066${lat.toFixed(2)}, ${lon.toFixed(2)}\u2069`, lat, lon, null); refresh();
  } else if (t.classList.contains('date')) { if (t.value && inRange(t.value)) setDate(t.value); else { toast('التاريخ خارج 2008–2050'); syncControls(); } }
  else if (t.id === 'date2') { if (t.value && inRange(t.value)) { S.date2 = t.value; syncControls(); refresh(); } else syncControls(); }
  else if (t.dataset.sw) { S[t.dataset.sw] = t.checked; save(); syncControls(); paint(); }
});
document.addEventListener('click', e => { const i = e.target.closest && e.target.closest('.datef input'); if (i && i.showPicker) try { i.showPicker(); } catch (x) {} });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.page==='globe' && G.spin && !spinning) spinLoop(); if (!document.hidden && followToday && inRange(today()) && S.date !== today()) setDate(today()); });
function gps() {
  if (!navigator.geolocation) return toast('تحديد الموقع غير مدعوم'); toast('جارٍ تحديد الموقع…', 15000);
  navigator.geolocation.getCurrentPosition(p => { setLoc('موقعي', +p.coords.latitude.toFixed(5), +p.coords.longitude.toFixed(5), deviceZone()); toast('تم تحديد الموقع'); refresh(); },
    () => { toast('تعذر تحديد الموقع'); syncControls(); }, { enableHighAccuracy: true, timeout: 20000 });
}

/* ---------- map grid ---------- */
const POLAR = ['NO_SUNSET', 'NO_NEXT_SUNRISE', 'NO_MOONSET_BEFORE_SUNRISE'];
const LAT = 80, W = 1872, H = 832, flat = document.createElement('canvas'); flat.width = W; flat.height = H;
const load = src => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = src; });
let base, texBase, grid = null, job = 0, tex = null, texDirty = true;
const ready = Promise.all([load(SN_MAP), load(SN_GLOBE)]).then(([a, b]) => { base = a; texBase = b; if (!paint()) drawBase(); });
function drawBase() { flat.getContext('2d').drawImage(base, 0, 0, W, H); texDirty = true; show2d(); drawGlobe(); }
const bars = () => $$('.progress i'), busy = on => { $$('.go').forEach(b => { if (b.closest('.progress, #peek')) return; if (b.closest('#mapControls, #globeControls')) { b.disabled = on; b.textContent = on ? 'جارٍ الحساب…' : 'احسب الخريطة'; } }); bars().forEach(i => { i.parentNode.style.visibility = on ? 'visible' : 'hidden'; if (!on) i.style.width = '0'; }); };
let mapWorker = null, cancelWorker = null;
function cancelJob() { job++; if (cancelWorker) cancelWorker(); busy(false); delete document.body.dataset.ready; }
async function computeGrid() {
  if (typeof Worker === 'function' && location.protocol !== 'file:' && !document.body.dataset.inlinePreview) {
    const id=++job; busy(true);
    try { return await new Promise((resolve,reject)=>{
      const w=new Worker('grid-worker.js'); mapWorker=w;
      const finish=()=>{w.terminate(); mapWorker=null; cancelWorker=null; busy(false);};
      cancelWorker=()=>{finish();resolve(null);};
      w.onmessage=({data:m})=>{if(id!==job){finish();resolve(null);return;} if(m.progress!==undefined){bars().forEach(b=>b.style.width=m.progress+'%');return;} finish(); if(m.error) reject(new Error(m.error)); else resolve(m.grid);};
      w.onerror=e=>{finish();reject(new Error(e.message||'Worker failed'));};
      w.postMessage({date:S.date,step:S.step});
    }); } catch(e) { console.warn('Grid worker unavailable; cooperative fallback',e); }
  }
  const id = ++job, step = S.step, date = S.date, nx = 360 / step + 1, ny = 2 * LAT / step + 1, cells = new Array(nx * ny);
  const tconj = E.conjunction(E.fromMs(Date.parse(date + 'T12:00:00Z'))), f = E.evening;
  let last = performance.now(); busy(true);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    cells[j * nx + i] = f(date, LAT - j * step, -180 + i * step, { tol: .002, tconj });
    if (performance.now() - last > 12) { bars().forEach(b => b.style.width = (100 * (j * nx + i) / cells.length) + '%'); await new Promise(r => setTimeout(r)); last = performance.now(); if (id !== job) return null; }
  }
  busy(false);
  return { date, step, nx, ny, cells, tconj };
}
const gridFits = () => !!grid && grid.date === S.date && grid.step === S.step;
const messages = () => { const text = mappable(S.date) ? 'اضغط «احسب الخريطة»' : 'لا هلال جديد في هذا التاريخ'; $$('.mapmsg').forEach(m => { m.hidden = gridFits(); m.textContent = text; }); };
/* draws the current grid; false when a new grid is needed */
function paint() {
  legend(); messages();
  if (!base) return false;
  if (!gridFits()) { drawBase(); return false; }
  const { nx, ny, cells } = grid, nm = ZONES.length, F = Array.from({ length: nm + 6 }, () => new Float32Array(nx * ny));
  cells.forEach((g, k) => {
    const ok = g.status === 'PASS', pre = ok && g.beforeConjunction, old = ok && !pre && g.notCrescent, m = shown(g) ? margins(g) : null, polar = POLAR.includes(g.status);
    for (let z = 0; z < nm; z++) F[z][k] = m ? Math.max(-1, Math.min(1, m[z])) : NaN;
    F[nm][k] = ok ? Math.min(3, g.moonAltSunset) : g.status === 'MOON_BELOW_AT_SUNSET' ? Math.max(-3, g.moonAltSunset) : polar ? 1 : -3; F[nm + 1][k] = pre ? 1 : 0;
    F[nm + 4][k] = polar ? 1 : 0; F[nm + 5][k] = old ? 1 : 0;
    F[nm + 2][k] = shown(g) && g.support === false ? 1 : 0; F[nm + 3][k] = shown(g) && g.arcl < 6.4 ? 1 : 0;
  });
  for (let z = 0; z < nm; z++) { // extend margins into gated cells (display only) for smooth contours
    for (let pass = 0; pass < 2; pass++) { const src = F[z].slice();
      for (let k = 0; k < src.length; k++) if (Number.isNaN(src[k])) { const i = k % nx; let s = 0, n = 0;
        for (const q of [i > 0 ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) if (q >= 0 && q < src.length && !Number.isNaN(src[q])) { s += src[q]; n++; }
        if (n) F[z][k] = s / n; } }
    F[z].forEach((v, k) => { if (Number.isNaN(v)) F[z][k] = -1; });
  }
  const cls = new Int8Array(W * H), img = new ImageData(W, H), sup = new Uint8Array(W * H), dan = new Uint8Array(W * H), sSup = S.sup;
  for (let y = 0; y < H; y++) { const fy = (y + .5) / H * (ny - 1), j = Math.min(ny - 2, fy | 0), v = fy - j;
    for (let x = 0; x < W; x++) { const q = (x + .5) / W * (nx - 1), i = Math.min(nx - 2, q | 0), u = q - i, k = j * nx + i, p = y * W + x;
      const at = f => (f[k] * (1 - u) + f[k + 1] * u) * (1 - v) + (f[k + nx] * (1 - u) + f[k + nx + 1] * u) * v;
      let c = 0; if (at(F[nm + 4]) > .5) c = -3; else if (at(F[nm]) <= 0) c = -1; else if (at(F[nm + 1]) > .5) c = -2; else if (at(F[nm + 5]) > .5) c = -4; else for (let z = 0; z < nm; z++) if (at(F[z]) >= 0) c = z + 1;
      cls[p] = c; if (c >= 0) { if (sSup) sup[p] = at(F[nm + 2]) > .5; if (S.dan) dan[p] = at(F[nm + 3]) > .5; } } }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = y * W + x, c = cls[p];
    let col = c === -1 ? COL.NONE : c === -2 ? COL.PRE : c === -3 ? COL.POLAR : c === -4 ? COL.OLD : c === 0 ? COL.E : COL[ZONES[c - 1]], a = 188;
    if (sup[p] && (x + y) % 12 < 3) { col = [15, 15, 35]; a = 150; }
    if (dan[p] && (x - y + 10000) % 12 < 2) { col = [255, 255, 255]; a = 200; }
    if (c >= 0 && ((x + 1 < W && cls[p + 1] >= 0 && cls[p + 1] !== c) || (y + 1 < H && cls[p + W] >= 0 && cls[p + W] !== c))) { col = [255, 255, 255]; a = 235; }
    img.data.set([col[0], col[1], col[2], a], p * 4); }
  const layer = document.createElement('canvas'); layer.width = W; layer.height = H; layer.getContext('2d').putImageData(img, 0, 0);
  const f = flat.getContext('2d'); f.drawImage(base, 0, 0, W, H); f.drawImage(layer, 0, 0);
  f.globalAlpha = .42; f.globalCompositeOperation = 'multiply'; f.drawImage(base, 0, 0, W, H); f.globalAlpha = 1; f.globalCompositeOperation = 'source-over';
  grid.layer = layer; grid.cls = cls; legend(); texDirty = true; show2d(); drawGlobe(); return true;
}
/* zone colours always; the other entries only when the drawn map contains them */
function legendItems() {
  const has = c => gridFits() && !!grid.cls && grid.cls.includes(c);
  return ['A', 'B', 'C', 'D', 'E'].map(z => [z, COL[z], LABEL[z]]).concat(
    has(-1) ? [['', COL.NONE, 'القمر يغرب قبل الشمس']] : [], has(-2) ? [['', COL.PRE, 'قبل الاقتران']] : [], has(-4) ? [['', COL.OLD, 'ليس هلال بداية شهر']] : [],
    has(-3) ? [['', COL.POLAR, 'لا غروب أو لا مكث قابل للحساب']] : [], S.sup ? [['', [15, 15, 35], 'تخطيط داكن: خارج البيانات']] : [], S.dan ? [['', [255, 255, 255], 'تخطيط أبيض: دون دانجون']] : []);
}
function legend() { const h = legendItems().map(([z, c, n]) => `<span><i style="background:${rgb(c)}"></i>${z ? z + ' ' : ''}${n}</span>`).join(''); $('legend').innerHTML = h; $('legend3').innerHTML = h; }
function exportCanvas(src) { // self-describing image: title and legend are part of the saved copy
  const w = src.width, fs = Math.max(15, Math.min(48, w / 40)), ls = Math.max(13, Math.min(36, w / 52)), rh = ls * 1.7, top = fs * 2, m = document.createElement('canvas').getContext('2d'); m.font = `bold ${ls}px sans-serif`;
  const rows = [[]]; let used = 14; for (const it of legendItems()) { const t = (it[0] ? it[0] + ' ' : '') + it[2], tw = m.measureText(t).width + ls * 2.4; if (used + tw > w && rows[rows.length - 1].length) { rows.push([]); used = 14; } rows[rows.length - 1].push([t, it[1], tw]); used += tw; }
  const c = document.createElement('canvas'); c.width = w; c.height = Math.ceil(src.height + top + rows.length * rh + 12); const f = c.getContext('2d');
  f.fillStyle = '#07111f'; f.fillRect(0, 0, c.width, c.height); f.drawImage(src, 0, top);
  f.direction = 'rtl'; f.textAlign = 'right'; f.fillStyle = '#ffe7a6'; f.font = `bold ${fs}px sans-serif`; f.fillText(`أطلس الشارقة الذكي · \u2067معيار ${NAME}\u2069 · \u2066${S.date}\u2069 · شمسي متوسط · بحثي`, w - 14, top - fs * .55);
  f.font = `bold ${ls}px sans-serif`; rows.forEach((row, r) => { let x = w - 14; const y = src.height + top + 4 + r * rh + ls; for (const [t, col, tw] of row) { f.fillStyle = rgb(col); f.fillRect(x - ls, y - ls * .85, ls, ls); f.fillStyle = '#fff'; f.fillText(t, x - ls * 1.35, y); x -= tw; } });
  return c;
}
/* nothing is computed unless the user asked for it */
function needMap() { if (gridFits() && base) return paint(); toast(mappable(S.date) ? 'احسب الخريطة أولاً' : 'لا هلال جديد في هذا التاريخ'); if (S.page !== 'map' && S.page !== 'globe') go('map'); return false; }

/* ---------- gestures ---------- */
function gesture(el, onMove, onTap, onPinch) {
  const pointers = new Map(); let moved = 0;
  el.onpointerdown = e => { if (e.target.tagName === 'BUTTON') return; if (!pointers.size) moved = 0; else moved = 99; pointers.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); };
  el.onpointermove = e => { const p = pointers.get(e.pointerId); if (!p) return; const q = [e.clientX, e.clientY];
    if (pointers.size === 2) { const o = [...pointers.entries()].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(q[0] - o[0], q[1] - o[1]); if (d0 > 0) onPinch(d1 / d0, (q[0] + o[0]) / 2, (q[1] + o[1]) / 2); }
    else { moved += Math.hypot(q[0] - p[0], q[1] - p[1]); onMove(q[0] - p[0], q[1] - p[1]); }
    pointers.set(e.pointerId, q); };
  el.onpointerup = e => { if (pointers.delete(e.pointerId) && !pointers.size && moved < 8) onTap(e); };
  el.onpointercancel = e => pointers.delete(e.pointerId);
  return () => pointers.size > 0;
}

/* ---------- 2D view ---------- */
const view = { s: 1, x: 0, y: 0 };
const fill = () => Math.max(1, $('mapwrap').clientHeight / $('map').clientHeight || 1);
function applyView() { const w = $('mapwrap').clientWidth, wh = $('mapwrap').clientHeight, h = $('map').clientHeight; view.s = Math.max(1, Math.min(8, view.s)); view.x = Math.min(0, Math.max(w - w * view.s, view.x)); const mh = h * view.s; view.y = mh <= wh ? (wh - mh) / 2 : Math.min(0, Math.max(wh - mh, view.y)); $('map').style.transform = `translate(${view.x}px,${view.y}px) scale(${view.s})`; $('mapwrap').style.touchAction = view.s > fill() + .01 ? 'none' : 'pan-y'; }
/* fills the frame, centred on the chosen location */
function homeView() { if (!$('map').clientHeight) return; const w = $('mapwrap').clientWidth; view.s = fill(); view.x = w / 2 - (S.loc.lon + 180) / 360 * w * view.s; view.y = 0; applyView(); }
function zoomAt(k, cx, cy) { const s = Math.max(1, Math.min(8, view.s * k)), r = s / view.s; view.x = cx - (cx - view.x) * r; view.y = cy - (cy - view.y) * r; view.s = s; applyView(); }
function dot(c, x, y, k = 1) { c.beginPath(); c.arc(x, y, 11 * k, 0, 7); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.arc(x, y, 6.5 * k, 0, 7); c.fillStyle = '#1b6dff'; c.fill(); }
function show2d() { const c = $('map').getContext('2d'); c.drawImage(flat, 0, 0); if (Math.abs(S.loc.lat) <= LAT) dot(c, (S.loc.lon + 180) / 360 * W, (LAT - S.loc.lat) / (2 * LAT) * H); }
gesture($('mapwrap'), (dx, dy) => { view.x += dx; view.y += dy; applyView(); }, e => {
  const r = $('mapwrap').getBoundingClientRect(), x = (e.clientX - r.left - view.x) / view.s / $('map').clientWidth, y = (e.clientY - r.top - view.y) / view.s / $('map').clientHeight;
  pick(LAT - y * 2 * LAT, x * 360 - 180);
}, (k, cx, cy) => { const r = $('mapwrap').getBoundingClientRect(); zoomAt(k, cx - r.left, cy - r.top); });
function pick(lat, lon) {
  if (!(Math.abs(lat) <= LAT)) return toast('خارج نطاق الخريطة المحسوب ±80°'); lon = (((lon + 180) % 360) + 360) % 360 - 180;
  // Match global mean-solar map date; no guessed civil time zone.
  setLoc(`\u2066${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'} ${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'E' : 'W'}\u2069`, +lat.toFixed(4), +lon.toFixed(4), null);
  show2d(); drawGlobe();
  const g = analyse(), v = verdictOf(g);
  $('peekBody').innerHTML = `${verdictCard(v, NAME + ' · ' + S.loc.name)}${shown(g) ? rings(g) : ''}<button class="go" data-go="point">التفاصيل</button>`; $('peek').hidden = false;
}

/* ---------- 3D globe ---------- */
const G = { yaw: S.loc.lon, pitch: 20, zoom: 1, spin: false }; let queued = false;
function buildTex() {
  const tw = 1440, th = 720, c = document.createElement('canvas'); c.width = tw; c.height = th; const f = c.getContext('2d');
  f.drawImage(texBase, 0, 0, tw, th);
  if (gridFits() && grid.layer) { f.globalAlpha = .85; f.drawImage(grid.layer, 0, th * (90 - LAT) / 180, tw, th * LAT / 90); f.globalAlpha = 1; const cap = th * (90 - LAT) / 180; f.fillStyle = 'rgb(112,128,152)'; f.fillRect(0, 0, tw, cap); f.fillRect(0, th - cap, tw, cap); }
  tex = f.getImageData(0, 0, tw, th).data; texDirty = false;
}
function drawGlobe() { if (S.page !== 'globe' || !texBase || queued) return; queued = true; requestAnimationFrame(() => { queued = false; renderGlobe(); }); }
function renderGlobe() {
  if (texDirty) buildTex();
  const cv = $('globe'), n = cv.width, c = cv.getContext('2d'), out = c.createImageData(n, n), d = out.data, r = Math.PI / 180, tw = 1440, th = 720;
  const cp = Math.cos(G.pitch * r), sp = Math.sin(G.pitch * r), R = .9 * G.zoom * n / 2, half = n / 2;
  for (let iy = 0; iy < n; iy++) for (let ix = 0; ix < n; ix++) {
    const x = (ix + .5 - half) / R, y = (half - iy - .5) / R, q = x * x + y * y, p = (iy * n + ix) * 4;
    if (q > 1) { if (q < 1.14) { const a = (1.14 - q) / .14; d[p] = 90; d[p + 1] = 170; d[p + 2] = 255; d[p + 3] = 150 * a * a; } continue; }
    const z = Math.sqrt(1 - q), lat = Math.asin(Math.max(-1, Math.min(1, y * cp + z * sp))) / r, lon = G.yaw + Math.atan2(x, z * cp - y * sp) / r;
    const tx = (((lon + 180) % 360 + 360) % 360) / 360 * tw | 0, ty = Math.max(0, Math.min(th - 1, (90 - lat) / 180 * th | 0)), s = (ty * tw + tx) * 4;
    const sh = .45 + .55 * Math.pow(z, .65), rim = Math.pow(1 - z, 3) * 120;
    d[p] = tex[s] * sh + rim * .4; d[p + 1] = tex[s + 1] * sh + rim * .7; d[p + 2] = tex[s + 2] * sh + rim; d[p + 3] = 255;
  }
  c.putImageData(out, 0, 0);
  const la = S.loc.lat * r, dl = (S.loc.lon - G.yaw) * r;
  if (Math.sin(la) * sp + Math.cos(la) * Math.cos(dl) * cp > 0) dot(c, half + R * Math.cos(la) * Math.sin(dl), half - R * (Math.sin(la) * cp - Math.cos(la) * Math.cos(dl) * sp), .85);
}
const globeBusy = gesture($('globe'), (dx, dy) => { G.yaw -= dx * .35 / G.zoom; G.pitch = Math.max(-88, Math.min(88, G.pitch + dy * .35 / G.zoom)); drawGlobe(); }, e => {
  const b = $('globe').getBoundingClientRect(), n = b.width, R = .9 * G.zoom * n / 2, x = (e.clientX - b.left - n / 2) / R, y = (n / 2 - e.clientY + b.top) / R, q = x * x + y * y; if (q > 1) return;
  const r = Math.PI / 180, z = Math.sqrt(1 - q), cp = Math.cos(G.pitch * r), sp = Math.sin(G.pitch * r);
  pick(Math.asin(y * cp + z * sp) / r, G.yaw + Math.atan2(x, z * cp - y * sp) / r);
}, k => { G.zoom = Math.max(.7, Math.min(2.5, G.zoom * k)); drawGlobe(); });
let spinning = false, spinTime = performance.now();
function spinLoop() { if (!G.spin || S.page !== 'globe' || document.hidden) { spinning = false; return; } if (!spinning) spinTime=performance.now(); spinning = true; if (!globeBusy() && texBase) { const now=performance.now(); G.yaw=(G.yaw+Math.min(100,now-spinTime)*.036)%360; spinTime=now; renderGlobe(); } requestAnimationFrame(spinLoop); }

/* ---------- result widgets ---------- */
const verdictCard = (v, sub, extra = '') => `<div class="verdict" style="--c:${rgb(v.c)}"><div class="letter">${v.z}</div><div><small>${html(sub)}</small><b>${v.t}</b>${extra}</div></div>`;
const ring = (p, label, color) => { const C = 2 * Math.PI * 45; return `<div class="ring"><svg viewBox="0 0 112 112" role="img" aria-label="${label} ${html(pct(p))}"><circle cx="56" cy="56" r="45" stroke="#1d3354"/><circle cx="56" cy="56" r="45" stroke="${color}" stroke-dasharray="${(C * p).toFixed(1)} ${C}" transform="rotate(-90 56 56)" opacity="${p > .004 ? 1 : 0}"/><text x="56" y="64" text-anchor="middle" direction="ltr">${html(pct(p))}</text></svg><span>${label}</span></div>`; };
const rings = g => `<div class="rings">${ring(g.pAny, 'بالأداة أو العين', '#35a8ff')}${ring(g.pEye, 'بالعين المجردة', '#30d158')}</div>`;
const stat = (v, n) => `<div class="stat"><b>${v}</b><span>${n}</span></div>`;
const item = (n, v) => `<div class="item"><b>${n}</b><time>${html(v)}</time></div>`;
function skyDiagram(g) { // moon relative to the sun at best time; looking west, north to the right
  const w = 360, h = 220, hor = 165, k = Math.min(8, 120 / Math.max(12, g.moonAlt + 3)), mx = Math.max(40, Math.min(320, 180 - g.daz * k)), my = hor - g.moonAlt * k, sy = Math.min(hor - g.sunAlt * k, h - 30);
  const ang = Math.atan2(sy - my, 180 - mx) * 180 / Math.PI;
  return `<svg class="sky" viewBox="0 0 ${w} ${h}" role="img" aria-label="موضع الهلال بالنسبة للشمس"><defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1740"/><stop offset=".55" stop-color="#3b3f7d"/><stop offset=".82" stop-color="#e8794a"/><stop offset="1" stop-color="#ffd27a"/></linearGradient></defs>
  <rect width="${w}" height="${hor}" fill="url(#dusk)" stroke="none"/><path d="M0 ${hor}q45-7 90 0t90 0 90 0 90 0V${h}H0z" fill="#070d18" stroke="none"/><circle cx="180" cy="${sy}" r="12" fill="#ffb12e" opacity=".75" stroke="none"/>
  <line x1="${mx}" y1="${my}" x2="${mx}" y2="${hor}" stroke="#fff" stroke-dasharray="3 5" stroke-width="1" opacity=".6"/>
  <g transform="translate(${mx} ${my}) rotate(${ang})"><circle r="14" fill="#ffffff1c" stroke="none"/><path d="M0-14A14 14 0 0 1 0 14 A${Math.max(.001,14*Math.abs(1-2*g.illum/100))} 14 0 0 ${g.illum <= 50 ? 0 : 1} 0 -14Z" fill="#fff8de" stroke="none"/></g>
  <text x="${mx}" y="${Math.max(16, my - 22)}" text-anchor="middle">${fx(g.moonAlt, 1)}°</text><text x="180" y="${h - 8}" text-anchor="middle">W</text></svg>`;
}

ACTIONS.point = () => {
  const g = analyse(), v = verdictOf(g), pass = g.status === 'PASS', ok = shown(g);
  const warns = ok ? (g.danjon ? '<span class="warn">دون حد دانجون</span>' : '') + (g.support === false ? '<span class="warn">خارج بيانات التدريب</span>' : '') + (g.sunsetBeforeConjunction ? '<span class="warn">الغروب قبل الاقتران؛ التصنيف عند أفضل وقت</span>' : '') : '';
  $('pointOut').innerHTML = verdictCard(v, NAME + ' · ' + S.loc.name, warns) + (ok ? rings(g) : '') +
    (pass ? `<div class="card flush">${skyDiagram(g)}</div><div class="stats">${stat(fx(g.arcv) + '°', 'قوس الرؤية')}${stat(fx(g.w, 3) + '′', 'عرض الهلال')}${stat(fx(g.arcl) + '°', 'الاستطالة')}${stat(fx(g.lag, 0) + ' min', 'المكث')}${stat(fx(g.ageHours, 1) + ' h', 'العمر')}${stat(fx(g.daz, 1) + '°', 'فرق السمت')}</div>` : '') +
    `<div class="list">${item('الاقتران', fmtTime(g.tconj, true))}${item('غروب الشمس الهندسي', fmtTime(g.sunset, true)) + item('الغروب الظاهري التقريبي', fmtTime(g.apparentSunset, true))}${pass ? item('أفضل وقت', fmtTime(g.tb)) + item('غروب القمر', fmtTime(g.moonset)) : ''}${item('الإحداثيات', S.loc.lat.toFixed(3) + ', ' + S.loc.lon.toFixed(3))}${item('المنطقة الزمنية', zoneLabel())}</div>`;
};

/* ---------- countries ---------- */
let filter = '', countryJob = 0; const cache = new Map();
ACTIONS.countries = async () => {
  const id = ++countryJob, date = S.date;
  if (!cache.has(date)) {
    $('countryList').innerHTML = '<div class="item"><small>جارٍ الحساب…</small></div>';
    const out = []; let last = performance.now();
    for (const c of SN_CAPITALS) { const g=E.evening(date,c[2],c[3],{timeZone:c[4],tol:.002}); out.push({...verdictOf(g), outside:shown(g)&&g.support===false}); if (performance.now() - last > 12) { await new Promise(r => setTimeout(r)); last = performance.now(); if (id !== countryJob) return; } }
    cache.set(date, out);
  }
  renderCountries();
};
function renderCountries() {
  const res = cache.get(S.date); if (!res) return;
  const norm = s => s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase().trim(), q = norm($('search').value);
  $('classFilter').innerHTML = ['', 'A', 'B', 'C', 'D', 'E', '—'].map(z => `<button data-f="${z}" aria-pressed="${filter === z}">${z || 'الكل'} <small>${z ? res.filter(v => v.z === z).length : res.length}</small></button>`).join('');
  const rows = SN_CAPITALS.map((c, i) => [c, i, res[i]]).filter(([c, , v]) => (!filter || v.z === filter) && (!q || norm(c[0] + ' ' + c[1]).includes(q)));
  $('countryList').innerHTML = rows.map(([c, i, v]) => `<button class="item" data-cap="${i}"><div><b>${html(c[0])}</b><small>${html(c[1])} · ${v.t}${v.outside ? ' · خارج البيانات' : ''}</small></div><span class="tag" style="--c:${rgb(v.c)}">${v.z}</span></button>`).join('') || '<div class="item"><small>لا توجد نتائج</small></div>';
}
$('search').oninput = renderCountries;

/* ---------- compare two evenings ---------- */
ACTIONS.compare = () => {
  const a = analyse(S.date), b = analyse(S.date2);
  const row = (n, f, d = 2) => { const x = f(a), y = f(b), df = y - x; return `<tr><td>${n}</td><td class="val">${fx(x, d)}</td><td class="val">${fx(y, d)}</td><td class="val ${df > 0 ? 'up' : df < 0 ? 'down' : ''}">${Number.isFinite(df) ? (df > 0 ? '+' : '') + df.toFixed(d) : '—'}</td></tr>`; };
  const P = (g, k) => shown(g) ? 100 * g[k] : NaN;
  $('compareOut').innerHTML = `<div class="rings">${[[S.date, a], [S.date2, b]].map(([d, g]) => { const v = verdictOf(g); return `<div class="ring"><span dir="ltr">${d}</span><div class="letter" style="--c:${rgb(v.c)};margin:8px auto">${v.z}</div><span>${v.t}${shown(g)&&g.support===false?' · خارج البيانات':''}</span></div>`; }).join('')}</div>
  <div class="card"><table><thead><tr><th></th><th dir="ltr">${S.date.slice(5)}</th><th dir="ltr">${S.date2.slice(5)}</th><th>الفرق</th></tr></thead><tbody>
  ${row('أي رؤية %', g => P(g, 'pAny'), 1)}${row('العين %', g => P(g, 'pEye'), 1)}${row('قوس الرؤية °', g => g.arcv)}${row('العرض ′', g => g.w, 3)}${row('الاستطالة °', g => g.arcl)}${row('المكث (د)', g => g.lag, 0)}${row('العمر (سا)', g => g.ageHours, 1)}</tbody></table></div>`;
};

/* ---------- sunset line: altitudes against time ---------- */
let sun = null;
ACTIONS.sunline = () => {
  const g = analyse();
  if (!Number.isFinite(g.sunset)) { $('sunOut').innerHTML = verdictCard(verdictOf(g), S.loc.name); return; }
  const s = E.site(S.loc.lat, S.loc.lon), t0 = g.sunset - 1800, t1 = Math.max(Number.isFinite(g.moonset) ? g.moonset + 900 : 0, g.sunset + 3600);
  const pts = Array.from({ length: 61 }, (_, i) => { const t = t0 + (t1 - t0) * i / 60; return [t, E.body(t, 'SUN', s).alt, E.body(t, 'MOON', s).alt]; });
  const lo = Math.floor(Math.min(...pts.map(p => Math.min(p[1], p[2]))) / 5) * 5, hi = Math.ceil(Math.max(...pts.map(p => Math.max(p[1], p[2]))) / 5) * 5;
  const X = t => 34 + (t - t0) / (t1 - t0) * 316, Y = a => 14 + (hi - a) / (hi - lo) * 192;
  const line = (i, c) => `<polyline points="${pts.map(p => X(p[0]).toFixed(1) + ',' + Y(p[i]).toFixed(1)).join(' ')}" stroke="${c}" stroke-width="3"/>`;
  let gl = ''; const dy = hi - lo > 40 ? 10 : 5; for (let a = lo; a <= hi; a += dy) gl += `<line x1="34" x2="350" y1="${Y(a)}" y2="${Y(a)}" stroke="${a === 0 ? '#ffffffaa' : '#ffffff18'}" stroke-width="1"/><text x="28" y="${Y(a) + 4}" text-anchor="end">${a}°</text>`;
  const marks = [[g.sunset, '#ffcf4d', 'غروب الشمس'], [g.tb, '#30d158', 'أفضل وقت'], [g.moonset, '#8ec5ff', 'غروب القمر']].filter(m => Number.isFinite(m[0]));
  $('sunOut').innerHTML = `<div class="card"><h4>${html(S.loc.name)}<small><span style="color:#ffcf4d">● الشمس</span> <span style="color:#8ec5ff">● القمر</span></small></h4>
  <svg class="chart" viewBox="0 0 360 232" role="img" aria-label="ارتفاع الشمس والقمر">${gl}${marks.map(m => `<line x1="${X(m[0])}" x2="${X(m[0])}" y1="14" y2="206" stroke="${m[1]}" stroke-dasharray="4 4" stroke-width="1.4"/>`).join('')}${line(1, '#ffcf4d')}${line(2, '#8ec5ff')}<line id="cur" y1="14" y2="206" stroke="#fff" stroke-width="1.5"/><text x="34" y="224">${fmtTime(t0)}</text><text x="350" y="224" text-anchor="end">${fmtTime(t1)}</text></svg>
  <input id="scrub" type="range" min="0" max="1000" aria-label="الزمن"></div><div class="stats" id="scrubOut"></div>
  <div class="list">${marks.map(m => item(`<span style="color:${m[1]}">●</span> ${m[2]}`, fmtTime(m[0]))).join('')}</div>`;
  sun = { s, t0, t1, X };
  $('scrub').value = Math.round(((Number.isFinite(g.tb) ? g.tb : g.sunset) - t0) / (t1 - t0) * 1000); $('scrub').oninput = scrub; scrub();
};
function scrub() { const t = sun.t0 + (sun.t1 - sun.t0) * $('scrub').value / 1000, a = E.body(t, 'SUN', sun.s).alt, m = E.body(t, 'MOON', sun.s).alt; $('cur').setAttribute('x1', sun.X(t)); $('cur').setAttribute('x2', sun.X(t)); $('scrubOut').innerHTML = stat(fmtTime(t), 'الوقت') + stat(a.toFixed(2) + '°', 'الشمس') + stat(m.toFixed(2) + '°', 'القمر'); }

/* ---------- lab ---------- */
function lab() {
  const A = +$('labA').value, w = +$('labW').value, r = E.r19(A, w), z = E.zoneR19(r), inside = E.inSupport(A, w);
  $('labAv').textContent = A.toFixed(1) + '°'; $('labWv').textContent = w.toFixed(3) + '′';
  const X = v => 34 + (v - .05) / 1.45 * 316, Y = a => 14 + (20 - a) / 20 * 192, v = E.R19.V;
  const curve = (f, c, dash = '') => `<polyline clip-path="url(#cl)" points="${Array.from({ length: 80 }, (_, i) => { const q = .05 + 1.45 * i / 79; return X(q).toFixed(1) + ',' + Y(f(q)).toFixed(1); }).join(' ')}" stroke="${c}" stroke-width="2.6" stroke-dasharray="${dash}"/>`;
  const border = k => q => { let lo = -10, hi = 40; for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2; if (margins({ arcv: m, w: q })[k] >= 0) hi = m; else lo = m; } return hi; };
  let gl = ''; for (let a = 0; a <= 20; a += 5) gl += `<line x1="34" x2="350" y1="${Y(a)}" y2="${Y(a)}" stroke="#ffffff18" stroke-width="1"/><text x="28" y="${Y(a) + 4}" text-anchor="end">${a}°</text>`;
  for (const q of [.2, .5, .8, 1.1, 1.4]) gl += `<text x="${X(q)}" y="224" text-anchor="middle">${q}′</text>`;
  $('labOut').innerHTML = verdictCard({ z, c: COL[z], t: LABEL[z] }, NAME, inside === false ? '<span class="warn">خارج بيانات التدريب</span>' : '') +
    `<div class="rings">${ring(r.pAny, 'بالأداة أو العين', '#35a8ff')}${ring(r.pEye, 'بالعين المجردة', '#30d158')}</div>
    <div class="card"><svg class="chart" viewBox="0 0 360 232" role="img" aria-label="حدود الرؤية"><clipPath id="cl"><rect x="34" y="14" width="316" height="192"/></clipPath>${gl}${ZONES.map((n, k) => curve(border(k), rgb(COL[n]))).join('')}<circle cx="${X(w)}" cy="${Y(A)}" r="7" fill="#fff" stroke="#1b6dff" stroke-width="3"/></svg>
    <div class="legend">${[...ZONES].reverse().map(n => `<span><i style="background:${rgb(COL[n])}"></i>حد ${n}</span>`).join('')}</div></div>`;
}
$('labA').oninput = $('labW').oninput = lab; ACTIONS.lab = lab;

/* ---------- report ---------- */
let reportJob = 0;
ACTIONS.report = async () => {
  const id = ++reportJob, g = analyse(), v = verdictOf(g), pass = g.status === 'PASS';
  const tr = (a, b) => `<tr><th>${a}</th><td dir="ltr">${html(b)}</td></tr>`;
  $('sheet').innerHTML = `<h3>تقرير رؤية الهلال — ${html(S.loc.name)}</h3><div>مساء <span dir="ltr">${S.date}</span> · <span dir="ltr">${S.loc.lat.toFixed(4)}, ${S.loc.lon.toFixed(4)}</span> · <span dir="ltr">${html(zoneLabel())}</span></div>
    <h4>النتيجة — معيار ${NAME}</h4><table><tr><th>الفئة</th><th>الوصف</th></tr><tr><td style="background:${rgb(v.c)};color:#fff;font-weight:800">${v.z}</td><td>${v.t}</td></tr></table>
    <h4>البيانات</h4><table>${tr('الاقتران', fmtTime(g.tconj, true))}${tr('غروب الشمس الهندسي', fmtTime(g.sunset, true))}${tr('الغروب الظاهري التقريبي', fmtTime(g.apparentSunset, true))}${pass ? tr('أفضل وقت', fmtTime(g.tb)) + tr('غروب القمر', fmtTime(g.moonset)) + tr('المكث (دقيقة)', fx(g.lag, 1)) + tr('العمر (ساعة)', fx(g.ageHours, 1)) + tr('ARCV °', fx(g.arcv, 3)) + tr('W ′', fx(g.w, 4)) + tr('ARCL °', fx(g.arcl, 3)) + (!shown(g) ? '' : tr('احتمال أي رؤية', pct(g.pAny)) + tr('احتمال الرؤية بالعين', pct(g.pEye))) : ''}</table>
    <p>R19 · v1.4 · DE440 float32 · UT1≈UTC · غروب هندسي · شبكة الخريطة ${S.step}° (تاريخ شمسي متوسط مستقل عن التاريخ المدني). ${g.support === false ? 'تحذير: خارج دعم التدريب.' : ''} ${g.sunsetBeforeConjunction && !g.beforeConjunction ? 'الغروب قبل الاقتران وأفضل وقت بعده.' : ''}</p><div id="repMap"></div><footer>إعداد وتطوير: الفيزيائي عمر الباز · أطلس الشارقة الذكي · نتائج بحثية لا تمثل جهة رسمية ولا تُعلن بها أوائل الأشهر · JPL DE440</footer>`;
  await ready; if (id !== reportJob || !$('repMap')) return;
  $('repMap').innerHTML = gridFits() && paint() ? `<h4>الخريطة</h4><img alt="خريطة الرؤية" src="${exportCanvas(flat).toDataURL('image/jpeg', .9)}">` : mappable(S.date) ? '<button class="repbtn" data-act="repmap">احسب خريطة التقرير</button>' : '';
};

/* ---------- saving ---------- */
function saveData(url, name, mime) {
  if (window.AndroidBridge) window.AndroidBridge.saveFile(url.split(',')[1], name, mime);
  else { const a = document.createElement('a'); a.href = url; a.download = name; a.click(); toast('تم تجهيز الملف'); }
}
function savePng2() { if (!needMap()) return; saveData(exportCanvas(flat).toDataURL('image/png'), `SharjahAtlas_2D_${S.date}.png`, 'image/png'); }
function savePng3() { if (!needMap()) return; texDirty = true; renderGlobe(); saveData(exportCanvas($('globe')).toDataURL('image/png'), `SharjahAtlas_3D_${S.date}.png`, 'image/png'); }
$('png2').onclick = savePng2; $('png3').onclick = savePng3;
const reportReady = () => !!$('sheet').querySelector('table') || (toast('انتظر اكتمال التقرير'), false);
const ACT = {
  png2: savePng2, png3: savePng3,
  repmap: async () => { const b = $('sheet').querySelector('.repbtn'); if (b) { b.disabled = true; b.textContent = 'جارٍ الحساب…'; } await runMap(); if (S.page === 'report') ACTIONS.report(); },
  pdf: () => { if (reportReady()) { if (window.AndroidBridge) window.AndroidBridge.printPage(); else window.print(); } },
  html: () => { if (!reportReady()) return;
    const body = $('sheet').cloneNode(true); body.querySelectorAll('button').forEach(b => b.remove());
    const doc = `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>تقرير الهلال ${S.date}</title><style>body{font-family:sans-serif;max-width:760px;margin:auto;padding:16px;line-height:1.7}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccd;padding:5px}img{width:100%}h3,h4{color:#0f3557}</style><body>${body.innerHTML}</body></html>`;
    saveData('data:text/html;base64,' + btoa(unescape(encodeURIComponent(doc))), `SharjahAtlas_${S.date}.html`, 'text/html'); }
};

/* ---------- router ---------- */
function refresh() { if (S.page === 'map' || S.page === 'globe') paint(); else if (ACTIONS[S.page]) ACTIONS[S.page](); }
function go(page, push = true) {
  if (!PAGES[page]) page = 'home';
  $('menu').hidden = true; $('peek').hidden = true;
  if (push && page !== S.page) history.pushState({ page }, '', '#' + page);
  S.page = page; $$('section[data-page]').forEach(s => s.hidden = s.dataset.page !== page);
  $('hero').hidden = page !== 'home'; $('bar').hidden = page === 'home'; $('barTitle').textContent = PAGES[page][0];
  $$('[data-tab]').forEach(b => b.dataset.tab === page ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  window.scrollTo(0, 0); syncControls();
  if (page === 'globe') { G.yaw = S.loc.lon; G.pitch = Math.max(-55, Math.min(55, S.loc.lat * .7)); texDirty = true; }
  if (page === 'map' || page === 'globe') { paint(); if (page === 'map') homeView(); if (page === 'globe' && G.spin && !spinning) spinLoop(); }
  else refresh();
}
async function runMap() {
  const t = performance.now(); delete document.body.dataset.ready;
  if (!mappable(S.date)) { toast('لا هلال جديد في هذا التاريخ، اختر «الهلال القادم»', 3500); return false; }
  try { const g = await computeGrid(); if (!g) return false; await ready; if (g.date!==S.date || g.step!==S.step) return false; grid = g; paint(); document.body.dataset.ready = '1'; toast(`${g.cells.length.toLocaleString('en')} نقطة · ${((performance.now() - t) / 1000).toFixed(1)} ث`, 1500); return true; }
  catch (e) { busy(false); toast(e.message); return false; }
}
document.addEventListener('click', e => {
  if (e.target.classList.contains('scrim')) { e.target.hidden = true; return; }
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.go) return go(d.go);
  if (b.id === 'menuBtn' || b.id === 'menuBtn2') $('menu').hidden = false;
  else if ('close' in d) $('menu').hidden = true;
  else if (d.day) { const n = addDays(S.date, +d.day); if (inRange(n)) setDate(n); }
  else if ('today' in d) { if (inRange(today())) setDate(today()); }
  else if ('newmoon' in d) { try { const n = nextNewMoonEvening(b.closest('#notice') ? addDays(S.date, -1) : S.date); if (inRange(n)) { setDate(n); toast('مساء ' + dateText(n)); } } catch (x) { toast(x.message); } }
  else if (b.parentNode.dataset.seg) { const k = b.parentNode.dataset.seg; S[k] = k === 'step' ? +d.v : d.v; cancelJob(); save(); syncControls(); paint(); }
  else if (b.classList.contains('go')) runMap();
  else if (d.zoom !== undefined) { if (+d.zoom === 0) { view.s = 1; applyView(); } else zoomAt(+d.zoom, $('mapwrap').clientWidth / 2, $('mapwrap').clientHeight / 2); }
  else if (d.gzoom) { G.zoom = Math.max(.7, Math.min(2.5, G.zoom * d.gzoom)); drawGlobe(); }
  else if (b.id === 'spin') { G.spin = !G.spin; b.setAttribute('aria-pressed', G.spin); if (G.spin && !spinning) spinLoop(); }
  else if (d.f !== undefined) { filter = d.f; renderCountries(); }
  else if (d.cap !== undefined) { const c = SN_CAPITALS[+d.cap]; setLoc(c[1], c[2], c[3], c[4]); go('point'); }
  else if (d.act) ACT[d.act]();
});
window.addEventListener('popstate', () => go(location.hash.slice(1) || 'home', false));
window.atlasGrid = () => grid; // read by tests/audit_map.js
/* Android back button: returns true when the page consumed it */
window.appBack = () => { if (!$('menu').hidden || !$('peek').hidden) { $('menu').hidden = $('peek').hidden = true; return true; } if (S.page !== 'home') { go('home'); return true; } return false; };

controls('mapControls', true); controls('globeControls', true); controls('pointControls'); controls('compareControls'); controls('sunControls');
go(location.hash.slice(1) || 'home', false);
})();
