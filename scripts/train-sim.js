// ПОЕЗД: the train's life. Runs beside the referee in places/train(-solo)/sim.js at the referee's cadence (200 ms).
// cruise 45 s → brake 6 s (speed steps, shake, squeal) → station 5 s (platform on +x, side doors open, a chime;
// "осторожно" 1.5 s before) → doors shut, whoever stayed on the platform is left to the train → accel 4 s → cruise.
// Gangway doors open for a fighter within 2 m; holding ИСПОЛЬЗОВАТЬ 1 s within 1.6 m jams one shut for 20 s.
// One car's lamp flickers every few seconds while cruising. State: place.state.train, place.state.trainDoors.
import { animate } from "builtin/tween";
import { isSolo } from "./lib/match.js";
// the offline copy names its pieces "<id>-s" (the depo-solo pattern); a child is "<root>-s/<child>"
const sfx = (ctx) => (isSolo(ctx) ? "-s" : "");
const O = (ctx, root, child) => ctx.getObject(root + sfx(ctx) + (child ? "/" + child : ""));

const CARS = [-54, -32.4, -10.8, 10.8, 32.4, 54];
const GAPS = [-43.2, -21.6, 0, 21.6, 43.2];
const CRUISE = 18, CRUISE_S = 45, BRAKE_S = 6, STOP_S = 5, WARN_S = 1.5, ACCEL_S = 4;
const BRAKE = [[0, 10], [2, 5], [4, 2]], ACCEL = [[0, 2], [1.3, 5], [2.6, 10]];
const NAMES = ["ПРОСПЕКТ", "ДИНАМО"];
const HIDE_Y = -60, LAMP = 1.6, DOOR_OPEN_X = 1.2, SIDE_SLIDE = 1.3, JAM_MS = 20000;
const SND = {
  brake: "cdn/moodboard-realistic-gritty/sfx-metro-train-brakes-squeal-long.mp3",
  chime: "cdn/moodboard-realistic-gritty/sfx-metro-door-chime-two-tone.mp3",
  hiss: "cdn/moodboard-realistic-gritty/sfx-pneumatic-door-hiss-slide.mp3",
  clunk: "cdn/moodboard-realistic-gritty/sfx-heavy-metal-latch-clunk.mp3",
  warn: `/cdn/voice-calm-adult-male-metro-announcer-saying-${encodeURIComponent("Осторожно, двери закрываются!")}.mp3`,
};
const MEM = {}; let mem; // per place copy: this machine may run several

const sideIds = () => CARS.flatMap((_, c) => ["a", "b"].map((s) => `train-side-${c + 1}-${s}`));
function fightersOf(ctx) {
  const out = [];
  for (const p of ctx.place.players) out.push({ id: p.id, pos: p.feetPosition, dead: !!p.state.dead, use: !!p.state.use, h: p, bot: false });
  for (const b of ctx.query({ tags: ["bot"], center: { x: 0, y: 0, z: 0 }, radius: 600 })) out.push({ id: b.id, pos: b.feetPosition, dead: !!b.state.dead || (b.state.hp ?? 1) <= 0, use: false, h: b, bot: true });
  return out;
}
function setRig(ctx, v) {
  const rig = O(ctx, "tunnel-rig"); if (!rig) return;
  const z0 = (((rig.feetPosition?.z ?? 0) % 10) + 10) % 10; // ribs every 10 m: any offset is the same picture
  if (v > 0) animate(ctx, rig, { "feetPosition.z": [z0, z0 + 10] }, { duration: 10 / v, easing: "linear", loop: true });
  else animate(ctx, rig, { "feetPosition.z": z0 }, { duration: 0.3, easing: "easeOutQuad" });
}
function setScene(ctx, station, stop) { // idempotent: the platform, the +x wall, the side doors, the east rings
  const plat = O(ctx, "train-platform"), wall = O(ctx, "tunnel-wall-e"), ribsE = O(ctx, "tunnel-rig", "ribs-e");
  if (plat) {
    plat.feetPosition = { x: 0, y: station ? 0 : HIDE_Y, z: 0 }; plat.visible = station;
    for (const k of ["lamp-1", "lamp-2"]) { const l = O(ctx, "train-platform", k); if (l?.light) l.light = { ...l.light, intensity: station ? 2.2 : 0 }; }
    if (station) for (const k of ["sign-1", "sign-2", "sign-3"]) { const s = O(ctx, "train-platform", k); if (s) s.state.name = NAMES[stop % 2]; }
  }
  if (wall) { wall.feetPosition = { x: 0, y: station ? HIDE_Y : 0, z: 0 }; wall.visible = !station; }
  if (ribsE) ribsE.visible = !station;
  for (const id of sideIds()) {
    const d = O(ctx, id); if (!d) continue;
    const z0 = d.state.z0 ?? d.feetPosition.z; d.state.z0 = z0;
    animate(ctx, d, { "feetPosition.z": station ? z0 + SIDE_SLIDE * (d.state.dir ?? 1) : z0 }, { duration: 0.9, easing: "easeInOutCubic" });
  }
}
function leaveBehind(ctx) { // the doors are shut: the platform is not a place to be when the train pulls out
  for (const f of fightersOf(ctx)) {
    if (f.dead || !(f.pos.x > 1.8 && f.pos.y < 2.5)) continue;
    if (f.bot) { f.h.state.hp = -500; f.h.state.lastBy = { name: "ПОЕЗД", team: null, w: "train" }; }
    else if (f.h.state.team) { f.h.state.hp = (f.h.state.hp ?? 100) - 999; f.h.state.lastBy = { name: "ПОЕЗД", team: null, w: "train" }; }
  }
}
function jolt(ctx, dir) {
  ctx.emit("screenShake", { intensity: 0.35, duration: 0.6 });
  ctx.emit("cameraPunch", { direction: { x: 0, y: 0, z: dir }, intensity: 0.4 });
}
function stepSpeed(steps, el) { let v = steps[0][1]; for (const [t, s] of steps) if (el >= t) v = s; return v; }

function gangDoors(ctx, now, fighters) {
  const P = ctx.place.state; const jam = [...(P.trainDoors ?? GAPS.map(() => ({ jam: 0 })))]; let dirty = false;
  GAPS.forEach((gz, i) => {
    const d = O(ctx, `train-door-${i + 1}`); if (!d || d.state.broken) return;
    const near = (f, r) => !f.dead && f.pos.y < 2.4 && f.pos.y > -0.5 && Math.hypot(f.pos.x, f.pos.z - gz) < r;
    let jammed = (jam[i]?.jam ?? 0) > now;
    for (const f of fighters) {
      const k = `${f.id}:${i}`;
      if (f.use && near(f, 1.6)) {
        mem.use[k] ??= now;
        if (!jammed && now - mem.use[k] >= 1000) {
          jam[i] = { jam: now + JAM_MS }; jammed = true; dirty = true; mem.use[k] = Infinity;
          ctx.emit("playSound", { clip: SND.clunk, position: { x: 0, y: 1, z: gz }, volume: 0.9, maxDistance: 30 });
        }
      } else delete mem.use[k];
    }
    if (!jammed && (jam[i]?.jam ?? 0) > 0) { jam[i] = { jam: 0 }; dirty = true; }
    const want = !jammed && fighters.some((f) => near(f, 2));
    if (want !== !!d.state.open) {
      d.state.open = want;
      animate(ctx, d, { "feetPosition.x": want ? DOOR_OPEN_X : 0 }, { duration: 0.35, easing: "easeOutCubic" });
      ctx.emit("playSound", { clip: SND.hiss, position: { x: 0, y: 1, z: gz }, volume: 0.5, pitch: 0.9 + ctx.random() * 0.2, maxDistance: 25 });
    }
  });
  if (dirty || !P.trainDoors) P.trainDoors = jam;
}
function flicker(ctx, now, phase) {
  if (mem.flick) {
    const f = mem.flick, l = ctx.getObject(f.id);
    if (l?.light) l.light = { ...l.light, intensity: f.i < f.seq.length ? f.seq[f.i] : LAMP };
    if (++f.i > f.seq.length) { mem.flick = null; mem.nextFlick = now + 3000 + ctx.random() * 5000; }
    return;
  }
  if (phase !== "cruise" || now < mem.nextFlick) return;
  const c = 1 + Math.floor(ctx.random() * CARS.length);
  mem.flick = { id: `train-car-${c}${sfx(ctx)}/lamp`, i: 0, seq: [0.15, LAMP * 1.1, 0.05, 0.9, 0.3] };
}

export function trainTick(ctx) {
  mem = MEM[ctx.place.id ?? "train"] ??= { speed: -1, scene: null, flick: null, nextFlick: 0, use: {} };
  const P = ctx.place.state, now = ctx.now();
  let t = P.train;
  if (!t || typeof t.at !== "number" || t.at > now + 1000) t = P.train = { phase: "cruise", at: now, speed: CRUISE, stop: 0, closing: false };
  const el = (now - t.at) / 1000, go = (phase, extra = {}) => { t = P.train = { ...t, phase, at: now, ...extra }; };
  if (t.phase === "cruise" && el >= CRUISE_S) {
    go("brake", { speed: BRAKE[0][1] }); jolt(ctx, -1);
    ctx.emit("playSound", { clip: SND.brake, position: { x: 0, y: 1.5, z: 0 }, volume: 0.9, maxDistance: 160 });
  } else if (t.phase === "brake") {
    if (el >= BRAKE_S) {
      go("station", { speed: 0, closing: false }); jolt(ctx, -1);
      setScene(ctx, true, t.stop ?? 0); mem.scene = "station";
      ctx.emit("playSound", { clip: SND.chime, position: { x: 0, y: 1.5, z: 0 }, volume: 1, maxDistance: 160 });
    } else { const v = stepSpeed(BRAKE, el); if (v !== t.speed) { go("brake", { speed: v, at: t.at }); jolt(ctx, -1); } }
  } else if (t.phase === "station") {
    if (el >= STOP_S) {
      setScene(ctx, false, 0); mem.scene = "run"; leaveBehind(ctx);
      go("accel", { speed: ACCEL[0][1], closing: false, stop: (t.stop ?? 0) + 1 }); jolt(ctx, 1);
    } else if (el >= STOP_S - WARN_S && !t.closing) {
      go("station", { closing: true, at: t.at });
      ctx.emit("playSound", { clip: SND.warn, position: { x: 0, y: 1.5, z: 0 }, volume: 1, maxDistance: 160 });
    }
  } else if (t.phase === "accel") {
    if (el >= ACCEL_S) go("cruise", { speed: CRUISE });
    else { const v = stepSpeed(ACCEL, el); if (v !== t.speed) { go("accel", { speed: v, at: t.at }); jolt(ctx, 1); } }
  }
  const want = t.phase === "station" ? "station" : "run";
  if (mem.scene !== want) { setScene(ctx, want === "station", t.stop ?? 0); mem.scene = want; } // a fresh machine puts the scene where the clock says
  if (mem.speed !== t.speed) { mem.speed = t.speed; setRig(ctx, t.speed); }
  gangDoors(ctx, now, fightersOf(ctx));
  flicker(ctx, now, t.phase);
}
