// Google sign-in (localStorage now, Firebase Google Auth later) + local ban list.
// The signed-in profile is kept in localStorage `cf_auth`; the ban list — by email
// or by nickname — in `cf_bans`. Neither is a server: this is the standalone shell,
// so the gates below are cosmetic until Firebase is wired in (see initGoogleAuth).
export const ADMIN_EMAIL = 'artemit686@gmail.com';
const AUTH_KEY = 'cf_auth';
const BANS_KEY = 'cf_bans';
const BANS_PANEL_KEY = 'cf_bans_collapsed'; // the АДМИН · БАНЫ panel starts collapsed if the admin left it so
const NICKS_KEY = 'cf_nicknames';

function lsGet(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function lsSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

export const normEmail = (v) => String(v ?? '').trim().toLowerCase();
export const isAdminEmail = (email) => normEmail(email) === ADMIN_EMAIL;
export const escHtml = (v) => String(v ?? '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));

export function getAuth() {
  const a = lsGet(AUTH_KEY, null);
  return a && typeof a === 'object' && a.email ? a : null;
}
export function saveAuth(profile) {
  const name = normNickname(profile?.name);
  const a = {
    email: normEmail(profile?.email),
    name,
    provider: profile?.provider ?? 'local',
    at: profile?.at ?? Date.now(),
  };
  lsSet(AUTH_KEY, a);
  if (name) claimNickname(name, a.email);
  return a;
}
export function clearAuth() {
  try { localStorage.removeItem(AUTH_KEY); } catch {}
}

// Firebase Google Auth stub. When firebase is installed and config is present
// (window.__FIREBASE_CONFIG__ = { apiKey, authDomain, projectId, ... }), swap the
// local branch for:  import('firebase/app') / getAuth / GoogleAuthProvider /
// signInWithPopup(auth, provider) and map user.email/displayName onto saveAuth().
// Until then the button resolves with the typed email (dev fallback).
let firebaseReady = null;
export function initGoogleAuth() {
  const cfg = typeof window !== 'undefined' ? window.__FIREBASE_CONFIG__ : null;
  if (!cfg?.apiKey) return null;
  firebaseReady = (async () => {
    const { initializeApp } = await import('firebase/app');
    const { getAuth } = await import('firebase/auth');
    const app = initializeApp(cfg);
    return getAuth(app);
  })().catch(() => null);
  return firebaseReady;
}
// ── unique nicknames ────────────────────────────────────────────────────────
// Nicknames are claimed in localStorage `cf_nicknames`: [{ nick, email, key, at }]
// (key = lower-cased nick, matching is case-insensitive). The same claim is
// mirrored to the Spawn server table `nicknames` via ctx.sql when the engine
// provides it — the shim in src/main.js answers { rows: [] } locally, so the
// local registry is what actually gates sign-in until a server is wired in.
// A nickname already claimed by ANOTHER email blocks sign-in; the same email
// re-claiming its own nick is fine (relogin / rename displayName from Google).
export const normNickname = (v) => String(v ?? '').trim().replace(/\s+/g, ' ');
export const nicknameKey = (v) => normNickname(v).toLowerCase();
export function getNicknames() {
  const n = lsGet(NICKS_KEY, []);
  return Array.isArray(n) ? n : [];
}
export function nicknameOwner(nick) {
  const k = nicknameKey(nick);
  if (!k) return null;
  return getNicknames().find((e) => nicknameKey(e?.nick) === k) ?? null;
}
export function isNicknameTaken(nick, email = '') {
  const owner = nicknameOwner(nick);
  return !!owner && normEmail(owner.email) !== normEmail(email);
}
export function claimNickname(nick, email) {
  const n = normNickname(nick), e = normEmail(email);
  if (!n || !e) return getNicknames();
  const list = getNicknames().filter((x) => nicknameKey(x?.nick) !== n.toLowerCase());
  list.push({ nick: n, email: e, key: n.toLowerCase(), at: Date.now() });
  lsSet(NICKS_KEY, list);
  return list;
}
export function releaseNickname(nick, email = '') {
  const k = nicknameKey(nick);
  if (!k) return getNicknames();
  const list = getNicknames().filter((x) => !(nicknameKey(x?.nick) === k && (!email || normEmail(x.email) === normEmail(email))));
  lsSet(NICKS_KEY, list);
  return list;
}
// Throws Error('Этот ник уже занят') when the nick belongs to a different email
// (or is empty); returns the normalized nick otherwise.
export function assertNicknameFree(nick, email) {
  const n = normNickname(nick);
  if (!n) throw new Error('Введи игровой ник');
  if (n.length < 2 || n.length > 24) throw new Error('Ник — от 2 до 24 символов');
  if (isNicknameTaken(n, email)) throw new Error('Этот ник уже занят');
  return n;
}

export async function signInWithGoogle(email, nickname) {
  const cfg = typeof window !== 'undefined' ? window.__FIREBASE_CONFIG__ : null;
  if (cfg?.apiKey && firebaseReady) {
    try {
      const auth = await firebaseReady;
      if (auth) {
        const { GoogleAuthProvider, signInWithPopup } = await import('firebase/auth');
        const cred = await signInWithPopup(auth, new GoogleAuthProvider());
        const u = cred?.user;
        const e = normEmail(u?.email);
        const wanted = normNickname(nickname) || normNickname(u?.displayName);
        // Firebase profile has no server registry to ask here, so the local
        // registry is the gate: a taken nick stops the sign-in before saveAuth.
        const name = nickname ? assertNicknameFree(wanted, e) : wanted;
        // Mirror the claim to Firestore when a database is configured.
        await claimNicknameRemote(name, e).catch(() => {});
        return saveAuth({ email: e, name, provider: 'firebase-google' });
      }
    } catch (err) {
      if (err?.message === 'Этот ник уже занят') throw err;
      /* fall through to the local profile below */
    }
  }
  const e = normEmail(email);
  if (!e || !e.includes('@')) throw new Error('Введи Google-почту, например you@gmail.com');
  initGoogleAuth();
  // The local fallback needs the typed nickname: it must be free (or already
  // claimed by this same email), otherwise sign-in is blocked entirely.
  const name = assertNicknameFree(nickname ?? e.split('@')[0], e);
  return saveAuth({ email: e, name, provider: 'local' });
}

// Firestore mirror of the local nickname registry. No-ops until
// window.__FIREBASE_CONFIG__ carries a config AND a Firestore db is created
// with initFirestore(cfg) from the host page; every failure is swallowed so
// the local registry remains the gate.
let firestoreDb = null;
export function initFirestore(db) { firestoreDb = db ?? null; return firestoreDb; }
export async function claimNicknameRemote(nick, email) {
  const n = normNickname(nick), e = normEmail(email);
  if (!n || !e || !firestoreDb) return false;
  const { doc, getDoc, setDoc } = await import('firebase/firestore');
  const ref = doc(firestoreDb, 'nicknames', n.toLowerCase());
  const snap = await getDoc(ref);
  if (snap.exists() && normEmail(snap.data()?.email) !== e) throw new Error('Этот ник уже занят');
  await setDoc(ref, { nick: n, email: e, at: Date.now() }, { merge: true });
  return true;
}

// ── bans ────────────────────────────────────────────────────────────────────
// Entry: { byEmail?, byName?, at, reason? } — matched against the signed-in
// email (case-insensitive) or the player nickname (exact, case-insensitive).
export function getBans() {
  const b = lsGet(BANS_KEY, []);
  return Array.isArray(b) ? b : [];
}
export function isBanned({ email, name } = {}) {
  const e = normEmail(email), n = String(name ?? '').trim().toLowerCase();
  if (!e && !n) return false;
  return getBans().some((b) =>
    (e && normEmail(b.byEmail) === e) || (n && String(b.byName ?? '').trim().toLowerCase() === n));
}
export function banPlayer(target, reason = '') {
  const byEmail = normEmail(target?.email ?? (String(target ?? '').includes('@') ? target : ''));
  const byName = String(target?.name ?? (byEmail ? '' : target ?? '')).trim();
  if (!byEmail && !byName) return getBans();
  const bans = getBans().filter((b) =>
    !(byEmail && normEmail(b.byEmail) === byEmail) && !(byName && String(b.byName ?? '').trim().toLowerCase() === byName.toLowerCase()));
  bans.push({ byEmail: byEmail || undefined, byName: byName || undefined, reason: String(reason ?? ''), at: Date.now() });
  lsSet(BANS_KEY, bans);
  return bans;
}
export function unbanPlayer(target) {
  const byEmail = normEmail(target?.email ?? (String(target ?? '').includes('@') ? target : ''));
  const byName = String(target?.name ?? (byEmail ? '' : target ?? '')).trim().toLowerCase();
  const bans = getBans().filter((b) =>
    !(byEmail && normEmail(b.byEmail) === byEmail) && !(byName && String(b.byName ?? '').trim().toLowerCase() === byName));
  lsSet(BANS_KEY, bans);
  return bans;
}

// state.isAdmin follows the signed-in email only: the admin email gets rights,
// every other profile (and a signed-out session) gets none — ui.js/fps.js/
// royale.js then gate the whole built-in admin panel on state.email itself.
export function applyAuthToState(state, auth) {
  if (!state) return state;
  const admin = !!auth && isAdminEmail(auth.email);
  state.isAdmin = admin;
  state.email = auth?.email ?? null;
  if (state.email && !isAdminEmail(state.email)) { // no rights survive a non-admin profile, whatever the save says
    state.adminOpen = false;
    for (const k of Object.keys(state)) if (k.startsWith('admin') && k !== 'isAdmin') state[k] = undefined;
  }
  if (auth?.name) state.displayName = auth.name;
  return state;
}
export function authBanned(state, auth) {
  return isBanned({ email: auth?.email ?? state?.email, name: auth?.name ?? state?.displayName });
}

// Admin-only bans panel (rendered by main.js only for the admin email): ban or
// unban by nickname or email, plus the current local ban list. «—»/«БАНЫ» folds
// it to a chip so it stops covering ПРИЦЕЛ/ПРЫЖОК mid-raid; the state persists.
export function bansPanelCollapsed() {
  try { return localStorage.getItem(BANS_PANEL_KEY) === '1'; } catch { return false; }
}
export function toggleBansPanel() {
  const next = !bansPanelCollapsed();
  try { localStorage.setItem(BANS_PANEL_KEY, next ? '1' : '0'); } catch {}
  const body = document.getElementById('adm-bans-body');
  if (body) body.style.display = next ? 'none' : '';
  const btn = document.getElementById('adm-bans-toggle');
  if (btn) btn.textContent = next ? 'БАНЫ' : '—';
  const panel = btn?.closest('[data-interactive]');
  if (panel) {
    panel.style.width = next ? 'auto' : 'min(340px,92vw)';
    panel.style.padding = next ? '8px 10px' : '12px 14px';
  }
  return next;
}
export function bansPanelHTML(state, auth) {
  if (!isAdminEmail(state?.email ?? auth?.email)) return '';
  const collapsed = bansPanelCollapsed();
  const bans = getBans();
  const rows = bans.length
    ? bans.map((b) => `<div style="display:flex;gap:6px;align-items:center;padding:4px 0;border-top:1px solid #ffffff22;font-size:12px">
        <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(b.byEmail || b.byName || '?')}${b.byEmail && b.byName ? ' · ' + escHtml(b.byName) : ''}</span>
        <button onclick="sendAction('adminBan',{unban:'${escHtml(b.byEmail || b.byName || '')}'})" style="pointer-events:auto;background:#1f2a1a;border:1px solid #7ee08a;color:#b8f0a0;padding:4px 10px;border-radius:4px;font-weight:800;cursor:pointer">РАЗБАН</button></div>`).join('')
    : `<div style="font-size:12px;opacity:.6;padding:4px 0">банов на этом устройстве нет</div>`;
  return `<div data-interactive style="pointer-events:auto;position:fixed;right:12px;bottom:64px;z-index:85;width:${collapsed ? 'auto' : 'min(340px,92vw)'};background:#151310f2;border:2px solid #ff5a4a;border-radius:8px;padding:${collapsed ? '8px 10px' : '12px 14px'};color:#f3ead8;font-family:inherit;box-shadow:0 10px 30px #000c">
    <div style="display:flex;gap:8px;align-items:center">
      <div style="flex:1;font-weight:900;letter-spacing:2px;color:#ff8a7a;font-size:13px;white-space:nowrap">АДМИН · БАНЫ</div>
      <button id="adm-bans-toggle" onclick="toggleBansPanel()" style="pointer-events:auto;flex:none;min-width:44px;padding:6px 8px;background:#2a241a;border:1px solid #c8a24a;border-radius:4px;color:#ffd8cc;font-weight:900;cursor:pointer;font-family:inherit">${collapsed ? 'БАНЫ' : '—'}</button>
    </div>
    <div id="adm-bans-body" style="display:${collapsed ? 'none' : ''}">
    <div style="font-size:11px;opacity:.7;margin:4px 0 8px">бан/разбан игрока по нику или Google-почте — на этом устройстве (cf_bans). забаненный видит экран блокировки при входе.</div>
    <input id="adm-ban-target" type="text" placeholder="ник или email@gmail.com" onkeydown="event.stopPropagation()" style="pointer-events:auto;width:100%;box-sizing:border-box;padding:9px 10px;background:#0d0c0a;border:1px solid #c8a24a;border-radius:5px;color:#f3ead8;font-family:inherit;font-size:14px;outline:none;margin-bottom:8px">
    <div style="display:flex;gap:6px">
      <button onclick="sendAction('adminBan',{ban:document.getElementById('adm-ban-target')?.value||''})" style="pointer-events:auto;flex:1;padding:9px 0;background:#4a1610;border:1px solid #ff5a4a;border-radius:5px;color:#ffd8cc;font-weight:900;cursor:pointer">ЗАБАНИТЬ</button>
      <button onclick="sendAction('adminBan',{unban:document.getElementById('adm-ban-target')?.value||''})" style="pointer-events:auto;flex:1;padding:9px 0;background:#1f2a1a;border:1px solid #7ee08a;border-radius:5px;color:#b8f0a0;font-weight:900;cursor:pointer">РАЗБАНИТЬ</button>
    </div>
    <button onclick="sendAction('adminTranslate')" style="pointer-events:auto;width:100%;margin-top:6px;padding:8px 0;background:#1a2a3a;border:1px solid #6ab0e8;border-radius:5px;color:#b8d8f0;font-weight:900;cursor:pointer">ПЕРЕВЕСТИ СТРОКИ (i18n)</button>
    ${rows}</div></div>`;
}
