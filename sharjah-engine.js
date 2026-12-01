/* SHARJAH NEXT engine: DE440 geometry (R17 contract) + frozen R19 model. RESEARCH ONLY. */
(function (G) {
'use strict';
const D2R = Math.PI / 180, R2D = 180 / Math.PI, AS2R = D2R / 3600, DAY = 86400;
const RE = 6378.137, FL = 1 / 298.257223563, RMOON = 1737.4;
const R19 = Object.freeze({
  V: Object.freeze([-1.1861093546026507, 0.3860279349710917, 1.601159195891838]),
  E: Object.freeze([-5.729154327161715, 0.8522298869270276, 1.725338426683964])
});
let EPH = null, BUF = null, SUP = null;

function init(ephem, support) {
  const bin = typeof atob === 'function' ? atob(ephem.b64) : Buffer.from(ephem.b64, 'base64').toString('binary');
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  BUF = new Float32Array(u.buffer); EPH = ephem; SUP = support || null;
}

/* ---------- time: engine epoch "t" = UTC seconds since 2000-01-01 12:00 UTC (UT1 taken equal to UTC) ---------- */
const T2000 = Date.UTC(2000, 0, 1, 12);
const LEAPS = [[Date.UTC(2006, 0, 1), 33], [Date.UTC(2009, 0, 1), 34], [Date.UTC(2012, 6, 1), 35], [Date.UTC(2015, 6, 1), 36], [Date.UTC(2017, 0, 1), 37]];
const fromMs = ms => (ms - T2000) / 1000;
const toMs = t => T2000 + t * 1000;
function dtai(t) { const ms = toMs(t); let v = 32; for (const [d, s] of LEAPS) if (ms >= d) v = s; return v; }
const toTDB = t => t + dtai(t) + 32.184;

/* ---------- ephemeris ---------- */
function cheb(seg, et, out) {
  let i = Math.floor((et - seg.init) / seg.intlen);
  if (i < 0 || i >= seg.n) throw new RangeError('التاريخ خارج مدى بيانات DE440 المضمّنة (' + EPH.years.join('–') + ')');
  const n = seg.ncoef, x = 2 * (et - seg.init - i * seg.intlen) / seg.intlen - 1, x2 = 2 * x;
  const base = seg.offset + i * n * 3;
  for (let c = 0; c < 3; c++) {           // Clenshaw
    let b1 = 0, b2 = 0; const o = base + c * n;
    for (let k = n - 1; k > 0; k--) { const b = x2 * b1 - b2 + BUF[o + k]; b2 = b1; b1 = b; }
    out[c] = x * b1 - b2 + BUF[o];
  }
  return out;
}
const _a = [0, 0, 0], _b = [0, 0, 0], _c = [0, 0, 0];
/* geocentric geometric vector, km, J2000/ICRF; et = TDB seconds */
function geo(name, et) {
  const S = EPH.segments;
  if (name === 'MOON') { cheb(S.moon, et, _a); cheb(S.earth, et, _b); return [_a[0] - _b[0], _a[1] - _b[1], _a[2] - _b[2]]; }
  cheb(S.sun, et, _a); cheb(S.emb, et, _b); cheb(S.earth, et, _c);
  return [_a[0] - _b[0] - _c[0], _a[1] - _b[1] - _c[1], _a[2] - _b[2] - _c[2]];
}

/* ---------- J2000 -> true equator of date -> Earth fixed ---------- */
// IAU 1980 nutation, leading terms: D M M' F Om | dpsi, dpsi_t, deps, deps_t (0.0001")
const NUT = [[0,0,0,0,1,-171996,-174.2,92025,8.9],[-2,0,0,2,2,-13187,-1.6,5736,-3.1],[0,0,0,2,2,-2274,-.2,977,-.5],[0,0,0,0,2,2062,.2,-895,.5],
 [0,1,0,0,0,1426,-3.4,54,-.1],[0,0,1,0,0,712,.1,-7,0],[-2,1,0,2,2,-517,1.2,224,-.6],[0,0,0,2,1,-386,-.4,200,0],[0,0,1,2,2,-301,0,129,-.1],
 [-2,-1,0,2,2,217,-.5,-95,.3],[-2,0,1,0,0,-158,0,0,0],[-2,0,0,2,1,129,.1,-70,0],[0,0,-1,2,2,123,0,-53,0],[2,0,0,0,0,63,0,0,0],[0,0,1,0,1,63,.1,-33,0],
 [2,0,-1,2,2,-59,0,26,0],[0,0,-1,0,1,-58,-.1,32,0],[0,0,1,2,1,-51,0,27,0],[-2,0,2,0,0,48,0,0,0],[0,0,-2,2,1,46,0,-24,0]];
function nutation(T) {
  const D = 297.85036 + 445267.11148 * T, M = 357.52772 + 35999.05034 * T, Mp = 134.96298 + 477198.867398 * T,
        F = 93.27191 + 483202.017538 * T, Om = 125.04452 - 1934.136261 * T;
  let p = 0, e = 0;
  for (const r of NUT) { const a = (r[0] * D + r[1] * M + r[2] * Mp + r[3] * F + r[4] * Om) * D2R; p += (r[5] + r[6] * T) * Math.sin(a); e += (r[7] + r[8] * T) * Math.cos(a); }
  const eps0 = (84381.406 - 46.836769 * T - 0.0001831 * T * T + 0.0020034 * T * T * T) * AS2R;
  return { dpsi: p * 1e-4 * AS2R, deps: e * 1e-4 * AS2R, eps0 };
}
const R1 = a => [1, 0, 0, 0, Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a)];
const R2 = a => [Math.cos(a), 0, -Math.sin(a), 0, 1, 0, Math.sin(a), 0, Math.cos(a)];
const R3 = a => [Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 1];
function mm(A, B) { const C = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[3 * i + j] = A[3 * i] * B[j] + A[3 * i + 1] * B[3 + j] + A[3 * i + 2] * B[6 + j]; return C; }
const mv = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
// precession+nutation vary slowly: cache per 0.05 day and interpolate linearly
const cache = new Map();
function npAt(i) {
  let v = cache.get(i);
  if (!v) {
    const T = i * 0.05 / 36525;
    const zeta = (2.650545 + T * (2306.083227 + T * (0.2988499 + T * (0.01801828 - T * 0.000005971)))) * AS2R;
    const z = (-2.650545 + T * (2306.077181 + T * (1.0927348 + T * (0.01826837 - T * 0.000028596)))) * AS2R;
    const th = T * (2004.191903 + T * (-0.4294934 + T * (-0.04182264 - T * 0.000007089))) * AS2R;
    const P = mm(R3(-z), mm(R2(th), R3(-zeta)));
    const n = nutation(T), N = mm(R1(-(n.eps0 + n.deps)), mm(R3(-n.dpsi), R1(n.eps0)));
    v = { m: mm(N, P), ee: n.dpsi * Math.cos(n.eps0), eps: n.eps0 + n.deps };
    if (cache.size > 4000) cache.clear();
    cache.set(i, v);
  }
  return v;
}
function orient(t) {
  const x = toTDB(t) / DAY / 0.05, i = Math.floor(x), f = x - i, a = npAt(i), b = npAt(i + 1);
  const m = a.m.map((q, k) => q + f * (b.m[k] - q));
  const du = t / DAY, T = toTDB(t) / DAY / 36525;
  const era = 2 * Math.PI * ((0.779057273264 + 0.00273781191135448 * du + (du % 1)) % 1);
  const gmst = era + (0.014506 + T * (4612.156534 + T * (1.3915817 - T * 0.00000044))) * AS2R;
  return mm(R3(gmst + a.ee + f * (b.ee - a.ee)), m);
}

/* ---------- observer ---------- */
function site(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) throw new RangeError("Invalid coordinates");
  const p = lat * D2R, l = lon * D2R, e2 = FL * (2 - FL), N = RE / Math.sqrt(1 - e2 * Math.sin(p) ** 2);
  return { lat, lon, xyz: [N * Math.cos(p) * Math.cos(l), N * Math.cos(p) * Math.sin(l), N * (1 - e2) * Math.sin(p)],
           up: [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)] };
}
const norm = v => Math.hypot(v[0], v[1], v[2]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const clamp = x => Math.max(-1, Math.min(1, x));
function body(t, name, s) {
  const r = mv(orient(t), geo(name, toTDB(t)));
  const v = [r[0] - s.xyz[0], r[1] - s.xyz[1], r[2] - s.xyz[2]], d = norm(v);
  return { alt: Math.asin(clamp(dot(v, s.up) / d)) * R2D, geoAlt: Math.asin(clamp(dot(r, s.up) / norm(r))) * R2D,
           u: [v[0] / d, v[1] / d, v[2] / d], v, r, range: d,
           az: (Math.atan2(-Math.sin(s.lon * D2R) * v[0] + Math.cos(s.lon * D2R) * v[1],
             -Math.sin(s.lat * D2R) * (Math.cos(s.lon * D2R) * v[0] + Math.sin(s.lon * D2R) * v[1]) + Math.cos(s.lat * D2R) * v[2]) * R2D + 360) % 360 };
}
function cross(fn, first, last, step, falling, tol) {
  let t = first, v = fn(t);
  while (t < last) {
    const nx = Math.min(t + step, last), q = fn(nx);
    if ((falling && v > 0 && q <= 0) || (!falling && v < 0 && q >= 0)) {
      let lo = t, hi = nx, flo = v, fhi = q, side = 0;
      for (let k = 0; k < 60 && hi - lo > tol; k++) {       // Illinois (safeguarded secant)
        let m = (lo * fhi - hi * flo) / (fhi - flo);
        if (!(m > lo && m < hi)) m = (lo + hi) / 2;
        const u = fn(m);
        if (Math.abs(u) < 1e-9) return m;
        if ((falling && u > 0) || (!falling && u < 0)) { lo = m; flo = u; if (side === -1) fhi /= 2; side = -1; }
        else { hi = m; fhi = u; if (side === 1) flo /= 2; side = 1; }
        if (Math.abs(u) < tol * 2e-3) return m;
      }
      return (lo + hi) / 2;
    }
    t = nx; v = q;
  }
  return NaN;
}

/* ---------- R19 ---------- */
const logistic = z => 1 / (1 + Math.exp(-z));
function r19(arcv, w) {
  if (!Number.isFinite(arcv) || Math.abs(arcv) > 180 || !Number.isFinite(w) || w <= 0) return { status: "INVALID_INPUT", pAny: NaN, pEye: NaN, V: NaN };
  const L = Math.log(w), sv = R19.V[0] + R19.V[1] * arcv + R19.V[2] * L, se = R19.E[0] + R19.E[1] * arcv + R19.E[2] * L;
  const pAny = logistic(sv), pEye = pAny * logistic(se);
  return { pAny, pEye, V: arcv - (-R19.V[0] / R19.V[1] - (R19.V[2] / R19.V[1]) * L) };
}
const zoneR19 = p => !p || !Number.isFinite(p.pAny) || !Number.isFinite(p.pEye) || p.pAny < 0 || p.pAny > 1 || p.pEye < 0 || p.pEye > p.pAny ? "INVALID_INPUT" : p.pEye >= 0.75 ? 'A' : p.pEye >= 0.5 ? 'B' : p.pAny >= 0.5 ? 'C' : p.pAny >= 0.1 ? 'D' : 'E';
function margins(arcv, w) {
  const p = r19(arcv, w);
  return [Math.log(p.pAny)-Math.log(.1), Math.log(p.pAny)-Math.log(.5), Math.log(p.pEye)-Math.log(.5), Math.log(p.pEye)-Math.log(.75)];
}
function inSupport(arcv, w) {
  if (!Number.isFinite(arcv) || !Number.isFinite(w) || w <= 0) return null;
  if (!SUP) return null;
  const L = Math.log(w), h = SUP.hull; let pos = false, neg = false;
  for (let i = 0; i < h.length; i++) {
    const a = h[i], b = h[(i + 1) % h.length], c = (b[0] - a[0]) * (L - a[1]) - (b[1] - a[1]) * (arcv - a[0]);
    if (c > 1e-12) pos = true; else if (c < -1e-12) neg = true;
  }
  if (pos && neg) return false;
  const x = (arcv - SUP.mean[0]) / SUP.std[0], y = (L - SUP.mean[1]) / SUP.std[1], lim = SUP.limit ** 2; let n = 0;
  for (const p of SUP.points) if ((p[0] - x) ** 2 + (p[1] - y) ** 2 <= lim && ++n >= SUP.k) return true;
  return false;
}

/* ---------- conjunction: apparent geocentric ecliptic longitudes equal ---------- */
function elongLon(t) {
  const et = toTDB(t), i = Math.floor(et / DAY / 0.05), o = npAt(i);
  const ecl = v => { const q = mv(R1(o.eps), mv(o.m, v)); return Math.atan2(q[1], q[0]); };
  let d = ecl(geo('MOON', et - 1.3)) - ecl(geo('SUN', et - 499.005));
  return Math.atan2(Math.sin(d), Math.cos(d));
}
/* conjunction nearest to time t */
function conjunction(t) {
  let g = t - elongLon(t) / (2 * Math.PI) * 29.530589 * DAY;
  for (let k = 0; k < 12; k++) {
    const f = elongLon(g), rate = (elongLon(g + 600) - f) / 600, step = f / rate;
    g -= step; if (Math.abs(step) < 0.05) break;
  }
  return g;
}

/* display gate (not part of any criterion): they describe the first evenings of a month only */
const MAX_AGE = 4 * DAY;

/* ---------- one evening at one place (R17: Tb = sunset + 4/9 lag) ---------- */
function parseDay(d) {
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new RangeError('تاريخ غير صالح');
  const ms = Date.parse(d + 'T00:00:00Z');
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0,10) !== d) throw new RangeError('تاريخ غير صالح');
  return ms;
}
// Locate civil-date boundaries in UTC, including DST and dateline changes.
const zoneFormats = new Map();
function localDay(ms, tz) {
  if (!zoneFormats.has(tz)) zoneFormats.set(tz, new Intl.DateTimeFormat('en-CA', {timeZone:tz, year:'numeric',month:'2-digit',day:'2-digit'}));
  const parts = Object.fromEntries(zoneFormats.get(tz).formatToParts(new Date(ms)).map(p=>[p.type,p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
function civilWindow(date, tz) {
  const ms = parseDay(date);
  function boundary(day, center) {
    let lo = center - 2*864e5, hi = center + 2*864e5;
    while (hi-lo > 1) { const mid = Math.floor((lo+hi)/2); if (localDay(mid,tz) < day) lo=mid; else hi=mid; }
    return hi;
  }
  const a=boundary(date,ms), next=new Date(ms+864e5).toISOString().slice(0,10), b=boundary(next,ms+864e5);
  return [fromMs(a),fromMs(b)];
}
function geometry(s, from, to, tol, apparent = false) {
  const sunAlt = t => body(t, 'SUN', s).alt, moonAlt = t => body(t, 'MOON', s).alt;
  const sunset = cross(sunAlt, from, to, 1800, true, tol);
  if (!isFinite(sunset)) return { status: 'NO_SUNSET' };
  // Separate approximate conventional sunset; never feeds R19.
  const apparentSunset = apparent ? cross(t=>sunAlt(t)+0.833, sunset, sunset+6*3600, 300, true, tol) : undefined;
  const moonAltSunset = moonAlt(sunset);
  if (moonAltSunset <= 0) return { status: 'MOON_BELOW_AT_SUNSET', sunset, moonAltSunset, apparentSunset };
  const sunrise = cross(sunAlt, sunset + 1, sunset + 27 * 3600, 1800, false, 30);
  if (!isFinite(sunrise)) return { status: 'NO_NEXT_SUNRISE', sunset, apparentSunset };
  const moonset = cross(moonAlt, sunset + 0.01, sunrise, 1200, true, tol);
  if (!isFinite(moonset)) return { status: 'NO_MOONSET_BEFORE_SUNRISE', sunset, apparentSunset };
  const lag = (moonset - sunset) / 60;
  if (!(lag > 0)) return { status: 'NONPOSITIVE_LAG', sunset, apparentSunset };
  const tb = sunset + (4 / 9) * (moonset - sunset);
  const sun = body(tb, 'SUN', s), moon = body(tb, 'MOON', s), o = orient(tb);
  const sg = geo('SUN', toTDB(tb)), mg = geo('MOON', toTDB(tb));
  const obsJ = [o[0] * s.xyz[0] + o[3] * s.xyz[1] + o[6] * s.xyz[2], o[1] * s.xyz[0] + o[4] * s.xyz[1] + o[7] * s.xyz[2], o[2] * s.xyz[0] + o[5] * s.xyz[1] + o[8] * s.xyz[2]];
  const a = [sg[0] - mg[0], sg[1] - mg[1], sg[2] - mg[2]], b = [obsJ[0] - mg[0], obsJ[1] - mg[1], obsJ[2] - mg[2]];
  const k = (1 + clamp(dot(a, b) / (norm(a) * norm(b)))) / 2;
  return { status: 'PASS', moonAltSunset, apparentSunset, sunset, moonset, tb, lag,
    arcv: moon.alt - sun.alt, w: 2 * Math.asin(RMOON / moon.range) * R2D * 60 * k,
    arcl: Math.atan2(norm([sun.u[1] * moon.u[2] - sun.u[2] * moon.u[1], sun.u[2] * moon.u[0] - sun.u[0] * moon.u[2], sun.u[0] * moon.u[1] - sun.u[1] * moon.u[0]]), dot(sun.u, moon.u)) * R2D,
    arcvGeo: moon.geoAlt - sun.geoAlt, moonAlt: moon.alt, sunAlt: sun.alt,
    daz: ((sun.az - moon.az + 540) % 360) - 180, illum: k * 100 };
}
/* Civil dates for named sites; mean-solar evenings for global map and arbitrary coordinates. */
function evening(date, lat, lon, opts) {
  const o = opts || {}; let s, noon, from, to;
  try {
    s=site(lat,lon); noon=fromMs(parseDay(date))+43200-lon*240;
    if (date < '2008-02-01' || date > '2050-11-30') return {status:'OUT_OF_RANGE'};
    if (o.timeZone) { [from,to]=civilWindow(date,o.timeZone); if (to<=from) return {status:'NO_CIVIL_DATE'}; noon=(from+to)/2; }
    else { from=noon; to=noon+DAY; }
    if (o.tconj !== undefined && !Number.isFinite(o.tconj)) return {status:'INVALID_INPUT'};
    if (o.tol !== undefined && (!Number.isFinite(o.tol) || o.tol<=0)) return {status:'INVALID_INPUT'};
  } catch (_) { return {status:'INVALID_INPUT'}; }
  const g=geometry(s,from,to,o.tol || .002,!!o.apparent);
  const tc=o.tconj !== undefined ? o.tconj : conjunction(noon);
  g.tconj=tc; g.ageHours=Number.isFinite(g.tb)?(g.tb-tc)/3600:NaN;
  g.dateBasis=o.timeZone?'CIVIL':'MEAN_SOLAR';
  if (g.status !== 'PASS') return g;
  Object.assign(g,r19(g.arcv,g.w));
  if (g.status !== 'PASS') return g;
  g.sunsetBeforeConjunction=g.sunset<=tc;
  g.beforeConjunction=g.tb<=tc; // preserved research policy, explicitly disclosed
  g.notCrescent=g.tb-tc>MAX_AGE;
  g.zone=g.beforeConjunction?'PRE':g.notCrescent?'OLD':zoneR19(g);
  g.danjon=g.arcl<6.4;
  if (!o.noSupport) g.support=inSupport(g.arcv,g.w);
  return g;
}
const API = { init, R19, r19, zoneR19, margins, inSupport, civilWindow, localDay, evening, geometry, site, body, conjunction, fromMs, toMs, toTDB, geo, orient };
G.SharjahEngine = API;
if (typeof module === 'object' && module.exports) module.exports = API;
})(globalThis);
