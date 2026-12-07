// КРИСТАЛЬНЫЙ ГОЛЕМ (НУСА boss): 5 m of rock grown through with purple crystal. Slow; in close it raises both fists and
// slams the ground (a ring lights 8 m around it a second before), at range it tears a crystal boulder off its back and
// throws it where you stood (its landing spot glows). Weak spot: the glowing chest crystal (above 3.2 m, scripts/lib/boss.js).
import { B, SND, sense, sec, play, act, snd, fx, mark, walk, roam, face, flat, ground, areaHit, throwIt, stepThrown, die, DUST, SHATTER, TRAIL, alive } from "./boss-core.js";
export { settle } from "./boss-core.js";
const K = B.golem;
const CLIP = {
  idle: sec(3.2, { torso: { pitch: [[0, 0], [0.5, 2], [1, 0]] }, head: { yaw: [[0, -6], [0.5, 6], [1, -6]] }, armL: { roll: [[0, 0], [0.5, -2], [1, 0]] }, armR: { roll: [[0, 0], [0.5, 2], [1, 0]] } }),
  walk: sec(1.6, { legL: { pitch: [[0, 16], [0.5, -16], [1, 16]] }, legR: { pitch: [[0, -16], [0.5, 16], [1, -16]] }, armL: { pitch: [[0, -12], [0.5, 12], [1, -12]] }, armR: { pitch: [[0, 12], [0.5, -12], [1, 12]] },
    torso: { roll: [[0, 3], [0.5, -3], [1, 3]], yaw: [[0, -4], [0.5, 4], [1, -4]] }, hips: { roll: [[0, -2], [0.5, 2], [1, -2]] } }),
  slam: sec(1.6, { armL: { pitch: [[0, 0], [0.65, 150], [0.78, 40], [1, 0]] }, armR: { pitch: [[0, 0], [0.65, 150], [0.78, 40], [1, 0]] }, torso: { pitch: [[0, 0], [0.65, 12], [0.78, -22], [1, 0]] }, head: { pitch: [[0, 0], [0.65, 10], [0.78, -10], [1, 0]] } }),
  throw: sec(1.8, { armR: { pitch: [[0, 0], [0.4, 70], [0.66, 170], [0.75, 60], [1, 0]], roll: [[0, 0], [0.66, 20], [1, 0]] }, torso: { yaw: [[0, 0], [0.66, -25], [0.78, 20], [1, 0]], pitch: [[0, 0], [0.66, 8], [0.78, -10], [1, 0]] }, legL: { pitch: [[0, 0], [0.7, 12], [1, 0]] } }),
  roar: sec(2, { torso: { pitch: [[0, 0], [0.4, 14], [1, 0]] }, head: { pitch: [[0, 0], [0.4, 22], [1, 0]] }, armL: { roll: [[0, 0], [0.4, -40], [1, 0]] }, armR: { roll: [[0, 0], [0.4, 40], [1, 0]] } }),
  die: sec(2.4, { hips: { pitch: [[0, 0], [0.4, -6], [1, -80]] }, legL: { pitch: [[0, 0], [1, 70]] }, legR: { pitch: [[0, 0], [1, 80]] }, armL: { pitch: [[0, 0], [1, 120]], roll: [[0, 0], [1, -30]] }, armR: { pitch: [[0, 0], [1, 100]], roll: [[0, 0], [1, 35]] }, head: { pitch: [[0, 0], [1, -30]] } }),
};
const BOULDER = { primitive: { kind: "sphere", radius: 0.75, widthSegments: 6, heightSegments: 4 }, material: { color: "oklch(0.42 0.06 300)", emissive: "oklch(0.6 0.25 305)", emissiveIntensity: 1.2, flatShading: true, roughness: 0.6 }, fx: { script: TRAIL } };
const KK = { kind: "golem", clips: CLIP };
export function onSpawn(ctx) { const o = ctx.self, st = o.state; st.max ??= K.hp; st.hp ??= K.hp; st.home ??= { x: o.feetPosition.x, z: o.feetPosition.z }; play(o, CLIP.idle); }
export function update(ctx, dt) {
  const o = ctx.self, st = o.state, now = ctx.now();
  if (st.dead) { ctx.sleep(); return; }
  if ((st.hp ?? 1) <= 0) return die(ctx, KK, { sound: SND.golemDie, col: { r: 2, g: 0.6, b: 4 }, wreck: "ОСТАНКИ ГОЛЕМА", lift: 2.5 });
  const { m, prey, d } = sense(ctx, K), f = o.feetPosition;
  stepThrown(ctx, m, (at) => { fx(ctx, SHATTER, { x: at.x, y: at.y + 0.5, z: at.z }); fx(ctx, DUST, at, { r: 2 }); snd(ctx, SND.crash, at, 1, 90); areaHit(ctx, at, K.rock.radius, K.rock.dmg, K.name, 5, 0.4); });
  if (!m.awake && !m.atk && !m.proj?.length) { if (m.gait !== "idle") { m.gait = "idle"; play(o, CLIP.idle); o.audio = null; } ctx.sleep(1); return; }
  if (prey && !m.seen) { m.seen = true; act(o, CLIP.roar); snd(ctx, SND.golemRoar, f, 1, 200); m.atk = { kind: "roar", end: now + 1600 }; } else if (!prey) m.seen = false;
  if (m.atk) {
    if (m.atk.hit && now >= m.atk.hit && !m.atk.done) { m.atk.done = true;
      if (m.atk.kind === "slam") { const at = { x: f.x, y: f.y, z: f.z }; snd(ctx, SND.slam, at, 1, 160); fx(ctx, DUST, at, { r: 4 }); fx(ctx, SHATTER, { x: f.x, y: f.y + 0.4, z: f.z });
        ctx.emit("shockwave", { position: at, speed: 16, thickness: 2, intensity: 0.7 }, { audience: { place: ctx.place.id } }); areaHit(ctx, at, K.slam.radius, K.slam.dmg, K.name, 8, 0.5); }
      else if (m.atk.kind === "rock") { const yaw = (o.rotation?.yaw ?? 0) / 57.2958, from = { x: f.x - Math.sin(yaw) * 1.2 + Math.cos(yaw) * 1.5, y: f.y + 5.2, z: f.z - Math.cos(yaw) * 1.2 - Math.sin(yaw) * 1.5 };
        throwIt(ctx, m, BOULDER, from, m.atk.to, K.rock.flight, 6); snd(ctx, SND.throw, from, 1, 90); } }
    if (now >= m.atk.end) m.atk = null; return;
  }
  let goal = null;
  if (prey) { const dx = prey.feetPosition.x - f.x, dz = prey.feetPosition.z - f.z, off = face(o, dx, dz, dt, K.turn);
    if (off < 25 && d < K.slam.reach && now >= (m.slamAt ?? 0)) { m.slamAt = now + K.slam.cd * 1000; m.atk = { kind: "slam", hit: now + K.slam.windup * 1000, end: now + 1600 }; act(o, CLIP.slam); mark(ctx, f, K.slam.radius, K.slam.windup); snd(ctx, SND.golemRoar, f, 0.6, 120, 1.2); return; }
    if (off < 25 && d > K.rock.min && d < K.rock.max && now >= (m.rockAt ?? 0)) { m.rockAt = now + K.rock.cd * 1000; const to = { x: prey.feetPosition.x, y: ground(ctx, prey.feetPosition.x, prey.feetPosition.z, prey.feetPosition.y), z: prey.feetPosition.z };
      m.atk = { kind: "rock", to, hit: now + K.rock.windup * 1000, end: now + 1800 }; act(o, CLIP.throw); mark(ctx, to, K.rock.radius, K.rock.windup + K.rock.flight); return; }
    if (d > K.slam.reach * 0.7) goal = prey.feetPosition;
  } else goal = roam(ctx, m);
  const moved = goal ? walk(ctx, goal, prey ? K.run : K.walk, K.turn, dt) : false, gait = moved ? "walk" : "idle";
  if (gait !== m.gait) { m.gait = gait; play(o, gait === "walk" ? CLIP.walk : CLIP.idle, prey ? K.run / K.walk * 0.8 : 1); o.audio = moved ? { clip: SND.golemStep, loop: true, gain: 0.9, spatial: true, maxDistance: 80 } : null; }
}
