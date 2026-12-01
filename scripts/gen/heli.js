// ВЕРТОЛЁТ ЭВАКУАЦИИ (CONFLICT ZONE, 2026-12-01): a Mi-8-like transport. params.kind: "body" | "rotor" | "tail". Front is −Z, feet = skid soles.
import { box, cylZ, cylY, blob } from "./shapes.js";
const OLIVE = "oklch(0.42 0.05 125)", DARK = "oklch(0.22 0.02 120)", GLASS = "oklch(0.2 0.03 230)", METAL = "oklch(0.35 0.01 240)", RED = "oklch(0.5 0.17 28)";
const oct = (w, h, cy, n = 10, e = 0.55) => Array.from({ length: n }, (_, k) => { const a = (k + 0.5) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [w * Math.sign(c) * Math.abs(c) ** e, cy + h * Math.sign(s) * Math.abs(s) ** e]; });
function loft(ctx, S) {
  for (let s = 0; s < S.length - 1; s++) { const A = S[s], B = S[s + 1], n = A.pts.length;
    for (let i = 0; i < n; i++) { const a = A.pts[i], b = A.pts[(i + 1) % n], c = B.pts[(i + 1) % n], d = B.pts[i];
      ctx.quad(a[0], a[1], A.z, d[0], d[1], B.z, c[0], c[1], B.z, b[0], b[1], A.z); } }
  for (const [S0, sg] of [[S[0], -1], [S[S.length - 1], 1]]) { const n = S0.pts.length; let cx = 0, cy = 0; for (const p of S0.pts) { cx += p[0] / n; cy += p[1] / n; }
    for (let i = 0; i < n; i++) { const a = S0.pts[i], b = S0.pts[(i + 1) % n]; sg < 0 ? ctx.tri(cx, cy, S0.z, a[0], a[1], S0.z, b[0], b[1], S0.z) : ctx.tri(cx, cy, S0.z, b[0], b[1], S0.z, a[0], a[1], S0.z); } }
}
function body(ctx) {
  const c = (v) => ctx.color(v);
  c(OLIVE); ctx.roughness(0.7); ctx.metalness(0.1);
  // fuselage: blunt glazed nose → boxy cabin → taper into the boom
  loft(ctx, [
    { z: -4.6, pts: oct(0.35, 0.35, 1.55) }, { z: -4.3, pts: oct(0.9, 0.75, 1.5) }, { z: -3.7, pts: oct(1.15, 1.0, 1.65) },
    { z: -2.8, pts: oct(1.25, 1.15, 1.75) }, { z: 2.0, pts: oct(1.25, 1.15, 1.75) }, { z: 3.2, pts: oct(0.75, 0.75, 1.95) }, { z: 3.8, pts: oct(0.4, 0.42, 2.15) },
  ]);
  // engine hump and exhausts
  c(METAL); box(ctx, -0.8, 2.85, -2.6, 0.8, 3.35, 1.6); blob(ctx, 0, 3.35, -0.6, 0.55, 0.35, 1.7, 8, 4, 1);
  c(DARK); cylZ(ctx, -0.95, 2.95, 0.22, -2.2, -1.2, 10); cylZ(ctx, 0.95, 2.95, 0.22, -2.2, -1.2, 10);
  // tail boom, fin, stabilizers
  c(OLIVE); loft(ctx, [{ z: 3.7, pts: oct(0.4, 0.4, 2.15, 8) }, { z: 9.2, pts: oct(0.18, 0.2, 2.55, 8) }]);
  box(ctx, -0.07, 2.4, 8.6, 0.07, 4.1, 9.6); box(ctx, -1.1, 2.45, 7.6, 1.1, 2.55, 8.2);
  // cockpit glazing, cabin windows (round, five a side), side door outline
  c(GLASS); ctx.roughness(0.1); ctx.metalness(0.3);
  box(ctx, -0.82, 1.55, -4.42, 0.82, 2.25, -4.2); box(ctx, -1.17, 1.6, -3.8, -1.05, 2.3, -2.9); box(ctx, 1.05, 1.6, -3.8, 1.17, 2.3, -2.9);
  for (let i = 0; i < 5; i++) { const z = -1.6 + i * 0.75; box(ctx, -1.28, 1.9, z, -1.22, 2.25, z + 0.35); box(ctx, 1.22, 1.9, z, 1.28, 2.25, z + 0.35); }
  ctx.roughness(0.7); ctx.metalness(0.1);
  c(DARK); box(ctx, 1.24, 0.75, -2.6, 1.29, 2.45, -1.75); // open door's dark gap: where you climb in
  // red star roundel and tail number band
  c(RED); box(ctx, -1.29, 1.6, 1.0, -1.25, 2.1, 1.5); box(ctx, 1.25, 1.6, 1.0, 1.29, 2.1, 1.5); box(ctx, -0.09, 3.6, 9.1, 0.09, 3.9, 9.5);
  // landing gear: two skids on struts
  c(METAL); for (const x of [-1.25, 1.25]) { cylZ(ctx, x, 0.08, 0.07, -3.6, 2.6, 8); for (const z of [-2.6, 1.6]) box(ctx, x - 0.05, 0.08, z - 0.05, x + 0.05, 0.75, z + 0.05); }
  // rotor mast
  c(DARK); cylY(ctx, 0, -0.6, 0.18, 3.3, 3.8, 10);
}
function rotor(ctx) { // five blades around a hub, feet at the hub
  ctx.color(DARK); ctx.roughness(0.6); cylY(ctx, 0, 0, 0.32, 0, 0.25, 12);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), w = 0.22;
    const P = (r, o) => [c * r - s * o, s * r + c * o];
    const [ax, az] = P(0.3, -w), [bx, bz] = P(0.3, w), [cx, cz] = P(10.5, w), [dx, dz] = P(10.5, -w);
    ctx.quad(ax, 0.16, az, bx, 0.16, bz, cx, 0.12, cz, dx, 0.12, dz); ctx.quad(dx, 0.1, dz, cx, 0.1, cz, bx, 0.14, bz, ax, 0.14, az); }
}
function tail(ctx) { ctx.color(DARK); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; ctx.quad(0, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0, Math.cos(a) * 1.6 - Math.sin(a) * 0.1, Math.sin(a) * 1.6 + Math.cos(a) * 0.1, 0.02, Math.cos(a) * 1.6 + Math.sin(a) * 0.1, Math.sin(a) * 1.6 - Math.cos(a) * 0.1, 0.02, -Math.cos(a) * 0.1, -Math.sin(a) * 0.1); } }
export function geometry(ctx) { const k = ctx.params?.kind ?? "body"; if (k === "rotor") rotor(ctx); else if (k === "tail") { tail(ctx); ctx.doubleSided?.(true); } else body(ctx); }
