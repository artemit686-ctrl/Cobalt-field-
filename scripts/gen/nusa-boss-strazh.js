// СТРАЖ ГОР (НУСА boss, creator 2026-12-07): a crystal-sick mountain wyvern, 12 m across the wings. Slate-grey scaled hide,
// tattered leather membranes, a ridge of purple crystal spikes down the spine and tail, crystal horns, a throat lit with acid.
// Perched it stands on two clawed legs, wings folded by its clips. Front −Z, feet on y 0.
// Bones: body, neck, head, jaw, wingL → wingL2, wingR → wingR2, tail1 → tail2, legL, legR.
import { tube, rod, rock, cluster, crystal, triOut, det, mix, add } from "./nusa-geo.js";
const HIDE = "oklch(0.92 0.02 280)", BELLY = "oklch(0.7 0.03 60)", MEMB = "oklch(0.34 0.05 330)", BONE = "oklch(0.78 0.04 80)", CRY = "oklch(0.5 0.24 305)", ACID = "oklch(0.75 0.25 315)";
const TEX = { texture: "cdn/texture-grey-reptile-dragon-scales.png" };
export function skeleton() {
  return { body: { pivot: [0, 1.9, 0] }, neck: { parent: "body", pivot: [0, 2.2, -1.3] }, head: { parent: "neck", pivot: [0, 3.0, -2.2] }, jaw: { parent: "head", pivot: [0, 2.92, -2.4] },
    wingL: { parent: "body", pivot: [-0.45, 2.35, -0.7] }, wingL2: { parent: "wingL", pivot: [-3.0, 2.6, -0.5] }, wingR: { parent: "body", pivot: [0.45, 2.35, -0.7] }, wingR2: { parent: "wingR", pivot: [3.0, 2.6, -0.5] },
    tail1: { parent: "body", pivot: [0, 1.85, 1.3] }, tail2: { parent: "tail1", pivot: [0, 1.5, 3.2] }, legL: { parent: "body", pivot: [-0.5, 1.6, 0.3] }, legR: { parent: "body", pivot: [0.5, 1.6, 0.3] } };
}
const glow = (ctx, k = 1) => { ctx.albedo(null); ctx.color(CRY); ctx.emissive(0.75 * k, 0.12 * k, 1.9 * k); }, hide = (ctx) => { ctx.emissive(null); ctx.albedo(TEX); }, raw = (ctx) => { ctx.emissive(null); ctx.albedo(null); };
function membrane(ctx, P, col) { raw(ctx); ctx.color(col); const c = P.reduce((a, p) => add(a, p), [0, 0, 0]).map((v) => v / P.length); const up = add(c, [0, 1, 0]); for (let i = 1; i < P.length - 1; i++) triOut(ctx, P[0], P[i], P[i + 1], up); }
export function geometry(ctx) {
  const { n, fine, mid } = det(ctx);
  ctx.roughness(0.75); ctx.metalness(0.05); ctx.smooth();
  ctx.bone("body"); hide(ctx);
  tube(ctx, [[0, 2.15, -1.35], [0, 2.1, -0.8], [0, 1.95, 0.2], [0, 1.85, 1.0], [0, 1.85, 1.45]], [[0.45, 0.5], [0.62, 0.66], [0.64, 0.62], [0.5, 0.5], [0.35, 0.35]], n, (p) => (p[1] < 1.6 ? BELLY : HIDE));
  glow(ctx); [[-0.9, 0.8], [-0.4, 0.95], [0.15, 0.85], [0.7, 0.7], [1.2, 0.55]].forEach(([z, l], i) => { if (mid || i % 2) crystal(ctx, [0, 2.45 - z * 0.05, z], [0, 1, 0.35], l, 0.1, 5, i); });
  ctx.bone("neck"); hide(ctx);
  tube(ctx, [[0, 2.15, -1.2], [0, 2.5, -1.65], [0, 2.85, -2.0], [0, 3.0, -2.25]], [[0.38, 0.42], [0.3, 0.33], [0.25, 0.27], [0.24, 0.26]], n, HIDE);
  if (mid) { glow(ctx, 0.8); crystal(ctx, [0, 2.75, -1.55], [0, 1, 0.4], 0.45, 0.07, 5); crystal(ctx, [0, 3.05, -1.95], [0, 1, 0.5], 0.35, 0.06, 5); }
  ctx.bone("head"); hide(ctx);
  tube(ctx, [[0, 3.05, -2.1], [0, 3.1, -2.45], [0, 3.0, -2.95], [0, 2.92, -3.35]], [[0.3, 0.26], [0.3, 0.24], [0.2, 0.15], [0.08, 0.07]], n, HIDE);
  glow(ctx, 1.2); for (const sx of [-1, 1]) { crystal(ctx, [sx * 0.18, 3.25, -2.3], [sx * 0.4, 0.6, 1], 0.9, 0.07, 5); if (mid) crystal(ctx, [sx * 0.24, 3.12, -2.55], [sx * 0.6, 0.3, 0.8], 0.45, 0.05, 5); }
  raw(ctx); ctx.color(ACID); ctx.emissive(2.4, 0.4, 2.6); for (const sx of [-1, 1]) rock(ctx, [sx * 0.2, 3.15, -2.7], [0.05, 0.035, 0.05], 6, 0, 0);
  ctx.bone("jaw"); hide(ctx);
  tube(ctx, [[0, 2.92, -2.35], [0, 2.85, -2.85], [0, 2.86, -3.25]], [[0.24, 0.1], [0.17, 0.07], [0.07, 0.04]], Math.max(5, n - 2), BELLY);
  raw(ctx); ctx.color(ACID); ctx.emissive(1.6, 0.25, 1.8); tube(ctx, [[0, 2.97, -2.4], [0, 2.93, -3.0]], [[0.15, 0.04], [0.08, 0.03]], 6, ACID); // the lit throat
  if (mid) { raw(ctx); ctx.color(BONE); for (const sx of [-1, 1]) for (const z of [-2.75, -3.0, -3.2]) crystal(ctx, [sx * 0.11, 2.95, z], [0, -1, 0], 0.12, 0.02, 4); }
  for (const [b, b2, sx] of [["wingL", "wingL2", -1], ["wingR", "wingR2", 1]]) {
    const sh = [sx * 0.45, 2.35, -0.7], el = [sx * 3.0, 2.6, -0.5], tip = [sx * 6.1, 2.3, 0.7], f1 = [sx * 4.9, 1.7, 2.0], f2 = [sx * 3.6, 1.8, 2.2], root = [sx * 0.45, 2.0, 1.1];
    ctx.bone(b); hide(ctx); tube(ctx, [sh, mix(sh, el, 0.5), el], [[0.2, 0.2], [0.14, 0.14], [0.12, 0.12]], Math.max(5, n - 3), HIDE);
    membrane(ctx, [sh, el, f2, root], MEMB);
    if (mid) { glow(ctx, 0.9); crystal(ctx, mix(sh, el, 0.6), [sx * 0.2, 1, -0.3], 0.5, 0.07, 5); }
    ctx.bone(b2); hide(ctx); rod(ctx, el, tip, 0.09, Math.max(4, n - 5), HIDE); if (mid) { rod(ctx, el, f1, 0.05, 4, BONE); rod(ctx, el, f2, 0.05, 4, BONE); }
    membrane(ctx, [el, tip, f1, f2], MEMB); if (mid) { raw(ctx); ctx.color(BONE); crystal(ctx, el, [sx * 0.2, 0.5, -1], 0.4, 0.05, 4); } }
  ctx.bone("tail1"); hide(ctx);
  tube(ctx, [[0, 1.85, 1.3], [0, 1.7, 2.3], [0, 1.5, 3.2]], [[0.35, 0.35], [0.26, 0.26], [0.19, 0.19]], n, HIDE);
  if (mid) { glow(ctx); crystal(ctx, [0, 2.0, 2.0], [0, 1, 0.5], 0.5, 0.07, 5); crystal(ctx, [0, 1.75, 2.9], [0, 1, 0.5], 0.4, 0.06, 5); }
  ctx.bone("tail2"); hide(ctx);
  tube(ctx, [[0, 1.5, 3.2], [0, 1.3, 4.3], [0, 1.15, 5.3]], [[0.19, 0.19], [0.12, 0.12], [0.03, 0.03]], Math.max(5, n - 3), HIDE);
  glow(ctx, 1.4); cluster(ctx, [0, 1.15, 5.2], [0, 0.2, 1], 0.9, 0.12, fine ? 3 : 1, 9, 5); // the crystal tail-blade
  for (const [b, sx] of [["legL", -1], ["legR", 1]]) { ctx.bone(b); hide(ctx); const x = sx * 0.5;
    tube(ctx, [[x, 1.75, 0.3], [x * 1.05, 1.0, 0.25], [x, 0.25, 0.15]], [[0.26, 0.3], [0.17, 0.18], [0.1, 0.1]], Math.max(5, n - 3), HIDE);
    raw(ctx); ctx.color("oklch(0.25 0.01 60)"); for (const d of [-0.12, 0, 0.12]) crystal(ctx, [x + d, 0.12, 0.05], [d * 2, -0.5, -1], 0.38, 0.04, 4); crystal(ctx, [x, 0.12, 0.25], [0, -0.4, 1], 0.25, 0.04, 4); }
  ctx.bone(null); raw(ctx);
}
export function collider() { return { kind: "box", width: 2.6, height: 2.8, depth: 4.6, center: [0, 1.9, -0.4] }; }
