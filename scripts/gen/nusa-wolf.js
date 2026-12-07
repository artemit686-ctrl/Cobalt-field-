// НУСА: заражённый волк (creator 2026-12-07 «волки … заражённые фиолетовыми кристаллами»). ~1.7 m nose to tail, 0.85 m at the shoulder.
// Matted near-black fur, a grey-brown belly, purple crystals breaking through the spine, glowing violet eyes, bared teeth.
// Front −Z, feet on y 0. Bones: body; head → jaw; fl fr bl br legs (straight, swing from the shoulder/hip); tail.
// Also exports the shared beast helpers (tube, ball, rod, eyes, crystals) for nusa-hawk.js / nusa-werewolf.js.
import { shard } from "./nusa-crystal.js";
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const FUR = "oklch(0.24 0.012 290)", FUR2 = "oklch(0.32 0.018 60)", SKIN = "oklch(0.2 0.02 330)", TOOTH = "oklch(0.82 0.03 85)", CLAW = "oklch(0.16 0.005 0)";
// a tube through points P with radii R ([rx, ry] or one number) and n sides; col a colour or (point, ring) => colour
export function tube(ctx, P, R, n, col, capA = true, capB = true) {
  let side = null; const rr = (i) => (Array.isArray(R[i]) ? R[i] : [R[i], R[i]]);
  const rings = P.map((c, i) => {
    const t = norm(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]));
    if (!side) { const ref = Math.abs(t[1]) > 0.7 ? [0, 0, -1] : [0, 1, 0]; side = norm(cross(t, ref)); }
    else { const d = side[0] * t[0] + side[1] * t[1] + side[2] * t[2]; side = norm(sub(side, mul(t, d))); }
    const up = cross(side, t), r = rr(i);
    return Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2; return add(c, add(mul(side, Math.cos(a) * r[0]), mul(up, Math.sin(a) * r[1]))); });
  });
  let last = null; const paint = (p, i) => { const c = typeof col === "function" ? col(p, i) : col; if (c !== last) { ctx.color(c); last = c; } };
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % n], c = rings[i + 1][(k + 1) % n], d = rings[i + 1][k];
    paint(mul(add(add(a, b), add(c, d)), 0.25), i); ctx.quad(...a, ...d, ...c, ...b);
  }
  const cap = (ring, c, end) => { paint(c, end ? rings.length : -1); for (let k = 0; k < n; k++) { const p = ring[k], q = ring[(k + 1) % n]; end ? ctx.tri(...c, ...q, ...p) : ctx.tri(...c, ...p, ...q); } };
  if (capA) cap(rings[0], P[0], false); if (capB) cap(rings[rings.length - 1], P[P.length - 1], true);
}
export function ball(ctx, c, r, n, col) { const P = [], R = [], m = Math.max(3, n >> 1);
  for (let j = 0; j <= m; j++) { const a = -Math.PI / 2 + j / m * Math.PI; P.push([c[0], c[1], c[2] + Math.sin(a) * r[2]]); const s = Math.max(0.001, Math.cos(a)); R.push([s * r[0], s * r[1]]); }
  tube(ctx, P, R, n, col, false, false); }
export const rod = (ctx, a, b, r, n, col) => tube(ctx, [a, b], [r, r], n, col);
// glowing eyes: two small hot balls
export function eyes(ctx, c, dx, r, lod) { ctx.emissive(1.6, 0.5, 3.2); for (const s of [-1, 1]) ball(ctx, [c[0] + s * dx, c[1], c[2]], [r, r, r * 0.8], lod >= 3 ? 4 : 6, "oklch(0.8 0.2 305)"); ctx.emissive(null); }
// crystals breaking through: list of [base, dir, len, rad]
export function crystals(ctx, list, lod) { const sides = lod >= 3 ? 4 : 5; for (const [b, d, L, r] of list) shard(ctx, b, d, L, r, sides, 1.1); }
// fur shading: belly lighter, back darker, a little mottling
export const furCol = (dark, belly, y0) => (p) => (p[1] < y0 ? belly : ((Math.floor(p[0] * 7) + Math.floor(p[2] * 5)) & 3) === 0 ? FUR2 : dark);

const LEGS = [["fl", -0.13, -0.36], ["fr", 0.13, -0.36], ["bl", -0.14, 0.42], ["br", 0.14, 0.42]];
export function skeleton() {
  const o = { body: { pivot: [0, 0.72, 0] }, head: { parent: "body", pivot: [0, 0.84, -0.55] }, jaw: { parent: "head", pivot: [0, 0.86, -0.76] }, tail: { parent: "body", pivot: [0, 0.76, 0.6] } };
  for (const [b, x, z] of LEGS) o[b] = { parent: "body", pivot: [x, 0.66, z] };
  return o;
}
export function geometry(ctx) {
  const lod = ctx.lod ?? 1, n = lod >= 4 ? 4 : lod >= 3 ? 6 : 9;
  if (lod >= 5) { ctx.color(FUR); ctx.bone("body"); rod(ctx, [0, 0.72, -0.55], [0, 0.72, 0.55], 0.24, 4, FUR); rod(ctx, [0, 0.36, -0.36], [0, 0.36, 0.42], 0.07, 3, FUR); ctx.bone(null); return; }
  ctx.smooth();
  const fc = furCol(FUR, FUR2, 0.6);
  ctx.bone("body");
  // torso: deep chest, tucked waist, haunch
  tube(ctx, [[0, 0.78, -0.62], [0, 0.76, -0.45], [0, 0.73, -0.1], [0, 0.72, 0.25], [0, 0.73, 0.52], [0, 0.74, 0.64]],
    [[0.12, 0.13], [0.19, 0.25], [0.18, 0.2], [0.15, 0.15], [0.18, 0.17], [0.11, 0.11]], n, fc);
  // neck ruff
  tube(ctx, [[0, 0.74, -0.42], [0, 0.82, -0.56], [0, 0.86, -0.64]], [[0.17, 0.2], [0.16, 0.18], [0.12, 0.13]], n, FUR, false, false);
  if (lod < 4) crystals(ctx, [[[0, 0.9, -0.32], [0.1, 1, 0.3], 0.34, 0.05], [[0.05, 0.88, -0.08], [0.35, 1, 0.2], 0.42, 0.06], [[-0.06, 0.87, 0.08], [-0.4, 1, 0.3], 0.3, 0.05],
    [[0.02, 0.86, 0.3], [0.2, 1, 0.5], 0.24, 0.04], [[-0.12, 0.76, -0.38], [-1, 0.6, 0], 0.16, 0.03]], lod);
  ctx.bone("head");
  ball(ctx, [0, 0.92, -0.74], [0.13, 0.12, 0.13], n, FUR);
  tube(ctx, [[0, 0.92, -0.8], [0, 0.89, -0.92], [0, 0.875, -1.02]], [[0.09, 0.08], [0.065, 0.055], [0.04, 0.04]], n, FUR, false, true);
  ball(ctx, [0, 0.89, -1.03], [0.03, 0.025, 0.02], 4, CLAW); // nose
  for (const s of [-1, 1]) { tube(ctx, [[s * 0.07, 1.0, -0.72], [s * 0.1, 1.12, -0.7]], [[0.045, 0.02], [0.004, 0.004]], 4, FUR, true, false); }
  eyes(ctx, [0, 0.95, -0.85], 0.055, 0.018, lod);
  if (lod < 3) { ctx.color(TOOTH); for (const s of [-1, 1]) tube(ctx, [[s * 0.03, 0.86, -0.98], [s * 0.03, 0.83, -0.98]], [0.008, 0.001], 3, TOOTH, true, false); }
  ctx.bone("jaw");
  tube(ctx, [[0, 0.85, -0.78], [0, 0.835, -0.9], [0, 0.835, -0.99]], [[0.07, 0.04], [0.05, 0.03], [0.03, 0.02]], n, SKIN, false, true);
  for (const [b, x, z] of LEGS) {
    ctx.bone(b); const back = z > 0;
    tube(ctx, [[x, 0.68, z], [x, 0.45, z + (back ? 0.04 : 0)], [x, 0.22, z + (back ? 0.02 : 0)], [x, 0.04, z - 0.02]], [[0.07, back ? 0.1 : 0.08], [0.05, 0.06], [0.035, 0.04], [0.035, 0.035]], n >= 9 ? 7 : n, FUR, false, false);
    ball(ctx, [x, 0.035, z - 0.05], [0.045, 0.035, 0.07], n >= 9 ? 6 : 4, CLAW);
  }
  ctx.bone("tail");
  tube(ctx, [[0, 0.76, 0.62], [0, 0.66, 0.8], [0, 0.52, 0.94], [0, 0.42, 1.0]], [[0.06, 0.06], [0.08, 0.08], [0.06, 0.06], [0.015, 0.015]], n, FUR, true, true);
  ctx.bone(null);
}
export function collider() { return { kind: "box", width: 0.45, height: 0.95, depth: 1.5, center: [0, 0.5, -0.15] }; }
