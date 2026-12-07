// КРИСТАЛЬНЫЙ ГОЛЕМ (НУСА boss, creator 2026-12-07): a 5 m walking cliff, basalt boulders bound by purple crystal veins,
// spikes bursting from back, shoulders and forearms, a glowing heart-crystal in the chest (its weak spot, above 3.2 m).
// Limbs are straight stone blocks (no elbow/knee bends). Front −Z, feet on y 0. Bones: hips, torso, head, armL/armR, legL/legR.
import { rock, cluster, crystal, rod, det, hash } from "./nusa-geo.js";
const STONE = "oklch(0.78 0.015 300)", DARKS = "oklch(0.55 0.02 300)", CRY = "oklch(0.62 0.22 305)", CORE = "oklch(0.85 0.16 310)";
const TEX = { texture: "cdn/texture-dark-basalt-rock-cliff.png" };
export function skeleton() {
  return { hips: { pivot: [0, 2.1, 0] }, torso: { parent: "hips", pivot: [0, 2.4, 0] }, head: { parent: "torso", pivot: [0, 4.25, -0.2] },
    armL: { parent: "torso", pivot: [-1.4, 3.95, 0] }, armR: { parent: "torso", pivot: [1.4, 3.95, 0] },
    legL: { parent: "hips", pivot: [-0.62, 2.0, 0] }, legR: { parent: "hips", pivot: [0.62, 2.0, 0] } };
}
const glow = (ctx, k = 1) => { ctx.albedo(null); ctx.color(CRY); ctx.emissive(1.4 * k, 0.45 * k, 3.0 * k); };
const stone = (ctx) => { ctx.emissive(null); ctx.albedo(TEX); };
export function geometry(ctx) {
  const { n, fine, mid } = det(ctx), N = Math.max(5, n - 2);
  ctx.roughness(0.9); ctx.metalness(0.02);
  stone(ctx);
  ctx.bone("hips"); rock(ctx, [0, 2.1, 0.05], [1.05, 0.55, 0.75], n, 3, 0.2, DARKS);
  for (const [b, sx] of [["legL", -1], ["legR", 1]]) { ctx.bone(b); stone(ctx);
    rock(ctx, [sx * 0.64, 1.5, 0], [0.58, 0.68, 0.58], n, 10 + sx, 0.2, STONE);
    rock(ctx, [sx * 0.66, 0.72, -0.02], [0.52, 0.62, 0.52], n, 20 + sx, 0.22, STONE);
    rock(ctx, [sx * 0.68, 0.2, -0.18], [0.62, 0.24, 0.8], n, 30 + sx, 0.15, DARKS);
    if (mid) { glow(ctx, 0.8); cluster(ctx, [sx * 1.05, 1.45, 0.1], [sx, 0.5, 0.2], 0.6, 0.1, fine ? 3 : 1, 40 + sx); } }
  ctx.bone("torso"); stone(ctx);
  rock(ctx, [0, 2.65, 0], [0.88, 0.55, 0.66], n, 50, 0.2, DARKS);
  rock(ctx, [0, 3.45, 0], [1.38, 0.95, 0.95], n + 2, 51, 0.16, STONE);
  rock(ctx, [0, 3.95, 0.45], [1.05, 0.7, 0.72], n, 52, 0.22, STONE);
  for (const sx of [-1, 1]) rock(ctx, [sx * 1.35, 4.0, 0], [0.66, 0.6, 0.66], n, 53 + sx, 0.25, STONE);
  // the heart: a cracked hollow in the chest with the big crystal standing out of it, veins running from it
  ctx.albedo(null); ctx.color("oklch(0.18 0.03 305)"); ctx.emissive(null); rock(ctx, [0, 3.55, -0.78], [0.5, 0.48, 0.25], N, 60, 0.1);
  glow(ctx, 2.2); ctx.color(CORE); cluster(ctx, [0, 3.5, -0.8], [0, 0.15, -1], 0.85, 0.2, fine ? 5 : 2, 61);
  if (fine) { glow(ctx, 1.3); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r0 = 0.45, r1 = 0.85 + hash(i, 7) * 0.4;
    rod(ctx, [Math.cos(a) * r0, 3.55 + Math.sin(a) * r0, -0.86], [Math.cos(a + 0.2) * r1, 3.55 + Math.sin(a + 0.2) * r1 * 0.9, -0.72 + 0.1 * hash(i, 8)], 0.035, 4, CRY); } }
  // the back: a crown of crystal spikes breaking out of the stone
  glow(ctx, 1);
  const SP = [[0, 4.4, 0.6, 0, 1, 0.6, 1.7], [-0.6, 4.25, 0.55, -0.4, 1, 0.5, 1.3], [0.6, 4.3, 0.6, 0.45, 1, 0.5, 1.4], [-0.3, 3.6, 0.95, -0.2, 0.5, 1, 1.0], [0.4, 3.4, 0.95, 0.3, 0.4, 1, 0.9],
    [-1.5, 4.45, 0.05, -0.6, 1, 0.1, 0.9], [1.5, 4.5, 0.05, 0.6, 1, 0.1, 1.0]];
  SP.forEach(([x, y, z, dx, dy, dz, l], i) => { if (!mid && i > 2) return; cluster(ctx, [x, y, z], [dx, dy, dz], l, 0.16, fine ? 3 : 1, 70 + i); });
  ctx.bone("head"); stone(ctx);
  rock(ctx, [0, 4.5, -0.3], [0.46, 0.4, 0.46], n, 80, 0.18, STONE);
  rock(ctx, [0, 4.65, -0.55], [0.5, 0.14, 0.2], N, 81, 0.2, DARKS); // the brow
  glow(ctx, 3); ctx.color(CORE); for (const sx of [-1, 1]) rock(ctx, [sx * 0.17, 4.5, -0.72], [0.07, 0.05, 0.04], 6, 82, 0);
  if (mid) { glow(ctx, 1); crystal(ctx, [0.2, 4.75, -0.2], [0.3, 1, 0.1], 0.6, 0.09); crystal(ctx, [-0.2, 4.8, -0.15], [-0.25, 1, 0.2], 0.45, 0.07); }
  for (const [b, sx] of [["armL", -1], ["armR", 1]]) { ctx.bone(b); stone(ctx);
    rock(ctx, [sx * 1.6, 3.3, 0], [0.52, 0.75, 0.52], n, 90 + sx, 0.2, STONE);
    rock(ctx, [sx * 1.68, 2.25, -0.05], [0.56, 0.72, 0.56], n, 92 + sx, 0.22, STONE);
    rock(ctx, [sx * 1.72, 1.25, -0.1], [0.68, 0.55, 0.68], n, 94 + sx, 0.25, DARKS); // the fist, a hammerstone
    if (mid) { glow(ctx, 1); cluster(ctx, [sx * 2.1, 2.3, 0.1], [sx, 0.35, 0.4], 0.8, 0.12, fine ? 3 : 1, 96 + sx); cluster(ctx, [sx * 1.72, 0.9, -0.2], [sx * 0.2, -1, -0.3], 0.5, 0.1, fine ? 2 : 1, 98 + sx); } }
  ctx.bone(null); ctx.emissive(null); ctx.albedo(null);
}
export function collider() { return { kind: "box", width: 3.2, height: 5, depth: 2.0, center: [0, 2.5, 0] }; }
