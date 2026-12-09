import { POSE_CLIPS } from "./lib/data/pose-clips.js";
import { LANGS, LANG_NAME, trHtml } from "./lib/i18n.js";
import { PETS, petBuyable, SIZE_MIN, SIZE_MAX } from "./lib/pets.js";
import { MAPS, MODES } from "./lib/match.js";
import { LAUNCH, launchLeft, modesLocked, hms } from "./lib/launch.js"; // ЗАПУСК
import { MEDALS, MEDAL, CATS as MEDAL_CATS, RARITY, medalImg, perkText } from "./lib/medals.js"; // МЕДАЛИ
import { deemoji } from "./lib/icons.js"; // painted 2D icons in place of every emoji
import { WNAME } from "./lib/extras.js";
import EMOTES from "./lib/data/emotes.yml";
import QC from "./lib/data/quickchat.yml";
import SHOP from "./lib/data/shop.yml";
import { SKINS, SKIN_ORDER } from "./lib/skins.js";
import { CHARACTERS } from "./lib/data/characters.js";
import { RANKS, rankOf, skinRank } from "./lib/ranks.js";
// The HUD: score and tickets on top, crosshair and hitmarker, hurt arrow, health bottom-left,
// magazine bottom-left above it (the right side is your thumbs'), the feed, banners for each phase.

// ---- touch buttons: drawn here so each player can drag them and size them (saved in player.state.pad) ----
const PAD = {
  fire: { icon: "/cdn/value.7d627c800b4993a517b78c96411e31dc9b8799ef880d93a4663c9911f87ad3a3.png", label: "ОГОНЬ", x: 80, y: 70, d: 96, hot: true },
  aim: { icon: "/cdn/value.be43e3a4f340c5d88cf260990a6458d1fd7a09e1f29bee98085917731c8040b5.png", label: "ПРИЦЕЛ", x: 67, y: 85, d: 66 },
  reload: { icon: "/cdn/value.0864f60def9ff218e01904f0d9e4204f1aac4fd98a79d9bca77bfc9b48e1e68e.png", label: "ПЕРЕЗАР", x: 80, y: 44, d: 62 },
  jump: { icon: "/cdn/value.1d5950353c066d726469ca0121909144526d16d2d417c710fc8e435856520cd3.png", label: "ПРЫЖОК", x: 91, y: 89, d: 62 },
  crouch: { icon: "/cdn/value.877c665dc90986786f79093d669c76dd1f3ae8c1f767ba5ca48bb64ac91fb0b4.png", label: "ПРИСЕД", x: 55, y: 89, d: 62 },
  sprint: { icon: "/cdn/value.04ddff2d4c060e43dede257f77de89312915180e9115a183c1fef05266bd55a1.png", label: "БЕГ", x: 67, y: 62, d: 60 },
  swap: { icon: "/cdn/value.95ee94c19548508a760f9ccfc3a8742edb63dbed1de8a0364351f1f6cc394fee.png", label: "СМЕНА", x: 91, y: 62, d: 58 },
  mark: { label: "МЕТКА", x: 66, y: 30, d: 54, txt: true }, // МЕТКИ: a press marks where you aim
  qchat: { label: "ЧАТ", x: 55, y: 30, d: 50, txt: true, tap: true }, // БЫСТРЫЙ ЧАТ: a tap opens the phrases
  leanL: { label: "◀ ВЫГЛ", x: 6, y: 58, d: 56, txt: true }, // ВЫГЛЯДЫВАНИЕ (creator's pick #25): tap leans, tap again stands straight
  leanR: { label: "ВЫГЛ ▶", x: 15, y: 50, d: 56, txt: true },
  nade: { icon: "/cdn/value.ffb8cdd7350a21f6fb3b61b904015353464575cda54a589083a9a83e529d939d.png", label: "ГРАНАТА", x: 55, y: 66, d: 60, bomb: true }, // hold: the arc; let go: the throw
  sword: { label: "МЕЧ", x: 33, y: 76, d: 52, txt: true, blade: true }, // МЕЧ (creator 2026-12-01): its own button, in a raid while a blade is equipped
  holster: { label: "УБРАТЬ", x: 33, y: 89, d: 52, txt: true }, // УБРАТЬ ОРУЖИЕ (creator 2026-11-30): the gun onto the back, again to draw it
  prone: { label: "ЛЁЖА", x: 44, y: 76, d: 52, txt: true }, // ЛЁЖА (creator 2026-11-30, PUBG reference): tap lies down, tap again stands
  // ОСМОТР button removed (creator 2026-12-07 «убери кнопку осмотра»); F still inspects on a keyboard
  shop: { icon: "/cdn/value.7f75326d662d21dcaf50d20e730eadad5272f966bf0b7fa2e2efcf4ca58c0eaf.png", label: "ЗАКУП", x: 91, y: 38, d: 54, bomb: true },
};
let grab = null; // { k, x, y } while a finger drags a button in the editor
export function padDown(e, k) { e.preventDefault(); sendAction(k, undefined, { down: true }); }
export function padUp(e, k) { e.preventDefault(); sendAction(k, undefined, { down: false }); }
export function padGrab(e, k) { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); grab = { k, x: (e.clientX / innerWidth) * 100, y: (e.clientY / innerHeight) * 100 }; padMove(e); }
export function padMove(e) {
  if (!grab) return;
  grab.x = (e.clientX / innerWidth) * 100; grab.y = (e.clientY / innerHeight) * 100;
  const el = document.getElementById("pad-" + grab.k); if (el) { el.style.left = grab.x + "%"; el.style.top = grab.y + "%"; }
}
export function padDrop() { if (!grab) return; sendAction("pad", { k: grab.k, x: grab.x, y: grab.y }); const g = grab; setTimeout(() => { if (grab === g) grab = null; }, 400); }
export function padSet(v) { sendAction("pad", v); }
// ОКНА (creator 2026-12-01 «настраивать не только кнопки, но и все окна интерфейса в матчах»): each HUD window is a layer
// shifted and scaled about its own corner; saved per player in player.state.hud[k] = { dx, dy (vw/vh), s }
const WIN = {
  score: { label: "СЧЁТ", ox: 50, oy: 3 }, map: { label: "КАРТА", ox: 8, oy: 22 }, hp: { label: "ХП И ПАТРОНЫ", ox: 16, oy: 96 },
  feed: { label: "УБИЙСТВА", ox: 10, oy: 62 }, raid: { label: "ЗОНА", ox: 82, oy: 14 }, fps: { label: "FPS", ox: 6, oy: 30 },
};
function winOf(s, k) { const L = s.hud?.[k] ?? {}; return { dx: L.dx ?? 0, dy: L.dy ?? 0, s: L.s ?? 1 }; }
function win(s, k, html) {
  if (!html) return "";
  const W = WIN[k], L = winOf(s, k);
  if (!L.dx && !L.dy && L.s === 1 && !s.padEdit) return html;
  return `<div id="win-${k}" style="position:absolute;inset:0;pointer-events:none;transform:translate(${L.dx}vw,${L.dy}vh) scale(${L.s});transform-origin:${W.ox}% ${W.oy}%">${html}</div>`;
}
let wgrab = null;
export function winGrab(e, k, dx, dy) { e.preventDefault(); e.stopPropagation(); e.currentTarget.setPointerCapture?.(e.pointerId); wgrab = { k, x0: e.clientX, y0: e.clientY, dx, dy, ndx: dx, ndy: dy }; }
export function winMove(e) {
  if (!wgrab) return;
  wgrab.ndx = wgrab.dx + ((e.clientX - wgrab.x0) / innerWidth) * 100; wgrab.ndy = wgrab.dy + ((e.clientY - wgrab.y0) / innerHeight) * 100;
  const el = document.getElementById("win-" + wgrab.k); if (el) el.style.transform = el.style.transform.replace(/translate\([^)]*\)/, `translate(${wgrab.ndx}vw,${wgrab.ndy}vh)`);
  const hd = document.getElementById("winh-" + wgrab.k); if (hd) hd.style.translate = `${((e.clientX - wgrab.x0))}px ${((e.clientY - wgrab.y0))}px`;
}
export function winDrop() { if (!wgrab) return; const g = wgrab; wgrab = null; sendAction("pad", { win: g.k, dx: g.ndx, dy: g.ndy }); }
function winHandles(s) {
  let h = "";
  for (const [k, W] of Object.entries(WIN)) {
    const L = winOf(s, k), x = Math.max(4, Math.min(96, W.ox + L.dx)), y = Math.max(4, Math.min(96, W.oy + L.dy));
    h += `<div id="winh-${k}" data-interactive style="pointer-events:auto;touch-action:none;position:absolute;left:${x}%;top:${y}%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:4px;background:#0d2a3add;border:2px dashed #8fd0ff;border-radius:6px;padding:3px 5px;font-size:11px;font-weight:800;color:#e8f6ff;z-index:3">
      <span onpointerdown="winGrab(event,'${k}',${L.dx},${L.dy})" onpointermove="winMove(event)" onpointerup="winDrop()" onpointercancel="winDrop()" style="padding:4px 6px;cursor:move">✥ ${W.label}</span>
      <button onclick="padSet({ win: '${k}', ds: -0.1 })" style="pointer-events:auto;width:24px;height:24px;background:#1a3a4a;border:1px solid #8fd0ff;color:#fff;font-family:inherit;font-weight:900">−</button>
      <span style="min-width:30px;text-align:center">${Math.round(L.s * 100)}%</span>
      <button onclick="padSet({ win: '${k}', ds: 0.1 })" style="pointer-events:auto;width:24px;height:24px;background:#1a3a4a;border:1px solid #8fd0ff;color:#fff;font-family:inherit;font-weight:900">+</button></div>`;
  }
  return h;
}
// CONFLICT ZONE bunker (creator 2026-11-30: «крутить персонажа в главном меню»): a drag across the soldier turns him
let spin = null;
export function spinDown(e) { spin = { x: e.clientX }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} }
export function spinMove(e) { if (!spin) return; const dx = e.clientX - spin.x; if (Math.abs(dx) >= 6) { spin.x = e.clientX; sendAction("mr", { op: "spin", dx }); } }
export function spinUp() { spin = null; }
function touchPad(s, bomb) {
  const L = s.pad ?? {}, size = L.size ?? 1, alpha = L.alpha ?? 0.75, edit = !!s.padEdit;
  let h = `<div class="tpad" style="position:absolute;inset:0">`;
  for (const [k, b] of Object.entries(PAD)) {
    if (b.blade && !(s.raid?.at && s.mr?.blade)) continue;
    if (b.bomb && !bomb && !(k === "nade" && s.raid?.at && s.nades?.he > 0)) continue; // CONFLICT ZONE: ГРАНАТА while you carry one
    const at = grab?.k === k ? grab : L[k] ?? b, d = Math.round(b.d * size);
    const on = k === "qchat" ? s.qcOpen : k === "leanL" ? s.lean === -1 : k === "leanR" ? s.lean === 1 : k === "aim" ? s.ads : k === "crouch" ? s.crouch : k === "prone" ? s.prone : k === "holster" ? s.holstered && !s.bladeOut : k === "sword" ? s.holstered && s.bladeOut : k === "sprint" ? s.sprint : k === "fly" ? s.flying : false;
    const bg = b.hot ? `oklch(0.45 0.16 30 / ${alpha})` : on ? `oklch(0.62 0.1 75 / ${alpha})` : `oklch(0.22 0.02 80 / ${alpha * 0.8})`;
    const ev = edit
      ? `onpointerdown="padGrab(event,'${k}')" onpointermove="padMove(event)" onpointerup="padDrop()" onpointercancel="padDrop()"`
      : `onpointerdown="padDown(event,'${k}')" onpointerup="padUp(event,'${k}')" onpointercancel="padUp(event,'${k}')" onpointerleave="padUp(event,'${k}')"`;
    h += `<button id="pad-${k}" data-interactive ${ev} style="pointer-events:auto;touch-action:none;position:absolute;left:${at.x}%;top:${at.y}%;width:${d}px;height:${d}px;transform:translate(-50%,-50%);border-radius:50%;background:${bg};border:2px ${edit ? "dashed oklch(0.9 0.15 85)" : `solid oklch(0.85 0.1 75 / ${Math.min(1, alpha + 0.15)})`};color:oklch(0.96 0.03 85 / ${Math.min(1, alpha + 0.25)});font-family:inherit;font-weight:800;font-size:${Math.round(Math.max(10, d * 0.17))}px;letter-spacing:.03em;user-select:none;-webkit-user-select:none;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;gap:1px">${b.icon ? `<img src="${b.icon}" alt="" draggable="false" style="width:${Math.round(d * 0.5)}px;height:${Math.round(d * 0.5)}px;object-fit:contain;pointer-events:none;filter:drop-shadow(0 1px 2px #000a)">` : ""}<span style="font-size:${Math.round(Math.max(b.txt ? 10 : 7, d * (b.txt ? 0.2 : 0.11)))}px;line-height:1.05;opacity:${b.txt ? 1 : 0.85};pointer-events:none;text-align:center">${b.label}</span></button>`;
  }
  if (s.qcOpen && !edit) { // БЫСТРЫЙ ЧАТ: a little window above its button; scroll, tap a line
    const at = grab?.k === "qchat" ? grab : L.qchat ?? PAD.qchat;
    h += `<div data-interactive style="pointer-events:auto;touch-action:pan-y;position:absolute;left:${Math.min(80, Math.max(20, at.x))}%;top:${at.y}%;transform:translate(-50%,calc(-100% - 34px));width:min(230px,36vw);max-height:min(260px,46vh);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:#15120cee;border:1px solid #c8b08a99;border-radius:10px;padding:5px;display:flex;flex-direction:column;gap:4px">
      <div style="font-size:10px;letter-spacing:3px;color:#c8b08a;padding:2px 4px">СВОИМ В ЧАТ</div>
      ${QC.lines.map((t, i) => `<button onclick="sendAction('qchat', { k: ${i} })" style="pointer-events:auto;touch-action:pan-y;text-align:left;background:#241e14;border:1px solid #c8b08a44;border-radius:7px;color:#f3ead8;font-family:inherit;font-size:13px;font-weight:700;padding:8px 9px">${t}</button>`).join("")}</div>`;
  }
  if (edit) {
    h += winHandles(s);
    h += `<div data-interactive style="pointer-events:auto;position:absolute;left:50%;top:30%;transform:translateX(-50%);background:#1a160fee;border:2px solid #c8b08a;padding:10px 14px;display:flex;flex-direction:column;gap:8px;min-width:280px;font-size:13px">
      <div style="font-weight:800;letter-spacing:2px;color:#ffd9a0">КНОПКИ И ОКНА</div>
      <div style="opacity:.8">кнопки тащи пальцем. окна за ✥, размер − и +</div>
      <label style="display:flex;align-items:center;gap:8px">РАЗМЕР <input type="range" min="0.6" max="1.8" step="0.05" value="${size}" onchange="padSet({ size: +this.value })" style="flex:1"></label>
      <label style="display:flex;align-items:center;gap:8px">ПРОЗРАЧН. <input type="range" min="0.2" max="1" step="0.05" value="${alpha}" onchange="padSet({ alpha: +this.value })" style="flex:1"></label>
      <div style="display:flex;gap:6px">
        <button onclick="padSet({ reset: true })" style="flex:1;padding:7px;background:#3a2f22;border:1px solid #c8b08a88;color:#f3ead8;font-family:inherit">СБРОС</button>
        <button onclick="padSet({ winReset: true })" style="flex:1;padding:7px;background:#1a3a4a;border:1px solid #8fd0ff88;color:#e8f6ff;font-family:inherit">ОКНА СБРОС</button>
        <button onclick="padSet({ keys: true })" style="flex:1;padding:7px;background:#3a2f22;border:1px solid #c8b08a88;color:#f3ead8;font-family:inherit">КЛАВИШИ</button>
        <button onclick="padSet({ edit: false })" style="flex:1;padding:7px;background:#5a7a3a;border:1px solid #c8e08a;color:#fff;font-family:inherit;font-weight:800">ГОТОВО</button>
      </div></div>`;
  }
  return h + `</div>`;
}
// the main menu: drawn from the first frame of a visit, the world circling behind it
const FS = `onclick="(function(b){var d=document,e=d.documentElement;if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d);return}var f=e.requestFullscreen||e.webkitRequestFullscreen;var no=function(){b.textContent='открой в Chrome';setTimeout(function(){b.textContent='ЭКРАН'},2500)};if(!f||d.fullscreenEnabled===false){no();return}try{var r=f.call(e,{navigationUI:'hide'});if(r&&r.catch)r.catch(no)}catch(x){no()}})(this)"`;
const EMBLEM = "/cdn/value.ef071f652a481f08cdedd06d777cce597d677750724ad0f05450ffa0e9f72ff5.png";
// the menu's pages (creator's ask): ИГРАТЬ → ПОЛИГОН С БОТАМИ | МУЛЬТИПЛЕЕР → режим → карта → В БОЙ
const MAP_TINT = { main: "#6b4a2a", depo: "#4a5a6a", village: "#7a5420", port: "#2a3550", mirage: "#8a6a3a" };
const MODE_ICON = { bomb: "💣", tdm5: "⚔", tdm3: "⚔", tdm1: "🎯", tdm20: "☠", gungame: "▲" };
const pick = (o) => `onclick="sendAction('pick', ${JSON.stringify(o).replace(/"/g, "&quot;")})"`;
function card(on, title, sub, tint, sel) {
  return `<button ${on} style="pointer-events:auto;touch-action:manipulation;text-align:left;cursor:pointer;background:linear-gradient(135deg,${tint}ee,#120f0aee 75%);border:${sel ? "2px solid #ffd9a0" : "1px solid #c8b08a66"};color:#f3ead8;font-family:inherit;padding:min(12px,1.8vh) 14px;min-width:min(190px,40vw);flex:1 1 min(190px,40vw);max-width:300px"><div style="font-size:min(17px,3vh);font-weight:900;letter-spacing:2px">${title}</div><div style="font-size:min(11px,1.9vh);opacity:.8;margin-top:4px;letter-spacing:.5px">${sub}</div></button>`;
}
function pages(ctx, s) {
  const sel = s.sel ?? {}, back = (pg) => `<button ${pick({ page: pg })} style="pointer-events:auto;background:none;border:none;color:#c8b08a;font-family:inherit;font-size:min(13px,2.2vh);letter-spacing:2px;padding:6px 0;margin-bottom:1vh">← НАЗАД</button>`;
  const head = (a, b) => `<div style="font-size:min(12px,2vh);letter-spacing:4px;color:#c8b08a">${a}</div><div style="font-size:min(30px,6vh);font-weight:900;letter-spacing:3px;margin:2px 0 1.6vh">${b}</div>`;
  const wrap = (x) => `<div style="display:flex;flex-wrap:wrap;gap:min(10px,1.5vh);max-width:min(640px,88vw)">${x}</div>`;
  if (sel.page === "skins") { // ГАРДЕРОБ БОЙЦОВ (creator 2026-12-08): pick a fighter, worn everywhere (player.state.charSkin)
    const mine = s.charSkin ?? null, uc = s.mr?.uc ?? 0, own = s.charOwned ?? [];
    const cardC = (c) => { const on = mine === (c ? c.k : null), k = c ? `'${c.k}'` : "null", lock = c && (c.uc ?? 0) > 0 && !own.includes(c.k);
      const face = c?.pic ? `<img src="${c.pic}" style="width:100%;height:min(150px,26vh);object-fit:cover;object-position:top;display:block">` : `<div style="height:min(150px,26vh);display:flex;align-items:center;justify-content:center;font-size:min(40px,7vh);opacity:.5">${c ? "👤" : "⟲"}</div>`;
      return `<button onclick="sendAction('skin', { c: ${k} })" style="pointer-events:auto;touch-action:manipulation;cursor:pointer;padding:0;overflow:hidden;text-align:left;background:linear-gradient(170deg,${c?.tint ?? "#2a2a2a"}ee,#0e0c09f0 80%);border:${on ? "3px solid #ffd9a0" : "1px solid #c8b08a55"};box-shadow:${on ? "0 0 14px #ffd9a088" : "inset 0 0 0 1px #00000088"};color:#f3ead8;font-family:inherit;border-radius:3px">${face}<div style="padding:6px 8px 8px;border-top:1px solid #c8b08a44"><div style="font-size:min(14px,2.5vh);font-weight:900;letter-spacing:1.5px">${c ? c.name : "ПО РЕЖИМУ"}${on ? ` <span style="color:#ffd9a0">✓</span>` : ""}</div><div style="font-size:min(10px,1.8vh);opacity:.7;margin-top:2px;line-height:1.2">${c ? c.sub : "свой боец в каждом режиме"}</div>${lock ? `<div style="margin-top:5px;padding:3px 6px;display:inline-block;background:#0008;border:1px solid ${uc >= c.uc ? "#ffd77a" : "#ffd77a55"};color:${uc >= c.uc ? "#ffd77a" : "#ffd77a88"};font-size:min(12px,2.1vh);font-weight:900;letter-spacing:1px">🔒 ${c.uc} UC</div>` : c && !on ? `<div style="margin-top:5px;font-size:min(10px,1.8vh);color:#9ad08a;font-weight:800">${(c.uc ?? 0) > 0 ? "КУПЛЕН" : "БЕСПЛАТНО"}</div>` : ""}</div></button>`; };
    const msg = s.charMsg && Date.now() - s.charMsg.at < 3500 ? `<div style="margin:0 0 1vh;padding:5px 10px;display:inline-block;background:#000a;border-left:3px solid #ffd77a;font-weight:900;letter-spacing:1px;font-size:min(13px,2.3vh)">${s.charMsg.t}</div>` : "";
    return back(null) + head("ГАРДЕРОБ", "БОЙЦЫ") + `<div style="margin:-1vh 0 1vh;font-weight:900;color:#ffd77a;letter-spacing:2px;font-size:min(14px,2.4vh)">UC ${uc}</div>${msg}` + `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(128px,26vw),1fr));gap:min(8px,1.2vh);max-width:min(860px,90vw);max-height:62vh;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:2px">${CHARACTERS.map(cardC).join("")}${cardC(null)}</div>
      <div style="font-size:11px;opacity:.65;margin-top:1.2vh">выбранный боец сохраняется и носится везде: метро, матчи, стрельбище, бункер и рейд</div>`;
  }
  if (sel.page === "load") { // ЗАГРУЗКА (creator's ask): warm guns or a map ahead on this device, so they arrive sharp
    const L = s.loaded ?? {}, it = (k, t, sub, bg) => card(`onclick="sendAction('preload', { k: '${k}' })"`, (L[k] ? "" : "") + t, L[k] ? "уже на устройстве" : sub, bg, !!L[k]);
    return back(null) + head("ЛОББИ", "ЗАГРУЗКА") + wrap(it("all", "ВСЁ СРАЗУ", "все стволы и карты", "#1c3a2a") + it("guns", "ОРУЖИЕ", "руки, стволы и скины", "#3a3326") +
      [["main", "КОМПАУНД"], ["depo", "ДЕПО"], ["port", "ПОРТ"], ["village", "ДЕРЕВНЯ"], ["mirage", "МИРАЖ"], ["range-solo", "СТРЕЛЬБИЩЕ"]].map(([k, n]) => it(k, n, "карта целиком", "#2a3a5a")).join("")) +
      `<div style="font-size:11px;opacity:.65;margin-top:1.2vh">качается в фоне, иди играй</div>`;
  }
  if (sel.page === "type") return back(null) + head("ШАГ 1 ИЗ 3", "КАК ИГРАЕМ") + wrap(
    card(pick({ page: "mode", online: false }), "ПОЛИГОН С БОТАМИ", "ты один против ботов", "#3a4a2a") +
    card(pick({ page: "mode", online: true }), "МУЛЬТИПЛЕЕР", "живые люди, пустые места добивают боты", "#2a3a5a") +
    card(`onclick="sendAction('pick', { map: 'range', mode: 'tdm1', online: false, page: null });sendAction('go')"`, "СТРЕЛЬБИЩЕ", "общее поле, мишени-боты на 10–100 м", "#4a3a1a"));
  if (sel.page === "mode") return back("type") + head(`ШАГ 2 ИЗ 3: ${sel.online ? "МУЛЬТИПЛЕЕР" : "ПОЛИГОН"}`, "РЕЖИМ") + wrap(MODES.order.map((k) => {
    const M = MODES[k], sub = k === "bomb" ? "атака ставит, защита снимает. жизнь одна" : `${M.teamSize} на ${M.teamSize}, ${M.tickets} жизней на команду`;
    return card(pick({ page: "map", mode: k }), `${M.name}`, sub, k === "bomb" ? "#5a2a1a" : "#3a3326", sel.mode === k);
  }).join(""));
  if (sel.page === "map") {
    const M = MODES[sel.mode] ?? MODES.tdm3;
    return back("mode") + head(`ШАГ 3 ИЗ 3: ${M.name}`, "КАРТА") + wrap(Object.entries(MAPS).filter(([, mp]) => !mp.hidden && (!mp.bombOnly || sel.mode === "bomb")).map(([k, mp]) => {
      let live = "";
      if (sel.online) { const st = ctx.world?.places?.[k]?.state; const n = ctx.world?.places?.[k]?.playerCount; if (st?.phase === "live" && n) live = `, <span style="color:#ff8a6a">идёт ${MODES[st.mode]?.short ?? ""}, игроков ${n}</span>`; }
      if (!mp.ready) return `<div style="opacity:.45;filter:grayscale(.7);flex:1 1 min(190px,40vw);max-width:300px;min-width:min(190px,40vw);background:#120f0acc;border:1px dashed #c8b08a55;padding:min(12px,1.8vh) 14px"><div style="font-size:min(17px,3vh);font-weight:900;letter-spacing:2px">${mp.name}</div><div style="font-size:min(11px,1.9vh);margin-top:4px">ещё строим</div></div>`;
      return card(pick({ map: k }), mp.name, mp.blurb + live, MAP_TINT[k] ?? "#3a3326", sel.map === k);
    }).join("")) + `<div style="position:fixed;right:max(70px,8vw);bottom:max(18px,4vh);text-align:right">${sel.map && MAPS[sel.map]?.ready ? `<button onclick="sendAction('go')" style="pointer-events:auto;touch-action:manipulation;background:oklch(0.45 0.16 30 / 0.95);border:2px solid #f3ead8;color:#f3ead8;font-family:inherit;font-weight:900;letter-spacing:4px;font-size:min(20px,3.4vh);padding:min(12px,1.8vh) 34px">В БОЙ: ${MAPS[sel.map]?.name}</button>` : `<div style="opacity:.7;font-size:min(12px,2vh)">выбери карту</div>`}</div>`;
  }
  return null;
}

// ПУЛЬТ ОТРЯДА (creator's ask, 2026-11-29): the main menu's settings live on a board in the metro. The plate rides the board
// (data-world-anchor), drawn by each player's own HUD from their own state: everyone sees their own picks.
const BOARD = { id: "lobby-board", x: -4.5, z: 0 };
// ДОНАТ (creator 2026-12-01): companions for spoins through Spawn's checkout; owned ones are picked, the size steps from 0.5× to 2×
import CZ_ICO from "./lib/data/cz-icons.yml";
import MINI from "./lib/data/mini.yml"; // МИНИ-РЕЖИМЫ (creator 2026-12-02)
import RY from "./lib/data/royale.yml"; // АДМИН: the loot the creator can pick
import { weekend, span } from "./lib/weekend.js";
const PET_ICO = CZ_ICO.pets ?? {};
function compShop(player, s) {
  const mine = s.pet?.k, own = (k) => !!s.purchases?.[petBuyable(k)] || !!player.isEditor;
  const cards = Object.entries(PETS).map(([k, P]) => {
    const on = mine === k, have = own(k);
    return `<button onclick="sendAction('comp',{k:'${k}'})" style="pointer-events:auto;touch-action:manipulation;width:min(118px,17vw);padding:10px 4px;background:${on ? "#3a2c0c" : "#141a2a"};border:2px solid ${on ? "#ffd27a" : "#9fb4e055"};color:#f3ead8;font-family:inherit;border-radius:6px;text-align:center">
      <div style="height:min(52px,8vh);display:flex;align-items:center;justify-content:center">${PET_ICO[k] ? `<img src="${PET_ICO[k]}" style="height:100%;object-fit:contain;filter:drop-shadow(0 2px 3px #000)">` : `<span style="font-size:min(40px,7vh)">${P.icon}</span>`}</div><div style="font-size:13px;font-weight:800;margin-top:2px">${P.name}</div>
      <div style="font-size:12px;font-weight:800;margin-top:4px;color:${on ? "#ffd27a" : have ? "#8fe08a" : "#ffe9a8"}">${on ? "С ТОБОЙ" : have ? "ВЗЯТЬ" : "◈ " + P.price}</div></button>`;
  }).join("");
  const sz = s.pet?.size ?? 1, step = (d, t) => `<button onclick="sendAction('comp',{size:${d}})" style="pointer-events:auto;touch-action:manipulation;width:44px;height:38px;background:#1f2a3d;border:1px solid #9fb4e0aa;color:#fff;font-family:inherit;font-size:20px;font-weight:900;border-radius:4px">${t}</button>`;
  return `<div data-modal style="pointer-events:auto;position:fixed;inset:0;z-index:60;background:#05060ae6;display:flex;align-items:center;justify-content:center;padding:12px calc(var(--spawn-chrome-reservation-right-inset,50px) + 24px) 12px 12px">
    <div style="background:#0d1424f2;border:2px solid #ffd27a;padding:12px 16px;max-height:94vh;overflow:auto;color:#f3ead8;font-family:inherit;border-radius:6px;max-width:min(680px,92vw)">
      <div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:18px;font-weight:900;letter-spacing:4px;color:#ffd27a">КОМПАНЬОНЫ ЗА ДОНАТ</div>
        <button onclick="sendAction('comp',{menu:false})" style="pointer-events:auto;background:none;border:none;color:#ffd27a;font-family:inherit;font-size:22px;font-weight:900">✕</button></div>
      <div style="font-size:12px;opacity:.75;margin:3px 0 10px">ходит за тобой хвостом. видят только свои, на бой не влияет. ◈ это спойны, берёшь навсегда</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">${cards}</div>
      <div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-top:12px;${mine ? "" : "opacity:.35;pointer-events:none"}">
        <span style="font-size:13px;font-weight:800;letter-spacing:2px">РАЗМЕР</span>${step(-0.25, "−")}<span style="min-width:54px;text-align:center;font-size:18px;font-weight:900;color:#ffd27a">${sz.toFixed(2).replace(/0$/, "")}×</span>${step(0.25, "+")}
        <button onclick="sendAction('comp',{off:true})" style="pointer-events:auto;touch-action:manipulation;margin-left:10px;background:#2a1414;border:1px solid #e0503a99;color:#f3c0b8;font-family:inherit;font-size:12px;font-weight:800;padding:8px 12px;border-radius:4px">УБРАТЬ</button></div>
    </div></div>`;
}
// creator 2026-12-01: a friend's game, ASHENFIELD, its Telegram channel on a metro board
const ASHEN = { x: 6, z: 0, url: "https://t.me/ASHEN_FIELD" };
function ashenAd(player) {
  const f = player.feetPosition ?? player.position ?? { x: 0, z: 0 };
  if (Math.hypot(f.x - ASHEN.x, f.z - ASHEN.z) > 4.5) return "";
  return `<div style="position:fixed;left:50%;bottom:26%;transform:translateX(-50%);pointer-events:auto;display:flex;align-items:center;gap:10px;background:linear-gradient(#2a1a10ee,#160d08ee);border:2px solid #ff8a3a;border-radius:6px;padding:8px 12px;box-shadow:0 4px 14px #000a">
    <span style="font-family:Russo,sans-serif;font-size:15px;letter-spacing:2px;color:#ffd0a0">ASHENFIELD</span>
    <button data-interactive onclick="openLink('${ASHEN.url}')" style="pointer-events:auto;touch-action:manipulation;background:#2aa3e0;border:none;color:#fff;font-family:inherit;font-weight:900;font-size:13px;letter-spacing:1px;padding:9px 14px;border-radius:4px">В КАНАЛ</button></div>`;
}
function lobbyBoard(ctx, player, s) {
  const f = player.feetPosition ?? player.position ?? { x: 0, z: 0 }, near = Math.hypot(f.x - BOARD.x, f.z - BOARD.z) < 9;
  let h = "";
  if (s.padEdit) return touchPad(s, false);
  // компаньоны убраны (2026-12-05): the shop no longer opens
  if (["skins", "load"].includes((s.sel ?? {}).page)) {
    const pg = pages(ctx, s);
    return `<div data-modal style="pointer-events:auto;position:absolute;inset:0;background:#05060acc;display:flex;align-items:center;justify-content:center;overflow:auto;padding:16px calc(var(--spawn-chrome-reservation-right-inset,50px) + 24px) 16px 16px"><div style="background:#0d1a3aee;border:2px solid #e8eef8;padding:14px 18px;max-height:92vh;overflow:auto">${pg}</div></div>`;
  }
  if (!near) return `<div data-world-anchor="${BOARD.id}" data-anchor-offset="0 2.75 0" style="background:#0d2a6bcc;border:1px solid #e8eef8;padding:3px 10px;font-size:11px;font-weight:800;letter-spacing:2px;white-space:nowrap">ПУЛЬТ ОТРЯДА</div>`;
  // the buttons themselves are on the board now (creator's ask): only the full-screen switch stays a screen button, a browser rule wants a real tap for it
  h += `<button class="cf-r1" ${FS} style="pointer-events:auto;touch-action:manipulation;position:absolute;left:14px;top:196px;background:#0a1430ee;border:1px solid #9fb4e0aa;color:#f3ead8;font-family:inherit;font-size:12px;font-weight:800;letter-spacing:1px;padding:6px 10px">ЭКРАН</button>`;
  return h;
}
function mainMenu(ctx, P, people, s) {
  const page = pages(ctx, s), inFight = !!(s.pick && s.team), M = MODES[P.mode] ?? MODES.tdm3, mp = MAPS[String(ctx.place?.mintedFrom ?? ctx.place?.id ?? "main").replace(/-solo$/, "")] ?? MAPS.main;
  const btn = (label, on, main) => `<button ${on} style="pointer-events:auto;touch-action:none;display:block;width:${main ? "min(260px,62vw)" : "min(200px,50vw)"};margin:${main ? "0 0 1.4vh" : "0 0 1vh"};padding:${main ? "min(14px,2vh)" : "min(9px,1.3vh)"} 0;background:${main ? "oklch(0.45 0.16 30 / 0.92)" : "#1a160fcc"};border:${main ? 2 : 1}px solid ${main ? "#f3ead8" : "#c8b08a88"};color:#f3ead8;font-family:inherit;font-size:${main ? "min(22px,3.4vh)" : "min(14px,2.4vh)"};font-weight:800;letter-spacing:${main ? 4 : 2}px;text-align:left;padding-left:18px">${label}</button>`;
  const home = `<img class="mm-emb" src="${EMBLEM}" style="width:min(120px,15vh);height:min(120px,15vh);filter:invert(1) sepia(.35) brightness(.9) drop-shadow(0 0 10px #000);opacity:.92">
      <div style="font-size:min(12px,2vh);letter-spacing:4px;color:#c8b08a;margin-top:4px">${inFight ? `${mp.name}, ${M.name}` : "ОТРЯД АЛЬФА"}</div>
      <div class="mm-title" style="font-size:min(44px,8.5vw,7vh);font-weight:900;letter-spacing:4px;line-height:1.05;margin:4px 0">COBALT<br>FIELD</div>
      <div style="width:220px;height:2px;background:linear-gradient(90deg,oklch(0.72 0.17 30),transparent);margin:1vh 0 2.2vh"></div>
      <div class="mm-btns">${inFight ? btn("НАЗАД В БОЙ", `onpointerdown="padDown(event,'play')" onpointerup="padUp(event,'play')" onpointercancel="padUp(event,'play')"`, true) + btn("ДРУГОЙ РЕЖИМ", pick({ page: "type" })) : btn("ИГРАТЬ", pick({ page: "type" }), true)}
      ${btn("В МЕТРО", `onclick="sendAction('pick', { map: 'lobby', page: null });sendAction('go')"`)}
      ${btn("БОЙЦЫ", pick({ page: "skins" }))}
      ${btn("КНОПКИ", `onclick="padDown(event,'play');padUp(event,'play');padSet({ edit: true })"`)}
      ${btn("КЛАВИШИ", `onclick="padSet({ keys: true })"`)}
      ${btn("ЭКРАН", FS)}</div>
      <div style="font-size:min(11px,1.9vh);opacity:.7;margin-top:1.2vh;letter-spacing:1px">${inFight ? `<span style="color:oklch(0.72 0.17 30);animation:mm-blink 1.4s infinite">идёт бой</span>, раунд ${P.round ?? 1}` : "выбери режим и карту"}. здесь бойцов: ${people}</div>`;
  return `<style>@keyframes mm-in{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:none}}@keyframes mm-blink{50%{opacity:.35}}@media (pointer:coarse){.mm-key{display:none}}@media (max-height:640px){.mm-emb{width:min(80px,13vh)!important;height:min(80px,13vh)!important}.mm-title{font-size:min(30px,11vh)!important}.mm-btns{display:flex;gap:8px;flex-wrap:wrap}.mm-btns button{width:auto!important;margin:0!important;padding:9px 16px!important;font-size:14px!important;letter-spacing:2px!important}}</style>
  <div style="position:fixed;inset:0;font-family:inherit;color:#f3ead8;text-shadow:0 2px 4px #000c;background:linear-gradient(90deg,#0b0906f2 0%,#0b0906c0 ${page ? 60 : 38}%,#0b090630 ${page ? 85 : 70}%,transparent 100%),linear-gradient(0deg,#000a,transparent 30%)">
    <div style="position:absolute;left:max(5vw,12px);top:50%;transform:translateY(-50%);max-width:min(78vw,calc(100vw - 70px));max-height:96vh;overflow:auto;animation:mm-in .5s ease-out both">${page ?? home}</div>
    <div class="mm-key" style="position:absolute;right:70px;bottom:12px;font-size:10px;opacity:.5;letter-spacing:2px">ENTER: ИГРАТЬ</div>
  </div>`;
}
const AL = "oklch(0.8 0.12 230)", EN = "oklch(0.72 0.17 30)";

// the minimap (creator's ask): north up, your arrow turns with your look; allies always, enemies only while close and in front of you
function minimap(ctx, player, P, s, me) {
  const mk = (ctx.place.mintedFrom ?? player.place ?? "main").replace(/-solo.*$/, ""), MP = MAPS[mk];
  const range = mk === "range"; // the range: firing line at z 0, targets out to 100 m north
  if (!MP && !range) return "";
  const pos = player.position ?? { x: 0, z: 0 }, C = range ? { x: 0, z: -48 } : { x: 0, z: 0 }, R = range ? 60 : Math.max(Math.abs(MP.spawns?.red?.z ?? 60), Math.abs(MP.spawns?.blue?.z ?? 60)) + 10, S = 104;
  const px = (x) => ((x - C.x + R) / (2 * R)) * S, pz = (z) => ((z - C.z + R) / (2 * R)) * S;
  const yaw = player.camera?.rotation?.yaw ?? 0, f = { x: -Math.sin(yaw * Math.PI / 180), z: -Math.cos(yaw * Math.PI / 180) };
  let g = "";
  if (range) {
    g += `<line x1="${px(-15)}" y1="${pz(0)}" x2="${px(15)}" y2="${pz(0)}" stroke="#e8d9b0" stroke-width="1.5"/>`;
    for (const d of [10, 25, 50, 100]) g += `<line x1="${px(-14)}" y1="${pz(-d)}" x2="${px(14)}" y2="${pz(-d)}" stroke="#ffffff22" stroke-dasharray="2 2"/><text x="${px(-17)}" y="${pz(-d) + 3}" font-size="7" fill="#ffd27a" text-anchor="end">${d}</text>`;
    for (const o of ctx.query({ tags: ["dummy"], center: { x: 0, y: 0, z: -50 }, radius: 120 })) if (o?.feetPosition) g += `<circle cx="${px(o.feetPosition.x).toFixed(1)}" cy="${pz(o.feetPosition.z).toFixed(1)}" r="2.2" fill="${o.state?.dead ? "#ff5a3a44" : "#ff5a3a"}" stroke="#000a" stroke-width="1"/>`;
  }
  for (const [k, st] of Object.entries(MP?.sites ?? {})) g += `<circle cx="${px(st.x)}" cy="${pz(st.z)}" r="${(st.r / (2 * R)) * S + 2}" fill="#ffd27a22" stroke="#ffd27a99"/><text x="${px(st.x)}" y="${pz(st.z) + 3.5}" font-size="10" font-weight="800" fill="#ffd27a" text-anchor="middle">${k}</text>`;
  for (const t of ["blue", "red"]) { const sp = MP?.spawns?.[t]; if (sp) g += `<rect x="${px(sp.x) - 7}" y="${pz(sp.z) - 3}" width="14" height="6" fill="${t === me ? "#5ab0ff33" : "#ff5a3a33"}"/>`; }
  const dot = (p, c, r) => `<circle cx="${px(p.x).toFixed(1)}" cy="${pz(p.z).toFixed(1)}" r="${r}" fill="${c}" stroke="#000a" stroke-width="1"/>`;
  for (const o of ctx.query({ tags: ["soldier"], center: { x: pos.x, y: 0, z: pos.z }, radius: 2 * R })) {
    if (!o || o.id === player.id || o.state?.dead) continue;
    const team = o.state?.team ?? (o.tags?.includes("red") ? "red" : o.tags?.includes("blue") ? "blue" : null), p = o.feetPosition;
    if (!team || !p) continue;
    if (team === me) g += dot(p, "#5ab0ff", 2.6);
    else if (false /* drones removed */) g += dot(p, "#ff3a2a", 3.2) + `<circle cx="${px(p.x).toFixed(1)}" cy="${pz(p.z).toFixed(1)}" r="${(4 + (ctx.now() % 900) / 150).toFixed(1)}" fill="none" stroke="#ff3a2a88"/>`; // ДРОН: every enemy, pinging
    else { const dx = p.x - pos.x, dz = p.z - pos.z, d = Math.hypot(dx, dz); if (d < 30 && (dx * f.x + dz * f.z) / (d || 1) > 0.5) g += dot(p, "#ff5a3a", 2.6); }
  }
  const b = P.bomb; if (b && (b.state === "planted" || b.state === "dropped") && b.at) g += `<text x="${px(b.at.x)}" y="${pz(b.at.z) + 4}" font-size="11" text-anchor="middle">Б</text>`;
  const a = `translate(${px(pos.x).toFixed(1)},${pz(pos.z).toFixed(1)}) rotate(${(-yaw).toFixed(0)})`;
  g += `<g transform="${a}"><path d="M0,-6 L4,4 L0,2 L-4,4 Z" fill="#fff" stroke="#000" stroke-width="1"/></g>`;
  if (false /* drones removed */) g += `<text x="${S / 2}" y="${S - 5}" font-size="8" font-weight="800" fill="#ff6a4a" text-anchor="middle">ДРОН ${Math.ceil((s.droneUntil - ctx.now()) / 1000)}с</text>`;
  return `<div style="position:absolute;left:8px;top:50px;width:${S}px;height:${S}px;background:#0d0b08b8;border:1px solid #c8b08a66;border-radius:6px;overflow:hidden;pointer-events:none"><svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}"><line x1="0" y1="${S / 2}" x2="${S}" y2="${S / 2}" stroke="#ffffff14"/><line x1="${S / 2}" y1="0" x2="${S / 2}" y2="${S}" stroke="#ffffff14"/>${g}</svg></div>`;
}

// ЗВАНИЯ: the badge (rank, bar to the next), a "+N" when experience lands, the promotion banner
function medalTag(s) { const m = MEDAL[s.medalWorn]; if (!m && !(s.medals > 0)) return ""; return `<span style="display:inline-flex;align-items:center;gap:2px;vertical-align:middle;margin-left:6px;color:${m ? RARITY[m.rarity].col : "#ffd27a"};font-weight:800">${m ? medalImg(m, 18) : "★"}${s.medals > 1 ? s.medals : ""}</span>`; } // НОСИМАЯ МЕДАЛЬ у звания
// МЕДАЛИ: the player's collection (all 108, theirs lit), a medal's card with НОСИТЬ, and the banner when the creator awards one
function medalCell(m, n, on, act, px = 44) { const c = RARITY[m.rarity].col; return `<button onclick="${act}" style="pointer-events:auto;touch-action:manipulation;position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;width:100%;box-sizing:border-box;overflow:hidden;background:${on ? c + "33" : "#0d0b08"};border:1px solid ${n ? c : "#c8b08a22"};padding:4px 2px;font-family:inherit;color:#f3ead8;min-width:0">${medalImg(m, px, n ? "" : "filter:grayscale(1) brightness(.5)")}<span style="font-size:8px;line-height:1.1;font-weight:700;opacity:${n ? 1 : 0.45};width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${m.name}</span>${n > 1 ? `<span style="position:absolute;top:1px;right:3px;font-size:9px;font-weight:900;color:${c}">×${n}</span>` : ""}</button>`; }
// ЯЗЫК: the language button beside МЕДАЛИ, its name written in its own language so anyone finds theirs
function langHud(s, lobby, first) {
  if (first && !s.lang) s = { ...s, langOpen: true }; // a first visit: the language comes before anything else
  else if (!lobby) return "";
  const cur = s.lang ?? "ru";
  let h = `<button class="cf-r3" onclick="sendAction('pick',{langOpen:${!s.langOpen}})" style="pointer-events:auto;touch-action:manipulation;position:absolute;left:128px;top:${s.emoteMenu ? 478 : 236}px;background:${s.langOpen ? "oklch(0.62 0.12 75 / 0.9)" : "#0a1430ee"};border:2px solid #c8a24a;color:#f3ead8;font-family:inherit;font-weight:800;font-size:10px;padding:7px 6px;border-radius:6px;max-width:64px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">Aa ${cur.toUpperCase()}</button>`;
  if (!s.langOpen) return h;
  return h + `<div style="pointer-events:auto;position:absolute;left:max(8px,calc(50% - 215px));top:60px;z-index:999;width:min(380px,calc(100vw - 80px));max-height:calc(100% - 150px);box-sizing:border-box;overflow:auto;background:#0d0b08f2;border:2px solid #c8a24a;padding:8px 10px;color:#f3ead8;font-family:inherit"><div style="display:flex;align-items:center;margin-bottom:6px"><div style="flex:1;font-size:14px;font-weight:900;letter-spacing:2px;color:#ffd27a">Aa / LANGUAGE</div><button onclick="sendAction('pick',{langOpen:false})" style="pointer-events:auto;background:#3a1610;border:1px solid #ff5a4a;color:#ff5a4a;font-weight:900;padding:4px 9px">✕</button></div><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px">${LANGS.map(([k, n]) => `<button onclick="sendAction('pick',{lang:'${k}'})" style="pointer-events:auto;touch-action:manipulation;text-align:left;background:${cur === k ? "#5a4a10" : "#1f1a14"};border:1px solid ${cur === k ? "#ffd27a" : "#c8b08a55"};color:${cur === k ? "#ffd27a" : "#f3ead8"};font-family:inherit;font-size:13px;font-weight:800;padding:8px 8px">⁣${n}</button>`).join("")}</div></div>`;
}
function medalsHud(s, lobby) {
  let h = "";
  const N = s.medalNew; if (N && Math.abs(Date.now() - N.at) < 5000 && MEDAL[N.id]) { const m = MEDAL[N.id], c = RARITY[m.rarity].col; h += `<div style="position:absolute;left:50%;bottom:calc(16px + env(safe-area-inset-bottom, 0px));transform:translateX(-50%);z-index:70;pointer-events:none;display:flex;align-items:center;gap:10px;width:max-content;max-width:min(420px,62vw);box-sizing:border-box;background:#0d0b08ee;border:2px solid ${c};box-shadow:0 0 24px ${c}88;padding:6px 14px 6px 8px;color:#f3ead8;animation:mdlUp .35s ease-out,mdlOut .6s ease-in 4.4s forwards">${medalImg(m, 64)}<div style="min-width:0"><div style="font-size:10px;letter-spacing:2px;color:${c};font-weight:900">${m.perk?.main ? "ГЛАВНАЯ НАГРАДА. СОЗДАТЕЛЬ ДОВЕРЯЕТ" : "МЕДАЛЬ ОТ СОЗДАТЕЛЯ"}</div><div style="font-size:16px;font-weight:900">${m.name}</div><div style="font-size:10px;opacity:.8">${m.desc}</div><div style="font-size:10px;color:${c};margin-top:1px">${perkText(m)}</div></div></div><style>@keyframes mdlUp{from{transform:translate(-50%,40px);opacity:0}to{transform:translate(-50%,0);opacity:1}}@keyframes mdlOut{to{transform:translate(-50%,40px);opacity:0;visibility:hidden}}</style>`; }
  const set = s.medalSet ?? {}, kinds = Object.keys(set).length;
  if (!lobby) return h;
  h += `<button class="cf-r5" onclick="sendAction('pick',{medals:${!s.medalsOpen}})" style="pointer-events:auto;touch-action:manipulation;position:absolute;left:128px;top:${s.emoteMenu ? 520 : 278}px;background:${s.medalsOpen ? "oklch(0.62 0.12 75 / 0.9)" : "#0a1430ee"};border:2px solid #c8a24a;color:#f3ead8;font-family:inherit;font-weight:800;font-size:11px;padding:7px 6px;border-radius:6px">МЕДАЛИ${kinds ? `<span style="position:absolute;top:-7px;right:-7px;background:#c8a24a;color:#0d0b08;font-size:9px;font-weight:900;border-radius:8px;padding:1px 4px">${kinds}</span>` : ""}</button>`;
  if (!s.medalsOpen) return h;
  const see = MEDAL[s.medalSee];
  const card = see ? (() => { const c = RARITY[see.rarity].col, n = set[see.id] ?? 0; return `<div style="display:flex;gap:10px;align-items:center;border:1px solid ${c};background:${c}14;padding:6px 8px;margin-bottom:6px">${medalImg(see, 84, n ? "" : "filter:grayscale(1) brightness(.4)")}<div style="flex:1;min-width:0"><div style="font-size:15px;font-weight:900">${see.name}</div><div style="font-size:10px;color:${c};font-weight:800;letter-spacing:1px">${RARITY[see.rarity].name}, ${see.cat}</div><div style="font-size:11px;opacity:.85;margin-top:2px">${see.desc}</div><div style="font-size:11px;color:#ffd27a;margin-top:2px">особенность: ${perkText(see)}</div>${n ? (s.medalWorn === see.id ? `<div style="font-size:11px;color:#7fc97f;margin-top:4px">на тебе</div>` : `<button onclick="sendAction('pick',{medals:'wear',id:'${see.id}'})" style="pointer-events:auto;touch-action:manipulation;margin-top:4px;background:#2a2410;border:1px solid #ffd27a;color:#ffd27a;font-family:inherit;font-weight:900;font-size:12px;padding:6px 12px">НОСИТЬ</button>`) : `<div style="font-size:10px;opacity:.55;margin-top:4px">даёт только создатель</div>`}</div></div>`; })() : `<div style="font-size:11px;opacity:.7;margin-bottom:6px">медали даёт создатель. бонусы складываются, потолок +50%. тыкни медаль, прочитаешь</div>`;
  const T = MEDAL.trust, tn = set.trust ?? 0, main = T ? `<button onclick="sendAction('pick',{medals:'see',id:'trust'})" style="pointer-events:auto;touch-action:manipulation;width:100%;display:flex;align-items:center;gap:10px;background:${tn ? "linear-gradient(90deg,#3a2a08,#1a1206)" : "#0d0b08"};border:2px solid ${tn ? "#ffd27a" : "#c8b08a33"};box-shadow:${tn ? "0 0 18px #ffd27a55" : "none"};padding:6px 8px;margin-top:4px;font-family:inherit;color:#f3ead8;text-align:left">${medalImg(T, 72, tn ? "" : "filter:grayscale(1) brightness(.5)")}<div><div style="font-size:10px;letter-spacing:3px;color:#ffd27a;font-weight:900">ГЛАВНАЯ МЕДАЛЬ</div><div style="font-size:16px;font-weight:900">${T.name}</div><div style="font-size:10px;opacity:.75">${tn ? "твоя. создатель тебе верит" : "только из рук создателя"}</div></div></button>` : "";
  const grid = main + MEDAL_CATS.filter((c) => c !== "ГЛАВНАЯ").map((cat) => `<div style="font-size:11px;font-weight:900;letter-spacing:2px;color:#ffd27a;margin:8px 0 3px">${cat}</div><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px">${MEDALS.filter((m) => m.cat === cat).map((m) => medalCell(m, set[m.id] ?? 0, s.medalSee === m.id, `sendAction('pick',{medals:'see',id:'${m.id}'})`)).join("")}</div>`).join("");
  return h + `<div style="pointer-events:auto;position:absolute;left:max(8px,calc(50% - 215px));top:60px;bottom:90px;z-index:65;width:min(380px,calc(100vw - 80px));box-sizing:border-box;overflow:auto;background:#0d0b08f2;border:2px solid #c8a24a;padding:8px 10px;color:#f3ead8;font-family:inherit"><div style="display:flex;align-items:center;margin-bottom:6px"><div style="flex:1;font-size:15px;font-weight:900;letter-spacing:3px;color:#ffd27a">МЕДАЛИ ${kinds} / ${MEDALS.length}</div><button onclick="sendAction('pick',{medals:false})" style="pointer-events:auto;touch-action:manipulation;background:#3a1610;border:1px solid #ff5a4a;color:#f3ead8;font-family:inherit;font-weight:900;padding:4px 10px">✕</button></div>${card}${grid}</div>`;
}
function rankBadge(s, pos) {
  const xp = s.xp ?? 0, i = rankOf(xp), R = RANKS[i], N = RANKS[i + 1], pct = N ? ((xp - R.xp) / (N.xp - R.xp)) * 100 : 100;
  return `<div style="position:absolute;${pos};pointer-events:none;background:#1a160fcc;border:1px solid #c8b08a88;padding:4px 10px;min-width:118px;font-family:inherit;color:#f3ead8;text-shadow:0 1px 2px #000"><div style="font-size:11px;font-weight:900;letter-spacing:1px"><span style="color:#ffd27a">${R.mark}</span> ${R.name}${medalTag(s)}</div><div style="height:4px;background:#0008;margin-top:3px"><div style="height:100%;width:${pct.toFixed(0)}%;background:#ffd27a"></div></div><div style="font-size:9px;opacity:.75;margin-top:2px">${N ? `${xp} / ${N.xp} опыта` : `${xp} опыта. выше некуда`}</div></div>`;
}
// ЕЖЕДНЕВНЫЕ ЗАДАНИЯ: the day's three, each with its progress (fps.js keeps s.daily)
function dailyPanel(s, pos) {
  const t = s.daily?.t; if (!t) return "";
  return `<div style="position:absolute;${pos};pointer-events:none;background:#1a160fcc;border:1px solid #c8b08a88;padding:5px 10px;min-width:170px;font-size:11px;color:#f3ead8;text-shadow:0 1px 2px #000"><div style="font-weight:900;letter-spacing:2px;color:#ffd27a;margin-bottom:3px">НА СЕГОДНЯ, +50 опыта</div>${t.map((x) => `<div style="display:flex;justify-content:space-between;gap:10px;opacity:${x.done ? 0.55 : 1}"><span>${x.done ? "" : ""}${x.name}</span><span style="font-variant-numeric:tabular-nums;color:${x.done ? "#7ee08a" : "#f3ead8"}">${x.n}/${x.goal}</span></div>`).join("")}</div>`;
}
function rankMoments(s, now) {
  let h = "";
  if (s.dailyDone && now - s.dailyDone.at < 3500) h += `<div style="position:absolute;top:30%;left:50%;transform:translateX(-50%);pointer-events:none;background:#1f3a1acc;border:2px solid #7ee08a;padding:8px 20px;text-align:center;color:#f3ead8;text-shadow:0 1px 3px #000"><div style="font-size:11px;letter-spacing:3px;color:#7ee08a">ЗАДАНИЕ СДЕЛАНО</div><div style="font-size:17px;font-weight:900">${s.dailyDone.name}</div></div>`;
  if (s.xpPop && now - s.xpPop.at < 1600) h += `<div style="position:absolute;top:38%;left:50%;transform:translate(-50%,${-((now - s.xpPop.at) / 1600) * 20}px);opacity:${1 - (now - s.xpPop.at) / 1600};pointer-events:none;font-size:15px;font-weight:900;color:#ffd27a;text-shadow:0 1px 3px #000;white-space:nowrap">+${s.xpPop.n} ОПЫТА, ${s.xpPop.why}</div>`;
  const u = s.rankUp;
  if (u && now - u.at < 4500) { const R = RANKS[u.rank]; h += `<div style="position:absolute;top:22%;left:50%;transform:translateX(-50%);pointer-events:none;background:linear-gradient(#3a2a0ce8,#1a1206e8);border:2px solid #ffd27a;padding:12px 28px;text-align:center;color:#f3ead8;text-shadow:0 1px 3px #000;box-shadow:0 0 24px #ffd27a66"><div style="font-size:11px;letter-spacing:4px;color:#ffd27a">НОВОЕ ЗВАНИЕ</div><div style="font-size:26px;font-weight:900;letter-spacing:3px">${R.mark} ${R.name}</div>${u.skin && SKINS[u.skin] ? `<div style="font-size:12px;margin-top:4px">скин открыт: <b style="color:#ffd27a">${SKINS[u.skin].name}</b></div>` : ""}</div>`; }
  return h;
}
// КИЛФИД pictures (her paintings, 2026-11-29): white silhouettes, one per weapon, plus the headshot and noscope badges
const KF = {
  ak74: "/cdn/value.ad141b99080a7601f94a4d98d6699c9a672c0c2118ce8045a54b6e0eae4dc421.png", mp5: "/cdn/value.e6f4ba7b1af92217ad3b287743795c9b78229ea94fea7640fa1632c98d5bdb8f.png",
  saiga: "/cdn/value.ede8acd59094c473cd93ec438c7335173a1192405d12055e0b63a274fdd5f4c7.png", pm: "/cdn/value.39560a2c4952ee2b8a4d175526a5aa7d0ad34df176eb640d7aef072d6ebddfeb.png",
  glock: "/cdn/value.e0b9acdb5ae2377ef1161cdb7e6dcce830066ee0611468f27579b67541f6dd29.png", sniper: "/cdn/value.a5834e283afb24b504f898cee8530bb5133625c0a5cef50516b5bec250fa2339.png",
  he: "/cdn/value.1ea872d6bcb719e88ca6b6ace85d78021710e713dd25c5d8256dbeacdfcf2130.png", bomb: "/cdn/value.04d94e4f9eb830f600f89aaae8b88b51d8e71f890decf431cb20484f6e760e1d.png",
  head: "/cdn/value.487e8b4f6558b2afd97e55b97c4a0ac0975db6ccd706ed4fe1af2fe50d810825.png", noscope: "/cdn/value.eeb10b22e703fe99c24c59067cefacfc1452c620e960b0404531d992ec9f2e58.png",
  pkm: "/cdn/value.ca455268618cf73c0663b2e69836149957aad932b1e577685b6b95978777c349.png", obrez: "/cdn/value.71d0c3616b4a8d85692d27ef437e8e47d9feb7764eb24ab6c2eb7d8b6db1385b.png", ksvk: "/cdn/value.f5fb5ab91a8ff21b361c03f54c15841e759c57914ffeaa0398a4eeaef98e726a.png",
};
// drawn by hand: the M4 and the molotov
const KF_SVG = {
  m4: `<svg viewBox="0 0 80 32" width="40" height="16" style="vertical-align:middle"><path fill="#f4f4f4" d="M2 11h14l3 2h22l2-4h8v-2h4v2h3v4h18v3h-4v2h-20l-2 3h-6l3 11h-6l-4-10h-6l-3 7h-5l2-7h-8l-10 5h-6l1-6 6-2h-6z"/></svg>`,
  wings: `<svg viewBox="0 0 44 32" width="22" height="16" style="vertical-align:middle"><path fill="#f4f4f4" d="M21 18c-4-1-8-3-11-7-2-2-4-5-6-9 0 5 1 9 3 12-1 0-3 0-4-1 1 3 3 5 6 6-1 0-2 1-3 1 2 2 5 2 8 2 3 0 5-1 7-4z"/><path fill="#f4f4f4" d="M23 18c4-1 8-3 11-7 2-2 4-5 6-9 0 5-1 9-3 12 1 0 3 0 4-1-1 3-3 5-6 6 1 0 2 1 3 1-2 2-5 2-8 2-3 0-5-1-7-4z"/></svg>`,
  knife: `<svg viewBox="0 0 64 32" width="32" height="16" style="vertical-align:middle"><path fill="#f4f4f4" d="M2 17h20v-5h3v12h-3v-5H2c-1 0-1-2 0-2z"/><path fill="#cfd3d6" d="M25 13h22c7 0 12 2 15 5-4 1-9 2-15 2H25z"/></svg>`,
  mortar: `<svg viewBox="0 0 48 32" width="24" height="16" style="vertical-align:middle"><path fill="#f4f4f4" d="M30 2l6 3-12 22-5-3z"/><path fill="#f4f4f4" d="M10 30l8-6 3 2-6 4zm14-4l8 4h-5l-5-2z"/><path fill="#ff9a3a" d="M33 0l3 1-1 2-3-1z"/></svg>`,
  molly: `<svg viewBox="0 0 40 32" width="20" height="16" style="vertical-align:middle"><path fill="#f4f4f4" d="M17 9h6v5l3 4v12h-12V18l3-4z"/><path fill="#ff9a3a" d="M20 1c3 3 4 5 1 8-1-2-3-2-3-4 0-1 1-2 2-4z"/></svg>`,
};
// the controls' skin: worn gunmetal plates, chamfered corners, stencil-ish lettering (creator: "more human, not AI-looking")
const STEEL = "/cdn/value.f0579741e9b74a4a9424ee369d8cf43af748b78c843c5d427beaafeaeb3dcfcf.png";
const PLATE = "/cdn/value.ee6d6afd5146165c467b1bf9b3bb415248b5c2d5ce8023a03771a0d1d4357c26.png"; // ui-plate-worn: chipped olive paint over scratched gunmetal, rust at the chips
const SCREW = "radial-gradient(circle,#9a9385 0 1.4px,#57524a 1.6px 2.2px,#1c1a17 2.4px 3px,transparent 3.3px)"; // a flat-head bolt: worn crown, dark ring, shadow
const SKIN = `<style>
@font-face{font-family:"Russo";src:url(/cdn/value.ae0eadf1b084ac50848e104486c8e929b4b702d8103a1ee064aa3d223dca7ed5.woff2) format("woff2");unicode-range:U+0400-045F,U+0490-0491,U+2116}
@font-face{font-family:"Russo";src:url(/cdn/value.8a6b754cd3bc5ad2bf0d0308bbd9c1b7f6b4ecdd915982ffedf50ed18fed4a46.woff2) format("woff2");unicode-range:U+0000-00FF,U+2000-206F,U+2191,U+2193}
button{font-family:"Russo",sans-serif!important;font-weight:400!important;letter-spacing:.06em!important;text-transform:uppercase;
 background-image:${SCREW},${SCREW},linear-gradient(180deg,#ffffff12,#0000 35%,#0000006b),url(${PLATE})!important;
 background-size:8px 8px,8px 8px,100% 100%,210px 210px!important;background-position:4px 50%,calc(100% - 4px) 50%,0 0,var(--px,0) var(--py,0)!important;background-repeat:no-repeat,no-repeat,no-repeat,repeat!important;background-blend-mode:normal,normal,normal,luminosity!important;
 border-radius:0!important;clip-path:polygon(7px 0,calc(100% - 5px) 0,100% 5px,100% calc(100% - 8px),calc(100% - 8px) 100%,4px 100%,0 calc(100% - 4px),0 7px);
 box-shadow:inset 0 1px 0 #ffffff22,inset 0 -3px 0 #00000099,inset 2px 0 0 #ffffff0a,inset 0 0 0 1px #00000080!important;text-shadow:1px 1px 0 #000!important;transition:transform .05s,filter .05s}
button:nth-of-type(3n+1){--px:-63px;--py:-121px}button:nth-of-type(3n+2){--px:-148px;--py:-37px}button:nth-of-type(4n){--px:-17px;--py:-171px}
button[style*="border-radius:50%"],button[id^="pad-"]{background-image:linear-gradient(180deg,#ffffff12,#0000 35%,#0000006b),url(${PLATE})!important;background-size:100% 100%,180px 180px!important;background-position:0 0,var(--px,0) var(--py,0)!important;background-repeat:no-repeat,repeat!important}
div[style*="#c8b08a"],div[style*="#15120c"],div[style*="#1a160f"],div[style*="#12161f"],div[style*="#0d0b08"]{border-radius:0!important;
 background-image:${SCREW},${SCREW},${SCREW},${SCREW},linear-gradient(180deg,#00000052,#000000a3),url(${PLATE})!important;
 background-size:9px 9px,9px 9px,9px 9px,9px 9px,100% 100%,280px 280px!important;background-position:7px 7px,calc(100% - 7px) 7px,7px calc(100% - 7px),calc(100% - 7px) calc(100% - 7px),0 0,-40px -90px!important;background-repeat:no-repeat,no-repeat,no-repeat,no-repeat,no-repeat,repeat!important;
 clip-path:polygon(9px 0,calc(100% - 6px) 0,100% 6px,100% calc(100% - 10px),calc(100% - 10px) 100%,5px 100%,0 calc(100% - 5px),0 9px);box-shadow:inset 0 1px 0 #ffffff1c,inset 0 -2px 0 #0000008c,inset 0 0 0 1px #00000080!important}
div[style*="#c8b08a"] b,div[style*="letter-spacing:2px"],div[style*="letter-spacing:1px"]{font-family:"Russo",sans-serif}
div[style*="letter-spacing:2px"][style*="font-weight:900"],div[style*="letter-spacing:3px"][style*="font-weight:900"]{text-shadow:1px 1px 0 #000,-1px 0 0 #0006!important}
[style*="box-shadow:0 0"]{box-shadow:2px 3px 0 #000000b3!important}
[style*="text-shadow:0 0"]{text-shadow:1px 1px 0 #000!important}
div[style*="border-radius"]:not([style*="50%"]){border-radius:1px!important}
button:active{transform:translateY(2px);filter:brightness(1.2) contrast(1.05)}
button[id^="pad-"]{clip-path:polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%)}
button[id^="pad-"]:active{transform:translate(-50%,-50%) scale(.95)!important}
button[id^="pad-"] img{filter:drop-shadow(1px 1px 0 #000) sepia(.3)}
</style>`;
// ТУРНИРНАЯ ТРАНСЛЯЦИЯ (creator's ask, 2026-11-29): Savi's filming page draws a broadcast overlay, no soldier HUD: the score bug on top, the kill feed big at the right
function directorHud(ctx, P, now) {
  const BL = "oklch(0.72 0.14 240)", RD = "oklch(0.68 0.19 28)";
  const fighters = (ctx.place.players ?? []).filter((p) => p.state?.team && !p.state?.observer && !p.state?.director);
  const nm = (t) => fighters.find((p) => p.state.team === t)?.displayName ?? (t === "blue" ? "СИНИЕ" : "SAVI");
  const w = P.wins ?? { blue: 0, red: 0 }, tk = P.tickets ?? { blue: 0, red: 0 };
  const kfIcon = (k) => KF[k] ? `<img src="${KF[k]}" style="height:22px;width:56px;object-fit:contain;vertical-align:middle">` : KF_SVG[k] ?? "▸";
  const feed = (P.feed ?? []).filter((f) => now - f.at < 8000);
  let h = `<div style="position:fixed;inset:0;pointer-events:none;font-family:inherit;color:#f3ead8;text-shadow:0 1px 3px #000">`;
  h += `<div style="position:absolute;top:18px;left:50%;transform:translateX(-50%);display:flex;align-items:stretch;font-weight:900;letter-spacing:1px">
    <div style="background:${BL};color:#06101f;padding:8px 18px;font-size:20px;min-width:180px;text-align:right;text-shadow:none">${nm("blue")}</div>
    <div style="background:#0b0d10ee;padding:4px 16px;font-size:30px;display:flex;align-items:center;gap:12px;font-variant-numeric:tabular-nums"><span>${w.blue ?? 0}</span><span style="font-size:12px;opacity:.6">РАУНДЫ</span><span>${w.red ?? 0}</span></div>
    <div style="background:${RD};color:#1a0604;padding:8px 18px;font-size:20px;min-width:180px;text-shadow:none">${nm("red")}</div></div>`;
  h += `<div style="position:absolute;top:66px;left:50%;transform:translateX(-50%);background:#0b0d10cc;padding:3px 14px;font-size:12px;letter-spacing:3px;font-weight:800">ДУЭЛЬ 1 НА 1, ЖИЗНИ ${tk.blue ?? 0} : ${tk.red ?? 0}</div>`;
  h += `<div style="position:absolute;top:22px;left:22px;display:flex;align-items:center;gap:8px;font-size:13px;font-weight:900;letter-spacing:2px"><span style="width:10px;height:10px;border-radius:50%;background:#ff3b30;box-shadow:0 0 8px #ff3b30"></span>LIVE</div>`;
  h += `<div style="position:absolute;top:110px;right:24px;display:flex;flex-direction:column;align-items:flex-end;gap:5px;font-size:17px;font-weight:800">${feed.map((f) => `<div style="background:#0b0d10d8;padding:4px 12px;display:flex;align-items:center;gap:8px;border-right:3px solid ${f.kt === "blue" ? BL : RD}"><span style="color:${f.kt === "blue" ? BL : RD}">${f.k}</span>${f.air ? KF_SVG.wings : ""}${kfIcon(f.w)}${f.ns ? `<img src="${KF.noscope}" style="height:22px">` : ""}${f.head ? `<img src="${KF.head}" style="height:22px">` : ""}<span style="color:${f.vt === "blue" ? BL : RD}">${f.v}</span></div>`).join("")}</div>`;
  if (P.phase === "ending" || P.phase === "over") h += `<div style="position:absolute;left:0;right:0;top:34%;text-align:center"><div style="display:inline-block;background:#0b0d10e6;border-top:3px solid ${P.winner === "red" ? RD : BL};border-bottom:3px solid ${P.winner === "red" ? RD : BL};padding:14px 46px;font-size:36px;font-weight:900;letter-spacing:3px">${P.phase === "over" ? "МАТЧ" : "РАУНД"}: ${nm(P.winner ?? (w.blue >= w.red ? "blue" : "red"))}</div></div>`;
  return h + `</div>`;
}
function autoRunBadge(s) { // АВТОБЕГ (creator 2026-12-01): over the stick, a lock that fills while the stick is held forward, then locks; a tap on it stops the run
  if (s.dead || !(s.autoRun || s.autoArm)) return "";
  const on = !!s.autoRun;
  return `<style>@keyframes arFill{from{height:0}to{height:100%}}@keyframes arPulse{50%{box-shadow:0 0 14px #ffd27acc}}</style><button ${on ? `data-interactive onclick="sendAction('autorun')"` : ""} style="pointer-events:${on ? "auto" : "none"};touch-action:manipulation;position:absolute;left:min(118px,11vw);bottom:min(300px,46vh);transform:translateX(-50%);width:60px;height:60px;border-radius:50%;border:2px solid ${on ? "#ffd27a" : "#e8dcc4aa"};background:#120f0ad9;color:#f3ead8;font-family:inherit;padding:0;overflow:hidden;${on ? "box-shadow:0 0 12px #ffd27a99" : ""}">
    ${on ? "" : `<div style="position:absolute;left:0;right:0;bottom:0;background:#ffd27a55;animation:arFill .7s linear forwards"></div>`}
    <div style="position:relative;font-size:20px;line-height:1">${on ? "■" : "▷"}</div><div style="position:relative;font-size:8px;font-weight:900;letter-spacing:1px;margin-top:2px">${on ? "АВТОБЕГ" : "ДЕРЖИ"}</div></button>`;
}
// АДМИН-ПАНЕЛЬ (creator 2026-12-01): a chip top-centre for the creator alone; the list is every fighter in this room, БАН / РАЗБАН
// Standalone shell: rights follow the signed-in email (state.email, set by
// src/main.js) — only artemit686@gmail.com renders the panel. The OWNER uid
// alone and a stale state.isAdmin no longer count.
const ADMIN = "pa_9de45b835f50d39793df38dc9b01b2e4";
const ADMIN_EMAIL = "artemit686@gmail.com";
const isAdminPlayer = (player) => String(player?.state?.email ?? "").trim().toLowerCase() === ADMIN_EMAIL;
const ANN_L = ["ОБНОВЛЕНИЕ ЧЕРЕЗ 5 МИНУТ", "РЕСТАРТ СЕРВЕРА ЧЕРЕЗ 1 МИНУТУ", "ИВЕНТ: ВСЕ В CONFLICT ZONE", "ВСЕ В МЕТРО", "ДВОЙНОЙ ЛУТ ВКЛЮЧЁН", "СОЗДАТЕЛЬ НА СЕРВЕРЕ"]; // fps.js ANN, same order
const escA = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// АДМИН · CONFLICT ZONE (creator 2026-12-02 «выбирать что выпадет с ящика, заспавнить событие определенной карты»)
const RAID_IDS = ["royale-solo", "cz-sever-solo", "cz-chaes-solo", "cz-gavan-solo", "cz-nerpa-solo"];
const AB = (on) => `pointer-events:auto;touch-action:manipulation;background:${on ? "#5a4a10" : "#1f1a14"};border:1px solid ${on ? "#ffd27a" : "#c8b08a55"};color:${on ? "#ffd27a" : "#f3ead8"};font-size:10px;font-weight:800;padding:6px 5px;font-family:inherit;line-height:1.1`;
const TIER_C = ["#8f8f8f", "#5fbf5a", "#4a8fe0", "#a35ae0", "#ff5fb8"];
const ZONE_EV = [["royale-solo", "ЗОНА"], ["cz-sever-solo", "СЕВЕР-9"], ["cz-chaes-solo", "ЧАЭС"], ["cz-gavan-solo", "ГАВАНЬ"], ["cz-nerpa-solo", "НЕРПА"]];
const ANN = ["ОБНОВЛЕНИЕ ЧЕРЕЗ 5 МИНУТ", "РЕСТАРТ СЕРВЕРА ЧЕРЕЗ 1 МИНУТУ", "ИВЕНТ: ВСЕ В CONFLICT ZONE", "ВСЕ В МЕТРО", "ДВОЙНОЙ ЛУТ ВКЛЮЧЁН", "СОЗДАТЕЛЬ НА СЕРВЕРЕ"]; // the same lines as scripts/fps.js ANN
// ОБЪЯВЛЕНИЕ: an admin's set line, big across the top for everyone in the room, 8 s
function markHud(ctx, player) { // МЕТКА ОТ АДМИНА: a beacon line with the distance, 60 s
  const M = player.state?.adminMark; if (!M || Date.now() - M.at > 60000 || M.place !== String(ctx.place?.id ?? "")) return "";
  const f = player.feetPosition ?? { x: 0, z: 0 }, d = Math.round(Math.hypot(M.x - f.x, M.z - f.z)); if (d < 3) return "";
  const yaw = player.camera?.rotation?.yaw ?? 0, ang = Math.atan2(M.x - f.x, -(M.z - f.z)) * 180 / Math.PI + yaw;
  return `<div style="position:absolute;top:190px;left:50%;transform:translateX(-50%);z-index:57;text-align:center;pointer-events:none;color:#7fc97f;font-weight:800;font-size:13px;letter-spacing:1px;text-shadow:0 1px 3px #000"><div style="font-size:26px;transform:rotate(${Math.round(ang)}deg)">▲</div>АДМИН ЗОВЁТ: ${d} М</div>`;
}
function bountyBanner(ctx) { // РАЗЫСКИВАЕТСЯ: 6 s across the top when it is set, and when someone claims it
  const B = ctx.place?.state?.bounty, D = ctx.world.state?.adminBountyDone, now = Date.now();
  const line = B && now - B.at < 6000 ? `В РОЗЫСКЕ: ${escA(B.name ?? "")}, за голову ${Number(B.n).toLocaleString("ru")}` : D && now - D.at < 6000 ? `${escA(D.by)} снял ${escA(D.who)}, взял ${Number(D.n).toLocaleString("ru")}` : "";
  return line ? `<div style="position:absolute;top:150px;left:50%;transform:translateX(-50%);z-index:58;background:#2a0e0aee;border:1px solid #ff5a4a;color:#ffd27a;font-weight:800;font-size:13px;letter-spacing:1px;padding:8px 14px;white-space:nowrap;pointer-events:none">${line}</div>` : "";
}
function annBanner(ctx) { const a = ctx.world.state?.adminAnn; if (!a || Date.now() - a.at > 8000) return "";
  const text = a.custom ? (ctx.session?.ann?.at === a.at ? ctx.session.ann.t : null) : ANN[a.i]; if (!text) return ""; return `<div style="position:absolute;top:22%;left:50%;transform:translateX(-50%);z-index:70;pointer-events:none;background:linear-gradient(#2a0e0aee,#140806ee);border:2px solid #ff5a4a;border-left-width:6px;padding:10px 22px;color:#ffe3c8;text-align:center;box-shadow:0 0 30px #ff5a4a55;max-width:86vw"><div style="font-size:10px;letter-spacing:3px;color:#ff8a7a;font-weight:800">ОТ АДМИНОВ</div><div style="font-size:clamp(16px,4.5vw,26px);font-weight:900;letter-spacing:1px;margin-top:3px;word-break:break-word">${escA(text)}</div></div>`; }
function adminCZ(ctx, s) {
  const pid = String(ctx.place?.mintedFrom ?? ctx.place?.id ?? ""), inRaid = RAID_IDS.includes(pid);
  const giveTab = s.adminTab === "give", L = giveTab ? s.adminGivePick : s.adminLoot, same = (o) => L && JSON.stringify(L) === JSON.stringify(o);
  const pick = (o, label, col) => `<button onclick='sendAction("admin",{${giveTab ? "pickGive" : "loot"}:${JSON.stringify(o)}})' style="${AB(same(o))}${col ? ";border-left:3px solid " + col : ""}">${escA(label)}</button>`;
  const items = Object.entries(RY.items ?? {}).map(([k, v]) => pick({ k }, v.name, TIER_C[Math.min(4, (v.tier ?? 1) - 1)])).join("");
  const guns = Object.keys(RY.guns ?? {}).map((w) => pick({ g: "gun", w }, String(w).toUpperCase())).join("");
  const gear = [["armor", "БРОНЯ"], ["helmet", "ШЛЕМ"], ["bag", "РЮКЗАК"]].map(([g, n]) => [1, 2, 3, 4, 5, 6, 7].map((l) => pick({ g, lvl: l }, n + " " + l, TIER_C[Math.min(4, l - 1)])).join("")).join("");
  const grid = (h) => `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:4px 0 8px">${h}</div>`;
  const ev = (k, n) => `<button onclick="sendAction('admin',{event:'${k}'})" style="${AB(false)};font-size:11px;padding:9px 4px"${inRaid ? "" : " disabled"}>${n}</button>`;
  const msg = s.adminMsg && Date.now() - (s.adminMsg.at ?? 0) < 6000 ? `<div style="font-size:11px;color:#7fc97f;margin:2px 0 6px">${escA(s.adminMsg.t)}</div>` : "";
  return `<div style="font-size:12px;font-weight:800;letter-spacing:1px;color:#ffd27a">СОБЫТИЯ КАРТЫ${inRaid ? "" : ` <span style="opacity:.5;font-weight:600">только в рейде</span>`}</div>`
    + `<div style="display:grid;grid-template-columns:repeat(${pid === "cz-chaes-solo" ? 3 : 2},1fr);gap:4px;margin:4px 0 4px">${ev("drop", "АИРДРОП")}${ev("boss", "СКОРПИОН")}${pid === "cz-chaes-solo" ? ev("blow", "ВЫБРОС") : ""}</div>${msg}`
    + `<div style="font-size:12px;font-weight:800;letter-spacing:1px;color:#ffd27a;margin-top:6px">СОБЫТИЕ НА КАРТЕ</div><div style="font-size:10px;opacity:.6">на выбранной карте у бойца, ждёт до 10 мин</div>`
    + ZONE_EV.map(([z, n]) => `<div style="display:flex;align-items:center;gap:4px;padding:3px 0"><div style="flex:1;font-size:11px;font-weight:700">${n}</div>${[["drop", "АИРДРОП"], ["boss", "СКОРПИОН"], ["blow", "ВЫБРОС"]].map(([e, l]) => `<button onclick="sendAction('admin',{mapEv:{zone:'${z}',ev:'${e}'}})" style="${AB(false)};font-size:9px;padding:6px 4px">${l}</button>`).join("")}</div>`).join("")
    + `<div style="display:flex;gap:4px;margin-top:8px"><button onclick="sendAction('admin',{tab:'loot'})" style="${AB(!giveTab)};flex:1;font-size:11px;padding:8px">ЛУТ ИЗ ЯЩИКА</button><button onclick="sendAction('admin',{tab:'give'})" style="${AB(giveTab)};flex:1;font-size:11px;padding:8px">ВЫДАЧА</button></div>`
    + (giveTab ? `<div style="font-size:10px;opacity:.6;margin-top:3px">выбери вещь, потом ПРЕДМЕТ у игрока или СЕБЕ</div><button onclick="sendAction('admin',{give:'${escA(String(ctx.self?.userId ?? ""))}'})" style="${AB(false)};width:100%;margin:4px 0;font-size:11px;padding:8px"${L ? "" : " disabled"}>ПРЕДМЕТ СЕБЕ</button>`
      : `<div style="font-size:10px;opacity:.6;margin-top:3px">любой твой ящик даст выбранное</div><button onclick="sendAction('admin',{loot:null})" style="${AB(!L)};width:100%;margin:4px 0;font-size:11px;padding:8px">ОБЫЧНЫЙ ЛУТ</button>`)
    + `<div style="font-size:10px;opacity:.6">предметы</div>${grid(items)}<div style="font-size:10px;opacity:.6">оружие</div>${grid(guns)}<div style="font-size:10px;opacity:.6">снаряжение</div>${grid(gear)}<div style="border-top:1px solid #c8b08a22;margin:6px 0"></div>`;
}
// РЕЖИМ ПОЗЫ (creator 2026-12-05): a small left plate so the fighter stays in view while the creator turns his bones
const POSE_BONES = [["Head", "ГОЛОВА"], ["Neck", "ШЕЯ"], ["Spine2", "ГРУДЬ"], ["Spine", "ПОЯС"], ["Hips", "ТАЗ"], ["RightShoulder", "П.КЛЮЧИЦА"], ["RightArm", "П.РУКА"], ["RightForeArm", "П.ПРЕДПЛ."], ["RightHand", "П.КИСТЬ"], ["LeftShoulder", "Л.КЛЮЧИЦА"], ["LeftArm", "Л.РУКА"], ["LeftForeArm", "Л.ПРЕДПЛ."], ["LeftHand", "Л.КИСТЬ"], ["RightUpLeg", "П.НОГА"], ["LeftUpLeg", "Л.НОГА"], ["Gun", "ОРУЖИЕ"]];
function posePanel(ctx, player) {
  const s = player.state ?? {}; if (!isAdminPlayer(player) || !s.poseMode) return "";
  const P = s.pose ?? {}, bone = s.poseBone ?? "RightArm", ax = s.poseAxis ?? "pitch", step = s.poseStep ?? 5;
  const B = (on) => `pointer-events:auto;touch-action:manipulation;background:${on ? "#5a4a10" : "#1f1a14"};border:1px solid ${on ? "#ffd27a" : "#c8b08a55"};color:#f3ead8;font-family:inherit;font-weight:800;font-size:10px;padding:7px 2px;cursor:pointer`;
  const act = (o) => `onclick='sendAction("admin",{pose:${JSON.stringify(o)}})'`;
  const bones = POSE_BONES.map(([k, n]) => `<button ${act({ bone: k })} style="${B(k === bone)}${P[k] ? ";color:#ffd27a" : ""}">${n}</button>`).join("");
  const AX = [["pitch", "НАКЛОН", "°"], ["yaw", "ПОВОРОТ", "°"], ["roll", "КРЕН", "°"]].concat([["x", "ВПРАВО", "см"], ["y", "ВВЕРХ", "см"], ["z", "ВПЕРЁД", "см"]]); // creator 2026-12-05 «двигать объектом независимо, вперёд назад в стороны»: every part moves, not only the gun
  const axes = AX.map(([k, n, u]) => `<button ${act({ axis: k })} style="${B(k === ax)}">${n} ${P[bone]?.[k] ?? 0}${u}</button>`).join("");
  const steps = [1, 5, 15].map((n) => `<button ${act({ step: n })} style="${B(n === step)}">${n}°</button>`).join("");
  const cams = [["", "СЗАДИ"], ["front", "СПЕРЕДИ"], ["right", "СПРАВА"], ["left", "СЛЕВА"], ["top", "СВЕРХУ"]].map(([k, n]) => `<button ${act({ cam: k })} style="${B((s.poseCam ?? "") === k)}">${n}</button>`).join("");
  const cur = s.poseClip ? (POSE_CLIPS.find((r) => r[1] === s.poseClip)?.[0] ?? "?") : "как в игре";
  const tuned = new Set(Object.entries(s.poseSets ?? {}).filter(([, v]) => v && Object.keys(v).length).map(([k]) => k));
  const animRow = `<button ${act({ list: !s.poseList })} style="${B(!!s.poseList)};width:100%;margin-bottom:6px;text-align:left;padding:8px">АНИМАЦИЯ: ${cur} ▾</button>`
    + (s.poseList ? `<div style="max-height:200px;overflow:auto;border:1px solid #c8b08a33;margin-bottom:6px">${[["как в игре", ""], ...POSE_CLIPS].map(([n, c]) => `<button ${act({ clip: c })} style="${B((s.poseClip ?? "") === c)};display:block;width:100%;text-align:left;font-size:10px;padding:6px">${(tuned.has(c) ? "● " : "") + n}</button>`).join("")}</div>` : "");
  const models = [["", "КАК В ИГРЕ"], ["spetsnaz", "СПЕЦНАЗ"], ["cz", "БОЕЦ ЗОНЫ"]].map(([k, n]) => `<button ${act({ model: k })} style="${B((s.poseModel ?? "") === k)}">${n}</button>`).join("");
  const sent = s.poseMsg && Date.now() - (s.poseMsg.at ?? 0) < 5000 ? `<div style="font-size:11px;color:#7fc97f;margin-top:4px">${s.poseMsg.t}</div>` : "";
  return `<div style="pointer-events:auto;position:absolute;top:56px;left:12px;z-index:61;width:238px;max-height:76vh;overflow:auto;background:#120e0af0;border:1px solid #c8b08a55;color:#f3ead8;padding:8px;font-family:inherit">
<div style="display:flex;align-items:center;gap:4px;margin-bottom:6px"><div style="flex:1;font-weight:900;letter-spacing:2px;color:#ffd27a;font-size:12px">РЕЖИМ ПОЗЫ</div><button ${act("off")} style="${B(false)};padding:6px 8px">ВЫЙТИ</button></div>
<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin-bottom:6px">${models}</div>${animRow}<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3px">${bones}</div>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3px;margin-top:6px">${axes}</div>
<div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr 1fr;gap:3px;margin-top:6px"><button ${act({ nudge: -step })} style="${B(false)};font-size:16px;padding:9px 0">−</button>${steps}<button ${act({ nudge: step })} style="${B(false)};font-size:16px;padding:9px 0">+</button></div>
<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:3px;margin-top:6px">${cams}</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:3px;margin-top:6px"><button ${act({ reset: "bone" })} style="${B(false)}">СБРОС КОСТИ</button><button ${act({ reset: "all" })} style="${B(false)}">СБРОС ВСЕГО</button></div>
<button ${act({ send: true })} style="${B(false)};width:100%;margin-top:6px;background:#3a1430;border-color:#ff8ad8;font-size:13px;padding:10px">ОТПРАВИТЬ САВЕ</button>${sent}</div>`;
}
function adminPanel(ctx, player) {
  const s = player.state ?? {};
  if (s.banned && !isAdminPlayer(player)) return `<div style="position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;background:#0b0806f2;pointer-events:auto"><div style="text-align:center;color:#f3ead8;font-weight:800"><div style="font-size:26px;color:#ff5a4a;letter-spacing:2px">ДОСТУП ЗАКРЫТ</div><div style="font-size:13px;opacity:.75;margin-top:8px">тебя забанил создатель</div></div></div>`;
  const owner = isAdminPlayer(player); if (!owner) return ""; // only the admin email sees the built-in panel
  const btn = `<button class="cf-adm" onclick="sendAction('admin',{open:${!s.adminOpen}})" style="pointer-events:auto;touch-action:manipulation;position:absolute;top:86px;left:50%;transform:translateX(-50%);z-index:60;background:#1a160fcc;border:1px solid #ff5a4a88;color:${s.adminOpen ? "#ff8a7a" : "#f3ead8"};font-size:11px;font-weight:800;padding:6px 10px;font-family:inherit;letter-spacing:1px">АДМИН</button>`;
  if (!s.adminOpen) return btn;
  const bans = s.adminBans ?? [], banned = new Set(bans.map((b) => b.u));
  const ps = (ctx.world.players ?? []).filter((p) => p.userId && p.userId !== player.userId && !(p.tags ?? []).includes?.("helper"));
  const SB = (bg, bd) => `pointer-events:auto;touch-action:manipulation;background:${bg};border:1px solid ${bd};color:#f3ead8;font-size:10px;font-weight:800;padding:6px 6px;font-family:inherit`;
  const AMT = "+(document.getElementById('adm-amt')||{}).value||0";
  const give = (u) => `<button onclick="sendAction('admin',{money:{u:'${escA(u)}',n:${AMT}}})" style="${SB("#2a2410", "#ffd27a88")}">+ДЕНЬГИ</button>`;
  const admins = new Set((s.adminList ?? []).map((a) => a.u));
  const peekBox = (u) => { const pl = (ctx.world.players ?? []).find((p) => p.userId === u), L = Object.entries(pl?.state?.mr?.loot ?? {}).filter(([, c]) => c > 0); return `<div style="flex:1 1 100%;background:#0d0b08;border:1px solid #ffd27a44;padding:4px 6px;font-size:10px">баланс: <b style="color:#ffd27a">${Math.floor(pl?.state?.mr?.cash ?? 0).toLocaleString("ru")}</b>${L.length ? L.map(([k, c]) => `<div style="display:flex;align-items:center;gap:4px;padding:2px 0"><span style="flex:1">${escA(RY.items?.[k]?.name ?? k)} ×${c}</span><button onclick='sendAction("admin",{take:{u:"${escA(u)}",k:"${escA(k)}"}})' style="${SB("#3a1610", "#ff8a5a88")};font-size:9px;padding:3px 6px">ЗАБРАТЬ</button></div>`).join("") : `<div style="opacity:.5">схрон пуст</div>`}</div>`; };
  const nofire = (u) => Date.now() < ((ctx.world.players ?? []).find((p) => p.userId === u)?.state?.adminNoFire ?? 0);
  const frozen = (u) => !!(ctx.world.players ?? []).find((p) => p.userId === u)?.state?.adminFrozen;
  const row = (n, u, on, place, isAdm) => `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;padding:6px 0;border-top:1px solid #c8b08a22"><div style="flex:1 1 100%;min-width:0;display:flex;gap:6px;align-items:baseline"><div style="font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escA(n)}${isAdm ? ` <span style="font-size:9px;color:#ff8a7a">АДМИН</span>` : ""}</div><div style="font-size:10px;opacity:.5">${escA(place ?? "не в игре")}</div></div>${place ? `<button onclick="sendAction('admin',{go:'${escA(u)}'})" style="${SB("#1f2a3a", "#7fb0e088")}">К НЕМУ</button><button onclick="sendAction('admin',{pull:'${escA(u)}'})" style="${SB("#1f2a3a", "#7fb0e088")}">К СЕБЕ</button>${give(u)}<button onclick="sendAction('admin',{give:'${escA(u)}'})" style="${SB("#2a2410", "#ffd27a88")}">ПРЕДМЕТ</button><button onclick="sendAction('admin',{heal:'${escA(u)}'})" style="${SB("#1a3a22", "#7fc97f88")}">ВЫЛЕЧИТЬ</button><button onclick="sendAction('admin',{xp:{u:'${escA(u)}',n:1000}})" style="${SB("#1f2a3a", "#7fb0e088")}">+1000 ОПЫТА</button><button onclick="sendAction('admin',{dmg:'${escA(u)}'})" style="${SB("#3a1610", "#ff8a5a88")}">УРОН ×2</button><button onclick="sendAction('admin',{size:{u:'${escA(u)}',v:1.6}})" style="${SB("#1f2a3a", "#7fb0e088")}">ВЕЛИКАН</button><button onclick="sendAction('admin',{size:{u:'${escA(u)}',v:0.5}})" style="${SB("#1f2a3a", "#7fb0e088")}">КРОШКА</button><button onclick="sendAction('admin',{size:{u:'${escA(u)}',v:1}})" style="${SB("#1f1a14", "#c8b08a55")}">РОСТ 1</button><button onclick="sendAction('admin',{bounty:{u:'${escA(u)}',n:${AMT}}})" style="${SB("#4a1610", "#ffd27a88")}">РАЗЫСКИВАЕТСЯ</button><button onclick="sendAction('admin',{team:'${escA(u)}'})" style="${SB("#1f2a3a", "#7fb0e088")}">ДРУГАЯ КОМАНДА</button><button onclick="sendAction('admin',{watch:'${escA(u)}'})" style="${SB("#1f2a3a", "#7fb0e0")}">СЛЕДИТЬ</button><button onclick="sendAction('admin',{peek:${s.adminPeek === u ? "null" : `'${escA(u)}'`}})" style="${SB(s.adminPeek === u ? "#5a4a10" : "#2a2410", "#ffd27a88")}">СХРОН</button><button onclick="sendAction('admin',{rollback:'${escA(u)}'})" style="${SB("#2a1a3a", "#d08aff88")}">ОТКАТ РЕЙДА</button>${["m4", "ak", "sniper", "pkm", "saiga"].map((w) => `<button onclick="sendAction('admin',{kit:{u:'${escA(u)}',w:'${w}'}})" style="${SB("#1f1a14", "#c8b08a55")}">${w.toUpperCase()}</button>`).join("")}${s.adminPeek === u ? peekBox(u) : ""}<button onclick="sendAction('admin',{tban:{u:'${escA(u)}',h:1}})" style="${SB("#3a1610", "#ff8a5a88")}">БАН 1 Ч</button><button onclick="sendAction('admin',{tban:{u:'${escA(u)}',h:24}})" style="${SB("#3a1610", "#ff8a5a88")}">БАН СУТКИ</button><button onclick="var e=document.getElementById('adm-note');if(e){sendAction('admin',{note:{u:'${escA(u)}',t:e.value}});e.value=''}" style="${SB("#1f1a14", "#c8b08a88")}">ЗАМЕТКА ⇐</button>${(s.adminNotes ?? {})[u] ? `<div style="flex:1 1 100%;font-size:10px;color:#ffd27a;opacity:.85">${escA(s.adminNotes[u])}</div>` : ""}<button onclick="sendAction('admin',{replay:'${escA(u)}'})" style="${SB("#2a1a3a", "#d08aff88")}">ПОВТОР СМЕРТИ</button><button onclick="sendAction('admin',{chatLog:'${escA(u)}'})" style="${SB("#1f1a14", "#c8b08a88")}">ЧАТ ИГРОКА</button>${(() => { const sc = ctx.place?.state?.score ?? {}, me = Object.entries(sc).find(([id]) => (ctx.world.players ?? []).find((q) => q.id === id)?.userId === u)?.[1]; return me && me.k >= 8 && me.h / me.k >= 0.75 ? `<div style="flex:1 1 100%;font-size:10px;color:#ff6a5a;font-weight:800">ПОДОЗРИТЕЛЬНО: ${me.h} из ${me.k} убийств в голову</div>` : ""; })()}${s.adminChat?.u === u ? `<div style="flex:1 1 100%;font-size:10px;line-height:1.4;background:#0d0b08;border:1px solid #c8b08a33;padding:4px">${(s.adminChat.lines ?? []).map((l) => escA(l)).join("<br>") || "в чате тихо"}<br><button onclick="sendAction('admin',{chatClose:true})" style="${SB("#1f1a14", "#c8b08a55")};margin-top:3px">СКРЫТЬ</button></div>` : ""}<button onclick="sendAction('admin',{launch:'${escA(u)}'})" style="${SB("#1f2a3a", "#7fb0e088")}">ПОДБРОСИТЬ</button><button onclick="sendAction('admin',{glow:'${escA(u)}'})" style="${SB("#3a1610", "#ff7a5a88")}">ПОДСВЕТИТЬ</button><button onclick="sendAction('admin',{swap:'${escA(u)}'})" style="${SB(s.adminSwapA === u ? "#5a4a10" : "#1f2a3a", s.adminSwapA === u ? "#ffd27a" : "#7fb0e088")}">${s.adminSwapA === u ? "ВЫБРАН ⇄" : "МЕСТАМИ ⇄"}</button><button onclick="sendAction('admin',{copyKit:'${escA(u)}'})" style="${SB("#1f1a14", "#c8b08a55")}">КОПИЯ СНАРЯГИ</button><button onclick="sendAction('admin',{strip:'${escA(u)}'})" style="${SB("#3a2a10", "#ffb07a88")}">СНЯТЬ СНАРЯГУ</button><button onclick="sendAction('admin',{megaFree:'${escA(u)}'})" style="${SB("#3a2e0e", "#f2b81c")}">МЕГАЯЩИК</button><button onclick="sendAction('admin',{goldT:'${escA(u)}'})" style="${SB("#3a2e0e", "#f2b81c")}">ЗОЛОТОЙ БИЛЕТ</button><button onclick="sendAction('admin',{medal:'${escA(u)}'})" style="${SB("#2a2410", "#ffd27a")}">МЕДАЛЬ</button><button onclick="sendAction('admin',{mark:'${escA(u)}'})" style="${SB("#1a3a22", "#7fc97f88")}">МЕТКА: СЮДА</button><button onclick="sendAction('admin',{heavy:'${escA(u)}'})" style="${SB("#1f2a1a", "#9fd07f88")}">ШТУРМОВИК</button><button onclick="sendAction('admin',{dance:'${escA(u)}'})" style="${SB("#2a1a3a", "#d08aff88")}">ТАНЦУЙ</button>${u !== ADMIN ? `<button onclick="sendAction('admin',{noFire:{u:'${escA(u)}',on:${!(nofire(u))}}})" style="${SB(nofire(u) ? "#3a2a10" : "#1f1a14", "#ffb07a88")}">${nofire(u) ? "ПУСТЬ СТРЕЛЯЕТ" : "НЕ СТРЕЛЯТЬ"}</button><button onclick="sendAction('admin',{kill:'${escA(u)}'})" style="${SB("#4a1610", "#ff5a4a88")}">УБИТЬ</button>` : ""}${u !== ADMIN ? `<button onclick="sendAction('admin',{freeze:{u:'${escA(u)}',on:${!frozen(u)}}})" style="${SB(frozen(u) ? "#1a3a4a" : "#1f2a3a", "#8fd8ff88")}">${frozen(u) ? "РАЗМОРОЗИТЬ" : "ЗАМОРОЗИТЬ"}</button><button onclick="sendAction('admin',{kick:'${escA(u)}'})" style="${SB("#3a2a10", "#ffb07a88")}">В МЕТРО</button>` : ""}` : ""}${owner ? `<button onclick="sendAction('admin',{${isAdm ? "revoke" : "grant"}:'${escA(u)}',name:'${escA(n).replace(/\\/g, "")}'})" style="${SB(isAdm ? "#3a1a2a" : "#2a1a3a", "#d08aff88")}">${isAdm ? "СНЯТЬ АДМ" : "ДАТЬ АДМ"}</button>` : ""}<button onclick="sendAction('admin',{${on ? "unban" : "ban"}:'${escA(u)}',name:'${escA(n).replace(/\\/g, "")}'})" style="pointer-events:auto;touch-action:manipulation;background:${on ? "#2a3a22" : "#4a1610"};border:1px solid ${on ? "#7fc97f88" : "#ff5a4a88"};color:#f3ead8;font-size:10px;font-weight:800;padding:6px 8px;font-family:inherit">${on ? "РАЗБАН" : "БАН"}</button></div>`;
  const isA = (p) => admins.has(p.userId) || !!p.state?.isAdmin;
  const live = ps.map((p) => row(p.displayName ?? "игрок", p.userId, banned.has(p.userId), String(p.place ?? "").split("-").slice(0, 2).join("-"), isA(p)));
  const off = bans.filter((b) => !ps.some((p) => p.userId === b.u)).map((b) => row(b.n ?? b.u, b.u, true, null, false));
  const offAdm = owner ? (s.adminList ?? []).filter((a) => !ps.some((p) => p.userId === a.u)).map((a) => `<div style="display:flex;align-items:center;gap:6px;padding:5px 0;border-top:1px solid #c8b08a22"><div style="flex:1;font-size:12px;font-weight:700">${escA(a.n ?? a.u)}</div><button onclick="sendAction('admin',{revoke:'${escA(a.u)}'})" style="${SB("#3a1a2a", "#d08aff88")}">СНЯТЬ АДМ</button></div>`) : [];
  // МАТЧИ: every place someone plays in right now, a tap walks you straight in
  const here = String(ctx.place?.id ?? ""), counts = {};
  for (const p of ctx.world.players ?? []) { const pl = String(p.place ?? ""); if (!pl || pl === "lobby" || pl === "royale-hub" || (p.tags ?? []).includes?.("helper")) continue; counts[pl] = (counts[pl] ?? 0) + 1; }
  const matches = Object.entries(counts).map(([pl, n]) => `<div style="display:flex;align-items:center;gap:6px;padding:5px 0;border-top:1px solid #c8b08a22"><div style="flex:1;font-size:12px;font-weight:700">${escA(pl.split("-").slice(0, 2).join("-"))} <span style="opacity:.55;font-weight:600">${n} ${n === 1 ? "игрок" : "игр."}</span></div>${pl === here ? `<span style="font-size:10px;opacity:.6">ты тут</span>` : `<button onclick="sendAction('admin',{join:'${escA(pl)}'})" style="${SB("#1a3a22", "#7fc97f88")}">ВОЙТИ</button>`}</div>`).join("");
  const H = (t, c) => `<div style="font-size:12px;font-weight:800;letter-spacing:1px;color:${c ?? "#ffd27a"};margin-top:8px">${t}</div>`;
  const tog = (k, on, label) => `<button onclick="sendAction('admin',{${k}:${!on}})" style="pointer-events:auto;touch-action:manipulation;flex:1;background:${on ? "#5a4a10" : "#1f1a14"};border:1px solid ${on ? "#ffd27a" : "#c8b08a55"};color:${on ? "#ffd27a" : "#f3ead8"};font-size:11px;font-weight:800;padding:9px 4px;font-family:inherit;letter-spacing:1px">${label}: ${on ? "ВКЛ" : "ВЫКЛ"}</button>`;
  const amsg = s.adminMsg && Date.now() - (s.adminMsg.at ?? 0) < 6000 ? `<div style="font-size:11px;color:#7fc97f;margin:4px 0">${escA(s.adminMsg.t)}</div>` : "";
  const cash = s.mr?.cash ?? 0;
  const money = H("ДЕНЬГИ") + `<div style="font-size:10px;opacity:.6">баланс зоны: ${Math.floor(cash).toLocaleString("ru")}</div><input id="adm-amt" type="number" inputmode="numeric" value="1000000" onkeydown="event.stopPropagation()" style="pointer-events:auto;width:100%;box-sizing:border-box;margin:4px 0;background:#1a1712;border:1px solid #c8b08a55;color:#f3ead8;font-family:monospace;font-size:14px;padding:6px 8px;outline:none"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px">${[["1М", 1e6], ["100М", 1e8], ["1 МЛРД", 1e9]].map(([l, v]) => `<button onclick="document.getElementById('adm-amt').value=${v}" style="${SB("#1f1a14", "#c8b08a55")}">${l}</button>`).join("")}<button onclick="sendAction('admin',{money:{n:${AMT}}})" style="${SB("#2a2410", "#ffd27a")}">СЕБЕ +</button><button onclick="sendAction('admin',{money:{n:${AMT},set:true}})" style="${SB("#2a2410", "#ffd27a88")}">СЕБЕ =</button><button onclick="sendAction('admin',{money:{n:0,set:true}})" style="${SB("#3a1610", "#ff5a4a88")}">ОБНУЛИТЬ</button></div><div style="font-size:10px;opacity:.55;margin-top:3px">игроку: +ДЕНЬГИ в его строке</div>`;
  const cz = adminCZ(ctx, s);
  const pid = String(ctx.place?.mintedFrom ?? ctx.place?.id ?? ""), fight = pid !== "lobby" && pid !== "royale-hub" && !RAID_IDS.includes(pid);
  const sky = ctx.place?.state?.adminSky ?? {}, skyB = (o, l, on) => `<button onclick='sendAction("admin",{sky:${JSON.stringify(o)}})' style="${SB(on ? "#5a4a10" : "#1f1a14", on ? "#ffd27a" : "#c8b08a55")}">${l}</button>`;
  const world = H("ПОГОДА ТУТ") + `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:4px">${skyB({ hour: 13 }, "ДЕНЬ", sky.hour === 13)}${skyB({ hour: 19.2 }, "ЗАКАТ", sky.hour === 19.2)}${skyB({ hour: 1 }, "НОЧЬ", sky.hour === 1)}${skyB({ rain: !sky.rain }, sky.rain ? "ДОЖДЬ ВКЛ" : "ДОЖДЬ", !!sky.rain)}${skyB({ fog: !sky.fog }, sky.fog ? "ТУМАН ВКЛ" : "ТУМАН", !!sky.fog)}${skyB({ moon: !sky.moon }, sky.moon ? "КР. ЛУНА ВКЛ" : "КРАСНАЯ ЛУНА", !!sky.moon)}${skyB({ hour: null, rain: false, fog: false, moon: false }, "КАК БЫЛО", false)}</div>`
    + H("МАТЧ") + `<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px"><button onclick="sendAction('admin',{round:'end'})" style="${SB("#2a1a10", "#ffb07a88")}"${fight ? "" : " disabled"}>КОНЕЦ РАУНДА</button><button onclick="sendAction('admin',{round:'restart'})" style="${SB("#3a1610", "#ff5a4a88")}"${fight ? "" : " disabled"}>РЕСТАРТ МАТЧА</button></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px"><button onclick="sendAction('admin',{win:'blue'})" style="${SB("#1f2a3a", "#7fb0e088")}"${fight ? "" : " disabled"}>+1 АЛЬФЕ</button><button onclick="sendAction('admin',{win:'red'})" style="${SB("#3a1a10", "#ff8a5a88")}"${fight ? "" : " disabled"}>+1 ПРОТИВНИКУ</button>${[["knife", "РАУНД НА НОЖАХ"], ["sniper", "РАУНД СНАЙПЕРОК"]].map(([k, l]) => `<button onclick="sendAction('admin',{only:${ctx.place?.state?.adminOnly === k ? "null" : `'${k}'`}})" style="${SB(ctx.place?.state?.adminOnly === k ? "#5a4a10" : "#1f1a14", "#ffd27a88")}"${fight ? "" : " disabled"}>${l}${ctx.place?.state?.adminOnly === k ? " ВКЛ" : ""}</button>`).join("")}<button onclick="sendAction('admin',{spawnHere:'blue'})" style="${SB("#1f2a3a", "#7fb0e088")}"${fight ? "" : " disabled"}>АЛЬФА ВОЗРОЖДАЕТСЯ ТУТ</button><button onclick="sendAction('admin',{spawnHere:'red'})" style="${SB("#3a1a10", "#ff8a5a88")}"${fight ? "" : " disabled"}>ПРОТИВНИК ТУТ</button>${ctx.place?.state?.adminSpawn && Object.keys(ctx.place.state.adminSpawn).length ? `<button onclick="sendAction('admin',{spawnHere:'blue',clear:true});sendAction('admin',{spawnHere:'red',clear:true})" style="${SB("#1f1a14", "#c8b08a55")};grid-column:span 2">ВОЗРОЖДЕНИЕ КАК БЫЛО</button>` : ""}<button onclick="sendAction('admin',{ff:${!ctx.place?.state?.adminFF}})" style="${SB(ctx.place?.state?.adminFF ? "#4a1610" : "#1f1a14", "#ff8a5a88")};grid-column:span 2"${fight || RAID_IDS.includes(pid) ? "" : " disabled"}>УРОН ПО СВОИМ: ${ctx.place?.state?.adminFF ? "ВКЛ" : "ВЫКЛ"}</button>${ctx.place?.state?.bounty ? `<button onclick="sendAction('admin',{bounty:'off'})" style="${SB("#1f1a14", "#c8b08a55")};grid-column:span 2">СНЯТЬ МЕТКУ С ${escA(ctx.place.state.bounty.name ?? "")}</button>` : ""}<button onclick="sendAction('admin',{pause:${!ctx.place?.state?.adminPausedAt}})" style="${SB(ctx.place?.state?.adminPausedAt ? "#5a4a10" : "#1f1a14", "#ffd27a88")};grid-column:span 2"${fight ? "" : " disabled"}>${ctx.place?.state?.adminPausedAt ? "ПРОДОЛЖИТЬ МАТЧ" : "ПАУЗА МАТЧА"}</button></div>${fight ? "" : `<div style="font-size:10px;opacity:.55;margin-top:2px">только в бою на картах метро</div>`}`
    + (RAID_IDS.includes(pid) ? H("РЕЙД") + `<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px"><button onclick="sendAction('admin',{refill:true})" style="${SB("#2a2410", "#ffd27a88")};grid-column:span 2">ПЕРЕЗАЛИТЬ ЯЩИКИ</button><button onclick="sendAction('admin',{raidTime:'add'})" style="${SB("#1a3a22", "#7fc97f88")}">+5 МИНУТ</button><button onclick="sendAction('admin',{raidTime:'end'})" style="${SB("#4a1610", "#ff5a4a88")}">ЗАКРЫТЬ ЗОНУ</button><button onclick="sendAction('admin',{exits:${!!ctx.place?.state?.adminExitsShut}})" style="${SB(ctx.place?.state?.adminExitsShut ? "#4a1610" : "#1f1a14", "#ffb07a88")};grid-column:span 2">${ctx.place?.state?.adminExitsShut ? "ОТКРЫТЬ ЭВАКУАЦИЮ" : "ЗАКРЫТЬ ЭВАКУАЦИЮ"}</button></div>` : "")
    + (owner ? `<button onclick="sendAction('admin',{savi:true})" style="${SB("#3a1430", "#ff8ad8")};width:100%;margin-top:8px;font-size:13px;padding:9px">ПОДАРОК САВИ${s.saviGifts ? ` ×${s.saviGifts}` : ""}</button>` : "")
    + H("НА ЭТОЙ КАРТЕ") + `<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px"><button onclick="sendAction('admin',{moon:true})" style="${SB("#1f2a3a", "#7fb0e088")}">ЛУНА 1 МИН</button><button onclick="sendAction('admin',{slow:true})" style="${SB("#1f2a3a", "#7fb0e088")}">ЗАМЕДЛЕНИЕ</button><button onclick="sendAction('admin',{siren:true})" style="${SB("#3a1610", "#ff5a4a88")}">СИРЕНА</button><button onclick="sendAction('admin',{rad:true})" style="${SB("#2a3a10", "#c8ff5a88")}">РАДИАЦИЯ 1 МИН</button><button onclick="sendAction('admin',{fw:true})" style="${SB("#2a2410", "#ffd27a88")}"${pid === "lobby" ? "" : " disabled"}>САЛЮТ</button></div>`
    + (pid === "lobby" ? H("МЕТРО") + `<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px"><button onclick="sendAction('admin',{trainGo:true})" style="${SB("#10203a", "#7fb0e0")};grid-column:span 2">ПОЕЗД ОТПРАВИТЬ СЕЙЧАС</button><button onclick="sendAction('admin',{trains:${!!ctx.place?.state?.adminTrainsStop}})" style="${SB(ctx.place?.state?.adminTrainsStop ? "#4a1610" : "#1f1a14", "#ffb07a88")}">${ctx.place?.state?.adminTrainsStop ? "ПУСТИТЬ ПОЕЗДА" : "ОСТАНОВИТЬ ПОЕЗДА"}</button><button onclick="sendAction('admin',{dark:true})" style="${SB("#0e0e12", "#8888aa88")}">БЛЭКАУТ 1 МИН</button></div>` : "")
;
  const glob = (owner ? miniAdmin(ctx, H, SB) : "") + H("НА ОБСЛУЖИВАНИИ") + `<div style="font-size:10px;opacity:.55">закрытую карту поезда не возят, в бункере её нет. админам можно</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px">${Object.keys(MAPS).filter((k) => MAPS[k]?.ready && !MAPS[k]?.hidden).map((k) => { const on = !!ctx.world.state?.adminClosed?.[k]; return `<button onclick='sendAction("admin",{close:{k:"${escA(k)}",on:${!on}}})' style="${SB(on ? "#4a1610" : "#1f1a14", on ? "#ff5a4a" : "#c8b08a55")};font-size:9px">${escA(MAPS[k].name ?? k)}${on ? " ЗАКРЫТА" : ""}</button>`; }).join("")}</div>`
    + H("БУСТЫ ДЛЯ ВСЕХ") + (() => { const AB = ctx.world.state?.adminBoost, on = AB && Date.now() < (AB.until ?? 0); return `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:4px">${[["xp", 30, "ОПЫТ ×2 30М"], ["xp", 120, "ОПЫТ ×2 2Ч"], ["loot", 30, "ЛУТ ×2 30М"], ["loot", 120, "ЛУТ ×2 2Ч"]].map(([k, n, l]) => `<button onclick="sendAction('admin',{boost:{k:'${k}',mins:${n}}})" style="${SB(on && AB[k] ? "#5a4a10" : "#1f1a14", "#ffd27a88")};font-size:10px">${l}</button>`).join("")}<button onclick="sendAction('admin',{boost:{off:true}})" style="${SB("#1f1a14", "#c8b08a55")};font-size:10px;grid-column:span 2">ВЫКЛ</button></div>${on ? `<div style="font-size:10px;color:#ffd27a;margin-top:2px">${AB.xp ? "опыт ×2 " : ""}${AB.loot ? "лут ×2 " : ""}ещё ${Math.ceil((AB.until - Date.now()) / 60000)} мин</div>` : ""}`; })()
    + H("ЛИМИТ ИГРОКОВ НА КАРТУ") + `<div style="font-size:10px;opacity:.55">сколько сядет в поезд на эту карту</div><div style="display:flex;gap:4px;margin-top:4px"><select id="adm-cap-k" onkeydown="event.stopPropagation()" style="pointer-events:auto;flex:1;min-width:0;background:#1a1712;border:1px solid #c8b08a55;color:#f3ead8;font-size:10px">${Object.keys(MAPS).filter((k) => MAPS[k]?.ready && !MAPS[k]?.hidden && !MAPS[k]?.raid).map((k) => `<option value="${escA(k)}">${escA(MAPS[k].name ?? k)}${ctx.world.state?.adminCap?.[k] ? ": " + ctx.world.state.adminCap[k] : ""}</option>`).join("")}</select>${[2, 4, 6].map((n) => `<button onclick="sendAction('admin',{cap:{k:document.getElementById('adm-cap-k').value,n:${n}}})" style="${SB("#1f1a14", "#c8b08a55")}">${n}</button>`).join("")}<button onclick="sendAction('admin',{cap:{k:document.getElementById('adm-cap-k').value,n:0}})" style="${SB("#1f1a14", "#c8b08a55")}">∞</button></div>`
    + H("ВСЕМ ИГРОКАМ") + `<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px"><button onclick="sendAction('admin',{giftAll:{n:${AMT}}})" style="${SB("#2a2410", "#ffd27a")}">ПОДАРОК ВСЕМ</button><button onclick="sendAction('admin',{allMetro:true})" style="${SB("#3a2a10", "#ffb07a88")}">ВСЕ В МЕТРО</button></div><div style="font-size:10px;opacity:.55;margin-top:2px">подарок: сумма из поля ДЕНЬГИ</div>`
    + H("РЫНОК") + (() => { const AM = ctx.world.state?.adminMarket ?? {}, sale = Date.now() < (AM.saleUntil ?? 0), lock = Date.now() < (AM.lockUntil ?? 0); return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px"><button onclick="sendAction('admin',{market:'sale'})" style="${SB(sale ? "#3a4a10" : "#1f1a14", sale ? "#b8f07a" : "#c8b08a55")}">${sale ? "РАСПРОДАЖА ИДЁТ" : "−50% НА ЧАС"}</button><button onclick="sendAction('admin',{market:'lock'})" style="${SB(lock ? "#4a1610" : "#1f1a14", lock ? "#ff5a4a" : "#c8b08a55")}">${lock ? "ОТКРЫТЬ РЫНОК" : "ЗАМОРОЗИТЬ 30 МИН"}</button></div>`; })()
    + H("ГОЛОСОМ ВСЕМ") + `<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px">${ANN_L.map((l, i) => `<button onclick="sendAction('admin',{annVoice:${i}})" style="${SB("#2a1a10", "#ffb07a88")};font-size:9px">${l}</button>`).join("")}</div>`
    + H("ОХОТА НА МЕНЯ") + `<button onclick="sendAction('admin',{huntMe:500000})" style="${SB("#4a1610", "#ffd27a")};width:100%;margin-top:4px">МЕТКА НА МНЕ, 500 000 ЗА МОЮ ГОЛОВУ</button>`
    + H("ФПС ИГРОКОВ") + `<button onclick="sendAction('admin',{perf:true})" style="${SB("#10203a", "#7fb0e0")};width:100%;margin-top:4px">СОБРАТЬ ФПС У ВСЕХ</button><div style="font-size:11px;line-height:1.5;margin-top:3px">${(ctx.world.players ?? []).filter((p) => p.state?.perf && p.state.perf.at >= (s.adminPerfAsk ?? 0)).map((p) => `${escA(p.displayName ?? "игрок")}: <b style="color:${p.state.perf.fps >= 45 ? "#7fc97f" : p.state.perf.fps >= 25 ? "#ffd27a" : "#ff6a5a"}">${p.state.perf.fps} к/с</b>`).join("<br>") || (s.adminPerfAsk ? "ждём ответы…" : "")}</div>`
    + H("ОБЪЯВЛЕНИЕ ВСЕМ") + `<div style="display:flex;gap:4px;margin-top:4px"><input id="adm-ann" maxlength="120" placeholder="свой текст…" onkeydown="event.stopPropagation()" style="pointer-events:auto;flex:1;min-width:0;background:#1a1712;border:1px solid #c8b08a55;color:#f3ead8;font-family:inherit;font-size:13px;padding:6px 8px;outline:none"><button onclick="var e=document.getElementById('adm-ann');if(e&&e.value.trim()){sendAction('admin',{annText:e.value});e.value=''}" style="${SB("#4a1610", "#ff5a4a")}">ОБЪЯВИТЬ</button></div><div style="font-size:10px;opacity:.55;margin:2px 0">в общий чат и плашкой у всех</div>` + `<div style="font-size:10px;opacity:.55;margin-top:4px">по таймеру: строка и интервал</div><div style="display:flex;gap:4px;margin-top:2px"><select id="adm-ae-i" onkeydown="event.stopPropagation()" style="pointer-events:auto;flex:1;min-width:0;background:#1a1712;border:1px solid #c8b08a55;color:#f3ead8;font-size:10px">${ANN.map((a, i) => `<option value="${i}">${a}</option>`).join("")}</select>${[5, 15, 30].map((n) => `<button onclick="sendAction('admin',{annEvery:{i:+document.getElementById('adm-ae-i').value,mins:${n}}})" style="${SB(ctx.world.state?.adminAnnEvery?.mins === n ? "#5a4a10" : "#1f1a14", "#ffd27a88")}">${n} МИН</button>`).join("")}<button onclick="sendAction('admin',{annEvery:{mins:0}})" style="${SB("#1f1a14", "#c8b08a55")}">ВЫКЛ</button></div>${ctx.world.state?.adminAnnEvery ? `<div style="font-size:10px;color:#ffd27a;margin-top:2px">сейчас: каждые ${ctx.world.state.adminAnnEvery.mins} мин: ${escA(ANN[ctx.world.state.adminAnnEvery.i] ?? "")}</div>` : ""}<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px">${ANN.map((a, i) => `<button onclick="sendAction('admin',{ann:${i}})" style="${SB("#2a0e0a", "#ff5a4a88")};font-size:9px">${a}</button>`).join("")}</div>`;
  const st = s.adminStats ?? {}, tab2 = s.adminTab2;
  const info = H("СВОДКА", "#7fb0e0") + `<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px"><button onclick="sendAction('admin',{stats:true})" style="${SB(tab2 === "stats" ? "#1f2a3a" : "#1f1a14", "#7fb0e088")}">СТАТИСТИКА</button><button onclick="sendAction('admin',{killLog:true})" style="${SB(tab2 === "kills" ? "#3a1610" : "#1f1a14", "#ff8a5a88")}">УБИЙСТВА ЗА ЧАС</button></div>${owner ? `<button onclick="sendAction('admin',{visitLog:true})" style="${SB(tab2 === "visits" ? "#1a2e1a" : "#1f1a14", "#8fd88f88")};width:100%;margin-top:4px">КТО ЗАХОДИЛ</button>` : ""}`
    + (tab2 === "stats" ? `<div style="font-size:11px;line-height:1.5;margin-top:4px">онлайн по всем комнатам: <b>${st.online ?? "—"}</b><br>рейдов сегодня: <b>${st.raids ?? "…"}</b>, рейдеров: <b>${st.raiders ?? "…"}</b><br>убийств сегодня: <b>${st.kills ?? "…"}</b><div style="opacity:.6;margin-top:4px">БОГАЧИ В КОМНАТЕ</div>${(st.rich ?? []).map((x) => `${escA(x.n)} <b style="color:#ffd27a">${x.c.toLocaleString("ru")}</b>`).join("<br>") || "—"}<div style="opacity:.6;margin-top:4px">ТОП ПО УБИЙСТВАМ</div>${(st.top ?? []).map((x) => `${escA(x.n ?? "")} <b>${x.k}</b>`).join("<br>") || "—"}</div>` : "")
    + (tab2 === "visits" && owner ? `<div style="font-size:10px;line-height:1.4;margin-top:4px;max-height:220px;overflow:auto">${(s.adminVisits ?? []).map((x) => `<span style="opacity:.5">${escA(String(x.at ?? "").slice(5, 16).replace("T", " "))}</span> <b style="color:#8fd88f">${escA(x.n ?? "")}</b> <span style="opacity:.7">${escA(x.d ?? "")}</span>`).join("<br>") || "пока никого"}</div>` : "")
    + (tab2 === "kills" ? `<div style="font-size:10px;line-height:1.4;margin-top:4px">${(s.adminKills ?? []).map((x) => `<span style="opacity:.5">${escA(String(x.at ?? "").slice(11, 16))}</span> <b style="color:#ff8a5a">${escA(x.k ?? "")}</b> → ${escA(x.v ?? "")} <span style="opacity:.5">${escA(x.w ?? "")}, ${escA(String(x.p ?? "").split("-").slice(0, 2).join("-"))}</span>`).join("<br>") || "за час никого"}</div>` : "");
  const log = (s.adminLog ?? []).length ? H("ЖУРНАЛ АДМИНОВ", "#d08aff") + (s.adminLog ?? []).map((x) => `<div style="font-size:10px;padding:3px 0;border-top:1px solid #c8b08a1a;line-height:1.3"><span style="opacity:.5">${escA(String(x.at ?? "").slice(5, 16).replace("T", " "))}</span> <b style="color:#ffd27a">${escA(x.b ?? "")}</b> ${escA(x.a ?? "")}${x.t ? ` → <b>${escA(x.t)}</b>` : ""}</div>`).join("") : H("ЖУРНАЛ АДМИНОВ", "#d08aff") + `<div style="font-size:11px;opacity:.55;padding:4px 0">пока пусто</div>`;
  const PG = ["me", "players", "map", "world"].includes(s.adminPage) ? s.adminPage : "me";
  const pgB = (k, l) => `<button onclick="sendAction('admin',{page:'${k}'})" style="${SB(PG === k ? "#5a4a10" : "#1f1a14", PG === k ? "#ffd27a" : "#c8b08a55")};flex:1;font-size:11px;padding:9px 2px;letter-spacing:1px">${l}</button>`;
  const tabs = `<div style="display:flex;gap:3px;margin-bottom:6px;position:sticky;top:-10px;background:#120e0a;padding:4px 0;z-index:1">${pgB("me", "Я")}${pgB("players", "ИГРОКИ " + ps.length)}${pgB("map", "КАРТА")}${pgB("world", "МИР")}</div>`;
  const pgMe = (owner ? `<button onclick="sendAction('admin',{pose:'on'})" style="${SB("#3a1430", "#ff8ad8")};width:100%;margin-bottom:6px;font-size:13px;padding:9px">РЕЖИМ ПОЗЫ</button>` : "") + `${H("ГЛАЗА АДМИНА")}<div style="display:flex;gap:4px;margin:4px 0">${tog("heat", !!s.adminHeat, "КАРТА СМЕРТЕЙ")}${tog("trails", !!s.adminTrails, "СЛЕДЫ ИГРОКОВ")}</div><div style="display:flex;gap:4px;margin-bottom:4px">${tog("drone", !!s.adminDrone, "КАМЕРА-ДРОН")}${s.adminDrone ? `<button onclick="sendAction('admin',{droneH:10})" style="${SB("#1f2a3a", "#7fb0e088")}">ВЫШЕ</button><button onclick="sendAction('admin',{droneH:-10})" style="${SB("#1f2a3a", "#7fb0e088")}">НИЖЕ</button>` : ""}</div>${H("ЗАКЛАДКИ ТЕЛЕПОРТА")}<div style="display:flex;flex-wrap:wrap;gap:4px;margin:4px 0">${(s.adminBm ?? []).map((b, i) => `<span style="display:inline-flex"><button onclick="sendAction('admin',{bm:{go:${i}}})" style="${SB("#10203a", "#7fb0e088")}">${escA(b.n)}</button><button onclick="sendAction('admin',{bm:{del:${i}}})" style="${SB("#2a1410", "#ff5a4a55")};padding:6px 5px">✕</button></span>`).join("")}<button onclick="sendAction('admin',{bm:'save'})" style="${SB("#1a3a22", "#7fc97f")}">+ ЗАПОМНИТЬ ТОЧКУ</button></div><div style="display:flex;gap:4px;margin-bottom:4px">${tog("quiet", !!s.adminQuiet, "ТИХИЕ ШАГИ")}${tog("fastRel", !!s.adminFastRel, "БЫСТРАЯ ПЕРЕЗАРЯДКА")}</div><div style="display:flex;gap:4px;margin-bottom:4px">${tog("noRecoil", !!s.adminNoRecoil, "БЕЗ ОТДАЧИ")}<button onclick="sendAction('admin',{shield:true})" style="${SB(Date.now() < (s.adminShield ?? 0) ? "#1a3a4a" : "#1f2a3a", "#7fd8ff")};flex:1;font-size:10px">ЩИТ-КУПОЛ 30 С</button></div><div style="display:flex;gap:4px;margin-bottom:4px">${tog("god", !!s.adminGod, "БЕССМЕРТИЕ")}${tog("fly", !!s.flying, "ПОЛЁТ")}</div><div style="display:flex;gap:4px;margin-bottom:4px">${tog("invis", !!s.adminInvis, "НЕВИДИМКА")}${tog("ammo", !!s.adminAmmo, "ПАТРОНЫ ∞")}</div><div style="display:flex;gap:4px;margin-bottom:4px">${tog("nv", !!s.adminNV, "НОЧНОЕ ЗРЕНИЕ")}<button onclick="sendAction('admin',{heavy:'${escA(player.userId)}'})" style="${SB("#1f2a1a", "#9fd07f88")};flex:1;font-size:10px">ШТУРМОВИК 10 МИН</button></div><div style="display:flex;gap:4px;margin-bottom:4px">${[[1.6, "ВЕЛИКАН"], [0.5, "КРОШКА"], [1, "РОСТ 1"]].map(([v, l]) => `<button onclick="sendAction('admin',{size:{u:'${escA(player.userId)}',v:${v}}})" style="${SB((s.adminSize ?? 1) === v ? "#5a4a10" : "#1f1a14", (s.adminSize ?? 1) === v ? "#ffd27a" : "#c8b08a55")};flex:1;font-size:10px;padding:8px 2px">${l}</button>`).join("")}<button onclick="sendAction('admin',{dmg:'${escA(player.userId)}'})" style="${SB(Date.now() < (s.adminDmg ?? 0) ? "#5a4a10" : "#1f1a14", "#ff8a5a88")};flex:1;font-size:10px;padding:8px 2px">УРОН ×2</button></div><div style="display:flex;gap:4px;margin-bottom:4px">${[1, 2, 3].map((k) => `<button onclick="sendAction('admin',{speed:${k}})" style="${SB((s.adminSpeed || 1) === k ? "#5a4a10" : "#1f1a14", (s.adminSpeed || 1) === k ? "#ffd27a" : "#c8b08a55")};flex:1;font-size:11px;padding:8px 4px">СКОРОСТЬ ×${k}</button>`).join("")}</div>${H("КУДА СМОТРЮ")}<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:4px">${[["bolt", "МОЛНИЯ", "#2a2a3a"], ["tp", "ТЕЛЕПОРТ", "#1f2a3a"], ["decoy", "ДВОЙНИК", "#2a1a3a"], ["wall", "НЕВИД. СТЕНА", "#1f1a14"], ["box", "ЯЩИК", "#2a2410"], ["clear", "УБРАТЬ ВСЁ", "#3a1610"]].map(([k, l, c]) => `<button onclick="sendAction('admin',{look:'${k}'})" style="${SB(c, "#c8b08a55")};font-size:10px;padding:8px 2px">${l}</button>`).join("")}</div><div style="font-size:10px;opacity:.55;margin-top:2px">наведи прицел и жми, панель не закрывай</div>${money}`;
  const MF = s.adminMedalFor, mfP = MF ? (ctx.world.players ?? []).find((p) => p.userId === MF) : null, mfSet = mfP?.state?.medalSet ?? {};
  const medalPick = !owner ? "" : `<div style="display:flex;gap:4px;margin-top:6px"><button onclick="sendAction('admin',{medal:${MF === player.userId ? "null" : `'${escA(player.userId)}'`}})" style="${SB(MF === player.userId ? "#5a4a10" : "#2a2410", "#ffd27a")};flex:1">МЕДАЛЬ СЕБЕ</button></div>` + (mfP ? `<div style="border:1px solid #ffd27a88;background:#0d0b08;padding:6px;margin-top:6px"><div style="display:flex;align-items:center"><div style="flex:1;font-size:12px;font-weight:900;color:#ffd27a">МЕДАЛЬ → ${escA(mfP.displayName ?? "игрок")}</div><button onclick="sendAction('admin',{medal:null})" style="${SB("#3a1610", "#ff5a4a")}">✕</button></div><div style="font-size:9px;opacity:.6;margin:2px 0 4px">тыкни медаль, чтобы выдать. у кого есть: ×N и ЗАБРАТЬ</div><div style="display:flex;flex-wrap:wrap;gap:3px">${MEDAL_CATS.map((c) => `<button onclick="sendAction('admin',{medalCat:'${c}'})" style="${SB((s.adminMedalCat ?? "ГЛАВНАЯ") === c ? "#5a4a10" : "#1f1a14", (s.adminMedalCat ?? "ГЛАВНАЯ") === c ? "#ffd27a" : "#c8b08a55")};font-size:9px;padding:4px 5px">${c}</button>`).join("")}</div><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;margin-top:4px">${MEDALS.filter((m) => m.cat === (s.adminMedalCat ?? "ГЛАВНАЯ")).map((m) => `<div style="display:flex;flex-direction:column;gap:1px;min-width:0">${medalCell(m, Math.max(1, mfSet[m.id] ?? 0), (mfSet[m.id] ?? 0) > 0, `sendAction('admin',{medalGive:{u:'${escA(MF)}',id:'${m.id}'}})`, 40)}${mfSet[m.id] ? `<button onclick="sendAction('admin',{medalTake:{u:'${escA(MF)}',id:'${m.id}'}})" style="${SB("#3a1610", "#ff8a5a88")};font-size:8px;padding:2px">ЗАБРАТЬ</button>` : ""}</div>`).join("")}</div></div>` : "");
  const pgPlayers = `${medalPick}<input id="adm-note" maxlength="200" placeholder="текст заметки, потом ЗАМЕТКА ⇐ у игрока" onkeydown="event.stopPropagation()" style="pointer-events:auto;width:100%;box-sizing:border-box;margin-bottom:6px;background:#1a1712;border:1px solid #c8b08a55;color:#f3ead8;font-family:inherit;font-size:12px;padding:6px 8px;outline:none"><div style="font-size:12px;font-weight:800;letter-spacing:1px;color:#ffd27a">В КОМНАТЕ: ${ps.length}</div>${live.join("") || `<div style="font-size:12px;opacity:.6;padding:8px 0">кроме тебя никого</div>`}${off.length ? `<div style="font-size:12px;font-weight:800;letter-spacing:1px;color:#ff8a7a;margin-top:10px">ЗАБАНЕНЫ</div>` + off.join("") : ""}${offAdm.length ? H("АДМИНЫ НЕ В ИГРЕ", "#d08aff") + offAdm.join("") : ""}`;
  const pgMap = `<button onclick="sendAction('admin',{pullAll:true})" style="${SB("#1f2a3a", "#7fb0e0")};width:100%;margin-bottom:4px;font-size:11px;padding:8px">ВСЕХ НА КАРТЕ КО МНЕ</button>${H("СОБЫТИЯ НА КАРТЕ")}<div style="font-size:10px;opacity:.55">дым, авиаудар и мина падают под прицел</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:4px"><button onclick="sendAction('admin',{lootBox:true})" style="${SB("#2a2410", "#ffd27a88")};font-size:9px;padding:8px 2px">ЯЩИК ЛУТА (РЕЙД)</button><button onclick="sendAction('admin',{truce:true})" style="${SB("#10203a", "#bfe8ff")};font-size:9px;padding:8px 2px">ПЕРЕМИРИЕ 12 М</button><button onclick="sendAction('admin',{truce:'off'})" style="${SB("#1f1a14", "#c8b08a55")};font-size:9px;padding:8px 2px">СНЯТЬ ПЕРЕМИРИЕ</button><button onclick="sendAction('admin',{chest:true})" style="${SB("#3a2e0e", "#f2b81c")};font-size:9px;padding:8px 2px">СУНДУК (МЕТРО)</button><button onclick="sendAction('admin',{npc:'turret'})" style="${SB("#2a1a10", "#ffb07a88")};font-size:9px;padding:8px 2px">ТУРЕЛЬ (СОЛО)</button><button onclick="sendAction('admin',{npc:'zombies'})" style="${SB("#1a2a10", "#9fd07f88")};font-size:9px;padding:8px 2px">ЗОМБИ (СОЛО)</button></div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:4px 0">${[["quake", "ЗЕМЛЕТРЯС.", "#3a2a10", "#ffb07a88"], ["smoke", "ДЫМ", "#1f1a14", "#c8b08a88"], ["strike", "АВИАУДАР", "#4a1610", "#ff5a4a"], ["mine", "МИНА", "#2a2410", "#ffd27a88"], ["dark", "ТЬМА + ФОНАРИ", "#101a2a", "#7fb0e088"], ["coins", "МОНЕТЫ (МЕТРО)", "#3a2e0e", "#f2b81c"]].concat([]).map(([k, l, bg, bd]) => `<button onclick="sendAction('admin',{mapFx:'${k}'})" style="${SB(bg, bd)};font-size:9px;padding:8px 2px">${l}</button>`).join("")}</div>${world}${H("МАТЧИ СЕЙЧАС")}${matches || `<div style="font-size:12px;opacity:.6;padding:6px 0">никто не играет</div>`}<div style="border-top:1px solid #c8b08a22;margin:8px 0 4px"></div>${cz}`;
  const pgWorld = `${glob}${info}${log}`;
  return btn + `<div style="pointer-events:auto;position:absolute;top:118px;left:50%;transform:translateX(-50%);z-index:60;width:min(320px,86vw);max-height:60vh;overflow:auto;background:#120e0af0;border:1px solid #c8b08a55;color:#f3ead8;padding:10px 12px;font-family:inherit"><div style="display:flex;gap:4px;margin-bottom:4px"><button onclick="sendAction('admin',{undo:true})" style="${SB("#2a1a3a", "#d08aff")};flex:1;font-size:11px;padding:8px 4px">↶ ОТМЕНИТЬ${(s.adminUndo ?? []).length ? " " + s.adminUndo.length : ""}</button>${s.adminWatch ? `<button onclick="sendAction('admin',{watch:null})" style="${SB("#1f2a3a", "#7fb0e0")};flex:1;font-size:11px">ХВАТИТ СЛЕДИТЬ</button>` : ""}<button onclick="sendAction('admin',{dummy:true})" style="${SB("#1f1a14", "#c8b08a55")};flex:1;font-size:10px">МАНЕКЕН</button></div>${tabs}${amsg}${PG === "me" ? pgMe : PG === "players" ? pgPlayers : PG === "map" ? pgMap : pgWorld}</div>`;
}
// АДАПТАЦИЯ (creator 2026-12-02 «под все устройства»): one scale for the whole HUD by the screen it lands on; the tablet at ~1270×580 stays 1:1
const FIT = `<style>#cf-fit{position:fixed;inset:0;pointer-events:none;contain:layout}
@media (max-height:500px){#cf-fit{zoom:.8}}
@media (max-height:400px){#cf-fit{zoom:.68}}
@media (max-height:300px){#cf-fit{zoom:.56}}
@media (max-width:560px) and (orientation:portrait){#cf-fit{zoom:.78}}
@media (max-width:400px) and (orientation:portrait){#cf-fit{zoom:.7}}
@media (max-width:820px) and (orientation:portrait){#cf-fit{right:calc((var(--spawn-chrome-reservation-right-inset, 50px) + 6px) * 1.45)}}
@media (min-width:1700px) and (min-height:850px){#cf-fit{zoom:1.2;right:auto;bottom:auto;width:83.334vw;height:83.334vh}}
@media (min-width:2300px) and (min-height:1200px){#cf-fit{zoom:1.5;right:auto;bottom:auto;width:66.667vw;height:66.667vh}}
@media (min-width:3200px) and (min-height:1700px){#cf-fit{zoom:2;right:auto;bottom:auto;width:50vw;height:50vh}}
#cf-fit button,#cf-fit [data-interactive]{touch-action:manipulation}
@media (pointer:coarse){#cf-fit button{min-height:28px}}
@media (max-width:820px) and (orientation:portrait){#cf-fit .cf-board{left:auto!important;right:10px;top:66px!important;transform:none!important;white-space:normal!important;max-width:min(44%,240px);box-sizing:border-box;padding:6px 10px!important}
#cf-fit .cf-adm{left:auto!important;right:10px;top:auto!important;bottom:44%;transform:none!important}
#cf-fit .cf-pet{top:58%!important;white-space:nowrap}}
@media (max-height:420px){#cf-fit .cf-pet{top:30%!important}}
@media (max-height:500px){#cf-fit{right:calc((var(--spawn-chrome-reservation-right-inset, 50px) + 6px) * 1.4)}}
@media (max-height:420px){#cf-fit .cf-ev{display:none}
#cf-fit .cf-r1,#cf-fit .cf-r2,#cf-fit .cf-r3,#cf-fit .cf-r4,#cf-fit .cf-r5{top:auto!important;bottom:10px}
#cf-fit .cf-r1{left:400px!important}#cf-fit .cf-r2{left:494px!important}#cf-fit .cf-r3{left:607px!important}#cf-fit .cf-r4{left:667px!important}#cf-fit .cf-r5{left:777px!important}}</style>`;
// ПРОЩЕ (creator 2026-12-05 «интерфейс и кнопки сделай упрощённым, всё же выглядят как творение ИИ»): one flat rule over every screen:
// no glow, no gradient, no soft shadow, near-square corners, calmer letter-spacing; buttons are flat plates with a 1px edge
const FLAT = `<style>
#cf-fit *{text-shadow:none!important}
#cf-fit [style*="box-shadow"]{box-shadow:none!important}
#cf-fit [style*="border-radius"]{border-radius:1px!important}
#cf-fit [style*="gradient("]:not(img){background-image:none!important;background-color:#16140fe8!important}
#cf-fit img[style*="drop-shadow"],#cf-fit svg[style*="drop-shadow"]{filter:none!important}
#cf-fit [style*="letter-spacing:3px"],#cf-fit [style*="letter-spacing:4px"],#cf-fit [style*="letter-spacing:5px"],#cf-fit [style*="letter-spacing:6px"]{letter-spacing:1px!important}
#cf-fit button{background-image:none!important;box-shadow:none!important;border-radius:1px!important;letter-spacing:.5px!important;font-weight:700!important}
#cf-fit button:active{filter:brightness(.8)}
</style>`;
import ZH_NUSA from "./lib/i18n/zh-nusa.js";
const ZN_RE = new RegExp("(?<![А-Яа-яЁё])(?:" + Object.keys(ZH_NUSA).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")(?![А-Яа-яЁё])", "g"); // whole words only: БР never bites into БРОНЯ
const zhNusa = (html) => html.replace(/>([^<>]*[А-Яа-яЁё][^<>]*)</g, (m, t) => ">" + t.replace(ZN_RE, (k) => ZH_NUSA[k] ?? k) + "<");
// creator 2026-12-08 «в админке китайский не применялся на карте нуса»: the admin panel and pose plate (between ADM marks) keep the player's own language in NUSA
const ADM_RE = /<!--ADM-->([\s\S]*?)<!--\/ADM-->/g, zhAll = (h) => zhNusa(trHtml(zhNusa(h), "zh"));
function nusaHtml(html, lang) { let out = "", last = 0; for (const m of html.matchAll(ADM_RE)) { out += zhAll(html.slice(last, m.index)) + trHtml(m[1], lang); last = m.index + m[0].length; } return out + zhAll(html.slice(last)); }
export default function render(ctx, player) { const nusa = player.state?.raid?.zone === "nusa"; /* НУСА: всё по-китайски, выбор языка не действует (creator 2026-12-07) */
  return FIT + FLAT + `<div id="cf-fit">` + (nusa ? nusaHtml(renderAll(ctx, player), player.state?.lang) : trHtml(renderAll(ctx, player), player.state?.lang)) + `</div>` + nametagLayer(ctx, player) + (nusa ? filmTag(ctx, player) : ""); }
// NAMETAGS (ui/nametag.js, named in world.config.yaml): the engine paints one plant over every
// body nearby; this shell paints its own HTML plant over registry actors instead — bot/NPC
// names above their heads, same file, same tag shape. Positions project from the player's
// feet/camera the shell already publishes every frame; an unprojectable tag drops out.
function nametagLayer(ctx, player) {
  try {
    const objs = ctx.place?.objects ?? {};
    const me = player.feetPosition ?? { x: 0, y: 0, z: 0 };
    const cam = ctx.view?.camera;
    if (!cam || typeof cam.project !== 'function') {
      // no projectable camera yet (first frames): still emit names at screen centre-bottom offsets
      let fallback = "";
      let i = 0;
      for (const rec of Object.values(objs)) {
        const name = rec?.state?.name ?? rec?.displayName;
        if (!name || rec.id === player.id) continue;
        const d = Math.hypot((rec.feetPosition?.x ?? 0) - me.x, (rec.feetPosition?.z ?? 0) - me.z);
        if (d > 80) continue;
        const tag = { id: rec.id, name: String(name), handle: null, face: rec.state?.face ?? null, said: null, named: true, earshot: d <= 25, talking: false, muted: false, mutual: !!rec.state?.mutual, dnd: false, agent: false, doing: rec.state?.doing ?? null, hot: false, party: false, guild: false, ring: null, opacity: 1, depth: Math.min(1, d / 80), distance: Math.round(d) };
        const html = nametagDefault?.(ctx, tag);
        if (html) fallback += `<div data-nametag="${rec.id}" style="position:fixed;left:${50 + (i++ % 5) * 6}%;top:32%;pointer-events:none;z-index:6">${html}</div>`;
      }
      return fallback;
    }
    let out = "";
    for (const rec of Object.values(objs)) {
      const name = rec?.state?.name ?? rec?.displayName;
      if (!name || rec.id === player.id) continue;
      const f = rec.feetPosition ?? {};
      const d = Math.hypot((f.x ?? 0) - me.x, (f.z ?? 0) - me.z);
      if (d > 80) continue;
      const v = { x: f.x ?? 0, y: (f.y ?? 0) + 2.1, z: f.z ?? 0 };
      // camera.project needs a Vector3-like with project(); THREE cameras accept plain via temp in shell — use the camera's own math if present
      let sx = 50, sy = 40;
      try {
        const p = cam.project ? cam.project(v) : null;
        if (p && isFinite(p.x) && isFinite(p.y)) { sx = (p.x * 0.5 + 0.5) * 100; sy = (-p.y * 0.5 + 0.5) * 100; }
      } catch (e) { continue; }
      if (sx < -10 || sx > 110 || sy < -10 || sy > 110) continue;
      const tag = { id: rec.id, name: String(name), handle: null, face: rec.state?.face ?? null, said: rec.state?.said ?? null, named: true, earshot: d <= 25, talking: !!rec.state?.talking, muted: false, mutual: !!rec.state?.mutual, dnd: false, agent: false, doing: rec.state?.doing ?? null, hot: false, party: false, guild: false, ring: null, opacity: 1, depth: Math.min(1, d / 80), distance: Math.round(d) };
      const html = nametagDefault?.(ctx, tag);
      if (html) out += `<div data-nametag="${rec.id}" style="position:fixed;left:${sx.toFixed(1)}%;top:${sy.toFixed(1)}%;transform:translate(-50%,-100%);pointer-events:none;z-index:6">${html}</div>`;
    }
    return out;
  } catch (e) { return ""; }
}
let nametagDefault = null;
import("../ui/nametag.js").then(m => { nametagDefault = m.default; }).catch(() => {});
// СЪЁМКА (2026-12-07, Savi's film of НУСА): an invisible tag the film's hands read; draws nothing
function filmTag(ctx, player) { try { const f = player.feetPosition ?? {}, j = ctx.place?.objects?.["nusa-jugg"], jf = j?.feetPosition, st = player.state ?? {}; const d = { x: +(f.x ?? 0).toFixed(1), y: +(f.y ?? 0).toFixed(1), z: +(f.z ?? 0).toFixed(1), cy: Math.round(player.camera?.rotation?.yaw ?? 0), cp: Math.round(player.camera?.rotation?.pitch ?? 0), hp: Math.round(st.hp ?? 0), dead: !!st.dead, down: !!st.downed, w: st.weapon ?? null, j: jf ? { x: +jf.x.toFixed(1), y: +jf.y.toFixed(1), z: +jf.z.toFixed(1), hp: Math.round(j.state?.hp ?? 0), dead: !!j.state?.dead } : null, near: st.nearLoot ?? null, uid: String(player.userId ?? "").slice(0, 12), adm: !!st.isAdmin, dx: st.dmgX ?? null, god: !!st.adminGod, q: ctx.quality ?? null, ex: ctx.place?.state?.juggExit ?? null }; return `<i id="filmtag" style="display:none" data-s='${JSON.stringify(d)}'></i>`; } catch (e) { return ""; } }
function renderAll(ctx, player) { if (player.state?.poseMode && isAdminPlayer(player)) return deemoji(SKIN + "<!--ADM-->" + posePanel(ctx, player) + "<!--/ADM-->"); /* РЕЖИМ ПОЗЫ: only the pose plate, every fight button gone */ { const s0 = player.state ?? {}, lob = String(ctx.place?.mintedFrom ?? ctx.place?.id ?? "") === "lobby"; if (lob && !s0.welcomed) return deemoji(SKIN + welcome(ctx, player)); if (lob && !s0.lang) return deemoji(SKIN + langHud(s0, true, true)); } /* НОВИЧОК (2026-12-08): «здарова» alone, then the language alone, then the HUD; no plate under them */ return deemoji(SKIN + renderHud(ctx, player) + medalsHud(player.state ?? {}, String(ctx.place?.id ?? "") === "lobby" && player.state?.menu === false) + langHud(player.state ?? {}, String(ctx.place?.id ?? "") === "lobby" && player.state?.menu === false, String(ctx.place?.id ?? "") === "lobby") + autoRunBadge(player.state ?? {}) + mrSplash(player.state ?? {}, ctx.now()) + mrLegendBanner(ctx, ctx.now()) + ((player.state?.adminNV && isAdminPlayer(player)) ? `<div style="position:fixed;inset:0;z-index:1;pointer-events:none;backdrop-filter:brightness(3.2) contrast(1.2) grayscale(1) sepia(1) hue-rotate(70deg) saturate(2.2);-webkit-backdrop-filter:brightness(3.2) contrast(1.2) grayscale(1) sepia(1) hue-rotate(70deg) saturate(2.2);box-shadow:inset 0 0 140px 40px #000c"></div>` : "") + "<!--ADM-->" + adminPanel(ctx, player) + "<!--/ADM-->" + annBanner(ctx) + miniInvite(ctx, player) + miniHud(ctx) + bountyBanner(ctx) + markHud(ctx, player) + launchBoard(ctx, player) + welcome(ctx, player) + devHere(ctx)); } // CONFLICT ZONE: the launch screen rides over everything
// the creator's diagnostic panel: FPS, frame, draws, triangles, objects, script time
function fpsPanel(ctx, at) {
  const V = ctx.view ?? {}, f = Math.round(V.fps ?? 0), col = f >= 50 ? "#7ee08a" : f >= 30 ? "#f0d36a" : "#ff7a6a"; // the creator's diagnostic panel (2026-11-29): this screen's own numbers, read once a second by the engine
    const n = (v, d = 1) => (v == null || !isFinite(v) ? "--" : Number(v).toFixed(d)), k = (v) => (v == null ? "--" : v >= 1e6 ? (v / 1e6).toFixed(2) + "M" : v >= 1e3 ? (v / 1e3).toFixed(1) + "k" : String(v));
    let objs = 0; try { objs = Object.keys(ctx.place?.objects ?? {}).length; } catch { objs = null; }
    const row = (a, b, c = "#e8dcc4") => `<div style="display:flex;justify-content:space-between;gap:10px"><span style="color:#b9a988">${a}</span><span style="color:${c}">${b}</span></div>`;
    return `<div style="position:absolute;${at};min-width:118px;background:#1a160fcc;border:1px solid #c8b08a55;font-size:10px;font-weight:800;letter-spacing:.5px;line-height:1.35;padding:3px 7px;font-variant-numeric:tabular-nums;font-family:monospace;pointer-events:none">
      ${row("FPS", f || "--", col)}${row("КАДР", f ? n(1000 / f) + " мс" : "--")}${row("CPU / GPU", n(V.cpuMs) + " / " + n(V.gpuMs))}${row("DRAW", k(V.drawCalls))}${row("ТРЕУГ.", k(V.triangles))}${row("ОБЪЕКТЫ", objs ?? "--")}${row("JS", n(V.scriptMs, 2) + " мс")}</div>`; 
}
function renderHud(ctx, player) {
  const P = ctx.place.state ?? {}, s = player.state ?? {}, now = ctx.now();
  if (s.director) return directorHud(ctx, P, now);
  if (String(ctx.place.mintedFrom ?? player.place ?? "") === "royale-hub") setNow(ctx.now(), ctx.world.date);
  if (String(ctx.place.mintedFrom ?? player.place ?? "") === "royale-hub") return mrHub(s.mrAsked ? { ...s, mrAsked: Object.fromEntries(Object.entries(s.mrAsked).filter(([, t]) => ctx.now() - t < 10000)) } : s, [...(ctx.place.players ?? [])].sort((a, b) => (b.party?.leader ? 1 : 0) - (a.party?.leader ? 1 : 0) || String(a.id).localeCompare(String(b.id))).slice(0, 4), (ctx.world.players ?? []).filter((p) => p && String(p.place ?? "") === "lobby").slice(0, 8)); // CONFLICT ZONE: the bunker is the menu
  if (s.menu !== false) return mainMenu(ctx, P, ctx.place.players?.length ?? 1, s) + `<div style="position:fixed;inset:0;pointer-events:none;z-index:5">${rankBadge(s, "bottom:12px;left:14px")}</div>`;
  if (String(ctx.place.mintedFrom ?? player.place ?? "") === "lobby") { // ЛОББИ: the metro, no fight HUD
    const n = ctx.place.players?.length ?? 1;
    if (s.mrMenu) return mrMenu(s); // CONFLICT ZONE: the mode's menu covers the metro
    let h = `<div style="position:fixed;inset:0;pointer-events:none;font-family:inherit;color:#f3ead8;text-shadow:0 1px 3px #000">`;
    h += lobbyBoard(ctx, player, s);
    h += ashenAd(player);
    if (!s.topOpen && !s.emoteMenu) { // СОБЫТИЯ CONFLICT ZONE (creator 2026-12-01 «в метро тоже плашку в углу, о событиях»): left column under НЕДЕЛЯ
      const wk = weekend(), c = wk.on ? "#4ade80" : "#7fb2ff", row = (ic, t, sub) => `<div style="display:flex;gap:6px;align-items:baseline;margin-top:2px;white-space:nowrap;overflow:hidden"><span style="width:14px">${ic}</span><span style="flex:1;overflow:hidden;text-overflow:ellipsis"><b style="font-size:11px">${t}</b> <span style="font-size:10px;color:#b8c2d4">${sub}</span></span></div>`;
      h += `<div class="cf-ev" style="pointer-events:none;position:absolute;left:14px;top:322px;width:min(230px,58vw);background:#0a1430e6;border:2px solid #c8a24a;border-radius:6px;padding:6px 9px;font-size:11px">
        <div style="font-size:10px;font-weight:900;letter-spacing:2px;color:#ffd27a">СОБЫТИЯ CONFLICT ZONE</div>
        <div style="margin-top:4px;padding:3px 5px;border-left:3px solid ${c};background:${c}18"><b style="color:${c};font-size:11px">ВЫХОДНЫЕ, УДАЧА ×2</b><div style="font-size:10px;color:#dfe6f0">${wk.on ? "идёт, ещё " : "до выходных "}<b>${span(wk.left)}</b></div><div style="font-size:9px;color:#b8c2d4">редкое падает вдвое чаще</div></div>
        ${row("", "РОБОТ-СКОРПИОН", "СЕВЕР-9, 1200 hp")}${row("", "ЗОЛОТОЕ ВООРУЖЕНИЕ", "билет со скорпиона")}${row("", "АИРДРОП", "в каждом рейде")}</div>`;
    }
    { // ЭМОЦИИ (creator's ask): the corner button, then a grid of every emote; only here in the metro
      { // ТАБЛИЦА НЕДЕЛИ: the week's top ten by kills, from the station's board
        const T = ctx.place.state?.top, rows = T?.rows ?? [];
        h += `<button class="cf-r4" onclick="sendAction('pick', { top: ${!s.topOpen} })" style="pointer-events:auto;touch-action:manipulation;position:absolute;left:14px;top:${s.emoteMenu ? 520 : 278}px;background:${s.topOpen ? "oklch(0.62 0.12 75 / 0.9)" : "#0a1430ee"};border:2px solid #c8a24a;color:#f3ead8;font-family:inherit;font-weight:800;font-size:13px;padding:6px 12px;border-radius:6px">НЕДЕЛЯ</button>`;
        if (s.topOpen && !s.emoteMenu) h += `<div style="pointer-events:auto;position:absolute;left:14px;top:320px;width:min(300px,60vw);background:#0d1a3aee;border:2px solid #c8a24a;border-radius:8px;padding:8px 10px;font-size:13px">
          <div style="font-size:11px;letter-spacing:3px;color:#ffd27a;margin-bottom:5px">ТОП НЕДЕЛИ ${T?.wk ?? ""}</div>
          ${rows.length ? rows.map((r, i) => `<div style="display:flex;gap:8px;padding:2px 0;${i < 3 ? "color:#ffd27a;font-weight:800" : "color:#f3ead8"}"><span style="width:18px;text-align:right">${i + 1}</span><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${String(r.name ?? "?").replace(/[<>&]/g, "")}</span><span title="убийства">☠ ${r.kills}</span><span title="победы" style="width:38px;text-align:right">★ ${r.wins}</span></div>`).join("") : `<div style="opacity:.7">за неделю пусто. отыграй бой, будешь первым</div>`}</div>`;
      }
      h += `<button class="cf-r2" id="lb-emo" onclick="sendAction('emote', { menu: ${!s.emoteMenu} })" style="pointer-events:auto;touch-action:manipulation;position:absolute;left:14px;top:236px;background:${s.emoteMenu ? "oklch(0.62 0.12 75 / 0.9)" : "#0a1430ee"};border:1px solid #9fb4e0aa;color:#f3ead8;font-family:inherit;font-size:13px;font-weight:800;letter-spacing:1px;padding:7px 12px">ЭМОЦИИ</button>`;
      if (s.emoteMenu) h += `<div style="pointer-events:auto;position:absolute;left:14px;top:278px;width:min(330px,60vw);max-height:calc(100vh - 300px);overflow:auto;display:grid;grid-template-columns:repeat(4,1fr);gap:5px;background:#0d1a3aee;border:2px solid #e8eef8;padding:7px">${EMOTES.map((e) => `<button onclick="sendAction('emote', { k: '${e.k}' })" style="touch-action:manipulation;background:${s.emote?.k === e.k ? "oklch(0.45 0.16 30 / 0.95)" : "#0a1430ee"};border:1px solid #9fb4e0aa;color:#f3ead8;font-family:inherit;padding:5px 2px;display:flex;flex-direction:column;align-items:center;gap:2px"><span style="font-size:22px;line-height:1">${e.icon}</span><span style="font-size:8px;font-weight:800;letter-spacing:.5px;white-space:nowrap">${e.name}</span></button>`).join("")}</div>`;
      if (s.emote) { const E = EMOTES.find((x) => x.k === s.emote.k); if (E) h += `<div style="position:absolute;left:50%;bottom:22vh;transform:translateX(-50%);background:#0d2a6bcc;border:1px solid #e8eef8;padding:4px 12px;font-size:12px;font-weight:800">${E.icon} ${E.name}. шагни, чтобы прервать</div>`; }
    }
    { // ТОЧКА (creator's ask): the centre dot aims at the board's buttons; over one it turns gold and says what it does
      const hk = s.boardHover, aa = s.aimAssist === false ? "ВЫКЛ" : s.aimAssist === "max" ? "999" : "ВКЛ";
      const NAME = { skins: "БОЙЦЫ", aim: `АИМ-ПОМОЩЬ: ${aa}`, pads: "КНОПКИ", keys: "КЛАВИШИ", range: "НА СТРЕЛЬБИЩЕ", load: "ЗАГРУЗКА", donat: "КОМПАНЬОНЫ ЗА ДОНАТ" };
      h += `<div style="position:absolute;left:50%;top:50%;width:${hk ? 12 : 6}px;height:${hk ? 12 : 6}px;transform:translate(-50%,-50%);border-radius:50%;background:${hk ? "#ffd27a" : "#f3ead8"};box-shadow:0 0 0 2px #000a${hk ? ",0 0 10px #ffb84a" : ""}"></div>`;
      if (hk) {
        h += `<div style="position:absolute;left:50%;top:calc(50% + 16px);transform:translateX(-50%);background:#0d2a6bdd;border:1px solid #e8eef8;padding:3px 10px;font-size:12px;font-weight:800;letter-spacing:1px;white-space:nowrap">${NAME[hk] ?? ""}<span class="lb-k" style="opacity:.7"> (ЛКМ / E)</span></div><style>@media (pointer:coarse){.lb-k{display:none}#lb-press{display:flex!important}#lb-knife{display:none!important}}</style>`;
        h += `<button id="lb-press" onpointerdown="padDown(event,'use')" onpointerup="padUp(event,'use')" onpointercancel="padUp(event,'use')" style="display:none;pointer-events:auto;touch-action:none;position:absolute;right:max(66px,9vw);bottom:calc(12vh + 86px);width:80px;height:80px;border-radius:50%;background:oklch(0.62 0.12 75 / 0.85);border:2px solid #ffd27a;color:#1a1206;font-weight:900;font-size:12px;align-items:center;justify-content:center;flex-direction:column;font-family:inherit"><span style="font-size:24px;line-height:1"></span>НАЖАТЬ</button>`;
      }
    }
    h += `<style>@media (max-width:560px),(max-width:820px) and (orientation:portrait){#lb-sign{left:auto!important;right:10px;transform:none!important}}</style><div id="lb-sign" style="position:absolute;top:10px;left:50%;transform:translateX(-50%);background:#0d2a6bdd;border:2px solid #e8eef8;border-radius:6px;padding:5px 18px;text-align:center"><div style="font-size:16px;font-weight:900;letter-spacing:3px">СТ. КОБАЛЬТОВАЯ</div><div style="font-size:11px;opacity:.85;letter-spacing:1px">ножи не режут. народу: ${n}</div></div>`;
    h += `<div class="tpad" style="display:none"></div><style>@media (pointer:coarse){#lb-jump{display:flex!important}}</style><button id="lb-jump" onpointerdown="padDown(event,'jump')" onpointerup="padUp(event,'jump')" onpointercancel="padUp(event,'jump')" style="display:none;pointer-events:auto;touch-action:none;position:absolute;right:max(70px,9vw);bottom:12vh;width:74px;height:74px;border-radius:50%;background:oklch(0.22 0.02 80 / 0.6);border:2px solid oklch(0.8 0.08 80 / 0.8);color:#f3ead8;font-weight:800;font-size:12px;align-items:center;justify-content:center;font-family:inherit">ПРЫЖОК</button>`;
    { // ПОСАДКА: a standing train shows where it goes and how long its doors stay open
      const T = P.trains ?? {}, f = player.feetPosition ?? player.position ?? { x: 0, z: 0 };
      for (const [id, z] of [["train", 7.6], ["train2", -7.6]]) {
        const t = T[id]; if (!t) continue;
        const map = MAPS[t.map]?.name ?? "КОМПАУНД", modeName = MODES[t.mode]?.name ?? "3 НА 3";
        const left = Math.ceil((t.until - now) / 1000), sz = Math.sign(z), at = Math.abs(f.x) < 27 && f.z * sz > 3.6 && f.z * sz < 6.2;
        if (t.phase === "in" && f.z * sz > 0) h += `<div class="cf-board" style="position:absolute;top:70px;left:50%;transform:translateX(-50%);background:#0d2a6bcc;border:1px solid #e8eef8;padding:6px 14px;font-size:13px;font-weight:800;letter-spacing:1px;white-space:nowrap">поезд на ${map}, ${modeName}</div>`;
        if (t.phase === "stand" && left > 0 && (at || f.z * sz > 0)) h += `<div class="cf-board" style="position:absolute;top:70px;left:50%;transform:translateX(-50%);background:${at ? "#1f5a2acc" : "#0d2a6bcc"};border:2px solid ${at ? "#7ee08a" : "#e8eef8"};padding:8px 18px;text-align:center;white-space:nowrap"><div style="font-size:15px;font-weight:900;letter-spacing:2px">НА ${map}, ${modeName}</div><div style="font-size:12px;margin-top:2px">${at ? `ты у дверей, отходим через ${left} с` : `встань к дверям, ${left} с`}</div>${(t.count ?? 0) > 0 ? `<div style="font-size:12px;margin-top:2px;color:${t.count > 1 ? "#7ee08a" : "#ffd27a"}">у дверей: ${t.count}, ${t.count > 1 ? "онлайн, без ботов" : "один, с ботами"}</div>` : ""}</div>`;
      }
    }
    h += rankBadge(s, "top:52px;left:14px") + dailyPanel(s, "top:106px;left:14px") + rankMoments(s, now);
    // НОЖ: the right thumb's big button in the metro (left click on a computer); hits given and taken
    // УБРАТЬ / ДОСТАТЬ: a small chip under the knife button (H on a computer); put away, the НОЖ button goes too
    h += `<button id="lb-holster" onpointerdown="padDown(event,'holster')" onpointerup="padUp(event,'holster')" onpointercancel="padUp(event,'holster')" style="pointer-events:auto;touch-action:none;position:absolute;right:max(66px,9vw);bottom:calc(12vh + 172px);width:80px;padding:6px 0;border-radius:14px;background:oklch(0.22 0.02 80 / 0.7);border:2px solid oklch(0.8 0.08 80 / 0.8);color:#f3ead8;font-weight:800;font-size:11px;font-family:inherit">${s.knifeOff ? "ДОСТАТЬ" : "УБРАТЬ"}</button>`;
    if (!s.knifeOff) h += `<style>@media (pointer:coarse){#lb-knife{display:flex!important}}</style><button id="lb-knife" onpointerdown="padDown(event,'fire')" onpointerup="padUp(event,'fire')" onpointercancel="padUp(event,'fire')" style="display:none;pointer-events:auto;touch-action:none;position:absolute;right:max(66px,9vw);bottom:calc(12vh + 86px);width:80px;height:80px;border-radius:50%;background:oklch(0.42 0.12 30 / 0.7);border:2px solid oklch(0.85 0.1 40);color:#f3ead8;font-weight:900;font-size:13px;align-items:center;justify-content:center;flex-direction:column;font-family:inherit"><span style="font-size:26px;line-height:1"></span>НОЖ</button>`;
    if (s.stabs || s.stabbed) h += `<div style="position:absolute;right:14px;top:60px;background:#1a160fcc;border:1px solid #c8b08a88;padding:4px 10px;font-size:12px;font-weight:800">пырнул: ${s.stabs ?? 0}, словил: ${s.stabbed ?? 0}</div>`;
    { const R = ctx.place.state?.tirRec; // ТИР
      if (s.tir) { const left = Math.max(0, Math.ceil((s.tir.until - ctx.now()) / 1000));
        h += `<div style="position:absolute;left:50%;top:50%;width:14px;height:14px;transform:translate(-50%,-50%);border:2px solid #ffd27a;border-radius:50%;pointer-events:none"></div><div style="position:absolute;left:50%;top:84px;transform:translateX(-50%);text-align:center;pointer-events:none;background:#0d1a3aee;border:2px solid #c8a24a;padding:5px 16px"><div style="font-size:11px;letter-spacing:3px;color:#ffd27a">ТИР, ${left} с</div><div style="font-size:26px;font-weight:900;color:#fff">${s.tir.n ?? 0}</div><div style="font-size:11px;opacity:.75">рекорд станции ${R?.n ?? 0}${R ? ", " + String(R.name).replace(/[<>&]/g, "") : ""}</div></div>`;
        h += `<button onpointerdown="padDown(event,'fire')" onpointerup="padUp(event,'fire')" onpointercancel="padUp(event,'fire')" style="pointer-events:auto;touch-action:none;position:absolute;right:max(80px,10vw);bottom:22%;width:92px;height:92px;border-radius:50%;background:oklch(0.45 0.16 30 / 0.75);border:2px solid oklch(0.85 0.12 40);color:#fff;font-family:inherit;font-weight:900;font-size:15px">ПЛИ</button>`;
      } else if (s.nearTir) h += `<button onpointerdown="padDown(event,'tir')" onpointerup="padUp(event,'tir')" onpointercancel="padUp(event,'tir')" style="pointer-events:auto;touch-action:none;position:absolute;left:50%;top:66%;transform:translateX(-50%);background:#0d1a3aee;border:2px solid #c8a24a;color:#ffd27a;font-family:inherit;font-weight:900;font-size:15px;padding:10px 18px;border-radius:10px">ТИР НА 30 СЕКУНД${s.tirLast ? `, прошлый ${s.tirLast.n}` : ""}${s.tirBest ? `, рекорд ${s.tirBest}` : ""}</button>`;
    }
    if (s.nearBench && !s.nearFox) h += `<button onpointerdown="padDown(event,'bench')" onpointerup="padUp(event,'bench')" onpointercancel="padUp(event,'bench')" style="pointer-events:auto;touch-action:none;position:absolute;left:50%;top:66%;transform:translateX(-50%);background:oklch(0.35 0.06 60 / 0.88);border:2px solid oklch(0.75 0.1 70);border-radius:22px;color:#fff;font-size:15px;font-weight:800;letter-spacing:1px;padding:10px 22px;font-family:inherit">СЕСТЬ</button>`;
    if (s.nearFox) h += `<button class="cf-pet" onpointerdown="padDown(event,'pet')" onpointerup="padUp(event,'pet')" onpointercancel="padUp(event,'pet')" style="pointer-events:auto;touch-action:none;position:absolute;left:50%;top:66%;transform:translateX(-50%);background:oklch(0.62 0.16 350 / 0.85);border:2px solid #ffd6e6;border-radius:22px;color:#fff;font-size:15px;font-weight:800;padding:10px 22px;font-family:inherit">ПОГЛАДИТЬ ЛИСУ</button>`;
    h += npcPanel(s);
    h += mrBooth(s); // CONFLICT ZONE: the window's button
    if (!s.hideFps) h += fpsPanel(ctx, "top:196px;right:56px");
    return h + `</div>`;
  }
  const me = s.team ?? "blue", them = me === "blue" ? "red" : "blue";
  const M = MODES[P.mode] ?? MODES.tdm3, bombMode = P.mode === "bomb";
  const wins = P.wins ?? { blue: 0, red: 0 }, tk = P.tickets ?? { blue: 20, red: 20 }, max = M.tickets ?? 20;
  const phase = P.phase ?? "waiting";
  const waitBanner = P.lonely ? `<div style="position:fixed;top:22%;left:50%;transform:translateX(-50%);pointer-events:none;background:#1a160f55;border:1px solid #c8b08a33;padding:5px 12px;text-align:center;color:#f3ead8;opacity:.7;font-family:inherit;text-shadow:0 1px 2px #000"><div style="font-size:12px;font-weight:900;letter-spacing:2px">ЖДЁМ СОПЕРНИКА</div><div style="font-size:9px;opacity:.75;margin-top:2px">пока разминка. зови друга через Invite</div></div>` : "";
  const bar = (n, c, flip) => `<div style="width:120px;height:6px;background:#0007;border:1px solid #fff3;${flip ? "transform:scaleX(-1)" : ""}"><div style="height:100%;width:${(n / max) * 100}%;background:${c}"></div></div>`;
  let h = `<style>.tpad{display:none}@media (pointer:coarse){.tpad{display:block}}</style><div style="position:fixed;inset:0;pointer-events:none;font-family:inherit;color:#f3ead8;text-shadow:0 1px 2px #000a">`;
  // ЛУЧШИЙ ИГРОК (creator, 2026-11-30): the show alone on screen: no buttons, no map, no HUD, only the name
  if (phase === "over" && P.mvp && now - P.mvp.at < 7000) return h + `<div style="position:absolute;left:50%;bottom:14%;transform:translateX(-50%);text-align:center;pointer-events:none"><div style="font-size:12px;letter-spacing:5px;color:#ffd27a">ЛУЧШИЙ В МАТЧЕ</div><div style="font-size:30px;font-weight:900;color:#fff;text-shadow:0 2px 10px #000">${String(P.mvp.name).replace(/[<>&]/g, "")}</div><div style="font-size:14px;color:#f3ead8;background:#000a;display:inline-block;padding:3px 12px;margin-top:4px">фрагов ${P.mvp.k}, в голову ${P.mvp.h}</div></div></div>`;
  h += win(s, "map", minimap(ctx, player, P, s, me));
  h += rankMoments(s, now);
  if ((ctx.place.mintedFrom ?? player.place ?? "").startsWith("range")) { // ДУЭЛЬ on the range: a button, and the clock + scores while it runs
    const d = P.duel, n = ctx.now();
    if (!d || d.phase === "done") h += `<button onpointerdown="sendAction('duel')" style="pointer-events:auto;touch-action:none;position:absolute;top:64px;left:50%;transform:translateX(-50%);background:#5a3a12dd;border:2px solid #ffd27a;color:#ffd27a;font-size:14px;font-weight:900;letter-spacing:2px;padding:8px 18px;font-family:inherit">ДУЭЛЬ НА 40 с${P.record ? `<div style="font-size:10px;letter-spacing:1px;margin-top:2px">рекорд: ${P.record.name}, ${P.record.score}</div>` : ""}</button>`;
    if (d) { const left = d.phase === "count" ? Math.ceil((d.at - n) / 1000) : d.phase === "live" ? Math.max(0, Math.ceil((d.until - n) / 1000)) : 0;
      const rows = Object.entries(d.score ?? {}).sort((x, y) => y[1] - x[1]).map(([id, v]) => `<span style="color:${id === player.id ? "#8fd0ff" : "#ffb08a"}">${d.names?.[id] ?? "Игрок"}: ${v}</span>`).join(" / ");
      const head = d.phase === "count" ? `<div style="font-size:48px;font-weight:900;color:#ffd27a">${left}</div>` : d.phase === "live" ? `<div style="font-size:26px;font-weight:900;${left <= 10 ? "color:#ff7a6a" : ""}">0:${String(left).padStart(2, "0")}</div>` : `<div style="font-size:20px;font-weight:900;color:#ffd27a">${d.winner ? "ПОБЕДА: " + d.winner : "НИЧЬЯ"}</div>${d.newRecord ? `<div style="font-size:14px;font-weight:900;color:#7ee08a">НОВЫЙ РЕКОРД</div>` : ""}`;
      h += `<div style="position:absolute;top:${!d || d.phase === "done" ? 120 : 64}px;left:50%;transform:translateX(-50%);background:#14110ccc;border:1px solid #c8b08a88;padding:6px 16px;text-align:center;font-size:14px;font-weight:800">${head}<div>${rows}</div></div>`; }
  }
  // top: rounds, and tickets (team fights) or the clock and the bomb (bomb rounds)
  const left = P.roundEndsAt ? Math.max(0, Math.ceil((P.roundEndsAt - now) / 1000)) : null, clock = left == null ? "" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  const side = (t) => (t === "red" ? "АТАКА" : "ЗАЩИТА");
  const _wScore = h.length;
  if (bombMode) h += `<div style="position:absolute;top:10px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:12px;background:#1a160fcc;padding:6px 14px;border:1px solid #c8b08a55">
    <div style="font-size:11px;color:${AL}">МЫ ${side(me)}</div>
    <div style="font-size:22px;font-weight:800;letter-spacing:2px">${wins[me]}<span style="opacity:.5"> : </span>${wins[them]}</div>
    <div style="font-size:11px;color:${EN}">${side(them)} ОНИ</div>
    <div style="font-size:18px;font-weight:800;min-width:52px;text-align:center;color:${P.bomb?.state === "planted" ? "#ff5a3a" : "#f3ead8"}">${P.bomb?.state === "planted" ? "" : ""}${clock}</div></div>
    <div style="position:absolute;top:58px;left:50%;transform:translateX(-50%);font-size:11px;opacity:.75;text-align:center">РАУНД ${Math.min(M.maxRounds ?? 99, (wins[me] ?? 0) + (wins[them] ?? 0) + (phase === "ending" || phase === "over" ? 0 : 1))} / ${M.maxRounds ?? "∞"}, ДО ${M.roundsToWin} ПОБЕД, ЗАКЛАДКА</div>`;
  else if (!s.raid) h += `<div style="position:absolute;top:10px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;background:#1a160fcc;padding:6px 12px;border:1px solid #c8b08a55">
    <div style="text-align:right"><div style="font-size:11px;color:${AL}">АЛЬФА ${tk[me]}</div>${bar(tk[me], AL, true)}</div>
    <div style="font-size:22px;font-weight:800;letter-spacing:2px">${wins[me]}<span style="opacity:.5"> : </span>${wins[them]}</div>
    <div><div style="font-size:11px;color:${EN}">${tk[them]} ПРОТИВНИК</div>${bar(tk[them], EN)}</div></div>
    <div style="position:absolute;top:64px;left:50%;transform:translateX(-50%);font-size:11px;opacity:.7">РАУНД ${P.round ?? 1}, ДО ${M.roundsToWin} ПОБЕД, ${M.name}</div>`;
  h = h.slice(0, _wScore) + win(s, "score", h.slice(_wScore));
  // the bomb: who has it, where it is, the plant / defuse bar and the hold button
  if (bombMode && P.bomb && phase === "live" && !s.dead) {
    const B = P.bomb, mp = MAPS[String(ctx.place?.mintedFrom ?? ctx.place?.id ?? "main").replace(/-solo$/, "")] ?? MAPS.main, pos = player.position;
    const mine = B.carrier === player.id, near = (a, r) => pos && a && Math.hypot(pos.x - a.x, pos.z - a.z) < r;
    const onSite = mine && Object.values(mp.sites).some((st) => near(st, st.r));
    const atBomb = B.state === "planted" && me === "blue" && near(B.at, 1.9);
    let msg = "";
    if (B.state === "carried") msg = mine ? (onSite ? "ТЫ НА ТОЧКЕ. ЗАЖМИ, ЧТОБЫ ПОСТАВИТЬ" : "БОМБА У ТЕБЯ. НЕСИ НА A ИЛИ B") : !B.carrier && B.at ? (me === "red" ? "БОМБУ ВЫРОНИЛИ, ПОДБЕРИ" : "БОМБА НА ЗЕМЛЕ") : me === "red" ? `БОМБА У ${B.carrierName ?? "СВОИХ"}, ПРИКРОЙ` : "ДЕРЖИМ A И B";
    else if (B.state === "planted") msg = me === "blue" ? (atBomb ? "ЗАЖМИ, ЧТОБЫ СНЯТЬ" : `БОМБА НА ТОЧКЕ ${B.site}, БЕГИ СНИМАТЬ`) : `БОМБА СТОИТ НА ${B.site}, ДЕРЖИ ТОЧКУ`;
    const prog = B.state === "planted" ? B.dprog : B.prog;
    h += `<div style="position:absolute;left:50%;top:84px;transform:translateX(-50%);text-align:center;font-size:13px;font-weight:800;letter-spacing:1px;color:${B.state === "planted" ? "#ff8a6a" : "#ffd27a"};background:#000a;padding:4px 12px">${msg}</div>`;
    if (prog > 0) h += `<div style="position:absolute;left:50%;top:60%;transform:translateX(-50%);width:240px;text-align:center"><div style="font-size:12px;letter-spacing:2px;margin-bottom:4px">${B.state === "planted" ? "РАЗМИНИРОВАНИЕ" : "ЗАКЛАДКА"}</div><div style="height:8px;background:#0009;border:1px solid #fff4"><div style="height:100%;width:${prog * 100}%;background:${B.state === "planted" ? AL : EN}"></div></div></div>`;
    if (onSite || atBomb) h += `<button onpointerdown="padDown(event,'use')" onpointerup="padUp(event,'use')" onpointercancel="padUp(event,'use')" onpointerleave="padUp(event,'use')" style="pointer-events:auto;touch-action:none;position:absolute;left:50%;top:68%;transform:translateX(-50%);background:${atBomb ? "oklch(0.5 0.13 240 / 0.9)" : "oklch(0.5 0.17 30 / 0.9)"};border:2px solid #f3ead8;border-radius:12px;color:#fff;font-family:inherit;font-weight:900;letter-spacing:2px;font-size:16px;padding:14px 26px;user-select:none;-webkit-user-select:none">${atBomb ? "РАЗМИНИРОВАТЬ" : "ЗАЛОЖИТЬ"} <span class="mm-key" style="opacity:.6;font-size:11px">(E)</span></button>`;
  }
  // the scope: black tube, the glass, a thin cross with mil dots
  if (s.scoped && !s.dead) h += `<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 50%, transparent 0, transparent 41vh, #000c 41.5vh, #000 43vh)"></div>
    <div style="position:absolute;left:50%;top:50%;width:84vh;height:84vh;transform:translate(-50%,-50%);border-radius:50%;box-shadow:inset 0 0 6vh #000a">
      <div style="position:absolute;left:0;right:0;top:50%;height:1px;background:#000"></div><div style="position:absolute;top:0;bottom:0;left:50%;width:1px;background:#000"></div>
      <div style="position:absolute;left:0;width:30%;top:50%;height:3px;margin-top:-1px;background:#000"></div><div style="position:absolute;right:0;width:30%;top:50%;height:3px;margin-top:-1px;background:#000"></div>
      <div style="position:absolute;bottom:0;height:30%;left:50%;width:3px;margin-left:-1px;background:#000"></div>
      ${[-3, -2, -1, 1, 2, 3].map((i) => `<div style="position:absolute;left:calc(50% + ${i * 4}vh - 2px);top:calc(50% - 2px);width:4px;height:4px;border-radius:50%;background:#000"></div><div style="position:absolute;top:calc(50% + ${i * 4}vh - 2px);left:calc(50% - 2px);width:4px;height:4px;border-radius:50%;background:#000"></div>`).join("")}
      <div style="position:absolute;left:50%;top:50%;width:3px;height:3px;margin:-1px;background:#e0302a;border-radius:50%"></div></div>`;
  // crosshair (hidden on the red dot), hitmarker
  if ((!s.ads || s.tpv) && !s.dead) { // over the shoulder the cross stays on aim too, tighter (creator 2026-11-30 «мушку верни в прицеливании винтовок»)
    const g = s.ads ? 4 : 7, l = s.ads ? 6 : 7;
    h += `<div style="position:absolute;left:50%;top:50%;width:0;height:0">
      ${[[0, -1], [0, 1], [-1, 0], [1, 0]].map(([x, y]) => `<div style="position:absolute;background:#f3ead8;box-shadow:0 0 2px #000;${x ? `width:${l}px;height:2px;top:-1px;left:${x > 0 ? g : -g - l}px` : `width:2px;height:${l}px;left:-1px;top:${y > 0 ? g : -g - l}px`}"></div>`).join("")}
      <div style="position:absolute;left:-1px;top:-1px;width:2px;height:2px;background:#f3ead8"></div></div>`;
  }
  const hm = now - (s.hm ?? -1e9) < 180, km = now - (s.km ?? -1e9) < 450;
  if (hm || km) {
    const c = km ? "#ff4a3a" : "#fff", r = km ? 14 : 10;
    h += `<div style="position:absolute;left:50%;top:50%;width:0;height:0">${[45, 135, 225, 315].map((a) => `<div style="position:absolute;width:${r}px;height:2px;background:${c};left:0;top:-1px;transform-origin:0 50%;transform:rotate(${a}deg) translateX(6px)"></div>`).join("")}</div>`;
  }
  // hurt direction
  if (s.hitFrom && now - (s.hitAt ?? -1e9) < 1200 && player.position) {
    const yaw = player.camera?.rotation?.yaw ?? 0, dx = s.hitFrom.x - player.position.x, dz = s.hitFrom.z - player.position.z;
    const world = Math.atan2(-dx, -dz) * 180 / Math.PI, rel = yaw - world, op = 1 - (now - s.hitAt) / 1200;
    h += `<div style="position:absolute;left:50%;top:50%;width:0;height:0;transform:rotate(${rel}deg)"><div style="position:absolute;left:-26px;top:-120px;width:52px;height:14px;border-radius:50% 50% 0 0;border-top:4px solid rgba(255,60,40,${op})"></div></div>`;
  }
  // ГОНКА ВООРУЖЕНИЙ: which rung you are on and what the next kill hands you
  if (P?.mode === "gungame" && !s.dead) {
    const L = MODES.gungame.ladder, i = Math.min(s.gg ?? 0, L.length - 1), nx = L[i + 1], pop = s.ggPop && now - s.ggPop.at < 1600;
    h += `<div style="position:absolute;top:58px;left:50%;transform:translateX(-50%);pointer-events:none;background:#15120ce8;border:1px solid #c8b08a88;padding:5px 14px;text-align:center;font-size:12px;letter-spacing:1px${pop ? ";outline:2px solid #ffd27a" : ""}">
      <div style="font-family:Russo,sans-serif;font-size:15px;color:#ffd27a">СТВОЛ ${i + 1} / ${L.length}: ${WNAME[L[i]] ?? L[i]}</div>
      <div style="display:flex;gap:3px;justify-content:center;margin:4px 0 2px">${L.map((_, j) => `<div style="width:14px;height:5px;background:${j < i ? "#9fd36a" : j === i ? "#ffd27a" : "#ffffff26"}"></div>`).join("")}</div>
      <div style="opacity:.8">${nx ? "следующий: " + (WNAME[nx] ?? nx) : "ПОСЛЕДНИЙ: один фраг до победы"}</div></div>`;
  }
  // health along the bottom edge, ammo beside it (creator's ask): under the stick on a tablet, ammo bottom-right on a computer
  const hp = Math.max(0, Math.round(s.hp ?? 100)), ar = Math.max(0, Math.round(s.armor ?? 0)), mag = s.mag ?? 30, res = s.reserve ?? 360, sn = s.weapon === "sniper" || s.weapon === "ksvk", cap = sn ? 5 : ({ pm: 8, glock: 17, saiga: 8, pkm: 100, obrez: 2, minigun: 300 }[s.weapon] ?? 30), WN = { m4: "M4A4", ak74: "АК-74М", mp5: "MP5", saiga: "САЙГА-12", pm: "ПМ", glock: "GLOCK 17", sniper: "СНАЙПЕРКА", pkm: "ПКМ", obrez: "ОБРЕЗ", ksvk: "АВП", val: "ВАЛ", bizon: "БИЗОН", svd: "СВД", mk14: "МК14", aps: "СТЕЧКИН", m249: "M249", mg3: "MG3", rpg7: "РПГ-7", minigun: "МИНИГАН", knife: "НОЖ", mortar: "МИНОМЁТ" };
  const low = hp < 35, hc = low ? "#ff5a44" : "#f3ead8", mc = mag === 0 ? "#ff5a44" : mag <= (sn ? 1 : Math.ceil(cap * 0.2)) ? "#ffb04a" : "#f3ead8";
  const plate = "background:linear-gradient(0deg,#120f0aee,#1a160fcc);border:1px solid #c8b08a55;border-bottom:none;box-shadow:0 -2px 10px #0006";
  // ВЗДРОГ: a hit shakes the health plate and drops a red "-N" over it for 0.8 s; the lost chunk glows white then fades (her ask-approved idea, 2026-11-29)
  const hk = now - (s.hitAt ?? -1e9), fresh = hk < 800 && (s.hitDmg ?? 0) > 0, k = fresh ? 1 - hk / 800 : 0;
  const shake = fresh ? `transform:translate(${(Math.sin(hk * 0.09) * 7 * k).toFixed(1)}px,${(Math.cos(hk * 0.13) * 2 * k).toFixed(1)}px);` : "";
  const lost = fresh ? Math.min(100, hp + s.hitDmg) : hp;
  const _wHp = h.length;
  if (fresh) h += `<div style="position:absolute;left:50%;transform:translateX(-50%);bottom:${30 + (1 - k) * 26}px;font-size:${18 + 8 * k}px;font-weight:900;color:rgba(255,80,60,${k.toFixed(2)});text-shadow:0 2px 3px #000">-${s.hitDmg}</div>`;
  // ХП (creator 2026-12-07 «стиль хп: серая полоска посередине снизу»): one long grey bar centred on the bottom edge, armour a thin line over it
  h += `<style>.hud-ammo{left:min(270px,24vw)}@media (pointer:fine){.hud-ammo{left:auto;right:18px}}${low && !s.dead ? "@keyframes hpbeat{50%{opacity:.55}}.hud-hpbar{animation:hpbeat .9s infinite}" : ""}</style>
  <div style="position:absolute;left:50%;bottom:8px;transform:translateX(-50%);${shake}width:min(620px,48vw);display:flex;flex-direction:column;gap:3px;pointer-events:none">
    ${ar ? `<div style="height:6px;background:#0007;width:100%"><div style="height:100%;width:${ar}%;background:#9fb4c4"></div></div>` : ""}
    <div class="hud-hpbar" style="position:relative;height:22px;background:#0000008c;border:1px solid #ffffff38;box-shadow:0 1px 4px #0008${fresh ? `,0 0 ${Math.round(14 * k)}px rgba(255,60,40,${(0.8 * k).toFixed(2)})` : ""}">
      ${fresh ? `<div style="position:absolute;left:0;top:0;bottom:0;width:${lost}%;background:rgba(255,255,255,${(0.85 * k).toFixed(2)})"></div>` : ""}
      <div style="position:absolute;left:0;top:0;bottom:0;width:${hp}%;background:${low ? "linear-gradient(180deg,#f0685a,#c23a2e)" : "linear-gradient(180deg,#e2e2e2,#a9a9a9)"};transition:width .15s"></div>
      <div class="hud-hp-n" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);font-size:16px;font-weight:900;color:#111;font-variant-numeric:tabular-nums;line-height:1">${hp}</div>
    </div></div>
  <div class="hud-ammo" style="position:absolute;bottom:0;${plate};padding:6px 12px 7px;min-width:150px;box-sizing:border-box">
    ${s.reloading ? `<div style="position:absolute;left:0;right:0;top:-20px;text-align:center;font-size:12px;font-weight:800;color:#ffd27a">ПЕРЕЗАРЯДКА…</div>` : mag === 0 ? `<div style="position:absolute;left:0;right:0;top:-20px;text-align:center;font-size:12px;font-weight:800;color:#ff6a4a">ПУСТО, ПЕРЕЗАРЯДИ</div>` : ""}
    <div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px"><span style="font-size:10px;letter-spacing:2px;opacity:.75">${WN[s.weapon] ?? WN.m4}${s.crouch ? ", ПРИСЕД" : ""}</span><span style="white-space:nowrap"><span style="font-size:30px;font-weight:900;line-height:1;color:${mc};font-variant-numeric:tabular-nums">${s.infAmmo ? "∞" : mag}</span><span style="font-size:15px;opacity:.7;font-variant-numeric:tabular-nums"> / ${s.infAmmo ? "∞" : res}</span></span></div>
    <div style="display:flex;gap:2px;margin-top:3px;justify-content:flex-end">${Array.from({ length: cap }, (_, i) => `<div style="width:${sn ? 9 : cap > 20 ? 3 : 5}px;height:10px;border-radius:1px 1px 0 0;background:${i < mag ? "#d8b46a" : "#ffffff22"}"></div>`).join("")}</div></div>`;
  h = h.slice(0, _wHp) + win(s, "hp", h.slice(_wHp));
  // kill feed, left, a bit below mid-height (creator, 2026-11-29: lower, twice); wings = the killer was mid-jump: killer, the weapon's picture, a noscope and headshot badge, victim (creator's ask, 2026-11-29)
  const feed = (P.feed ?? []).filter((f) => now - f.at < 7000);
  const kfIcon = (w) => KF[w] ? `<img src="${KF[w]}" style="height:16px;width:40px;object-fit:contain;vertical-align:middle">` : KF_SVG[w] ?? `<span style="opacity:.7">▸</span>`;
  const _wFeed = h.length;
  const badge = (src, t) => `<img src="${src}" title="${t}" style="height:16px;width:22px;object-fit:contain;vertical-align:middle">`;
  h += `<div style="position:absolute;left:14px;top:62%;transform:translateY(-50%);font-size:12px;display:flex;flex-direction:column;gap:3px">${feed.map((f) => `<div style="background:#000a;padding:2px 7px;display:flex;align-items:center;gap:5px;${f.kt === me || f.vt === me ? "" : ""}"><span style="color:${f.kt === me ? AL : EN}">${f.k}</span>${f.air ? KF_SVG.wings : ""}${kfIcon(f.w)}${f.ns ? badge(KF.noscope, "ноускоп") : ""}${f.head ? badge(KF.head, "в голову") : ""}<span style="color:${f.vt === me ? AL : EN}">${f.v}</span></div>`).join("")}</div>`;
  h = h.slice(0, _wFeed) + win(s, "feed", h.slice(_wFeed));
  // banners
  const banner = (big, small, c = "#f3ead8") => `<div style="position:absolute;left:0;right:0;top:32%;text-align:center"><div style="display:inline-block;background:#120f0add;border-top:2px solid ${c};border-bottom:2px solid ${c};padding:12px 40px"><div style="font-size:34px;font-weight:800;letter-spacing:3px;color:${c}">${big}</div><div style="font-size:14px;opacity:.85;margin-top:4px">${small}</div></div></div>`;
  { // БЫСТРЫЙ ЧАТ: my side's picked lines, 4 s each, newest last
    const now2 = ctx.now(), lines = (ctx.place.players ?? []).filter((p) => p?.state?.qc && now2 - p.state.qc.at < 4000 && (p.id === player.id || (s.team && p.state.team === s.team))).sort((a, b) => a.state.qc.at - b.state.qc.at).slice(-4);
    if (lines.length) h += `<div style="position:absolute;right:28%;top:26%;max-width:min(280px,30vw);display:flex;flex-direction:column;align-items:flex-end;gap:3px;pointer-events:none">${lines.map((p) => `<div style="background:#0d1a2acc;border-right:3px solid #7fb2ff;text-align:right;padding:3px 9px;font-size:13px;color:#f3ead8"><b style="color:#9cc4ff">${String(p.displayName ?? "Игрок").replace(/[<>&]/g, "")}:</b> ${QC.lines[p.state.qc.k] ?? ""}</div>`).join("")}</div>`;
    const mk = s.mark; if (mk && now2 - mk.at < 2500) h += `<div style="position:absolute;left:50%;top:58%;transform:translateX(-50%);font-size:12px;font-weight:800;color:${mk.foe ? "#ff6a5a" : "#ffd27a"};background:#000a;padding:2px 10px;pointer-events:none">${mk.foe ? "ВРАГ" : "МЕТКА"} ${mk.d} м</div>`;
  }
  if (s.downed && !s.dead) { const left = Math.max(0, Math.ceil((15000 - (ctx.now() - s.downed.at)) / 1000)), r = Math.round((s.rev ?? 0) * 100);
    h += `<div style="position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 160px 60px rgba(120,0,0,.55)"></div><div style="position:absolute;left:50%;top:30%;transform:translateX(-50%);text-align:center;pointer-events:none"><div style="font-size:22px;font-weight:900;letter-spacing:3px;color:#ff8a7a">ТЫ РАНЕН</div><div style="font-size:13px;color:#f3ead8;background:#000a;padding:3px 12px;margin-top:4px">${r > 0 ? `тебя поднимают, ${r}%` : `ползи к своим, кровью истечёшь за ${left} с`}</div></div>`; }
  { const T = P.train; // ПОЕЗД: the doors' state across the top
    if (T?.closing) h += `<div style="position:absolute;top:13%;left:50%;transform:translateX(-50%);pointer-events:none;background:#7a0d0dde;border:2px solid #ff6a5a;color:#fff;font-weight:900;font-size:16px;letter-spacing:3px;padding:5px 16px;animation:dz 0.5s steps(2) infinite"><style>@keyframes dz{50%{opacity:.55}}</style>ДВЕРИ ЗАКРЫВАЮТСЯ</div>`;
    else if (T?.phase === "station") h += `<div style="position:absolute;top:13%;left:50%;transform:translateX(-50%);pointer-events:none;background:#0d2a1ad8;border-left:3px solid #8fe08a;color:#eaffea;font-weight:800;font-size:13px;letter-spacing:2px;padding:4px 14px">СТАНЦИЯ, ДВЕРИ ОТКРЫТЫ</div>`; }
  if (s.mortar && !s.dead) h += `<div style="position:absolute;top:20%;left:50%;transform:translateX(-50%);pointer-events:none;background:#3a1d08dd;border:1px solid #ffb04a;color:#ffd9a0;font-weight:900;font-size:13px;letter-spacing:2px;padding:4px 12px;text-align:center">МИНОМЁТ ГОТОВ<div style="font-size:10px;font-weight:600;letter-spacing:1px;opacity:.8">ставь метку (M), туда и прилетит</div></div>`;
  else if (s.mortarCall && ctx.now() - s.mortarCall.at < 5500) h += `<div style="position:absolute;top:20%;left:50%;transform:translateX(-50%);pointer-events:none;background:#3a1d08dd;border:1px solid #ff6a3a;color:#ffd9a0;font-weight:900;font-size:13px;letter-spacing:2px;padding:4px 12px">МИНЫ В ВОЗДУХЕ</div>`;
  if (s.stabTarget && !s.dead && !s.downed) h += `<button onpointerdown="padDown(event,'use')" onpointerup="padUp(event,'use')" onpointercancel="padUp(event,'use')" onpointerleave="padUp(event,'use')" style="pointer-events:auto;touch-action:none;position:absolute;left:50%;top:58%;transform:translateX(-50%);background:#4a0f0fdd;border:2px solid #ff7a6a;color:#fff;font-family:inherit;font-weight:900;font-size:17px;letter-spacing:2px;padding:12px 26px;user-select:none;-webkit-user-select:none">НОЖ <span class="mm-key" style="opacity:.6;font-size:11px">(E)</span></button>`;
  if (s.nearDowned && !s.dead && !s.downed) h += `<button onpointerdown="padDown(event,'use')" onpointerup="padUp(event,'use')" onpointercancel="padUp(event,'use')" onpointerleave="padUp(event,'use')" style="pointer-events:auto;touch-action:none;position:absolute;left:50%;top:66%;transform:translateX(-50%);background:#1d3a1add;border:2px solid #8fe08a;color:#eaffea;font-family:inherit;font-weight:900;font-size:15px;padding:10px 18px;border-radius:10px">ПОДНЯТЬ ${String(s.nearDowned.name).replace(/[<>&]/g, "")} (держи)</button>`;
  { const rr = P.radio?.[me] ?? null, ra = P.radio?.all ?? null, r = rr && ra ? (rr.at > ra.at ? rr : ra) : rr ?? ra; // РАЦИЯ: the commander's last words, 4 s
    if (r && ctx.now() - r.at < 4000) h += `<div style="position:absolute;top:62%;left:50%;transform:translateX(-50%);pointer-events:none;padding:4px 10px;border-radius:4px;background:rgba(10,14,10,.55);border-left:3px solid #9fd36a;font:700 13px sans-serif;color:#e8f2d8;letter-spacing:.3px;opacity:${Math.min(1, (4000 - (ctx.now() - r.at)) / 600)}">${r.text}</div>`; }
  if (phase === "over" && P.mvp?.last && ctx.now() - P.mvp.at >= 7000 && ctx.now() - P.mvp.at < 10500) h += `<div style="position:absolute;left:18px;top:18px;font-size:13px;font-weight:900;letter-spacing:4px;color:#ff5a4a;background:#000b;padding:4px 12px;pointer-events:none">ПОВТОР: ${String(P.mvp.name).replace(/[<>&]/g, "")}</div>`;
  if (phase === "over" && P.mvp && ctx.now() - P.mvp.at < 7000) h += `<div style="position:absolute;left:50%;bottom:14%;transform:translateX(-50%);text-align:center;pointer-events:none"><div style="font-size:12px;letter-spacing:5px;color:#ffd27a">ЛУЧШИЙ В МАТЧЕ</div><div style="font-size:30px;font-weight:900;color:#fff;text-shadow:0 2px 10px #000">${String(P.mvp.name).replace(/[<>&]/g, "")}</div><div style="font-size:14px;color:#f3ead8;background:#000a;display:inline-block;padding:3px 12px;margin-top:4px">фрагов ${P.mvp.k}, в голову ${P.mvp.h}</div></div>`;
  if (phase === "over") h += banner(wins[me] === wins[them] ? "НИЧЬЯ" : wins[me] > wins[them] ? "МАТЧ НАШ" : "МАТЧ СЛИЛИ", `${wins[me]} : ${wins[them]}, новый матч через ${Math.max(0, Math.ceil((P.waitSince + (P.mvp?.last ? 14000 : 8000) - now) / 1000))} с`, wins[me] > wins[them] ? AL : EN);
  else if (phase === "ending") h += banner(P.winner === me ? "РАУНД ЗА НАМИ" : "РАУНД СЛИЛИ", `${P.why ? P.why + ", " : ""}счёт ${wins[me]} : ${wins[them]}`, P.winner === me ? AL : EN);
  if (s.dead) { // КАМЕРА СМЕРТИ: the whole screen red at the fall, sinking into dark over 2.6 s (creator's ask, 2026-11-29)
    const u = Math.min(1, Math.max(0, (now - (s.deadAt ?? now)) / 2600)), dark = 0.15 + 0.7 * u * u;
    h += `<div style="position:absolute;inset:0;pointer-events:none;background:rgba(150,0,0,${(0.42 * (1 - u * 0.6)).toFixed(3)})"></div><div style="position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 50%, rgba(0,0,0,${(dark * 0.6).toFixed(3)}) 0, rgba(0,0,0,${Math.min(0.95, dark + 0.1).toFixed(3)}) 75%)"></div>`;
    if (s.spec) h += `<div style="position:absolute;left:50%;bottom:16%;transform:translateX(-50%);text-align:center;pointer-events:none"><div style="font-size:11px;letter-spacing:4px;color:#c8b08a">НАБЛЮДЕНИЕ</div><div style="font-size:18px;font-weight:900;color:#f3ead8;background:#000a;padding:4px 14px;margin-top:3px">${s.spec.name}</div>${s.spec.n > 1 ? `<div style="font-size:11px;opacity:.7;margin-top:3px">ОГОНЬ: другой напарник</div>` : ""}</div>`;
    const kb = s.killedBy; if (kb && !s.spec) h += `<div style="position:absolute;left:0;right:0;top:66%;text-align:center"><span style="display:inline-flex;align-items:center;gap:6px;background:#000b;padding:4px 12px;font-size:13px;color:#f3ead8">${kb.w && (KF[kb.w] || KF_SVG[kb.w]) ? (KF[kb.w] ? `<img src="${KF[kb.w]}" style="height:20px;width:52px;object-fit:contain">` : KF_SVG[kb.w]) : ""}${kb.air ? KF_SVG.wings.replace('width="22" height="16"', 'width="26" height="19"') : ""}${kb.ns ? `<img src="${KF.noscope}" style="height:18px;width:26px;object-fit:contain">` : ""}${kb.head ? `<img src="${KF.head}" style="height:18px;width:26px;object-fit:contain">` : ""}${kb.air ? "В ПРЫЖКЕ" + (kb.ns || kb.head ? " + " : "") : ""}${kb.ns ? "НОУСКОП" : ""}${kb.ns && kb.head ? " + " : ""}${kb.head ? "В ГОЛОВУ" : ""}</span></div>`;
  }
  if (s.dead) h += `<div style="position:absolute;left:0;right:0;top:58%;text-align:center;font-size:18px;color:#ff8a6a">УБИТ${s.killedBy ? `: ${s.killedBy.name}` : ""}${M.respawn === false && phase === "live" ? `<div style="font-size:13px;opacity:.8;margin-top:4px">ждёшь следующий раунд</div>` : ""}</div>`;
  if (bombMode) h += econHud(ctx, P, s, now);
  // ДРОП: a gun at your feet
  if (s.nearDrop && !s.dead) { const WN2 = { m4: "M4A4", ak74: "АК-74М", mp5: "MP5", saiga: "САЙГА-12", pm: "ПМ", glock: "GLOCK 17", sniper: "СНАЙПЕРКА", pkm: "ПКМ", obrez: "ОБРЕЗ", ksvk: "АВП", val: "ВАЛ", bizon: "БИЗОН", svd: "СВД", mk14: "МК14", aps: "СТЕЧКИН", m249: "M249", mg3: "MG3", rpg7: "РПГ-7", minigun: "МИНИГАН", knife: "НОЖ", mortar: "МИНОМЁТ" };
    h += `<button onpointerdown="padDown(event,'use')" onpointerup="padUp(event,'use')" onpointercancel="padUp(event,'use')" style="pointer-events:auto;touch-action:none;position:absolute;left:50%;top:72%;transform:translateX(-50%);background:oklch(0.4 0.08 80 / 0.88);border:2px solid #ffd27a;border-radius:12px;color:#fff;font-family:inherit;font-weight:900;letter-spacing:1px;font-size:15px;padding:12px 22px;user-select:none;-webkit-user-select:none">ПОДОБРАТЬ ${WN2[s.nearDrop.w] ?? ""} <span class="mm-key" style="opacity:.6;font-size:11px">(E)</span></button>`; }
  if (!(s.shop && bombMode && (P.buyUntil ?? 0) > now)) h += touchPad(s, bombMode); // the shop has the screen while it is open
  // the fox is near: one pink button to pat her (F on a keyboard)
  if (s.nearBench && !s.nearFox) h += `<button onpointerdown="padDown(event,'bench')" onpointerup="padUp(event,'bench')" onpointercancel="padUp(event,'bench')" style="pointer-events:auto;touch-action:none;position:absolute;left:50%;top:66%;transform:translateX(-50%);background:oklch(0.35 0.06 60 / 0.88);border:2px solid oklch(0.75 0.1 70);border-radius:22px;color:#fff;font-size:15px;font-weight:800;letter-spacing:1px;padding:10px 22px;font-family:inherit">СЕСТЬ</button>`;
  if (s.nearFox) h += `<button class="cf-pet" onpointerdown="padDown(event,'pet')" onpointerup="padUp(event,'pet')" onpointercancel="padUp(event,'pet')" style="pointer-events:auto;touch-action:none;position:absolute;left:50%;top:66%;transform:translateX(-50%);background:oklch(0.62 0.16 350 / 0.85);border:2px solid #ffd6e6;border-radius:22px;color:#fff;font-size:15px;font-weight:800;letter-spacing:1px;padding:10px 18px;font-family:inherit">ПОГЛАДИТЬ ЛИСУ</button>`;
  // ВХ (console wh): over each foe, seen through walls, his health bar and the gun in his hands
  if (s.wh && s.whFoes?.length && !s.dead && ctx.worldToScreen) {
    const WN3 = { m4: "M4A4", ak74: "АК-74М", mp5: "MP5", saiga: "САЙГА-12", pm: "ПМ", glock: "GLOCK 17", sniper: "СНАЙПЕРКА", pkm: "ПКМ", obrez: "ОБРЕЗ", ksvk: "АВП", val: "ВАЛ", bizon: "БИЗОН", svd: "СВД", mk14: "МК14", aps: "СТЕЧКИН", m249: "M249", mg3: "MG3", rpg7: "РПГ-7", minigun: "МИНИГАН", knife: "НОЖ", mortar: "МИНОМЁТ" };
    for (const f of s.whFoes) {
      const o = ctx.getObject?.(f.id); if (!o?.feetPosition) continue;
      const q = ctx.worldToScreen({ x: o.feetPosition.x, y: o.feetPosition.y + 2.15, z: o.feetPosition.z }); if (!q?.onScreen) continue;
      const pct = Math.max(0, Math.min(100, f.hp)), col = pct > 60 ? "#5fe07a" : pct > 30 ? "#f0c84a" : "#ff4a3a";
      h += `<div style="position:absolute;left:${q.x}px;top:${q.y}px;transform:translate(-50%,-100%);pointer-events:none;text-align:center;font-weight:900;text-shadow:0 1px 2px #000">
        ${(() => { const nm = (ctx.place.players ?? []).find((p) => p?.id === f?.id)?.displayName; return nm ? `<div style="font-size:12px;color:#f3ead8">${String(nm).replace(/[<>&]/g, "")}</div>` : ""; })()}
        <div style="font-size:10px;letter-spacing:1px;color:#ffd0c8">${WN3[f.w] ?? (f.w || "").toUpperCase()}</div>
        <div style="width:56px;height:6px;margin:2px auto 0;background:#000a;border:1px solid #ff6a5a"><div style="width:${pct}%;height:100%;background:${col}"></div></div>
        <div style="font-size:10px;color:${col}">${f.hp} HP</div></div>`;
    }
  }
  // one corner button opens the main menu: the match, the buttons and the screen live there
  if (!s.hideFps) h += win(s, "fps", fpsPanel(ctx, "top:158px;left:8px"));
  // КОНСОЛЬ: the ~ chip by МЕНЮ opens it; a line runs on Enter or ВВОД; no ready-made lines: the player types it (creator's ask)
  const onRange = String(ctx.place?.mintedFrom ?? ctx.place?.id ?? "") === "range-solo"; // creator 2026-12-01 «удали консоль везде кроме стрельбища»
  if (onRange) h += `<button onclick="sendAction('console')" style="pointer-events:auto;touch-action:manipulation;position:absolute;top:10px;left:104px;background:#1a160fcc;border:1px solid #c8b08a88;color:${s.con ? "#ffd27a" : "#f3ead8"};font-size:12px;font-weight:800;padding:7px 11px;font-family:inherit">~</button>`;
  if (s.con && onRange) {
    const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    h += `<div data-interactive style="pointer-events:auto;position:absolute;top:46px;left:50%;transform:translateX(-50%);width:min(620px,70vw);background:#0b0a08ee;border:1px solid #c8b08a88;font-family:monospace;color:#d9e7c8;padding:8px;box-shadow:0 6px 24px #000c">
      <div style="display:flex;justify-content:space-between;font-size:11px;letter-spacing:2px;color:#c8b08a;margin-bottom:4px"><span>КОНСОЛЬ</span><button onclick="sendAction('cmd',{close:true})" style="background:none;border:none;color:#c8b08a;font-family:inherit;font-weight:800">✕</button></div>
      <div style="font-size:12px;line-height:1.35;min-height:60px;max-height:28vh;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end">${(s.conLog ?? []).map((l) => `<div style="color:${l.startsWith("]") ? "#ffd27a" : "#cfe3b8"}">${esc(l).replace(/(https:\/\/t\.me\/[\w]+)/g, '<a href="$1" target="_blank" rel="noopener" style="color:#7ec8ff;text-decoration:underline;pointer-events:auto">$1</a>')}</div>`).join("")}</div>
      <div style="display:flex;gap:6px;margin-top:6px"><input id="con-in" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="введи команду…" onkeydown="if(event.key==='Enter'){event.preventDefault();sendAction('cmd',{line:this.value});this.value=''}" style="flex:1;background:#1a1712;border:1px solid #c8b08a55;color:#f3ead8;font-family:monospace;font-size:14px;padding:6px 8px;outline:none">
      <button onclick="const i=document.getElementById('con-in');sendAction('cmd',{line:i.value});i.value=''" style="background:#3a2f22;border:1px solid #c8b08a88;color:#f3ead8;font-family:inherit;font-weight:800;padding:6px 12px">ВВОД</button></div>
</div>`;
  }
  h += `<button onpointerdown="padDown(event,'menu')" onpointerup="padUp(event,'menu')" onpointercancel="padUp(event,'menu')" style="pointer-events:auto;touch-action:none;position:absolute;top:10px;left:14px;background:#1a160fcc;border:1px solid #c8b08a88;color:#f3ead8;font-size:12px;font-weight:800;letter-spacing:1px;padding:7px 12px;font-family:inherit">В МЕТРО</button>`;
  if ((s.blindUntil ?? 0) > now) { const f = Math.min(1, ((s.blindUntil - now) / 1000) / Math.max(0.4, (s.blindSec ?? 2) * 0.6)); h += `<div style="position:absolute;inset:0;background:#fff;opacity:${f.toFixed(2)}"></div>`; }
  if (s.raid) h += mrScreenFx(ctx, s, now);
  if (s.raid) h += win(s, "raid", mrRaidHud(ctx, s, now, player.feetPosition ?? player.position)); if (s.raid) h += raidMap(ctx, player, s); if (s.raid) h += mrFindBanner(ctx, ctx.now()); // CONFLICT ZONE: the raid's clock, exits, gear, search
  return h + waitBanner + `</div>`;
}
// ---- ЗАКЛАДКА: money, armor, grenades and the shop (shop.yml) ----
const CAT = [["ПИСТОЛЕТЫ", ["pm", "glock"]], ["ОРУЖИЕ", ["obrez", "mp5", "saiga", "ak74", "m4", "pkm", "sniper", "ksvk"]], ["СНАРЯЖЕНИЕ", ["vest", "helmet", "kit"]], ["ОБВЕСЫ на ствол в руках", ["sup", "grip", "dot"]], ["ГРАНАТЫ", ["flash", "smoke", "he", "molly"]]];
import { ZONES, exitsOf } from "./lib/royale.js";
// КАРТА РЕЙДА (creator 2026-12-07 «миникарта, и возможность открыть её»): a north-up minimap around you in every CONFLICT ZONE raid;
// a tap opens the whole zone: exits, the airdrop, marks, your squad, bosses, craters, radiation, the mine shaft. Her picks: 110 px, 120 m around you.
const MAP_ART = {}; // zone → top-down picture, filled as they are shot
function raidMap(ctx, player, s) {
  const zk = s.raid?.zone, Z = ZONES[zk]; if (!Z || !s.raid?.at) return "";
  const P = ctx.place.state ?? {}, pos = player.feetPosition ?? player.position ?? { x: 0, z: 0 }, now = ctx.now();
  const pts = [...(Z.inserts ?? []), ...(Z.exits ?? [])]; const H = Math.max(60, ...pts.map((q) => Math.max(Math.abs(q.x), Math.abs(q.z)))) + 25;
  const yaw = player.camera?.rotation?.yaw ?? 0, big = !!s.mapOpen;
  const S = big ? 1000 : 110, R = big ? H : 120, C = big ? { x: 0, z: 0 } : { x: pos.x, z: pos.z };
  const X = (x) => (((x - C.x) / R + 1) * S / 2).toFixed(1), Y = (z) => (((z - C.z) / R + 1) * S / 2).toFixed(1), L = (m) => ((m / R) * S / 2).toFixed(1);
  const k = big ? 1 : 0.11 * 1000 / 110 * 0.1, fs = big ? 22 : 8, ic = big ? 14 : 4; // text and icon sizes per scale
  let g = "";
  if (big || !MAP_ART[zk]) g += `<rect x="${X(-H)}" y="${Y(-H)}" width="${L(2 * H)}" height="${L(2 * H)}" fill="none" stroke="#c8b08a55" stroke-width="${big ? 3 : 1}"/>`;
  if (big) for (let i = -4; i <= 4; i++) { const v = (i / 4) * H; g += `<line x1="${X(v)}" y1="${Y(-H)}" x2="${X(v)}" y2="${Y(H)}" stroke="#ffffff10"/><line x1="${X(-H)}" y1="${Y(v)}" x2="${X(H)}" y2="${Y(v)}" stroke="#ffffff10"/>`; }
  for (const r of Z.rad ?? []) g += `<circle cx="${X(r.x)}" cy="${Y(r.z)}" r="${L(r.r)}" fill="#ff3a2a1f" stroke="#ff5a3a99" stroke-dasharray="6 4"/>` + (big ? `<text x="${X(r.x)}" y="${Y(r.z)}" font-size="${fs}" fill="#ff8a6a" text-anchor="middle">☢ ${r.name ?? ""}</text>` : "");
  for (const c of Z.craters ?? []) g += `<circle cx="${X(c[0])}" cy="${Y(c[1])}" r="${L(26)}" fill="#a050ff26" stroke="#c080ff99"/>` + (big ? `<text x="${X(c[0])}" y="${Number(Y(c[1])) + 7}" font-size="${fs}" fill="#d8a8ff" text-anchor="middle">◆</text>` : "");
  if (zk === "nusa" && s.raid.tier === "adv") g += `<circle cx="${X(-390)}" cy="${Y(-10)}" r="${ic}" fill="#222" stroke="#ffd27a" stroke-width="2"/>` + (big ? `<text x="${X(-390)}" y="${Number(Y(-10)) - 20}" font-size="${fs}" font-weight="800" fill="#ffd27a" text-anchor="middle">ШАХТА</text>` : "");
  const open = !s.raid.opens || now >= s.raid.opens;
  for (const e of exitsOf(ctx, zk)) { const c = open ? "#7ee08a" : "#7ee08a66"; g += `<rect x="${Number(X(e.x)) - ic}" y="${Number(Y(e.z)) - ic}" width="${ic * 2}" height="${ic * 2}" fill="${c}" stroke="#000" stroke-width="${big ? 3 : 1}" transform="rotate(45 ${X(e.x)} ${Y(e.z)})"/>` + (big ? `<text x="${X(e.x)}" y="${Number(Y(e.z)) - 22}" font-size="${fs}" font-weight="800" fill="${c}" text-anchor="middle">${e.name}${open ? "" : " (закрыт)"}</text>` : ""); }
  const D = P.drop; if (D && D.phase && D.phase !== "wait") g += `<rect x="${Number(X(D.x)) - ic}" y="${Number(Y(D.z)) - ic}" width="${ic * 2}" height="${ic * 2}" fill="#ff5a3a" stroke="#fff" stroke-width="${big ? 3 : 1}"/>` + (big ? `<text x="${X(D.x)}" y="${Number(Y(D.z)) - 22}" font-size="${fs}" font-weight="800" fill="#ff8a6a" text-anchor="middle">АИРДРОП</text>` : "");
  if (P.boss?.on) g += `<text x="${X(P.boss.x)}" y="${Number(Y(P.boss.z)) + ic}" font-size="${ic * 2.6}" text-anchor="middle">☠</text>`;
  for (const b of P.nusaBosses ?? []) if (b.alive) g += `<text x="${X(b.x)}" y="${Number(Y(b.z)) + ic}" font-size="${ic * 2.6}" fill="#ff6a4a" text-anchor="middle">☠</text>` + (big ? `<text x="${X(b.x)}" y="${Number(Y(b.z)) + 34}" font-size="${fs * 0.8}" fill="#ff8a6a" text-anchor="middle">${b.name ?? ""}</text>` : "");
  const marks = [];
  for (const p of ctx.place.players ?? []) { const m = p.state?.mark; if (m && now - m.at < 60000) marks.push(m);
    if (p.id === player.id || !p.feetPosition || p.state?.dead) continue;
    g += `<circle cx="${X(p.feetPosition.x)}" cy="${Y(p.feetPosition.z)}" r="${ic * 0.8}" fill="#5ab0ff" stroke="#000" stroke-width="${big ? 2 : 1}"/>` + (big ? `<text x="${X(p.feetPosition.x)}" y="${Number(Y(p.feetPosition.z)) - 16}" font-size="${fs * 0.8}" fill="#8fd0ff" text-anchor="middle">${p.displayName ?? ""}</text>` : ""); }
  for (const m of marks) g += `<path d="M${X(m.x)},${Y(m.z)} l-${ic * 0.7},-${ic * 1.6} h${ic * 1.4} z" fill="${m.foe ? "#ff4a3a" : "#ffd27a"}" stroke="#000" stroke-width="${big ? 2 : 1}"/>`;
  g += `<g transform="translate(${X(pos.x)},${Y(pos.z)}) rotate(${(-yaw).toFixed(0)}) scale(${big ? 2.6 : 1})"><path d="M0,-7 L5,5 L0,2 L-5,5 Z" fill="#fff" stroke="#000" stroke-width="1"/></g>`;
  const bg = MAP_ART[zk] ? `background:#0d0b08 url(${MAP_ART[zk]}) no-repeat;background-size:${big ? "100% 100%" : `${(2 * H / (2 * R)) * S}px ${(2 * H / (2 * R)) * S}px`};${big ? "" : `background-position:${Number(X(-H))}px ${Number(Y(-H))}px;`}` : "background:#0d0b08d0;";
  if (!big) return `<div onclick="sendAction('pick',{mapOpen:true})" style="pointer-events:auto;touch-action:manipulation;cursor:pointer;position:absolute;left:8px;top:150px;width:${S}px;height:${S}px;${bg}border:2px solid #c8a24a;border-radius:6px;overflow:hidden"><svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${g}<text x="${S / 2}" y="10" font-size="9" font-weight="900" fill="#ffd27a" text-anchor="middle">С</text></svg><div style="position:absolute;right:3px;bottom:2px;font-size:8px;font-weight:900;color:#ffd27a;letter-spacing:1px;text-shadow:0 1px 2px #000">КАРТА</div></div>`;
  const leg = (c, t) => `<span style="display:inline-flex;align-items:center;gap:4px;margin-right:10px"><span style="width:9px;height:9px;background:${c};display:inline-block;border:1px solid #000"></span>${t}</span>`;
  return `<div onclick="sendAction('pick',{mapOpen:false})" style="pointer-events:auto;touch-action:manipulation;position:absolute;inset:0;z-index:80;background:#000a;display:flex;align-items:center;justify-content:center"><div onclick="event.stopPropagation()" style="position:relative;height:min(92vh,calc(100vw - 140px));aspect-ratio:1;${bg}border:2px solid #c8a24a;box-shadow:0 0 30px #000"><svg width="100%" height="100%" viewBox="0 0 ${S} ${S}">${g}<text x="${S / 2}" y="34" font-size="30" font-weight="900" fill="#ffd27a" text-anchor="middle">С</text></svg>
  <div style="position:absolute;left:0;right:0;top:-1px;transform:translateY(-100%);display:flex;align-items:center;gap:8px;padding:3px 0;font-size:13px;font-weight:900;letter-spacing:2px;color:#ffd27a;text-shadow:0 1px 2px #000">${Z.name}<span style="flex:1"></span><button onclick="sendAction('pick',{mapOpen:false})" style="pointer-events:auto;touch-action:manipulation;background:#3a2f1c;border:1px solid #c8a24a;color:#ffd27a;font:inherit;font-size:12px;padding:4px 12px">ЗАКРЫТЬ</button></div>
  <div style="position:absolute;left:0;right:0;bottom:-1px;transform:translateY(100%);padding:3px 0;font-size:10px;color:#f3ead8;text-shadow:0 1px 2px #000">${leg("#7ee08a", "выход")}${leg("#ff5a3a", "аирдроп")}${leg("#5ab0ff", "отряд")}${leg("#ffd27a", "метка")}${leg("#c080ff", "кратер")}☠ босс</div></div></div>`;
}
import { mrBooth, mrMenu, mrHub, setNow, mrScreenFx, mrRaidHud, mrSplash, mrFindBanner, mrLegendBanner } from "./lib/royale-ui.js"; // CONFLICT ZONE
const NADE_ICON = { he: "ОСК", flash: "СШ", smoke: "ДЫМ", molly: "МОЛ" };
function econHud(ctx, P, s, now) {
  const buyLeft = P.phase === "live" && P.buyUntil ? Math.max(0, Math.ceil((P.buyUntil - now) / 1000)) : 0, money = s.money ?? 0;
  let h = `<div style="position:absolute;left:12px;bottom:124px;background:#1a160fcc;border:1px solid #c8b08a55;padding:5px 10px;min-width:170px;display:flex;justify-content:space-between;align-items:center">
    <span style="font-size:20px;font-weight:900;color:#8fe08a">$${money}</span>
    <span style="font-size:12px">${Object.keys(s.att?.[s.weapon] ?? {}).map((a) => SHOP.items[a]?.icon ?? "").join("")}${s.kit ? "КИТ " : ""}${(s.armor ?? 0) > 0 ? `${s.helmet ? "ШЛ" : "БР"} ${Math.round(s.armor)}` : `<span style="opacity:.5">без брони</span>`}</span></div>`;
  const have = ["he", "flash", "smoke", "molly"].filter((k) => s.nades?.[k] > 0);
  if (have.length) h += `<button onclick="sendAction('nadesel')" style="pointer-events:auto;position:absolute;left:12px;bottom:90px;background:#1a160fcc;border:1px solid #c8b08a55;color:#f3ead8;font-family:inherit;padding:4px 8px;display:flex;gap:8px;font-size:15px">${have.map((k) => `<span style="opacity:${s.nadeSel === k ? 1 : 0.45};${s.nadeSel === k ? "border-bottom:2px solid #ffd27a" : ""}">${NADE_ICON[k]}${s.nades[k] > 1 ? `×${s.nades[k]}` : ""}</span>`).join("")}<span class="mm-key" style="font-size:10px;opacity:.6">4 / G</span></button>`;
  // ГРАНАТА tapped: a little window of the four, above the button; a tap picks and shuts it
  if (s.nadePick && !s.dead) {
    const NAMES = { he: "ОСКОЛОЧНАЯ", flash: "СВЕТОШУМ.", smoke: "ДЫМОВАЯ", molly: "МОЛОТОВ" }, at = s.pad?.nade ?? PAD.nade;
    h += `<div data-interactive style="pointer-events:auto;position:absolute;left:${Math.min(70, Math.max(30, at.x))}%;top:${at.y}%;transform:translate(-50%,calc(-100% - 46px));background:#15120ce8;border:1px solid #c8b08a88;border-radius:10px;padding:6px;display:flex;gap:6px;box-shadow:0 4px 18px #000a">${["he", "flash", "smoke", "molly"].map((k) => { const n = s.nades?.[k] ?? 0, on = s.nadeSel === k;
      return `<button ${n ? `onclick="sendAction('nadesel', { k: '${k}' })"` : "disabled"} style="pointer-events:auto;touch-action:manipulation;width:64px;padding:6px 2px;border-radius:8px;background:${on ? "#4a3b1f" : "#241e14"};border:${on ? "2px solid #ffd27a" : "1px solid #c8b08a44"};color:#f3ead8;font-family:inherit;opacity:${n ? 1 : 0.35};display:flex;flex-direction:column;align-items:center;gap:2px"><span style="font-size:24px;line-height:1">${NADE_ICON[k]}</span><span style="font-size:9px;font-weight:800;letter-spacing:.5px">${NAMES[k]}</span><span style="font-size:11px;color:${n ? "#8fe08a" : "#aaa"}">×${n}</span></button>`; }).join("")}</div>`;
  }
  const frz = P.phase === "live" && (P.freezeUntil ?? 0) > now ? Math.ceil((P.freezeUntil - now) / 1000) : 0;
  if (frz) h += `<div style="position:absolute;left:50%;top:${s.shop ? 6 : 26}%;transform:translateX(-50%);text-align:center;pointer-events:none"><div style="font-size:12px;letter-spacing:4px;color:#8fe08a">ЗАКУПКА</div><div style="font-size:${s.shop ? 26 : 44}px;font-weight:900;line-height:1">${frz}</div><div style="font-size:12px;opacity:.8">раунд через ${frz} с</div></div>`;
  if (buyLeft > 0 && !s.shop && !s.dead && !frz) h += `<div style="position:absolute;left:50%;top:84px;transform:translateX(-50%);font-size:12px;letter-spacing:1px;background:#000a;padding:3px 10px;color:#8fe08a">ЗАКУПКА ЕЩЁ ${buyLeft} с <span class="mm-key">B</span><span class="tpad" style="display:inline">кнопка ЗАКУП</span></div>`;
  if (!s.shop || buyLeft <= 0 || s.dead) return h;
  const own = (k) => (SHOP.items[k].kind === "att" && !!s.att?.[s.weapon]?.[k]) || (k === "kit" && (s.kit || s.team !== "blue")) || (SHOP.items[k].kind === "weapon" && s.owned?.includes(k)) || (k === "vest" && (s.armor ?? 0) >= 100) || (k === "helmet" && s.helmet && (s.armor ?? 0) >= 100) || (SHOP.items[k].kind === "nade" && (s.nades?.[k] ?? 0) >= SHOP.items[k].max);
  const price = (k) => (k === "helmet" && (s.armor ?? 0) >= 100 && !s.helmet ? SHOP.items.helmet.price - SHOP.items.vest.price : SHOP.items[k].price);
  h += `<div data-interactive style="pointer-events:auto;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#120f0af2;border:2px solid #c8b08a;padding:min(14px,2vh) 16px;width:min(620px,78vw);max-height:84vh;overflow:auto;font-family:inherit">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div style="font-size:min(20px,3.6vh);font-weight:900;letter-spacing:3px">ЗАКУПКА</div>
    <div style="font-size:min(20px,3.6vh);font-weight:900;color:#8fe08a">$${money}</div><div style="font-size:12px;opacity:.7">${buyLeft} с</div>
    <button onclick="sendAction('shop')" style="background:#3a2f22;border:1px solid #c8b08a88;color:#f3ead8;font-family:inherit;padding:6px 12px;font-weight:800">✕</button></div>`;
  for (const [title, keys] of CAT) {
    h += `<div style="font-size:11px;letter-spacing:3px;color:#c8b08a;margin:6px 0 4px">${title}</div><div style="display:flex;flex-wrap:wrap;gap:6px">`;
    for (const k of keys) {
      const it = SHOP.items[k], pr = price(k), have = own(k), poor = money < pr;
      h += `<button onclick="sendAction('buy', { item: '${k}' })" ${have || poor ? "disabled" : ""} style="flex:1 1 min(130px,22vw);min-height:min(52px,9vh);text-align:left;background:${have ? "#2a3a22" : poor ? "#1a1612" : "#2e261b"};border:1px solid ${have ? "#8fe08a88" : "#c8b08a66"};color:${poor && !have ? "#f3ead866" : "#f3ead8"};font-family:inherit;padding:6px 9px;touch-action:manipulation">
        <div style="font-size:min(14px,2.6vh);font-weight:800">${it.icon} ${it.name}</div><div style="font-size:12px;color:${have ? "#8fe08a" : poor ? "#e5483a99" : "#ffd27a"}">${have ? "есть" : "$" + pr}</div></button>`;
    }
    h += `</div>`;
  }
  return h + `<div style="font-size:11px;opacity:.6;margin-top:8px">деньги: +$${SHOP.killReward} за убийство, +$${SHOP.winBonus} за победу в раунде, +$${SHOP.lossBonus} за поражение. умер, снаряга сгорела</div></div>`;
}

// ДЕЖУРНАЯ АРИНА (creator's ask, 2026-11-29): near her a ГОВОРИТЬ button; the panel holds her last words, a field and quick asks
function npcPanel(s) {
  const e = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  if (!s.nearNpc) return "";
  if (!s.npcOpen) return `<button onclick="sendAction('npc',{open:true})" style="pointer-events:auto;touch-action:manipulation;position:absolute;left:50%;top:44%;transform:translateX(-50%);background:oklch(0.32 0.09 255 / 0.9);border:2px solid oklch(0.78 0.1 80);border-radius:22px;color:#fff;font-size:15px;font-weight:800;letter-spacing:1px;padding:10px 22px;font-family:inherit">ПОГОВОРИТЬ С АРИНОЙ</button>`;
  const log = (s.npcLog ?? []).slice(-5).map((l) => l.w === "me"
    ? `<div style="align-self:flex-end;max-width:85%;background:#2b3a55;border-radius:10px 10px 2px 10px;padding:5px 9px;margin:2px 0">${e(l.t)}</div>`
    : `<div style="align-self:flex-start;max-width:85%;background:#3a2f22;border-radius:10px 10px 10px 2px;padding:5px 9px;margin:2px 0"><b style="color:#ffd27a">Арина:</b> ${e(l.t)}</div>`).join("");
  const quick = [["👋", "Привет!"], ["💃", "Станцуй!"], ["🚶", "Пойдём со мной"], ["🛑", "Останься тут"], ["🚇", "Куда едут поезда?"]]
    .map(([i, t]) => `<button onclick="sendAction('npc',{line:'${t}'})" style="background:#1f2a3d;border:1px solid #7f9cc788;color:#f3ead8;border-radius:14px;padding:5px 9px;font-family:inherit;font-size:12px;font-weight:700">${t}</button>`).join("");
  return `<div style="pointer-events:auto;position:absolute;left:50%;bottom:12px;transform:translateX(-50%);width:min(440px,62vw);background:#12161fe8;border:1px solid #c8b08a88;border-radius:12px;padding:8px 10px;color:#f3ead8;font-size:13px;font-family:inherit">
    <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;letter-spacing:2px;color:#c8b08a;margin-bottom:4px"><span>ДЕЖУРНАЯ АРИНА</span><button onclick="sendAction('npc',{close:true})" style="background:none;border:none;color:#c8b08a;font-family:inherit;font-weight:800;font-size:14px">✕</button></div>
    <div style="display:flex;flex-direction:column;max-height:26vh;overflow:hidden;justify-content:flex-end">${log}${s.npcBusy ? `<div style="color:#c8b08a;font-style:italic">Арина думает…</div>` : ""}</div>
    <div style="display:flex;flex-wrap:wrap;gap:4px;margin:6px 0">${s.arinaLove ? `<button onclick="sendAction('npc',{kiss:true})" style="background:#5a1f33;border:1px solid #ff8fb0aa;color:#ffe3ec;border-radius:14px;padding:5px 11px;font-family:inherit;font-size:12px;font-weight:800">Поцеловать</button>` : ""}${quick}</div>
    <div style="display:flex;gap:6px"><input id="npc-in" autocomplete="off" maxlength="200" placeholder="скажи Арине…" onkeydown="event.stopPropagation();if(event.key==='Enter'){event.preventDefault();sendAction('npc',{line:this.value});this.value=''}" style="flex:1;background:#1a1712;border:1px solid #c8b08a55;color:#f3ead8;font-family:inherit;font-size:14px;padding:6px 8px;outline:none;border-radius:6px">
    <button onclick="const i=document.getElementById('npc-in');sendAction('npc',{line:i.value});i.value=''" style="background:#3a2f22;border:1px solid #c8b08a88;color:#f3ead8;font-family:inherit;font-weight:800;padding:6px 12px;border-radius:6px">➤</button></div>
  </div>`;
}

// ПРИВЕТСТВИЕ (creator 2026-12-02): a newcomer's first metro visit opens the creator's own words, once; closed by the button
function welcome(ctx, player) {
  const s = player.state ?? {}; if (s.welcomed || String(ctx.place.mintedFrom ?? ctx.place.id) !== "lobby") return "";
  return `<div style="position:fixed;inset:0;z-index:60;display:flex;align-items:flex-start;justify-content:center;padding:max(14px,7vh) 66px 14px 14px;box-sizing:border-box;background:rgba(4,5,7,.62);pointer-events:auto">
  <div style="width:min(440px,100%);max-height:calc(100vh - 28px);overflow:auto;box-sizing:border-box;background:linear-gradient(#26282a,#181a1b);border:2px solid #5a5f5c;box-shadow:inset 0 0 0 1px #0008,0 10px 40px #000c;border-radius:4px;padding:18px 20px 16px;font-family:inherit;color:#d8d4c8;position:relative">
    <div style="position:absolute;top:6px;left:6px;width:6px;height:6px;border-radius:50%;background:#6b6e6a;box-shadow:inset 0 1px 1px #000"></div><div style="position:absolute;top:6px;right:6px;width:6px;height:6px;border-radius:50%;background:#6b6e6a;box-shadow:inset 0 1px 1px #000"></div>
    <div style="font-size:12px;letter-spacing:5px;color:#9a9a8a;text-align:center">ЗДАРОВА</div>
    <div style="font-size:clamp(20px,6vh,30px);font-weight:900;letter-spacing:3px;color:#7fb2e0;text-align:center;margin:4px 0 clamp(4px,2vh,12px);text-shadow:0 2px 0 #000">COBALT FIELD</div>
    <div style="font-size:14px;line-height:1.5;color:#d8d4c8">Игра пока сырая, делаю её всего несколько дней. Пишите отзывы и идеи, что добавить.</div>
    <div style="font-size:14px;line-height:1.5;margin-top:10px;color:#e8c27a">Погнали.</div>
    <div style="font-size:13px;margin-top:4px;color:#9a9a8a;text-align:right">tenebris_1</div>
    <button onclick="sendAction('pick', { welcome: true })" style="display:block;width:100%;margin-top:14px;padding:12px 0;background:linear-gradient(#c8762a,#9a5418);border:1px solid #e09a4a;border-radius:3px;color:#fff;font-weight:900;font-size:16px;letter-spacing:3px;cursor:pointer">ИГРАТЬ</button>
  </div></div>`;
}

// РАЗРАБОТЧИК В МАТЧЕ (creator 2026-12-02): when tenebris_1 is in a match with you, a banner says so for 12 s after he is first seen there
const DEV_ID = "pa_9de45b835f50d39793df38dc9b01b2e4", DEV_SHOW = 12000; let devSeen = { place: null, at: 0 };
function devHere(ctx) {
  const pid = String(ctx.place.mintedFrom ?? ctx.place.id ?? "");
  if (pid === "lobby" || pid.startsWith("royale-hub")) { devSeen = { place: null, at: 0 }; return ""; }
  const here = (ctx.place.players ?? []).some((p) => p.userId === DEV_ID);
  const key = String(ctx.place.id);
  if (!here) { if (devSeen.place === key) devSeen = { place: null, at: 0 }; return ""; }
  if (devSeen.place !== key) devSeen = { place: key, at: ctx.now() };
  const t = ctx.now() - devSeen.at; if (t > DEV_SHOW) return "";
  const op = t < 400 ? t / 400 : t > DEV_SHOW - 800 ? (DEV_SHOW - t) / 800 : 1;
  return `<div style="position:fixed;top:22%;left:50%;transform:translateX(-50%);z-index:55;pointer-events:none;opacity:${op.toFixed(2)};width:min(460px,86vw);background:linear-gradient(#26282a,#181a1b);border:2px solid #c8762a;box-shadow:inset 0 0 0 1px #0008,0 8px 30px #000b;border-radius:4px;padding:10px 16px;text-align:center">
    <div style="font-size:11px;letter-spacing:4px;color:#9a9a8a">ВНИМАНИЕ</div>
    <div style="font-size:16px;font-weight:900;color:#e8c27a;margin-top:2px;text-shadow:0 2px 0 #000">В ЭТОМ МАТЧЕ РАЗРАБОТЧИК</div>
    <div style="font-size:24px;font-weight:900;letter-spacing:2px;color:#7fb2e0;text-shadow:0 2px 0 #000">tenebris_1!</div></div>`;
}

// ЗАПУСК (creator 2026-12-02): the countdown plate in the metro and over every screen; a press on a locked mode answers here
function launchBoard(ctx, player) {
  const t = Date.now(); if (t >= LAUNCH.end || String(ctx.place.mintedFrom ?? ctx.place.id ?? "").startsWith("royale-hub")) return ""; // the bunker menu fills the top: no plate there
  const s = player.state ?? {}, place = String(ctx.place.mintedFrom ?? ctx.place.id ?? ""), lobby = place === "lobby", left = launchLeft(t), live = t >= LAUNCH.start;
  const pulse = live ? 0.55 + 0.45 * Math.max(0, 1 - (left % 1000) / 250) : 0.55, dev = !modesLocked(player, t);
  const big = lobby ? 34 : 18;
  let h = `<div style="position:absolute;top:${lobby ? 64 : 10}px;left:50%;transform:translateX(-50%);pointer-events:none;text-align:center;padding:${lobby ? "10px 22px 12px" : "5px 14px 6px"};background:linear-gradient(#1b1e22f0,#0e1013f0);border:1px solid #4a4f56;border-top:2px solid #6a7078;border-radius:3px;box-shadow:0 3px 14px #000c, inset 0 0 0 1px #00000080;font-family:'DejaVu Sans Mono',monospace;min-width:${lobby ? 260 : 150}px">
    <div style="font:900 ${lobby ? 15 : 10}px sans-serif;letter-spacing:${lobby ? 6 : 3}px;color:#7fb2e0;text-shadow:0 0 8px #2a6ad0">COBALT FIELD</div>
    <div style="font-weight:900;font-size:${big}px;letter-spacing:3px;color:#e8c27a;text-shadow:0 0 ${6 + 10 * pulse}px rgba(220,120,40,${pulse})">${hms(left)}</div>
    <div style="font:700 ${lobby ? 12 : 9}px sans-serif;letter-spacing:2px;color:#d8d4c8">${live ? "скоро запуск" : "отсчёт пошёл"}</div>
    ${lobby ? `<div style="margin-top:6px;font:700 10px sans-serif;letter-spacing:2px;color:${dev ? "#4ade80" : "#c0503a"}">${dev ? "РАЗРАБУ ОТКРЫТО ВСЁ" : "РЕЖИМЫ ЗАКРЫТЫ ДО ЗАПУСКА"}</div>` : ""}
  </div>`;
  const now = ctx.now();
  if (s.launchLock && now - s.launchLock < 2500) h += `<div style="position:absolute;top:42%;left:50%;transform:translateX(-50%);pointer-events:none;padding:10px 18px;background:#1a0f0ce8;border:1px solid #8a3a28;border-radius:3px;color:#f0c8a0;font:900 14px sans-serif;letter-spacing:2px;white-space:nowrap;opacity:${1 - Math.max(0, (now - s.launchLock - 1800) / 700)}">ЗАКРЫТО, ДО ЗАПУСКА ${hms(left)}</div>`;
  return h;
}

// МИНИ-РЕЖИМЫ (creator 2026-12-02): the creator's launch block, the invite every player gets, the arena's own plate
const MINI_PLATE = "background:linear-gradient(#2a241a,#15110b);border:2px solid #c8b08a;box-shadow:inset 0 0 0 1px #00000088,0 6px 24px #000a;color:#f3ead8";
function miniAdmin(ctx, H, SB) {
  const ev = ctx.world.state?.miniEv, on = ev && MINI[ev.k];
  const cnt = on ? (ctx.world.players ?? []).filter((p) => String(p.place ?? "") === ev.k).length : 0;
  return H("МИНИ-РЕЖИМЫ") + `<div style="font-size:10px;opacity:.55">запускаешь только ты. всем падает инвайт: принять или нет</div>`
    + `<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px">${(MINI.order ?? []).map((k) => { const M = MINI[k], act = on && ev.k === k; return `<button onclick="sendAction('admin',{mini:'${k}'})" style="${SB(act ? "#3a4a10" : "#1f1a14", act ? "#b8f07a" : "#c8b08a55")};text-align:left;line-height:1.25"${on && !act ? " disabled" : ""}>${M.icon} ${M.name}<br><span style="font-weight:400;opacity:.6;font-size:9px">${M.blurb}</span></button>`; }).join("")}</div>`
    + (on ? `<div style="font-size:11px;color:#b8f07a;margin-top:4px">идёт: ${MINI[ev.k].name}, на арене ${cnt}</div><button onclick="sendAction('admin',{mini:''})" style="${SB("#3a1610", "#ff5a4a")};width:100%;margin-top:4px">ЗАКРЫТЬ МИНИ-РЕЖИМ</button>` : "");
}
function miniInvite(ctx, player) {
  const ev = ctx.world.state?.miniEv, s = player.state ?? {}; if (!ev || !MINI[ev.k] || s.miniSeen === ev.id || Date.now() > (ev.inviteUntil ?? 0)) return "";
  const pid = String(ctx.place?.mintedFrom ?? ctx.place?.id ?? ""); if (pid === ev.k || RAID_IDS.includes(pid)) return "";
  const M = MINI[ev.k], left = Math.max(0, Math.ceil(((ev.inviteUntil ?? 0) - Date.now()) / 1000));
  return `<div style="position:absolute;left:50%;top:18%;transform:translateX(-50%);z-index:80;width:min(340px,86vw);${MINI_PLATE};padding:12px 14px 12px;text-align:center;pointer-events:auto;animation:miniIn .35s ease-out">
<div style="font-size:10px;letter-spacing:3px;color:#ffd27a;font-weight:900">СОЗДАТЕЛЬ ЗОВЁТ</div>
<div style="font-size:24px;font-weight:900;letter-spacing:2px;margin:4px 0 2px">${M.icon} ${M.name}</div>
<div style="font-size:12px;opacity:.85">${M.blurb}</div>
<div style="font-size:10px;opacity:.55;margin-top:4px">своя арена, без ботов. ждёт ${left} с</div>
<div style="display:flex;gap:8px;margin-top:10px"><button onclick="sendAction('pick',{ev:'yes'})" style="pointer-events:auto;touch-action:manipulation;flex:1;background:#2f4a14;border:2px solid #b8f07a;color:#eaffd6;font-family:inherit;font-weight:900;font-size:15px;letter-spacing:2px;padding:11px 4px">ПРИНЯТЬ</button><button onclick="sendAction('pick',{ev:'no'})" style="pointer-events:auto;touch-action:manipulation;flex:1;background:#3a1610;border:2px solid #ff7a5a88;color:#ffd8cc;font-family:inherit;font-weight:900;font-size:15px;letter-spacing:2px;padding:11px 4px">ОТКЛОНИТЬ</button></div></div><style>@keyframes miniIn{from{transform:translate(-50%,-20px);opacity:0}to{transform:translate(-50%,0);opacity:1}}</style>`;
}
function miniHud(ctx) {
  const pid = String(ctx.place?.mintedFrom ?? ctx.place?.id ?? ""), M = MINI[pid]; if (!M) return "";
  const P = ctx.place?.state ?? {}, hl = P.hill;
  const hill = hl ? `<div style="display:flex;gap:10px;justify-content:center;font-size:14px;font-weight:900;margin-top:3px"><span style="color:#6ab0ff">АЛЬФА ${hl.blue ?? 0}</span><span style="opacity:.5">/ ${M.hill.win}</span><span style="color:#ff6a5a">ПРОТИВНИК ${hl.red ?? 0}</span></div><div style="font-size:10px;color:${hl.holder === "blue" ? "#6ab0ff" : hl.holder === "red" ? "#ff6a5a" : hl.holder === "contest" ? "#ffd27a" : "#c8b08a"}">${hl.holder === "blue" ? "гору держит АЛЬФА" : hl.holder === "red" ? "гору держит ПРОТИВНИК" : hl.holder === "contest" ? "бой за гору" : "гора ничья, встань в круг"}</div>` : "";
  const wait = P.phase === "waiting" ? `<div style="font-size:10px;color:#ffd27a;margin-top:2px">во второй команде пусто</div>` : "";
  return `<div style="position:absolute;left:50%;top:58px;transform:translateX(-50%);z-index:5;${MINI_PLATE};padding:4px 12px;text-align:center;pointer-events:none;white-space:nowrap"><div style="font-size:12px;font-weight:900;letter-spacing:2px">${M.icon} ${M.name}</div><div style="font-size:9px;opacity:.65">${M.blurb}</div>${hill}${wait}</div>`;
}
