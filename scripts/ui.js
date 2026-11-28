// The HUD: score and tickets on top, crosshair and hitmarker, hurt arrow, health bottom-left,
// magazine bottom-left above it (the right side is your thumbs'), the feed, banners for each phase.
const AL = "oklch(0.8 0.12 230)", EN = "oklch(0.72 0.17 30)";
export default function render(ctx, player) {
  const P = ctx.place.state ?? {}, s = player.state ?? {}, now = ctx.now();
  const me = s.team ?? "blue", them = me === "blue" ? "red" : "blue";
  const wins = P.wins ?? { blue: 0, red: 0 }, tk = P.tickets ?? { blue: 20, red: 20 }, max = 20;
  const phase = P.phase ?? "waiting";
  const bar = (n, c, flip) => `<div style="width:120px;height:6px;background:#0007;border:1px solid #fff3;${flip ? "transform:scaleX(-1)" : ""}"><div style="height:100%;width:${(n / max) * 100}%;background:${c}"></div></div>`;
  let h = `<div style="position:fixed;inset:0;pointer-events:none;font-family:inherit;color:#f3ead8;text-shadow:0 1px 2px #000a">`;
  // top: rounds and tickets
  h += `<div style="position:absolute;top:10px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;background:#1a160fcc;padding:6px 12px;border:1px solid #c8b08a55">
    <div style="text-align:right"><div style="font-size:11px;color:${AL}">АЛЬФА · ${tk[me]}</div>${bar(tk[me], AL, true)}</div>
    <div style="font-size:22px;font-weight:800;letter-spacing:2px">${wins[me]}<span style="opacity:.5"> : </span>${wins[them]}</div>
    <div><div style="font-size:11px;color:${EN}">${tk[them]} · ПРОТИВНИК</div>${bar(tk[them], EN)}</div></div>
    <div style="position:absolute;top:64px;left:50%;transform:translateX(-50%);font-size:11px;opacity:.7">РАУНД ${P.round ?? 1} · ДО 3 ПОБЕД</div>`;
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
  const hp = Math.max(0, Math.round(s.hp ?? 100)), mag = s.mag ?? 30, res = s.reserve ?? 120;
  h += `<div style="position:absolute;left:18px;bottom:150px;background:#1a160fcc;border:1px solid #c8b08a55;padding:8px 10px;min-width:170px">
    <div style="display:flex;justify-content:space-between;font-size:12px"><span>ЗДОРОВЬЕ</span><span>${hp}</span></div>
    <div style="height:7px;background:#0008;margin:3px 0 8px"><div style="height:100%;width:${hp}%;background:${hp < 35 ? "#e5483a" : "#d8c49a"}"></div></div>
    <div style="display:flex;align-items:flex-end;gap:8px"><span style="font-size:30px;font-weight:800;line-height:1;color:${mag <= 5 ? "#ff6a4a" : "#f3ead8"}">${mag}</span><span style="opacity:.7">/ ${res}</span></div>
    <div style="display:flex;gap:2px;margin-top:5px">${Array.from({ length: 30 }, (_, i) => `<div style="width:3px;height:9px;background:${i < mag ? "#d8b46a" : "#ffffff22"}"></div>`).join("")}</div>
    ${s.reloading ? `<div style="font-size:12px;color:#ffd27a;margin-top:4px">ПЕРЕЗАРЯДКА…</div>` : s.mag === 0 ? `<div style="font-size:12px;color:#ff6a4a;margin-top:4px">ПУСТО · ПЕРЕЗАРЯДИ</div>` : ""}
    ${s.crouch ? `<div style="font-size:11px;opacity:.7;margin-top:3px">ПРИСЕД</div>` : ""}</div>`;
  // kill feed, top-left
  const feed = (P.feed ?? []).filter((f) => now - f.at < 7000);
  h += `<div style="position:absolute;left:14px;top:12px;font-size:12px;display:flex;flex-direction:column;gap:3px">${feed.map((f) => `<div style="background:#000a;padding:2px 7px"><span style="color:${f.kt === me ? AL : EN}">${f.k}</span> ${f.head ? "⌖" : "▸"} <span style="color:${f.vt === me ? AL : EN}">${f.v}</span></div>`).join("")}</div>`;
  // banners
  const banner = (big, small, c = "#f3ead8") => `<div style="position:absolute;left:0;right:0;top:32%;text-align:center"><div style="display:inline-block;background:#120f0add;border-top:2px solid ${c};border-bottom:2px solid ${c};padding:12px 40px"><div style="font-size:34px;font-weight:800;letter-spacing:3px;color:${c}">${big}</div><div style="font-size:14px;opacity:.85;margin-top:4px">${small}</div></div></div>`;
  if (phase === "waiting") h += banner("ОПЕРАЦИЯ ТИШИНА", "захвати долину: 5 на 5, до 3 побед · жми ОГОНЬ, чтобы начать");
  else if (phase === "over") h += banner(wins[me] > wins[them] ? "МАТЧ ВЫИГРАН" : "МАТЧ ПРОИГРАН", `${wins[me]} : ${wins[them]} · жми ОГОНЬ для нового матча`, wins[me] > wins[them] ? AL : EN);
  else if (phase === "ending") h += banner(P.winner === me ? "РАУНД ЗА НАМИ" : "РАУНД ПОТЕРЯН", `счёт ${wins[me]} : ${wins[them]}`, P.winner === me ? AL : EN);
  if (s.dead) h += `<div style="position:absolute;left:0;right:0;top:58%;text-align:center;font-size:18px;color:#ff8a6a">УБИТ${s.killedBy ? ` · ${s.killedBy.name}` : ""}</div>`;
  // full screen toggle, top-right corner
  h += `<button onclick="document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()" style="pointer-events:auto;position:absolute;top:10px;right:14px;background:#1a160fcc;border:1px solid #c8b08a88;color:#f3ead8;font-size:12px;padding:7px 10px;font-family:inherit">⛶ ЭКРАН</button>`;
  return h + `</div>`;
}
