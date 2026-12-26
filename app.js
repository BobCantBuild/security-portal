// IFB Security Portal. Runs as a static GitHub Pages site (data.enc.json, opened in the browser with
// the portal password) or on the admin server (sign-in, /api/portal). Every text is set with
// textContent: report content is never parsed as HTML.
'use strict';
(() => {

// ------------------------------------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------------------------------------
const LEVELS = ['Critical', 'High', 'Medium', 'Low', 'None'];
const LCOLOR = { Critical: '#f43f5e', High: '#fb923c', Medium: '#facc15', Low: '#38bdf8', None: '#34d399' };
const LRANK = { None: 0, Low: 1, Medium: 2, High: 3, Critical: 4 };
const STATUS = { ok: 'Up to date', overdue: 'Overdue', never: 'Never scanned', extra: 'Not in roster' };
const SCOLOR = { ok: '#34d399', overdue: '#fb923c', never: '#f43f5e', extra: '#a78bfa' };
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
  film: 'M2 4h20v16H2zM7 4v16M17 4v16M2 9h5M2 15h5M17 9h5M17 15h5'
};

function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = String(v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'selected' || k === 'disabled') e[k] = v;
    else if (k === 'css') Object.assign(e.style, v);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  add(e, kids);
  return e;
}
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
  for (const [k, v] of Object.entries(attrs || {})) if (v !== undefined && v !== null) e.setAttribute(k, String(v));
  for (const k of kids.flat(Infinity)) if (k) e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k);
  return e;
}
function icon(name, cls) { return svg('svg', { class: 'i' + (cls ? ' ' + cls : ''), viewBox: '0 0 24 24', 'aria-hidden': 'true' }, svg('path', { d: ICONS[name] || ICONS.shield })); }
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

function userOf(s) { return String(s || '').split('\\').pop().trim().toLowerCase(); }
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
    if (u) for (const [c, r] of latest) if (userOf(r.runBy) === u && !q.computers.includes(c)) q.computers.push(c);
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
  for (const [c, r] of latest) if (!owner.has(c)) extras.push({ id: 'x-' + c, name: '', department: 'Not in roster', computer: c, named: [c], computers: [c], last: r, lastT: when(r), level: r.overall, critical: r.critical, high: r.high, medium: r.medium, low: r.low, problems: r.problems, policy: r.policy, status: 'extra', windowsUser: r.runBy });
  const depts = new Map();
  const dept = n => { if (!depts.has(n)) depts.set(n, { name: n, people: 0, ok: 0, overdue: 0, never: 0, extra: 0, levels: { Critical: 0, High: 0, Medium: 0, Low: 0, None: 0 }, critical: 0, high: 0 }); return depts.get(n); };
  for (const p of people.concat(extras)) {
    const x = dept(p.department);
    x.people++; x[p.status]++;
    if (p.last) { x.levels[p.level || 'None']++; x.critical += p.critical; x.high += p.high; }
  }
  const t = { computers: latest.size, critical: 0, high: 0, medium: 0, low: 0, docs: 0, withData: 0, problems: 0, warnings: 0, programs: 0, threats: 0, policy: 0, movies: 0, torrents: 0, videos: 0, compProblems: 0, compPolicy: 0, compThreats: 0, compCrit: 0, compHigh: 0, levels: { Critical: 0, High: 0, Medium: 0, Low: 0, None: 0 } };
  for (const r of latest.values()) {
    for (const k of ['critical', 'high', 'medium', 'low', 'docs', 'withData', 'problems', 'warnings', 'programs', 'threats', 'policy', 'movies', 'torrents', 'videos']) t[k] += r[k] || 0;
    t.levels[r.overall in t.levels ? r.overall : 'None']++;
    if (r.problems) t.compProblems++;
    if (r.critical) t.compCrit++;
    if (r.high) t.compHigh++;
    if (r.policy) t.compPolicy++;
    if (r.threats || r.programs) t.compThreats++;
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
  }, pw, pw2, btn, err);
  put(document.getElementById('app'), el('div', { class: 'lock' }, el('div', { class: 'lockcard' },
    el('div', { class: 'brand' }, el('div', { class: 'logo' }, icon('check')), el('div', {}, el('b', { text: 'IFB Security Portal' }), el('span', { text: 'Privacy (PIA) and endpoint security' }))),
    el('h1', { text: first ? 'Set up the admin password' : 'Restricted access' }),
    el('p', { text: first ? 'Choose the password for this dashboard. Only this computer can set it.' : 'For IT security and managers. Enter the portal password to decrypt the latest assessment data.' }),
    form,
    el('div', { class: 'lockfoot' }, icon('shield'), S.mode === 'static' ? 'Data is encrypted (AES-256). It is decrypted only in this browser and is never stored.' : 'Signed-in sessions end after 12 hours.'))));
  pw.focus();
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
  ['Overview', [['overview', 'grid', 'Security posture'], ['people', 'users', 'Employees'], ['computers', 'monitor', 'Computers']]],
  ['Investigate', [['files', 'file', 'Personal data files'], ['hardening', 'sliders', 'Security settings'], ['policy', 'alert', 'Threats and IT policy']]],
  ['Manage', [['admin', 'cog', 'Roster and settings']]]
];
let shell = null;
function start() {
  ['mousemove', 'keydown', 'click', 'scroll'].forEach(e => document.addEventListener(e, armIdle, { passive: true }));
  armIdle();
  const navEl = el('nav', { class: 'nav' });
  const search = el('input', { type: 'search', placeholder: 'Search people, computers, files...', onkeydown: e => { if (e.key === 'Enter' && search.value.trim()) go('#/search' + qs({ q: search.value.trim() })); } });
  const fresh = el('div', { class: 'row' });
  const page = el('div', { class: 'page' });
  shell = { navEl, page, fresh, search };
  put(document.getElementById('app'), el('div', { class: 'shell' },
    el('aside', { class: 'side' },
      el('div', { class: 'brand' }, el('div', { class: 'logo' }, icon('check')), el('div', {}, el('b', { text: (S.data.roster.settings.organisation || 'IFB') + ' Security' }), el('span', { text: 'Assessment portal' }))),
      navEl,
      el('div', { class: 'sidefoot' }, fresh,
        el('button', { class: 'btn ghost sm', onclick: refresh, title: S.mode === 'server' ? 'Fetch new reports from GitHub' : 'Load the latest published data' }, icon('refresh'), 'Refresh'), ' ',
        el('button', { class: 'btn ghost sm', onclick: lock }, icon('lock'), 'Lock'))),
    el('main', {},
      el('div', { class: 'top' }, el('div', { class: 'search' }, icon('search'), search), el('div', { class: 'spacer' }),
        el('span', { class: 'chipsrc' }, icon('shield'), S.mode === 'server' ? 'Admin server' : 'Encrypted portal')),
      page)));
  window.onhashchange = render;
  render();
}
function render() {
  if (!S.data || !shell) return;
  const [route, query] = (location.hash.replace(/^#\/?/, '') || 'overview').split('?');
  const parts = route.split('/').map(decodeURIComponent);
  const q = Object.fromEntries(new URLSearchParams(query || ''));
  const key = parts[0] === 'computer' ? 'computers' : parts[0];
  put(shell.navEl, ...NAV.map(([sect, items]) => [el('div', { class: 'sect', text: sect }), items.map(([k, ic, label]) => {
    const n = k === 'people' ? S.m.people.filter(p => p.status !== 'ok').length : k === 'files' ? S.m.t.critical : 0;
    return el('a', { href: '#/' + k, class: key === k ? 'on' : '' }, icon(ic), label, n ? el('span', { class: 'count', text: fmt(n) }) : null);
  })]).flat(2));
  const built = Date.parse(S.data.builtAt);
  const stale = Date.now() - built > 2 * DAY;
  put(shell.fresh, el('span', { class: 'pulse' + (stale ? ' stale' : '') }), el('span', { text: 'Data ' + ago(built), title: dateText(built) }));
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
  return el('div', { class: 'ph' }, el('div', {}, el('h1', { text: title }), sub ? el('div', { class: 'sub', text: sub }) : null), acts.length ? el('div', { class: 'acts' }, acts) : null);
}
function card(title, ic, sub, ...body) {
  return el('div', { class: 'card' }, el('h2', {}, ic ? icon(ic) : null, title), sub ? el('div', { class: 'hsub', text: sub }) : el('div', { css: { height: '12px' } }), body);
}

// ------------------------------------------------------------------------------------------------
// Charts
// ------------------------------------------------------------------------------------------------
function ring(frac, color, big, label, text) {
  const r = 44, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, frac || 0));
  return el('div', { class: 'ring', title: text },
    svg('svg', { viewBox: '0 0 104 104' },
      svg('circle', { cx: 52, cy: 52, r, fill: 'none', stroke: '#18223a', 'stroke-width': 9 }),
      svg('circle', { cx: 52, cy: 52, r, fill: 'none', stroke: color, 'stroke-width': 9, 'stroke-linecap': 'round', 'stroke-dasharray': `${c * f} ${c}`, transform: 'rotate(-90 52 52)' }),
      svg('text', { x: 52, y: 57, 'text-anchor': 'middle', fill: '#e2e8f0', 'font-size': 20, 'font-weight': 700 }, big)),
    el('div', { class: 'rt' }, el('b', { text: label }), el('span', { text: text })));
}
function donut(parts, centre, sub) {
  const total = parts.reduce((s, p) => s + p.v, 0) || 1, r = 56, c = 2 * Math.PI * r;
  let off = 0;
  const arcs = parts.filter(p => p.v).map(p => {
    const len = c * p.v / total;
    const a = svg('circle', { cx: 75, cy: 75, r, fill: 'none', stroke: p.color, 'stroke-width': 18, 'stroke-dasharray': `${Math.max(0, len - 2)} ${c}`, 'stroke-dashoffset': -off, transform: 'rotate(-90 75 75)' }, svg('title', {}, `${p.label}: ${p.v}`));
    off += len; return a;
  });
  return svg('svg', { viewBox: '0 0 150 150' }, svg('circle', { cx: 75, cy: 75, r, fill: 'none', stroke: '#18223a', 'stroke-width': 18 }), arcs,
    svg('text', { x: 75, y: 76, 'text-anchor': 'middle', fill: '#e2e8f0', 'font-size': 26, 'font-weight': 700 }, centre),
    svg('text', { x: 75, y: 95, 'text-anchor': 'middle', 'font-size': 10.5 }, sub));
}
function legend(parts, onclick) {
  return el('div', { class: 'legend' }, parts.map(p => el('span', { class: onclick && p.v ? 'link' : '', onclick: onclick && p.v ? () => onclick(p) : null }, el('i', { css: { background: p.color } }), p.label, el('b', { text: fmt(p.v) }))));
}
function stack(parts) {
  const total = parts.reduce((s, p) => s + p.v, 0);
  return el('div', { class: 'stack' }, total ? parts.filter(p => p.v).map(p => el('i', { title: `${p.label}: ${p.v}`, css: { width: (100 * p.v / total) + '%', background: p.color } })) : null);
}
function barRows(items, max, onclick) {
  if (!items.length) return el('div', { class: 'muted small', text: 'Nothing here.' });
  const m = max || Math.max(...items.map(i => i.v), 1);
  return el('div', { class: 'rows' }, items.map(i => el('div', { class: 'brow' + (onclick ? ' link' : ''), onclick: onclick ? () => onclick(i) : null, title: i.title || '' },
    el('div', { class: 'n', text: i.label }),
    el('div', { class: 'track' }, el('i', { css: { width: Math.max(2, 100 * i.v / m) + '%', background: i.color || 'var(--accent)' } })),
    el('div', { class: 'v' }, fmt(i.v), i.sub ? el('small', { text: ' ' + i.sub }) : null),
    el('div', { class: 'chev', text: onclick ? '\u203A' : '' }))));
}
function lineChart(labels, series) {
  const W = 620, H = 210, L = 38, R = 10, T = 12, B = 26;
  const max = Math.max(4, ...series.flatMap(s => s.values));
  const raw = max / 4, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 5, 10].map(k => k * mag).find(v => v >= raw);
  const top = step * 4;
  const x = i => L + (W - L - R) * (labels.length < 2 ? 0.5 : i / (labels.length - 1));
  const y = v => T + (H - T - B) * (1 - v / top);
  const g = [];
  for (let k = 0; k <= 4; k++) { const v = top * k / 4; g.push(svg('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: '#1a2440', 'stroke-width': 1 }), svg('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, fmt(Math.round(v)))); }
  labels.forEach((lb, i) => { if (i % 2 === labels.length % 2 || i === labels.length - 1) g.push(svg('text', { x: x(i), y: H - 6, 'text-anchor': 'middle' }, lb)); });
  const defs = svg('defs', {}, series.map((s, n) => svg('linearGradient', { id: 'lg' + n, x1: 0, y1: 0, x2: 0, y2: 1 }, svg('stop', { offset: '0%', 'stop-color': s.color, 'stop-opacity': .28 }), svg('stop', { offset: '100%', 'stop-color': s.color, 'stop-opacity': 0 }))));
  const paths = series.map((s, n) => {
    const pts = s.values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
    return [svg('path', { d: `M${pts.join('L')}L${x(s.values.length - 1)},${y(0)}L${x(0)},${y(0)}Z`, fill: `url(#lg${n})` }),
      svg('path', { d: 'M' + pts.join('L'), fill: 'none', stroke: s.color, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }),
      s.values.map((v, i) => svg('circle', { cx: x(i), cy: y(v), r: 3, fill: '#0f1729', stroke: s.color, 'stroke-width': 2 }, svg('title', {}, `${labels[i]}: ${s.name} ${v}`)))];
  });
  return el('div', { class: 'chart' }, svg('svg', { viewBox: `0 0 ${W} ${H}` }, defs, g, paths));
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
function kpi(label, ic, value, cap, color, onclick) {
  return el('div', { class: 'card kpi' + (onclick ? ' link' : ''), onclick },
    el('div', { class: 'lab' }, icon(ic), label), el('div', { class: 'val', text: value, css: color ? { color } : null }), el('div', { class: 'cap', text: cap }),
    el('div', { class: 'bar', css: { background: color || 'var(--line2)' } }));
}
function pageOverview(p) {
  const m = S.m, t = m.t, roster = m.people.length;
  const upToDate = m.people.filter(x => x.status === 'ok').length;
  const late = m.people.filter(x => x.status === 'overdue').length, never = m.people.filter(x => x.status === 'never').length;
  const atRisk = t.levels.Critical + t.levels.High;
  const healthy = t.computers ? (t.levels.None + t.levels.Low) / t.computers : 0;
  const worst = atRisk ? (t.levels.Critical ? 'Critical' : 'High') : (t.levels.Medium ? 'Medium' : 'None');
  const posture = { Critical: ['At risk', '#f43f5e'], High: ['Action needed', '#fb923c'], Medium: ['Needs attention', '#facc15'], None: ['Under control', '#34d399'] }[worst];

  add(p, [
    head('Security posture', `${S.data.roster.settings.organisation || 'IFB'} - latest scan of ${fmt(t.computers)} computer(s), ${fmt(S.data.reports.length)} report(s) in all. Updated ${dateText(Date.parse(S.data.builtAt))}.`,
      el('button', { class: 'btn', onclick: () => window.print() }, icon('download'), 'Print / PDF')),
    el('div', { class: 'card hero' },
      el('div', {},
        el('span', { class: 'status', css: { background: posture[1] + '1f', color: posture[1], border: '1px solid ' + posture[1] + '55' } }, el('span', { class: 'dot', css: { background: posture[1] } }), posture[0]),
        el('h2', { css: { marginTop: '12px' } }, `${fmt(atRisk)} of ${fmt(t.computers)} computers hold exposed customer data`),
        el('div', { class: 'muted', css: { marginTop: '6px', maxWidth: '520px' } },
          `${fmt(t.critical)} Critical and ${fmt(t.high)} High files, ${pct(t.critical, t.docs)} of the ${fmt(t.docs)} documents read are Critical. ` +
          `${fmt(t.compProblems)} computer(s) have security settings to fix and ${fmt(t.compPolicy)} break the IT policy.`)),
      el('div', { class: 'rings' },
        ring(roster ? upToDate / roster : 0, '#22d3ee', roster ? pct(upToDate, roster, 0) : '-', 'Scan coverage', roster ? `${fmt(upToDate)} of ${fmt(roster)} employees scanned in the last ${m.overdue} days` : 'Add employees to the roster'),
        ring(healthy, '#34d399', t.computers ? pct(t.levels.None + t.levels.Low, t.computers, 0) : '-', 'Low-risk computers', 'Clean or Low result in their latest scan'),
        ring(t.docs ? Math.min(1, t.critical / t.docs * 5) : 0, '#f43f5e', pct(t.critical, t.docs), 'Critical documents', 'Share of documents read that are Critical'))),
    el('div', { class: 'grid g4 mt' },
      kpi('Employees', 'users', fmt(roster), `${fmt(m.extras.length)} more computer(s) not in the roster`, null, () => go('#/people')),
      kpi('Overdue or never scanned', 'activity', fmt(late + never), `${fmt(late)} overdue, ${fmt(never)} never scanned`, late + never ? '#fb923c' : '#34d399', () => go('#/people?status=due')),
      kpi('Critical files', 'file', fmt(t.critical), `on ${fmt(t.compCrit)} computer(s)`, '#f43f5e', () => go('#/files?level=Critical')),
      kpi('High files', 'file', fmt(t.high), `on ${fmt(t.compHigh)} computer(s)`, '#fb923c', () => go('#/files?level=High')),
      kpi('Computers with setting problems', 'sliders', fmt(t.compProblems), `${fmt(t.problems)} problems, ${fmt(t.warnings)} warnings`, t.compProblems ? '#fb923c' : '#34d399', () => go('#/hardening')),
      kpi('Antivirus detections', 'bug', fmt(t.threats), `${fmt(t.programs)} suspicious program(s)`, t.threats ? '#f43f5e' : '#34d399', () => go('#/policy')),
      kpi('IT policy', 'film', fmt(t.policy), `${fmt(t.movies)} movies, ${fmt(t.torrents)} torrent items`, t.policy ? '#facc15' : '#34d399', () => go('#/policy')),
      kpi('Personal data files', 'eye', fmt(t.withData), `of ${fmt(t.docs)} documents read (${pct(t.withData, t.docs)})`, '#38bdf8', () => go('#/files'))),
    el('div', { class: 'grid g32 mt' },
      card('Risk by department', 'building', 'Computers by the result of their latest scan, and employees not scanned in time.', deptChart()),
      card('Computers by result', 'monitor', 'Latest scan of each computer.', (() => {
        const parts = LEVELS.map(l => ({ label: l === 'None' ? 'Clean' : l, v: t.levels[l], color: LCOLOR[l], l }));
        return el('div', {}, el('div', { class: 'donutwrap' }, donut(parts, fmt(t.computers), 'computers'),
          el('div', { class: 'rows', css: { flex: 1 } }, parts.map(x => el('div', { class: 'brow nb link', onclick: () => go('#/computers' + qs({ level: x.l })) },
            el('div', { class: 'n' }, el('i', { css: { display: 'inline-block', width: '9px', height: '9px', borderRadius: '3px', background: x.color, marginRight: '8px' } }), x.label),
            el('div', { class: 'v', text: fmt(x.v) }), el('div', { class: 'chev', text: '\u203A' }))))));
      })())),
    el('div', { class: 'grid g32 mt' },
      (() => { const tr = trend(); return card('Exposure trend', 'activity', 'Critical and High files across the fleet at the end of each week (last 12 weeks).',
        lineChart(tr.labels, [{ name: 'Critical', color: '#f43f5e', values: tr.crit }, { name: 'High', color: '#fb923c', values: tr.high }]),
        legend([{ label: 'Critical files', color: '#f43f5e', v: tr.crit[tr.crit.length - 1] }, { label: 'High files', color: '#fb923c', v: tr.high[tr.high.length - 1] }, { label: 'Computers reporting', color: '#22d3ee', v: tr.reporting[tr.reporting.length - 1] }])); })(),
      card('Top security setting failures', 'sliders', 'Number of computers where the check failed.', barRows(hardeningList().filter(h => h.problem || h.warning).slice(0, 7).map(h => ({ label: h.check, v: h.problem, sub: h.warning ? `+${h.warning} warn` : '', color: '#fb923c' })), t.computers, i => go('#/hardening' + qs({ check: i.label }))))),
    el('div', { class: 'grid g32 mt' },
      card('Riskiest computers', 'monitor', 'Most Critical and High files first.', computersTable([...m.latest.values()].sort(byRisk).slice(0, 8), true)),
      card('Personal data found', 'eye', 'Files holding each kind of data, all computers.', barRows(dataTypes().slice(0, 10).map(x => ({ label: x.name, v: x.files, type: x.type, color: '#38bdf8' })), 0, i => go('#/files' + qs({ data: i.type }))),
        el('div', { css: { height: '14px' } }), el('div', { class: 'hsub', text: 'Who can reach those files' }),
        barRows(exposures().slice(0, 6).map(x => ({ label: x.name, v: x.files, color: '#a78bfa' })), 0, i => go('#/files' + qs({ exp: i.label })))))
  ]);
}
function deptChart() {
  const rows = S.m.depts;
  if (!rows.length) return el('div', { class: 'muted', text: 'No data yet.' });
  return el('div', {}, el('div', { class: 'rows' }, rows.slice(0, 12).map(d => el('div', { class: 'stackrow link', onclick: () => go('#/people' + qs({ dept: d.name })) },
    el('div', { class: 'n', title: d.name, text: d.name }),
    stack(LEVELS.map(l => ({ label: l, v: d.levels[l], color: LCOLOR[l] })).concat([{ label: 'Not scanned', v: d.never, color: '#334155' }])),
    el('div', { class: 'right small' }, el('b', { text: fmt(d.people) }), el('span', { class: 'muted', text: d.overdue + d.never ? ` \u00B7 ${d.overdue + d.never} due` : '' }))))),
    legend(LEVELS.map(l => ({ label: l === 'None' ? 'Clean' : l, color: LCOLOR[l], v: rows.reduce((s, d) => s + d.levels[l], 0) })).concat([{ label: 'Never scanned', color: '#334155', v: rows.reduce((s, d) => s + d.never, 0) }])));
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
      }, c.label, st.by === c.label ? el('span', { class: 'arr', text: st.dir > 0 ? '\u25B2' : '\u25BC' }) : null)))),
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
  crit: { label: 'Critical', num: true, sort: r => r.critical, render: r => cnum(r.critical, 'Critical') },
  high: { label: 'High', num: true, sort: r => r.high, render: r => cnum(r.high, 'High') },
  med: { label: 'Medium', num: true, sort: r => r.medium, render: r => cnum(r.medium, 'Medium') },
  probs: { label: 'Settings', num: true, sort: r => r.problems, render: r => cnum(r.problems, 'High') },
  policy: { label: 'IT policy', num: true, sort: r => r.policy, render: r => cnum(r.policy, 'Medium') },
  last: { label: 'Last scan', sort: r => when(r), render: r => el('span', { class: 'nowrap', title: dateText(when(r)), text: ago(when(r)) }) },
  ver: { label: 'Version', sort: r => r.version, render: r => el('span', { class: 'muted small', text: r.version }) }
};
function computersTable(list, compact) {
  const cols = compact ? [COL.computer, COL.person, COL.result, COL.crit, COL.high] : [COL.computer, COL.serial, COL.person, COL.result, COL.crit, COL.high, COL.med, COL.probs, COL.policy, COL.last, COL.ver];
  return sortTable(compact ? 'cmpTop' : 'cmpAll', cols, list, { onclick: r => go('#/computer/' + encodeURIComponent(r.computer)), empty: 'No computer has sent a report yet.' });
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
    { label: '', render: x => x.status === 'extra' ? el('button', { class: 'btn sm nowrap', title: 'Add this computer to the roster', onclick: ev => { ev.stopPropagation(); addToRoster(x); } }, icon('plus'), 'Add') : null }
  ];
  const draw = () => put(holder, sortTable('people', cols, filtered(), { by: 'Status', dir: 1, onclick: x => { if (x.computers.length) go('#/computer/' + encodeURIComponent(x.computers[0])); }, empty: all.length ? 'No one matches.' : 'The roster is empty. Add employees under Roster and settings.' }));
  drawSeg(); draw();
  add(p, [
    head('Employees', `Everyone expected to run the assessment. A scan older than ${m.overdue} days is overdue. Computers that sent a report but are not in the roster are listed too.`,
      el('button', { class: 'btn', onclick: () => exportPeople(filtered()) }, icon('download'), 'Export CSV'),
      el('button', { class: 'btn primary', onclick: () => go('#/admin') }, icon('users'), 'Edit roster')),
    el('div', { class: 'grid g4' },
      kpi('In the roster', 'users', fmt(m.people.length), `${fmt(m.depts.filter(d => d.name !== 'Not in roster').length)} department(s)`),
      kpi('Up to date', 'check', fmt(m.people.filter(x => x.status === 'ok').length), `scanned in the last ${m.overdue} days`, '#34d399'),
      kpi('Overdue', 'activity', fmt(m.people.filter(x => x.status === 'overdue').length), 'last scan too old', '#fb923c'),
      kpi('Never scanned', 'alert', fmt(m.people.filter(x => x.status === 'never').length), 'no report from their computer', '#f43f5e')),
    el('div', { class: 'card mt' }, el('div', { class: 'filters' }, seg, dept, search), holder)
  ]);
}
function exportPeople(list) {
  download('employees-security-status.csv', toCsv(['Name', 'Employee ID', 'Department', 'Location', 'Computer', 'Windows user', 'E-mail', 'Status', 'Last scan', 'Result', 'Critical', 'High', 'Medium', 'Low', 'Setting problems', 'IT policy'],
    list.map(x => [x.name, x.employeeId, x.department, x.location, (x.computers.length ? x.computers : x.named).join(' '), x.windowsUser, x.email, STATUS[x.status], x.lastT ? new Date(x.lastT).toISOString() : '', x.level, x.critical, x.high, x.medium, x.low, x.problems, x.policy])));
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
  const st = { level: q.level || '', text: '' };
  const holder = el('div');
  const level = el('select', { onchange: () => { st.level = level.value; draw(); } }, el('option', { value: '', text: 'All results' }), LEVELS.map(l => el('option', { value: l, text: l === 'None' ? 'Clean' : l, selected: l === st.level })));
  const search = el('input', { type: 'search', placeholder: 'Search computer, employee, user...', oninput: () => { st.text = search.value.toLowerCase(); draw(); } });
  const rows = () => list.filter(r => (!st.level || r.overall === st.level) && (!st.text || [r.computer, r.hostname, r.machineSerial, r.model, r.runBy, r.os, (personOf(r.computer) || {}).name, (personOf(r.computer) || {}).department].join(' ').toLowerCase().includes(st.text)));
  const draw = () => put(holder, computersTable(rows(), false));
  draw();
  add(p, [head('Computers', `${fmt(list.length)} computer(s), each with the result of its latest scan. Click one for its full report.`,
    el('button', { class: 'btn', onclick: () => download('computers.csv', toCsv(['Computer', 'Serial number', 'Make and model', 'Employee', 'Department', 'Result', 'Critical', 'High', 'Medium', 'Low', 'Documents read', 'Setting problems', 'IT policy', 'Antivirus detections', 'Last scan', 'Run by', 'Windows', 'Version'],
      rows().map(r => { const pp = personOf(r.computer) || {}; return [r.computer, r.machineSerial, [r.maker, r.model].filter(Boolean).join(' '), pp.name, pp.department, r.overall, r.critical, r.high, r.medium, r.low, r.docs, r.problems, r.policy, r.threats, new Date(when(r)).toISOString(), r.runBy, r.os, r.version]; }))) }, icon('download'), 'Export CSV')),
  el('div', { class: 'card' }, el('div', { class: 'filters' }, level, search), holder)]);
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
      [r.maker, r.model].filter(Boolean).join(' '), r.runBy && 'run by ' + r.runBy, r.os].filter(Boolean).join(' \u00B7 '),
      levelBadge(r.overall), el('span', { class: 'muted small', text: `${r.scanName}, ${dateText(when(r))} (${ago(when(r))})` })),
    el('div', { class: 'grid g4' },
      kpi('Critical files', 'file', fmt(r.critical), `${pct(r.critical, r.docs)} of ${fmt(r.docs)} documents`, '#f43f5e'),
      kpi('High files', 'file', fmt(r.high), `${fmt(r.medium)} Medium, ${fmt(r.low)} Low`, '#fb923c'),
      kpi('Setting problems', 'sliders', fmt(r.problems), `${fmt(r.warnings)} warnings`, r.problems ? '#fb923c' : '#34d399'),
      kpi('Threats and IT policy', 'bug', fmt(r.threats + r.programs + r.policy), `${fmt(r.threats)} detections, ${fmt(r.programs)} programs, ${fmt(r.policy)} policy`, r.threats ? '#f43f5e' : r.policy ? '#facc15' : '#34d399')),
    el('div', { class: 'grid g2 mt' },
      card('Personal data found', 'eye', 'Files on this computer holding each kind of data.', barRows(d.pia.dataTypes.map(x => ({ label: S.data.typeNames[x.type] || x.name, v: x.files, type: x.type, color: '#38bdf8' })), 0, i => { S.view.fq = { data: i.type }; fileHolder.scrollIntoView({ behavior: 'smooth' }); drawFiles(); })),
      card('Who can reach those files', 'users', 'Exposure of the flagged files.', barRows(d.pia.exposure.map(x => ({ label: x.name, v: x.files, color: '#a78bfa' }))))),
    el('div', { class: 'card mt' }, el('h2', {}, icon('sliders'), 'Security settings'), el('div', { class: 'hsub', text: checks.length ? `${checks.filter(c => c.status === 'Problem').length} problem(s), ${checks.filter(c => c.status === 'Warning').length} warning(s)` : 'The computer checks were not run in this scan.' }),
      checks.length ? sortTable('chk-' + name, [
        { label: 'Status', sort: c => c.status, render: c => badge(c.status, c.status) },
        { label: 'Check', sort: c => c.check, render: c => el('div', {}, el('div', { class: 'fname', text: c.check }), el('div', { class: 'small muted', text: c.area })) },
        { label: 'Detail', render: c => el('div', { class: 'small', text: c.detail }) }], checks) : null),
    threatsCard(d, name),
    el('div', { class: 'card mt' }, el('h2', {}, icon('file'), 'Files with personal data'),
      el('div', { class: 'hsub', text: d.filesShown < d.filesTotal ? `The ${fmt(d.filesShown)} most serious of ${fmt(d.filesTotal)} flagged files.` : `${fmt(d.filesTotal)} flagged file(s). Values are masked: only the last four characters are kept.` }), fileHolder),
    el('div', { class: 'card mt' }, el('h2', {}, icon('activity'), 'Scan history'), el('div', { class: 'hsub', text: `${history.length} report(s) from this computer.` }),
      sortTable('hist-' + name, [
        { label: 'Scan', sort: x => when(x), render: x => el('div', {}, el('div', { text: dateText(when(x)) }), el('div', { class: 'small muted', text: `${x.scanName} \u00B7 ${x.minutes} min \u00B7 v${x.version}` })) },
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
  return el('div', { class: 'card mt' }, el('h2', {}, icon('bug'), 'Threats and IT policy'), el('div', { class: 'hsub', text: rows.length ? `${rows.length} item(s)` : 'Nothing found on this computer.' }),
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
        el('td', { class: 'file' }, el('div', { class: 'fname', text: name }), el('div', { class: 'path', text: f.p.slice(0, f.p.length - name.length) }), f.r ? el('div', { class: 'small', css: { color: '#a5f3fc' }, text: f.r }) : null),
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
        el('td', { class: 'num' }, cnum(h.problem, 'Critical')), el('td', { class: 'num' }, cnum(h.warning, 'High')), el('td', { class: 'num' }, el('span', { class: 'cnum', css: { color: '#34d399' }, text: fmt(h.ok) })),
        el('td', { css: { minWidth: '220px' } }, stack([{ label: 'Problem', v: h.problem, color: '#f43f5e' }, { label: 'Warning', v: h.warning, color: '#fb923c' }, { label: 'OK', v: h.ok, color: '#34d399' }, { label: 'Unknown', v: h.other, color: '#475569' }])));
      if (open !== h.check) return [tr];
      const bad = h.list.filter(x => x.status !== 'OK').sort((a, b) => (a.status === 'Problem' ? 0 : 1) - (b.status === 'Problem' ? 0 : 1));
      return [tr, el('tr', { class: 'detail' }, el('td', { colspan: 5 }, bad.length ? el('table', {}, bad.map(x => el('tr', {},
        el('td', { css: { width: '110px' } }, badge(x.status, x.status)),
        el('td', { css: { width: '200px' } }, el('a', { class: 'mono', href: '#/computer/' + encodeURIComponent(x.computer), text: x.computer }), el('div', { class: 'small muted', text: (personOf(x.computer) || {}).name || '' })),
        el('td', { class: 'small', text: x.detail })))) : el('div', { class: 'muted', text: 'Every computer passes this check.' })))];
    }) : el('tr', {}, el('td', { colspan: 5, class: 'empty', text: 'No computer checks in the reports (scans run with the computer checks off).' }))))));
  draw();
  add(p, [head('Security settings', `Hardening checks from the latest scan of ${fmt(n)} computer(s). Click a check to see which computers fail it and why.`),
    el('div', { class: 'grid g4' },
      kpi('Computers with problems', 'sliders', fmt(S.m.t.compProblems), `of ${fmt(n)}`, S.m.t.compProblems ? '#f43f5e' : '#34d399'),
      kpi('Problems', 'alert', fmt(S.m.t.problems), 'settings to fix now', '#f43f5e'),
      kpi('Warnings', 'activity', fmt(S.m.t.warnings), 'settings to review', '#fb923c'),
      kpi('Most failed', 'shield', list[0] && list[0].problem ? fmt(list[0].problem) : '0', list[0] && list[0].problem ? list[0].check : 'nothing fails', '#fb923c')),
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
  el('div', { class: 'grid g4' },
    kpi('Antivirus detections', 'bug', fmt(t.threats), 'last 30 days', t.threats ? '#f43f5e' : '#34d399'),
    kpi('Suspicious programs', 'alert', fmt(t.programs), 'disguised or hidden programs', t.programs ? '#fb923c' : '#34d399'),
    kpi('Movies and videos', 'film', fmt(t.movies + t.videos), `${fmt(t.movies)} movies, ${fmt(t.videos)} long videos`, t.movies + t.videos ? '#facc15' : '#34d399'),
    kpi('Torrent items', 'download', fmt(t.torrents), 'files and programs', t.torrents ? '#facc15' : '#34d399')),
  el('div', { class: 'card mt' }, rows.length ? threatTable(rows, true, 'policyAll') : el('div', { class: 'empty', text: 'Nothing found on any computer.' }))]);
}

function pageSearch(p, q) {
  const n = String(q.q || '').toLowerCase();
  const people = S.m.people.concat(S.m.extras).filter(x => [x.name, x.employeeId, x.email, x.department, x.computer, x.windowsUser].join(' ').toLowerCase().includes(n));
  const comps = [...S.m.latest.values()].filter(r => [r.computer, r.hostname, r.machineSerial, r.model, r.runBy].join(' ').toLowerCase().includes(n));
  const files = S.data.files.filter(f => f.p.toLowerCase().includes(n)).length;
  add(p, [head(`Search: ${q.q || ''}`, `${people.length} employee(s), ${comps.length} computer(s), ${fmt(files)} file(s).`),
    el('div', { class: 'grid g2' },
      card('Employees', 'users', null, people.length ? el('div', { class: 'rows' }, people.slice(0, 30).map(x => el('div', { class: 'brow link', onclick: () => x.computers.length ? go('#/computer/' + encodeURIComponent(x.computers[0])) : go('#/people' + qs({ q: x.name })) },
        el('div', { class: 'n', text: `${x.name || x.computer} \u00B7 ${x.department}` }), el('div', {}, statusBadge(x.status)), el('div', { class: 'v' }, x.level ? levelBadge(x.level) : ''), el('div', { class: 'chev', text: '\u203A' })))) : el('div', { class: 'muted', text: 'No match.' })),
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
      el('div', { class: 'hrow' }, el('div', {}, el('h2', {}, icon('users'), `Employees (${dr.people.length})`),
        el('div', { class: 'hsub', text: 'Match by computer name (several separated by commas) or Windows user (DOMAIN\\user, matched to who ran the scan).' })),
        el('div', { class: 'acts', css: { display: 'flex', gap: '8px' } }, search, el('button', { class: 'btn', onclick: () => { dr.people.push({ id: Math.random().toString(16).slice(2, 14), name: '', employeeId: '', department: '', location: '', computer: '', windowsUser: '', email: '', notes: '' }); setDirty(); draw(); } }, icon('plus'), 'Add employee'))),
      holder),
    el('div', { class: 'grid g2 mt' },
      el('div', { class: 'card' }, el('h2', {}, icon('cog'), 'Settings'), el('div', { css: { height: '12px' } }),
        el('div', { class: 'form' }, el('label', { text: 'Organisation name' }), org, el('label', { text: 'Overdue after (days)' }), days),
        el('div', { css: { height: '16px' } }),
        S.mode === 'static' ? el('div', { class: 'form' }, el('label', { text: 'GitHub token' }), token,
          el('span'), el('div', { class: 'small muted', text: `Fine-grained token with Contents read and write on ${d.reportsRepo || 'the reports repository'}. Kept only in this tab, never saved.` })) : null,
        el('div', { css: { display: 'flex', gap: '12px', alignItems: 'center', marginTop: '16px' } }, saveBtn, status)),
      el('div', { class: 'card' }, el('h2', {}, icon('shield'), 'Data and security'), el('div', { css: { height: '12px' } }),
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
