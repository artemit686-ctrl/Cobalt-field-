// НУСА bosses: what all four share. Prey and leash, walking on the ground, a hit on a raider (armor.js hurt + shake, like
// scripts/scorpion.js strikeP), telegraph rings, thrown things (boulder, acid, grenades) stepped by their thrower,
// burning pools, and the long death beat that leaves searchable remains (mr-loot kind nusaboss).
import B from "../lib/data/nusa-bosses.yml";
import { hurt } from "../lib/armor.js";
import { animate } from "builtin/tween";
export { B };
export const SND = B.snd;
export const alive = (p) => p.state?.raid?.at && !p.state?.dead && (p.state?.hp ?? 1) > 0;
export const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const yawTo = (dx, dz) => Math.atan2(-dx, -dz) * 57.2958;
export const angDiff = (a, b) => ((b - a + 540) % 360) - 180;
export const sec = (d, tr) => { for (const b in tr) for (const ax in tr[b]) tr[b][ax] = tr[b][ax].map(([u, v]) => [u * d, v]); return { duration: d, tracks: tr }; };
const ALL = (ctx) => ({ audience: { place: ctx.place.id } });

// a ring on the ground where the blow will land: it fills while the wind-up runs
export const MARK = `fx
pop ring burst=?mobile:36|60 on=arc(%r|3,6.283,.15) life=%t|1 size=.3..0.45 col=<%cr|2.2,%cg|.35,%cb|2.6> a=.25>.6:.6>1 r=sprite(soft-disc,add)
pop fill burst=?mobile:14|26 on=disc(%r|3) life=%t|1 size=.5..0.9 col=<%cr|2.2,%cg|.35,%cb|2.6> a=0>.6:.12>1:.3 r=sprite(soft-disc,add)`;
export const DUST = `fx
pop dust burst=?mobile:18|34 on=arc(%r|3,6.283,1.5) life=1..1.8 v=radial(3..6)+up(.6..1.5) size=.8..1.4 acc=drag(1.6)+buoy(.2) sz=$size*(.6>2.4) col=<.42,.38,.33> a=0>.08:.55>.6:.3>0 rot=spin(.2) r=sprite(smoke-puff,alpha)
pop grit burst=?mobile:20|40 on=disc(%r|3) life=.6..1.1 v=up(3..6)+sdir()*2 size=.06..0.12 spin=-8..8 acc=grav() col=<.35,.31,.27> a=1 rot=$age*$spin floor=die r=sprite(chip,alpha,velocity,.02)`;
export const SHATTER = `fx
pop shard burst=?mobile:24|44 life=.7..1.4 v=sdir()*(4..9)+up(2..5) size=.1..0.22 spin=-10..10 acc=grav() col=hdr(1.6,.35,2.4) a=1>.7:1>0 rot=$age*$spin floor=bounce(.3) r=sprite(shard,add,velocity,.02)
pop mist burst=10 life=1.2..2 v=sdir()*(1..2.5) size=.8..1.4 acc=drag(1.4)+buoy(.3) sz=$size*(.6>2.2) col=<.55,.3,.75> a=0>.1:.35>.6:.2>0 r=sprite(smoke-puff,alpha)
pop flash burst=1 life=.5 glo=30>0 r=light(<.75,.35,1>,$glo,24)`;
export const BLAST = `fx
pop fire burst=?mobile:16|28 life=.4..0.8 v=sdir()*(3..6)+up(1..3) size=.5..0.9 acc=drag(2)+buoy(1.2) sz=$size*(.6>2.2) col=hdr(5,3,1)>.3:hdr(3,1.2,.3)>hdr(.4,.3,.3) a=1>.6:.8>0 rot=spin(.4) r=sprite(flame-wisp,add)
pop smoke burst=10 life=1.4..2.5 v=sdir()*(1.5..3)+up(1.5..3) size=.8..1.3 acc=drag(1.2)+buoy(.5) sz=$size*(.7>3) col=<.2,.19,.17> a=0>.1:.75>.6:.4>0 rot=spin(.15) r=sprite(smoke-puff,alpha)
pop dirt burst=?mobile:14|26 life=.6..1.2 v=up(4..8)+sdir()*3 size=.06..0.12 spin=-9..9 acc=grav() col=<.3,.25,.2> a=1 rot=$age*$spin floor=die r=sprite(chip,alpha,velocity,.02)
pop flash burst=1 life=.35 glo=25>0 r=light(<1,.6,.3>,$glo,18)`;
export const DEATH = `fx
pop fire burst=?mobile:30|50 life=.6..1.3 v=sdir()*(4..9)+up(2..5) size=.6..1.2 acc=drag(2)+buoy(1.2) sz=$size*(.6>2.6) col=hdr(%r|5,%g|3,%b|1)>.3:hdr(3,1.2,.3)>hdr(.4,.3,.3) a=1>.6:.8>0 rot=spin(.4) r=sprite(flame-wisp,add)
pop smoke burst=?mobile:12|22 life=2..4 v=sdir()*(2..4)+up(2..4) size=1..1.8 acc=drag(1.2)+buoy(.5)+curl(.3) sz=$size*(.7>3.5) col=<.18,.17,.16> a=0>.1:.8>.6:.5>0 rot=spin(.15) r=sprite(smoke-puff,alpha)
pop shard burst=?mobile:30|60 life=.8..1.6 v=sdir()*(6..13)+up(3..6) size=.08..0.2 spin=-10..10 acc=grav() col=hdr(1.6,.35,2.4) a=1>.7:1>0 rot=$age*$spin floor=bounce(.3) r=sprite(shard,add,velocity,.02)
pop flash burst=1 life=.7 glo=70>0 r=light(<.9,.5,1>,$glo,45)`;
export const REMAINS = `fx
pop smoke rate=?mobile:4|8 on=disc(1.4) life=3..5 v=up(1..1.8) size=.8..1.4 acc=buoy(.3)+curl(.3)*.5+wind()*.5 sz=$size*(.6>3) col=<.16,.15,.15> a=0>.1:.5>.6:.3>0 r=sprite(smoke-puff,alpha)
pop mote rate=?mobile:3|6 on=disc(1.6) life=1.5..2.5 v=up(.5..1) size=.06..0.12 col=hdr(1.4,.4,2.4) a=0>.2:1>.7:1>0 r=sprite(mote,add)`;
export const POOL = `fx
pop goo n=?mobile:10|18 on=disc(%r|2.5) life=.8..1.6 size=.5..1 sz=$size*(.7>1.2) col=hdr(1.6,.25,2)*flick(1.5,.3) a=0>.2:.7>.7:.5>0 r=sprite(soft-disc,add)
pop fume rate=?mobile:4|8 on=disc(%r|2.5) life=1.2..2.2 v=up(.6..1.2) size=.4..0.8 acc=buoy(.4)+drag(1) sz=$size*(.6>2.2) col=<.55,.3,.7> a=0>.1:.35>.6:.2>0 r=sprite(smoke-puff,alpha)
pop glow n=1 glo=4*flick(2,.3) r=light(<.8,.3,1>,$glo,7)`;
export const TRAIL = `fx
pop trail rate=?mobile:18|35 life=.3..0.5 v=sdir()*.3 size=.25..0.4 sz=$size*(1>.2) col=hdr(%r|1.6,%g|.35,%b|2.4) a=.9>0 r=sprite(soft-disc,add)`;

export function snd(ctx, clip, at, vol = 1, max = 140, pitch = 1) { ctx.emit("playSound", { clip, position: at, volume: vol, maxDistance: max, pitch }, ALL(ctx)); }
export function fx(ctx, script, at, params) { ctx.emit("fx", { position: at, script, params }, ALL(ctx)); }
export function mark(ctx, at, r, t, col = [2.2, 0.35, 2.6]) { fx(ctx, MARK, { x: at.x, y: at.y + 0.08, z: at.z }, { r, t, cr: col[0], cg: col[1], cb: col[2] }); }
export function play(o, clip, speed = 1, once = false) { o.anim.body = { clip, loop: once ? "once" : "loop", weight: 1, blendIn: 0.25, speed, clampWhenFinished: once }; }
export function act(o, clip, speed = 1) { o.anim.act = { clip, loop: "once", weight: 3, blendIn: 0.1, blend: "override", speed }; }
export const ground = (ctx, x, z, fb = 0) => ctx.place.terrain?.heightAt?.(x, z) ?? fb;

export function strikeP(ctx, p, dmg, from, name, pow = 5, shake = 0.5) {
  const was = p.state.hp ?? 100; p.state.hp = was; const d = hurt(p, dmg, false);
  p.state.hitAt = ctx.now(); p.state.hitDmg = Math.max(0, Math.round(d)); p.state.hitHead = false; p.state.hitFrom = { x: from.x, z: from.z }; p.state.hitPow = pow;
  p.state.lastBy = { id: ctx.self.id, name, team: "boss", head: false, w: "boss" };
  if (shake) ctx.emit("screenShake", { intensity: shake, duration: 0.3 }, { audience: { player: p.id } });
}
// every living raider within r of a point takes dmg, less toward the edge
export function areaHit(ctx, at, r, dmg, name, pow = 6, fall = 0.5) {
  for (const p of ctx.place.players ?? []) { if (!alive(p)) continue; const d = flat(p.feetPosition, at); if (d > r || Math.abs(p.feetPosition.y - at.y) > 4) continue;
    strikeP(ctx, p, Math.round(dmg * (1 - fall * d / r)), at, name, pow, 0.55); }
}

// the common brain: wake/sleep, hp, prey within aggro (or whoever shot it, to the leash). Returns { prey, d } or null when asleep.
export function sense(ctx, K) {
  const o = ctx.self, st = o.state, now = ctx.now(), m = (o.session.ai ??= {}), f = o.feetPosition;
  if (now >= (m.look ?? 0)) { m.look = now + 300;
    let best = null, bd = 1e9, any = 1e9;
    for (const p of ctx.place.players ?? []) { if (!alive(p)) continue; const d = flat(p.feetPosition, f); any = Math.min(any, d);
      const shot = st.lastBy?.id === p.id && now - (st.hitAt ?? -1e9) < 12000, home = flat(p.feetPosition, st.home);
      if ((d < B.aggro || shot) && home < B.leash && d < bd) { bd = d; best = p; } }
    m.prey = best?.id ?? null; m.awake = any < B.wake; }
  const prey = m.prey ? (ctx.place.players ?? []).find((p) => p.id === m.prey && alive(p)) : null;
  return { m, prey, d: prey ? flat(prey.feetPosition, f) : 1e9 };
}
export function face(o, dx, dz, dt, rate) { const cur = o.rotation?.yaw ?? 0, want = yawTo(dx, dz), d = angDiff(cur, want), step = Math.max(-rate * dt, Math.min(rate * dt, d)); if (Math.abs(d) > 0.3) o.rotation = { yaw: cur + step, pitch: 0, roll: 0 }; return Math.abs(d - step); }
// a step along the ground toward goal; returns whether it moved
export function walk(ctx, goal, speed, turn, dt) {
  const o = ctx.self, f = o.feetPosition, dx = goal.x - f.x, dz = goal.z - f.z, d = Math.hypot(dx, dz);
  if (d < 0.6) return false; const off = face(o, dx, dz, dt, turn); if (off > 50) return true;
  const yaw = (o.rotation?.yaw ?? 0) / 57.2958, v = Math.min(speed, d / Math.max(dt, 0.016)), nx = f.x - Math.sin(yaw) * v * dt, nz = f.z - Math.cos(yaw) * v * dt;
  o.feetPosition = { x: nx, y: ground(ctx, nx, nz, f.y), z: nz }; return true;
}
export function roam(ctx, m, r = 14) {
  const st = ctx.self.state, now = ctx.now(), f = ctx.self.feetPosition;
  if (flat(f, st.home) > B.leash * 0.6) return st.home;
  if (!m.roam || now > m.roamUntil || flat(m.roam, f) < 1.5) { const a = ctx.random() * 6.283, rr = ctx.random() * r; m.roam = { x: st.home.x + Math.cos(a) * rr, z: st.home.z + Math.sin(a) * rr }; m.roamUntil = now + 7000 + ctx.random() * 6000; m.restUntil = now + 2000 + ctx.random() * 3000; }
  return now > (m.restUntil ?? 0) ? m.roam : null;
}

// thrown things: a body flown on an arc by its thrower's update; on landing → onLand(at)
export function throwIt(ctx, m, spec, from, to, dur, arc, tag) {
  const id = ctx.spawn({ ...spec, tags: ["temp-proj"], feetPosition: from, physics: "none", lifetime: dur + 1 });
  (m.proj ??= []).push({ id, from, to, t0: ctx.now(), dur: dur * 1000, arc, tag });
}
export function stepThrown(ctx, m, onLand) {
  if (!m.proj?.length) return; const now = ctx.now();
  m.proj = m.proj.filter((q) => { const u = Math.min(1, (now - q.t0) / q.dur), o = ctx.getObject(q.id);
    const p = { x: q.from.x + (q.to.x - q.from.x) * u, y: q.from.y + (q.to.y - q.from.y) * u + q.arc * 4 * u * (1 - u), z: q.from.z + (q.to.z - q.from.z) * u };
    if (o) o.feetPosition = p;
    if (u >= 1) { if (o) ctx.destroy(q.id); onLand(q.to, q.tag); return false; } return true; });
}
// burning pools: dps to raiders inside, ticked twice a second
export function pool(ctx, m, at, P) { const id = ctx.spawn({ tags: ["temp-pool"], feetPosition: { x: at.x, y: at.y + 0.05, z: at.z }, lifetime: P.sec, fx: { script: POOL, params: { r: P.r } } }); (m.pools ??= []).push({ id, at, r: P.r, dps: P.dps, until: ctx.now() + P.sec * 1000, next: 0 }); }
export function stepPools(ctx, m, name) {
  if (!m.pools?.length) return; const now = ctx.now();
  m.pools = m.pools.filter((q) => { if (now > q.until) return false; if (now < q.next) return true; q.next = now + 500;
    for (const p of ctx.place.players ?? []) if (alive(p) && flat(p.feetPosition, q.at) < q.r && Math.abs(p.feetPosition.y - q.at.y) < 2) strikeP(ctx, p, q.dps * 0.5, q.at, name, 1, 0.12);
    return true; });
}

// the long beat: fx, sound, shockwave, a slow moment for those close, the body slumps, its remains open to search
export function die(ctx, K, opt = {}) {
  const o = ctx.self, st = o.state, f = o.feetPosition; if (st.dead) return;
  st.dead = true; st.hp = 0; o.audio = null; o.anim.act = null; play(o, K.clips.die, 1, true);
  const gy = ground(ctx, f.x, f.z, f.y), at = { x: f.x, y: gy + (opt.lift ?? 1.5), z: f.z };
  fx(ctx, DEATH, at, opt.col ?? { r: 5, g: 3, b: 1 });
  ctx.emit("shockwave", { position: at, speed: 24, thickness: 3, intensity: 0.9 }, ALL(ctx));
  ctx.emit("screenShake", { intensity: 0.8, duration: 0.7 }, { audience: { nearby: at, radius: 60 } });
  ctx.emit("slowMo", { scale: 0.45, duration: 1.2 }, { audience: { nearby: at, radius: 45 } });
  snd(ctx, opt.sound, at, 1, 400);
  for (const c of o.children ?? []) c.fx = null;
  if (f.y - gy > 0.5) animate(ctx, o.id, { "feetPosition.y": gy }, { duration: Math.min(2.2, 0.6 + (f.y - gy) / 14), easing: "easeInQuad" });
  ctx.after(2.4, "settle", null);
  ctx.spawn({ tags: ["mr-loot", "scorpion-wreck", "nusa-remains"], feetPosition: { x: f.x, y: gy, z: f.z }, fx: { script: REMAINS },
    state: { kind: "nusaboss", reach: B.wreckReach, name: opt.wreck ?? "ОСТАНКИ БОССА", boss: K.kind } });
  for (const q of ctx.self.session.ai?.proj ?? []) if (ctx.getObject(q.id)) ctx.destroy(q.id);
}
export function settle(ctx) { const o = ctx.self; o.physics = "none"; o.anim.body = null; ctx.sleep(); } // the corpse stops blocking: walk up to its remains and search
