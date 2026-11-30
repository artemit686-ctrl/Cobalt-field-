// ТЯЖЁЛЫЙ КОМПЛЕКТ ур.6 (creator 2026-11-30: «вид 6 уровня брони повтори как на скриншотах»): a sand bomb suit in pieces,
// each riding one bone of the soldier: params.kind picks it. Bone frames (measured): +Y runs along the bone (down a limb,
// up the spine/head), +Z is the body's front.
import { box, blob } from "./shapes.js";
const TAN = "oklch(0.5 0.042 72)", TAN_D = "oklch(0.42 0.035 70)", TAN_L = "oklch(0.56 0.04 75)", STRAP = "oklch(0.28 0.012 70)", VISOR = "oklch(0.16 0.012 240)";
// an elliptic tube along y, open ends, with a rim: a limb guard, a collar, a body shell
function tube(ctx, cx, cz, rx, rz, y0, y1, seg = 12, cap = false) {
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2;
    const ax = cx + Math.cos(a) * rx, az = cz + Math.sin(a) * rz, bx = cx + Math.cos(b) * rx, bz = cz + Math.sin(b) * rz;
    ctx.quad(ax, y0, az, ax, y1, az, bx, y1, bz, bx, y0, bz);
    if (cap) { ctx.tri(cx, y1, cz, bx, y1, bz, ax, y1, az); ctx.tri(cx, y0, cz, ax, y0, az, bx, y0, bz); }
  }
}
// a tapered tube: radius r0 at y0 to r1 at y1
function cone(ctx, cx, cz, r0x, r0z, r1x, r1z, y0, y1, seg = 12) {
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    ctx.quad(cx + ca * r0x, y0, cz + sa * r0z, cx + ca * r1x, y1, cz + sa * r1z, cx + cb * r1x, y1, cz + sb * r1z, cx + cb * r0x, y0, cz + sb * r0z);
  }
}
const band = (ctx, cx, cz, rx, rz, y, h = 0.025) => { ctx.color(STRAP); tube(ctx, cx, cz, rx + 0.004, rz + 0.004, y, y + h); };
export function geometry(ctx) {
  const k = ctx.params?.kind ?? "chest", lo = ctx.lod >= 2;
  ctx.roughness(0.85); ctx.smooth();
  if (k === "helmet") { // the blast helmet: a big rounded shell, a dark slotted visor, a ridge over the crown, a flared neck
    ctx.color(TAN); blob(ctx, 0, 0.13, 0.04, 0.14, 0.165, 0.165, lo ? 8 : 14, lo ? 5 : 8);
    ctx.color(TAN_D); cone(ctx, 0, 0.03, 0.17, 0.17, 0.14, 0.16, -0.08, 0.05, lo ? 8 : 14);
    ctx.flat?.();
    ctx.color(VISOR); box(ctx, -0.1, 0.06, 0.17, 0.1, 0.2, 0.225);
    if (!lo) { ctx.color(TAN_L); for (let i = 0; i < 4; i++) { const y = 0.075 + i * 0.035; box(ctx, -0.1, y, 0.222, 0.1, y + 0.01, 0.232); }
      box(ctx, -0.112, 0.05, 0.2, -0.098, 0.21, 0.236); box(ctx, 0.098, 0.05, 0.2, 0.112, 0.21, 0.236); }
    ctx.color(TAN_D); box(ctx, -0.015, 0.27, -0.12, 0.015, 0.31, 0.13);
    return;
  }
  if (k === "chest") { // the jacket: a padded shell round the chest, a high collar, a front plate with webbing, straps
    ctx.color(TAN); tube(ctx, 0, 0.02, 0.24, 0.19, -0.36, 0.14, lo ? 10 : 18, true);
    cone(ctx, 0, 0.02, 0.24, 0.19, 0.19, 0.15, 0.14, 0.2, lo ? 10 : 18);
    ctx.color(TAN_D); tube(ctx, 0, 0.0, 0.15, 0.14, 0.2, 0.33, lo ? 8 : 14); // the collar
    ctx.color(TAN_L); cone(ctx, 0, 0.0, 0.15, 0.14, 0.17, 0.16, 0.31, 0.33, lo ? 8 : 14);
    ctx.flat?.();
    ctx.color(TAN_D); box(ctx, -0.17, -0.3, 0.18, 0.17, 0.08, 0.215); // the front plate
    if (!lo) { ctx.color(TAN); for (let i = 0; i < 6; i++) { const y = -0.27 + i * 0.06; box(ctx, -0.15, y, 0.213, 0.15, y + 0.016, 0.222); }
      ctx.color(STRAP); for (const sx of [-1, 1]) { box(ctx, sx * 0.09 - 0.012, -0.05, 0.215, sx * 0.09 + 0.012, 0.3, 0.24); } // the breathing hoses
      box(ctx, -0.2, 0.08, -0.2, -0.16, 0.2, 0.22); box(ctx, 0.16, 0.08, -0.2, 0.2, 0.2, 0.22); // shoulder straps
      ctx.color(TAN_D); box(ctx, -0.2, -0.28, -0.24, 0.2, 0.08, -0.19); } // the back plate
    return;
  }
  if (k === "apron") { // the groin flap and belt
    ctx.color(STRAP); tube(ctx, 0, 0.01, 0.21, 0.17, 0.0, 0.07, lo ? 10 : 16);
    ctx.flat?.(); ctx.color(TAN);
    box(ctx, -0.14, -0.2, 0.15, 0.14, 0.04, 0.195); box(ctx, -0.09, -0.25, 0.15, 0.09, -0.2, 0.19);
    if (!lo) { ctx.color(TAN_D); box(ctx, -0.12, -0.17, 0.193, 0.12, -0.155, 0.2); box(ctx, -0.12, -0.07, 0.193, 0.12, -0.055, 0.2); }
    return;
  }
  if (k === "pad") { // shoulder cap and upper-arm guard
    ctx.color(TAN); blob(ctx, 0, 0.03, 0, 0.1, 0.09, 0.1, lo ? 8 : 12, lo ? 4 : 6);
    tube(ctx, 0, 0, 0.085, 0.085, 0.04, 0.27, lo ? 8 : 12);
    if (!lo) { band(ctx, 0, 0, 0.085, 0.085, 0.12); band(ctx, 0, 0, 0.085, 0.085, 0.22); }
    return;
  }
  if (k === "fore") { ctx.color(TAN); cone(ctx, 0, 0, 0.075, 0.075, 0.062, 0.062, 0.03, 0.22, lo ? 8 : 12); if (!lo) band(ctx, 0, 0, 0.07, 0.07, 0.12); return; }
  if (k === "thigh") { ctx.color(TAN); cone(ctx, 0, 0.01, 0.12, 0.12, 0.095, 0.1, 0.02, 0.38, lo ? 8 : 14); if (!lo) { band(ctx, 0, 0.01, 0.11, 0.11, 0.1); band(ctx, 0, 0.01, 0.1, 0.1, 0.3); } return; }
  if (k === "shin") { // the knee cup and the tall shin guard
    ctx.color(TAN_L); blob(ctx, 0, 0.0, 0.05, 0.085, 0.09, 0.07, lo ? 8 : 12, lo ? 4 : 6);
    ctx.color(TAN); cone(ctx, 0, 0.02, 0.085, 0.09, 0.075, 0.08, 0.06, 0.4, lo ? 8 : 14);
    if (!lo) { ctx.color(TAN_D); box(ctx, -0.035, 0.08, 0.1, 0.035, 0.38, 0.115); band(ctx, 0, 0.02, 0.08, 0.085, 0.3); }
  }
}
