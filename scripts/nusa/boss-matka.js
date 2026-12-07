// МАТКА (НУСА boss): a 3.5 m crystal-sick she-bear. In close she rears and swipes; farther she drops her head, roars and
// charges in a straight line (a lane of light shows it first: step aside). At 70% and 35% she howls for the pack:
// infected wolves (tag nusa-beast, the fauna lane) near her turn on her prey, or two are spawned if a wolf template exists.
import { B, SND, sense, sec, play, act, snd, fx, mark, walk, roam, face, flat, ground, strikeP, die, DUST, alive } from "./boss-core.js";
export { settle } from "./boss-core.js";
const K = B.matka;
const legs = (a) => ({ fl: { pitch: [[0, a], [0.5, -a], [1, a]] }, br: { pitch: [[0, a], [0.5, -a], [1, a]] }, fr: { pitch: [[0, -a], [0.5, a], [1, -a]] }, bl: { pitch: [[0, -a], [0.5, a], [1, -a]] } });
const CLIP = {
  idle: sec(2.8, { body: { pitch: [[0, 0], [0.5, 1.5], [1, 0]] }, head: { yaw: [[0, -10], [0.5, 10], [1, -10]], pitch: [[0, 0], [0.5, -4], [1, 0]] }, jaw: { pitch: [[0, 0], [0.5, -6], [1, 0]] } }),
  walk: sec(1.1, { ...legs(18), body: { roll: [[0, -2], [0.5, 2], [1, -2]] }, head: { pitch: [[0, -3], [0.5, 3], [1, -3]] } }),
  run: sec(0.55, { fl: { pitch: [[0, 30], [0.5, -30], [1, 30]] }, fr: { pitch: [[0, 24], [0.5, -34], [1, 24]] }, bl: { pitch: [[0, -30], [0.5, 30], [1, -30]] }, br: { pitch: [[0, -24], [0.5, 34], [1, -24]] }, body: { pitch: [[0, 4], [0.5, -4], [1, 4]] }, head: { pitch: [[0, -6], [0.5, 4], [1, -6]] }, jaw: { pitch: [[0, -10], [1, -10]] } }),
  swipe: sec(1.2, { body: { pitch: [[0, 0], [0.55, 14], [0.7, -6], [1, 0]], yaw: [[0, 0], [0.55, 12], [0.72, -14], [1, 0]] }, fr: { pitch: [[0, 0], [0.55, 70], [0.72, -10], [1, 0]], roll: [[0, 0], [0.55, 30], [0.72, -20], [1, 0]] }, head: { pitch: [[0, 0], [0.55, 10], [1, 0]] }, jaw: { pitch: [[0, 0], [0.55, -28], [1, 0]] } }),
  rear: sec(1.0, { body: { pitch: [[0, 0], [0.6, 22], [1, -6]] }, fl: { pitch: [[0, 0], [0.6, 40], [1, 10]] }, fr: { pitch: [[0, 0], [0.6, 40], [1, 10]] }, bl: { pitch: [[0, 0], [0.6, -20], [1, 0]] }, br: { pitch: [[0, 0], [0.6, -20], [1, 0]] }, head: { pitch: [[0, 0], [0.6, 25], [1, -10]] }, jaw: { pitch: [[0, 0], [0.4, -32], [1, -10]] } }),
  howl: sec(2.2, { body: { pitch: [[0, 0], [0.4, 18], [1, 0]] }, head: { pitch: [[0, 0], [0.4, 40], [1, 0]] }, jaw: { pitch: [[0, 0], [0.4, -34], [0.85, -30], [1, 0]] }, fl: { pitch: [[0, 0], [0.4, 20], [1, 0]] }, fr: { pitch: [[0, 0], [0.4, 20], [1, 0]] } }),
  die: sec(2.2, { body: { roll: [[0, 0], [0.5, 10], [1, 82]], pitch: [[0, 0], [1, -6]] }, fl: { pitch: [[0, 0], [1, 30]] }, fr: { pitch: [[0, 0], [1, -25]] }, bl: { pitch: [[0, 0], [1, -20]] }, br: { pitch: [[0, 0], [1, 30]] }, head: { pitch: [[0, 0], [1, -18]] }, jaw: { pitch: [[0, 0], [1, -22]] } }),
};
const KK = { kind: "matka", clips: CLIP };
const LANE = `fx
pop lane burst=?mobile:30|50 on=line(%len|20,%ax|0,0,%az|1) life=%t|1 size=.5..0.8 col=hdr(2.2,.35,1.6) a=.15>.5:.5>1 r=sprite(soft-disc,add)`;
export function onSpawn(ctx) { const o = ctx.self, st = o.state; st.max ??= K.hp; st.hp ??= K.hp; st.home ??= { x: o.feetPosition.x, z: o.feetPosition.z }; play(o, CLIP.idle); }
function summon(ctx, prey) {
  const f = ctx.self.feetPosition, wolves = ctx.query({ tags: ["nusa-beast"], radius: K.summon.radius }).filter((w) => !w.state?.dead).slice(0, K.summon.count);
  for (const w of wolves) { w.state.aggro = prey.id; w.state.hunt = { x: prey.feetPosition.x, z: prey.feetPosition.z, at: ctx.now() }; }
  const T = K.summon.template; if (wolves.length || !T || !ctx.world.files?.includes?.(T.split("#")[0])) return;
  for (let i = 0; i < K.summon.count; i++) { const a = ctx.random() * 6.283, x = f.x + Math.cos(a) * 6, z = f.z + Math.sin(a) * 6;
    ctx.spawn({ template: T, feetPosition: { x, y: ground(ctx, x, z, f.y), z }, state: { aggro: prey.id, home: { x, z } } }); }
}
export function update(ctx, dt) {
  const o = ctx.self, st = o.state, now = ctx.now();
  if (st.dead) { ctx.sleep(); return; }
  if ((st.hp ?? 1) <= 0) return die(ctx, KK, { sound: SND.bearDie, col: { r: 3, g: 0.8, b: 3 }, wreck: "ОСТАНКИ МАТКИ", lift: 1.6 });
  const { m, prey, d } = sense(ctx, K), f = o.feetPosition;
  if (!m.awake && !m.atk) { if (m.gait !== "idle") { m.gait = "idle"; play(o, CLIP.idle); o.audio = null; } ctx.sleep(1); return; }
  if (prey && !m.seen) { m.seen = true; act(o, CLIP.howl); snd(ctx, SND.bearRoar, f, 1, 220); m.atk = { kind: "roar", end: now + 1800 }; } else if (!prey) m.seen = false;
  if (m.atk) { const a = m.atk;
    if (a.kind === "swipe" && now >= a.hit && !a.done) { a.done = true; snd(ctx, SND.swipe, f, 1, 60);
      const yaw = (o.rotation?.yaw ?? 0) / 57.2958, cx = f.x - Math.sin(yaw) * 2.6, cz = f.z - Math.cos(yaw) * 2.6;
      for (const p of ctx.place.players ?? []) if (alive(p) && Math.hypot(p.feetPosition.x - cx, p.feetPosition.z - cz) < 2.6) strikeP(ctx, p, K.swipe.dmg, f, K.name, 7, 0.6); }
    if (a.kind === "charge" && now >= a.hit) { // the run: straight on, whatever stands in the lane is struck once
      if (!a.going) { a.going = true; play(o, CLIP.run, 1.3); m.gait = "charge"; o.audio = { clip: SND.bearStep, loop: true, gain: 1, spatial: true, maxDistance: 100, pitch: 1.25 }; snd(ctx, SND.bearRoar, f, 1, 180, 1.1); }
      const nx = f.x + a.dx * K.charge.speed * dt, nz = f.z + a.dz * K.charge.speed * dt, ny = ground(ctx, nx, nz, f.y);
      a.left -= K.charge.speed * dt; o.feetPosition = { x: nx, y: ny, z: nz };
      for (const p of ctx.place.players ?? []) if (alive(p) && !a.hitIds.includes(p.id) && Math.hypot(p.feetPosition.x - nx, p.feetPosition.z - nz) < K.charge.width) { a.hitIds.push(p.id); strikeP(ctx, p, K.charge.dmg, f, K.name, 12, 0.8); }
      if (now - (a.dustAt ?? 0) > 400) { a.dustAt = now; fx(ctx, DUST, { x: nx, y: ny, z: nz }, { r: 1.2 }); }
      if (a.left <= 0 || ny - f.y > 1.2 || now > a.hit + K.charge.maxSec * 1000 || flat({ x: nx, z: nz }, st.home) > B.leash) a.end = 0; }
    if (now >= a.end) { m.atk = null; if (a.kind === "charge") m.gait = null; } return; }
  // the pack, at 70% and 35%
  const frac = st.hp / st.max, next = K.summon.at[st.called ?? 0];
  if (prey && next != null && frac < next) { st.called = (st.called ?? 0) + 1; act(o, CLIP.howl); snd(ctx, SND.bearRoar, f, 1, 300, 0.85); summon(ctx, prey); m.atk = { kind: "howl", end: now + 2000 }; return; }
  let goal = null, fast = false;
  if (prey) { const dx = prey.feetPosition.x - f.x, dz = prey.feetPosition.z - f.z, off = face(o, dx, dz, dt, K.turn);
    if (off < 25 && d < K.swipe.reach && now >= (m.swipeAt ?? 0)) { m.swipeAt = now + K.swipe.cd * 1000; m.atk = { kind: "swipe", hit: now + K.swipe.windup * 1000, end: now + 1200 }; act(o, CLIP.swipe); snd(ctx, SND.bearRoar, f, 0.5, 60, 1.3); return; }
    if (off < 12 && d > K.charge.min && d < K.charge.max && now >= (m.chargeAt ?? 0)) { m.chargeAt = now + K.charge.cd * 1000; const L = d + 6, ux = dx / d, uz = dz / d;
      m.atk = { kind: "charge", dx: ux, dz: uz, left: L, hitIds: [], hit: now + K.charge.windup * 1000, end: now + 9e9 }; act(o, CLIP.rear); snd(ctx, SND.bearRoar, f, 1, 160, 0.95);
      fx(ctx, LANE, { x: f.x + ux * L / 2, y: f.y + 0.1, z: f.z + uz * L / 2 }, { len: L, ax: ux, az: uz, t: K.charge.windup + 0.4 }); return; }
    if (d > K.swipe.reach * 0.7) { goal = prey.feetPosition; fast = true; }
  } else goal = roam(ctx, m, 18);
  const moved = goal ? walk(ctx, goal, fast ? K.run : K.walk, K.turn, dt) : false, gait = moved ? (fast ? "run" : "walk") : "idle";
  if (gait !== m.gait) { m.gait = gait; play(o, CLIP[gait]); o.audio = moved ? { clip: SND.bearStep, loop: true, gain: 0.8, spatial: true, maxDistance: 80, pitch: fast ? 1.15 : 0.9 } : null; }
}
