// НУСА: ШАХТА «НУСА-2», the mine head on the surface pad (-390, -10), and the cage that rides its shaft (creator 2026-12-07).
// params.kind "head": a riveted steel headframe 18 m tall over a concrete collar, two sheave wheels, the back strut to the winding house,
//   the winding house (corrugated, 9×6×5.5) with its cables, the cage enclosure (gate +X) under the frame.
// params.kind "cage": the lift cage alone (2.6×2.6×3.2, open toward +X): the one at the station below and at the cavern mouth.
import { box } from "./nusa-mine.js";
const RUST = "cdn/texture-rusted-metal-sheet.png", CONC = "cdn/texture-weathered-concrete-slab-wall-stains.png", CORR = "cdn/texture-corrugated-galvanized-steel-sheet-weathered.png";
const STEEL = "oklch(0.36 0.02 40)", DARK = "oklch(0.2 0.01 250)";
function beam(ctx, a, b, r) { // a square steel member from a to b
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), t = d.map((v) => v / L), ref = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let s = [t[1] * ref[2] - t[2] * ref[1], t[2] * ref[0] - t[0] * ref[2], t[0] * ref[1] - t[1] * ref[0]]; const sl = Math.hypot(...s); s = s.map((v) => v / sl * r);
  const u = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]];
  const c = (p, i, j) => [p[0] + s[0] * i + u[0] * j, p[1] + s[1] * i + u[1] * j, p[2] + s[2] * i + u[2] * j];
  const k = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let q = 0; q < 4; q++) { const [i0, j0] = k[q], [i1, j1] = k[(q + 1) % 4]; ctx.quad(...c(a, i0, j0), ...c(a, i1, j1), ...c(b, i1, j1), ...c(b, i0, j0)); }
}
function wheel(ctx, cx, cy, cz, R, n) { // a sheave in the XY plane: rim ring and spokes
  for (let k = 0; k < n; k++) { const a0 = k / n * 6.283, a1 = (k + 1) / n * 6.283; beam(ctx, [cx + Math.cos(a0) * R, cy + Math.sin(a0) * R, cz], [cx + Math.cos(a1) * R, cy + Math.sin(a1) * R, cz], 0.09); }
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; beam(ctx, [cx, cy, cz], [cx + Math.cos(a) * R, cy + Math.sin(a) * R, cz], 0.04); }
}
export function cage(ctx, lod, ox = 0, oz = 0, rope = 1.5) {
  const w = 1.3, H = 3.2; ctx.albedo(RUST); ctx.color(STEEL);
  box(ctx, ox - w, 0, oz - w, ox + w, 0.12, oz + w); box(ctx, ox - w, H, oz - w, ox + w, H + 0.15, oz + w); // deck, roof
  for (const [x, z] of [[-w, -w], [w, -w], [w, w], [-w, w]]) box(ctx, ox + x - 0.06, 0, oz + z - 0.06, ox + x + 0.06, H, oz + z + 0.06);
  const bars = lod <= 1 ? 9 : lod <= 2 ? 5 : 0; ctx.albedo(null); ctx.color(DARK);
  for (let i = 1; i < bars; i++) { const f = -w + 2 * w * i / bars; box(ctx, ox + f - 0.015, 0, oz - w - 0.015, ox + f + 0.015, H, oz - w + 0.015); box(ctx, ox + f - 0.015, 0, oz + w - 0.015, ox + f + 0.015, H, oz + w + 0.015); box(ctx, ox - w - 0.015, 0, oz + f - 0.015, ox - w + 0.015, H, oz + f + 0.015); }
  for (const y of [1.1, 2.2]) { box(ctx, ox - w, y, oz - w - 0.03, ox + w, y + 0.05, oz - w + 0.03); box(ctx, ox - w, y, oz + w - 0.03, ox + w, y + 0.05, oz + w + 0.03); box(ctx, ox - w - 0.03, y, oz - w, ox - w + 0.03, y + 0.05, oz + w); }
  ctx.emissive("oklch(0.85 0.12 75)"); ctx.color("#fff1cc"); box(ctx, ox - 0.15, H - 0.12, oz - 0.15, ox + 0.15, H, oz + 0.15); ctx.emissive(null);
  ctx.color("oklch(0.15 0.005 250)"); box(ctx, ox - 0.03, H + 0.15, oz - 0.03, ox + 0.03, H + 0.15 + rope, oz + 0.03); // the hoist rope up to its sheave
}
function head(ctx, lod) {
  const fine = lod <= 1, mid = lod <= 2;
  // the concrete collar round the shaft
  ctx.albedo(CONC); ctx.color("oklch(0.6 0.01 80)"); box(ctx, -3.6, -0.6, -3.6, 3.6, 0.35, 3.6);
  cage(ctx, lod, 0, 0, 16 + 2.1 - 1.7 - 3.35);
  // the headframe: four legs tapering to a sheave deck at 16 m, braces in X every 4 m
  ctx.albedo(RUST); ctx.color(STEEL);
  const B = 3.2, T = 1.5, Y = 16, leg = (sx, sz, y) => [sx * (B + (T - B) * y / Y), y, sz * (B + (T - B) * y / Y)];
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) beam(ctx, leg(sx, sz, 0.35), leg(sx, sz, Y), 0.2);
  if (lod <= 3) for (let y = 0.35; y < Y - 1; y += 4) { const y2 = Math.min(Y, y + 4);
    for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) {
      beam(ctx, leg(...a, y2), leg(...b, y2), 0.1); if (mid) { beam(ctx, leg(...a, y), leg(...b, y2), 0.06); beam(ctx, leg(...b, y), leg(...a, y2), 0.06); } } }
  box(ctx, -2.2, Y, -2.2, 2.2, Y + 0.3, 2.2); // the deck
  if (mid) { for (const x of [-2.2, 2.2]) box(ctx, x - 0.04, Y + 0.3, -2.2, x + 0.04, Y + 1.3, 2.2); for (const z of [-2.2, 2.2]) box(ctx, -2.2, Y + 1.2, z - 0.04, 2.2, Y + 1.3, z + 0.04); }
  // two sheaves on the deck, their ropes: one down the shaft, one back to the winding drum
  ctx.color("oklch(0.3 0.02 30)"); for (const z of [-0.8, 0.8]) { wheel(ctx, 0, Y + 2.1, z, 1.7, lod <= 2 ? 18 : 8); beam(ctx, [0, Y + 2.1, z - 0.3], [0, Y + 2.1, z + 0.3], 0.12); }
  // the back strut down to the winding house
  ctx.color(STEEL); beam(ctx, [-1.6, Y - 1, -1.5], [-11, 0.3, -1.5], 0.22); beam(ctx, [-1.6, Y - 1, 1.5], [-11, 0.3, 1.5], 0.22);
  if (mid) for (let f = 0.2; f < 0.95; f += 0.25) { const x = -1.6 + (-11 + 1.6) * f, y = Y - 1 + (0.3 - Y + 1) * f; beam(ctx, [x, y, -1.5], [x, y, 1.5], 0.07); }
  ctx.albedo(null); ctx.color("oklch(0.15 0.005 250)"); for (const z of [-0.8, 0.8]) beam(ctx, [-1.7, Y + 2.1, z], [-12, 4.6, z * 0.5], 0.025);
  // the winding house
  ctx.albedo(CONC); ctx.color("oklch(0.55 0.01 80)"); box(ctx, -19.5, -0.4, -3.6, -10.5, 0.3, 3.6);
  ctx.albedo(CORR); ctx.color("oklch(0.6 0.015 220)"); const hx0 = -19, hx1 = -11;
  box(ctx, hx0, 0.3, -3, hx1, 5, -2.85); box(ctx, hx0, 0.3, 2.85, hx1, 5, 3); box(ctx, hx0, 0.3, -3, hx0 + 0.15, 5, 3);
  box(ctx, hx1 - 0.15, 0.3, -3, hx1, 5, -0.9); box(ctx, hx1 - 0.15, 0.3, 0.9, hx1, 5, 3); box(ctx, hx1 - 0.15, 3.0, -0.9, hx1, 5, 0.9);
  ctx.albedo(RUST); ctx.color("oklch(0.4 0.03 40)"); // pitched roof
  ctx.quad(hx0 - 0.4, 5, -3.4, hx1 + 0.4, 5, -3.4, hx1 + 0.4, 6.2, 0, hx0 - 0.4, 6.2, 0); ctx.quad(hx0 - 0.4, 6.2, 0, hx1 + 0.4, 6.2, 0, hx1 + 0.4, 5, 3.4, hx0 - 0.4, 5, 3.4);
  ctx.quad(hx0, 5, -3, hx0, 6.2, 0, hx0, 5, 3, hx0, 5, 3); ctx.quad(hx1, 5, -3, hx1, 5, 3, hx1, 6.2, 0, hx1, 6.2, 0);
  if (mid) { ctx.color("oklch(0.25 0.02 30)"); box(ctx, -17, 0.3, -1.6, -13.5, 2.2, 1.6); // the drum housing
    ctx.albedo(null); ctx.emissive("oklch(0.8 0.12 75)"); ctx.color("#ffe8b8"); box(ctx, hx1 + 0.05, 3.2, -0.2, hx1 + 0.25, 3.35, 0.2); ctx.emissive(null); }
  if (fine) { ctx.albedo(null); ctx.color("oklch(0.78 0.15 90)"); box(ctx, 1.45, 0.35, -1.5, 1.5, 0.55, 1.5); ctx.color(DARK); for (let z = -1.4; z < 1.5; z += 0.4) box(ctx, 1.44, 0.35, z, 1.51, 0.55, z + 0.2); }
  ctx.albedo(null);
}
function cart(ctx, lod) { // a rusted ore tub on its bogie, rails at ±0.76
  ctx.albedo(RUST); ctx.color("oklch(0.42 0.05 45)");
  const q = (a, b, c, d) => ctx.quad(...a, ...b, ...c, ...d), x0 = -0.75, x1 = 0.75, z0 = -1, z1 = 1, y0 = 0.55, y1 = 1.45, f = 0.12; // flared walls
  q([x0, y0, z0], [x1, y0, z0], [x1 + f, y1, z0 - f], [x0 - f, y1, z0 - f]); q([x1, y0, z1], [x0, y0, z1], [x0 - f, y1, z1 + f], [x1 + f, y1, z1 + f]);
  q([x0, y0, z1], [x0, y0, z0], [x0 - f, y1, z0 - f], [x0 - f, y1, z1 + f]); q([x1, y0, z0], [x1, y0, z1], [x1 + f, y1, z1 + f], [x1 + f, y1, z0 - f]);
  box(ctx, x0, 0.45, z0, x1, 0.55, z1);
  if (lod <= 2) { ctx.color("oklch(0.3 0.03 45)"); for (const z of [-1.03, 1.03]) box(ctx, x0 - 0.14, 1.38, z - 0.04, x1 + 0.14, 1.5, z + 0.04); box(ctx, -0.12, 0.4, 1.0, 0.12, 0.6, 1.35); }
  ctx.albedo(null); ctx.color("oklch(0.18 0.01 250)"); const n = lod <= 2 ? 10 : 5;
  for (const x of [-0.76, 0.76]) for (const z of [-0.6, 0.6]) for (let k = 0; k < n; k++) { const a0 = k / n * 6.283, a1 = (k + 1) / n * 6.283, r = 0.2;
    q([x - 0.05, 0.52 + Math.sin(a0) * r, z + Math.cos(a0) * r], [x - 0.05, 0.52 + Math.sin(a1) * r, z + Math.cos(a1) * r], [x + 0.05, 0.52 + Math.sin(a1) * r, z + Math.cos(a1) * r], [x + 0.05, 0.52 + Math.sin(a0) * r, z + Math.cos(a0) * r]); }
  if (lod <= 2) { ctx.color("oklch(0.3 0.01 60)"); for (let i = 0; i < 6; i++) box(ctx, -0.6 + (i % 3) * 0.4, 1.3, -0.8 + Math.floor(i / 3) * 0.9, -0.3 + (i % 3) * 0.4, 1.55, -0.2 + Math.floor(i / 3) * 0.9); }
}
export function geometry(ctx) { const P = ctx.params ?? {}, lod = ctx.lod ?? 1; if (P.kind === "cage") { cage(ctx, lod); ctx.albedo(null); return; } if (P.kind === "cart") { cart(ctx, lod); ctx.albedo(null); return; } head(ctx, lod); }
export function collider(ctx) {
  const P = ctx.params ?? {}, b = (x0, y0, z0, x1, y1, z1) => ({ kind: "box", width: x1 - x0, height: y1 - y0, depth: z1 - z0, center: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] });
  const cg = [b(-1.4, 0, -1.4, 1.4, 0.12, 1.4), b(-1.4, 0, -1.4, 1.4, 3.3, -1.25), b(-1.4, 0, 1.25, 1.4, 3.3, 1.4), b(-1.4, 0, -1.4, -1.25, 3.3, 1.4), b(-1.4, 3.2, -1.4, 1.4, 3.35, 1.4)];
  if (P.kind === "cage") return cg;
  if (P.kind === "cart") return [b(-0.9, 0.3, -1.1, 0.9, 1.5, 1.1)];
  return [b(-3.6, -0.6, -3.6, 3.6, 0.35, 3.6), ...cg.map((c) => ({ ...c, center: [c.center[0], c.center[1] + 0.35, c.center[2]] })),
    ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => b(sx * 3.2 - 0.25, 0, sz * 3.2 - 0.25, sx * 3.2 + 0.25, 4, sz * 3.2 + 0.25)),
    b(-19.5, -0.4, -3.6, -10.5, 0.3, 3.6), b(-19, 0.3, -3, -11, 5, -2.85), b(-19, 0.3, 2.85, -11, 5, 3), b(-19, 0.3, -3, -18.85, 5, 3), b(-11.15, 0.3, -3, -11, 5, -0.9), b(-11.15, 0.3, 0.9, -11, 5, 3), b(-19.4, 5, -3.4, -10.6, 6.2, 3.4)];
}
