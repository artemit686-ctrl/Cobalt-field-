// ЭКЗО-ДЕЗЕРТИР (НУСА boss, creator 2026-12-07): a deserter strapped into a scavenged heavy exosuit, 3.6 m to the helmet.
// Worn olive armour plates over a black steel frame, hydraulic pistons on straight block legs, a power pack and ammo drum
// on the back feeding a six-barrel minigun on the right arm, a hydraulic claw on the left. The soldier's helmeted head with a
// gas mask and red visor rides above the chest plate: the weak spot (above 3.2 m). Front −Z, feet on y 0.
// Bones: pelvis, torso, head, armL, armR, spin (the barrel cluster), legL, legR.
import { tube, rod, bar, rock, det } from "./nusa-geo.js";
const OLIVE = "oklch(0.9 0.04 115)", OLIVED = "oklch(0.68 0.04 115)", STEEL = "oklch(0.38 0.01 250)", DARK = "oklch(0.2 0.01 250)", BRASS = "oklch(0.72 0.11 80)", HAZ = "oklch(0.78 0.15 85)", CLOTH = "oklch(0.38 0.03 120)";
const TEX = { texture: "cdn/texture-worn-olive-drab-painted-metal-scratched.png" };
const GX = 1.2, GY = 1.85; // minigun axis
export function skeleton() {
  return { pelvis: { pivot: [0, 1.75, 0] }, torso: { parent: "pelvis", pivot: [0, 1.95, 0] }, head: { parent: "torso", pivot: [0, 3.15, -0.1] },
    armL: { parent: "torso", pivot: [-1.0, 2.85, 0] }, armR: { parent: "torso", pivot: [1.0, 2.85, 0] }, spin: { parent: "armR", pivot: [GX, GY, -0.9] },
    legL: { parent: "pelvis", pivot: [-0.45, 1.65, 0] }, legR: { parent: "pelvis", pivot: [0.45, 1.65, 0] } };
}
const plate = (ctx) => { ctx.emissive(null); ctx.albedo(TEX); }, raw = (ctx) => { ctx.emissive(null); ctx.albedo(null); };
export function geometry(ctx) {
  const { n, fine, mid } = det(ctx), m = Math.max(5, n - 3);
  ctx.metalness(0.55); ctx.roughness(0.6);
  ctx.bone("pelvis"); raw(ctx); bar(ctx, [0, 1.5, 0], [0, 1.95, 0], 1.0, 0.7, STEEL, fine ? 0.06 : 0);
  plate(ctx); bar(ctx, [0, 1.55, -0.38], [0, 1.95, -0.4], 0.8, 0.08, OLIVED, fine ? 0.02 : 0); // the codpiece plate
  for (const [b, sx] of [["legL", -1], ["legR", 1]]) { ctx.bone(b); const x = sx * 0.45;
    raw(ctx); rock(ctx, [x, 1.65, 0], [0.22, 0.22, 0.22], m, 1, 0, DARK);
    plate(ctx); bar(ctx, [x, 1.6, 0], [x, 0.95, 0], 0.42, 0.5, OLIVE, fine ? 0.04 : 0); // thigh armour
    raw(ctx); bar(ctx, [x, 0.98, 0.02], [x, 0.85, 0.02], 0.34, 0.4, DARK);
    plate(ctx); bar(ctx, [x, 0.88, -0.02], [x, 0.2, -0.02], 0.38, 0.46, OLIVED, fine ? 0.04 : 0); // shin
    raw(ctx); bar(ctx, [x, 0.22, 0.25], [x, 0.22, -0.55], 0.5, 0.24, STEEL, fine ? 0.03 : 0); // the boot
    if (mid) { rod(ctx, [x + sx * 0.26, 1.45, 0.12], [x + sx * 0.24, 0.35, 0.1], 0.04, 6, "oklch(0.75 0.01 250)"); bar(ctx, [x, 0.9, -0.28], [x, 0.72, -0.3], 0.3, 0.06, HAZ); } }
  ctx.bone("torso"); plate(ctx);
  bar(ctx, [0, 1.95, 0], [0, 2.95, 0], 1.7, 1.05, OLIVE, fine ? 0.08 : 0); // the chest shell
  bar(ctx, [0, 2.95, -0.05], [0, 3.15, -0.05], 1.1, 0.8, OLIVED, fine ? 0.05 : 0); // collar ring
  raw(ctx); bar(ctx, [0, 2.0, -0.53], [0, 2.75, -0.55], 1.1, 0.05, STEEL); // the front frame
  if (mid) { ctx.color(HAZ); for (const sx of [-1, 1]) bar(ctx, [sx * 0.62, 2.1, -0.56], [sx * 0.62, 2.7, -0.58], 0.14, 0.03, HAZ); }
  if (fine) { ctx.albedo(null); ctx.color(CLOTH); bar(ctx, [-0.45, 2.15, -0.58], [-0.45, 2.45, -0.6], 0.25, 0.14, CLOTH); bar(ctx, [-0.1, 2.15, -0.58], [-0.1, 2.45, -0.6], 0.25, 0.14, CLOTH); } // pouches
  // the back: a power pack with two exhausts and the ammo drum feeding the gun
  raw(ctx); bar(ctx, [0, 2.0, 0.55], [0, 3.0, 0.6], 1.2, 0.45, STEEL, fine ? 0.05 : 0);
  if (mid) for (const sx of [-1, 1]) { rod(ctx, [sx * 0.4, 2.8, 0.85], [sx * 0.42, 3.45, 0.9], 0.08, 8, DARK); }
  plate(ctx); tube(ctx, [[0.25, 2.25, 1.0], [0.85, 2.25, 1.0]], [[0.38, 0.38], [0.38, 0.38]], n, OLIVED);
  if (mid) { raw(ctx); tube(ctx, [[0.85, 2.2, 0.95], [1.25, 2.2, 0.6], [1.35, 2.05, 0.1]], [[0.07, 0.04], [0.07, 0.04], [0.07, 0.04]], 6, BRASS, false, false); }
  for (const sx of [-1, 1]) { plate(ctx); bar(ctx, [sx * 0.75, 3.15, 0], [sx * 1.25, 2.95, 0], 0.75, 0.75, OLIVE, fine ? 0.05 : 0); } // pauldrons
  ctx.bone("head"); raw(ctx); // the man inside: helmet, gas mask, red visor
  rock(ctx, [0, 3.2, -0.12], [0.13, 0.12, 0.13], m, 0, 0, CLOTH);
  plate(ctx); rock(ctx, [0, 3.42, -0.1], [0.25, 0.21, 0.27], n, 0, 0.02, OLIVED);
  raw(ctx); bar(ctx, [0, 3.36, -0.32], [0, 3.36, -0.36], 0.36, 0.1, DARK); ctx.color("oklch(0.6 0.22 25)"); ctx.emissive(2.4, 0.25, 0.15); bar(ctx, [0, 3.36, -0.36], [0, 3.36, -0.37], 0.3, 0.06, "oklch(0.6 0.22 25)");
  raw(ctx); rock(ctx, [0, 3.22, -0.3], [0.13, 0.12, 0.1], m, 0, 0, DARK); if (mid) tube(ctx, [[0, 3.16, -0.38], [0, 3.1, -0.5]], [[0.07, 0.07], [0.07, 0.07]], 8, STEEL); // filter
  for (const [b, sx] of [["armL", -1], ["armR", 1]]) { ctx.bone(b); const x = sx * 1.2;
    raw(ctx); rock(ctx, [sx * 1.02, 2.85, 0], [0.24, 0.24, 0.24], m, 2, 0, DARK);
    plate(ctx); bar(ctx, [x, 2.85, 0], [x, 2.15, 0], 0.4, 0.42, OLIVE, fine ? 0.04 : 0);
    raw(ctx); bar(ctx, [x, 2.15, 0], [x, 1.55, -0.05], 0.36, 0.38, STEEL, fine ? 0.03 : 0); }
  ctx.bone("armL"); raw(ctx); // the left claw
  for (const dx of [-0.12, 0.12]) bar(ctx, [-1.2 + dx, 1.55, -0.05], [-1.2 + dx * 1.3, 1.15, -0.2], 0.1, 0.16, DARK);
  ctx.bone("armR"); plate(ctx); // the minigun body: receiver, motor, handle
  bar(ctx, [GX, GY, 0.35], [GX, GY, -0.6], 0.42, 0.42, OLIVED, fine ? 0.04 : 0);
  raw(ctx); if (mid) { tube(ctx, [[GX + 0.25, GY + 0.05, 0.1], [GX + 0.25, GY + 0.05, -0.35]], [[0.12, 0.12], [0.12, 0.12]], 8, DARK); bar(ctx, [GX, GY + 0.22, -0.1], [GX, GY + 0.4, -0.1], 0.08, 0.3, STEEL); }
  ctx.bone("spin"); raw(ctx);
  tube(ctx, [[GX, GY, -0.6], [GX, GY, -0.75]], [[0.24, 0.24], [0.24, 0.24]], n, STEEL);
  const B = fine ? 6 : 3; for (let i = 0; i < B; i++) { const a = i / B * Math.PI * 2; rod(ctx, [GX + Math.cos(a) * 0.12, GY + Math.sin(a) * 0.12, -0.7], [GX + Math.cos(a) * 0.12, GY + Math.sin(a) * 0.12, -1.75], 0.035, mid ? 6 : 4, DARK); }
  if (mid) { tube(ctx, [[GX, GY, -1.2], [GX, GY, -1.26]], [[0.2, 0.2], [0.2, 0.2]], n, STEEL); tube(ctx, [[GX, GY, -1.66], [GX, GY, -1.74]], [[0.19, 0.19], [0.19, 0.19]], n, STEEL); }
  ctx.bone(null); raw(ctx);
}
export function collider() { return { kind: "box", width: 2.4, height: 3.65, depth: 1.8, center: [0, 1.82, 0] }; }
