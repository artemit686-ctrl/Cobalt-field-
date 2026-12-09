// Google sign-in (localStorage now, Firebase Google Auth later) + local ban list.
// The signed-in profile is kept in localStorage `cf_auth`; the ban list — by email
// or by nickname — in `cf_bans`. Neither is a server: this is the standalone shell,
// so the gates below are cosmetic until Firebase is wired in (see initGoogleAuth).
export const ADMIN_EMAIL = 'artemit686@gmail.com';
const AUTH_KEY = 'cf_auth';
const BANS_KEY = 'cf_bans';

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
  const a = {
    email: normEmail(profile?.email),
    name: String(profile?.name ?? '').trim(),
    provider: profile?.provider ?? 'local',
    at: profile?.at ?? Date.now(),
  };
  lsSet(AUTH_KEY, a);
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
export async function signInWithGoogle(email) {
  const cfg = typeof window !== 'undefined' ? window.__FIREBASE_CONFIG__ : null;
  if (cfg?.apiKey && firebaseReady) {
    try {
      const auth = await firebaseReady;
      if (auth) {
        const { GoogleAuthProvider, signInWithPopup } = await import('firebase/auth');
        const cred = await signInWithPopup(auth, new GoogleAuthProvider());
        const u = cred?.user;
        return saveAuth({ email: u?.email, name: u?.displayName, provider: 'firebase-google' });
      }
    } catch { /* fall through to the local profile below */ }
  }
  const e = normEmail(email);
  if (!e || !e.includes('@')) throw new Error('Введи Google-почту, например you@gmail.com');
  initGoogleAuth();
  return saveAuth({ email: e, name: e.split('@')[0], provider: 'local' });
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
// every other profile (and a signed-out session) gets none — the existing
// ui.js/fps.js gates (`owner || s.isAdmin`) then hide the whole admin panel.
export function applyAuthToState(state, auth) {
  if (!state) return state;
  const admin = !!auth && isAdminEmail(auth.email);
  state.isAdmin = admin;
  state.email = auth?.email ?? null;
  if (auth?.name) state.displayName = auth.name;
  return state;
}
export function authBanned(state, auth) {
  return isBanned({ email: auth?.email ?? state?.email, name: auth?.name ?? state?.displayName });
}

// Admin-only bans panel (rendered by main.js only when state.isAdmin): ban or
// unban by nickname or email, plus the current local ban list.
export function bansPanelHTML(state, auth) {
  if (!state?.isAdmin) return '';
  const bans = getBans();
  const rows = bans.length
    ? bans.map((b) => `<div style="display:flex;gap:6px;align-items:center;padding:4px 0;border-top:1px solid #ffffff22;font-size:12px">
        <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(b.byEmail || b.byName || '?')}${b.byEmail && b.byName ? ' · ' + escHtml(b.byName) : ''}</span>
        <button onclick="sendAction('adminBan',{unban:'${escHtml(b.byEmail || b.byName || '')}'})" style="pointer-events:auto;background:#1f2a1a;border:1px solid #7ee08a;color:#b8f0a0;padding:4px 10px;border-radius:4px;font-weight:800;cursor:pointer">РАЗБАН</button></div>`).join('')
    : `<div style="font-size:12px;opacity:.6;padding:4px 0">банов на этом устройстве нет</div>`;
  return `<div data-interactive style="pointer-events:auto;position:fixed;right:12px;bottom:64px;z-index:85;width:min(340px,92vw);background:#151310f2;border:2px solid #ff5a4a;border-radius:8px;padding:12px 14px;color:#f3ead8;font-family:inherit;box-shadow:0 10px 30px #000c">
    <div style="font-weight:900;letter-spacing:2px;color:#ff8a7a;font-size:13px">АДМИН · БАНЫ</div>
    <div style="font-size:11px;opacity:.7;margin:4px 0 8px">бан/разбан игрока по нику или Google-почте — на этом устройстве (cf_bans). забаненный видит экран блокировки при входе.</div>
    <input id="adm-ban-target" type="text" placeholder="ник или email@gmail.com" onkeydown="event.stopPropagation()" style="pointer-events:auto;width:100%;box-sizing:border-box;padding:9px 10px;background:#0d0c0a;border:1px solid #c8a24a;border-radius:5px;color:#f3ead8;font-family:inherit;font-size:14px;outline:none;margin-bottom:8px">
    <div style="display:flex;gap:6px">
      <button onclick="sendAction('adminBan',{ban:document.getElementById('adm-ban-target')?.value||''})" style="pointer-events:auto;flex:1;padding:9px 0;background:#4a1610;border:1px solid #ff5a4a;border-radius:5px;color:#ffd8cc;font-weight:900;cursor:pointer">ЗАБАНИТЬ</button>
      <button onclick="sendAction('adminBan',{unban:document.getElementById('adm-ban-target')?.value||''})" style="pointer-events:auto;flex:1;padding:9px 0;background:#1f2a1a;border:1px solid #7ee08a;border-radius:5px;color:#b8f0a0;font-weight:900;cursor:pointer">РАЗБАНИТЬ</button>
    </div>${rows}</div>`;
}
