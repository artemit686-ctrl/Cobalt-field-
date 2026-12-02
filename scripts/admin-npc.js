// АДМИН (creator 2026-12-02): ТУРЕЛЬ и ЗОМБИ-МАНЕКЕНЫ, only in solo copies and the range (no bots in multiplayer).
// state.kind: "turret" | "zombie". They hunt players; shot to 0 hp they fall and go.
import { raycast } from "builtin/physics";
import { hurt } from "./lib/armor.js";
const T = { range: 32, every: 380, dmg: 7 }; // турель: her picks
const Z = { speed: 2.6, reach: 1.6, every: 900, dmg: 18, sense: 60 }; // зомби: her picks
const TRACER = `fx
pop t burst=1 life=.08 size=.05 col=hdr(5,3.5,1.2) a=1>0 r=sprite(soft-disc,add)
pop f burst=1 life=.06 r=light(<1,.7,.3>,40,6)`;
function nearest(ctx, range) {
  let best = null, bd = range; const me = ctx.self.feetPosition;
  for (const p of ctx.place.players ?? []) { if (p.state?.dead) continue; const f = p.feetPosition, d = Math.hypot(f.x - me.x, f.z - me.z); if (d < bd) { bd = d; best = p; } }
  return best ? { p: best, d: bd } : null;
}
export function onSpawn(ctx) { ctx.self.state.hp ??= ctx.self.state.kind === "turret" ? 300 : 100; }
export function update(ctx, dt) {
  const b = ctx.self, s = b.state, now = ctx.now();
  if ((s.hp ?? 1) <= 0) { if (!s.gone) { s.gone = true; ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-metal-clank-collapse.mp3", position: b.feetPosition, volume: 0.8 }); ctx.after(1.2, "vanish"); } return; }
  if (s.kind === "turret") {
    const t = nearest(ctx, T.range); if (!t) return ctx.sleep(0.5);
    const me = b.feetPosition, to = t.p.feetPosition, yaw = Math.atan2(-(to.x - me.x), -(to.z - me.z)) * 180 / Math.PI;
    const head = ctx.getObject(b.id + "/head"); if (head && Math.abs((head.rotation?.yaw ?? 0) - yaw) > 2) head.rotation = { yaw };
    if (now < (s.nextAt ?? 0)) return; s.nextAt = now + T.every;
    const o = { x: me.x, y: me.y + 1.05, z: me.z }, aim = { x: to.x - o.x, y: to.y + 1.2 - o.y, z: to.z - o.z }, L = Math.hypot(aim.x, aim.y, aim.z);
    const hit = raycast(ctx, o, { x: aim.x / L, y: aim.y / L, z: aim.z / L }, { distance: L + 0.5, ignoreEntities: [b.id, b.id + "/head"] });
    if (hit && hit.id && hit.id !== t.p.id && hit.distance < L - 0.8) return; // a wall between
    ctx.emit("fx", { position: { x: o.x + aim.x / L * 0.8, y: o.y + aim.y / L * 0.8, z: o.z + aim.z / L * 0.8 }, script: TRACER });
    ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-ak74-rifle-gunshot-single.mp3", position: o, volume: 0.6, pitch: 1.15, maxDistance: 120 });
    hurt(t.p, T.dmg, false); t.p.state.lastBy = { id: b.id, name: "ТУРЕЛЬ", team: null, head: false, w: "pkm" }; t.p.state.hitAt = now; t.p.state.hitFrom = { x: me.x, z: me.z };
    return;
  }
  // ЗОМБИ: walk at the nearest player, swing when close
  const t = nearest(ctx, Z.sense), v = b.velocity ?? { x: 0, y: 0, z: 0 }, gy = (v.y ?? 0) + (ctx.place.gravity?.y ?? -24) * dt;
  if (!t) { b.velocity = { x: 0, y: gy, z: 0 }; return; }
  const me = b.feetPosition, to = t.p.feetPosition, dx = to.x - me.x, dz = to.z - me.z, d = Math.hypot(dx, dz) || 1;
  b.rotation = { yaw: Math.atan2(-dx, -dz) * 180 / Math.PI };
  if (d > Z.reach) b.velocity = { x: dx / d * Z.speed, y: gy, z: dz / d * Z.speed };
  else { b.velocity = { x: 0, y: gy, z: 0 }; if (now >= (s.nextAt ?? 0)) { s.nextAt = now + Z.every; hurt(t.p, Z.dmg, false); t.p.state.lastBy = { id: b.id, name: "ЗОМБИ", team: null, head: false, w: "knife" }; t.p.state.hitAt = now; t.p.state.hitFrom = { x: me.x, z: me.z }; ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-zombie-growl-bite-attack.mp3", position: me, volume: 0.8 }); } }
}
export function vanish(ctx) { ctx.destroy(ctx.self.id); }
