// IFB Security Portal. Runs as a static GitHub Pages site (data.enc.json, opened in the browser with
// the portal password) or on the admin server (sign-in, /api/portal). Every text is set with
// textContent: report content is never parsed as HTML.
'use strict';
(() => {

// ------------------------------------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------------------------------------
const LEVELS = ['Critical', 'High', 'Medium', 'Low', 'None'];
// Severity colors live in style.css (light and dark): marks use them, text never does.
const LCOLOR = { Critical: 'var(--crit)', High: 'var(--high)', Medium: 'var(--med)', Low: 'var(--low)', None: 'var(--clean)' };
const LRANK = { None: 0, Low: 1, Medium: 2, High: 3, Critical: 4 };
const STATUS = { ok: 'Up to date', overdue: 'Overdue', never: 'Never scanned', extra: 'Not in roster' };
const SCOLOR = { ok: 'var(--clean)', overdue: 'var(--high)', never: 'var(--crit)', extra: 'var(--extra)' };
const lname = l => l === 'None' ? 'Clean' : l;
const DAY = 86400000;
const IDLE_LOCK_MS = 30 * 60000;

const ICONS = {
  shield: 'M12 2l8 3v6c0 5-3.5 9.5-8 11-4.5-1.5-8-6-8-11V5l8-3z',
  check: 'M12 2l8 3v6c0 5-3.5 9.5-8 11-4.5-1.5-8-6-8-11V5l8-3zM9 12l2 2 4-4',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  monitor: 'M3 4h18v12H3zM8 20h8M12 16v4',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 13h6M9 17h4',
  sliders: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  alert: 'M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01',
  cog: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
  plus: 'M12 5v14M5 12h14',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15',
  activity: 'M22 12h-4l-3 9L9 3l-3 9H2',
  building: 'M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M9 17h1M14 17h1',
  key: 'M21 2l-2 2m-7.6 7.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8zM15.5 7.5l3 3L22 7l-3-3',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  bug: 'M8 2l1.9 1.9M16 2l-1.9 1.9M9 7.1V6a3 3 0 1 1 6 0v1.1M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6zM12 20v-9M6.5 13H3M21 13h-3.5M6 7.5L3.5 5M18 7.5L20.5 5M6 17l-2.5 2.5M18 17l2.5 2.5',
  film: 'M2 4h20v16H2zM7 4v16M17 4v16M2 9h5M2 15h5M17 9h5M17 15h5',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  chev: 'M9 6l6 6-6 6',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z'
};

function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = String(v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'selected' || k === 'disabled') e[k] = v;
    else if (k === 'css') setCss(e, v);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  add(e, kids);
  return e;
}
// Styles go through the CSSOM (allowed by the page's Content-Security-Policy), custom properties too.
function setCss(e, v) { for (const [p, x] of Object.entries(v || {})) { if (p.startsWith('--')) e.style.setProperty(p, x); else e.style[p] = x; } }
function put(e, ...kids) { e.replaceChildren(); return add(e, kids); }
function add(e, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k === null || k === undefined || k === false) continue;
    e.appendChild(k instanceof Node ? k : document.createTextNode(String(k)));
  }
  return e;
}
const NS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs, ...kids) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null) continue;
    if (k === 'css') setCss(e, v); else e.setAttribute(k, String(v));
  }
  for (const k of kids.flat(Infinity)) if (k) e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k);
  return e;
}
function icon(name, cls) { return svg('svg', { class: 'i' + (cls ? ' ' + cls : ''), viewBox: '0 0 24 24', 'aria-hidden': 'true' }, svg('path', { d: ICONS[name] || ICONS.shield })); }
function mark(color, cls) { return el('i', { class: cls || 'mk', css: { '--c': color } }); }

// One tooltip for every chart: value first, label after. Content is set with textContent only.
let tipEl = null;
function tipShow(x, y, t) {
  if (!t) return tipHide();
  if (!tipEl) { tipEl = el('div', { class: 'tip', role: 'tooltip' }); document.body.appendChild(tipEl); }
  put(tipEl, t.title ? el('div', { class: 'tt', text: t.title }) : null,
    (t.rows || []).map(r => el('div', { class: 'tr' }, r.c ? mark(r.c, 'key' + (r.box ? ' box' : '')) : null, r.v !== undefined ? el('b', { text: r.v }) : null, r.l ? el('span', { text: r.l }) : null)));
  tipEl.classList.add('on');
  const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  let left = x + 14, top = y + 16;
  if (left + w > innerWidth - 8) left = Math.max(8, x - w - 14);
  if (top + h > innerHeight - 8) top = Math.max(8, y - h - 12);
  tipEl.style.left = left + 'px'; tipEl.style.top = top + 'px';
}
function tipHide() { if (tipEl) tipEl.classList.remove('on'); }
function hover(node, build) {
  node.addEventListener('pointermove', e => tipShow(e.clientX, e.clientY, build(e)));
  node.addEventListener('pointerleave', tipHide);
  node.addEventListener('focus', () => { const r = node.getBoundingClientRect(); tipShow(r.left, r.bottom - 8, build()); });
  node.addEventListener('blur', tipHide);
  return node;
}

// Light or dark: the viewer's choice is remembered in this browser (no report data is stored).
const THEME_KEY = 'ifb-portal-theme';
function savedTheme() { try { return localStorage.getItem(THEME_KEY) || ''; } catch { return ''; } }
function applyTheme(t) { document.documentElement.dataset.theme = t || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); }
function toggleTheme() {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(THEME_KEY, t); } catch { }
  applyTheme(t);
  document.querySelectorAll('.themebtn').forEach(b => put(b, icon(t === 'dark' ? 'sun' : 'moon')));
}
function themeButton() {
  return el('button', { class: 'iconbtn themebtn', title: 'Light or dark', 'aria-label': 'Switch between light and dark', onclick: toggleTheme }, icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon'));
}
applyTheme(savedTheme());
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (!savedTheme()) applyTheme(''); });
function fmt(n) { return (+n || 0).toLocaleString('en-IN'); }
function pct(a, b, d) { return b ? (Math.round((1000 * a) / b) / 10).toFixed(d === 0 ? 0 : 1) + '%' : '0%'; }
function when(r) { const s = r && (r.startedUtc || r.started); if (!s) return 0; const t = Date.parse(/Z|[+-]\d\d:?\d\d$/.test(s) ? s : s.replace(' ', 'T')); return isNaN(t) ? 0 : t; }
function ago(t) {
  if (!t) return 'never';
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 2) return 'just now';
  if (m < 60) return m + ' min ago';
  const h = Math.round(m / 60); if (h < 36) return h + ' h ago';
  const d = Math.round(h / 24); if (d < 60) return d + ' days ago';
  return Math.round(d / 30) + ' months ago';
}
function dateText(t) { return t ? new Date(t).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'; }
function badge(text, kind) { return el('span', { class: 'badge b-' + (kind || text), text: text }); }
function levelBadge(l) { return badge(l === 'None' ? 'Clean' : l, l || 'None'); }
function statusBadge(s) { return badge(STATUS[s] || s, s); }
function cnum(n, lvl) { return el('span', { class: 'cnum ' + (n ? 'c-' + lvl : 'c-zero'), text: fmt(n) }); }
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
function qs(o) { const p = new URLSearchParams(); for (const [k, v] of Object.entries(o)) if (v) p.set(k, v); const s = p.toString(); return s ? '?' + s : ''; }
function toast(msg, err) {
  const t = el('div', { class: 'toast' + (err ? ' err' : ''), text: msg });
  document.body.appendChild(t);
  setTimeout(() => t.remove(), err ? 7000 : 4000);
}
function download(name, text, type) {
  const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: type || 'text/csv;charset=utf-8' })), download: name });
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function csvCell(v) { const s = String(v === undefined || v === null ? '' : v); return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? '"' + (/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"' : s; }
function toCsv(head, rows) { return '\uFEFF' + [head].concat(rows).map(r => r.map(csvCell).join(',')).join('\r\n'); }
function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  text = String(text).replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',' || c === '\t' || c === ';') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}

// ------------------------------------------------------------------------------------------------
// State, data and the model derived from it
// ------------------------------------------------------------------------------------------------
const S = { mode: '', data: null, m: null, pw: '', ghToken: '', idleTimer: 0, draft: null, view: {} };

function b64(s) { const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
async function openSealed(env, password) {
  if (!window.crypto || !crypto.subtle) throw new Error('This browser cannot decrypt here. Open the portal over https.');
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(env.salt), iterations: env.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  let plain;
  try { plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(env.iv) }, key, b64(env.data)); }
  catch { throw new Error('Wrong password.'); }
  const text = await new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  return JSON.parse(text);
}
async function api(path, opts) {
  const r = await fetch(path, Object.assign({ credentials: 'same-origin', headers: { 'Content-Type': 'application/json' } }, opts || {}));
  let body = {}; try { body = await r.json(); } catch { }
  if (!r.ok) throw Object.assign(new Error(body.error || ('Error ' + r.status)), { status: r.status });
  return body;
}

// The account name without its domain. Accounts of Windows itself name nobody, also when typed into the
// roster: the silent scan runs as SYSTEM, and SYSTEM would match every computer that has it.
function userOf(s) { const u = String(s || '').split('\\').pop().trim().toLowerCase(); return /^(system|local service|network service)$/.test(u) || u.endsWith('$') ? '' : u; }
// The person who uses a computer, from its report (a dataset built before 1.8.2 has only runBy).
function usedBy(r) { return r.user !== undefined ? r.user : (userOf(r.runBy) ? r.runBy : ''); }
function buildModel(d) {
  const overdue = (d.roster && d.roster.settings && d.roster.settings.overdueDays) || 14;
  const latest = new Map();
  for (const r of d.reports) { const cur = latest.get(r.computer); if (!cur || when(r) > when(cur)) latest.set(r.computer, r); }
  const owner = new Map();
  // A roster entry may name its computer by name or by serial number.
  const byToken = new Map();
  const tok = (t, c) => { if (!t) return; if (!byToken.has(t)) byToken.set(t, []); if (!byToken.get(t).includes(c)) byToken.get(t).push(c); };
  for (const [c, r] of latest) { tok(c, c); tok(r.machineSerial, c); tok(r.hostname, c); }
  const people = (d.roster.people || []).map(p => {
    const q = Object.assign({}, p);
    const named = String(p.computer || '').toUpperCase().split(/[\s,;]+/).filter(Boolean);
    q.named = named;
    q.computers = [];
    for (const t of named) for (const c of (byToken.get(t) || [])) if (!q.computers.includes(c)) q.computers.push(c);
    const u = userOf(p.windowsUser);
    if (u) for (const [c, r] of latest) if (userOf(usedBy(r)) === u && !q.computers.includes(c)) q.computers.push(c);
    for (const c of q.computers) if (!owner.has(c)) owner.set(c, q);
    const reps = q.computers.map(c => latest.get(c)).sort((a, b) => when(b) - when(a));
    q.last = reps[0] || null;
    q.lastT = q.last ? when(q.last) : 0;
    q.level = reps.reduce((w, r) => LRANK[r.overall] > LRANK[w] ? r.overall : w, reps.length ? 'None' : '');
    for (const k of ['critical', 'high', 'medium', 'low', 'problems', 'policy']) q[k] = reps.reduce((s, r) => s + (r[k] || 0), 0);
    q.status = !q.last ? 'never' : (Date.now() - q.lastT > overdue * DAY ? 'overdue' : 'ok');
    q.department = q.department || 'No department';
    return q;
  });
  const extras = [];
  for (const [c, r] of latest) if (!owner.has(c)) extras.push({ id: 'x-' + c, name: '', department: 'Not in roster', computer: c, named: [c], computers: [c], last: r, lastT: when(r), level: r.overall, critical: r.critical, high: r.high, medium: r.medium, low: r.low, problems: r.problems, policy: r.policy, status: 'extra', windowsUser: usedBy(r) });
  const depts = new Map();
  const dept = n => { if (!depts.has(n)) depts.set(n, { name: n, people: 0, ok: 0, overdue: 0, never: 0, extra: 0, levels: { Critical: 0, High: 0, Medium: 0, Low: 0, None: 0 }, critical: 0, high: 0 }); return depts.get(n); };
  for (const p of people.concat(extras)) {
    const x = dept(p.department);
    x.people++; x[p.status]++;
    if (p.last) { x.levels[p.level || 'None']++; x.critical += p.critical; x.high += p.high; }
  }
  const t = { computers: latest.size, critical: 0, high: 0, medium: 0, low: 0, docs: 0, withData: 0, problems: 0, warnings: 0, programs: 0, threats: 0, policy: 0, movies: 0, torrents: 0, videos: 0, compProblems: 0, compPolicy: 0, compThreats: 0, compCrit: 0, compHigh: 0, stopped: 0, levels: { Critical: 0, High: 0, Medium: 0, Low: 0, None: 0 } };
  for (const r of latest.values()) {
    for (const k of ['critical', 'high', 'medium', 'low', 'docs', 'withData', 'problems', 'warnings', 'programs', 'threats', 'policy', 'movies', 'torrents', 'videos']) t[k] += r[k] || 0;
    t.levels[r.overall in t.levels ? r.overall : 'None']++;
    if (r.problems) t.compProblems++;
    if (r.critical) t.compCrit++;
    if (r.high) t.compHigh++;
    if (r.policy) t.compPolicy++;
    if (r.threats || r.programs) t.compThreats++;
    if (r.stopped) t.stopped++;
  }
  return { overdue, latest, owner, people, extras, depts: [...depts.values()].sort((a, b) => (b.levels.Critical - a.levels.Critical) || (b.levels.High - a.levels.High) || a.name.localeCompare(b.name)), t };
}
function personOf(c) { return S.m.owner.get(c) || null; }
function setData(d) { S.data = d; S.m = buildModel(d); }

// ------------------------------------------------------------------------------------------------
// Sign-in
// ------------------------------------------------------------------------------------------------
async function boot() {
  try {
    const st = await api('api/state');
    S.mode = 'server';
    if (st.signedIn) { await loadServer(); return start(); }
    return lockScreen(st);
  } catch {
    S.mode = 'static';
    return lockScreen({});
  }
}
async function loadServer() { setData(await api('api/portal')); }
async function loadStatic(password) {
  const r = await fetch('data.enc.json', { cache: 'no-store' });
  if (!r.ok) throw new Error('No portal data published yet (data.enc.json).');
  const env = await r.json();
  setData(await openSealed(env, password));
}

function lockScreen(st) {
  S.data = null; S.m = null; S.pw = ''; S.ghToken = ''; S.draft = null;
  const first = S.mode === 'server' && st.needsPassword;
  const pw = el('input', { type: 'password', placeholder: first ? 'New admin password (10+ characters)' : 'Portal password', autocomplete: first ? 'new-password' : 'current-password' });
  const pw2 = first ? el('input', { type: 'password', placeholder: 'Repeat the password', autocomplete: 'new-password', css: { marginTop: '10px' } }) : null;
  const err = el('div', { class: 'err' });
  const btn = el('button', { class: 'btn primary', type: 'submit' }, icon('lock'), first ? 'Set password and open' : 'Unlock portal');
  const form = el('form', {
    onsubmit: async ev => {
      ev.preventDefault(); err.textContent = ''; btn.disabled = true; btn.lastChild.textContent = 'Opening...';
      try {
        if (S.mode === 'server') {
          if (first) {
            if (!st.canSetPassword) throw new Error('Choose the first password on the server itself (http://127.0.0.1).');
            if (pw.value !== pw2.value) throw new Error('The two passwords are different.');
            await api('api/setup', { method: 'POST', body: JSON.stringify({ password: pw.value }) });
          } else await api('api/login', { method: 'POST', body: JSON.stringify({ password: pw.value }) });
          await loadServer();
        } else { await loadStatic(pw.value); S.pw = pw.value; }
        start();
      } catch (e) { err.textContent = e.message; btn.disabled = false; btn.lastChild.textContent = first ? 'Set password and open' : 'Unlock portal'; pw.select(); }
    }
  }, el('label', { for: 'pw', text: first ? 'New password' : 'Portal password' }), pw, pw2, btn, err);
  pw.id = 'pw';
  put(document.getElementById('app'), el('div', { class: 'lock' },
    el('section', { class: 'lockart', 'aria-hidden': 'true' },
      orgBlock('IFB', 'Security Assessment'),
      el('div', { class: 'pitch' },
        el('h2', { text: 'Where customer data sits on company laptops, and who can reach it.' }),
        el('p', { text: 'Personal data found by each laptop\u2019s scan (masked), security settings, IT policy, and who has not scanned yet.' })),
      fleetArt(),
      el('div', { class: 'artnote' }, icon('lock'), S.mode === 'static' ? 'AES-256 encrypted. Opened only in this browser, never stored.' : 'Admin server. Sessions end after 12 hours.')),
    el('section', { class: 'lockform' },
      el('div', { class: 'corner' }, themeButton()),
      el('div', { class: 'inner' },
        el('h1', { text: first ? 'Set the admin password' : 'Unlock the portal' }),
        el('p', { text: first ? 'Choose the password for this dashboard. Only this computer can set it.' : 'For IT security and managers. The password decrypts the latest reports here, in your browser.' }),
        form,
        el('div', { class: 'foot', text: 'The portal locks itself after 30 minutes without activity.' })))));
  pw.focus();
}
function orgBlock(name, sub) {
  const letters = String(name || 'IFB').replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase() || 'IFB';
  return el('div', { class: 'org' }, el('div', { class: 'mark', text: letters }), el('div', {}, el('b', { text: name + ' Security' }), el('span', { text: sub })));
}
// The lock screen's picture: a fleet of laptops, one square each (decoration, not data).
function fleetArt() {
  const box = el('div', { class: 'fleetart' });
  const col = { c: 'var(--crit)', h: 'var(--high)', m: 'var(--med)', g: 'var(--clean)' };
  const plan = '................g.........g......h.......g.g....................m....g.....c.........g..........g..h........m.....g...........g..........g...........m.....g.......h......';
  for (const ch of plan.slice(0, 18 * 7)) box.appendChild(ch === '.' ? el('i') : el('i', { css: { background: col[ch], opacity: ch === 'g' ? '.55' : '.9' } }));
  return box;
}
async function lock() {
  if (S.mode === 'server') { try { await api('api/logout', { method: 'POST', body: '{}' }); } catch { } }
  history.replaceState(null, '', location.pathname);
  lockScreen(S.mode === 'server' ? await api('api/state').catch(() => ({})) : {});
}
function armIdle() {
  clearTimeout(S.idleTimer);
  S.idleTimer = setTimeout(() => { if (S.data) { lock(); toast('Locked after 30 minutes without activity.'); } }, IDLE_LOCK_MS);
}
async function refresh() {
  try {
    if (S.mode === 'server') { const r = await api('api/sync', { method: 'POST', body: '{}' }).catch(e => ({ note: e.message })); await loadServer(); toast(r.note || 'Updated.'); }
    else { await loadStatic(S.pw); toast('Latest published data loaded.'); }
    render();
  } catch (e) { toast(e.message, true); }
}

// ------------------------------------------------------------------------------------------------
// Shell and routing
// ------------------------------------------------------------------------------------------------
const NAV = [
  ['Overview', [['overview', 'grid', 'Overview'], ['people', 'users', 'Employees'], ['computers', 'monitor', 'Computers']]],
  ['Investigate', [['files', 'file', 'Personal data'], ['hardening', 'sliders', 'Security settings'], ['policy', 'alert', 'Threats and IT policy']]],
  ['Manage', [['admin', 'cog', 'Roster and settings']]]
];
let shell = null;
let keysBound = false;
function start() {
  ['mousemove', 'keydown', 'click', 'scroll'].forEach(e => document.addEventListener(e, armIdle, { passive: true }));
  armIdle();
  const navEl = el('nav', { class: 'nav', 'aria-label': 'Portal' });
  const search = el('input', { type: 'search', 'aria-label': 'Search', placeholder: 'Search people, computers, files', onkeydown: e => {
    if (e.key === 'Enter' && search.value.trim()) go('#/search' + qs({ q: search.value.trim() }));
    if (e.key === 'Escape') { search.value = ''; search.blur(); }
  } });
  const fresh = el('span', { class: 'fresh' });
  const page = el('div', { class: 'page' });
  shell = { navEl, page, fresh, search };
  put(document.getElementById('app'), el('div', { class: 'shell' },
    el('aside', { class: 'side' },
      orgBlock(S.data.roster.settings.organisation || 'IFB', 'Assessment portal'),
      navEl,
      el('div', { class: 'sidefoot' }, icon('lock'), el('div', { text: S.mode === 'server' ? 'Admin server. Sessions end after 12 hours.' : 'Encrypted. Opened only in this browser; locks after 30 minutes idle.' }))),
    el('main', {},
      el('div', { class: 'top' }, el('div', { class: 'search' }, icon('search'), search, el('kbd', { text: '/' })), el('div', { class: 'spacer' }),
        fresh,
        el('button', { class: 'iconbtn', onclick: refresh, title: S.mode === 'server' ? 'Fetch new reports from GitHub' : 'Load the latest published data', 'aria-label': 'Refresh' }, icon('refresh')),
        themeButton(),
        el('button', { class: 'btn sm', onclick: lock, title: 'Lock the portal now' }, icon('lock'), 'Lock')),
      page)));
  if (!keysBound) {
    keysBound = true;
    document.addEventListener('keydown', e => {
      if (e.key !== '/' || !shell || !S.data) return;
      const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      e.preventDefault(); shell.search.focus();
    });
  }
  window.onhashchange = render;
  render();
}
function render() {
  if (!S.data || !shell) return;
  const [route, query] = (location.hash.replace(/^#\/?/, '') || 'overview').split('?');
  const parts = route.split('/').map(decodeURIComponent);
  const q = Object.fromEntries(new URLSearchParams(query || ''));
  const key = parts[0] === 'computer' ? 'computers' : (parts[0] || 'overview');
  let here = 'Overview';
  put(shell.navEl, ...NAV.map(([sect, items]) => [el('div', { class: 'sect', text: sect }), items.map(([k, ic, label]) => {
    const n = k === 'people' ? S.m.people.filter(p => p.status !== 'ok').length : k === 'files' ? S.m.t.critical : 0;
    if (key === k) here = label;
    return el('a', { href: '#/' + k, class: key === k ? 'on' : '', 'aria-current': key === k ? 'page' : null }, icon(ic), label,
      n ? el('span', { class: 'count', title: k === 'files' ? 'Critical files' : 'Overdue or never scanned' }, mark(k === 'files' ? LCOLOR.Critical : SCOLOR.overdue, 'dot'), fmt(n)) : null);
  })]).flat(2));
  S.crumb = parts[0] === 'computer';
  const grp = NAV.find(([, items]) => items.some(([k]) => k === key));
  S.section = grp ? grp[0] : 'Search';
  document.title = `${parts[0] === 'computer' ? parts[1] : grp ? here : 'Search'} \u00B7 ${S.data.roster.settings.organisation || 'IFB'} Security`;
  const built = Date.parse(S.data.builtAt);
  const stale = Date.now() - built > 2 * DAY;
  put(shell.fresh, mark(stale ? 'var(--high)' : 'var(--clean)', 'dot'), el('span', { text: 'Data ' + ago(built), title: 'Built ' + dateText(built) }));
  tipHide();
  const p = shell.page;
  put(p);
  window.scrollTo(0, 0);
  try {
    if (parts[0] === 'people') pagePeople(p, q);
    else if (parts[0] === 'computers') pageComputers(p, q);
    else if (parts[0] === 'computer') pageComputer(p, parts[1], q);
    else if (parts[0] === 'files') pageFiles(p, q);
    else if (parts[0] === 'hardening') pageHardening(p, q);
    else if (parts[0] === 'policy') pagePolicy(p);
    else if (parts[0] === 'admin') pageAdmin(p, q);
    else if (parts[0] === 'search') pageSearch(p, q);
    else pageOverview(p);
  } catch (e) { put(p, el('div', { class: 'card' }, el('h2', { text: 'Something went wrong' }), el('p', { class: 'muted', text: e.message }))); console.error(e); }
}
function head(title, sub, ...acts) {
  return el('div', { class: 'ph' }, el('div', {}, S.crumb ? null : el('div', { class: 'eyebrow', text: S.section || '' }), el('h1', { text: title }), sub ? el('div', { class: 'sub', text: sub }) : null), acts.length ? el('div', { class: 'acts' }, acts) : null);
}
// Cards carry a title and a one-line explanation; icons stay in the navigation and on buttons.
function card(title, ic, sub, ...body) {
  return el('div', { class: 'card' }, el('h2', { text: title }), sub ? el('div', { class: 'hsub', text: sub }) : el('div', { css: { height: '14px' } }), body);
}
function cardActs(title, sub, acts, ...body) {
  return el('div', { class: 'card' }, el('div', { class: 'hrow' }, el('div', {}, el('h2', { text: title }), el('div', { class: 'hsub', text: sub })), el('div', { class: 'acts' }, acts)), body);
}

// ------------------------------------------------------------------------------------------------
// Charts
// ------------------------------------------------------------------------------------------------
function legend(parts, onclick, line) {
  return el('div', { class: 'legend' }, parts.map(p => el('span', { class: onclick && p.v ? 'link' : '', onclick: onclick && p.v ? () => onclick(p) : null },
    mark(p.color, line ? 'line' : ''), p.label, p.v !== undefined ? el('b', { text: fmt(p.v) }) : null)));
}
// One whole split into parts: 8px, 2px gaps, every part named in the tooltip and the label.
function stack(parts, title) {
  const total = parts.reduce((s, p) => s + p.v, 0);
  const s = el('div', { class: 'stack' + (total ? '' : ' none'), role: 'img', 'aria-label': (title ? title + ': ' : '') + parts.map(p => `${p.label} ${p.v}`).join(', ') },
    total ? parts.filter(p => p.v).map(p => el('i', { css: { width: (100 * p.v / total) + '%', '--c': p.color } })) : null);
  return hover(s, () => ({ title, rows: total ? parts.filter(p => p.v).map(p => ({ c: p.color, box: true, v: fmt(p.v), l: p.label })) : [{ l: 'Nothing yet' }] }));
}
// Ranked bars, one color, anchored to a hairline baseline; the value sits in its own column.
function barRows(items, max, onclick) {
  if (!items.length) return el('div', { class: 'muted small', text: 'Nothing here.' });
  const m = max || Math.max(...items.map(i => i.v), 1);
  return el('div', { class: 'rows' }, items.map(i => hover(el('div', {
    class: 'brow' + (onclick ? ' link' : ''), onclick: onclick ? () => onclick(i) : null, tabindex: onclick ? 0 : null, role: onclick ? 'link' : null,
    onkeydown: onclick ? e => { if (e.key === 'Enter') onclick(i); } : null
  },
    el('div', { class: 'n' }, el('span', { text: i.label })),
    el('div', { class: 'bar' }, el('i', { css: { width: Math.max(0.6, 100 * i.v / m) + '%', '--c': i.color || 'var(--series)' } })),
    el('div', { class: 'v', text: i.text || fmt(i.v) }),
    el('div', { class: 'chev' }, onclick ? icon('chev') : null)),
  () => ({ title: i.label, rows: [{ c: i.color || 'var(--series)', box: true, v: fmt(i.v), l: i.unit || 'files' }].concat(i.tip || []) }))));
}
// Line chart: 2px lines, hairline grid, end dots, a crosshair that snaps to the nearest week.
function lineChart(labels, series, extra) {
  const W = 640, H = 230, L = 42, R = 40, T = 12, B = 28, n = labels.length;
  const max = Math.max(4, ...series.flatMap(s => s.values));
  const raw = max / 4, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(v => v >= raw);
  const top = step * 4;
  const x = i => L + (W - L - R) * (n < 2 ? 0.5 : i / (n - 1));
  const y = v => T + (H - T - B) * (1 - v / top);
  const g = [];
  for (let k = 0; k <= 4; k++) { const v = top * k / 4; g.push(svg('line', { class: k ? 'gl' : 'base', x1: L, x2: W - R, y1: y(v), y2: y(v) }), svg('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, fmt(Math.round(v)))); }
  labels.forEach((lb, i) => { if ((n - 1 - i) % 3 === 0) g.push(svg('text', { x: x(i), y: H - 8, 'text-anchor': 'middle' }, lb)); });
  const lines = series.map(s => svg('path', { class: 'ln', d: 'M' + s.values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('L'), css: { stroke: s.color } }));
  const ends = series.map(s => svg('circle', { class: 'pt', cx: x(n - 1), cy: y(s.values[n - 1]), r: 4, css: { fill: s.color } }));
  // Value at the end of each line, only where the ends sit apart; the legend and tooltip carry the rest.
  const endY = series.map(s => y(s.values[n - 1]));
  const apart = endY.every((v, i) => endY.every((w, j) => i === j || Math.abs(v - w) >= 14));
  const endLabels = apart ? series.map((s, i) => svg('text', { class: 'endl', x: x(n - 1) + 9, y: endY[i] + 4 }, fmt(s.values[n - 1]))) : [];
  const xh = svg('line', { class: 'xh', x1: 0, x2: 0, y1: T, y2: H - B, visibility: 'hidden' });
  const dots = series.map(s => svg('circle', { class: 'pt', r: 4.5, visibility: 'hidden', css: { fill: s.color } }));
  const hit = svg('rect', { class: 'hit', x: L - 10, y: 0, width: W - L - R + 20, height: H - B, tabindex: 0, 'aria-label': 'Weekly values: use the left and right arrow keys' });
  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': series.map(s => `${s.name}: ${s.values[n - 1]} this week`).join(', ') }, g, lines, xh, ends, endLabels, dots, hit);
  let cur = -1;
  const show = (i, cx, cy) => {
    cur = i;
    xh.setAttribute('x1', x(i)); xh.setAttribute('x2', x(i)); xh.setAttribute('visibility', 'visible');
    dots.forEach((d, k) => { d.setAttribute('cx', x(i)); d.setAttribute('cy', y(series[k].values[i])); d.setAttribute('visibility', 'visible'); });
    tipShow(cx, cy, { title: 'Week ending ' + labels[i], rows: series.map(s => ({ c: s.color, v: fmt(s.values[i]), l: s.name })).concat((extra || []).map(e => ({ v: fmt(e.values[i]), l: e.name }))) });
  };
  const hide = () => { cur = -1; xh.setAttribute('visibility', 'hidden'); dots.forEach(d => d.setAttribute('visibility', 'hidden')); tipHide(); };
  const at = i => { const r = root.getBoundingClientRect(); return [r.left + x(i) * r.width / W, r.top + y(Math.max(...series.map(s => s.values[i]))) * r.height / H]; };
  hit.addEventListener('pointermove', e => {
    const r = root.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width;
    show(Math.max(0, Math.min(n - 1, Math.round((px - L) / ((W - L - R) / Math.max(1, n - 1))))), e.clientX, e.clientY);
  });
  hit.addEventListener('pointerleave', hide);
  hit.addEventListener('blur', hide);
  hit.addEventListener('focus', () => show(n - 1, ...at(n - 1)));
  hit.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const i = Math.max(0, Math.min(n - 1, (cur < 0 ? n - 1 : cur) + (e.key === 'ArrowRight' ? 1 : -1)));
    show(i, ...at(i));
  });
  return el('div', { class: 'chart' }, root);
}
// The fleet: one square per computer, colored by its latest result, most serious first.
function waffle(list) {
  const box = el('div', { class: 'waffle' + (list.length > 150 ? ' dense' : list.length <= 48 ? ' big' : ''), 'aria-label': 'Computers by the result of their latest scan' });
  for (const r of list) {
    const per = personOf(r.computer), c = LCOLOR[r.overall] || LCOLOR.None;
    box.appendChild(hover(el('button', { type: 'button', 'aria-label': `${r.computer}, ${lname(r.overall)}`, css: { '--c': c }, onclick: () => go('#/computer/' + encodeURIComponent(r.computer)) }),
      () => ({ title: r.computer + (per && per.name ? ' \u00B7 ' + per.name : ''), rows: [
        { c, box: true, v: lname(r.overall), l: 'latest scan, ' + ago(when(r)) },
        { v: fmt(r.critical), l: 'Critical files' }, { v: fmt(r.high), l: 'High files' }] })));
  }
  return box;
}
// Fleet as it stood at the end of each of the last 12 weeks (latest report of each computer then).
function trend() {
  const weeks = 12, now = Date.now(), labels = [], crit = [], high = [], reporting = [];
  const byC = new Map();
  for (const r of S.data.reports) { if (!byC.has(r.computer)) byC.set(r.computer, []); byC.get(r.computer).push(r); }
  for (const list of byC.values()) list.sort((a, b) => when(a) - when(b));
  for (let i = weeks - 1; i >= 0; i--) {
    const end = now - i * 7 * DAY;
    labels.push(new Date(end).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }));
    let c = 0, h = 0, n = 0;
    for (const list of byC.values()) {
      let last = null; for (const r of list) { if (when(r) <= end) last = r; else break; }
      if (last) { c += last.critical; h += last.high; n++; }
    }
    crit.push(c); high.push(h); reporting.push(n);
  }
  return { labels, crit, high, reporting };
}

// ------------------------------------------------------------------------------------------------
// Overview: what a manager needs at a glance
// ------------------------------------------------------------------------------------------------
// A stat cell: label with its severity mark, one number, one line of context. The number stays ink.
function kpi(label, ic, value, cap, color, onclick) {
  return el('div', { class: 'stat' + (onclick ? ' link' : ''), onclick, tabindex: onclick ? 0 : null, role: onclick ? 'link' : null, onkeydown: onclick ? e => { if (e.key === 'Enter') onclick(); } : null },
    el('div', { class: 'lab' }, color ? mark(color) : null, label),
    el('div', { class: 'val', text: value }), cap ? el('div', { class: 'cap', text: cap }) : null,
    onclick ? el('div', { class: 'go' }, icon('arrow')) : null);
}
function stats(...cells) { return el('div', { class: 'stats' }, cells); }

function pageOverview(p) {
  const m = S.m, t = m.t, roster = m.people.length, org = S.data.roster.settings.organisation || 'IFB';
  const upToDate = m.people.filter(x => x.status === 'ok').length;
  const late = m.people.filter(x => x.status === 'overdue').length, never = m.people.filter(x => x.status === 'never').length;
  const atRisk = t.levels.Critical + t.levels.High;
  const worst = t.levels.Critical ? 'Critical' : t.levels.High ? 'High' : t.levels.Medium ? 'Medium' : 'None';
  const verdict = { Critical: 'At risk', High: 'Action needed', Medium: 'Needs attention', None: 'Under control' }[worst];
  const heroL = t.critical ? 'Critical' : t.high ? 'High' : '';
  const heroN = heroL === 'Critical' ? t.critical : heroL === 'High' ? t.high : 0;
  const heroC = heroL === 'Critical' ? t.compCrit : heroL === 'High' ? t.compHigh : 0;
  const fleet = [...m.latest.values()].sort(byRisk);
  const sentence = !t.computers ? 'No computer has sent a report yet. Results appear here after the first scans.'
    : `${fmt(atRisk)} of ${fmt(t.computers)} computers hold exposed customer data. ${pct(t.critical, t.docs)} of the ${fmt(t.docs)} documents read are Critical` +
      (heroL === 'Critical' && t.high ? `, and ${fmt(t.high)} more files are High.` : '.');

  add(p, [
    head('Security posture', `${org} \u00B7 the latest scan of each of ${fmt(t.computers)} computers, from ${fmt(S.data.reports.length)} reports. Data built ${dateText(Date.parse(S.data.builtAt))}.`,
      el('button', { class: 'btn', onclick: () => window.print() }, icon('download'), 'Print or save as PDF')),
    el('section', { class: 'card hero' },
      el('div', { class: 'main' },
        el('div', { class: 'verdict ' + worst }, mark(LCOLOR[worst]), verdict),
        el('div', { class: 'herofig' }, el('div', { class: 'big', text: fmt(heroN) }),
          el('div', { class: 'what' }, el('b', { text: heroL ? `${heroL} files` : 'Critical or High files' }),
            el('span', { text: heroL ? `on ${fmt(heroC)} of ${fmt(t.computers)} computers` : 'nothing exposed in the latest scans' }))),
        el('p', { text: sentence }),
        el('div', { class: 'heroacts' },
          heroL ? el('a', { class: 'btn primary', href: '#/files' + qs({ level: heroL }) }, `Review the ${heroL} files`, icon('arrow')) : null,
          el('a', { class: 'btn', href: '#/computers' }, 'All computers'))),
      el('div', { class: 'fleet' },
        el('div', { class: 'fh' }, el('b', { text: 'The fleet' }), el('span', { text: t.computers ? `${fmt(t.computers)} computers, one square each` : 'No reports yet' })),
        waffle(fleet),
        legend(LEVELS.map(l => ({ label: lname(l), v: t.levels[l], color: LCOLOR[l], l })), x => go('#/computers' + qs({ level: x.l }))))),
    el('div', { class: 'mt' }, stats(
      kpi('High files', 'file', fmt(t.high), `on ${fmt(t.compHigh)} computers`, LCOLOR.High, () => go('#/files?level=High')),
      kpi('Files with personal data', 'eye', fmt(t.withData), `${pct(t.withData, t.docs)} of ${fmt(t.docs)} documents read`, 'var(--series)', () => go('#/files')),
      kpi('Scanned on time', 'activity', roster ? pct(upToDate, roster, 0) : '\u2013', roster ? `${fmt(late)} overdue, ${fmt(never)} never scanned` : 'Add employees to the roster',
        roster ? (late + never ? SCOLOR.overdue : SCOLOR.ok) : null, () => go(roster ? '#/people?status=due' : '#/admin')),
      kpi('Settings to fix', 'sliders', fmt(t.compProblems), `computers \u00B7 ${fmt(t.problems)} problems, ${fmt(t.warnings)} warnings`, t.compProblems ? 'var(--crit)' : LCOLOR.None, () => go('#/hardening')),
      kpi('Threats and IT policy', 'bug', fmt(t.threats + t.programs + t.policy), `${fmt(t.threats)} detections, ${fmt(t.programs)} programs, ${fmt(t.policy)} policy`,
        t.threats ? LCOLOR.Critical : t.programs || t.policy ? LCOLOR.Medium : LCOLOR.None, () => go('#/policy')))),
    el('div', { class: 'grid g32 mt' },
      card('Needs attention', null, 'Most serious first. Each line opens the list behind it.', todoList(late, never)),
      card('Personal data found', null, 'Files holding each kind of data, on all computers.',
        barRows(dataTypes().slice(0, 9).map(x => ({ label: x.name, v: x.files, type: x.type })), 0, i => go('#/files' + qs({ data: i.type }))))),
    el('div', { class: 'grid g32 mt' },
      trendCard(),
      card('Who can reach those files', null, 'Where flagged files sit, beyond their owner.',
        barRows(exposures().slice(0, 7).map(x => ({ label: x.name, v: x.files })), 0, i => go('#/files' + qs({ exp: i.label }))))),
    el('div', { class: 'grid g32 mt' },
      card('Risk by department', null, 'Each department\u2019s computers by their latest result, and employees never scanned.', deptChart()),
      card('Security settings that fail most', null, 'Number of computers where the check failed.',
        barRows(hardeningList().filter(h => h.problem || h.warning).slice(0, 7).map(h => ({ label: h.check, v: h.problem, color: 'var(--crit)', unit: 'computers fail it',
          tip: h.warning ? [{ v: fmt(h.warning), l: 'more with a warning' }] : [] })), t.computers, i => go('#/hardening' + qs({ check: i.label }))))),
    el('div', { class: 'mt' }, cardActs('Riskiest computers', 'Most Critical and High files first. Click a row for the full report.',
      el('a', { class: 'btn sm', href: '#/computers' }, 'All computers', icon('arrow')), computersTable(fleet.slice(0, 10), 'top')))
  ]);
}
// What a manager should do next, most serious first.
function todoList(late, never) {
  const m = S.m, t = m.t, items = [];
  const topTypes = lvl => {
    const c = {};
    for (const f of S.data.files) if (f.l === lvl) for (const ty of f.t) c[ty] = (c[ty] || 0) + 1;
    const names = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => (S.data.typeNames[k] || k).replace(/ number$/, ''));
    return names.length ? ' \u00B7 mostly ' + names.join(', ') : '';
  };
  if (t.critical) items.push({ l: 'Critical', n: t.critical, t: 'Critical files to delete or protect', s: `On ${fmt(t.compCrit)} computers${topTypes('Critical')}`, href: '#/files?level=Critical' });
  if (t.threats) items.push({ l: 'Critical', n: t.threats, t: 'Antivirus detections in the last 30 days', s: 'Check those computers and what was quarantined', href: '#/policy' });
  if (t.high) items.push({ l: 'High', n: t.high, t: 'High files to review', s: `On ${fmt(t.compHigh)} computers${topTypes('High')}`, href: '#/files?level=High' });
  if (m.people.length && late + never) items.push({ l: 'High', c: SCOLOR.overdue, n: late + never, t: 'Employees overdue or never scanned', s: `${fmt(late)} overdue, ${fmt(never)} never \u00B7 a scan is due every ${m.overdue} days`, href: '#/people?status=due' });
  if (t.stopped) items.push({ l: 'Medium', n: t.stopped, t: 'Scans that stopped early', s: 'Not every folder was read: those computers may hold more than they show', href: '#/computers?scan=stopped' });
  if (t.compProblems) { const h = hardeningList()[0]; items.push({ l: 'High', c: 'var(--crit)', n: t.compProblems, t: 'Computers with security settings to fix', s: h && h.problem ? `Most often: ${h.check}` : `${fmt(t.problems)} problems`, href: '#/hardening' }); }
  if (t.programs) items.push({ l: 'High', n: t.programs, t: 'Suspicious programs', s: 'Programs disguised as documents, or hidden', href: '#/policy' });
  if (t.policy) items.push({ l: 'Medium', n: t.policy, t: 'IT policy items', s: `${fmt(t.movies)} movies, ${fmt(t.videos)} long videos, ${fmt(t.torrents)} torrent items`, href: '#/policy' });
  if (m.extras.length) items.push({ l: 'Low', c: SCOLOR.extra, n: m.extras.length, t: m.people.length ? 'Computers not in the roster' : 'Computers without an owner',
    s: m.people.length ? 'Add them so their scans count for an employee' : 'Add the roster to see who has scanned and who has not', href: m.people.length ? '#/people?status=extra' : '#/admin' });
  if (!items.length) return el('div', { class: 'allclear' }, mark(LCOLOR.None, 'dot'), 'Nothing needs attention in the latest scans.');
  return el('div', { class: 'todo' }, items.slice(0, 7).map(x => el('a', { href: x.href },
    mark(x.c || LCOLOR[x.l]), el('div', { class: 'n', text: fmt(x.n) }), el('div', { class: 't' }, el('b', { text: x.t }), el('span', { text: x.s })), el('div', { class: 'chev' }, icon('chev')))));
}
// The weekly trend, as a chart or as the same numbers in a table.
function trendCard() {
  const tr = trend();
  const series = [{ name: 'Critical files', color: LCOLOR.Critical, values: tr.crit }, { name: 'High files', color: LCOLOR.High, values: tr.high }];
  const body = el('div'), seg = el('div', { class: 'seg mini' });
  let mode = 'chart';
  const draw = () => {
    put(seg, ...[['chart', 'Chart'], ['table', 'Table']].map(([k, l]) => el('button', { class: mode === k ? 'on' : '', 'aria-pressed': String(mode === k), onclick: () => { mode = k; draw(); } }, l)));
    put(body, mode === 'chart'
      ? [lineChart(tr.labels, series, [{ name: 'computers reporting', values: tr.reporting }]), legend(series.map(s => ({ label: s.name + ' this week', color: s.color, v: s.values[s.values.length - 1] })), null, true)]
      : el('div', { class: 'tw' }, el('table', {},
        el('thead', {}, el('tr', {}, ['Week ending', 'Critical files', 'High files', 'Computers reporting'].map((h, i) => el('th', { class: i ? 'num' : '', text: h })))),
        el('tbody', {}, tr.labels.map((lb, i) => el('tr', {}, el('td', { text: lb }), el('td', { class: 'num', text: fmt(tr.crit[i]) }), el('td', { class: 'num', text: fmt(tr.high[i]) }), el('td', { class: 'num', text: fmt(tr.reporting[i]) }))).reverse()))));
  };
  draw();
  return cardActs('Exposure trend', 'Critical and High files on all computers at the end of each week, last 12 weeks.', seg, body);
}
function deptChart() {
  const rows = S.m.depts;
  if (!rows.length) return el('div', { class: 'muted', text: 'No data yet.' });
  const parts = d => LEVELS.map(l => ({ label: lname(l), v: d.levels[l], color: LCOLOR[l] })).concat([{ label: 'Never scanned', v: d.never, color: 'var(--none)' }]);
  return el('div', {}, el('div', { class: 'rows' }, rows.slice(0, 12).map(d => el('div', { class: 'stackrow link', onclick: () => go('#/people' + qs({ dept: d.name })) },
    el('div', { class: 'n', title: d.name, text: d.name }),
    stack(parts(d), d.name),
    el('div', { class: 'r' }, el('b', { text: fmt(d.people) }), d.overdue + d.never ? ` people \u00B7 ${fmt(d.overdue + d.never)} due` : ' people')))),
  legend(LEVELS.map(l => ({ label: lname(l), color: LCOLOR[l], v: rows.reduce((s, d) => s + d.levels[l], 0) })).concat([{ label: 'Never scanned', color: 'var(--none)', v: rows.reduce((s, d) => s + d.never, 0) }])));
}
function byRisk(a, b) { return (LRANK[b.overall] - LRANK[a.overall]) || (b.critical - a.critical) || (b.high - a.high) || (b.problems - a.problems) || a.computer.localeCompare(b.computer); }
function dataTypes() {
  const m = {};
  for (const [c, d] of Object.entries(S.data.computers)) for (const x of d.pia.dataTypes) { m[x.type] = m[x.type] || { type: x.type, name: S.data.typeNames[x.type] || x.name, files: 0, computers: 0 }; m[x.type].files += x.files; m[x.type].computers++; }
  return Object.values(m).sort((a, b) => b.files - a.files);
}
function exposures() {
  const m = {};
  for (const d of Object.values(S.data.computers)) for (const x of d.pia.exposure) { m[x.name] = m[x.name] || { name: x.name, files: 0 }; m[x.name].files += x.files; }
  return Object.values(m).sort((a, b) => b.files - a.files);
}
function hardeningList() {
  const m = {};
  for (const [c, d] of Object.entries(S.data.computers)) for (const x of d.checks) {
    const k = x.check; m[k] = m[k] || { check: k, area: x.area, problem: 0, warning: 0, ok: 0, other: 0, list: [] };
    if (x.status === 'Problem') m[k].problem++; else if (x.status === 'Warning') m[k].warning++; else if (x.status === 'OK') m[k].ok++; else m[k].other++;
    m[k].list.push({ computer: c, status: x.status, detail: x.detail });
  }
  return Object.values(m).sort((a, b) => (b.problem - a.problem) || (b.warning - a.warning) || a.check.localeCompare(b.check));
}

// ------------------------------------------------------------------------------------------------
// Sortable table
// ------------------------------------------------------------------------------------------------
function sortTable(key, cols, items, opts) {
  opts = opts || {};
  const st = S.view[key] = S.view[key] || { by: opts.by || null, dir: opts.dir || -1 };
  const wrap = el('div');
  const draw = () => {
    const col = cols.find(c => c.label === st.by && c.sort);
    const list = col ? items.slice().sort((a, b) => { const x = col.sort(a), y = col.sort(b); return (x > y ? 1 : x < y ? -1 : 0) * st.dir; }) : items;
    const shown = opts.limit ? list.slice(0, opts.limit) : list;
    put(wrap, el('div', { class: 'tw' }, el('table', {},
      el('thead', {}, el('tr', {}, cols.map(c => el('th', {
        class: (c.num ? 'num ' : '') + (c.sort ? 'sort' : ''), onclick: c.sort ? () => { if (st.by === c.label) st.dir = -st.dir; else { st.by = c.label; st.dir = c.num ? -1 : 1; } draw(); } : null
      }, c.mk ? mark(LCOLOR[c.mk], 'hmk') : null, c.label, st.by === c.label ? el('span', { class: 'arr', text: st.dir > 0 ? '\u25B2' : '\u25BC' }) : null)))),
      el('tbody', {}, shown.length ? shown.map(it => el('tr', { class: opts.onclick ? 'click' : '', onclick: opts.onclick ? () => opts.onclick(it) : null }, cols.map(c => el('td', { class: (c.num ? 'num ' : '') + (c.cls || '') }, c.render(it)))))
        : el('tr', {}, el('td', { colspan: cols.length, class: 'empty', text: opts.empty || 'Nothing to show.' }))))));
  };
  draw();
  return wrap;
}
const COL = {
  computer: { label: 'Computer', sort: r => r.computer, render: r => el('span', { class: 'mono nowrap', text: r.computer }) },
  serial: { label: 'Serial no.', sort: r => r.machineSerial || '~', render: r => el('span', { class: 'mono small nowrap', title: [r.maker, r.model].filter(Boolean).join(' '), text: r.machineSerial || '-' }) },
  person: { label: 'Employee', sort: r => (personOf(r.computer) || {}).name || '~', render: r => { const p = personOf(r.computer); return p ? el('div', {}, el('div', { text: p.name || '-' }), el('div', { class: 'small muted', text: p.department })) : el('span', { class: 'badge b-extra', text: 'Not in roster' }); } },
  result: { label: 'Result', sort: r => LRANK[r.overall], render: r => levelBadge(r.overall) },
  crit: { label: 'Critical', num: true, mk: 'Critical', sort: r => r.critical, render: r => cnum(r.critical, 'Critical') },
  high: { label: 'High', num: true, mk: 'High', sort: r => r.high, render: r => cnum(r.high, 'High') },
  med: { label: 'Medium', num: true, mk: 'Medium', sort: r => r.medium, render: r => cnum(r.medium, 'Medium') },
  probs: { label: 'Settings', num: true, sort: r => r.problems, render: r => cnum(r.problems, 'High') },
  policy: { label: 'IT policy', num: true, sort: r => r.policy, render: r => cnum(r.policy, 'Medium') },
  last: { label: 'Last scan', sort: r => when(r), render: r => el('div', {}, el('div', { class: 'nowrap', title: dateText(when(r)), text: ago(when(r)) }), r.stopped ? el('div', { class: 'small nowrap stopnote' }, mark('var(--med)'), 'Stopped early') : null) },
  ver: { label: 'Version', sort: r => r.version, render: r => el('span', { class: 'muted small', text: r.version }) }
};
function computersTable(list, compact) {
  const cols = compact === 'top' ? [COL.computer, COL.person, COL.result, COL.crit, COL.high, COL.med, COL.probs, COL.policy, COL.last] : compact ? [COL.computer, COL.person, COL.result, COL.crit, COL.high] : [COL.computer, COL.serial, COL.person, COL.result, COL.crit, COL.high, COL.med, COL.probs, COL.policy, COL.last, COL.ver];
  return sortTable(compact ? 'cmp-' + compact : 'cmpAll', cols, list, { onclick: r => go('#/computer/' + encodeURIComponent(r.computer)), empty: 'No computer has sent a report yet.' });
}

// ------------------------------------------------------------------------------------------------
// Employees (roster status)
// ------------------------------------------------------------------------------------------------
function pagePeople(p, q) {
  const m = S.m;
  const all = m.people.concat(m.extras);
  const st = { status: q.status || '', dept: q.dept || '', text: q.q || '' };
  const holder = el('div');
  const counts = { '': all.length, ok: 0, due: 0, never: 0, extra: 0 };
  for (const x of all) { counts[x.status === 'overdue' || x.status === 'never' ? 'due' : x.status]++; if (x.status === 'never') counts.never++; }
  counts.due = all.filter(x => x.status === 'overdue' || x.status === 'never').length;
  const seg = el('div', { class: 'seg' });
  const segs = [['', 'All'], ['ok', 'Up to date'], ['due', 'Overdue or never'], ['extra', 'Not in roster']];
  const drawSeg = () => put(seg, ...segs.map(([k, label]) => el('button', { class: st.status === k ? 'on' : '', onclick: () => { st.status = k; drawSeg(); draw(); } }, label, el('span', { class: 'n', text: fmt(counts[k]) }))));
  const dept = el('select', { onchange: () => { st.dept = dept.value; draw(); } }, el('option', { value: '', text: 'All departments' }), m.depts.map(d => el('option', { value: d.name, text: `${d.name} (${d.people})`, selected: d.name === st.dept })));
  const search = el('input', { type: 'search', placeholder: 'Search name, employee ID, computer...', value: st.text, oninput: () => { st.text = search.value.toLowerCase(); draw(); } });
  const filtered = () => all.filter(x => (!st.status || (st.status === 'due' ? (x.status === 'overdue' || x.status === 'never') : x.status === st.status)) && (!st.dept || x.department === st.dept) &&
    (!st.text || [x.name, x.employeeId, x.computer, x.windowsUser, x.email, x.department, x.location].join(' ').toLowerCase().includes(st.text)));
  const cols = [
    { label: 'Employee', sort: x => x.name || '~', render: x => el('div', {}, el('div', { class: 'fname', text: x.name || '(unknown user)' }), el('div', { class: 'small muted', text: [x.employeeId, x.email].filter(Boolean).join(' \u00B7 ') || (x.windowsUser || '') })) },
    { label: 'Department', sort: x => x.department, render: x => el('div', {}, el('div', { text: x.department }), x.location ? el('div', { class: 'small muted', text: x.location }) : null) },
    { label: 'Computer', sort: x => x.named.join(','), render: x => el('span', { class: 'mono nowrap', text: (x.computers.length ? x.computers : x.named).join(', ') || '-' }) },
    { label: 'Status', sort: x => ({ never: 0, overdue: 1, extra: 2, ok: 3 })[x.status], render: x => statusBadge(x.status) },
    { label: 'Last scan', sort: x => x.lastT, render: x => el('span', { class: 'nowrap', title: dateText(x.lastT), text: x.lastT ? ago(x.lastT) : 'never' }) },
    { label: 'Result', sort: x => LRANK[x.level] || -1, render: x => x.level ? levelBadge(x.level) : el('span', { class: 'dim', text: '-' }) },
    { label: 'Critical', num: true, sort: x => x.critical, render: x => cnum(x.critical, 'Critical') },
    { label: 'High', num: true, sort: x => x.high, render: x => cnum(x.high, 'High') },
    { label: 'Settings', num: true, sort: x => x.problems, render: x => cnum(x.problems, 'High') },
    { label: '', render: x => el('div', { class: 'rowacts' }, x.computers.length ? reportButton(x, true) : null, x.status === 'extra' ? el('button', { class: 'btn sm nowrap', title: 'Add this computer to the roster', onclick: ev => { ev.stopPropagation(); addToRoster(x); } }, icon('plus'), 'Add') : null) }
  ];
  const draw = () => put(holder, sortTable('people', cols, filtered(), { by: 'Status', dir: 1, onclick: x => { if (x.computers.length) go('#/computer/' + encodeURIComponent(x.computers[0])); }, empty: all.length ? 'No one matches.' : 'The roster is empty. Add employees under Roster and settings.' }));
  drawSeg(); draw();
  add(p, [
    head('Employees', `Everyone expected to run the assessment. A scan older than ${m.overdue} days is overdue. Computers that sent a report but are not in the roster are listed too.`,
      el('button', { class: 'btn', onclick: () => exportPeople(filtered()) }, icon('download'), 'Export CSV'),
      el('button', { class: 'btn primary', onclick: () => go('#/admin') }, icon('users'), 'Edit roster')),
    stats(
      kpi('In the roster', 'users', fmt(m.people.length), `${fmt(m.depts.filter(d => d.name !== 'Not in roster').length)} department(s)`),
      kpi('Up to date', 'check', fmt(m.people.filter(x => x.status === 'ok').length), `scanned in the last ${m.overdue} days`, 'var(--clean)'),
      kpi('Overdue', 'activity', fmt(m.people.filter(x => x.status === 'overdue').length), 'last scan too old', 'var(--high)'),
      kpi('Never scanned', 'alert', fmt(m.people.filter(x => x.status === 'never').length), 'no report from their computer', 'var(--crit)')),
    el('div', { class: 'card mt' }, el('div', { class: 'filters' }, seg, dept, search), holder)
  ]);
}
function exportPeople(list) {
  download('employees-security-status.csv', toCsv(['Name', 'Employee ID', 'Department', 'Location', 'Computer', 'Windows user', 'E-mail', 'Status', 'Last scan', 'Result', 'Critical', 'High', 'Medium', 'Low', 'Setting problems', 'IT policy'],
    list.map(x => [x.name, x.employeeId, x.department, x.location, (x.computers.length ? x.computers : x.named).join(' '), x.windowsUser, x.email, STATUS[x.status], x.lastT ? new Date(x.lastT).toISOString() : '', x.level, x.critical, x.high, x.medium, x.low, x.problems, x.policy])));
}
// ------------------------------------------------------------------------------------------------
// The employee's report: the files with personal data on their computer(s), worst first, in plain
// words, with what to do. One HTML file that IT sends them; it opens in any browser, prints, and saves
// as PDF. It holds the path and the kind and number of values, never the values (not even masked):
// enough to find the file, nothing more to leak. Every value is escaped, and the file's own policy
// lets no script run.
// ------------------------------------------------------------------------------------------------
const RLEVEL = {
  Critical: ['Act today', 'A lot of personal data: ID or bank numbers of many people, or a list of customers.'],
  High: ['Act this week', 'The full ID details of at least one person, or contact details of many people.'],
  Medium: ['Review it', 'Some personal data, such as a few ID numbers, or a password.'],
  Low: ['Check it', 'A little personal data. Keep the file only if your work needs it.']
};
const RCOLOR = { Critical: '#c41e3a', High: '#f2762e', Medium: '#f6c431', Low: '#257de0' };
function hx(v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
function sizeText(kb) { return kb >= 1024 ? (kb / 1024).toFixed(1) + ' MB' : Math.max(1, Math.round(kb)) + ' KB'; }
function foundText(x) {
  const n = x.t && x.t.startsWith('CustomerList') ? fmt(x.c) + ' rows' : fmt(x.c);
  return x.n + ' \u00D7 ' + n + (x.a ? ' or more' : '') + (x.q === 'Low' ? ' (may be a false alarm)' : '');
}
// x: an employee (people or extras), or { name: '', computers: [name], windowsUser } for a computer.
function reportOf(x) {
  const org = S.data.roster.settings.organisation || 'IFB';
  const comps = (x.computers || []).filter(c => S.m.latest.has(c));
  const many = comps.length > 1;
  const files = S.data.files.filter(f => comps.includes(f.c));
  const who = x.name || x.windowsUser || comps.join(', ') || 'Unknown';
  const today = new Date().toISOString().slice(0, 10);
  const count = l => files.filter(f => f.l === l).length;
  const scans = comps.map(c => {
    const r = S.m.latest.get(c), d = S.data.computers[c] || {};
    return '<li><b>' + hx(c) + '</b>: scanned ' + hx(dateText(when(r))) +
      (d.filesShown < d.filesTotal ? '. This list holds the ' + fmt(d.filesShown) + ' most serious of its ' + fmt(d.filesTotal) + ' flagged files: ask IT for the rest' : '') +
      (r.stopped ? '. That scan did not read every folder, so there may be more' : '') + '.</li>';
  }).join('');
  let n = 0;
  const sections = ['Critical', 'High', 'Medium', 'Low'].map(l => {
    const rows = files.filter(f => f.l === l);
    if (!rows.length) return '';
    return '<section class="lv" style="border-color:' + RCOLOR[l] + '"><h2><span class="sq" style="background:' + RCOLOR[l] + '"></span>' + l + ': ' + RLEVEL[l][0] +
      ' <span class="n">' + fmt(rows.length) + ' file' + (rows.length === 1 ? '' : 's') + '</span></h2><p class="what">' + hx(RLEVEL[l][1]) + '</p>' +
      '<table><thead><tr><th class="no">#</th><th class="cf">File and where it is</th><th class="cw">What is in it</th><th class="cx">Who else can reach it</th><th class="r cd">Changed</th><th class="r cz">Size</th></tr></thead><tbody>' +
      rows.map(f => {
        const cut = f.p.lastIndexOf('\\');
        return '<tr><td class="no">' + (++n) + '</td><td><div class="fn">' + hx(f.p.slice(cut + 1)) + '</div><div class="path">' + hx(many ? f.c + ': ' : '') + hx(cut > 0 ? f.p.slice(0, cut) : '') + '</div></td>' +
          '<td>' + f.f.map(x => hx(foundText(x))).join('<br>') + (f.r ? '<div class="muted">' + hx(f.r) + '</div>' : '') + '</td>' +
          '<td>' + (f.x.length ? f.x.map(hx).join('<br>') : '<span class="muted">-</span>') + '</td>' +
          '<td class="r">' + hx(f.m || '-') + '</td><td class="r">' + (f.z ? sizeText(f.z) : '-') + '</td></tr>';
      }).join('') + '</tbody></table></section>';
  }).join('');
  const sum = ['Critical', 'High', 'Medium', 'Low'].map(l => '<div class="k"><span class="sq" style="background:' + RCOLOR[l] + '"></span><b>' + fmt(count(l)) + '</b> ' + l + '</div>').join('');
  const html = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"><title>Personal data on your computer - ' + hx(who) + '</title><style>' +
    'body{font:14px/1.5 "Segoe UI",system-ui,-apple-system,sans-serif;color:#191919;background:#fff;margin:0}main{max-width:1080px;margin:0 auto;padding:32px 28px 48px}' +
    'h1{font-size:24px;margin:0 0 4px;letter-spacing:-.01em}h2{font-size:17px;margin:0 0 2px;display:flex;align-items:center;gap:8px}h3{font-size:15px;margin:0 0 6px}' +
    '.meta{color:#666;margin:0 0 20px}.box{border:1px solid #e8e8e5;border-radius:10px;padding:16px 20px;margin:0 0 18px}.box p{margin:0 0 8px}.box ol,.box ul{margin:4px 0 0;padding-left:20px}.box li{margin:3px 0}' +
    '.sum{display:flex;flex-wrap:wrap;gap:10px 26px;margin:0 0 18px}.k{display:flex;align-items:center;gap:6px;font-size:15px}.k b{font-size:20px}' +
    '.sq{display:inline-block;width:10px;height:10px;border-radius:2px;flex:none}.lv{border-left:4px solid;padding:2px 0 0 14px;margin:26px 0 0}.n{color:#666;font-weight:400;font-size:14px}.what{color:#3b3b39;margin:0 0 10px}' +
    'table{width:100%;border-collapse:collapse;font-size:13px;table-layout:fixed}.cf{width:40%}.cw{width:26%}.cx{width:16%}.cd{width:92px}.cz{width:72px}th{text-align:left;font-weight:600;color:#666;border-bottom:1px solid #d5d5d0;padding:6px 8px}td{border-bottom:1px solid #e8e8e5;padding:7px 8px;vertical-align:top}' +
    '.no{width:28px;color:#8f8f8a}.r{text-align:right;white-space:nowrap}.fn{font-weight:600;word-break:break-word}.path{font-family:Consolas,"Cascadia Mono",monospace;font-size:12px;color:#3b3b39;word-break:break-all}.muted{color:#8f8f8a}' +
    '.ok{font-size:16px}.foot{color:#666;font-size:12px;margin-top:30px;border-top:1px solid #e8e8e5;padding-top:12px}' +
    '@media print{main{padding:0}@page{margin:14mm}tr{break-inside:avoid}thead{display:table-header-group}.lv{break-before:auto}}' +
    '</style></head><body><main>' +
    '<h1>Files with personal data on your computer</h1>' +
    '<p class="meta">' + [hx(who), x.employeeId ? 'Employee ID ' + hx(x.employeeId) : '', hx(x.department && x.department !== 'Not in roster' ? x.department : ''), 'Prepared ' + hx(dateText(Date.now()).split(',')[0]) + ' by ' + hx(org) + ' IT Security'].filter(Boolean).join(' &middot; ') + '</p>' +
    (files.length ?
      '<div class="box"><p><b>Why you are getting this.</b> The company security check found the files below on your computer. They hold personal data of customers or colleagues, such as Aadhaar, PAN, bank or phone numbers. If such a file leaks (a lost laptop, malware, an e-mail to the wrong person), the people in it can be cheated or have their identity misused, and the company is responsible for it under India\'s Digital Personal Data Protection Act, 2023.</p>' +
      '<h3>What to do</h3><ol>' +
      '<li>Start with the <b>Critical</b> files today, then the <b>High</b> ones this week.</li>' +
      '<li>If your work no longer needs a file, delete it, then empty the Recycle Bin.</li>' +
      '<li>If you need it, keep one copy only, in the place IT has approved for customer data, and delete the other copies: Downloads, Desktop, saved e-mail attachments, WhatsApp and other chat downloads, USB drives.</li>' +
      '<li>Never send these files to a personal e-mail, WhatsApp, a personal cloud drive or a USB drive.</li>' +
      '<li>Where the list says that others can reach a file (a shared folder, Everyone, OneDrive), stop the sharing or move the file.</li>' +
      '<li>Not sure whether a file is needed? Ask IT before you delete it. The next scan checks again by itself, and a file you removed drops off the list.</li>' +
      '</ol></div><div class="sum">' + sum + '</div>' + sections
      : comps.some(c => S.m.latest.get(c).stopped)
        ? '<div class="box ok">No files with personal data were found in the folders the latest scan read. It stopped before it had read every folder; the next scan checks the rest.</div>'
        : '<div class="box ok">No files with personal data were found on your computer in the latest scan. Thank you for keeping it that way.</div>') +
    '<div class="foot"><p>Based on the latest scan of: </p><ul>' + scans + '</ul><p>This report lists only where each file is and what kind of data it holds; the values themselves are not in it. It is meant for ' + hx(who) + ' and ' + hx(org) + ' IT only: do not forward it.</p></div>' +
    '</main></body></html>';
  return { html, name: ('Personal-data-files_' + who + '_' + today).replace(/[\\/:*?"<>|\s]+/g, '-') + '.html' };
}
function downloadReport(x) {
  const rep = reportOf(x);
  download(rep.name, rep.html, 'text/html;charset=utf-8');
}
function reportButton(x, small) {
  return el('button', { class: 'btn nowrap' + (small ? ' sm' : ''), title: 'Download a report for this person: the files with personal data on their computer and what to do about them', onclick: ev => { ev.stopPropagation(); downloadReport(x); } }, icon('download'), small ? 'Report' : 'Download report');
}
function addToRoster(x) {
  draftRoster();
  S.draft.people.push({ id: Math.random().toString(16).slice(2, 14), name: '', employeeId: '', department: '', location: '', computer: x.computer, windowsUser: x.windowsUser || '', email: '', notes: '' });
  S.draft.dirty = true;
  go('#/admin');
  toast(`Added ${x.computer} to the roster draft: fill in the name and department, then save.`);
}

// ------------------------------------------------------------------------------------------------
// Computers
// ------------------------------------------------------------------------------------------------
function pageComputers(p, q) {
  const list = [...S.m.latest.values()].sort(byRisk);
  const st = { level: q.level || '', scan: q.scan || '', text: '' };
  const holder = el('div');
  const level = el('select', { onchange: () => { st.level = level.value; draw(); } }, el('option', { value: '', text: 'All results' }), LEVELS.map(l => el('option', { value: l, text: l === 'None' ? 'Clean' : l, selected: l === st.level })));
  const scan = el('select', { onchange: () => { st.scan = scan.value; draw(); } }, el('option', { value: '', text: 'All scans' }), el('option', { value: 'stopped', text: 'Scans that stopped early', selected: st.scan === 'stopped' }));
  const search = el('input', { type: 'search', placeholder: 'Search computer, employee, user...', oninput: () => { st.text = search.value.toLowerCase(); draw(); } });
  const rows = () => list.filter(r => (!st.level || r.overall === st.level) && (!st.scan || r.stopped) && (!st.text || [r.computer, r.hostname, r.machineSerial, r.model, usedBy(r), r.runBy, r.os, (personOf(r.computer) || {}).name, (personOf(r.computer) || {}).department].join(' ').toLowerCase().includes(st.text)));
  const draw = () => put(holder, computersTable(rows(), false));
  draw();
  add(p, [head('Computers', `${fmt(list.length)} computer(s), each with the result of its latest scan. Click one for its full report.`,
    el('button', { class: 'btn', onclick: () => download('computers.csv', toCsv(['Computer', 'Serial number', 'Make and model', 'Employee', 'Department', 'Result', 'Critical', 'High', 'Medium', 'Low', 'Documents read', 'Setting problems', 'IT policy', 'Antivirus detections', 'Last scan', 'Scan stopped early', 'Used by', 'Run by', 'Windows', 'Version'],
      rows().map(r => { const pp = personOf(r.computer) || {}; return [r.computer, r.machineSerial, [r.maker, r.model].filter(Boolean).join(' '), pp.name, pp.department, r.overall, r.critical, r.high, r.medium, r.low, r.docs, r.problems, r.policy, r.threats, new Date(when(r)).toISOString(), STOPPED[r.stopped] || '', usedBy(r), r.runBy, r.os, r.version]; }))) }, icon('download'), 'Export CSV')),
  el('div', { class: 'card' }, el('div', { class: 'filters' }, level, scan, search), holder)]);
}
const STOPPED = { time: 'Time limit reached', user: 'Stopped by the person running it' };
// Why a scan is incomplete, in a sentence.
function stoppedText(r) {
  const why = r.stopped === 'user' ? 'was stopped by the person running it' : 'reached its time limit';
  return `The ${r.scanName === 'Live update' ? 'last full scan' : 'latest scan'} ${why}, so not every folder was read: this computer may hold more personal data than shown here. The next full scan reads it all again.`;
}
function pageComputer(p, name, q) {
  const r = S.m.latest.get(name);
  const d = S.data.computers[name];
  if (!r || !d) { add(p, head('Computer not found', name)); return; }
  const per = personOf(name);
  const history = S.data.reports.filter(x => x.computer === name).sort((a, b) => when(b) - when(a));
  const checks = d.checks.slice().sort((a, b) => ({ Problem: 0, Warning: 1, Unknown: 2, OK: 3 }[a.status] ?? 2) - ({ Problem: 0, Warning: 1, Unknown: 2, OK: 3 }[b.status] ?? 2));
  const fileHolder = el('div');
  add(p, [
    el('div', { class: 'crumb' }, el('a', { href: '#/computers', text: 'Computers' }), ' / ', name),
    head(name, [per ? `${per.name || 'Unknown'} \u00B7 ${per.department}` : 'Not in the roster', r.machineSerial ? 'serial ' + r.machineSerial : 'no serial number reported',
      [r.maker, r.model].filter(Boolean).join(' '), usedBy(r) && 'used by ' + usedBy(r), r.runBy && r.runBy !== usedBy(r) && 'run by ' + r.runBy, r.os].filter(Boolean).join(' \u00B7 '),
      levelBadge(r.overall), el('span', { class: 'muted small', text: `${r.scanName}, ${dateText(when(r))} (${ago(when(r))})` }),
      reportButton(per || { name: '', computers: [name], windowsUser: usedBy(r) })),
    r.stopped ? el('div', { class: 'notice mb' }, icon('alert'), el('div', { text: stoppedText(r) })) : null,
    stats(
      kpi('Critical files', 'file', fmt(r.critical), `${pct(r.critical, r.docs)} of ${fmt(r.docs)} documents`, 'var(--crit)'),
      kpi('High files', 'file', fmt(r.high), `${fmt(r.medium)} Medium, ${fmt(r.low)} Low`, 'var(--high)'),
      kpi('Setting problems', 'sliders', fmt(r.problems), `${fmt(r.warnings)} warnings`, r.problems ? 'var(--high)' : 'var(--clean)'),
      kpi('Threats and IT policy', 'bug', fmt(r.threats + r.programs + r.policy), `${fmt(r.threats)} detections, ${fmt(r.programs)} programs, ${fmt(r.policy)} policy`, r.threats ? 'var(--crit)' : r.policy ? 'var(--med)' : 'var(--clean)')),
    el('div', { class: 'grid g2 mt' },
      card('Personal data found', 'eye', 'Files on this computer holding each kind of data.', barRows(d.pia.dataTypes.map(x => ({ label: S.data.typeNames[x.type] || x.name, v: x.files, type: x.type, color: 'var(--series)' })), 0, i => { S.view.fq = { data: i.type }; fileHolder.scrollIntoView({ behavior: 'smooth' }); drawFiles(); })),
      card('Who can reach those files', 'users', 'Exposure of the flagged files.', barRows(d.pia.exposure.map(x => ({ label: x.name, v: x.files, color: 'var(--series)' }))))),
    el('div', { class: 'card mt' }, el('h2', {}, 'Security settings'), el('div', { class: 'hsub', text: checks.length ? `${checks.filter(c => c.status === 'Problem').length} problem(s), ${checks.filter(c => c.status === 'Warning').length} warning(s)` : 'The computer checks were not run in this scan.' }),
      checks.length ? sortTable('chk-' + name, [
        { label: 'Status', sort: c => c.status, render: c => badge(c.status, c.status) },
        { label: 'Check', sort: c => c.check, render: c => el('div', {}, el('div', { class: 'fname', text: c.check }), el('div', { class: 'small muted', text: c.area })) },
        { label: 'Detail', render: c => el('div', { class: 'small', text: c.detail }) }], checks) : null),
    threatsCard(d, name),
    el('div', { class: 'card mt' }, el('h2', {}, 'Files with personal data'),
      el('div', { class: 'hsub', text: d.filesShown < d.filesTotal ? `The ${fmt(d.filesShown)} most serious of ${fmt(d.filesTotal)} flagged files.` : `${fmt(d.filesTotal)} flagged file(s). Values are masked: only the last four characters are kept.` }), fileHolder),
    el('div', { class: 'card mt' }, el('h2', {}, 'Scan history'), el('div', { class: 'hsub', text: `${history.length} report(s) from this computer.` }),
      sortTable('hist-' + name, [
        { label: 'Scan', sort: x => when(x), render: x => el('div', {}, el('div', { text: dateText(when(x)) }), el('div', { class: 'small muted', text: `${x.scanName} \u00B7 ${x.minutes} min \u00B7 v${x.version}${x.stopped ? ' \u00B7 stopped early' : ''}` })) },
        // A renamed computer keeps its history: show the name each scan was made under.
        { label: 'Name then', sort: x => x.hostname, render: x => el('span', { class: 'mono small nowrap', text: x.hostname || '-' }) },
        COL.result, COL.crit, COL.high, COL.med, { label: 'Documents', num: true, sort: x => x.docs, render: x => fmt(x.docs) }, COL.probs, COL.policy], history))
  ]);
  const drawFiles = () => { put(fileHolder); fileBrowser(fileHolder, Object.assign({ computer: name }, S.view.fq || {}), true); };
  S.view.fq = q.data ? { data: q.data } : null;
  drawFiles();
}
function threatsCard(d, name) {
  const rows = [].concat(
    d.threats.map(t => ({ level: 'Critical', what: 'Antivirus detection', path: t.name, reason: [t.detail, t.when].filter(Boolean).join(' \u00B7 '), computer: name })),
    d.programs.map(x => ({ level: x.level, what: 'Suspicious program', path: x.path, reason: x.reason, computer: name })),
    d.policy.map(x => ({ level: x.level, what: 'IT policy: ' + x.kind, path: x.path, reason: x.reason, computer: name })));
  return el('div', { class: 'card mt' }, el('h2', {}, 'Threats and IT policy'), el('div', { class: 'hsub', text: rows.length ? `${rows.length} item(s)` : 'Nothing found on this computer.' }),
    rows.length ? threatTable(rows, false, 'thr-' + name) : null);
}
function threatTable(rows, withComputer, key) {
  const cols = [{ label: 'Level', sort: x => LRANK[x.level], render: x => levelBadge(x.level) }, { label: 'What', sort: x => x.what, render: x => el('span', { text: x.what }) }];
  if (withComputer) cols.push({ label: 'Computer', sort: x => x.computer, render: x => el('a', { class: 'mono nowrap', href: '#/computer/' + encodeURIComponent(x.computer), text: x.computer }) });
  cols.push({ label: 'File and reason', render: x => el('div', {}, el('div', { class: 'path', text: x.path }), el('div', { class: 'small', text: x.reason })) });
  return sortTable(key, cols, rows, { by: 'Level', dir: -1 });
}

// ------------------------------------------------------------------------------------------------
// Files with personal data
// ------------------------------------------------------------------------------------------------
function pageFiles(p, q) {
  const holder = el('div');
  const total = Object.values(S.data.computers).reduce((s, d) => s + d.filesTotal, 0);
  add(p, [head('Personal data files', `Latest scan of every computer, most exposed first.${S.data.files.length < total ? ` The ${fmt(S.data.files.length)} most serious of ${fmt(total)} flagged files are listed.` : ''} Values are masked: only the last four characters are kept.`),
    el('div', { class: 'card' }, holder)]);
  fileBrowser(holder, q, false);
}
function fileBrowser(holder, q0, oneComputer) {
  const st = { q: q0.q || '', level: q0.level || '', ftype: q0.ftype || '', data: q0.data || '', exp: q0.exp || '', dept: q0.dept || '', computer: q0.computer || '', page: 0, open: null };
  const base = st.computer ? S.data.files.filter(f => f.c === st.computer) : S.data.files;
  const search = el('input', { type: 'search', placeholder: oneComputer ? 'Search file or folder' : 'Search file, folder or computer', value: st.q });
  const level = el('select', { title: 'Level' }), ftype = el('select', { title: 'File type' }), data = el('select', { title: 'Personal data' }), dept = el('select', { title: 'Department' });
  const chip = el('span'), list = el('div'), info = el('div', { class: 'muted small' });
  const exportBtn = el('button', { class: 'btn sm', onclick: () => exportFiles() }, icon('download'), 'Export CSV');
  let timer = 0;
  search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { st.q = search.value; st.page = 0; draw(); }, 200); });
  for (const [s, k] of [[level, 'level'], [ftype, 'ftype'], [data, 'data'], [dept, 'dept']]) s.addEventListener('change', () => { st[k] = s.value; st.page = 0; draw(); });
  const deptOf = f => (personOf(f.c) || { department: 'Not in roster' }).department;
  let current = [];
  function exportFiles() {
    download('personal-data-files.csv', toCsv(['Level', 'Score', 'Computer', 'Employee', 'Department', 'File', 'What was found', 'Who can reach it', 'Modified', 'Size KB', 'Owner'],
      current.map(f => { const pp = personOf(f.c) || {}; return [f.l, f.s, f.c, pp.name, pp.department, f.p, f.f.map(x => `${x.n} x${x.c}${x.a ? '+' : ''}`).join('; '), f.x.join('; '), f.m, f.z, f.o]; })));
  }
  function draw() {
    const needle = st.q.toLowerCase();
    const expTest = st.exp ? (e => e === st.exp || e.startsWith(st.exp)) : null;
    const counts = { levels: {}, kinds: {}, exts: {}, types: {}, depts: {} };
    const out = [];
    for (const f of base) {
      if (needle && !(f.p.toLowerCase().includes(needle) || f.c.toLowerCase().includes(needle))) continue;
      if (expTest && !f.x.some(expTest)) continue;
      const okL = !st.level || f.l === st.level;
      const okK = !st.ftype || (st.ftype.startsWith('g:') ? f.k === st.ftype.slice(2) : f.e === st.ftype.slice(2));
      const okT = !st.data || f.t.includes(st.data);
      const dp = deptOf(f), okD = !st.dept || dp === st.dept;
      if (okK && okT && okD) counts.levels[f.l] = (counts.levels[f.l] || 0) + 1;
      if (okL && okT && okD) { counts.kinds[f.k] = (counts.kinds[f.k] || 0) + 1; if (f.e) counts.exts[f.e] = (counts.exts[f.e] || 0) + 1; }
      if (okL && okK && okD) for (const t of f.t) counts.types[t] = (counts.types[t] || 0) + 1;
      if (okL && okK && okT) counts.depts[dp] = (counts.depts[dp] || 0) + 1;
      if (okL && okK && okT && okD) out.push(f);
    }
    current = out;
    put(level, el('option', { value: '', text: 'All levels' }), LEVELS.slice(0, 4).map(l => el('option', { value: l, text: `${l} (${fmt(counts.levels[l] || 0)})`, selected: st.level === l })));
    const kOpts = [el('option', { value: '', text: 'All file types' })];
    for (const k of S.data.kindOrder) {
      if (!counts.kinds[k] && st.ftype !== 'g:' + k) continue;
      kOpts.push(el('option', { value: 'g:' + k, text: `${k} (${fmt(counts.kinds[k] || 0)})`, selected: st.ftype === 'g:' + k }));
      const exts = Object.keys(counts.exts).filter(e => (base.find(f => f.e === e) || {}).k === k).sort();
      if (exts.length > 1 || k === 'Text and other') for (const e of exts) kOpts.push(el('option', { value: 'e:' + e, text: `\u00A0\u00A0\u00A0.${e} (${fmt(counts.exts[e])})`, selected: st.ftype === 'e:' + e }));
    }
    put(ftype, ...kOpts);
    put(data, el('option', { value: '', text: 'All personal data' }), Object.keys(counts.types).concat(st.data && !counts.types[st.data] ? [st.data] : []).sort((a, b) => (counts.types[b] || 0) - (counts.types[a] || 0))
      .map(t => el('option', { value: t, text: `${S.data.typeNames[t] || t} (${fmt(counts.types[t] || 0)})`, selected: st.data === t })));
    put(dept, el('option', { value: '', text: 'All departments' }), Object.keys(counts.depts).sort().map(d => el('option', { value: d, text: `${d} (${fmt(counts.depts[d])})`, selected: st.dept === d })));
    put(chip, st.exp ? el('span', { class: 'chip' }, st.exp, el('button', { title: 'Remove this filter', text: '\u00D7', onclick: () => { st.exp = ''; st.page = 0; draw(); } })) : '');
    const size = 100, pages = Math.max(1, Math.ceil(out.length / size));
    st.page = Math.min(st.page, pages - 1);
    const shown = out.slice(st.page * size, st.page * size + size);
    info.textContent = out.length ? `Showing ${fmt(st.page * size + 1)}-${fmt(st.page * size + shown.length)} of ${fmt(out.length)}` : '';
    const head = ['Level', 'File'].concat(oneComputer ? [] : ['Computer']).concat(['What was found', 'Who can reach it', 'Modified']);
    const rows = [];
    for (const f of shown) {
      const name = f.p.split('\\').pop();
      const tr = el('tr', { class: 'click' + (st.open === f ? ' open' : ''), onclick: () => { st.open = st.open === f ? null : f; draw(); } },
        el('td', {}, levelBadge(f.l)),
        el('td', { class: 'file' }, el('div', { class: 'fname', text: name }), el('div', { class: 'path', text: f.p.slice(0, f.p.length - name.length) }), f.r ? el('div', { class: 'note', text: f.r }) : null),
        oneComputer ? null : el('td', {}, el('a', { class: 'mono nowrap', href: '#/computer/' + encodeURIComponent(f.c), onclick: e => e.stopPropagation(), text: f.c }), el('div', { class: 'small muted', text: (personOf(f.c) || {}).name || '' })),
        el('td', { class: 'small', text: f.f.map(x => `${x.n} x${fmt(x.c)}${x.a ? '+' : ''}`).join(', ') }),
        el('td', { class: 'small muted', text: f.x.map(e => e.replace(/\s*\(.*\)$/, '').replace(/:.*$/, '')).join(' \u00B7 ') || 'Only the owner' }),
        el('td', { class: 'small muted nowrap', text: f.m }));
      rows.push(tr);
      if (st.open === f) rows.push(el('tr', { class: 'detail' }, el('td', { colspan: head.length },
        el('div', { class: 'det' },
          el('div', {}, el('h4', { text: 'What was found (masked)' }), el('ul', {}, f.f.map(x => el('li', {}, el('b', { text: x.n }), ` x${fmt(x.c)}${x.a ? '+' : ''}`, x.q ? el('span', { class: 'muted', text: ` \u00B7 ${x.q}` }) : null,
            x.s.length ? el('div', { class: 'samples', text: x.s.join('   ') }) : null)))),
          el('div', {}, el('h4', { text: 'Who can reach it' }), el('ul', {}, (f.x.length ? f.x : ['Only the owner']).map(e => el('li', { class: 'small', text: e }))),
            el('h4', { text: 'File', css: { marginTop: '12px' } }), el('dl', { class: 'kv' }, el('dt', { text: 'Size' }), el('dd', { text: fmt(f.z) + ' KB' }), el('dt', { text: 'Owner' }), el('dd', { text: f.o || '-' }), el('dt', { text: 'Modified' }), el('dd', { text: f.m || '-' }), el('dt', { text: 'Score' }), el('dd', { text: String(f.s) })))))));
    }
    put(list, el('div', { class: 'tw' }, el('table', {}, el('thead', {}, el('tr', {}, head.map(h => el('th', { text: h })))),
      el('tbody', {}, rows.length ? rows : el('tr', {}, el('td', { colspan: head.length, class: 'empty', text: base.length ? 'No file matches these filters.' : 'No flagged files.' }))))),
    pages > 1 ? el('div', { class: 'pager' }, el('button', { class: 'btn sm', disabled: st.page === 0, onclick: () => { st.page--; draw(); } }, 'Previous'), `Page ${st.page + 1} of ${pages}`, el('button', { class: 'btn sm', disabled: st.page >= pages - 1, onclick: () => { st.page++; draw(); } }, 'Next')) : null);
  }
  put(holder, el('div', { class: 'filters' }, search, level, ftype, data, oneComputer ? null : dept, chip, el('div', { css: { marginLeft: 'auto', display: 'flex', gap: '12px', alignItems: 'center' } }, info, exportBtn)), list);
  draw();
}

// ------------------------------------------------------------------------------------------------
// Security settings across the fleet
// ------------------------------------------------------------------------------------------------
function pageHardening(p, q) {
  const list = hardeningList();
  const n = S.m.t.computers;
  const holder = el('div');
  let open = q.check || '';
  const draw = () => put(holder, el('div', { class: 'tw' }, el('table', {},
    el('thead', {}, el('tr', {}, ['Check', 'Problem', 'Warning', 'OK', 'Computers failing'].map((h, i) => el('th', { class: i && i < 4 ? 'num' : '', text: h })))),
    el('tbody', {}, list.length ? list.flatMap(h => {
      const tr = el('tr', { class: 'click' + (open === h.check ? ' open' : ''), onclick: () => { open = open === h.check ? '' : h.check; draw(); } },
        el('td', {}, el('div', { class: 'fname', text: h.check }), el('div', { class: 'small muted', text: h.area })),
        el('td', { class: 'num' }, cnum(h.problem, 'Critical')), el('td', { class: 'num' }, cnum(h.warning, 'High')), el('td', { class: 'num' }, cnum(h.ok, 'None')),
        el('td', { css: { minWidth: '220px' } }, stack([{ label: 'Problem', v: h.problem, color: 'var(--crit)' }, { label: 'Warning', v: h.warning, color: 'var(--med)' }, { label: 'OK', v: h.ok, color: 'var(--clean)' }, { label: 'Unknown', v: h.other, color: 'var(--none)' }])));
      if (open !== h.check) return [tr];
      const bad = h.list.filter(x => x.status !== 'OK').sort((a, b) => (a.status === 'Problem' ? 0 : 1) - (b.status === 'Problem' ? 0 : 1));
      return [tr, el('tr', { class: 'detail' }, el('td', { colspan: 5 }, bad.length ? el('table', {}, bad.map(x => el('tr', {},
        el('td', { css: { width: '110px' } }, badge(x.status, x.status)),
        el('td', { css: { width: '200px' } }, el('a', { class: 'mono', href: '#/computer/' + encodeURIComponent(x.computer), text: x.computer }), el('div', { class: 'small muted', text: (personOf(x.computer) || {}).name || '' })),
        el('td', { class: 'small', text: x.detail })))) : el('div', { class: 'muted', text: 'Every computer passes this check.' })))];
    }) : el('tr', {}, el('td', { colspan: 5, class: 'empty', text: 'No computer checks in the reports (scans run with the computer checks off).' }))))));
  draw();
  add(p, [head('Security settings', `Hardening checks from the latest scan of ${fmt(n)} computer(s). Click a check to see which computers fail it and why.`),
    stats(
      kpi('Computers with problems', 'sliders', fmt(S.m.t.compProblems), `of ${fmt(n)}`, S.m.t.compProblems ? 'var(--crit)' : 'var(--clean)'),
      kpi('Problems', 'alert', fmt(S.m.t.problems), 'settings to fix now', 'var(--crit)'),
      kpi('Warnings', 'activity', fmt(S.m.t.warnings), 'settings to review', 'var(--med)'),
      kpi('Most failed', 'shield', list[0] && list[0].problem ? fmt(list[0].problem) : '0', list[0] && list[0].problem ? list[0].check : 'nothing fails', 'var(--high)')),
    el('div', { class: 'card mt' }, holder)]);
}

function pagePolicy(p) {
  const rows = [];
  for (const [c, d] of Object.entries(S.data.computers)) {
    for (const t of d.threats) rows.push({ level: 'Critical', what: 'Antivirus detection', path: t.name, reason: [t.detail, t.when].filter(Boolean).join(' \u00B7 '), computer: c });
    for (const x of d.programs) rows.push({ level: x.level, what: 'Suspicious program', path: x.path, reason: x.reason, computer: c });
    for (const x of d.policy) rows.push({ level: x.level, what: 'IT policy: ' + x.kind, path: x.path, reason: x.reason, computer: c });
  }
  const t = S.m.t;
  add(p, [head('Threats and IT policy', 'Antivirus detections, suspicious programs, movies, long personal videos and torrent programs, from the latest scan of each computer.',
    el('button', { class: 'btn', onclick: () => download('threats-and-policy.csv', toCsv(['Level', 'What', 'Computer', 'Employee', 'Department', 'Path', 'Reason'], rows.map(x => { const pp = personOf(x.computer) || {}; return [x.level, x.what, x.computer, pp.name, pp.department, x.path, x.reason]; }))) }, icon('download'), 'Export CSV')),
  stats(
    kpi('Antivirus detections', 'bug', fmt(t.threats), 'last 30 days', t.threats ? 'var(--crit)' : 'var(--clean)'),
    kpi('Suspicious programs', 'alert', fmt(t.programs), 'disguised or hidden programs', t.programs ? 'var(--high)' : 'var(--clean)'),
    kpi('Movies and videos', 'film', fmt(t.movies + t.videos), `${fmt(t.movies)} movies, ${fmt(t.videos)} long videos`, t.movies + t.videos ? 'var(--med)' : 'var(--clean)'),
    kpi('Torrent items', 'download', fmt(t.torrents), 'files and programs', t.torrents ? 'var(--med)' : 'var(--clean)')),
  el('div', { class: 'card mt' }, rows.length ? threatTable(rows, true, 'policyAll') : el('div', { class: 'empty', text: 'Nothing found on any computer.' }))]);
}

function pageSearch(p, q) {
  const n = String(q.q || '').toLowerCase();
  const people = S.m.people.concat(S.m.extras).filter(x => [x.name, x.employeeId, x.email, x.department, x.computer, x.windowsUser].join(' ').toLowerCase().includes(n));
  const comps = [...S.m.latest.values()].filter(r => [r.computer, r.hostname, r.machineSerial, r.model, usedBy(r), r.runBy].join(' ').toLowerCase().includes(n));
  const files = S.data.files.filter(f => f.p.toLowerCase().includes(n)).length;
  add(p, [head(`Search: ${q.q || ''}`, `${people.length} employee(s), ${comps.length} computer(s), ${fmt(files)} file(s).`),
    el('div', { class: 'grid g2' },
      card('Employees', 'users', null, people.length ? el('div', { class: 'rows' }, people.slice(0, 30).map(x => el('div', { class: 'srow', onclick: () => x.computers.length ? go('#/computer/' + encodeURIComponent(x.computers[0])) : go('#/people' + qs({ q: x.name })) },
        el('div', { class: 'n', text: `${x.name || x.computer} \u00B7 ${x.department}` }), el('div', {}, statusBadge(x.status)), el('div', { class: 'v' }, x.level ? levelBadge(x.level) : ''), el('div', { class: 'chev' }, icon('chev'))))) : el('div', { class: 'muted', text: 'No match.' })),
      card('Computers', 'monitor', null, comps.length ? computersTable(comps, true) : el('div', { class: 'muted', text: 'No match.' }))),
    el('div', { class: 'mt' }, files ? el('button', { class: 'btn primary', onclick: () => go('#/files' + qs({ q: q.q })) }, icon('file'), `Show the ${fmt(files)} matching file(s)`) : null)]);
}

// ------------------------------------------------------------------------------------------------
// Roster and settings
// ------------------------------------------------------------------------------------------------
const RF = [['name', 'Name'], ['employeeId', 'Employee ID'], ['department', 'Department'], ['location', 'Location'], ['computer', 'Computer name(s) or serial no.'], ['windowsUser', 'Windows user'], ['email', 'E-mail']];
function draftRoster() {
  if (!S.draft) S.draft = { settings: Object.assign({}, S.data.roster.settings), people: S.data.roster.people.map(x => Object.assign({}, x)), dirty: false };
  return S.draft;
}
function pageAdmin(p) {
  const dr = draftRoster();
  const holder = el('div');
  const status = el('div', { class: 'muted small' });
  const setDirty = () => { dr.dirty = true; status.textContent = 'Unsaved changes.'; };
  let filter = '';
  const draw = () => {
    const rows = dr.people.map((x, i) => [x, i]).filter(([x]) => !filter || Object.values(x).join(' ').toLowerCase().includes(filter));
    put(holder, el('div', { class: 'tw' }, el('table', { class: 'edit' },
      el('thead', {}, el('tr', {}, RF.map(([, l]) => el('th', { text: l })), el('th', { text: '' }))),
      el('tbody', {}, rows.length ? rows.map(([x, i]) => el('tr', {}, RF.map(([k]) => el('td', {}, el('input', { type: 'text', value: x[k] || '', placeholder: k === 'computer' ? 'PC-NAME' : k === 'windowsUser' ? 'DOMAIN\\user' : '', oninput: e => { x[k] = e.target.value; setDirty(); } }))),
        el('td', { class: 'del' }, el('button', { class: 'btn sm ghost', title: 'Remove', onclick: () => { dr.people.splice(i, 1); setDirty(); draw(); } }, icon('trash'))))) :
        el('tr', {}, el('td', { colspan: RF.length + 1, class: 'empty', text: 'No employees yet. Add them one by one, or import a CSV with the columns above.' }))))));
  };
  draw();
  if (dr.dirty) status.textContent = 'Unsaved changes.';
  const file = el('input', { type: 'file', accept: '.csv,.txt,text/csv', class: 'hidden', onchange: async () => {
    const f = file.files[0]; if (!f) return;
    const rows = parseCsv(await f.text()); file.value = '';
    if (!rows.length) return toast('The file is empty.', true);
    const hdr = rows[0].map(h => h.trim().toLowerCase().replace(/[^a-z]/g, ''));
    const map = { name: ['name', 'employeename', 'fullname', 'employee'], employeeId: ['employeeid', 'empid', 'empno', 'employeeno', 'id', 'staffid'], department: ['department', 'dept', 'team', 'function'], location: ['location', 'branch', 'site', 'office', 'city'],
      computer: ['computer', 'computername', 'computernames', 'hostname', 'pc', 'pcname', 'laptop', 'device', 'assettag', 'machine'], windowsUser: ['windowsuser', 'username', 'user', 'login', 'samaccountname', 'account'], email: ['email', 'emailid', 'mail', 'emailaddress'] };
    const idx = {}; for (const [k, names] of Object.entries(map)) idx[k] = hdr.findIndex(h => names.includes(h));
    if (idx.name < 0 && idx.computer < 0) return toast('No "Name" or "Computer" column found in the first row.', true);
    let added = 0, updated = 0;
    for (const r of rows.slice(1)) {
      const o = {}; for (const k of Object.keys(map)) o[k] = idx[k] >= 0 ? String(r[idx[k]] || '').trim() : '';
      if (!o.name && !o.computer) continue;
      const same = dr.people.find(x => (o.employeeId && x.employeeId === o.employeeId) || (o.computer && x.computer.toUpperCase() === o.computer.toUpperCase() && (!o.name || x.name === o.name)));
      if (same) { Object.assign(same, Object.fromEntries(Object.entries(o).filter(([, v]) => v))); updated++; }
      else { dr.people.push(Object.assign({ id: Math.random().toString(16).slice(2, 14), notes: '' }, o)); added++; }
    }
    setDirty(); draw(); toast(`Imported: ${added} added, ${updated} updated. Check the list, then save.`);
  } });
  const org = el('input', { type: 'text', value: dr.settings.organisation || 'IFB', oninput: () => { dr.settings.organisation = org.value; setDirty(); } });
  const days = el('input', { type: 'number', min: 1, max: 365, value: dr.settings.overdueDays || 14, css: { width: '110px' }, oninput: () => { dr.settings.overdueDays = parseInt(days.value, 10) || 14; setDirty(); } });
  const token = el('input', { type: 'password', placeholder: 'github_pat_...', value: S.ghToken, autocomplete: 'off', oninput: () => { S.ghToken = token.value.trim(); } });
  const saveBtn = el('button', { class: 'btn primary', onclick: () => saveRoster(saveBtn, status) }, icon('upload'), 'Save roster');
  const search = el('input', { type: 'search', placeholder: 'Filter the list...', oninput: () => { filter = search.value.toLowerCase(); draw(); } });
  const d = S.data;
  add(p, [
    head('Roster and settings', 'The employees and computers that must run the Security Assessment. Their status shows on the Employees page.',
      el('button', { class: 'btn', onclick: () => download('roster-template.csv', toCsv(RF.map(x => x[1]), dr.people.map(x => RF.map(([k]) => x[k] || '')))) }, icon('download'), 'Export CSV'),
      el('button', { class: 'btn', onclick: () => file.click() }, icon('upload'), 'Import CSV'), file),
    el('div', { class: 'card' },
      el('div', { class: 'hrow' }, el('div', {}, el('h2', {}, `Employees (${dr.people.length})`),
        el('div', { class: 'hsub', text: 'Match by computer name (several separated by commas) or Windows user (DOMAIN\\user, matched to who ran the scan).' })),
        el('div', { class: 'acts', css: { display: 'flex', gap: '8px' } }, search, el('button', { class: 'btn', onclick: () => { dr.people.push({ id: Math.random().toString(16).slice(2, 14), name: '', employeeId: '', department: '', location: '', computer: '', windowsUser: '', email: '', notes: '' }); setDirty(); draw(); } }, icon('plus'), 'Add employee'))),
      holder),
    el('div', { class: 'grid g2 mt' },
      el('div', { class: 'card' }, el('h2', {}, 'Settings'), el('div', { css: { height: '12px' } }),
        el('div', { class: 'form' }, el('label', { text: 'Organisation name' }), org, el('label', { text: 'Overdue after (days)' }), days),
        el('div', { css: { height: '16px' } }),
        S.mode === 'static' ? el('div', { class: 'form' }, el('label', { text: 'GitHub token' }), token,
          el('span'), el('div', { class: 'small muted', text: `Fine-grained token with Contents read and write on ${d.reportsRepo || 'the reports repository'}. Kept only in this tab, never saved.` })) : null,
        el('div', { css: { display: 'flex', gap: '12px', alignItems: 'center', marginTop: '16px' } }, saveBtn, status)),
      el('div', { class: 'card' }, el('h2', {}, 'Data and security'), el('div', { css: { height: '12px' } }),
        el('dl', { class: 'kv' },
          el('dt', { text: 'Data built' }), el('dd', { text: `${dateText(Date.parse(d.builtAt))} (${ago(Date.parse(d.builtAt))})` }),
          el('dt', { text: 'Source' }), el('dd', { text: S.mode === 'server' ? 'Admin server (reports decrypted on the server)' : `GitHub Actions in ${d.reportsRepo || 'the reports repository'}` }),
          el('dt', { text: 'Reports' }), el('dd', { text: `${fmt(d.reports.length)} from ${fmt(S.m.t.computers)} computer(s)` }),
          el('dt', { text: 'Protection' }), el('dd', { text: S.mode === 'server' ? 'Password sign-in, 12-hour session' : 'AES-256-GCM, key from the portal password (PBKDF2, 600,000 rounds). Decrypted only in this browser.' }),
          el('dt', { text: 'Auto-lock' }), el('dd', { text: 'After 30 minutes without activity' })),
        el('div', { class: 'notice', css: { marginTop: '14px' } }, icon('key'), el('div', { text: 'Anyone with the portal password can read every report. Share it only with managers and IT security, and change it (GitHub secret SA_PORTAL_PASSWORD) when someone leaves.' }))))
  ]);
}
async function saveRoster(btn, status) {
  const dr = S.draft;
  const clean = { settings: { organisation: (dr.settings.organisation || 'IFB').trim(), overdueDays: Math.min(365, Math.max(1, parseInt(dr.settings.overdueDays, 10) || 14)) },
    people: dr.people.map(x => { const o = { id: x.id || Math.random().toString(16).slice(2, 14) }; for (const [k] of RF) o[k] = String(x[k] || '').trim(); o.computer = o.computer.toUpperCase(); o.notes = String(x.notes || ''); return o; }).filter(x => x.name || x.computer || x.windowsUser) };
  btn.disabled = true; status.textContent = 'Saving...';
  try {
    if (S.mode === 'server') {
      await api('api/roster', { method: 'PUT', body: JSON.stringify(clean) });
      status.textContent = 'Saved.';
    } else {
      const repo = S.data.reportsRepo, branch = S.data.reportsBranch || 'main';
      if (!repo) throw new Error('This build does not name its reports repository.');
      if (!S.ghToken) throw new Error('Enter a GitHub token first (Settings, on this page).');
      const h = { Authorization: 'Bearer ' + S.ghToken, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
      const url = `https://api.github.com/repos/${repo}/contents/roster.json`;
      let sha;
      const cur = await fetch(url + '?ref=' + encodeURIComponent(branch), { headers: h, cache: 'no-store' });
      if (cur.status === 401 || cur.status === 403) throw new Error('GitHub refused the token (' + cur.status + ').');
      if (cur.ok) sha = (await cur.json()).sha;
      const bytes = new TextEncoder().encode(JSON.stringify(clean, null, 2) + '\n');
      let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); });
      const put = await fetch(url, { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, h), body: JSON.stringify({ message: `Update roster (${clean.people.length} employees)`, content: btoa(bin), branch, sha }) });
      if (!put.ok) { let m = ''; try { m = (await put.json()).message; } catch { } throw new Error(`GitHub answered ${put.status}${m ? ': ' + m : ''}`); }
      status.textContent = 'Saved to GitHub. The portal rebuilds in about a minute: use Refresh then.';
    }
    S.data.roster = clean; S.m = buildModel(S.data); S.draft = null;
    toast('Roster saved.');
  } catch (e) { status.textContent = ''; toast(e.message, true); }
  btn.disabled = false;
}

window.addEventListener('beforeunload', e => { if (S.draft && S.draft.dirty) { e.preventDefault(); e.returnValue = ''; } });
boot();
})();
