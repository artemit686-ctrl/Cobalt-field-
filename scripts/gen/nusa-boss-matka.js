// МАТКА (НУСА boss, creator 2026-12-07): a giant infected bear, 3.5 m at the hump. Matted black-brown fur torn open,
// purple crystal growths through the hump and shoulders, raw sores, a long scarred snout, yellowed fangs, sick violet eyes.
// Straight block legs swinging from the shoulder. Front −Z, feet on y 0. Bones: body, head, jaw, fl, fr, bl, br.
import { tube, rock, cluster, crystal, det, hash } from "./nusa-geo.js";
const FUR = "oklch(0.95 0.02 60)", FURD = "oklch(0.7 0.02 55)", SORE = "oklch(0.45 0.12 15)", BONE = "oklch(0.82 0.04 85)", CRY = "oklch(0.5 0.24 305)";
const TEX = { texture: "cdn/texture-matted-dark-brown-bear-fur.png" };
export function skeleton() {
  return { body: { pivot: [0, 2.1, 0] }, head: { parent: "body", pivot: [0, 2.55, -2.2] }, jaw: { parent: "head", pivot: [0, 2.15, -2.85] },
    fl: { parent: "body", pivot: [-0.78, 2.1, -1.45] }, fr: { parent: "body", pivot: [0.78, 2.1, -1.45] },
    bl: { parent: "body", pivot: [-0.72, 2.0, 1.45] }, br: { parent: "body", pivot: [0.72, 2.0, 1.45] } };
}
const glow = (ctx, k = 1) => { ctx.albedo(null); ctx.color(CRY); ctx.emissive(0.75 * k, 0.12 * k, 1.9 * k); };
const fur = (ctx) => { ctx.emissive(null); ctx.albedo(TEX); };
export function geometry(ctx) {
  const { n, fine, mid } = det(ctx);
  ctx.roughness(0.95); ctx.metalness(0); ctx.smooth();
  ctx.bone("body"); fur(ctx);
  // the torso: rump low behind, the great hump over the shoulders
  tube(ctx, [[0, 2.0, 2.25], [0, 2.15, 1.7], [0, 2.3, 0.6], [0, 2.55, -0.6], [0, 2.6, -1.4], [0, 2.4, -2.0], [0, 2.4, -2.3]],
    [[0.5, 0.5], [0.95, 0.85], [1.1, 0.95], [1.2, 1.05], [1.15, 1.1], [0.85, 0.85], [0.55, 0.6]], n + 2, (p) => (p[1] < 1.55 ? FURD : FUR));
  if (mid) { ctx.albedo(null); ctx.color(SORE); ctx.emissive(0.25, 0.02, 0.05); // raw sores torn in the flank
    for (const [x, y, z, r] of [[1.12, 2.3, 0.3, 0.28], [-1.15, 2.6, -0.5, 0.22], [1.0, 2.0, 1.2, 0.18]]) rock(ctx, [x, y, z], [r * 0.4, r, r * 1.3], 7, x * 9, 0.2); }
  if (fine) { ctx.albedo(null); ctx.color(BONE); ctx.emissive(null); // ribs showing through the torn side
    for (let i = 0; i < 4; i++) tube(ctx, [[1.0, 2.75, 0.1 + i * 0.28], [1.17, 2.25, 0.15 + i * 0.28], [1.05, 1.75, 0.2 + i * 0.28]], [[0.05, 0.05], [0.06, 0.06], [0.04, 0.04]], 5, BONE); }
  glow(ctx, 1.1);
  const CL = [[0, 3.55, -0.9, 0, 1, 0.3, 1.2, 5], [-0.5, 3.4, -0.4, -0.5, 1, 0.4, 0.9, 3], [0.55, 3.35, -0.2, 0.5, 1, 0.5, 1.0, 3], [0.1, 3.1, 0.6, 0.1, 1, 0.7, 0.8, 3], [-0.9, 3.0, -1.4, -1, 0.6, -0.2, 0.7, 2], [0.95, 2.95, -1.5, 1, 0.5, -0.2, 0.65, 2], [0, 2.7, 1.6, 0, 1, 0.9, 0.6, 2]];
  CL.forEach(([x, y, z, dx, dy, dz, l, c], i) => { if (!mid && i > 1) return; cluster(ctx, [x, y, z], [dx, dy, dz], l, 0.13, fine ? c : 1, 20 + i); });
  ctx.bone("head"); fur(ctx);
  tube(ctx, [[0, 2.55, -2.1], [0, 2.6, -2.55], [0, 2.5, -2.95], [0, 2.32, -3.45], [0, 2.22, -3.75]], [[0.6, 0.6], [0.62, 0.58], [0.48, 0.45], [0.3, 0.28], [0.2, 0.2]], n, (p) => (p[2] < -3.5 ? "oklch(0.3 0.01 30)" : FUR));
  for (const sx of [-1, 1]) { fur(ctx); rock(ctx, [sx * 0.45, 3.05, -2.45], [0.16, 0.2, 0.09], 7, sx, 0.15, FURD); // ears
    ctx.albedo(null); ctx.color("oklch(0.75 0.2 310)"); ctx.emissive(2.2, 0.7, 3); rock(ctx, [sx * 0.3, 2.68, -3.08], [0.07, 0.05, 0.05], 6, 0, 0); } // eyes
  ctx.emissive(null); ctx.albedo(null); ctx.color("oklch(0.12 0.01 30)"); rock(ctx, [0, 2.3, -3.82], [0.13, 0.09, 0.07], 6, 1, 0); // nose
  if (mid) { glow(ctx, 0.9); crystal(ctx, [0.15, 2.95, -2.4], [0.4, 1, 0.3], 0.55, 0.08); crystal(ctx, [-0.25, 2.9, -2.6], [-0.4, 1, 0.1], 0.4, 0.06); }
  ctx.emissive(null); ctx.albedo(null); ctx.color(BONE); // the upper fangs
  if (mid) for (const sx of [-1, 1]) for (const [x, z, l] of [[0.14, -3.6, 0.26], [0.2, -3.35, 0.16], [0.24, -3.15, 0.12]]) crystal(ctx, [sx * x, 2.2, z], [0, -1, -0.15], l, 0.035, 4);
  ctx.bone("jaw"); fur(ctx);
  tube(ctx, [[0, 2.15, -2.75], [0, 2.02, -3.2], [0, 1.98, -3.6]], [[0.38, 0.16], [0.26, 0.12], [0.16, 0.08]], n, FURD);
  ctx.albedo(null); ctx.color("oklch(0.32 0.1 15)"); tube(ctx, [[0, 2.2, -2.8], [0, 2.1, -3.45]], [[0.22, 0.06], [0.12, 0.04]], Math.max(5, n - 4), "oklch(0.32 0.1 15)"); // the mouth's inside
  if (mid) { ctx.color(BONE); for (const sx of [-1, 1]) crystal(ctx, [sx * 0.13, 2.06, -3.45], [0, 1, -0.1], 0.2, 0.03, 4); }
  for (const [b, sx, z, y0] of [["fl", -1, -1.45, 2.1], ["fr", 1, -1.45, 2.1], ["bl", -1, 1.45, 2.0], ["br", 1, 1.45, 2.0]]) { ctx.bone(b); fur(ctx);
    const front = z < 0, x = sx * (front ? 0.8 : 0.72);
    tube(ctx, [[x, y0 + 0.35, z], [x * 1.04, y0 - 0.4, z], [x * 1.02, 0.9, z + (front ? -0.05 : 0.05)], [x, 0.3, z]], [[0.55, 0.6], [0.5, 0.52], [0.38, 0.4], [0.32, 0.34]], n, (p) => (p[1] < 1.2 ? FURD : FUR));
    rock(ctx, [x, 0.18, z - 0.12], [0.36, 0.2, 0.46], n, hash(z, sx) * 9, 0.08, FURD); // the paw
    if (mid) { ctx.albedo(null); ctx.color("oklch(0.25 0.01 60)"); for (let i = -1; i <= 1; i++) crystal(ctx, [x + i * 0.14, 0.15, z - 0.48], [0, -0.4, -1], 0.3, 0.035, 4); }
    if (fine && front) { glow(ctx, 0.9); cluster(ctx, [x * 1.3, 1.6, z], [sx, 0.4, -0.2], 0.5, 0.08, 2, 50 + sx); } }
  ctx.bone(null); ctx.emissive(null); ctx.albedo(null);
}
export function collider() { return { kind: "box", width: 2.4, height: 3.6, depth: 5.8, center: [0, 1.8, -0.7] }; }
