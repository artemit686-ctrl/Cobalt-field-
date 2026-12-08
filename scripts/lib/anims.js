// АВТОРСКИЕ АНИМАЦИИ БОЙЦА (creator 2026-11-30: «не бери готовые анимации из библиотеки, делай самостоятельно»).
// Every locomotion clip the soldier wears in a fight is keyed here by hand, as data: { duration, tracks: { bone: { pitch, yaw, roll, x, y, z } } },
// degrees from the bone's rest, Hips x/y/z in rig units (cm on the spetsnaz rig). Arms are never keyed: hold.js's stance bones and the hands'
// reach onto the gun hold them, so every weapon keeps its own grip. Each export carries `pace`: metres a second the feet cover at speed 1,
// so the gait plays at (body speed / pace) and the feet never skate.
// Sign conventions measured on this rig: UpLeg pitch − = thigh forward; Leg pitch + = knee bends; Foot pitch + = toes down; Spine pitch + = lean in.
const TAU = Math.PI * 2;
const bump = (p, c, w) => { let d = Math.abs(p - c); d = Math.min(d, 1 - d); return d >= w ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * d / w); }; // a smooth hill on the cycle
const r1 = (v) => Math.round(v * 10) / 10;

// samples f(p) for p in [0,1) at n keys plus the closing key = the first: [[sec, value], …]
function keys(duration, n, f) { const k = []; for (let i = 0; i <= n; i++) { const p = (i % n) / n; k.push([r1(duration * i / n * 100) / 100, r1(f(p))]); } return k; }

// One leg's cycle. p = 0 heel strike of THIS leg. Returns thigh / knee / foot (foot relative to the shin so the sole lands as asked).
function leg(p, g) {
  const thigh = -g.thigh * Math.cos(TAU * (p - g.lag)) + g.thighBias;  // forward at strike, back at toe-off
  const knee = g.load * bump(p, 0.1, 0.14) + g.knee * bump(p, g.swingAt, g.swingW) + g.kneeBase;
  const shin = thigh + knee;                                           // the shank's world tilt (− = foot ahead)
  const world = g.strike * bump(p, 0, 0.12) + g.toeOff * bump(p, g.toeAt, 0.12) + g.swingFoot * bump(p, g.swingAt + 0.05, 0.16); // the sole's tilt to the ground
  return { thigh, knee, foot: -shin * g.footFollow + world };
}

// A whole gait from its numbers: both legs half a cycle apart, the pelvis bobbing, swaying and turning, the chest turning back.
function gait(g) {
  const n = g.keys ?? 16, D = g.duration;
  const tracks = {};
  for (const [side, off] of [["Left", 0], ["Right", 0.5]]) {
    const at = (p) => leg(((p + off) % 1 + 1) % 1, g);
    tracks[side + "UpLeg"] = { pitch: keys(D, n, (p) => at(g.reverse ? 1 - p : p).thigh) };
    tracks[side + "Leg"] = { pitch: keys(D, n, (p) => at(g.reverse ? 1 - p : p).knee) };
    tracks[side + "Foot"] = { pitch: keys(D, n, (p) => at(g.reverse ? 1 - p : p).foot) };
    tracks[side + "ToeBase"] = { pitch: keys(D, n, (p) => { const q = (((g.reverse ? 1 - p : p) + off) % 1 + 1) % 1; return -g.toeBend * bump(q, g.toeAt, 0.1); }) }; // the toes bend as the heel lifts
  }
  const ph = (p) => (g.reverse ? 1 - p : p);
  tracks.Hips = {
    y: keys(D, n, (p) => g.drop - g.bob * Math.cos(TAU * 2 * (ph(p) - g.bobLag))),     // lowest as the foot lands, highest over the planted leg (or in flight)
    x: keys(D, n, (p) => g.sway * Math.sin(TAU * (ph(p) - 0.25))),                      // weight over the planted foot
    yaw: keys(D, n, (p) => g.hipYaw * Math.cos(TAU * ph(p))),                          // the pelvis turns with the leg reaching forward
    roll: keys(D, n, (p) => g.hipRoll * Math.sin(TAU * (ph(p) - 0.25))),
    pitch: keys(D, n, (p) => g.hipPitch),
  };
  tracks.Spine02 = { yaw: keys(D, n, (p) => -g.hipYaw * 0.55 * Math.cos(TAU * ph(p))), pitch: keys(D, n, (p) => g.lean * 0.4 + g.leanBob * Math.cos(TAU * 2 * ph(p))) };
  tracks.Spine01 = { yaw: keys(D, n, (p) => -g.hipYaw * 0.45 * Math.cos(TAU * ph(p))), pitch: keys(D, n, (p) => g.lean * 0.35), roll: keys(D, n, (p) => -g.hipRoll * 0.6 * Math.sin(TAU * (ph(p) - 0.25))) };
  tracks.Spine = { pitch: keys(D, n, (p) => g.lean * 0.25) };
  tracks.Head = { pitch: keys(D, n, (p) => -g.lean * 0.7) }; // the eyes stay on the horizon however far he leans
  return { duration: D, tracks };
}

const BASE = { thighBias: 0, kneeBase: 0, lag: 0, load: 8, swingAt: 0.73, swingW: 0.2, strike: -10, toeOff: 28, toeAt: 0.55, swingFoot: -6, footFollow: 1, toeBend: 25, drop: 0, bobLag: 0, sway: 1.2, hipRoll: 3, hipPitch: 0, lean: 0, leanBob: 0 };

// ХОДЬБА: a soldier's walk, 1.0 s a cycle, ~1.45 m a cycle (thigh ±25 on a 0.86 m leg)
export const WALK = { pace: 1.45, clip: gait({ ...BASE, duration: 1.0, thigh: 23, knee: 42, kneeBase: 10, bob: 0.8, drop: -4, hipYaw: 3, hipRoll: 1, sway: 0.5, lean: 6, leanBob: 0.4 }) }; // creator 2026-11-30 «как в PUBG MOBILE»: low ready, soft knees, quiet hips
// НАЗАД: the walk run backwards, a shorter step, the toe lands first and rolls onto the heel; leaning a touch back over the gun
export const WALK_BACK = { pace: 0.95, clip: gait({ ...BASE, duration: 1.1, thigh: 18, knee: 38, bob: 0.9, drop: -1.5, hipYaw: 4, lean: 1, strike: 6, toeOff: -8, swingFoot: 8, toeBend: 12, reverse: true }) };
// НАЗАД БЕГОМ: the full-stick backpedal (5 m/s): a quick backward jog, short and low, so the feet keep up with the body
export const RUN_BACK = { pace: 2.6, clip: gait({ ...BASE, duration: 0.72, thigh: 30, knee: 70, load: 15, bob: 1.8, drop: -3, hipYaw: 5, hipRoll: 2, lean: 2, strike: 10, toeOff: -6, swingFoot: 10, toeBend: 10, sway: 0.8, reverse: true }) };
// БЕГ: 0.7 s a cycle, flight between the steps: thigh reaches −50, drives back to +32, the knee folds to ~95 on the swing, chest 8° in
export const RUN = { pace: 4.2, clip: gait({ ...BASE, duration: 0.7, thigh: 30, thighBias: -6, knee: 68, kneeBase: 8, load: 14, swingAt: 0.68, swingW: 0.24, toeAt: 0.42, toeOff: 18, strike: -6, swingFoot: -8, bob: 1.5, drop: -4, bobLag: 0.2, hipYaw: 5, hipRoll: 1.5, sway: 0.5, lean: 11, leanBob: 0.8 }) }; // PUBG-like: forward, low, steady chest
// СПРИНТ: 0.6 s, longer reach and a deeper fold, 14° lean
export const SPRINT = { pace: 6.0, clip: gait({ ...BASE, duration: 0.6, thigh: 36, thighBias: -8, knee: 82, kneeBase: 8, load: 16, swingAt: 0.66, swingW: 0.25, toeAt: 0.4, toeOff: 20, strike: -4, swingFoot: -10, bob: 2.4, drop: -3, bobLag: 0.2, hipYaw: 10, hipRoll: 2, sway: 0.6, lean: 14, leanBob: 1.5 }) };
// ПРИСЕД ШАГОМ: over the crouch's bent legs (bone offsets in humanoid-locomotion.js): small low steps, no bob
export const CROUCH_WALK = { pace: 1.0, clip: gait({ ...BASE, duration: 1.2, thigh: 16, knee: 22, load: 4, bob: 0.4, drop: 0, hipYaw: 4, hipRoll: 1.5, sway: 0.8, strike: -6, toeOff: 14, toeBend: 12, lean: 0 }) };
// ПОВОРОТ НА МЕСТЕ: the feet step as the body comes round (creator: «сначала торс, потом ноги, и чтобы ноги двигались»): lift, small reach, set down
export const TURN_STEP = { pace: 0, clip: gait({ ...BASE, duration: 0.8, thigh: 6, thighBias: -4, knee: 32, load: 2, swingAt: 0.7, swingW: 0.22, bob: 0.6, drop: -0.8, hipYaw: 4, hipRoll: 2, sway: 1.5, strike: 0, toeOff: 10, toeAt: 0.58, swingFoot: 0, toeBend: 8, footFollow: 1 }) };

// СТОЙКА: 3.6 s, feet planted, knees soft; the weight drifts a centimetre and a half, the chest breathes ±1.5° (creator: «лёгкое шевеление и дыхание»)
const I = 3.6, IN = 12;
const breath = (p) => Math.sin(TAU * p * 1); // one breath in the loop's first half, out in the second
const shift = (p) => Math.sin(TAU * p);
export const IDLE_RIFLE = { pace: 0, clip: { duration: I, tracks: {
  Hips: { x: keys(I, IN, (p) => 1.5 * shift(p)), y: keys(I, IN, (p) => -1.8 + 0.3 * Math.cos(TAU * 2 * p)), roll: keys(I, IN, (p) => 0.8 * shift(p)) },
  LeftUpLeg: { pitch: keys(I, IN, () => -6) }, RightUpLeg: { pitch: keys(I, IN, () => -6) },
  LeftLeg: { pitch: keys(I, IN, (p) => 11 - 1.5 * shift(p)) }, RightLeg: { pitch: keys(I, IN, (p) => 11 + 1.5 * shift(p)) },
  LeftFoot: { pitch: keys(I, IN, (p) => -5 + 1.5 * shift(p)) }, RightFoot: { pitch: keys(I, IN, (p) => -5 - 1.5 * shift(p)) },
  Spine02: { roll: keys(I, IN, (p) => -0.8 * shift(p)) },
  Spine01: { pitch: keys(I, IN, (p) => 1.5 * breath(p)) },
  Spine: { pitch: keys(I, IN, (p) => -1.5 * breath(p)) },
  Head: { yaw: keys(I, IN, (p) => 1.2 * Math.sin(TAU * p + 1)), pitch: keys(I, IN, (p) => 0.6 * breath(p)) },
} } };
// the stance's upper body alone (Spine and up), for the crouch's arms channel
export const IDLE_UPPER = { pace: 0, clip: { duration: I, tracks: { Spine01: IDLE_RIFLE.clip.tracks.Spine01, Spine: IDLE_RIFLE.clip.tracks.Spine, Head: IDLE_RIFLE.clip.tracks.Head } } };

// ЛЁЖА (creator 2026-11-30, PUBG reference; bones over the walk left him hovering on his arms): its own full-body pose, played as an override.
// Flat on the belly: the pelvis pitched forward to the ground and dropped 82 cm (rig cm), the chest lifted onto the elbows,
// legs straight back and a touch apart, toes dug in, a slow breath in the back (her picks)
const PR = 3.0, PN = 6;
const mkProne = (DROP) => ({ pace: 0, clip: { duration: PR, tracks: {
  Hips: { pitch: keys(PR, PN, () => 86), y: keys(PR, PN, (p) => -DROP * (1 - 0.005 * Math.sin(TAU * p))) },
  Spine: { pitch: keys(PR, PN, (p) => -10 - 0.8 * Math.sin(TAU * p)) },
  Spine01: { pitch: keys(PR, PN, () => -14) },
  Spine02: { pitch: keys(PR, PN, () => -10) },
  Head: { pitch: keys(PR, PN, () => -28) },
  LeftUpLeg: { pitch: keys(PR, PN, () => 2), roll: keys(PR, PN, () => -7) }, RightUpLeg: { pitch: keys(PR, PN, () => 2), roll: keys(PR, PN, () => 7) },
  LeftLeg: { pitch: keys(PR, PN, () => 6) }, RightLeg: { pitch: keys(PR, PN, () => 6) },
  LeftFoot: { pitch: keys(PR, PN, () => 50) }, RightFoot: { pitch: keys(PR, PN, () => 50) },
} } });

// ПОЛЗАНИЕ (creator 2026-11-30 «анимацию ползания сделай»): the PRONE body with the legs working: one knee at a time swings out
// to the side and draws up toward the chest, the other pushes straight; the pelvis rolls onto the pushing side (her picks)
const CR = 1.3, CN = 16;
const pull = (p) => bump(p, 0.25, 0.3);
const mkCrawl = (DROP) => ({ pace: 0.9, clip: { duration: CR, tracks: {
  Hips: { pitch: keys(CR, CN, () => 86), y: keys(CR, CN, (p) => -DROP * (1 - 0.01 * Math.abs(Math.sin(TAU * p)))), roll: keys(CR, CN, (p) => 6 * Math.sin(TAU * p)), yaw: keys(CR, CN, (p) => 4 * Math.sin(TAU * p)) },
  Spine: { pitch: keys(CR, CN, () => -10), yaw: keys(CR, CN, (p) => -3 * Math.sin(TAU * p)) },
  Spine01: { pitch: keys(CR, CN, () => -14), yaw: keys(CR, CN, (p) => -2 * Math.sin(TAU * p)) },
  Spine02: { pitch: keys(CR, CN, () => -10) },
  Head: { pitch: keys(CR, CN, () => -28) },
  LeftUpLeg: { pitch: keys(CR, CN, (p) => 2 - 22 * pull(p)), roll: keys(CR, CN, (p) => -7 - 30 * pull(p)) },
  RightUpLeg: { pitch: keys(CR, CN, (p) => 2 - 22 * pull((p + 0.5) % 1)), roll: keys(CR, CN, (p) => 7 + 30 * pull((p + 0.5) % 1)) },
  LeftLeg: { pitch: keys(CR, CN, (p) => 6 + 70 * pull(p)) }, RightLeg: { pitch: keys(CR, CN, (p) => 6 + 70 * pull((p + 0.5) % 1)) },
  LeftFoot: { pitch: keys(CR, CN, (p) => 50 - 25 * pull(p)) }, RightFoot: { pitch: keys(CR, CN, (p) => 50 - 25 * pull((p + 0.5) % 1)) },
} } });
// the hips drop is in each rig's own units (creator's bodies differ): spetsnaz cm 82, heavy CT agent inches 32.3, the CONFLICT ZONE balaclava soldier metres 0.82
const DROPS = { cm: 82, in: 82 / 2.54, m: 0.82 }, PRONE_CACHE = {};
// БЕЗ КОЛЕН (creator 2026-12-05 «убери в них изгибы локтей и колен»): every authored clip folds its knee into the thigh: the thigh
// turns half the knee back (so the leg points where the bent leg put the ankle), the shin stays straight, the foot keeps its world tilt
function straightLegs(c) {
  const t = c?.clip?.tracks ?? c?.tracks; if (!t) return c;
  for (const side of ["Left", "Right"]) {
    const L = t[side + "Leg"]?.pitch; if (!L) continue;
    const at = (k) => L.find((q) => Math.abs(q[0] - k) < 1e-6)?.[1] ?? L[0][1];
    const U = t[side + "UpLeg"] ??= {}; U.pitch = (U.pitch ?? L.map(([k]) => [k, 0])).map(([k, v]) => [k, r1(v + at(k) / 2)]);
    const F = t[side + "Foot"]; if (F?.pitch) F.pitch = F.pitch.map(([k, v]) => [k, r1(v + at(k) / 2)]);
    t[side + "Leg"] = { pitch: L.map(([k]) => [k, 0]) };
  }
  return c;
}
export const proneFor = (model) => {
  const id = String(typeof model === "string" ? model : model?.id ?? ""), u = id.includes("heavy-ct") ? "in" : id.includes("787bb2935cd82fddb237e0b5f2c59a8615e71b85ea6f3263b9dcf621e73053fc") ? "m" : "cm";
  return PRONE_CACHE[u] ??= { PRONE: mkProne(DROPS[u]), PRONE_CRAWL: mkCrawl(DROPS[u]) };
};
export const { PRONE, PRONE_CRAWL } = proneFor("");

// ПРЫЖОК (creator 2026-11-30 «анимацию прыжка нормально сделай»): legs and hips only, so the arms keep the rifle at the chest.
// A held airborne pose that breathes: knees drawn up, one leg a touch ahead, toes down, the chest leaning into the jump (her picks)
const JD = 0.8, JN = 8;
export const JUMP = { pace: 0, clip: { duration: JD, tracks: {
  Hips: { pitch: keys(JD, JN, (p) => 6 + 2 * Math.sin(TAU * p)) },
  Spine: { pitch: keys(JD, JN, () => 6) },
  LeftUpLeg: { pitch: keys(JD, JN, (p) => -48 - 6 * Math.sin(TAU * p)), roll: keys(JD, JN, () => -4) },
  RightUpLeg: { pitch: keys(JD, JN, (p) => -26 + 6 * Math.sin(TAU * p)), roll: keys(JD, JN, () => 4) },
  LeftLeg: { pitch: keys(JD, JN, (p) => 78 + 6 * Math.sin(TAU * p)) }, RightLeg: { pitch: keys(JD, JN, (p) => 58 - 6 * Math.sin(TAU * p)) },
  LeftFoot: { pitch: keys(JD, JN, () => 22) }, RightFoot: { pitch: keys(JD, JN, () => 18) },
} } };

// creator 2026-12-08 «да возвращай»: knees and elbows are back; straightLegs stays for a switch back
// for (const c of [WALK, WALK_BACK, RUN_BACK, RUN, SPRINT, CROUCH_WALK, TURN_STEP, IDLE_RIFLE, JUMP]) straightLegs(c);
