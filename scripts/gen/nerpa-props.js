// ПОСЁЛОК НЕРПА, the small things a fight hides behind. params.kind:
// fence(L, gap)  : plank fence along x from 0 to L, 1.5 m, a broken gap at params.gap (m) | picket(L): low painted palisade
// truck          : wrecked ГАЗ-53 along z (cab −z) | uaz: УАЗ-469 wreck | container: rusted 6 m box, doors open
// sandbags(L)    : a bent sandbag wall, 1.1 m | barrels | pallets | woodpile(L) | netrack(L) | boat (on blocks, along x)
// lamp           : concrete street pole with lamp head (light row placed beside) | flare: evac signal post | sign: painted board on posts | busstop
import { box, cylY, cylZ, blob, painter, roof, h01 } from "./nerpa-kit.js";
import { boatMesh } from "./nerpa-house.js";

function fence(ctx, p, solid) {
  const P = painter(ctx, solid), L = p.L ?? 10, g = p.gap ?? -10, s = p.seed ?? 1;
  P.mat("grey");
  if (solid) { if (g > 0) { box(ctx, 0, 0, -0.08, Math.max(0, g - 0.8), 1.5, 0.08); box(ctx, Math.min(L, g + 0.8), 0, -0.08, L, 1.5, 0.08); } else box(ctx, 0, 0, -0.08, L, 1.5, 0.08); return; }
  for (let x = 0; x <= L; x += 2.5) cylY(ctx, x, 0.08, 0.07, 0, 1.65, 6);
  box(ctx, 0, 0.35, 0.02, L, 0.45, 0.1); box(ctx, 0, 1.2, 0.02, L, 1.3, 0.1);
  for (let x = 0.05, i = 0; x < L; x += 0.17, i++) { if (Math.abs(x - g) < 0.8) continue; const hgt = 1.42 + h01(i + s) * 0.12, lean = h01(i * 3 + s) > 0.93; if (lean) P.col("oklch(0.38 0.01 70)"); box(ctx, x, 0.02 + (lean ? 0.1 : 0), -0.02, x + 0.14, hgt, 0.02); if (lean) P.mat("grey"); }
}
function picket(ctx, p, solid) {
  const P = painter(ctx, solid), L = p.L ?? 8;
  if (solid) { box(ctx, 0, 0, -0.06, L, 1.0, 0.06); return; }
  P.col(p.paint ?? "oklch(0.6 0.07 150)", 0, 0.85); box(ctx, 0, 0.25, 0.02, L, 0.32, 0.07); box(ctx, 0, 0.75, 0.02, L, 0.82, 0.07);
  for (let x = 0.05; x < L; x += 0.2) { box(ctx, x, 0, -0.015, x + 0.09, 0.95, 0.015); if (P.fine) ctx.tri(x, 0.95, 0, x + 0.09, 0.95, 0, x + 0.045, 1.05, 0); }
}
function wheel(ctx, P, x, y, z, r, w) { P.col("oklch(0.14 0.01 60)", 0, 0.9); cylZ(ctx, 0, 0, 1, 0, 1, 1, false); }
function truck(ctx, p, solid) { // ГАЗ-53: cab, long bonnet, dropside bed; wheels off on one side (it sags)
  const P = painter(ctx, solid);
  if (solid) { box(ctx, -1.15, 0.3, -3.6, 1.15, 2.2, -1.1); box(ctx, -1.2, 0.3, -1.1, 1.2, 1.7, 3.4); return; }
  const tire = (x, z) => { P.col("oklch(0.14 0.01 60)", 0, 0.95); ctx.push?.(); for (let s = 0; s < 10; s++) { const a = s / 10 * 6.283, b = (s + 1) / 10 * 6.283, r = 0.48; ctx.quad(x - 0.15, 0.48 + Math.sin(a) * r, z + Math.cos(a) * r, x + 0.15, 0.48 + Math.sin(a) * r, z + Math.cos(a) * r, x + 0.15, 0.48 + Math.sin(b) * r, z + Math.cos(b) * r, x - 0.15, 0.48 + Math.sin(b) * r, z + Math.cos(b) * r); } P.col("oklch(0.35 0.03 140)", 0.4, 0.6); box(ctx, x - 0.17, 0.33, z - 0.15, x + 0.17, 0.63, z + 0.15); };
  for (const x of [-0.95, 0.95]) for (const z of [-2.7, 1.3, 2.3]) if (!(x > 0 && z > 2)) tire(x, z);
  P.col("oklch(0.2 0.01 60)", 0.5, 0.6); box(ctx, -0.5, 0.45, -3.4, 0.5, 0.65, 3.3);
  P.col("oklch(0.42 0.06 150)", 0.35, 0.65); // bonnet with a rounded nose, wings, cab
  box(ctx, -0.55, 0.9, -4.1, 0.55, 1.6, -2.3); for (const s of [-1, 1]) blob(ctx, s * 0.85, 0.95, -3.0, 0.35, 0.3, 0.75, 8, 4, 0.5);
  box(ctx, -1.1, 0.9, -2.3, 1.1, 2.4, -1.1);
  P.col("oklch(0.3 0.02 220 / 0.6)", 0.3, 0.1); box(ctx, -1.0, 1.7, -2.32, 1.0, 2.25, -2.28); box(ctx, -1.12, 1.7, -2.1, -1.08, 2.2, -1.4);
  P.col("oklch(0.2 0.01 60)", 0.6, 0.5); box(ctx, -0.45, 0.9, -4.15, 0.45, 1.45, -4.1); box(ctx, -1.0, 0.65, -4.4, 1.0, 0.85, -4.2);
  P.col("oklch(0.9 0.02 90)", 0.2, 0.3); for (const s of [-0.8, 0.8]) cylZ(ctx, s, 1.15, 0.12, -4.3, -4.15, 8);
  P.mat("plank"); box(ctx, -1.2, 0.85, -0.9, 1.2, 1.0, 3.4); for (const s of [-1, 1]) box(ctx, s * 1.2 - 0.05, 1.0, -0.9, s * 1.2 + 0.05, 1.65, 3.4); box(ctx, -1.2, 1.0, -0.95, 1.2, 1.7, -0.85);
  P.col("oklch(0.45 0.02 60)", 0, 0.9); box(ctx, 1.2, 0.0, 3.3, 1.9, 1.0, 3.4); // dropped tailgate side
}
function uaz(ctx, p, solid) {
  const P = painter(ctx, solid);
  if (solid) { box(ctx, -0.9, 0.2, -2.0, 0.9, 1.9, 2.0); return; }
  P.col("oklch(0.14 0.01 60)", 0, 0.95); for (const x of [-0.8, 0.8]) for (const z of [-1.3, 1.3]) cylY(ctx, x, z, 0.0, 0, 0, 3), box(ctx, x - 0.13, 0, z - 0.38, x + 0.13, 0.76, z + 0.38);
  P.col("oklch(0.43 0.05 140)", 0.3, 0.7); box(ctx, -0.85, 0.55, -2.0, 0.85, 1.15, 2.0); box(ctx, -0.85, 1.15, -0.8, 0.85, 1.95, 2.0); box(ctx, -0.8, 1.15, -2.0, 0.8, 1.25, -0.8);
  P.col("oklch(0.32 0.03 120)", 0, 0.9); box(ctx, -0.87, 1.6, -0.6, 0.87, 1.97, 2.02);
  P.col("oklch(0.3 0.02 220 / 0.6)", 0.3, 0.1); box(ctx, -0.75, 1.25, -0.82, 0.75, 1.75, -0.78);
  P.col("oklch(0.15 0.01 60)"); box(ctx, -0.6, 0.6, -2.05, 0.6, 1.0, -2.0); cylZ(ctx, 0, 1.2, 0.36, 2.0, 2.25, 10);
}
function container(ctx, p, solid) {
  const P = painter(ctx, solid), c = p.paint ?? "oklch(0.42 0.09 30)";
  if (solid) { box(ctx, -1.22, 0, -3.05, 1.22, 2.6, -2.9); box(ctx, -1.22, 0, -2.9, -1.07, 2.6, 3.05); box(ctx, 1.07, 0, -2.9, 1.22, 2.6, 3.05); box(ctx, -1.22, 2.45, -3.05, 1.22, 2.6, 3.05); return; }
  P.mat("rust"); box(ctx, -1.22, 0, -3.05, 1.22, 2.6, -2.9); box(ctx, -1.22, 0, -2.9, -1.07, 2.6, 3.05); box(ctx, 1.07, 0, -2.9, 1.22, 2.6, 3.05); box(ctx, -1.22, 2.45, -3.05, 1.22, 2.6, 3.05); box(ctx, -1.07, 0, -2.9, 1.07, 0.1, 3.05);
  P.col(c, 0.4, 0.7); for (let z = -2.8; z < 3; z += 0.5) for (const s of [-1, 1]) box(ctx, s * 1.24 - 0.03, 0.1, z, s * 1.24 + 0.03, 2.5, z + 0.25);
  box(ctx, -2.3, 0, 3.0, -1.22, 2.55, 3.08); box(ctx, 1.4, 0, 3.05, 1.48, 2.55, 4.1);
}
function sandbags(ctx, p, solid) {
  const P = painter(ctx, solid), L = p.L ?? 4, bend = p.bend ?? 0.6;
  const zAt = (x) => -bend * Math.pow((2 * x) / L - 1, 2);
  if (solid) { for (let x = 0; x < L; x += 1) box(ctx, x, 0, zAt(x + 0.5) - 0.35, x + 1, 1.1, zAt(x + 0.5) + 0.35); return; }
  for (let r = 0; r < 4; r++) for (let x = (r % 2) * 0.28; x < L - 0.2; x += 0.56) { P.col(h01(x * 7 + r) > 0.5 ? "oklch(0.55 0.04 85)" : "oklch(0.48 0.04 95)", 0, 0.95); blob(ctx, x + 0.28, 0.14 + r * 0.26, zAt(x + 0.28) + (r < 2 ? 0.08 : -0.05), 0.3, 0.15, 0.22, 7, 3); }
}
function barrels(ctx, p, solid) {
  const P = painter(ctx, solid), n = p.n ?? 4;
  for (let i = 0; i < n; i++) { const x = (i % 2) * 0.66, z = Math.floor(i / 2) * 0.66, tip = i === n - 1 && n > 3;
    if (solid) { tip ? box(ctx, x - 0.3, 0, z - 0.45 + 0.7, x + 0.3, 0.6, z + 0.45 + 0.7) : box(ctx, x - 0.3, 0, z - 0.3, x + 0.3, 0.9, z + 0.3); continue; }
    P.col(["oklch(0.4 0.1 30)", "oklch(0.42 0.08 240)", "oklch(0.38 0.06 140)"][Math.floor(h01(i + (p.seed ?? 0)) * 3)], 0.5, 0.6);
    if (tip) cylZ(ctx, x, 0.3, 0.3, z + 0.25, z + 1.15, 10); else { cylY(ctx, x, z, 0.3, 0, 0.9, 10); P.col("oklch(0.3 0.03 40)", 0.6, 0.5); cylY(ctx, x, z, 0.31, 0.3, 0.34, 10); cylY(ctx, x, z, 0.31, 0.6, 0.64, 10); } }
}
function pallets(ctx, p, solid) {
  const P = painter(ctx, solid), n = p.n ?? 4;
  P.mat("plank"); if (solid) { box(ctx, 0, 0, 0, 1.2, n * 0.15, 1.0); return; }
  for (let i = 0; i < n; i++) { const y = i * 0.15, dx = h01(i + 3) * 0.08; for (const z of [0, 0.45, 0.9]) box(ctx, dx, y, z, 1.2 + dx, y + 0.1, z + 0.1); for (let x = 0; x < 1.2; x += 0.24) box(ctx, x + dx, y + 0.1, 0, x + 0.18 + dx, y + 0.13, 1.0); }
}
function woodpile(ctx, p, solid) {
  const P = painter(ctx, solid), L = p.L ?? 3;
  if (solid) { box(ctx, 0, 0, -0.4, L, 1.3, 0.4); return; }
  P.mat("grey"); box(ctx, -0.1, 1.3, -0.6, L + 0.1, 1.36, 0.6);
  for (let r = 0; r < 5; r++) for (let x = 0.12 + (r % 2) * 0.1; x < L - 0.1; x += 0.24) { P.col(h01(x * 9 + r) > 0.4 ? "oklch(0.62 0.06 70)" : "oklch(0.5 0.05 60)", 0, 0.95); cylZ(ctx, x, 0.12 + r * 0.24, 0.12, -0.4, 0.4, 6, P.fine); }
}
function netrack(ctx, p, solid) {
  const P = painter(ctx, solid), L = p.L ?? 6;
  if (solid) { for (let x = 0; x <= L; x += 3) box(ctx, x - 0.1, 0, -0.1, x + 0.1, 2.2, 0.1); return; }
  P.mat("grey"); for (let x = 0; x <= L; x += 3) cylY(ctx, x, 0, 0.09, 0, 2.3, 6); box(ctx, 0, 2.1, -0.05, L, 2.2, 0.05);
  P.col("oklch(0.35 0.04 160 / 0.8)", 0, 0.95); for (let x = 0; x < L; x += 0.5) { const sag = 0.25 + h01(x) * 0.25; ctx.quad(x, 2.1, 0.03, x + 0.5, 2.1, 0.03, x + 0.5, 0.6 + sag, 0.1, x, 0.6 + sag, 0.1); ctx.quad(x, 2.1, 0.03, x, 0.6 + sag, 0.1, x + 0.5, 0.6 + sag, 0.1, x + 0.5, 2.1, 0.03); }
  P.col("oklch(0.6 0.15 50)", 0, 0.7); for (let x = 0.4; x < L; x += 0.8) blob(ctx, x, 0.75 + h01(x * 3) * 0.3, 0.12, 0.08, 0.08, 0.08, 6, 3);
}
function boat(ctx, p, solid) {
  const P = painter(ctx, solid), L = p.L ?? 6;
  if (solid) { box(ctx, -L / 2, 0, -0.9, L / 2, 1.5, 0.9); return; }
  P.mat("grey"); for (const x of [-L * 0.3, 0, L * 0.3]) box(ctx, x - 0.3, 0, -0.6, x + 0.3, 0.5, 0.6);
  boatMesh(ctx, P, 0, 0.5, 0, L, 1.8, p.paint ?? "oklch(0.5 0.06 230)");
}
function lamp(ctx, p, solid) {
  const P = painter(ctx, solid);
  if (solid) { box(ctx, -0.15, 0, -0.15, 0.15, 6.5, 0.15); return; }
  P.mat("conc"); for (let s = 0; s < 4; s++) { const r0 = 0.15 - s * 0.02; box(ctx, -r0, s * 1.6, -r0, r0, (s + 1) * 1.6 + 0.4, r0); }
  P.col("oklch(0.3 0.02 60)", 0.6, 0.5); box(ctx, -0.04, 6.2, -0.04, 0.04, 6.28, 1.6); box(ctx, -0.18, 6.0, 1.3, 0.18, 6.25, 1.85);
  P.col("oklch(0.95 0.08 85)", 0, 0.3); box(ctx, -0.14, 5.94, 1.36, 0.14, 6.0, 1.8);
  if (P.fine) { P.col("oklch(0.2 0.01 60)"); box(ctx, -0.01, 5.4, -0.2, 0.01, 6.2, -0.16); }
}
function flare(ctx, p, solid) { // evac post: striped pole, a lit flare can on top, a hanging orange flag, a crate of flares at the foot
  const P = painter(ctx, solid);
  if (solid) { box(ctx, -0.15, 0, -0.15, 0.15, 4.2, 0.15); box(ctx, 0.3, 0, -0.35, 1.0, 0.5, 0.35); return; }
  for (let i = 0; i < 8; i++) { P.col(i % 2 ? "oklch(0.92 0.01 90)" : "oklch(0.55 0.2 28)", 0.1, 0.6); cylY(ctx, 0, 0, 0.1, i * 0.5, i * 0.5 + 0.5, 8); }
  P.col("oklch(0.25 0.02 60)", 0.6, 0.5); cylY(ctx, 0, 0, 0.16, 4.0, 4.2, 8);
  P.col("oklch(0.75 0.22 35)", 0, 0.4); ctx.quad(0.1, 3.9, 0, 1.3, 3.75, 0.05, 1.25, 3.0, 0.15, 0.1, 3.2, 0); ctx.quad(0.1, 3.9, 0, 0.1, 3.2, 0, 1.25, 3.0, 0.15, 1.3, 3.75, 0.05);
  P.col("oklch(0.45 0.06 140)", 0.3, 0.7); box(ctx, 0.3, 0, -0.35, 1.0, 0.5, 0.35); P.col("oklch(0.6 0.2 28)"); for (let i = 0; i < 4; i++) cylZ(ctx, 0.4 + i * 0.15, 0.55, 0.05, -0.3, 0.3, 6);
}
function sign(ctx, p, solid) {
  const P = painter(ctx, solid), W = p.W ?? 3;
  if (solid) { box(ctx, -W / 2 - 0.1, 0, -0.1, W / 2 + 0.1, 2.6, 0.1); return; }
  P.col("oklch(0.3 0.03 50)", 0.4, 0.6); for (const x of [-W / 2 + 0.2, W / 2 - 0.2]) box(ctx, x - 0.06, 0, -0.06, x + 0.06, 2.7, 0.06);
  P.col(p.paint ?? "oklch(0.42 0.08 240)", 0.3, 0.7); box(ctx, -W / 2, 1.6, 0.06, W / 2, 2.6, 0.1);
}
function busstop(ctx, p, solid) {
  const P = painter(ctx, solid);
  P.mat("conc"); box(ctx, -2, 0, 0.6, 2, 2.5, 0.8); box(ctx, -2, 0, -0.8, -1.8, 2.5, 0.8); box(ctx, 1.8, 0, -0.8, 2, 2.5, 0.8); box(ctx, -2.2, 2.5, -1.1, 2.2, 2.7, 0.9);
  if (solid) return;
  P.mat("grey"); box(ctx, -1.6, 0.45, 0.2, 1.6, 0.52, 0.55);
  if (P.mid) { P.col("oklch(0.55 0.1 240)", 0, 0.85); for (let x = -1.7; x < 1.7; x += 0.7) box(ctx, x, 0.9, 0.58, x + 0.5, 2.2, 0.6); P.col("oklch(0.6 0.13 30)"); box(ctx, -2.21, 2.55, -1.12, 2.21, 2.65, -1.08); }
}
const K = { fence, picket, truck, uaz, container, sandbags, barrels, pallets, woodpile, netrack, boat, lamp, flare, sign, busstop };
export function geometry(ctx) { const p = ctx.params ?? {}; ctx.roughness(0.9); K[p.kind]?.(ctx, p, false); }
export function collider(ctx) { const p = ctx.params ?? {}; if (!K[p.kind]) return null; K[p.kind](ctx, p, true); }
