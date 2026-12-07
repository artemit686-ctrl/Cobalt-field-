// НУСА: заражённый ястреб. ~1.6 m wingspan, slate-brown plumage barred darker, a hooked yellow beak,
// violet crystals growing from the shoulders and back, glowing eyes. Front −Z, origin at the body (it flies).
// Bones: body; head; wl wr wings (roll = flap, yaw = sweep); tail.
import { tube, ball, eyes, crystals } from "./nusa-wolf.js";
const PL = "oklch(0.3 0.025 55)", PL2 = "oklch(0.22 0.015 50)", BELLY = "oklch(0.55 0.03 70)", BEAK = "oklch(0.72 0.14 85)", TIP = "oklch(0.15 0.01 40)";
export function skeleton() { return { body: { pivot: [0, 0, 0] }, head: { parent: "body", pivot: [0, 0.05, -0.22] }, wl: { parent: "body", pivot: [-0.08, 0.04, -0.05] }, wr: { parent: "body", pivot: [0.08, 0.04, -0.05] }, tail: { parent: "body", pivot: [0, 0.02, 0.2] } }; }
function wing(ctx, s, lod) {
  // a feathered blade: leading edge spar and a fan of primaries, top and underside
  const F = lod >= 3 ? 4 : 7;
  for (let i = 0; i < F; i++) {
    const u0 = i / F, u1 = (i + 1) / F, x0 = s * (0.08 + u0 * 0.72), x1 = s * (0.08 + u1 * 0.72);
    const ch = (u) => 0.26 - u * 0.1, lead = (u) => -0.06 - Math.sin(u * 2.4) * 0.05, dip = (u) => 0.04 - u * u * 0.08;
    const col = i % 2 ? PL : PL2; ctx.color(u1 > 0.85 ? TIP : col);
    const a = [x0, dip(u0), lead(u0)], b = [x1, dip(u1), lead(u1)], c = [x1, dip(u1) - 0.01, lead(u1) + ch(u1) + (u1 > 0.6 ? 0.06 : 0)], d = [x0, dip(u0) - 0.01, lead(u0) + ch(u0)];
    if (s > 0) { ctx.quad(...a, ...d, ...c, ...b); ctx.quad(...a, ...b, ...c, ...d); } else { ctx.quad(...a, ...b, ...c, ...d); ctx.quad(...a, ...d, ...c, ...b); }
  }
}
export function geometry(ctx) {
  const lod = ctx.lod ?? 1, n = lod >= 4 ? 4 : lod >= 3 ? 6 : 8;
  ctx.bone("body");
  if (lod >= 5) { tube(ctx, [[0, 0, -0.25], [0, 0, 0.3]], [0.09, 0.02], 4, PL); ctx.bone("wl"); wing(ctx, -1, 4); ctx.bone("wr"); wing(ctx, 1, 4); ctx.bone(null); return; }
  ctx.smooth();
  tube(ctx, [[0, 0.04, -0.24], [0, 0.03, -0.12], [0, 0.0, 0.06], [0, 0.01, 0.2]], [[0.06, 0.06], [0.1, 0.1], [0.085, 0.08], [0.04, 0.03]], n, (p) => (p[1] < -0.02 ? BELLY : PL));
  if (lod < 4) crystals(ctx, [[[0.04, 0.08, -0.08], [0.4, 1, 0.5], 0.18, 0.028], [[-0.05, 0.08, -0.02], [-0.5, 1, 0.6], 0.15, 0.024], [[0, 0.07, 0.08], [0, 1, 0.8], 0.12, 0.02]], lod);
  ctx.bone("head");
  ball(ctx, [0, 0.07, -0.3], [0.055, 0.055, 0.065], n, PL2);
  tube(ctx, [[0, 0.07, -0.35], [0, 0.055, -0.4], [0, 0.02, -0.41]], [[0.022, 0.025], [0.014, 0.015], [0.002, 0.002]], 5, BEAK, true, false);
  eyes(ctx, [0, 0.09, -0.33], 0.04, 0.012, lod);
  ctx.bone("wl"); wing(ctx, -1, lod); ctx.bone("wr"); wing(ctx, 1, lod);
  ctx.bone("tail");
  ctx.color(PL2); ctx.quad(-0.03, 0.01, 0.18, -0.1, 0.0, 0.42, 0.1, 0.0, 0.42, 0.03, 0.01, 0.18); ctx.quad(-0.03, 0.01, 0.18, 0.03, 0.01, 0.18, 0.1, 0.0, 0.42, -0.1, 0.0, 0.42);
  ctx.bone(null);
}
export function collider() { return { kind: "box", width: 1.2, height: 0.3, depth: 0.7, center: [0, 0, -0.05] }; }
