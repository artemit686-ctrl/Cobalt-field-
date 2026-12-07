// НУСА: оборотень — заражённый, 2.7 m, hunched on two legs. Massive shoulders and long arms ending in black claws,
// a wolf's head on a thick neck, ragged near-black fur, a forest of violet crystals ripping out of the spine and shoulders,
// glowing eyes. Front −Z, feet on y 0. Bones: hips; chest ← hips; head ← chest → jaw; al ar ← chest; ll lr ← hips.
import { tube, ball, eyes, crystals, furCol, FUR, FUR2, SKIN, TOOTH, CLAW } from "./nusa-wolf.js";
export function skeleton() { return { hips: { pivot: [0, 1.25, 0.1] }, chest: { parent: "hips", pivot: [0, 1.35, 0.05] }, head: { parent: "chest", pivot: [0, 2.25, -0.45] },
  jaw: { parent: "head", pivot: [0, 2.3, -0.68] }, al: { parent: "chest", pivot: [-0.55, 2.1, -0.2] }, ar: { parent: "chest", pivot: [0.55, 2.1, -0.2] },
  ll: { parent: "hips", pivot: [-0.24, 1.2, 0.12] }, lr: { parent: "hips", pivot: [0.24, 1.2, 0.12] } }; }
export function geometry(ctx) {
  const lod = ctx.lod ?? 1, n = lod >= 4 ? 4 : lod >= 3 ? 6 : 10, fc = furCol(FUR, FUR2, -1);
  if (lod >= 5) { ctx.bone("chest"); tube(ctx, [[0, 0, 0.1], [0, 2.4, -0.2]], [0.45, 0.4], 4, FUR); ctx.bone(null); return; }
  ctx.smooth();
  ctx.bone("hips");
  tube(ctx, [[0, 1.05, 0.15], [0, 1.25, 0.12], [0, 1.45, 0.08]], [[0.32, 0.25], [0.36, 0.28], [0.34, 0.27]], n, fc);
  ctx.bone("chest");
  // hunched torso: belly → huge chest → humped shoulders, leaning forward
  tube(ctx, [[0, 1.4, 0.08], [0, 1.65, 0.02], [0, 1.9, -0.1], [0, 2.12, -0.22], [0, 2.28, -0.32]], [[0.34, 0.27], [0.42, 0.34], [0.55, 0.42], [0.6, 0.4], [0.32, 0.26]], n, fc);
  if (lod < 4) crystals(ctx, [[[0, 2.25, 0.0], [0, 1, 0.5], 0.75, 0.1], [[0.2, 2.2, -0.05], [0.5, 1, 0.4], 0.6, 0.08], [[-0.2, 2.18, 0.0], [-0.6, 1, 0.3], 0.65, 0.09],
    [[0, 2.0, 0.22], [0, 0.8, 1], 0.5, 0.08], [[0.12, 1.8, 0.3], [0.4, 0.6, 1], 0.4, 0.06], [[-0.45, 2.22, -0.2], [-0.8, 1, 0.1], 0.45, 0.07],
    [[0.47, 2.24, -0.18], [0.7, 1, -0.1], 0.38, 0.06], [[-0.08, 1.6, 0.3], [-0.3, 0.4, 1], 0.32, 0.05]], lod);
  ctx.bone("head");
  tube(ctx, [[0, 2.15, -0.3], [0, 2.3, -0.45], [0, 2.38, -0.55]], [[0.24, 0.24], [0.2, 0.2], [0.17, 0.18]], n, FUR, false, false);
  ball(ctx, [0, 2.42, -0.62], [0.17, 0.16, 0.17], n, FUR);
  tube(ctx, [[0, 2.42, -0.7], [0, 2.38, -0.86], [0, 2.36, -0.98]], [[0.12, 0.1], [0.09, 0.075], [0.06, 0.055]], n, FUR, false, true);
  ball(ctx, [0, 2.38, -0.99], [0.04, 0.035, 0.03], 4, CLAW);
  for (const s of [-1, 1]) tube(ctx, [[s * 0.1, 2.54, -0.58], [s * 0.15, 2.74, -0.54]], [[0.06, 0.03], [0.005, 0.005]], 4, FUR, true, false);
  eyes(ctx, [0, 2.47, -0.77], 0.075, 0.024, lod);
  if (lod < 3) for (const s of [-1, 1]) tube(ctx, [[s * 0.045, 2.33, -0.93], [s * 0.045, 2.28, -0.93]], [0.012, 0.001], 3, TOOTH, true, false);
  ctx.bone("jaw");
  tube(ctx, [[0, 2.3, -0.7], [0, 2.28, -0.84], [0, 2.29, -0.96]], [[0.1, 0.05], [0.075, 0.04], [0.045, 0.03]], n, SKIN, false, true);
  for (const s of [-1, 1]) {
    ctx.bone(s < 0 ? "al" : "ar"); const x = s * 0.58;
    tube(ctx, [[x, 2.12, -0.2], [x + s * 0.06, 1.75, -0.25], [x + s * 0.08, 1.35, -0.3], [x + s * 0.08, 0.95, -0.33]], [[0.17, 0.19], [0.14, 0.14], [0.11, 0.11], [0.12, 0.1]], n, FUR, false, false);
    ball(ctx, [x + s * 0.08, 0.88, -0.35], [0.13, 0.1, 0.13], n, SKIN);
    for (let k = -1; k <= 1; k++) tube(ctx, [[x + s * 0.08 + k * 0.06, 0.82, -0.42], [x + s * 0.08 + k * 0.07, 0.66, -0.52]], [0.022, 0.002], 4, CLAW, true, false);
    if (lod < 4) crystals(ctx, [[[x + s * 0.12, 1.6, -0.22], [s, 0.4, 0.2], 0.25, 0.04]], lod);
    ctx.bone(s < 0 ? "ll" : "lr"); const lx = s * 0.26;
    tube(ctx, [[lx, 1.25, 0.12], [lx, 0.85, 0.08], [lx, 0.45, 0.12], [lx, 0.08, 0.08]], [[0.2, 0.22], [0.15, 0.16], [0.1, 0.11], [0.09, 0.09]], n, FUR, false, false);
    ball(ctx, [lx, 0.07, -0.02], [0.11, 0.07, 0.2], n >= 10 ? 7 : 4, SKIN);
    for (let k = -1; k <= 1; k++) tube(ctx, [[lx + k * 0.05, 0.05, -0.18], [lx + k * 0.06, 0.02, -0.28]], [0.02, 0.002], 3, CLAW, true, false);
  }
  ctx.bone(null);
}
export function collider() { return { kind: "box", width: 1.3, height: 2.6, depth: 1.0, center: [0, 1.3, -0.15] }; }
