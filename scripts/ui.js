// The HUD: score and tickets on top, crosshair and hitmarker, hurt arrow, health bottom-left,
// magazine bottom-left above it (the right side is your thumbs'), the feed, banners for each phase.

// ---- touch buttons: drawn here so each player can drag them and size them (saved in player.state.pad) ----
const PAD = {
  fire: { label: "ОГОНЬ", x: 80, y: 70, d: 96, hot: true },
  aim: { label: "ПРИЦЕЛ", x: 67, y: 85, d: 66 },
  reload: { label: "ПЕРЕЗАР", x: 80, y: 44, d: 62 },
  jump: { label: "ПРЫЖОК", x: 91, y: 89, d: 62 },
  crouch: { label: "ПРИСЕД", x: 55, y: 89, d: 62 },
  sprint: { label: "БЕГ", x: 67, y: 62, d: 60 },
  swap: { label: "СМЕНА", x: 91, y: 62, d: 58 },
  fly: { label: "ПОЛЁТ", x: 91, y: 38, d: 58 },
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
function touchPad(s) {
  const L = s.pad ?? {}, size = L.size ?? 1, alpha = L.alpha ?? 0.75, edit = !!s.padEdit;
  let h = `<div class="tpad" style="position:absolute;inset:0">`;
  for (const [k, b] of Object.entries(PAD)) {
    const at = grab?.k === k ? grab : L[k] ?? b, d = Math.round(b.d * size);
    const on = k === "aim" ? s.ads : k === "crouch" ? s.crouch : k === "sprint" ? s.sprint : k === "fly" ? s.flying : false;
    const bg = b.hot ? `oklch(0.45 0.16 30 / ${alpha})` : on ? `oklch(0.62 0.1 75 / ${alpha})` : `oklch(0.22 0.02 80 / ${alpha * 0.8})`;
    const ev = edit
      ? `onpointerdown="padGrab(event,'${k}')" onpointermove="padMove(event)" onpointerup="padDrop()" onpointercancel="padDrop()"`
      : `onpointerdown="padDown(event,'${k}')" onpointerup="padUp(event,'${k}')" onpointercancel="padUp(event,'${k}')" onpointerleave="padUp(event,'${k}')"`;
    h += `<button id="pad-${k}" data-interactive ${ev} style="pointer-events:auto;touch-action:none;position:absolute;left:${at.x}%;top:${at.y}%;width:${d}px;height:${d}px;transform:translate(-50%,-50%);border-radius:50%;background:${bg};border:2px ${edit ? "dashed oklch(0.9 0.15 85)" : `solid oklch(0.85 0.1 75 / ${Math.min(1, alpha + 0.15)})`};color:oklch(0.96 0.03 85 / ${Math.min(1, alpha + 0.25)});font-family:inherit;font-weight:800;font-size:${Math.round(Math.max(10, d * 0.17))}px;letter-spacing:.03em;user-select:none;-webkit-user-select:none">${b.label}</button>`;
  }
  if (edit) {
    h += `<div data-interactive style="pointer-events:auto;position:absolute;left:50%;top:14px;transform:translateX(-50%);background:#1a160fee;border:2px solid #c8b08a;padding:10px 14px;display:flex;flex-direction:column;gap:8px;min-width:280px;font-size:13px">
      <div style="font-weight:800;letter-spacing:2px;color:#ffd9a0">НАСТРОЙКА КНОПОК</div>
      <div style="opacity:.8">тащи любую кнопку пальцем туда, где удобно</div>
      <label style="display:flex;align-items:center;gap:8px">РАЗМЕР <input type="range" min="0.6" max="1.8" step="0.05" value="${size}" onchange="padSet({ size: +this.value })" style="flex:1"></label>
      <label style="display:flex;align-items:center;gap:8px">ПРОЗРАЧН. <input type="range" min="0.2" max="1" step="0.05" value="${alpha}" onchange="padSet({ alpha: +this.value })" style="flex:1"></label>
      <div style="display:flex;gap:6px">
        <button onclick="padSet({ reset: true })" style="flex:1;padding:7px;background:#3a2f22;border:1px solid #c8b08a88;color:#f3ead8;font-family:inherit">СБРОС</button>
        <button onclick="padSet({ keys: true })" style="flex:1;padding:7px;background:#3a2f22;border:1px solid #c8b08a88;color:#f3ead8;font-family:inherit">КЛАВИШИ</button>
        <button onclick="padSet({ edit: false })" style="flex:1;padding:7px;background:#5a7a3a;border:1px solid #c8e08a;color:#fff;font-family:inherit;font-weight:800">ГОТОВО</button>
      </div></div>`;
  }
  return h + `</div>`;
}
// the main menu: drawn from the first frame of a visit, the world circling behind it
const EMBLEM = "/cdn/value.ef071f652a481f08cdedd06d777cce597d677750724ad0f05450ffa0e9f72ff5.png";
function mainMenu(P, people) {
  const ph = P.phase ?? "waiting", live = ph === "live" || ph === "ending";
  const btn = (label, on, main) => `<button ${on} style="pointer-events:auto;touch-action:none;display:block;width:${main ? "min(260px,62vw)" : "min(200px,50vw)"};margin:${main ? "0 0 1.4vh" : "0 0 1vh"};padding:${main ? "min(14px,2vh)" : "min(9px,1.3vh)"} 0;background:${main ? "oklch(0.45 0.16 30 / 0.92)" : "#1a160fcc"};border:${main ? 2 : 1}px solid ${main ? "#f3ead8" : "#c8b08a88"};color:#f3ead8;font-family:inherit;font-size:${main ? "min(22px,3.4vh)" : "min(14px,2.4vh)"};font-weight:800;letter-spacing:${main ? 4 : 2}px;text-align:left;padding-left:18px">${label}</button>`;
  return `<style>@keyframes mm-in{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:none}}@keyframes mm-blink{50%{opacity:.35}}@media (pointer:coarse){.mm-key{display:none}}@media (max-height:640px){.mm-emb{width:min(80px,13vh)!important;height:min(80px,13vh)!important}.mm-title{font-size:min(30px,11vh)!important}.mm-btns{display:flex;gap:8px;flex-wrap:wrap}.mm-btns button{width:auto!important;margin:0!important;padding:9px 16px!important;font-size:14px!important;letter-spacing:2px!important}}</style>
  <div style="position:fixed;inset:0;font-family:inherit;color:#f3ead8;text-shadow:0 2px 4px #000c;background:linear-gradient(90deg,#0b0906f2 0%,#0b0906c0 38%,#0b090630 70%,transparent 100%),linear-gradient(0deg,#000a,transparent 30%)">
    <div style="position:absolute;left:max(5vw,12px);top:50%;transform:translateY(-50%);max-width:min(78vw,calc(100vw - 70px));animation:mm-in .6s ease-out both">
      <img class="mm-emb" src="${EMBLEM}" style="width:min(120px,15vh);height:min(120px,15vh);filter:invert(1) sepia(.35) brightness(.9) drop-shadow(0 0 10px #000);opacity:.92">
      <div style="font-size:min(12px,2vh);letter-spacing:4px;color:#c8b08a;margin-top:4px">ОТРЯД АЛЬФА · 3 НА 3</div>
      <div class="mm-title" style="font-size:min(44px,8.5vw,7vh);font-weight:900;letter-spacing:4px;line-height:1.05;margin:4px 0">ОПЕРАЦИЯ<br>ТИШИНА</div>
      <div style="width:220px;height:2px;background:linear-gradient(90deg,oklch(0.72 0.17 30),transparent);margin:1vh 0 2.2vh"></div>
      <div class="mm-btns">${btn("▶ ИГРАТЬ", `onpointerdown="padDown(event,'play')" onpointerup="padUp(event,'play')" onpointercancel="padUp(event,'play')"`, true)}
      ${btn("⚙ КНОПКИ", `onclick="padDown(event,'play');padUp(event,'play');padSet({ edit: true })"`)}
      ${btn("⌨ КЛАВИШИ", `onclick="padSet({ keys: true })"`)}</div>
      <div style="font-size:min(11px,1.9vh);opacity:.7;margin-top:1.2vh;letter-spacing:1px">${live ? `<span style="color:oklch(0.72 0.17 30);animation:mm-blink 1.4s infinite">●</span> идёт бой · раунд ${P.round ?? 1}` : "база ждёт · бой начнётся по твоей команде"} · бойцов здесь: ${people}</div>
    </div>
    <div class="mm-key" style="position:absolute;right:70px;bottom:12px;font-size:10px;opacity:.5;letter-spacing:2px">ENTER — ИГРАТЬ</div>
  </div>`;
}
const AL = "oklch(0.8 0.12 230)", EN = "oklch(0.72 0.17 30)";
export default function render(ctx, player) {
  const P = ctx.place.state ?? {}, s = player.state ?? {}, now = ctx.now();
  if (s.menu !== false) return mainMenu(P, ctx.place.players?.length ?? 1);
  const me = s.team ?? "blue", them = me === "blue" ? "red" : "blue";
  const wins = P.wins ?? { blue: 0, red: 0 }, tk = P.tickets ?? { blue: 20, red: 20 }, max = 20;
  const phase = P.phase ?? "waiting";
  const bar = (n, c, flip) => `<div style="width:120px;height:6px;background:#0007;border:1px solid #fff3;${flip ? "transform:scaleX(-1)" : ""}"><div style="height:100%;width:${(n / max) * 100}%;background:${c}"></div></div>`;
  let h = `<style>.tpad{display:none}@media (pointer:coarse){.tpad{display:block}}</style><div style="position:fixed;inset:0;pointer-events:none;font-family:inherit;color:#f3ead8;text-shadow:0 1px 2px #000a">`;
  // top: rounds and tickets
  h += `<div style="position:absolute;top:10px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;background:#1a160fcc;padding:6px 12px;border:1px solid #c8b08a55">
    <div style="text-align:right"><div style="font-size:11px;color:${AL}">АЛЬФА · ${tk[me]}</div>${bar(tk[me], AL, true)}</div>
    <div style="font-size:22px;font-weight:800;letter-spacing:2px">${wins[me]}<span style="opacity:.5"> : </span>${wins[them]}</div>
    <div><div style="font-size:11px;color:${EN}">${tk[them]} · ПРОТИВНИК</div>${bar(tk[them], EN)}</div></div>
    <div style="position:absolute;top:64px;left:50%;transform:translateX(-50%);font-size:11px;opacity:.7">РАУНД ${P.round ?? 1} · ДО 3 ПОБЕД</div>`;
  // the scope: black tube, the glass, a thin cross with mil dots
  if (s.scoped && !s.dead) h += `<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 50%, transparent 0, transparent 41vh, #000c 41.5vh, #000 43vh)"></div>
    <div style="position:absolute;left:50%;top:50%;width:84vh;height:84vh;transform:translate(-50%,-50%);border-radius:50%;box-shadow:inset 0 0 6vh #000a">
      <div style="position:absolute;left:0;right:0;top:50%;height:1px;background:#000"></div><div style="position:absolute;top:0;bottom:0;left:50%;width:1px;background:#000"></div>
      <div style="position:absolute;left:0;width:30%;top:50%;height:3px;margin-top:-1px;background:#000"></div><div style="position:absolute;right:0;width:30%;top:50%;height:3px;margin-top:-1px;background:#000"></div>
      <div style="position:absolute;bottom:0;height:30%;left:50%;width:3px;margin-left:-1px;background:#000"></div>
      ${[-3, -2, -1, 1, 2, 3].map((i) => `<div style="position:absolute;left:calc(50% + ${i * 4}vh - 2px);top:calc(50% - 2px);width:4px;height:4px;border-radius:50%;background:#000"></div><div style="position:absolute;top:calc(50% + ${i * 4}vh - 2px);left:calc(50% - 2px);width:4px;height:4px;border-radius:50%;background:#000"></div>`).join("")}
      <div style="position:absolute;left:50%;top:50%;width:3px;height:3px;margin:-1px;background:#e0302a;border-radius:50%"></div></div>`;
  // crosshair (hidden on the red dot), hitmarker
  if (!s.ads && !s.dead) {
    const g = 7, l = 7;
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
  // health and ammo, bottom-left (right side belongs to the thumb buttons)
  const hp = Math.max(0, Math.round(s.hp ?? 100)), mag = s.mag ?? 30, res = s.reserve ?? 360, sn = s.weapon === "sniper", cap = sn ? 5 : 30;
  h += `<div style="position:absolute;left:18px;bottom:150px;background:#1a160fcc;border:1px solid #c8b08a55;padding:8px 10px;min-width:170px">
    <div style="display:flex;justify-content:space-between;font-size:12px"><span>ЗДОРОВЬЕ</span><span>${hp}</span></div>
    <div style="height:7px;background:#0008;margin:3px 0 8px"><div style="height:100%;width:${hp}%;background:${hp < 35 ? "#e5483a" : "#d8c49a"}"></div></div>
    <div style="font-size:11px;letter-spacing:2px;opacity:.8;margin-bottom:2px">${sn ? "СНАЙПЕРКА · ЗАТВОР" : "M4 · АВТОМАТ"} <span style="opacity:.6">[Q / СМЕНА]</span></div>
    <div style="display:flex;align-items:flex-end;gap:8px"><span style="font-size:30px;font-weight:800;line-height:1;color:${mag <= (sn ? 1 : 5) ? "#ff6a4a" : "#f3ead8"}">${mag}</span><span style="opacity:.7">/ ${res}</span></div>
    <div style="display:flex;gap:2px;margin-top:5px">${Array.from({ length: cap }, (_, i) => `<div style="width:${sn ? 8 : 3}px;height:9px;background:${i < mag ? "#d8b46a" : "#ffffff22"}"></div>`).join("")}</div>
    ${s.reloading ? `<div style="font-size:12px;color:#ffd27a;margin-top:4px">ПЕРЕЗАРЯДКА…</div>` : s.mag === 0 ? `<div style="font-size:12px;color:#ff6a4a;margin-top:4px">ПУСТО · ПЕРЕЗАРЯДИ</div>` : ""}
    ${s.crouch ? `<div style="font-size:11px;opacity:.7;margin-top:3px">ПРИСЕД</div>` : ""}</div>`;
  // kill feed, top-left
  const feed = (P.feed ?? []).filter((f) => now - f.at < 7000);
  h += `<div style="position:absolute;left:14px;top:${62}px;font-size:12px;display:flex;flex-direction:column;gap:3px">${feed.map((f) => `<div style="background:#000a;padding:2px 7px"><span style="color:${f.kt === me ? AL : EN}">${f.k}</span> ${f.head ? "⌖" : "▸"} <span style="color:${f.vt === me ? AL : EN}">${f.v}</span></div>`).join("")}</div>`;
  // banners
  const banner = (big, small, c = "#f3ead8") => `<div style="position:absolute;left:0;right:0;top:32%;text-align:center"><div style="display:inline-block;background:#120f0add;border-top:2px solid ${c};border-bottom:2px solid ${c};padding:12px 40px"><div style="font-size:34px;font-weight:800;letter-spacing:3px;color:${c}">${big}</div><div style="font-size:14px;opacity:.85;margin-top:4px">${small}</div></div></div>`;
  if (phase === "over" && now - (P.waitSince ?? 0) < 5000) h += banner(wins[me] > wins[them] ? "МАТЧ ВЫИГРАН" : "МАТЧ ПРОИГРАН", `${wins[me]} : ${wins[them]} · НАЧАТЬ МАТЧ в углу — ещё раз`, wins[me] > wins[them] ? AL : EN);
  else if (phase === "ending") h += banner(P.winner === me ? "РАУНД ЗА НАМИ" : "РАУНД ПОТЕРЯН", `счёт ${wins[me]} : ${wins[them]}`, P.winner === me ? AL : EN);
  if (s.dead) h += `<div style="position:absolute;left:0;right:0;top:58%;text-align:center;font-size:18px;color:#ff8a6a">УБИТ${s.killedBy ? ` · ${s.killedBy.name}` : ""}</div>`;
  h += touchPad(s);
  // the fox is near: one pink button to pat her (F on a keyboard)
  if (s.nearFox) h += `<button onpointerdown="padDown(event,'pet')" onpointerup="padUp(event,'pet')" onpointercancel="padUp(event,'pet')" style="pointer-events:auto;touch-action:none;position:absolute;left:50%;top:66%;transform:translateX(-50%);background:oklch(0.62 0.16 350 / 0.85);border:2px solid #ffd6e6;border-radius:22px;color:#fff;font-size:15px;font-weight:800;letter-spacing:1px;padding:10px 18px;font-family:inherit">🦊 ПОГЛАДИТЬ ЛИСИЧКУ</button>`;
  // start the match: top-left corner, while no fight runs
  if (phase === "waiting" || phase === "over") h += `<button onpointerdown="padDown(event,'start')" onpointerup="padUp(event,'start')" onpointercancel="padUp(event,'start')" style="pointer-events:auto;touch-action:none;position:absolute;top:10px;left:14px;background:oklch(0.45 0.16 30 / 0.9);border:2px solid #f3ead8aa;color:#f3ead8;font-size:15px;font-weight:800;letter-spacing:1px;padding:11px 18px;font-family:inherit">▶ ${phase === "over" ? "НОВЫЙ МАТЧ" : "НАЧАТЬ МАТЧ"}</button>`;
  // stop the match: same corner while a fight runs
  if (phase === "live" || phase === "ending") h += `<button onpointerdown="padDown(event,'stop')" onpointerup="padUp(event,'stop')" onpointercancel="padUp(event,'stop')" style="pointer-events:auto;touch-action:none;position:absolute;top:10px;left:14px;background:#1a160fcc;border:1px solid #c8b08a88;color:#f3ead8;font-size:12px;font-weight:800;letter-spacing:1px;padding:7px 10px;font-family:inherit">■ СТОП</button>`;
  // settings: move and size the touch buttons, keys in Spawn's settings
  h += `<button onclick="padSet({ edit: ${!s.padEdit} })" style="pointer-events:auto;position:absolute;top:10px;right:104px;background:#1a160fcc;border:1px solid #c8b08a88;color:#f3ead8;font-size:12px;padding:7px 10px;font-family:inherit">⚙ КНОПКИ</button>`;
  // full screen toggle, top-right corner
  h += `<button onclick="(function(b){var d=document,e=d.documentElement;if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d);return}var f=e.requestFullscreen||e.webkitRequestFullscreen;var no=function(){b.textContent='открой в Chrome';setTimeout(function(){b.textContent='⛶ ЭКРАН'},2500)};if(!f||d.fullscreenEnabled===false){no();return}try{var r=f.call(e,{navigationUI:'hide'});if(r&&r.catch)r.catch(no)}catch(x){no()}})(this)" style="pointer-events:auto;position:absolute;top:10px;right:14px;background:#1a160fcc;border:1px solid #c8b08a88;color:#f3ead8;font-size:12px;padding:7px 10px;font-family:inherit">⛶ ЭКРАН</button>`;
  return h + `</div>`;
}
