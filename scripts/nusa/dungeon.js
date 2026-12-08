// НУСА: ПОДЗЕМЕЛЬЕ (creator 2026-12-07 «в продвинутом режиме… вход в подземелье… радиоактивная зона… джагернаут 120к»).
// Runs from places/cz-nusa-solo/sim.js every 200 ms, once per party copy:
//  • the СПУСК panel at the mine head reads the copy's tier: open for an advanced raid, «ЗАКРЫТО: ТОЛЬКО ПРОДВИНУТЫЙ» for basic;
//  • an advanced copy wakes the ДЖАГГЕРНАУТ in the cavern (scripts/nusa/juggernaut.js, model scripts/gen/nusa-juggernaut.js);
//  • the cavern's radiation: dose eases from 0 at the rim to dps at the centre, once a second, only below rad.below (fps.js judges rad by x,z only).
// The scene (mine head, cage, 1 km bore, cavern, lab, crates) is placed in cells; numbers: scripts/lib/data/nusa-dungeon.yml.
import D from "../lib/data/nusa-dungeon.yml";
import R from "../lib/data/royale.yml";
import { handGrip, LONG_TP } from "../lib/hold.js";
import { BAKED_POSES } from "../lib/data/baked-poses.js";
// the minigun in his right fist: the player's grip plus the creator's sent minigun pose (fps.js bakedOverlay's maths)
const qm = (a, b) => ({ x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z });
const qr = (q, v) => { const r = qm(qm(q, { ...v, w: 0 }), { x: -q.x, y: -q.y, z: -q.z, w: q.w }); return { x: r.x, y: r.y, z: r.z }; };
const qe = (p, y, r) => { const h = Math.PI / 360; return qm(qm({ x: 0, y: Math.sin(y * h), z: 0, w: Math.cos(y * h) }, { x: Math.sin(p * h), y: 0, z: 0, w: Math.cos(p * h) }), { x: 0, y: 0, z: Math.sin(r * h), w: Math.cos(r * h) }); };
export function juggGun() { const G = handGrip("minigun"), P = BAKED_POSES.minigun.idle.Gun ?? {}, Q = G.rotation, d = qr(Q, { x: (P.x ?? 0) / 100, y: (P.y ?? 0) / 100, z: -(P.z ?? 0) / 100 });
  return { attachment: G.attachment, feetPosition: { x: G.feetPosition.x + d.x, y: G.feetPosition.y + d.y, z: G.feetPosition.z + d.z }, rotation: qm(Q, qe(P.pitch ?? 0, P.yaw ?? 0, P.roll ?? 0)) }; }
const CAV = D.cavern, RAD = D.rad, J = D.juggernaut;
const GEIGER = "cdn/moodboard-realistic-gritty/sfx-geiger-counter-single-sharp-click.mp3";
const BAR = `<svg viewBox='0 0 120 15' width='2.6m' billboard='full'>
<text x='60' y='5' text-anchor='middle' font-family='display' font-size='5' fill='#ffd9a8' stroke='#000' stroke-width='0.8' paint-order='stroke'>ДЖАГГЕРНАУТ</text>
<rect x='8' y='7' width='104' height='7' fill='#140b08' stroke='#5a4a32' stroke-width='0.8'/>
<rect x='10' y='8.5' width='{{ state.pct | default 100 }}' height='4' fill='#c2321b'/>
<rect x='10' y='8.5' width='100' height='1.2' fill='#ffffff' opacity='0.12'/></svg>`;
const radImmune = (p) => (p.state?.raid?.kit?.acc ?? []).some((v) => R.acc?.items?.[v]?.radImmune) || !!R.blades?.[p.state?.mr?.blade]?.radImmune;
export function tick(ctx) {
  const s = ctx.place.state, ps = ctx.place.players ?? [], now = ctx.now();
  const raiders = ps.filter((p) => p.state?.raid?.at);
  if (!raiders.length) return;
  const g = (s.dng ??= {});
  if (!g.tier) { g.tier = raiders.some((p) => p.state.raid.tier === "adv") ? "adv" : "basic"; } // first raider names the copy's tier
  if (!g.panel || (now >= (g.panelAt ?? 0))) { g.panelAt = now + 5000;
    const dn = ctx.getObject("nusa-lift-down");
    if (dn) { const open = g.tier === "adv", btn = open ? (D.lifts.down.label ?? "СПУСК") : D.lifts.down.closed;
      if (dn.state.btn !== btn) dn.state = { ...dn.state, btn, small: open ? 46 : 22 }; g.panel = true; } }
  if (g.tier === "adv" && !g.jug) { g.jug = true; spawnJugg(ctx); }
  // radiation, once a second, under the plain only
  if (now >= (g.radAt ?? 0)) { g.radAt = now + 1000;
    for (const p of raiders) { const f = p.feetPosition; if (!f || f.y > RAD.below || p.state.dead || p.state.downed || p.state.adminGod) continue;
      const k = 1 - Math.hypot(f.x - CAV.x, f.z - CAV.z) / RAD.r; if (k <= 0) continue;
      ctx.emit("playSound", { clip: GEIGER, position: { x: f.x, y: f.y + 1.2, z: f.z }, volume: 0.3 + k * 0.4, pitch: 0.9 + k * 0.4 }, { audience: { player: p.id } });
      if (radImmune(p)) continue;
      const dose = Math.round(RAD.dps * (k * 0.75 + k * k * 0.25) * 10) / 10;
      p.state.hp = (p.state.hp ?? 100) - dose; p.state.lastBy = { id: null, name: "РАДИАЦИЯ", team: null, head: false, w: "rad" };
      if (k > 0.25) ctx.emit("damageNumber", { position: { x: f.x, y: f.y + 2, z: f.z }, value: dose, color: "#b6ff3c", size: 0.8, lifetime: 0.8 }, { audience: { player: p.id } }); } }
}
// the realistic Juggernaut: art/juggernaut/body.py + build.py (Blender: mpfb body dressed as clothes, gear on top), rigid rig hips/torso/head/armL/armR/gun/legL/legR; slots dressed with tiled cloth, plastic and metal
const JUGG_GLB_OLD = "/cdn/value.b436a0016eb332386478084e2090a281838e4ef4d5c84238dfc9e3e6de01c384.glb"; // the 8-bone rigid build (art/juggernaut/build.py), kept for a switch back
// v2 (creator 2026-12-08 «модель бойца конфликт зоны надень на джагернаута, а эти два файла: броня и шлем»): the CZ fighter's skeleton wearing
// the creator's suit + helmet, the suit skinned from his body's weights so it bends with him (art/juggernaut/cz-armor.py)
const JUGG_GLB = "/cdn/value.e393d0170de8cacd683f54aded090695ac98c480d1cdc7ea7a4a971d22602049.glb";
const JUGG_SCALE = 1.4; // ~2.6 m: a heavy man a head over the player, the size he was
const T = (tex, color, r = 2) => ({ texture: tex, color, repeat: [r, r], wrap: "repeat" });
const JUGG_MATS = {
  fab_black: T("cdn/texture-black-nylon-cordura-fabric-weave-worn.png", "oklch(0.32 0.004 250)"), jacket: T("cdn/texture-black-nylon-cordura-fabric-weave-worn.png", "oklch(0.36 0.004 250)"),
  pants: T("cdn/texture-grey-ripstop-cotton-trouser-fabric-worn-dusty.png", "oklch(0.72 0.004 250)", 1.5), mask: T("cdn/texture-grey-knit-wool-balaclava-fabric.png", "oklch(0.7 0.004 250)", 3),
  tan: T("cdn/texture-coyote-tan-cordura-nylon-webbing-fabric-dirty.png", "oklch(0.92 0.02 85)", 3), tan_dark: T("cdn/texture-coyote-tan-cordura-nylon-webbing-fabric-dirty.png", "oklch(0.8 0.03 85)", 3),
  carrier: T("cdn/texture-ranger-green-cordura-plate-carrier-fabric-molle.png", "oklch(0.6 0.01 120)", 1.5), case: T("cdn/texture-black-textured-hard-plastic-case-scuffed-scratched.png", "oklch(0.45 0.004 250)", 1),
  gun: T("cdn/texture-dark-gunmetal-scratched-worn-metal.png", "oklch(0.45 0.004 250)", 2), frame: T("cdn/texture-grey-green-painted-metal-chipped.png", "oklch(0.8 0.01 150)", 2),
  boot: T("cdn/texture-black-leather-boot-scuffed.png", "oklch(0.4 0.004 250)", 2), helmet: T("cdn/texture-grey-ballistic-helmet-rough-coating-scuffed.png", "oklch(0.75 0.004 250)", 2),
};
function spawnJugg(ctx) {
  const id = "nusa-jugg", y = D.floorY ?? -200, h = J.home ?? { x: CAV.x - 32, z: CAV.z };
  if (ctx.getObject(id)) return;
  ctx.spawn(id, { tags: ["boss", "nusa-boss", "jugg"], feetPosition: { x: h.x, y, z: h.z }, rotation: { yaw: 90 },
    model: { id: JUGG_GLB, forward: "+z" }, scale: JUGG_SCALE, physics: { body: "kinematic", collider: "box" }, castShadow: true,
    behavior: "scripts/nusa/juggernaut.js", state: { hp: J.hp, max: J.hp, home: h, name: J.name } });
  ctx.spawn("gun", { parent: id, ...juggGun(), model: LONG_TP.minigun, castShadow: true }); // the CONFLICT ZONE minigun in his fists, held like the creator's own
  ctx.spawn("bar", { parent: id, feetPosition: { x: 0, y: 2.25, z: 0 }, vector: BAR, state: { pct: 100 } });
  ctx.spawn("glow", { parent: id, feetPosition: { x: 0, y: 1.9, z: -0.7 }, light: { kind: "point", color: "#ffe2b8", intensity: 3, distance: 7 } }); // a warm fill so his goggles and pouches read in the cavern
  ctx.spawn("muzzle", { parent: id, feetPosition: { x: 0.2, y: 1.0, z: -1.1 } }); // scaled with him: ~0.28, 1.4, -1.55 in the hall
}
