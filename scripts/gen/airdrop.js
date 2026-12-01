// АИРДРОП (creator 2026-12-01 «аирдроп на всех картах»): params.kind "plane" | "crate" | "chute". Front is −Z, feet at the bottom.
import { box, cylZ, cylY, blob } from "./shapes.js";
const GREY = "oklch(0.5 0.02 240)", DARK = "oklch(0.24 0.01 240)", GLASS = "oklch(0.18 0.03 230)", RED = "oklch(0.5 0.17 28)";
const CRATE = "oklch(0.4 0.06 130)", STRAP = "oklch(0.3 0.03 70)", CANVAS = "oklch(0.62 0.06 110)", PANEL = "oklch(0.52 0.16 40)";
const ring = (w, h, cy, n = 12) => Array.from({ length: n }, (_, k) => { const a = (k + 0.5) / n * Math.PI * 2; return [w * Math.cos(a), cy + h * Math.sin(a)]; });
function loft(ctx, S) {
  for (let s = 0; s < S.length - 1; s++) { const A = S[s], B = S[s + 1], n = A.pts.length;
    for (let i = 0; i < n; i++) { const a = A.pts[i], b = A.pts[(i + 1) % n], c = B.pts[(i + 1) % n], d = B.pts[i];
      ctx.quad(a[0], a[1], A.z, d[0], d[1], B.z, c[0], c[1], B.z, b[0], b[1], A.z); } }
  for (const [S0, sg] of [[S[0], -1], [S[S.length - 1], 1]]) { const n = S0.pts.length; let cx = 0, cy = 0; for (const p of S0.pts) { cx += p[0] / n; cy += p[1] / n; }
    for (let i = 0; i < n; i++) { const a = S0.pts[i], b = S0.pts[(i + 1) % n]; sg < 0 ? ctx.tri(cx, cy, S0.z, a[0], a[1], S0.z, b[0], b[1], S0.z) : ctx.tri(cx, cy, S0.z, b[0], b[1], S0.z, a[0], a[1], S0.z); } }
}
function wing(ctx, x0, x1, y, zf0, zb0, zf1, zb1, t) { // a tapered slab from root x0 to tip x1
  const L = [[x0, zf0], [x0, zb0], [x1, zb1], [x1, zf1]];
  ctx.quad(L[0][0], y + t, L[0][1], L[3][0], y + t, L[3][1], L[2][0], y + t, L[2][1], L[1][0], y + t, L[1][1]);
  ctx.quad(L[0][0], y, L[0][1], L[1][0], y, L[1][1], L[2][0], y, L[2][1], L[3][0], y, L[3][1]);
  for (let i = 0; i < 4; i++) { const a = L[i], b = L[(i + 1) % 4]; ctx.quad(a[0], y, a[1], b[0], y, b[1], b[0], y + t, b[1], a[0], y + t, a[1]); }
}
function plane(ctx) { // a four-prop military transport, ~32 m long, 38 m span: high wing, upswept tail with a ramp
  ctx.color(GREY); ctx.roughness(0.6); ctx.metalness(0.25);
  loft(ctx, [
    { z: -16, pts: ring(0.4, 0.4, 2.6) }, { z: -15.2, pts: ring(1.5, 1.4, 2.5) }, { z: -13.5, pts: ring(2.0, 1.95, 2.6) },
    { z: 4, pts: ring(2.0, 2.0, 2.6) }, { z: 9, pts: ring(1.5, 1.4, 3.3) }, { z: 14, pts: ring(0.6, 0.6, 4.2) }, { z: 16, pts: ring(0.25, 0.3, 4.4) },
  ]);
  for (const s of [-1, 1]) {
    wing(ctx, s * 1.6, s * 19, 4.5, -4, 0.5, -1.6, 0.2, 0.45); // the high wing
    wing(ctx, s * 0.5, s * 6.5, 4.4, 12.4, 15.2, 14.2, 15.4, 0.22); // tailplane
    for (const x of [5.5, 11]) { ctx.color(GREY); cylZ(ctx, s * x, 4.3, 0.6, -6.5, 0.6, 10); ctx.color(DARK); cylZ(ctx, s * x, 4.3, 0.25, -7, -6.5, 8); // nacelle, spinner
      for (let b = 0; b < 4; b++) { const a = b / 4 * Math.PI * 2 + 0.4; ctx.quad(s * x, 4.3, -6.9, s * x + Math.cos(a) * 2.1, 4.3 + Math.sin(a) * 2.1, -6.95, s * x + Math.cos(a + 0.12) * 2.1, 4.3 + Math.sin(a + 0.12) * 2.1, -6.95, s * x + Math.cos(a + 0.25) * 0.3, 4.3 + Math.sin(a + 0.25) * 0.3, -6.9); } }
    ctx.color(GREY);
  }
  wing(ctx, -0.12, 0.12, 4.6, 9.5, 14.6, 15.2, 16.6, 6.2); // the fin (a thin slab, swept)
  ctx.color(GLASS); ctx.roughness(0.1); box(ctx, -1.1, 3.4, -15.0, 1.1, 3.95, -14.0); for (const s of [-1, 1]) box(ctx, s * 1.62 - 0.05, 2.7, -14.9, s * 1.62 + 0.05, 3.3, -14.0);
  ctx.color(RED); ctx.roughness(0.6); for (const s of [-1, 1]) box(ctx, s * 2.02 - 0.03, 2.2, -2, s * 2.02 + 0.03, 3.0, -1.2); box(ctx, -0.16, 9.2, 14.4, 0.16, 10.0, 15.6);
  ctx.color(DARK); for (const s of [-1, 1]) { cylZ(ctx, s * 1.85, 1.15, 0.45, -2.5, 2.5, 10); } // gear blisters
}
function crate(ctx) { // a 1.5 m pallet crate: plank faces, steel corners, two cargo straps, a red cross panel
  ctx.color(STRAP); ctx.roughness(0.9); box(ctx, -0.8, 0, -0.8, 0.8, 0.15, 0.8); // pallet
  ctx.color(CRATE); ctx.roughness(0.75); box(ctx, -0.72, 0.15, -0.72, 0.72, 1.35, 0.72);
  ctx.color("oklch(0.33 0.05 130)"); for (let i = 1; i < 4; i++) { const y = 0.15 + i * 0.3; box(ctx, -0.735, y - 0.015, -0.735, 0.735, y + 0.015, 0.735); } // plank seams
  ctx.color(DARK); ctx.metalness(0.6); for (const x of [-0.72, 0.72]) for (const z of [-0.72, 0.72]) box(ctx, x - 0.05, 0.15, z - 0.05, x + 0.05, 1.37, z + 0.05);
  ctx.metalness(0); ctx.color(STRAP); box(ctx, -0.76, 0.14, -0.08, 0.76, 1.39, 0.08); box(ctx, -0.08, 0.14, -0.76, 0.08, 1.39, 0.76);
  ctx.color(RED); for (const s of [-1, 1]) { box(ctx, -0.42, 0.55, s * 0.74 - 0.01, -0.18, 0.95, s * 0.74 + 0.01); box(ctx, 0.18, 0.55, s * 0.74 - 0.01, 0.42, 0.95, s * 0.74 + 0.01); }
  ctx.color("oklch(0.85 0.02 90)"); box(ctx, -0.36, 0.71, 0.745, -0.24, 0.79, 0.755); box(ctx, 0.24, 0.71, 0.745, 0.36, 0.79, 0.755); // stencil marks
}
function chute(ctx) { // a striped canopy ~7 m across, 6 m up, lines down to the crate's corners
  const R = 3.6, H = 6.2, n = 16;
  for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2; ctx.color(i % 2 ? CANVAS : PANEL); ctx.roughness(0.95);
    for (let r = 0; r < 4; r++) { const p0 = r / 4 * Math.PI / 2, p1 = (r + 1) / 4 * Math.PI / 2, P = (a, p) => [Math.cos(a) * R * Math.cos(p), H + 1.6 * Math.sin(p), Math.sin(a) * R * Math.cos(p)];
      const A = P(a0, p0), B = P(a1, p0), C = P(a1, p1), D = P(a0, p1); ctx.quad(A[0], A[1], A[2], D[0], D[1], D[2], C[0], C[1], C[2], B[0], B[1], B[2]); } }
  ctx.color("oklch(0.8 0.01 90)"); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, cx = (i % 4 < 2 ? 1 : -1) * 0.7, cz = (i < 4 ? 1 : -1) * 0.7, tx = Math.cos(a) * R, tz = Math.sin(a) * R;
    ctx.quad(cx, 1.35, cz, cx + 0.03, 1.35, cz, tx + 0.03, H, tz, tx, H, tz); }
  ctx.doubleSided?.(true);
}
export function geometry(ctx) { const k = ctx.params?.kind ?? "crate"; if (k === "plane") plane(ctx); else if (k === "chute") chute(ctx); else crate(ctx); }
