// The rifle held at the shoulder, as everyone else sees a soldier: the carbine rides the body (child "gun"),
// stock in the right shoulder, barrel straight ahead; the hands reach onto its pistol grip and foregrip.
// Numbers are her pick: grip 1.0 m up, 0.15 m right, 0.32 m ahead of the body centre (spetsnaz body, shoulder at 1.26).
export const GUN_AT = { x: 0.13, y: 1.16, z: -0.4 }; // shouldered (creator 2026-11-29: «не держал ствол от бедра»): stock in the shoulder at 1.26, cheek over the sight; was y 1.0 // at the chest, in the hands, the sight below the mask (creator: "не в моей голове")
// the rifle rides the chest bone (creator 2026-11-29: «оружие в руках у модели тоже шевелилось»): it breathes, steps and turns with the torso.
// measured on the spetsnaz rig: this offset in Spine2's frame puts the grip at GUN_AT, level, barrel ahead
// В БУНКЕРЕ (creator 2026-11-30: «оружие и руки к груди, не направлять ствол в камеру»): low ready across the chest, muzzle down to his left
export const HUB_GUN = { attachment: { bone: "Spine2" }, feetPosition: { x: -0.04, y: -0.22, z: 0.47 }, rotation: { yaw: 252, pitch: -32, roll: 0 } };
// НА БЕГУ (creator 2026-11-30: «если я бегу то он прижимает оружие к себе»): port arms, across the chest, muzzle up to his left (her pick)
export const RUN_GUN = { attachment: { bone: "Spine2" }, feetPosition: { x: 0.0, y: -0.12, z: 0.42 }, rotation: { yaw: 250, pitch: 35, roll: 0 } };
// ХВАТ ПО ПРИЦЕЛУ (fps.js tpvAim): the barrel held on the crosshair over the shoulder. RUN_AIM: the port-arms barrel off the run, degrees
// (+yaw = to his left, +pitch = up). TPV_BLADE: each gun's own stance, degrees the hips turn the legs off the chest (her picks)
export const AIM = { everyMs: 140, gain: 0.7, dead: 1.2, yawMax: 40, pitchMax: 45 /* creator 2026-12-01 «смотрю в небо, а персонаж куда смотрит?»: was 18 */, chestMax: 15 }; // creator 2026-11-30 «персонажа и так он кривит»: ksvk pinned the spine at 45° pitch, hips −35°
export const RUN_AIM = { yaw: 55, pitch: 38 };
export const TPV_BLADE = { minigun: 6, m249: 6, mg3: 6, rpg7: 8, svd: 7, mk14: 7, sniper: 8, ksvk: 9, pkm: 6, ak74: 4, m4: 3, val: 3, bizon: 3, saiga: 5, obrez: 2, mp5: 2, pm: 0, glock: 0, aps: 1 };
export const GUN_FWD = { ksvk: { x: -0.28, z: 0.16 } }; // x: Spine2's +x is his left, so −0.14 brings it to the right shoulder (creator 2026-11-30 «к правому плечу»; measured: the grip sat 4 cm left of centre) // creator 2026-11-30 «винтовку вперёд отодвинь»: the long 12.7 mm sits this far further out from the chest, hands follow (they reach the gun)
// СТВОЛ РОВНО ВПЕРЁД (creator 2026-11-30 «ствол подними, ровно вперёд, но чтобы шевелилась вместе с персонажем»): the gun stays on the chest bone
// (it breathes and steps with him); this counters the weapon stance's own chest lean/turn so the barrel reads level and straight.
// +pitch = barrel up, +yaw = to his left (measured on GUN_BONE). ksvk: chest pitch 14 → +10 back, +4 lift (her pick); hips −16 + chest 13 → +3
export const GUN_ROT = { ksvk: { yaw: 3, pitch: 24 } }; // chest lean 24: +20 back, +4 lift
export const gunRot = (w, r = GUN_BONE.rotation) => { const f = GUN_ROT[w]; return f ? { yaw: r.yaw + (f.yaw ?? 0), pitch: r.pitch + (f.pitch ?? 0), roll: r.roll + (f.roll ?? 0) } : r; };
export const gunPos = (w, p = GUN_BONE.feetPosition) => { const f = GUN_FWD[w]; return f ? { x: p.x + (f.x ?? 0), y: p.y + (f.y ?? 0), z: p.z + (f.z ?? 0) } : p; };
export const GUN_BONE = { attachment: { bone: "Spine2" }, feetPosition: { x: 0.08, y: 0, z: 0.36 }, rotation: { yaw: 171.6, pitch: 1.5, roll: 0 } }; // creator 2026-11-30 «криво»: pitch 7.4 drew the barrel ~20° up on a range dummy, -1 a touch down: 1.5 is level // measured on the creator 2026-11-30: 213.6 drew the barrel 42° left of the camera («смотрит в бок»)
// the fingers close round the grip and the handguard (the spetsnaz rig: <Side>Hand<Finger>1..3, curled by pitch: the bone runs along +Y)
const CURL = {};
for (const side of ["Left", "Right"]) for (const f of ["Index", "Middle", "Ring", "Pinky"]) for (const j of [1, 2, 3]) CURL[side + "Hand" + f + j] = { pitch: 70 };
// СТОЙКА (creator 2026-11-29: «чтобы он не стоял криво»): the aiming clip stands wide and bladed; legs drawn in, hips squared,
// the chest turned back so the shoulders face ahead (Spine2: Spine/Spine1 belong to the torso-first turn in humanoid-locomotion.js)
const STANCE = {};
for (const pre of ["", "mixamorig:"]) { STANCE[pre + "LeftUpLeg"] = { roll: 0 }; STANCE[pre + "RightUpLeg"] = { roll: 0 }; /* creator 2026-11-30 «кривит»: no splay, legs straight under him */ STANCE[pre + "Hips"] = { yaw: -15 }; STANCE[pre + "Spine2"] = { yaw: 15 }; } // боевая стойка (creator: «стойку ног пошире»): feet a touch wider than the clip; -8 was «слишком широко»
// ХВАТ ПОД КАЖДЫЙ СТВОЛ (creator 2026-11-29: «руки ... всегда подстраивались под каждое оружие»): offsets in the gun's frame,
// -z toward the muzzle; the left hand sits ~45% out along each gun's own handguard, measured from its model (her picks)
export const HANDS = {
  m4:     { R: { x: 0, y: 0.03, z: 0.18 }, L: { x: -0.01, y: 0.04, z: -0.2 } },
  ak74:   { R: { x: 0, y: 0.03, z: 0.18 }, L: { x: -0.01, y: 0.05, z: -0.28 } },
  aps:    { R: { x: 0, y: 0.03, z: -0.07 }, L: { x: -0.035, y: 0.02, z: -0.08 } },
  bizon:  { R: { x: 0, y: 0.03, z: 0.17 }, L: { x: -0.01, y: 0.02, z: -0.2 } },
  svd:    { R: { x: 0, y: 0.03, z: 0.18 }, L: { x: -0.01, y: 0.085, z: -0.16 }, LP: { x: -0.45, y: 0.55, z: -0.25 } }, // creator 2026-11-30: «левую руку чутка поверни, и вверх чуть»
  mk14:   { R: { x: 0, y: 0.03, z: 0.18 }, L: { x: -0.01, y: 0.085, z: -0.16 }, LP: { x: -0.45, y: 0.55, z: -0.25 } }, // МК14 held as the СВД
  val:    { R: { x: 0, y: 0.03, z: 0.18 }, L: { x: -0.01, y: 0.05, z: -0.22 } },
  mp5:    { R: { x: 0, y: 0.03, z: 0.16 }, L: { x: -0.01, y: 0.05, z: -0.14 } },
  saiga:  { R: { x: 0, y: 0.03, z: 0.18 }, L: { x: -0.01, y: 0.05, z: -0.3 } },
  pkm:    { R: { x: 0, y: 0.03, z: 0.2 },  L: { x: -0.02, y: 0.04, z: -0.19 } },
  m249:   { R: { x: 0, y: 0.03, z: 0.2 },  L: { x: -0.02, y: 0.04, z: -0.3 } },
  mg3:    { R: { x: 0, y: 0.03, z: 0.2 },  L: { x: -0.02, y: 0.04, z: -0.28 } },
  minigun: { R: { x: 0, y: 0.03, z: 0.2 }, L: { x: 0, y: -0.06, z: -0.1 } }, // left fist on the front vertical grip
  rpg7:   { R: { x: 0, y: 0.03, z: 0.0 },  L: { x: -0.02, y: 0.03, z: -0.21 } },
  obrez:  { R: { x: 0, y: 0.03, z: 0.08 }, L: { x: -0.01, y: 0.04, z: -0.14 } },
  sniper: { R: { x: 0, y: 0.0, z: 0.16 },  L: { x: -0.01, y: 0.0, z: -0.36 } },
  ksvk:   { R: { x: 0.03, y: 0.0, z: 0.11 },   L: { x: -0.01, y: -0.03, z: -0.46 }, LP: { x: -0.4, y: -0.45, z: -0.3 } }, // creator 2026-11-30 «руки всё ещё не исправлены»: at -0.19 the left hand cupped the receiver under the chin; now out on the handguard, elbow under it
  pm:     { R: { x: 0, y: 0.03, z: -0.07 }, L: { x: -0.035, y: 0.02, z: -0.08 } }, // two hands on the grip, the left cupping the right
  glock:  { R: { x: 0, y: 0.03, z: -0.07 }, L: { x: -0.035, y: 0.02, z: -0.08 } },
};
export const handsFor = (weapon) => HANDS[weapon] ?? HANDS.m4;
export const handReach = (id, side, off, lp) => side === "R"
  ? { reach: { to: { object: id + "/gun", offset: off }, pole: { object: id, offset: { x: 0.4, y: -0.2, z: 0.15 } } } } // on the pistol grip; the elbow down and a little out (creator 2026-11-30 screenshot: at x .7 y .6 it stuck out sideways)
  : { reach: { to: { object: id + "/gun", offset: off }, pole: { object: id, offset: lp ?? { x: -0.35, y: -0.3, z: -0.35 } } } }; // elbow under the handguard, not swung back (creator 2026-11-30 screenshot); palm up under the handguard
// СТОЙКА ПОД КАЖДЫЙ СТВОЛ (creator 2026-11-30: «к каждому оружию своя стойка»): her picks, degrees on top of the base stance
const KIND = { minigun: "mg", m249: "mg", mg3: "mg", rpg7: "mg", pm: "pistol", glock: "pistol", aps: "pistol", pkm: "mg", sniper: "sniper", ksvk: "sniper", svd: "sniper", mk14: "sniper", saiga: "shotgun", obrez: "shotgun" };
const POSE = {
  pistol:  { Hips: { yaw: 0 }, Spine2: { yaw: 0, pitch: 4 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } },              // square to the target, arms out
  mg:      { Hips: { yaw: -22 }, Spine2: { yaw: 18, pitch: -8 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } }, // wide feet, leaning back against the weight
  sniper:  { Hips: { yaw: -28 }, Spine2: { yaw: 24, pitch: 10 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } },              // bladed, cheek down on the stock
  shotgun: { Hips: { yaw: -18 }, Spine2: { yaw: 14, pitch: 9 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } }, // weight forward, ready for the kick
};
// СВОЯ СТОЙКА ПОД КАЖДЫЙ СТВОЛ (creator 2026-11-30: «к каждому оружию своя стойка»): each gun's own row over its class (her picks, degrees)
const WPOSE = { // creator 2026-11-30 PUBG reference: +6° forward lean on every long gun, cheek down on the stock
  m4:     { Hips: { yaw: -14 }, Spine2: { yaw: 12, pitch: 8 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } },                 // modern rifle: squared, compact
  ak74:   { Hips: { yaw: -18 }, Spine2: { yaw: 15, pitch: 10 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } }, // bladed a touch more, leaning in
  val:    { Hips: { yaw: -10 }, Spine2: { yaw: 9, pitch: 12 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } },   // quiet gun: low, hunched forward
  mp5:    { Hips: { yaw: -8 }, Spine2: { yaw: 6, pitch: 11 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } },                     // smg: square, close-quarters
  bizon:  { Hips: { yaw: -12 }, Spine2: { yaw: 10, pitch: 9 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } },
  pkm:    { Hips: { yaw: -16 }, Spine2: { yaw: 13, pitch: -4 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } },  // heavy: wide, leaning back
  svd:    { Hips: { yaw: -16 }, Spine2: { yaw: 13, pitch: 9 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } },
  mk14:   { Hips: { yaw: -16 }, Spine2: { yaw: 13, pitch: 9 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } },
  sniper: { Hips: { yaw: -16 }, Spine2: { yaw: 13, pitch: 3 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } },
  ksvk:   { Hips: { yaw: -16 }, Spine2: { yaw: 13, pitch: 24 }, /* «сильнее наклони вперёд»: 14 → 24 */ Neck: { pitch: -12 }, Head: { pitch: -12, yaw: 3 }, /* «шею и голову выровняй»: the head undoes the chest lean (−24) and turn, eyes level ahead */ LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } }, // 12.7 mm: braced wide; creator 2026-11-30 «наклони ... вперёд, не в бока»: chest leans forward, pitch 4 → 14, the turn stays 13
  saiga:  { Hips: { yaw: -18 }, Spine2: { yaw: 14, pitch: 9 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } },
  obrez:  { Hips: { yaw: -8 }, Spine2: { yaw: 6, pitch: 7 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } },  // sawn-off: square, weight forward
  pm:     { Hips: { yaw: 0 }, Spine2: { yaw: 0, pitch: 4 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } },
  glock:  { Hips: { yaw: -4 }, Spine2: { yaw: 3, pitch: 3 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } },
  aps:    { Hips: { yaw: -6 }, Spine2: { yaw: 5, pitch: 2 }, LeftUpLeg: { roll: 0, pitch: 0 }, RightUpLeg: { roll: 0, pitch: 0 } },
};
export const stanceFor = (weapon) => { const P = WPOSE[weapon] ?? POSE[KIND[weapon]]; if (!P) return STANCE; const o = { ...STANCE }; for (const pre of ["", "mixamorig:"]) for (const [b, v] of Object.entries(P)) o[pre + b] = { ...(STANCE[pre + b] ?? {}), ...v }; return o; };
// НЕЙТРАЛЬНАЯ СТОЙКА (creator 2026-11-30: «персонажа в нейтральную стойку»): the bunker's stand, square, feet at shoulder width
const NEUTRAL = {}; for (const pre of ["", "mixamorig:"]) { NEUTRAL[pre + "Hips"] = { yaw: 0 }; NEUTRAL[pre + "Spine2"] = { yaw: 0 }; NEUTRAL[pre + "LeftUpLeg"] = { roll: -4 }; NEUTRAL[pre + "RightUpLeg"] = { roll: 4 }; }
export function holdBones(id, extra = {}, weapon, neutral) {
  const h = handsFor(weapon);
  return { ...CURL, ...(neutral ? NEUTRAL : stanceFor(weapon)), ...extra, RightHand: handReach(id, "R", h.R), LeftHand: handReach(id, "L", h.L, h.LP) };
}
// the same rifles the first-person eye holds (creator's ask): the M4 (origin at the grip) and the sniper, its stock wrist moved onto the grip
export const M4_MODEL = { id: "/cdn/value.aafd89b7dab4861f8de1fb615a2b35bab9f9d0b9de929a410f6cc442defc788d.glb", offset: [0, -0.02, 0.005] }; // creator 2026-11-30 «м4а4 в руках отодвинь назад», then «ище на столько же»: 12 cm back toward the shoulder // creator 2026-11-30: «второй файл замени вместо М4»; CS2 M4A4, muzzle −z, its grip moved onto the old grip, mag built in
export const M4_MAG = "/cdn/value.53a5d7faaf3bbee4c55f992700a7fa7634fb5257b250106cad9a32c5f47c47af.glb";
export const SNIPER_TP = { id: "/cdn/value.961fc27b06058497d6a87382b3bafab21aba026561f2f7693403bf3ba6d29e7c.glb", offset: [-0.004, -0.075, -0.25] };
export const AK_TP = { id: "/cdn/value.66822db1b70a220cee85546878e7bef6332e5bf026e39863edd9984b486d6846.glb", offset: [0.007, -0.118 + 0.11, -0.111 + 0.05] }; // the АК-74М on the body, grip where the M4's sits
export const PISTOL_TP = { pm: { id: "/cdn/value.657873db334549fd8d544ab487aab7f854e82147fa8c4d4d3f8fe47724f38593.glb", offset: [0, -0.086 + 0.1, -0.048 - 0.1] }, glock: { id: "/cdn/value.3c9853cc2d36b5a8f60426614bb92357a56f422864ddd1975c3b35c0847159bd.glb", offset: [0, -0.09 + 0.1, -0.062 - 0.1] } };
export const LONG_TP = { minigun: { id: "/cdn/value.35ae1e40aa8f99f915bc0a26649a099a04cf9ffd68699a4a44102d881bb339a6.glb", offset: [0.017, -0.14 + 0.11, -0.218 + 0.05] }, m249: { id: "/cdn/value.a19d3463652a027248ed9bc0002b638d0883bda2e47e353ff3d10d8eae6bee94.glb", offset: [0.005, -0.14 + 0.11, -0.178 + 0.05] }, mg3: { id: "/cdn/value.1ee89a79530ee5b241b78031961235dab00e20d3114eab4ec42fb1a99c6f9d9d.glb", offset: [0.012, -0.14 + 0.11, -0.083 + 0.05] }, rpg7: { id: "/cdn/value.9034940d559317e9fd51b4a326874ecad48405ffcee523ad36101d3596670bfc.glb", offset: [-0.016, -0.116 + 0.11, 0.132 + 0.05] }, /* creator 2026-12-07 «взял РПГ, а в руках М4»: the new guns their own body model */ aps: { id: "/cdn/value.0572a30857f2b13e3178286960deb5d40a11cf2b82e4da7b75e8f1593089df15.glb", offset: [0, -0.133 + 0.11, -0.053 + 0.05] }, bizon: { id: "/cdn/value.862e4e4eab24fbc9ef6f990a69cc59010f5e9ad3377672b944ab8add7e28732b.glb", offset: [0, -0.113 + 0.11, -0.009 + 0.05] }, svd: { id: "/cdn/value.746c3c4affb93ccd16c2c29f1326e3ffdf6526a09929fb0e8fe9b8232c1203e9.glb", offset: [0, -0.1 + 0.11, -0.277 + 0.05] }, mk14: { id: "/cdn/value.af48d2c934e865bf4bddc6332a7d92e147bc7d50fc6d987b076d6217fbf35a35.glb", offset: [0, -0.1 + 0.11, -0.277 + 0.05] }, val: { id: "/cdn/value.edbd888a3a55225483960dd9bcb85dbd015e811b05a5ae31ac7f8d594770d5c6.glb", offset: [0, -0.115 + 0.11, -0.079 + 0.05] }, mp5: { id: "/cdn/value.153de41286b7baa2c9ff79273b25f3fc1967070a1de53debfe4e3125d9f72511.glb", offset: [-0.006, -0.109 + 0.11, -0.037 + 0.05] }, saiga: { id: "/cdn/value.29d97547b7f987795efca6dcbe3464f9e5976c1fe8eb2004c74748be8224e7d8.glb", offset: [0.009, -0.112 + 0.11, -0.121 + 0.05] }, pkm: { id: "/cdn/value.a361da3428b51ef0ec24b916c1d23edc1a794a934b95437ffcfef1311b25c0a7.glb", offset: [-0.011, -0.137 + 0.11, -0.171 + 0.05] }, obrez: { id: "/cdn/value.2bd99819ad94208402bd9eb2cf65a1c1ba0b783e8faf33970d930cbf063f1b6c.glb", offset: [0, -0.107 + 0.11, -0.133 + 0.05] }, ksvk: { id: "/cdn/value.0820983c16df76857bb27325f435c2b3d7726ea50b1890e68f8a570dca2c3a0f.glb", offset: [0.017, -0.164 + 0.11 + 0.09, -0.333 + 0.05 - 0.26 + 0.09 + 0.18] } /* creator 2026-11-30 «авп также само отодвинь назад», then «ище отодвинь»: +18 cm back */ /* creator 2026-11-30 «поправь положение авп»: 9 cm up and back, the grip in the right hand (fitted on the twin) */ /* creator 2026-11-30: «первый файл замени вместо ксвк»: CS2 AWP, bore on the old bore, 0.26 back so its grip meets the hand */ };
export const gunChild = (extra = {}) => ({ id: "gun", model: M4_MODEL, ...GUN_BONE, castShadow: true, visibleRange: { max: 40 }, children: [{ id: "mag", model: M4_MAG, castShadow: false, visibleRange: { max: 25 } }], ...extra });
// a body's third-person rifle follows its weapon: "m4" or "sniper"
import { skinned } from "./skins.js";
const TP_SCALE = { rpg7: 1.45 }; // her pick: the true-size tube read as a toy on the blocky body; a rocket-loaded RPG-7 is ~1.4 m
export function showWeapon(ctx, bodyId, weapon, skin) {
  const g = ctx.getObject(bodyId + "/gun"), mag = ctx.getObject(bodyId + "/gun/mag");
  if (!g) return;
  g.primitive = null; g.model = skinned(weapon === "sniper" ? SNIPER_TP : weapon === "ak74" ? AK_TP : PISTOL_TP[weapon] ?? LONG_TP[weapon] ?? M4_MODEL, weapon, skin);
  if (mag) mag.visible = false; // the M4A4 carries its own magazine
  { const k = TP_SCALE[weapon] ?? 1; if ((g.scale?.x ?? g.scale ?? 1) !== k) g.scale = k; } // creator 2026-12-07 «почему моделька рпг такая маленькая»
  const body = ctx.getObject(bodyId), h = handsFor(weapon);
  if (body?.bones?.RightHand?.reach) { const b = body.bones; const st = stanceFor(weapon); for (const k of Object.keys(st)) if (!/^(mixamorig:)?(Spine2)$/.test(k) || !b[k]?.roll) b[k] = { ...(b[k] ?? {}), ...st[k] }; b.RightHand = handReach(bodyId, "R", h.R); if (!body.state?.crouch) b.LeftHand = handReach(bodyId, "L", h.L, h.LP); } // the hands follow the gun they now hold
}
// В РУКЕ ПОД ПАК (creator 2026-12-05 «исправь положения оружия под новые модели ... анимации не подкручивай»): the clips play untouched;
// every gun rides the right fist of the blocky body, its pistol grip in the fist, the barrel laid along the line the rifle clip puts
// between the two hands. Measured on the blocky spetsnaz in the pack's aiming idle (rifles) and pistol idle (pistols): RightHand's frame
const FIST = { x: -0.03, y: 0.05, z: 0.01 }; // the fist's centre in the wrist joint's frame
const Q_RIFLE = { x: 0.4642, y: -0.1267, z: -0.4153, w: 0.772 } /* creator 2026-12-08 «оружие поправь в руках»: the old pre-Roblox bodies are back and their RightHand frame is the one this turn was first fitted on; the +54.8° turn below was for the blocky body and laid the barrel across the chest (seen top-down in НУСА, ~52° off the arm) */ /* was { x: 0.6032, y: 0.2428, z: -0.1551, w: 0.7437 }, creator 2026-12-05 «ствол поверни чтобы смотрела вперёд»: measured barrel 55° off the body yaw on the range; turned +54.8° about the gun up axis (was x .4642 y -.1267 z -.4153 w .772) */, Q_PISTOL = { x: 0.603, y: 0.373, z: -0.134, w: 0.692 };
const GRIP_FIX = { x: 0, y: 0.04, z: -0.04 }; // HANDS.R sat on the trigger guard's tail; the visible pistol grip is 4 cm up and ahead (looked on the M4)
const HAND_PISTOLS = new Set(["pm", "glock", "aps"]);
const qrot = (q, v) => { const { x, y, z, w } = q, ix = w * v.x + y * v.z - z * v.y, iy = w * v.y + z * v.x - x * v.z, iz = w * v.z + x * v.y - y * v.x, iw = -x * v.x - y * v.y - z * v.z; return { x: ix * w + iw * -x + iy * -z - iz * -y, y: iy * w + iw * -y + iz * -x - ix * -z, z: iz * w + iw * -z + ix * -y - iy * -x }; };
export function handGrip(w) {
  const p = HAND_PISTOLS.has(w), Q = p ? Q_PISTOL : Q_RIFLE, r = (HANDS[w] ?? HANDS.m4).R;
  const g = p ? r : { x: r.x + GRIP_FIX.x, y: r.y + GRIP_FIX.y, z: r.z + GRIP_FIX.z }, o = qrot(Q, g);
  return { attachment: { bone: "RightHand" }, feetPosition: { x: FIST.x - o.x, y: FIST.y - o.y, z: FIST.z - o.z }, rotation: { ...Q } };
}
// ── ХВАТ ДЛИННЫХ СТВОЛОВ (creator 2026-12-05 «полная диагностика ... руки не совпадают с точками хвата») ──
// Cause, measured on a test fighter: the pack's rifle clips blade the blocky body ~45° and spread the hands for a longer rifle, so the
// hands never met a gun held straight; the old reach also bent the elbows toward fixed poles with no hand turn, twisting the wrists.
// Now: each gun's own pistol grip (R) and handguard (L) points, read off its model's side profile (gun frame, metres, -z = muzzle);
// the gun is placed so its grip lands at one shoulder point, barrel straight; both hands reach with the clip's own gripping turn, no pole;
// the chest is squared 25° so the short blocky arms reach the handguard.
export const GRIP = {
  m4:     { R: { y: -0.06, z: 0.02 },  L: { y: 0.03, z: -0.22 } },
  ak74:   { R: { y: -0.06, z: -0.04 }, L: { y: -0.01, z: -0.30 } },
  bizon:  { R: { y: -0.06, z: 0.06 },  L: { y: -0.01, z: -0.15 } },
  val:    { R: { y: -0.06, z: -0.01 }, L: { y: -0.01, z: -0.28 } },
  mp5:    { R: { y: -0.06, z: 0.02 },  L: { y: -0.02, z: -0.20 } },
  saiga:  { R: { y: -0.07, z: -0.06 }, L: { y: -0.01, z: -0.42 } },
  obrez:  { R: { y: -0.06, z: -0.07 }, L: { y: 0.0,  z: -0.30 } },
  pkm:    { R: { y: -0.09, z: -0.10 }, L: { y: -0.03, z: -0.42 } },
  m249:   { R: { y: -0.09, z: -0.10 }, L: { y: -0.03, z: -0.42 } },
  mg3:    { R: { y: -0.09, z: -0.10 }, L: { y: -0.03, z: -0.40 } },
  minigun: { R: { y: -0.09, z: -0.10 }, L: { y: -0.12, z: -0.22 } },
  rpg7:   { R: { y: -0.07, z: -0.02 }, L: { y: -0.03, z: -0.25 } },
  svd:    { R: { y: -0.05, z: -0.18 }, L: { y: 0.02, z: -0.45 } },
  mk14:   { R: { y: -0.08, z: -0.22 }, L: { y: 0.03, z: -0.52 } },
  sniper: { R: { y: -0.10, z: -0.03 }, L: { y: -0.07, z: -0.40 } },
  ksvk:   { R: { y: -0.06, z: 0.06 },  L: { y: 0.04, z: -0.35 } },
};
export const GRIP_AT = { stand: { x: 0.06, y: 0.9, z: -0.26 }, crouch: { x: 0.06, y: 0.5, z: -0.26 } }; // creator 2026-12-05 «смотри за ним, и поправляй оружие и руки»: seen on the twin, at y 1.06 the rifle ran through the helmet; 16 cm lower and 6 cm out it rides at the chest under the chin // creator 2026-12-05 «всё ище криво»: at z -0.06 the receiver sat inside the chest; 20 cm out the rifle rides in front of the face, both hands land (measured on a test fighter) // where the right fist sits on the blocky body (measured reach: both hands land)
const L_REACH = 0.07; // the blocky left arm reaches only ~7 cm past the grip once the gun is out of the chest: the left hand holds at the magwell (measured: 0 cm miss) // the blocky left arm (0.52 m, measured) reaches 25 cm past the grip at most: a longer handguard is held nearer the receiver
const HAND_Q = { R: { x: -0.613, y: -0.484, z: -0.037, w: 0.623 }, L: { x: -0.71, y: -0.626, z: -0.126, w: 0.296 } }; // the pack clip's own grip turn of each hand, turned onto a straight barrel
export const SQUARE_CHEST = 0; // was 25 to bring the short bent arms to the handguard; rigid arms keep the clip's own chest // Spine02 yaw: the clip's 45° blade down to ~20°
const gripOf = (w) => GRIP[w] ?? GRIP.m4;
export function gripRoot(w, crouch) { const A = GRIP_AT[crouch ? "crouch" : "stand"], R = gripOf(w).R; return { x: A.x, y: A.y - R.y, z: A.z - R.z }; }
// creator 2026-12-05 «оружие должно быть вместе с руками, а не отдельным объектом»: every long gun rides the right hand bone; the right hand
// reaches a fixed point on the body (GRIP_AT) with the turn measured on a test fighter, so the gun lands where it stood, and now moves with the arm
const QH = { x: -0.658, y: -0.422, z: 0.0705, w: 0.62 }, QH_INV = { x: 0.658, y: 0.422, z: -0.0705, w: 0.62 }; // RightHand's measured turn in the body frame when gripping a straight barrel
const BENT_FIX = { m249: { x: 0, y: 0, z: -0.4226, w: 0.9063 } }; // 2026-12-08, elbows back: the M249 model lies 50° off the M4's axes; turned about its own Z it sits level at the shoulder (looked on a CZ dummy beside 3 other turns)
const qmul = (a, b) => ({ x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z });
export function longInHand(w) { { const g = longInHandOld(w), at = { x: -0.0397, y: -0.0379, z: -0.0642 }; /* creator 2026-12-08 «Опускай»: was the old M4 point, which put the magazine bottom in the fist; 13 cm down and 7 cm back puts the pistol grip in it (looked side-on on a CZ dummy) */ return { ...g, feetPosition: { ...at }, rotation: { x: 0.678, y: 0.112, z: -0.205, w: 0.697 } }; } /* 2026-12-08 «ствол мимо прицела»: the old turn left the gun 36° off and rolled 66° on its side; this one is solved from the hand's measured frame in the aiming idle so the barrel runs along the body's forward, upright, level (looked top-down and side on a CZ dummy) */ /* 2026-12-08: one grip for every long gun on bent arms, looked on CZ dummies: M249, minigun, AK and M4 sit in both hands, level, stock at the shoulder */ /* creator 2026-12-08: elbows back, the pre-straight grip puts the stock in the shoulder (looked on a CZ dummy) */ return handGrip(w); /* creator 2026-12-05 «локтей и колен нету»: arms are one rigid block now, the clips' own straight arm carries the gun in the fist, no reach */ }
export function longInHandOld(w) { const R = gripOf(w).R; return { attachment: { bone: "RightHand" }, feetPosition: qrot(QH_INV, { x: 0, y: -R.y, z: -R.z }), rotation: { ...QH_INV } }; }
export function longReach(id, w, crouch) { return {}; } // rigid arms: a reach would bend an elbow that no longer exists
export function longReachOld(id, w, crouch) {
  const g = gripOf(w), A = GRIP_AT[crouch ? "crouch" : "stand"], lz = g.R.z + Math.max(g.L.z - g.R.z, -L_REACH), to = id + "/gun";
  return { RightHand: { reach: { to: { object: id, offset: { x: A.x, y: A.y, z: A.z }, rotation: QH } } },
           LeftHand: { reach: { to: { object: to, offset: { x: -0.02, y: g.L.y, z: lz }, rotation: HAND_Q.L } } } };
}
// ПИСТОЛЕТ ДВУМЯ РУКАМИ (2026-12-05 diagnosis): the pack's pistol clip holds it one-handed far off the right shoulder, the left hand
// 0.8 m away. The right fist is brought in front of the chest with the turn that lays the barrel straight ahead; the left hand cups the grip.
const QP_INV = { x: -0.603, y: -0.373, z: 0.134, w: 0.692 }; // the inverse of the pistol's turn in the fist (Q_PISTOL)
export function pistolReach(id, crouch) { return {}; }
export function pistolReachOld(id, crouch) {
  return { RightHand: { reach: { to: { object: id, offset: { x: 0.12, y: crouch ? 0.5 : 0.9, z: -0.32 }, rotation: QP_INV } } },
           LeftHand: { reach: { to: { object: id + "/gun", offset: { x: -0.045, y: -0.03, z: 0.01 } } } } };
}
