// A thrown grenade (creator's ask, 2026-11-28). It flies as a dynamic body, then:
// he: bursts after its fuse, hurts by distance through armor, walls shield; flash: whites out whoever looks at it;
// smoke: settles, then a 16 s cloud bots cannot see through; molly: bursts on the floor into a fire that burns, smoke puts it out.
import { raycast } from "builtin/physics";
import { hurt } from "./lib/armor.js";
import SHOP from "./lib/data/shop.yml";
const N = SHOP.nades, G = "cdn/moodboard-realistic-gritty/";
const SND = { he: G + "sfx-frag-grenade-explosion-close-heavy.mp3", flash: G + "sfx-flashbang-grenade-bang-sharp.mp3", ring: G + "sfx-ear-ringing-tinnitus-after-flashbang.mp3",
  smoke: G + "sfx-smoke-grenade-hiss-release.mp3", molly: G + "sfx-molotov-bottle-shatter-and-fire-whoosh.mp3", fire: G + "sfx-fire-burning-crackle-loop.mp3", bounce: G + "sfx-grenade-metal-bounce-on-concrete.mp3" };
const HE_FX = `fx
pop flash burst=1 life=.18 size=6 col=hdr(9,6,3) a=1>0 sz=$size*(.4>1.3) r=sprite(soft-disc,add)
pop fire burst=?low:18|34 on=sphere(.3) life=.25..0.5 v=sdir()*(5..10)+up(2) size=.5..1 acc=drag(4) col=hdr(5,2.6,.7)>hdr(1.4,.4,.1) a=1>0 sz=$size*(.6>1.6) rot=spin(.5) r=sprite(flame-wisp,add)
pop smoke burst=?low:10|22 on=sphere(.5) life=1.6..3 v=sdir()*(1.5..3.5)+up(1.5) size=1.2..2.2 acc=drag(1.6)+buoy(.5) col=<.22,.2,.18> a=0>.1:.7>.6:.45>0 sz=$size*(.6>2.2) rot=spin(.2) r=sprite(smoke-puff,alpha)
pop shrapnel burst=?low:14|30 life=.4..0.9 v=sdir()*(10..22)+up(3) size=.03..0.05 acc=grav() col=hdr(3,1.6,.6) a=1 floor=bounce(.2) r=sprite(ember,add,velocity,.03)
pop light burst=1 life=.35 r=light(<1,.6,.3>,120*(1>0),14)`;
const FLASH_FX = `fx
pop flash burst=1 life=.25 size=5 col=hdr(14,14,13) a=1>0 sz=$size*(.5>1.6) r=sprite(soft-disc,add)
pop sparks burst=?low:10|20 life=.2..0.45 v=sdir()*(4..9) size=.03..0.05 acc=grav()*.5 col=hdr(6,6,5) a=1>0 r=sprite(ember,add,velocity,.02)
pop light burst=1 life=.3 r=light(<1,1,.95>,260*(1>0),22)`;
const SMOKE_FX = `fx
pop cloud n=?low:26|ultra:70|42 on=sphere(%r|4).c(1.4) life=4..6 v=sdir()*(.1..0.3) size=2.6..3.6 acc=drag(1)+curl(.2)*.2 col=<.62,.63,.64>><.55,.56,.58> a=0>.15:.92>.8:.92>0 sz=$size*(.8>1.15) rot=spin(.05) r=sprite(smoke-puff,alpha)
pop hiss rate=?low:4|8 life=1..1.6 v=up(1.2)+sdir()*.6 size=.5..0.9 acc=buoy(.4)+drag(1) col=<.7,.7,.72> a=0>.2:.7>0 sz=$size*(.5>2.5) r=sprite(smoke-puff,alpha)`;
const FIRE_FX = `fx
pop flame rate=?low:30|60 on=disc(%r|3) life=.5..0.9 v=up(1.6..2.6)+cone(20)*(.2..0.5) size=.35..0.7 acc=curl(.5)+buoy(1.6)+drag(1.4) sz=$size*(.5>1:.25>.2) col=hdr(4.6,2.6,.8)>.4:hdr(2.6,1,.2)>hdr(.8,.2,.05) a=0>.12:1>.7:.8>0 rot=spin(.3) r=sprite(flame-wisp,add)
pop smoke rate=?low:3|6 on=disc(%r|3) life=2..3 v=up(2) size=.8..1.4 acc=buoy(.8)+drag(.7) sz=$size*(.7>2.5) col=<.12,.1,.09> a=0>.2:.4>.6:.25>0 r=sprite(smoke-puff,alpha)
pop glow n=1 at=disc(.2).c(.5) r=light(<1,.55,.2>,flick(6,.3)*22,9)`;
const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
// everyone who can be hurt here: people in the fight and bots
function soldiers(ctx, at, r) {
  const out = [];
  for (const p of ctx.place.players) if (p.state.team && !p.state.dead && p.state.menu === false && d3(p.feetPosition, at) < r + 1) out.push(p);
  for (const q of ctx.query({ tags: ["bot"], center: at, radius: r + 1 })) if (!q.state.dead) out.push(ctx.getObject(q.id) ?? q);
  return out;
}
const clear = (ctx, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz) || 1; const h = raycast(ctx, a, { x: dx / l, y: dy / l, z: dz / l }, { distance: l, ignoreEntities: [ctx.self.id], bodies: "static" }); return !h || h.distance > l - 0.4; };
function credit(ctx, t, before) {
  const st = ctx.self.state;
  t.state.lastBy = { id: st.owner, name: st.ownerName, team: st.team, w: st.kind }; t.state.hitDmg = Math.max(0, Math.round((before ?? 0) - Math.max(0, t.state.hp ?? 0))); t.state.hitAt = ctx.now(); t.state.hitFrom = { x: ctx.self.feetPosition.x, z: ctx.self.feetPosition.z }; t.state.hitPow = 420;
  if (before > 0 && t.state.hp <= 0 && t.state.team !== st.team) { const o = ctx.getObject(st.owner); if (o && Array.isArray(o.state.owned)) { o.state.money = Math.min(SHOP.maxMoney, (o.state.money ?? 0) + SHOP.killReward); o.state.km = ctx.now(); } }
}
export function onSpawn(ctx) {
  const k = ctx.self.state.kind;
  if (k === "he" || k === "flash") ctx.after(N.fuseMs[k] / 1000, "pop");
  if (k === "smoke") ctx.after(2.4, "pop"); // it settles by then; update pops it sooner if it rests
  if (k === "molly") ctx.after(3, "pop"); // a bottle that never met the floor still bursts
}
export function onCollide(ctx, other, contact) {
  const st = ctx.self.state; if (st.done) return;
  const now = ctx.now();
  if (now - (st.bounceAt ?? 0) > 150) { st.bounceAt = now; ctx.emit("playSound", { clip: SND.bounce, position: ctx.self.feetPosition, volume: 0.5, maxDistance: 40 }); }
  if (st.kind === "molly" && (contact?.normal?.y ?? 1) > 0.55) pop(ctx); // glass on the floor: fire
}
export function update(ctx, dt) {
  const st = ctx.self.state, now = ctx.now();
  if (st.kind === "smoke" && !st.done) { const v = ctx.self.velocity; st.age = (st.age ?? 0) + dt; if (st.age > 0.8 && Math.hypot(v.x, v.y, v.z) < 0.4) pop(ctx); return; }
  if (st.kind === "molly" && st.done && st.burnUntil) {
    if (now >= st.burnUntil || ctx.query({ tags: ["smoke"], center: ctx.self.feetPosition, radius: N.molly.radius + 3 }).length) { if (st.fireId) ctx.destroy(st.fireId); ctx.destroy(ctx.self.id); return; }
    if (now < (st.tickAt ?? 0)) return; st.tickAt = now + 500;
    const at = ctx.self.feetPosition;
    for (const t of soldiers(ctx, at, N.molly.radius)) {
      const p = t.feetPosition; if (Math.hypot(p.x - at.x, p.z - at.z) > N.molly.radius || Math.abs(p.y - at.y) > 1.6) continue;
      const before = t.state.hp ?? 100; if (!t.state.god) t.state.hp -= N.molly.dps * 0.5; credit(ctx, t, before);
    }
    return;
  }
  ctx.sleep(0.25);
}
export function pop(ctx) {
  const st = ctx.self.state; if (st.done) return; st.done = true;
  const at = { ...ctx.self.feetPosition }, k = st.kind, now = ctx.now();
  const up = { x: at.x, y: at.y + 0.3, z: at.z };
  if (k === "he") {
    ctx.emit("fx", { position: up, script: HE_FX });
    ctx.emit("playSound", { clip: SND.he, position: at, volume: 1, maxDistance: 160 });
    ctx.emit("shockwave", { position: at, speed: 30, thickness: 1.5, intensity: 0.6 }, { audience: { nearby: at, radius: 40 } });
    ctx.emit("screenShake", { intensity: 0.5, duration: 0.4 }, { audience: { nearby: at, radius: 18 } });
    ctx.emit("decal", { position: at, normal: { x: 0, y: 1, z: 0 }, texture: "cdn/decal-scorch-mark-blast.png", size: 2.2, lifetime: 20 });
    for (const t of soldiers(ctx, at, N.he.radius)) {
      const chest = { x: t.feetPosition.x, y: t.feetPosition.y + 1.1, z: t.feetPosition.z }, d = d3(chest, up);
      if (d > N.he.radius || !clear(ctx, up, chest)) continue;
      const before = t.state.hp ?? 100; hurt(t, Math.round(N.he.dmg * Math.pow(1 - d / N.he.radius, 1.3)), false); credit(ctx, t, before);
    }
    ctx.destroy(ctx.self.id); return;
  }
  if (k === "flash") {
    ctx.emit("fx", { position: up, script: FLASH_FX });
    ctx.emit("playSound", { clip: SND.flash, position: at, volume: 1, maxDistance: 120 });
    for (const t of soldiers(ctx, up, N.flash.radius)) {
      const eye = { x: t.feetPosition.x, y: t.feetPosition.y + 1.6, z: t.feetPosition.z }, d = d3(eye, up);
      if (d > N.flash.radius || !clear(ctx, up, eye)) continue;
      // facing: a player's look from the camera yaw, a bot's from its body; looking away still dims the world a little
      const yaw = ((t.camera?.rotation?.yaw ?? t.rotation?.yaw ?? 0) * Math.PI) / 180, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      const tx = (up.x - eye.x) / (d || 1), tz = (up.z - eye.z) / (d || 1), face = fx * tx + fz * tz;
      const str = (1 - d / N.flash.radius) * (face > 0.3 ? 1 : face > -0.2 ? 0.55 : 0.2), sec = Math.max(0.4, N.flash.maxSec * Math.min(1, str * 1.4));
      t.state.blindUntil = now + sec * 1000; t.state.blindSec = sec;
      if (t.tags?.includes?.("player") || t.isLocal != null) {
        ctx.emit("screenFlash", { color: "#ffffff", duration: sec, intensity: Math.min(1, str * 1.5) }, { audience: { player: t.id } });
        if (str > 0.4) ctx.emit("playSound", { clip: SND.ring, volume: 0.6 * str }, { audience: { player: t.id } });
      }
    }
    ctx.destroy(ctx.self.id); return;
  }
  if (k === "smoke") {
    ctx.spawn({ feetPosition: at, tags: ["smoke"], state: { r: N.smoke.radius }, fx: { script: SMOKE_FX, params: { r: N.smoke.radius } }, lifetime: N.smoke.sec,
      audio: { clip: SND.smoke, gain: 0.5, spatial: true, maxDistance: 40 } });
    ctx.destroy(ctx.self.id); return;
  }
  if (k === "molly") {
    if (ctx.query({ tags: ["smoke"], center: at, radius: N.molly.radius + 3 }).length) { ctx.emit("playSound", { clip: SND.smoke, position: at, volume: 0.5 }); ctx.destroy(ctx.self.id); return; }
    ctx.emit("playSound", { clip: SND.molly, position: at, volume: 0.9, maxDistance: 80 });
    const ground = raycast(ctx, { x: at.x, y: at.y + 0.5, z: at.z }, { x: 0, y: -1, z: 0 }, { distance: 6, ignoreEntities: [ctx.self.id], bodies: "static" });
    const g = ground ? ground.position : at;
    st.fireId = ctx.spawn({ feetPosition: g, tags: ["fire"], fx: { script: FIRE_FX, params: { r: N.molly.radius } }, lifetime: N.molly.sec + 1, audio: { clip: SND.fire, loop: true, gain: 0.6, spatial: true, maxDistance: 35 } });
    ctx.self.visible = false; ctx.self.velocity = { x: 0, y: 0, z: 0 };
    ctx.self.feetPosition = g;
    st.burnUntil = now + N.molly.sec * 1000;
  }
}
