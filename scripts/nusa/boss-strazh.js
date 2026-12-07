// СТРАЖ ГОР (НУСА boss): a crystal-sick wyvern perched on the eastern peak. A raider near wakes it with a screech; it takes
// off and circles above, spits purple acid (the landing spot glows first; the puddle burns 8/s for 6 s), and dives
// on its prey: it screeches, hangs a moment, the ground under you lights, then it stoops. Past the leash it flies home.
import { B, SND, sense, sec, play, act, snd, fx, mark, face, flat, ground, areaHit, throwIt, stepThrown, pool, stepPools, die, DUST, TRAIL, alive, angDiff, yawTo } from "./boss-core.js";
export { settle } from "./boss-core.js";
const K = B.strazh;
const CLIP = {
  perch: sec(3.4, { wingL: { yaw: [[0, 70], [1, 70]], roll: [[0, -30], [1, -30]] }, wingR: { yaw: [[0, -70], [1, -70]], roll: [[0, 30], [1, 30]] }, wingL2: { yaw: [[0, 60], [1, 60]] }, wingR2: { yaw: [[0, -60], [1, -60]] },
    neck: { pitch: [[0, 0], [0.5, 4], [1, 0]] }, head: { yaw: [[0, -18], [0.35, 14], [0.7, 0], [1, -18]] }, tail1: { yaw: [[0, -8], [0.5, 8], [1, -8]] }, tail2: { yaw: [[0, -12], [0.5, 12], [1, -12]] }, body: { pitch: [[0, 0], [0.5, 1.5], [1, 0]] } }),
  fly: sec(0.9, { wingL: { roll: [[0, 38], [0.45, -32], [1, 38]] }, wingR: { roll: [[0, -38], [0.45, 32], [1, -38]] }, wingL2: { roll: [[0, 18], [0.5, -26], [1, 18]] }, wingR2: { roll: [[0, -18], [0.5, 26], [1, -18]] },
    body: { pitch: [[0, 2], [0.45, -3], [1, 2]] }, legL: { pitch: [[0, -60], [1, -60]] }, legR: { pitch: [[0, -60], [1, -60]] }, tail1: { pitch: [[0, 4], [0.5, -4], [1, 4]] }, neck: { pitch: [[0, -6], [0.5, -2], [1, -6]] } }),
  spit: sec(1.2, { neck: { pitch: [[0, 0], [0.55, 22], [0.7, -24], [1, 0]] }, head: { pitch: [[0, 0], [0.55, 15], [0.7, -20], [1, 0]] }, jaw: { pitch: [[0, 0], [0.55, -10], [0.68, -35], [0.9, -30], [1, 0]] } }),
  dive: sec(1, { wingL: { yaw: [[0, 55], [1, 55]], roll: [[0, -10], [1, -10]] }, wingR: { yaw: [[0, -55], [1, -55]], roll: [[0, 10], [1, 10]] }, body: { pitch: [[0, -30], [1, -30]] }, neck: { pitch: [[0, -10], [1, -10]] }, legL: { pitch: [[0, 40], [1, 40]] }, legR: { pitch: [[0, 40], [1, 40]] }, jaw: { pitch: [[0, -30], [1, -30]] } }),
  screech: sec(1.4, { neck: { pitch: [[0, 0], [0.3, 30], [1, 0]] }, head: { pitch: [[0, 0], [0.3, 25], [1, 0]] }, jaw: { pitch: [[0, 0], [0.25, -40], [0.8, -35], [1, 0]] }, wingL: { roll: [[0, 0], [0.3, 40], [1, 0]] }, wingR: { roll: [[0, 0], [0.3, -40], [1, 0]] } }),
  die: sec(2.2, { wingL: { roll: [[0, 0], [1, -70]] }, wingR: { roll: [[0, 0], [1, 70]] }, neck: { pitch: [[0, 0], [1, -35]] }, head: { pitch: [[0, 0], [1, -25]] }, jaw: { pitch: [[0, 0], [1, -20]] }, body: { roll: [[0, 0], [1, 60]] }, legL: { pitch: [[0, 0], [1, -40]] } }),
};
const KK = { kind: "strazh", clips: CLIP };
const ACID = { primitive: { kind: "sphere", radius: 0.35, widthSegments: 6, heightSegments: 4 }, material: { color: "oklch(0.55 0.25 315)", emissive: "oklch(0.7 0.25 310)", emissiveIntensity: 2 }, fx: { script: TRAIL, params: { r: 1.8, g: 0.3, b: 2.4 } } };
export function onSpawn(ctx) { const o = ctx.self, st = o.state; st.max ??= K.hp; st.hp ??= K.hp; st.home ??= { x: o.feetPosition.x, z: o.feetPosition.z }; st.perchY ??= o.feetPosition.y; play(o, CLIP.perch); }
const lerp = (a, b, u) => a + (b - a) * u;
function flyTo(ctx, o, to, speed, dt, turn) { // straight flight, facing along it
  const f = o.feetPosition, dx = to.x - f.x, dy = to.y - f.y, dz = to.z - f.z, L = Math.hypot(dx, dy, dz);
  if (L < 0.3) return true; const s = Math.min(1, speed * dt / L); face(o, dx, dz, dt, turn);
  o.feetPosition = { x: f.x + dx * s, y: f.y + dy * s, z: f.z + dz * s }; return s >= 1;
}
export function update(ctx, dt) {
  const o = ctx.self, st = o.state, now = ctx.now();
  if (st.dead) { ctx.sleep(); return; }
  if ((st.hp ?? 1) <= 0) return die(ctx, KK, { sound: SND.wyvernDie, col: { r: 2, g: 0.5, b: 4 }, wreck: "ОСТАНКИ СТРАЖА", lift: 2 });
  const { m, prey, d } = sense(ctx, K), f = o.feetPosition, home = { x: st.home.x, y: st.perchY, z: st.home.z };
  stepThrown(ctx, m, (at) => { snd(ctx, SND.splash, at, 1, 80); fx(ctx, DUST, at, { r: 1.2 }); areaHit(ctx, at, K.spit.radius, K.spit.dmg, K.name, 2, 0.3); pool(ctx, m, at, K.spit.pool); });
  stepPools(ctx, m, K.name);
  const busy = m.atk || m.proj?.length || m.pools?.length;
  if (!m.awake && !busy && m.mode !== "home") { if (m.gait !== "perch") { m.gait = "perch"; play(o, CLIP.perch); o.audio = null; } ctx.sleep(1); return; }
  // landed and nobody to hunt: stay perched
  if (!prey && !busy && (m.mode ?? "perch") === "perch") { if (m.gait !== "perch") { m.gait = "perch"; play(o, CLIP.perch); o.audio = null; } if (!m.awake) ctx.sleep(1); return; }
  const flying = (g) => { if (m.gait !== g) { m.gait = g; play(o, g === "dive" ? CLIP.dive : CLIP.fly, g === "climb" ? 1.4 : 1); o.audio = g === "dive" ? null : { clip: SND.flap, loop: true, gain: 0.9, spatial: true, maxDistance: 110 }; } };
  if (m.atk) { const a = m.atk;
    if (a.kind === "screech" && now >= a.end) { m.atk = null; m.mode = "air"; }
    else if (a.kind === "screech") { flyTo(ctx, o, { x: f.x, y: f.y + 3 * dt * 2, z: f.z }, 3, dt, K.turn); return; }
    if (a.kind === "spit") { if (prey) face(o, prey.feetPosition.x - f.x, prey.feetPosition.z - f.z, dt, K.turn * 1.5);
      if (now >= a.hit && !a.done) { a.done = true; snd(ctx, SND.spit, f, 1, 120); const yaw = (o.rotation?.yaw ?? 0) / 57.2958;
        throwIt(ctx, m, ACID, { x: f.x - Math.sin(yaw) * 3, y: f.y + 2.8, z: f.z - Math.cos(yaw) * 3 }, a.to, K.spit.flight, 2); }
      if (now >= a.end) m.atk = null; return; }
    if (a.kind === "dive") {
      if (now < a.hit) { flyTo(ctx, o, { x: f.x, y: f.y + dt * 2, z: f.z }, 2, dt, 0); face(o, a.to.x - f.x, a.to.z - f.z, dt, K.turn * 2); return; } // hang: the tell
      flying("dive"); const hitG = flyTo(ctx, o, a.to, K.dive.speed, dt, K.turn * 2);
      if (hitG || now > a.hit + 3500) { snd(ctx, SND.slam, a.to, 0.8, 120); fx(ctx, DUST, a.to, { r: 3 }); ctx.emit("shockwave", { position: a.to, speed: 14, thickness: 1.5, intensity: 0.5 }, { audience: { nearby: a.to, radius: 60 } });
        areaHit(ctx, a.to, K.dive.radius, K.dive.dmg, K.name, 9, 0.4); m.atk = { kind: "climb", end: now + 1800 }; flying("climb"); }
      return; }
    if (a.kind === "climb") { const c = prey ? prey.feetPosition : home; flyTo(ctx, o, { x: f.x + (f.x - c.x) * 0.1, y: ground(ctx, f.x, f.z, f.y) + K.circleH, z: f.z + (f.z - c.z) * 0.1 }, K.fly * 0.7, dt, K.turn); if (now >= a.end) m.atk = null; return; }
  }
  if (prey) {
    if ((m.mode ?? "perch") === "perch" || m.mode === "home") { m.mode = "takeoff"; act(o, CLIP.screech); snd(ctx, SND.screech, f, 1, 300); m.atk = { kind: "screech", end: now + 1300 }; flying("fly"); return; }
    flying("fly");
    // circle the prey
    m.ang = (m.ang ?? Math.atan2(f.z - prey.feetPosition.z, f.x - prey.feetPosition.x)) + (K.fly / K.circleR) * dt;
    const cx = prey.feetPosition.x + Math.cos(m.ang) * K.circleR, cz = prey.feetPosition.z + Math.sin(m.ang) * K.circleR;
    const cy = Math.max(ground(ctx, cx, cz, f.y), prey.feetPosition.y) + K.circleH;
    flyTo(ctx, o, { x: cx, y: cy, z: cz }, K.fly * 1.3, dt, K.turn);
    if (d < 34 && now >= (m.diveAt ?? now + 4000)) { m.diveAt = now + K.dive.cd * 1000; const to = { x: prey.feetPosition.x, y: ground(ctx, prey.feetPosition.x, prey.feetPosition.z, prey.feetPosition.y), z: prey.feetPosition.z };
      mark(ctx, to, K.dive.radius, K.dive.windup + 0.7, [2.4, 0.4, 2.8]); snd(ctx, SND.screech, f, 1, 250, 1.25); m.atk = { kind: "dive", to, hit: now + K.dive.windup * 1000 }; return; }
    m.diveAt ??= now + 4000;
    if (d > K.spit.min && d < K.spit.max && now >= (m.spitAt ?? 0)) { m.spitAt = now + K.spit.cd * 1000; const to = { x: prey.feetPosition.x, y: ground(ctx, prey.feetPosition.x, prey.feetPosition.z, prey.feetPosition.y), z: prey.feetPosition.z };
      mark(ctx, to, K.spit.radius, K.spit.windup + K.spit.flight, [2.4, 0.4, 2.8]); act(o, CLIP.spit); m.atk = { kind: "spit", to, hit: now + K.spit.windup * 1000, end: now + 1200 }; }
    return;
  }
  // nobody: fly home and land
  m.mode = "home"; flying("fly"); const up = { x: home.x, y: Math.max(home.y + 6, f.y), z: home.z };
  if (flat(f, home) > 1) flyTo(ctx, o, up, K.fly, dt, K.turn); else if (flyTo(ctx, o, home, 4, dt, K.turn)) { m.mode = "perch"; m.gait = null; o.rotation = { yaw: o.rotation?.yaw ?? 0, pitch: 0, roll: 0 }; }
}
