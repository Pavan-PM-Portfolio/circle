/* Circle core - OWNER: Lead. Engineers: read-only; put needs in docs/requests-<x>.md */
(function(){
'use strict';
const C = window.C = {};
const KEY = 'circle.v1';

/* ---------- escaping + templating ---------- */
const ESC = {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
C.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC[c]);
class Raw { constructor(s){ this.s = s; } toString(){ return this.s; } }
C.raw = s => new Raw(s);
// html`...` escapes interpolations unless wrapped in C.raw() or produced by html``. Arrays are joined.
C.html = (strs, ...vals) => {
  let out = strs[0];
  vals.forEach((v, i) => { out += C._v(v) + strs[i + 1]; });
  return new Raw(out);
};
C._v = v => {
  if (v == null || v === false) return '';
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(C._v).join('');
  return C.esc(v);
};
const html = C.html;

/* ---------- utils ---------- */
C.uid = (p='id') => p + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
C.now = () => Date.now();
C.by = (k, dir=1) => (a, b) => (a[k] > b[k] ? dir : a[k] < b[k] ? -dir : 0);
C.clamp = (n, a, b) => Math.max(a, Math.min(b, n));
C.debounce = (fn, ms=200) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
C.qs = (s, el=document) => el.querySelector(s);
C.qsa = (s, el=document) => [...el.querySelectorAll(s)];
C.hash = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); };

/* ---------- formatting (en-IN) ---------- */
const nf = new Intl.NumberFormat('en-IN');
const cf = new Intl.NumberFormat('en-IN', { notation:'compact', maximumFractionDigits:1 });
const inr = new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR', maximumFractionDigits:0 });
const df = new Intl.DateTimeFormat('en-IN', { dateStyle:'medium' });
const dtf = new Intl.DateTimeFormat('en-IN', { dateStyle:'medium', timeStyle:'short' });
const tf = new Intl.DateTimeFormat('en-IN', { timeStyle:'short' });
C.sep = ' \u00B7 ';
C.fmt = {
  num: n => nf.format(n || 0),
  compact: n => cf.format(n || 0),
  inr: n => inr.format(n || 0),
  pct: (n, d=0) => (n || 0).toFixed(d) + '%',
  date: t => df.format(new Date(t)),
  datetime: t => dtf.format(new Date(t)),
  time: t => tf.format(new Date(t)),
  ago(t){
    const s = Math.round((Date.now() - t) / 1000);
    if (s < 0) { const m = Math.round(-s / 60); return m < 60 ? 'in ' + m + 'm' : m < 1440 ? 'in ' + Math.round(m/60) + 'h' : 'in ' + Math.round(m/1440) + 'd'; }
    if (s < 60) return 'now'; const m = Math.round(s / 60); if (m < 60) return m + 'm';
    const h = Math.round(m / 60); if (h < 24) return h + 'h'; const d = Math.round(h / 24); if (d < 7) return d + 'd';
    const w = Math.round(d / 7); if (w < 5) return w + 'w'; const mo = Math.round(d / 30); if (mo < 12) return mo + 'mo'; return Math.round(d / 365) + 'y';
  },
  agoLong(t){ return html`<time datetime="${new Date(t).toISOString()}" title="${dtf.format(new Date(t))}">${C.fmt.ago(t)}</time>`; },
  plural: (n, one, many) => C.fmt.num(n) + ' ' + (n === 1 ? one : (many || one + 's')),
};

/* ---------- store ---------- */
// C.db holds every collection (arrays of objects with .id) and C.db.meta (object).
C.db = null;
C.load = () => {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (!s || s.meta?.version !== C.SEED_VERSION) s = C.seed();
  C.db = s;
};
C.save = C.debounce(() => { try { localStorage.setItem(KEY, JSON.stringify(C.db)); } catch (e) {} }, 150);
C.reset = () => { try { localStorage.removeItem(KEY); } catch (e) {} C.db = C.seed(); C.save(); C.go('#/feed'); C.render(); };
C.col = name => (C.db[name] = C.db[name] || []);
C.get = (name, id) => C.col(name).find(x => x.id === id);
C.where = (name, fn) => C.col(name).filter(fn);
C.insert = (name, obj) => { obj.id = obj.id || C.uid(name.slice(0,2)); obj.createdAt = obj.createdAt || Date.now(); C.col(name).unshift(obj); C.save(); return obj; };
C.update = (name, id, patch) => { const o = C.get(name, id); if (o) { Object.assign(o, patch, { updatedAt: Date.now() }); C.save(); } return o; };
C.remove = (name, id) => { const arr = C.col(name); const i = arr.findIndex(x => x.id === id); let o; if (i > -1) { o = arr.splice(i, 1)[0]; C.save(); } return o; };
C.me = () => C.get('users', C.db.meta.meId);
C.user = id => C.get('users', id);
C.company = id => C.get('companies', id);
C.plan = () => C.db.meta.plan || 'free'; // free | career | business | salesnav | recruiter
C.hasPremium = () => C.plan() !== 'free';
C.audit = (action, detail='') => { C.insert('audit', { action, detail, actor: C.db.meta.meId, at: Date.now() }); };

/* ---------- connections helpers ---------- */
C.isConn = (a, b) => C.col('connections').some(c => (c.a === a && c.b === b) || (c.a === b && c.b === a));
C.connsOf = id => C.col('connections').filter(c => c.a === id || c.b === id).map(c => c.a === id ? c.b : c.a);
C.degree = id => { const me = C.db.meta.meId; if (id === me) return 0; if (C.isConn(me, id)) return 1; const mine = new Set(C.connsOf(me)); return C.connsOf(id).some(x => mine.has(x)) ? 2 : 3; };
C.mutuals = id => { const mine = new Set(C.connsOf(C.db.meta.meId)); return C.connsOf(id).filter(x => mine.has(x)); };
C.degreeLabel = id => ({0:'You',1:'1st',2:'2nd',3:'3rd+'})[C.degree(id)];
C.follows = (target) => C.col('follows').some(f => f.from === C.db.meta.meId && f.to === target);
C.toggleFollow = (target) => {
  const f = C.col('follows').find(f => f.from === C.db.meta.meId && f.to === target);
  if (f) { C.remove('follows', f.id); return false; } C.insert('follows', { from: C.db.meta.meId, to: target }); return true;
};

/* ---------- notifications helper ---------- */
C.notify = (n) => C.insert('notifications', Object.assign({ read:false, at: Date.now(), kind:'all' }, n));

/* ---------- icons (Lucide-style, 1.75 stroke) ---------- */
const P = {
  home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.4 3.3-5.5 6.5-5.5s5.9 2.1 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .8 3.2 2.6 3.5 5.2"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4-6.5 8-6.5s7.2 2.5 8 6.5"/>',
  briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  message:'<path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.1A8.5 8.5 0 1 1 21 12z"/>',
  bell:'<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', x:'<path d="M18 6 6 18M6 6l12 12"/>', check:'<path d="M20 6 9 17l-5-5"/>',
  chevR:'<path d="m9 6 6 6-6 6"/>', chevL:'<path d="m15 6-6 6 6 6"/>', chevD:'<path d="m6 9 6 6 6-6"/>',
  more:'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  thumb:'<path d="M7 10v11H3V10zM7 10l4-7a2 2 0 0 1 3 2l-1 5h6a2 2 0 0 1 2 2.3l-1.4 7A2 2 0 0 1 17.6 21H7"/>',
  comment:'<path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.1A8.5 8.5 0 1 1 21 12z"/>',
  repost:'<path d="m17 2 4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  send:'<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
  bookmark:'<path d="M19 21 12 16l-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
  video:'<rect x="2" y="6" width="14" height="12" rx="2"/><path d="m22 8-6 4 6 4z"/>',
  calendar:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  doc:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  poll:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  pen:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>',
  star:'<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  building:'<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
  group:'<circle cx="12" cy="7" r="3"/><circle cx="5" cy="10" r="2.2"/><circle cx="19" cy="10" r="2.2"/><path d="M7 21c0-3 2.2-5 5-5s5 2 5 5M1.5 19c.3-2 1.6-3.5 3.5-3.5M22.5 19c-.3-2-1.6-3.5-3.5-3.5"/>',
  book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  play:'<path d="m6 4 14 8-14 8z"/>', pause:'<path d="M7 4h4v16H7zM13 4h4v16h-4z"/>',
  chart:'<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-6"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  megaphone:'<path d="m3 11 15-6v14L3 13z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  lock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  eye:'<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
  filter:'<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>',
  sparkle:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  zap:'<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  mappin:'<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  globe:'<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
  link:'<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  trash:'<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
  edit:'<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  award:'<circle cx="12" cy="8" r="6"/><path d="M15.5 13 17 22l-5-3-5 3 1.5-9"/>',
  school:'<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
  tag:'<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.5"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  kanban:'<rect x="3" y="3" width="5" height="18" rx="1.5"/><rect x="10" y="3" width="5" height="12" rx="1.5"/><rect x="17" y="3" width="4" height="8" rx="1.5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  archive:'<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>',
  flag:'<path d="M4 22V4s1-1 4-1 5 2 8 2 4-1 4-1v11s-1 1-4 1-5-2-8-2-4 1-4 1"/>',
  hide:'<path d="M17.9 17.9A10 10 0 0 1 12 20c-7 0-11-8-11-8a18 18 0 0 1 5.1-5.9M9.9 4.2A9 9 0 0 1 12 4c7 0 11 8 11 8a18 18 0 0 1-2.2 3.2M1 1l22 22"/>',
  heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
  bulb:'<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
  smile:'<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
  hands:'<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/>',
  party:'<path d="M4 20 9 7l8 8z"/><path d="M14 4l1 2M19 9l2-1M17 4l-1 3M20 13l-3-1"/>',
  phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
  crown:'<path d="m2 7 5 5 5-8 5 8 5-5-2 12H4z"/>',
  attach:'<path d="m21.4 11-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
  info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  alert:'<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
  layers:'<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
  arrowUp:'<path d="M12 19V5M5 12l7-7 7 7"/>', arrowDown:'<path d="M12 5v14M19 12l-7 7-7-7"/>', arrowR:'<path d="M5 12h14M12 5l7 7-7 7"/>',
  wallet:'<path d="M20 12V8H6a2 2 0 0 1 0-4h12v4"/><path d="M4 6v12a2 2 0 0 0 2 2h14v-4"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>',
  refresh:'<path d="M21 2v6h-6M3 12a9 9 0 0 1 15-6.7L21 8M3 22v-6h6M21 12a9 9 0 0 1-15 6.7L3 16"/>',
  share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  playCircle:'<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4z"/>',
  certificate:'<rect x="3" y="4" width="18" height="13" rx="2"/><circle cx="12" cy="17" r="3"/><path d="M10 19.5 9 23l3-1.5 3 1.5-1-3.5M7 8h10M7 11h6"/>',
  bellOff:'<path d="M8.7 3A6 6 0 0 1 18 8c0 2.9.6 4.8 1.3 6M17 17H3s3-1 3-8c0-.6.1-1.2.3-1.8M10 20a2 2 0 0 0 4 0M2 2l20 20"/>',
  bookmarkFill:'<path fill="currentColor" d="M19 21 12 16l-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  hash:'<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
};
C.icon = (name, size=20, extra='') => C.raw(`<svg class="ic ${extra}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${P[name] || P.info}</svg>`);
C.icons = P;

/* ---------- avatars ---------- */
const HUES = ['#5E5CE6','#0066CC','#1F7A8C','#1E7B34','#C93400','#C2185B','#8944AB','#8E6E4B','#0071A4','#D70015'];
C.initials = name => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
C.tint = key => HUES[C.hash(key) % HUES.length];
// C.avatar(userOrCompany, size, {ring:true, presence:true, square:true})
C.avatar = (o, size=48, opt={}) => {
  if (!o) return '';
  const sq = opt.square || o.kind === 'company' || o.kind === 'group';
  let ring = '';
  if (opt.ring !== false && o.openToWork && size >= 40) ring = ' otw';
  if (opt.ring !== false && o.hiring && size >= 40) ring = ' hiring';
  const bg = o.color || C.tint(o.id || o.name);
  const fs = Math.round(size * 0.38);
  return html`<span class="av${sq ? ' sq' : ''}${ring}" style="width:${size}px;height:${size}px;background:${bg};font-size:${fs}px" role="img" aria-label="${o.name}">${o.logo ? C.raw(o.logo) : C.initials(o.name)}${opt.presence && o.online ? C.raw('<span class="presence"></span>') : ''}</span>`;
};
C.userLink = (u, cls='') => u ? html`<a class="${cls}" href="#/in/${u.id}">${u.name}</a>` : '';

/* ---------- router ---------- */
// C.route('/in/:id', { title: p => 'Profile', render: (params, query) => html`...`, mount?: (el, params) => {} , layout?: 'bare' })
const routes = [];
C.route = (pattern, def) => {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/\/:([a-zA-Z]+)/g, (_, k) => { keys.push(k); return '/([^/]+)'; }) + '/?$');
  routes.push(Object.assign({ pattern, re, keys }, def));
};
C.parse = () => {
  const h = location.hash.replace(/^#/, '') || '/feed';
  const [path, qs] = h.split('?');
  const query = Object.fromEntries(new URLSearchParams(qs || ''));
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) { const params = {}; r.keys.forEach((k, i) => params[k] = decodeURIComponent(m[i + 1])); return { r, params, query, path }; }
  }
  return { r: routes.find(x => x.pattern === '/404'), params:{}, query, path };
};
C.go = (h, replace) => { if (replace) history.replaceState(null, '', h); else location.hash = h.replace(/^#?/, '#'); };
C.setQuery = (patch) => {
  const { path, query } = C.parse(); const q = Object.assign({}, query, patch);
  Object.keys(q).forEach(k => (q[k] === '' || q[k] == null) && delete q[k]);
  const s = new URLSearchParams(q).toString();
  history.replaceState(null, '', '#' + path + (s ? '?' + s : '')); C.render({ keepScroll:true });
};
C.current = null;
C.checkRoutes = []; // modules push sample hashes (e.g. '#/in/u3') for the QA check script

/* ---------- nav registry ---------- */
// primary tabs (top bar + mobile tab bar) are fixed by the shell; tools go into the "For Business" launcher.
C.tools = []; // {id, label, icon, href, desc, group}
C.tool = t => C.tools.push(t);
C.badges = {}; // name -> fn returning count
C.badge = (name, fn) => { C.badges[name] = fn; };

/* ---------- actions (event delegation) ---------- */
// markup: <button data-act="post.like" data-id="p1">; register: C.act('post.like', (el, ev) => {...})
const acts = {};
C.act = (name, fn) => { acts[name] = fn; };
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.closest('[data-act-disabled]')) return;
  const fn = acts[el.dataset.act];
  if (fn) { ev.preventDefault(); fn(el, ev); }
});
document.addEventListener('change', ev => {
  const el = ev.target.closest('[data-change]'); if (!el) return;
  const fn = acts[el.dataset.change]; if (fn) fn(el, ev);
});
document.addEventListener('input', ev => {
  const el = ev.target.closest('[data-input]'); if (!el) return;
  const fn = acts[el.dataset.input]; if (fn) fn(el, ev);
});
document.addEventListener('submit', ev => {
  const el = ev.target.closest('form[data-submit]'); if (!el) return;
  ev.preventDefault(); const fn = acts[el.dataset.submit];
  if (fn) fn(el, ev, Object.fromEntries(new FormData(el)));
});

/* ---------- live region + toast with Undo ---------- */
C.announce = msg => { const lr = C.qs('#live'); if (lr) { lr.textContent = ''; setTimeout(() => lr.textContent = msg, 30); } };
C.toast = (msg, undo, ms) => {
  const host = C.qs('#toasts'); host.innerHTML = '';
  const t = document.createElement('div'); t.className = 'toast'; t.dataset.t = Date.now(); t.setAttribute('role', 'status');
  t.innerHTML = C.esc(msg) + (undo ? '<button type="button">Undo</button>' : '');
  host.appendChild(t);
  let timer; const kill = () => { clearTimeout(timer); t.remove(); };
  const arm = () => { timer = setTimeout(kill, ms || (undo ? 6000 : 4000)); };
  t.addEventListener('mouseenter', () => clearTimeout(timer)); t.addEventListener('mouseleave', arm);
  if (undo) t.querySelector('button').onclick = () => { undo(); kill(); C.render({ keepScroll:true }); };
  arm(); C.announce(msg);
};

/* ---------- dialogs / sheets / drawers ---------- */
// C.dialog({ title, body: html|string, foot?: html, size?: 'wide'|'narrow', drawer?: bool, onMount?: (root, close) => {}, onClose? })
C.dialog = (o) => {
  const prev = document.activeElement;
  const prevSel = prev && prev.dataset && prev.dataset.act ? '[data-act="' + prev.dataset.act + '"]' + (prev.dataset.id ? '[data-id="' + prev.dataset.id + '"]' : '') : null;
  const scrim = document.createElement('div');
  scrim.className = 'scrim' + (o.drawer ? ' drawer-scrim' : '');
  const id = C.uid('dlg');
  scrim.innerHTML = `<div class="${o.drawer ? 'drawer' : 'dialog ' + (o.size || '')} ${o.cls || ''}" role="dialog" aria-modal="true" aria-labelledby="${id}">
    <div class="dialog-hd"><h2 id="${id}">${C.esc(o.title)}</h2><button class="iconbtn" data-close aria-label="Close">${C.icon('x')}</button></div>
    <div class="dialog-bd">${C._v(o.body)}</div>${o.foot ? `<div class="dialog-ft">${C._v(o.foot)}</div>` : ''}</div>`;
  document.body.appendChild(scrim);
  document.body.style.overflow = 'hidden';
  const box = scrim.firstElementChild;
  const close = (res) => { scrim.remove(); if (!C.qs('.scrim')) document.body.style.overflow = ''; document.removeEventListener('keydown', onKey, true); o.onClose && o.onClose(res); setTimeout(() => { const t = (prev && prev.isConnected && prev !== document.body) ? prev : ((prevSel && C.qs(prevSel)) || C.qs('main h1')); if (t) { if (t.tagName === 'H1') t.setAttribute('tabindex', '-1'); t.focus({ preventScroll:true }); } }); };
  const focusables = () => C.qsa('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])', box).filter(e => e.offsetParent !== null);
  const onKey = e => {
    if (!document.body.contains(scrim)) return;
    if (e.key === 'Escape' && scrim === C.qsa('.scrim').pop()) { e.stopPropagation(); close(); }
    if (e.key === 'Tab') { const f = focusables(); if (!f.length) return; const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  };
  document.addEventListener('keydown', onKey, true);
  scrim.addEventListener('mousedown', e => { if (e.target === scrim) close(); });
  box.addEventListener('click', e => { if (e.target.closest('[data-close]')) { e.preventDefault(); close(); } });
  const first = C.qs('[autofocus]', box) || focusables()[1] || focusables()[0]; first && first.focus();
  o.onMount && o.onMount(box, close);
  return { root: box, close };
};
// C.confirm({ title:'Delete 3 projects?', body:'This can't be undone.', ok:'Delete projects', danger:true }) -> Promise<bool>
C.confirm = (o) => new Promise(res => {
  let done = false;
  C.dialog({ title: o.title, size:'narrow', body: html`<p class="muted">${o.body || ''}</p>`,
    foot: html`<button class="btn" data-close>${o.cancel || 'Cancel'}</button><button class="btn prominent ${o.danger ? 'danger' : ''}" data-ok>${o.ok || 'Continue'}</button>`,
    onMount: (root, close) => { C.qs('[data-ok]', root).onclick = () => { done = true; close(); res(true); }; },
    onClose: () => { if (!done) res(false); } });
});

/* ---------- popover menu ---------- */
// C.menu(anchorEl, [{label, icon, onClick, danger, href, sep, header}])
C.menu = (anchor, items) => {
  C.qsa('.popover').forEach(p => p.remove());
  const pop = document.createElement('div'); pop.className = 'popover'; pop.setAttribute('role', 'menu');
  pop.innerHTML = items.map((it, i) => it.sep ? '<div class="msep" role="separator"></div>' : it.header ? `<div class="mh">${C.esc(it.header)}</div>` :
    it.href ? `<a class="mi" role="menuitem" href="${C.esc(it.href)}" data-i="${i}">${it.icon ? C.icon(it.icon, 18) : ''}${C.esc(it.label)}</a>` :
    `<button class="mi ${it.danger ? 'danger' : ''}" role="menuitem" data-i="${i}">${it.icon ? C.icon(it.icon, 18) : ''}${C.esc(it.label)}</button>`).join('');
  document.body.appendChild(pop);
  const r = anchor.getBoundingClientRect(); const pw = pop.offsetWidth, ph = pop.offsetHeight;
  let left = Math.min(r.right - pw, innerWidth - pw - 8); left = Math.max(8, left);
  let top = r.bottom + 6; if (top + ph > innerHeight - 8) top = Math.max(8, r.top - ph - 6);
  pop.style.left = left + 'px'; pop.style.top = top + 'px';
  const close = () => { pop.remove(); document.removeEventListener('mousedown', out, true); document.removeEventListener('keydown', key, true); anchor.focus && anchor.focus(); };
  const out = e => { if (!pop.contains(e.target)) close(); };
  const key = e => { const its = C.qsa('.mi', pop); const i = its.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (e.key === 'ArrowDown') { e.preventDefault(); its[(i + 1) % its.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); its[(i - 1 + its.length) % its.length].focus(); } };
  setTimeout(() => { document.addEventListener('mousedown', out, true); document.addEventListener('keydown', key, true); });
  pop.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; const it = items[+b.dataset.i]; close(); if (it.onClick) { e.preventDefault(); it.onClick(); } });
  const f = C.qs('.mi', pop); f && f.focus();
};

/* ---------- shared UI pieces ---------- */
C.ui = {
  empty: (icon, title, text, action='') => html`<div class="empty"><span class="ic-lg">${C.icon(icon, 26)}</span><h3>${title}</h3><p class="small">${text}</p>${action ? html`<div style="margin-top:16px">${action}</div>` : ''}</div>`,
  seg: (items, current, act) => html`<div class="seg" role="tablist">${items.map(([v, l, n]) => html`<button role="tab" aria-selected="${String(v === current)}" data-act="${act}" data-v="${v}">${l}${n != null ? html` <span class="count">${n}</span>` : ''}</button>`)}</div>`,
  segLinks: (items, current) => html`<nav class="seg" aria-label="Sections">${items.map(([href, l, n]) => html`<a href="${href}" ${href === current ? C.raw('aria-current="page"') : ''}>${l}${n != null ? html` <span class="count">${n}</span>` : ''}</a>`)}</nav>`,
  stat: (lbl, val, delta, good=true, period='vs prior 28 days') => html`<div class="stat"><div class="lbl">${lbl}</div><div class="val">${val}</div>${delta != null ? html`<div class="delta ${(delta >= 0) === good ? 'up' : 'down'}">${delta >= 0 ? '+' : ''}${delta}% ${period}</div>` : ''}</div>`,
  premium: () => html`<span class="premium-mark" role="img" aria-label="Premium" title="Premium">${C.raw('<svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>')}</span>`,
  // tiny dependency-free charts
  spark(values, w=120, h=32, color='var(--accent)'){
    const max = Math.max(...values, 1), min = Math.min(...values, 0); const step = w / Math.max(values.length - 1, 1);
    const pts = values.map((v, i) => `${(i * step).toFixed(1)},${(h - 2 - (v - min) / (max - min || 1) * (h - 4)).toFixed(1)}`).join(' ');
    return C.raw(`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${pts}"/></svg>`);
  },
  // Line chart: SVG plot scales to width; axis labels are HTML so text stays 11px at any size.
  lineChart(series, labels, { h=200, label='Chart', fmt=null }={}){
    const f = fmt || C.fmt.compact; const all = series.flatMap(s => s.values); const max = Math.max(...all, 1);
    const rough = max / 4; const e = Math.pow(10, Math.floor(Math.log10(rough))); const r = rough / e;
    const step = (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * e; const top = step * Math.ceil(max / step);
    const ticks = []; for (let v = 0; v <= top + 1e-9; v += step) ticks.push(v);
    const n = labels.length; const x = i => (i / Math.max(n - 1, 1) * 100); const y = v => (100 - v / top * 100);
    const grid = ticks.map(v => `<line x1="0" x2="100" y1="${y(v)}" y2="${y(v)}" stroke="var(--sep)" vector-effect="non-scaling-stroke"/>`).join('');
    const lines = series.map(s => `<polyline fill="none" stroke="${s.color || 'var(--accent)'}" stroke-width="2" vector-effect="non-scaling-stroke" ${s.dashed ? 'stroke-dasharray="5 4"' : ''} stroke-linejoin="round" stroke-linecap="round" points="${s.values.map((v, i) => x(i).toFixed(2) + ',' + y(v).toFixed(2)).join(' ')}"/>`).join('');
    const want = Math.min(n, 6); const idx = [...new Set(Array.from({ length: want }, (_, k) => Math.round(k * (n - 1) / Math.max(want - 1, 1))))];
    const yl = ticks.map(v => `<span style="top:${y(v)}%">${C.esc(f(v))}</span>`).join('');
    const xl = idx.map((i, k) => `<span class="${k === 0 ? 'first' : k === idx.length - 1 ? 'last' : (k === Math.floor((idx.length - 1) / 2) ? 'mid' : 'opt')}" style="left:${x(i)}%">${C.esc(labels[i])}</span>`).join('');
    return C.raw(`<figure class="lc" role="img" aria-label="${C.esc(label)}"><div class="lc-y" style="height:${h}px" aria-hidden="true">${yl}</div><div class="lc-main"><svg class="lc-svg" viewBox="0 0 100 100" preserveAspectRatio="none" style="height:${h}px" aria-hidden="true">${grid}${lines}</svg><div class="lc-x" aria-hidden="true">${xl}</div></div></figure>`);
  },
  barList(rows, { fmt = C.fmt.num } = {}){ // rows: [label, value]
    const max = Math.max(...rows.map(r => r[1]), 1);
    return html`<div class="stack s8">${rows.map(([l, v]) => html`<div><div class="row between small"><span>${l}</span><span class="num muted">${fmt(v)}</span></div><div class="bar" style="margin-top:4px"><span style="width:${(v / max * 100).toFixed(1)}%"></span></div></div>`)}</div>`;
  },
};

/* ---------- file downloads (artifact 'downloads' capability, plain link fallback) ---------- */
C.download = async (filename, data, type='text/plain') => {
  try {
    const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
    if (dl) { await dl.save({ filename, data: new Blob([data], { type }) }); C.toast('Saved ' + filename); return true; }
  } catch (e) { C.toast('Download was cancelled'); return false; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = filename;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); return true;
};

/* ---------- theme ---------- */
C.theme = () => C.db?.meta?.theme || 'system';
C.applyTheme = () => { const t = C.theme(); if (t === 'system') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t); };
C.setTheme = t => { C.db.meta.theme = t; C.save(); C.applyTheme(); };

/* ---------- render loop ---------- */
C.hooks = { afterRender: [] };
C.render = (opt={}) => {
  const { r, params, query, path } = C.parse();
  C.current = { r, params, query, path };
  const main = C.qs('#main');
  const y = scrollY;
  let body;
  try { body = r.render(params, query); }
  catch (e) { console.error(e); body = C.ui.empty('alert', 'Something went wrong', 'This page could not load. Try again.', html`<button class="btn prominent" data-act="app.reload">Try again</button>`); }
  main.innerHTML = C._v(body);
  const t = typeof r.title === 'function' ? r.title(params, query) : r.title;
  document.title = (t ? t + ' | ' : '') + 'Circle';
  C.shell.update(path);
  if (r.mount) { try { r.mount(main, params, query); } catch (e) { console.error(e); } }
  C.hooks.afterRender.forEach(f => f(path));
  if (opt.keepScroll) scrollTo(0, y);
  else if (!opt.noScroll) { scrollTo(0, 0); const h1 = C.qs('h1', main); if (h1 && C._navigated) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll:true }); } }
};
C.rerender = () => C.render({ keepScroll:true });
C.act('app.reload', () => location.reload());
window.addEventListener('hashchange', () => { C._navigated = true; C.qsa('.popover,.scrim').forEach(p => p.remove()); C.qsa('.toast').forEach(t => { if (Date.now() - (+t.dataset.t || 0) > 1500) t.remove(); }); document.body.style.overflow = ''; C.render(); });

C.boot = () => {
  C.load(); C.applyTheme(); C.shell.mount(); C.render({ noScroll:true });
};
})();
