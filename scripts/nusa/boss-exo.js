// ЭКЗО-ДЕЗЕРТИР (НУСА boss): a deserter in a scavenged heavy exosuit. The minigun whines and its barrels spin up for a second
// before the stream, then it sweeps toward you slower than you can run sideways; it lobs a grenade volley (three glowing
// rings show where); hurt fast, it backs off behind cover and braces. Weak spot: the head (above 3.2 m).
import { B, SND, sense, sec, play, act, snd, fx, mark, walk, roam, face, flat, ground, areaHit, strikeP, throwIt, stepThrown, die, BLAST, TRAIL, alive, angDiff, yawTo } from "./boss-core.js";
import { raycast } from "builtin/physics";
export { settle } from "./boss-core.js";
const K = B.exo;
const CLIP = {
  idle: sec(3, { torso: { pitch: [[0, 0], [0.5, 1.2], [1, 0]], yaw: [[0, -2], [0.5, 2], [1, -2]] }, head: { yaw: [[0, -12], [0.3, 10], [0.6, 0], [1, -12]] }, armR: { pitch: [[0, 0], [0.5, 2], [1, 0]] } }),
  walk: sec(1.3, { legL: { pitch: [[0, 18], [0.5, -18], [1, 18]] }, legR: { pitch: [[0, -18], [0.5, 18], [1, -18]] }, armL: { pitch: [[0, -10], [0.5, 10], [1, -10]] }, pelvis: { roll: [[0, -2], [0.5, 2], [1, -2]] }, torso: { roll: [[0, 2], [0.5, -2], [1, 2]] } }),
  aim: sec(1, { armR: { pitch: [[0, 8], [1, 8]] }, torso: { pitch: [[0, -4], [1, -4]] }, legL: { pitch: [[0, 8], [1, 8]] }, legR: { pitch: [[0, -6], [1, -6]] } }),
  spin: { duration: 0.15, tracks: { spin: { roll: [[0, 0], [0.15, 120]] }, armR: { pitch: [[0, 8], [0.075, 9.5], [0.15, 8]] }, torso: { pitch: [[0, -4], [0.075, -5], [0.15, -4]] }, legL: { pitch: [[0, 8], [0.15, 8]] }, legR: { pitch: [[0, -6], [0.15, -6]] } } },
  lob: sec(1.4, { armL: { pitch: [[0, 0], [0.5, 120], [0.65, 150], [1, 0]] }, torso: { pitch: [[0, 0], [0.5, 8], [0.65, -6], [1, 0]] } }),
  brace: sec(1, { legL: { pitch: [[0, 22], [1, 22]] }, legR: { pitch: [[0, -22], [1, -22]] }, pelvis: { pitch: [[0, -10], [1, -10]] }, torso: { pitch: [[0, 14], [1, 14]] }, armL: { pitch: [[0, 60], [1, 60]], roll: [[0, 20], [1, 20]] } }),
  die: sec(2.2, { pelvis: { pitch: [[0, 0], [0.3, 8], [1, 85]] }, legL: { pitch: [[0, 0], [1, -20]] }, legR: { pitch: [[0, 0], [1, -10]] }, armL: { roll: [[0, 0], [1, -60]] }, armR: { roll: [[0, 0], [1, 50]] }, head: { pitch: [[0, 0], [1, 30]] } }),
};
const KK = { kind: "exo", clips: CLIP };
const WIND = `fx
local
pop spark rate=flick(4,.3)*30 on=point() life=.1..0.2 v=sdir()*2 size=.03..0.05 col=hdr(6,3,1) a=1>0 r=sprite(ember,add,velocity,.02)
pop glow n=1 glo=$age*2+1 r=light(<1,.5,.25>,$glo,5)`;
const FIRE = `fx
local
pop tracer rate=?mobile:12|22 on=point() life=.12..0.2 v=<0,0,-90>+sdir()*2.5 size=.05 col=hdr(6,4,1.5) a=1 r=sprite(ember,add,velocity,.012)
pop flash rate=?mobile:14|26 on=point() life=.05 size=.45..0.75 col=hdr(5,3.5,1.2) a=1>0 rot=spin(1) r=sprite(soft-disc,add)
pop shell rate=?mobile:6|12 on=point() life=.5..0.8 v=<4,2,1.6>+sdir()*.8 size=.03..0.05 acc=grav() col=<.9,.7,.3> a=1 floor=die r=sprite(chip,alpha,velocity,.02)
pop glow n=1 glo=6*flick(14,.5) r=light(<1,.7,.35>,$glo,12)`;
const NADE = { primitive: { kind: "sphere", radius: 0.14, widthSegments: 6, heightSegments: 4 }, material: { color: "oklch(0.3 0.03 120)" }, fx: { script: TRAIL, params: { r: 3, g: 1.2, b: 0.3 } } };
export function onSpawn(ctx) { const o = ctx.self, st = o.state; st.max ??= K.hp; st.hp ??= K.hp; st.home ??= { x: o.feetPosition.x, z: o.feetPosition.z }; play(o, CLIP.idle); }
const muzzle = (o) => (o.children ?? []).find((c) => c.tags?.includes("exo-muzzle"));
function sees(ctx, o, p) { const f = o.feetPosition, a = { x: f.x, y: f.y + 2.2, z: f.z }, b = { x: p.feetPosition.x, y: p.feetPosition.y + 1.2, z: p.feetPosition.z }, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz) || 1;
  return !raycast(ctx, a, { x: dx / L, y: dy / L, z: dz / L }, { distance: L - 0.8, ignoreEntities: [o.id, p.id], physicsOnly: true, bodies: "static" }); }
function coverSpot(ctx, o, p) { // a point near it the prey cannot see
  const f = o.feetPosition, e = { x: p.feetPosition.x, y: p.feetPosition.y + 1.5, z: p.feetPosition.z }; let best = null, bd = 1e9;
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, x = f.x + Math.cos(a) * K.cover.dist, z = f.z + Math.sin(a) * K.cover.dist, y = ground(ctx, x, z, f.y) + 1.6;
    const dx = x - e.x, dy = y - e.y, dz = z - e.z, L = Math.hypot(dx, dy, dz) || 1, hit = raycast(ctx, e, { x: dx / L, y: dy / L, z: dz / L }, { distance: L - 0.5, ignoreEntities: [o.id, p.id], physicsOnly: true });
    const score = (hit ? 0 : 100) - Math.hypot(x - e.x, z - e.z) * 0.5; if (score < bd && flat({ x, z }, o.state.home) < B.leash * 0.7) { bd = score; best = { x, z }; } }
  return best;
}
export function update(ctx, dt) {
  const o = ctx.self, st = o.state, now = ctx.now();
  if (st.dead) { ctx.sleep(); return; }
  if ((st.hp ?? 1) <= 0) { const mz = muzzle(o); if (mz) mz.fx = null; return die(ctx, KK, { sound: SND.exoDie, col: { r: 5, g: 3, b: 1 }, wreck: "ОСТАНКИ ЭКЗОКОСТЮМА", lift: 1.8 }); }
  const { m, prey, d } = sense(ctx, K), f = o.feetPosition;
  stepThrown(ctx, m, (at) => { fx(ctx, BLAST, at); snd(ctx, SND.nade, at, 1, 120); ctx.emit("screenShake", { intensity: 0.35, duration: 0.25 }, { audience: { nearby: at, radius: 14 } }); areaHit(ctx, at, K.grenade.radius, K.grenade.dmg, K.name, 7, 0.6); });
  if (!m.awake && !m.atk && !m.proj?.length) { if (m.gait !== "idle") { m.gait = "idle"; play(o, CLIP.idle); o.audio = null; } ctx.sleep(1); return; }
  // hurt fast: the hp it had a few seconds ago
  if (now >= (m.hpAt ?? 0)) { m.hpAt = now + K.cover.within * 1000; m.hpWas = m.hpNow ?? st.hp; m.hpNow = st.hp; }
  if (m.atk) { const a = m.atk, mz = muzzle(o);
    if (a.kind === "gun") {
      if (!a.firing && now >= a.hit) { a.firing = true; if (mz) mz.fx = { script: FIRE }; o.audio = { clip: SND.minigun, loop: true, gain: 1, spatial: true, maxDistance: 160 }; }
      if (prey) face(o, prey.feetPosition.x - f.x, prey.feetPosition.z - f.z, dt, a.firing ? K.gun.sweep : K.turn);
      if (a.firing && now >= (a.next ?? 0)) { a.next = now + K.gun.every * 1000;
        if (prey && now >= (a.losAt ?? 0)) { a.losAt = now + 300; a.los = sees(ctx, o, prey); }
        if (prey && a.los && Math.abs(angDiff(o.rotation?.yaw ?? 0, yawTo(prey.feetPosition.x - f.x, prey.feetPosition.z - f.z))) < K.gun.cone && d < K.gun.max + 4) strikeP(ctx, prey, K.gun.dmg, f, K.name, 2, 0.15); }
      if (now >= a.end) { if (mz) mz.fx = null; o.audio = null; o.anim.act = null; m.gait = null; } }
    if (a.kind === "lob" && now >= a.hit && !a.done) { a.done = true; snd(ctx, SND.launch, f, 1, 100);
      const from = { x: f.x, y: f.y + 3.1, z: f.z }; for (const to of a.spots) throwIt(ctx, m, NADE, from, to, K.grenade.flight * (0.85 + ctx.random() * 0.3), 7); }
    if (a.kind === "cover") { const moved = a.to && walk(ctx, a.to, K.walk * 1.6, K.turn * 1.5, dt); if (!moved && !a.braced) { a.braced = true; play(o, CLIP.brace); m.gait = "brace"; o.audio = null; a.end = now + K.cover.hold * 1000; } }
    if (now >= a.end) { m.atk = null; if (a.kind !== "lob") m.gait = null; } return; }
  let goal = null;
  if (prey) { const dx = prey.feetPosition.x - f.x, dz = prey.feetPosition.z - f.z, off = face(o, dx, dz, dt, K.turn);
    if (m.hpWas - st.hp > st.max * K.cover.loss && now >= (m.coverAt ?? 0)) { m.coverAt = now + K.cover.cd * 1000; m.hpWas = st.hp; const to = coverSpot(ctx, o, prey);
      m.atk = { kind: "cover", to, end: now + 9000 }; play(o, CLIP.walk, 1.5); m.gait = "cover"; o.audio = { clip: SND.exoStep, loop: true, gain: 0.8, spatial: true, maxDistance: 70, pitch: 1.2 }; return; }
    if (off < 20 && d > K.grenade.min && d < K.grenade.max && now >= (m.lobAt ?? 0)) { m.lobAt = now + K.grenade.cd * 1000; const spots = [];
      for (let i = 0; i < K.grenade.count; i++) { const a = ctx.random() * 6.283, r = i ? K.grenade.spread * (0.6 + ctx.random() * 0.6) : 0, x = prey.feetPosition.x + Math.cos(a) * r, z = prey.feetPosition.z + Math.sin(a) * r, y = ground(ctx, x, z, prey.feetPosition.y);
        spots.push({ x, y, z }); mark(ctx, { x, y, z }, K.grenade.radius, K.grenade.windup + K.grenade.flight, [2.6, 0.9, 0.2]); }
      m.atk = { kind: "lob", spots, hit: now + K.grenade.windup * 1000, end: now + 1400 }; act(o, CLIP.lob); return; }
    if (off < 15 && d > K.gun.min && d < K.gun.max && now >= (m.gunAt ?? 0) && sees(ctx, o, prey)) { m.gunAt = now + (K.gun.cd + K.gun.spinup + K.gun.fire) * 1000;
      m.atk = { kind: "gun", hit: now + K.gun.spinup * 1000, end: now + (K.gun.spinup + K.gun.fire) * 1000, los: true }; o.anim.act = { clip: CLIP.spin, loop: "loop", weight: 3, blendIn: 0.2, blend: "override" };
      snd(ctx, SND.whine, f, 1, 120); const mz = muzzle(o); if (mz) mz.fx = { script: WIND }; o.audio = null; m.gait = "aim"; return; }
    if (d > 22) goal = prey.feetPosition; else if (d < 8) { const k = 6 / Math.max(d, 0.1); goal = { x: f.x - dx * k, z: f.z - dz * k }; } // a gunner keeps its range
  } else goal = roam(ctx, m, 12);
  const moved = goal ? walk(ctx, goal, K.walk, K.turn, dt) : false, gait = moved ? "walk" : prey ? "aim" : "idle";
  if (gait !== m.gait) { m.gait = gait; play(o, CLIP[gait]); o.audio = moved ? { clip: SND.exoStep, loop: true, gain: 0.8, spatial: true, maxDistance: 70 } : null; }
}
