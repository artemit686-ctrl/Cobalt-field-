// ПОСЁЛОК НЕРПА, the plant, the shore and the cape. params.kind:
// hall   : рыбокомбинат processing hall 36×18 brick, floor 0.3; conveyors z −3.6..−2.4 / 1.4..2.6 x −14..8; mezzanine x −2..17.6 z 4.5..8.6 at 3.6 (stair x −6.6..−2 z 6.5..7.7); office x 10..17.6
// cold   : холодильник 16×12, floor 1.2, loading dock z −6..−8.6 (steps east x 8..9.7), racks at x ±(6.8..7.6), back door + steps
// chimney: brick stack, 24 m
// lighthouse: маяк 4.4 square, floors 0.3 / 3.4 (stair x −1.95..−1.05 along z), lantern at 13
// trawler: beached СРТ along z (bow −z), deck 3.2, wheelhouse x −2..2 z 2..6.5, gangway stair on +x at z −1..0.2
// jetty  : pier along +z, params.L, deck top 0.9 over its feet
// bridge : wood-and-steel bridge along x, params.L, deck top 0.3 over its feet
import { box, cylY, cylZ, blob, painter, wall, wbox, roof, stairs, windows, win, hex, h01 } from "./nerpa-kit.js";

function hall(ctx, p, solid) {
  const P = painter(ctx, solid), F = 0.3, H = 7.5, R = 10.5, t = 0.4, X = 18, Z = 9, e = t / 2;
  P.mat("conc"); box(ctx, -X - 0.3, -0.9, -Z - 0.3, X + 0.3, F - 0.02, Z + 0.3);
  if (!solid) { P.col("oklch(0.48 0.01 80)", 0, 0.85); box(ctx, -X + e, F - 0.02, -Z + e, X - e, F, Z - e); }
  const hw = (a) => win(a - 1, a + 1, 3.9, 6.7, { broken: true, frame: "oklch(0.35 0.02 60)" });
  const front = [{ a0: -3, a1: 3, y0: F, y1: F + 4.6 }, { a0: 10, a1: 11.2, y0: F, y1: F + 2.2 }], back = [{ a0: -15, a1: -13.8, y0: F, y1: F + 2.2 }];
  for (const a of [-15, -12, -9, -6, 6, 9, 12, 15]) front.push(hw(a));
  for (const a of [-11, -8, -5, -2, 1, 4, 7, 10, 13, 16]) back.push(hw(a));
  const east = [{ a0: -1, a1: 1, y0: F, y1: F + 3 }, hw(-5.5), hw(5.5)], west = [hw(-5.5), hw(0), hw(5.5)];
  const gable = (a) => H + (R - 0.3 - H) * Math.max(0, 1 - Math.abs(a) / (Z + 0.6));
  P.mat("brick");
  wall(ctx, "x", -Z, -X - e, X + e, F, H, front, t); wall(ctx, "x", Z, -X - e, X + e, F, H, back, t);
  wall(ctx, "z", X, -Z + e, Z - e, F, R, east, t, gable, 0.5); wall(ctx, "z", -X, -Z + e, Z - e, F, R, west, t, gable, 0.5);
  windows(ctx, P, "x", -Z, -1, front, t, false, 11); windows(ctx, P, "x", Z, 1, back, t, false, 31);
  windows(ctx, P, "z", X, 1, east, t, false, 51); windows(ctx, P, "z", -X, -1, west, t, false, 61);
  if (P.mid) { P.mat("brick"); for (let a = -X; a <= X; a += 4.5) for (const z of [-Z - e, Z + e]) box(ctx, a - 0.3, F, z - 0.15 * Math.sign(-z) - 0.08, a + 0.3, H + 0.2, z + 0.08); P.col("oklch(0.62 0.01 80)"); box(ctx, -X - e - 0.1, 0, -Z - e - 0.1, X + e + 0.1, 1.0, -Z - e); box(ctx, -X - e - 0.1, 0, Z + e, X + e + 0.1, 1.0, Z + e + 0.1); }
  // roof: rusty sheets on steel trusses, a ventilation ridge
  P.mat("rust"); roof(ctx, "x", -X - 0.6, X + 0.6, 0, Z + 0.6, H - 0.15, R, 0.12);
  if (!solid) { P.mat("rust"); box(ctx, -12, R - 0.1, -0.9, 12, R + 0.9, 0.9); P.col("oklch(0.3 0.03 40)", 0.6, 0.5); for (let x = -15; x <= 15; x += 6) { box(ctx, x - 0.12, H - 0.4, -Z, x + 0.12, H - 0.15, Z); box(ctx, x - 0.08, H - 0.15, -0.1, x + 0.08, R - 0.2, 0.1); } }
  // gate leaf slid half across, a gate apron
  if (!solid) { P.col("oklch(0.4 0.05 140)", 0.5, 0.6); box(ctx, 3.0, F, -Z - e - 0.2, 6.4, F + 4.7, -Z - e - 0.12); }
  P.mat("conc"); box(ctx, -3.5, -0.3, -Z - 2.2, 3.5, F, -Z - e);
  // conveyors: legs, belt, side rails, rollers; cover at waist height
  for (const [z0, z1] of [[-3.6, -2.4], [1.4, 2.6]]) {
    if (solid) { box(ctx, -14, F, z0, 8, F + 1.05, z1); continue; }
    P.col("oklch(0.55 0.01 250)", 0.7, 0.4);
    for (let x = -14; x <= 8; x += 2.2) { box(ctx, x, F, z0 + 0.05, x + 0.08, F + 0.85, z0 + 0.13); box(ctx, x, F, z1 - 0.13, x + 0.08, F + 0.85, z1 - 0.05); }
    box(ctx, -14, F + 0.85, z0, 8, F + 1.05, z0 + 0.08); box(ctx, -14, F + 0.85, z1 - 0.08, 8, F + 1.05, z1);
    P.col("oklch(0.2 0.01 250)", 0.1, 0.7); box(ctx, -14, F + 0.9, z0 + 0.08, 8, F + 0.95, z1 - 0.08);
    if (P.fine) { P.col("oklch(0.6 0.01 250)", 0.8, 0.3); cylZ(ctx, -14, F + 0.92, 0.1, z0, z1, 8); cylZ(ctx, 8, F + 0.92, 0.1, z0, z1, 8); P.col("oklch(0.5 0.1 230)", 0, 0.5); for (let x = -12; x < 8; x += 3.7) box(ctx, x, F + 0.95, z0 + 0.25, x + 0.6, F + 1.25, z1 - 0.25); }
  }
  // gutting tables and tubs along the front
  P.col("oklch(0.6 0.01 250)", 0.7, 0.35); for (const x of [-13, -9, -5]) box(ctx, x, F, -7.2, x + 2.6, F + 0.9, -6.3);
  if (!solid) { P.col("oklch(0.45 0.12 245)", 0, 0.5); for (const x of [-15.5, 1.5, 3.2]) cylY(ctx, x, -7.4, 0.5, F, F + 0.7, 10); }
  // mezzanine on posts, its stair, rail; the office on it
  P.col("oklch(0.35 0.02 60)", 0.6, 0.6); box(ctx, -2, 3.4, 4.5, X - e, 3.6, Z - e);
  for (let x = -2; x <= 16; x += 4.5) box(ctx, x, F, 4.45, x + 0.2, 3.4, 4.65);
  stairs(ctx, "x", -6.6, 1, 6.5, 7.7, F, 3.6, 0.27);
  P.col("oklch(0.55 0.15 70)", 0.5, 0.5); box(ctx, -2, 3.6, 4.45, 10, 4.6, 4.52); box(ctx, -6.6, 3.6, 6.42, -2, 4.6, 6.48);
  P.col("oklch(0.75 0.02 90)", 0, 0.9); wall(ctx, "z", 10, 4.6, Z - e, 3.6, H - 0.3, [{ a0: 5.0, a1: 6.1, y0: 3.6, y1: 5.7 }], 0.12);
  wall(ctx, "x", 4.55, 10, X - e, 3.6, H - 0.3, [win(12, 14.5, 4.6, 5.8)], 0.12); windows(ctx, P, "x", 4.55, -1, [win(12, 14.5, 4.6, 5.8)], 0.12, false, 7);
  P.col("oklch(0.4 0.05 55)", 0, 0.7); box(ctx, 14.6, 3.6, 7.6, 17.2, 4.38, 8.5); box(ctx, 10.3, 3.6, 7.9, 11.0, 5.4, 8.6);
  // ground-floor stack of pallets under the mezzanine
  P.mat("plank"); box(ctx, 6, F, 6.2, 8.4, F + 1.1, 8.4); box(ctx, 12, F, 6.0, 14.4, F + 0.6, 8.4);
}
function cold(ctx, p, solid) {
  const P = painter(ctx, solid), F = 1.2, H = 5.4, t = 0.3, X = 8, Z = 6, e = t / 2;
  P.mat("conc"); box(ctx, -X - e, -0.8, -Z - e, X + e, F, Z + e); box(ctx, -X - e, -0.8, -8.6, X + e, F, -Z - e);
  const front = [{ a0: -5, a1: -3, y0: F, y1: F + 2.5 }, { a0: 2, a1: 4, y0: F, y1: F + 2.5 }], back = [{ a0: -1, a1: 0.2, y0: F, y1: F + 2.2 }];
  P.mat("conc"); wall(ctx, "x", -Z, -X - e, X + e, F, H, front, t); wall(ctx, "x", Z, -X - e, X + e, F, H, back, t);
  wall(ctx, "z", -X, -Z + e, Z - e, F, H, [], t); wall(ctx, "z", X, -Z + e, Z - e, F, H, [], t);
  if (P.mid) { P.col("oklch(0.5 0.01 80)"); for (let a = -X + 2; a < X; a += 2.66) for (const z of [-Z - e - 0.03, Z + e + 0.03]) box(ctx, a - 0.03, F, z - 0.02, a + 0.03, H, z + 0.02); P.col("oklch(0.88 0.02 230)", 0, 0.6); box(ctx, -X + e, F, -Z + e, X - e, H - 0.3, -Z + e + 0.01); }
  P.mat("conc"); box(ctx, -X - 0.4, H, -Z - 0.4, X + 0.4, H + 0.3, Z + 0.4);
  stairs(ctx, "x", 9.68, -1, -8.5, -6.6, 0, F, 0.28, -0.4); stairs(ctx, "z", 7.83, -1, -1.2, 0.4, 0, F, 0.28, -0.4);
  if (!solid) { // insulated door leaves slid aside, rubber dock bumpers, canopy, compressor on the roof
    P.col("oklch(0.85 0.01 90)", 0.2, 0.6); box(ctx, -7.2, F, -6.35, -5.1, F + 2.6, -6.2); box(ctx, 4.1, F, -6.35, 6.2, F + 2.6, -6.2);
    P.col("oklch(0.15 0.01 60)"); for (const x of [-6, -1, 5]) box(ctx, x, F - 0.6, -8.75, x + 0.35, F - 0.1, -8.6);
    P.mat("rust"); box(ctx, -X, H - 0.7, -9.2, X, H - 0.6, -Z - e);
    P.col("oklch(0.5 0.01 230)", 0.6, 0.5); box(ctx, 2, H + 0.3, 1, 5.5, H + 1.6, 3.4); P.col("oklch(0.25 0.01 230)"); cylZ(ctx, 3.75, H + 1.0, 0.5, 0.9, 0.95, 12);
  }
  P.col("oklch(0.5 0.02 240)", 0.6, 0.5); // racks: uprights and shelves
  for (const [x0, x1] of [[-7.6, -6.8], [6.8, 7.6]]) { if (solid) { box(ctx, x0, F, -4, x1, F + 2.6, 4); continue; } for (let z = -4; z <= 4; z += 2) box(ctx, x0, F, z - 0.04, x1, F + 2.6, z + 0.04); for (const y of [0.3, 1.1, 1.9, 2.55]) box(ctx, x0, F + y, -4, x1, F + y + 0.05, 4); P.col("oklch(0.75 0.03 80)"); for (let z = -3.6; z < 4; z += 1.3) box(ctx, x0 + 0.1, F + 1.15, z, x1 - 0.1, F + 1.5, z + 0.8); P.col("oklch(0.5 0.02 240)", 0.6, 0.5); }
  P.col("oklch(0.8 0.01 90)", 0, 0.7); wall(ctx, "z", 0, -Z + e, Z - e, F, H, [{ a0: 1, a1: 2.2, y0: F, y1: F + 2.2 }, { a0: -4.4, a1: -3.2, y0: F, y1: F + 2.2 }], 0.2);
}
function chimney(ctx, p, solid) {
  const P = painter(ctx, solid);
  P.mat("brick"); box(ctx, -1.8, 0, -1.8, 1.8, 2, 1.8);
  if (solid) { box(ctx, -1.3, 2, -1.3, 1.3, 24, 1.3); return; }
  const N = 6; for (let i = 0; i < N; i++) { const r0 = 1.5 - i * 0.1, r1 = 1.5 - (i + 1) * 0.1; for (let s = 0; s < 12; s++) { const a = s / 12 * 6.283, b = (s + 1) / 12 * 6.283, y0 = 2 + i * 22 / N, y1 = 2 + (i + 1) * 22 / N; ctx.quad(Math.cos(a) * r0, y0, Math.sin(a) * r0, Math.cos(a) * r1, y1, Math.sin(a) * r1, Math.cos(b) * r1, y1, Math.sin(b) * r1, Math.cos(b) * r0, y0, Math.sin(b) * r0); } }
  P.col("oklch(0.25 0.02 40)", 0.5, 0.6); for (const y of [8, 14, 20, 23.5]) { const r = 1.5 - (y - 2) / 22 * 0.6 + 0.06; cylY(ctx, 0, 0, r, y, y + 0.25, 12); }
  P.col("oklch(0.15 0.01 40)"); cylY(ctx, 0, 0, 0.75, 24, 24.05, 12);
}
function lighthouse(ctx, p, solid) {
  const P = painter(ctx, solid), F = 0.3, F2 = 3.4, H = 13, X = 2.2, t = 0.3, e = t / 2;
  P.mat("conc"); box(ctx, -X - 0.4, -1, -X - 0.4, X + 0.4, F, X + 0.4);
  const front = [{ a0: -0.5, a1: 0.5, y0: F, y1: F + 2.1 }], side = [win(-0.3, 0.3, 5.5, 6.6), win(-0.3, 0.3, 9, 10.1)];
  P.mat("plaster"); wall(ctx, "x", -X, -X - e, X + e, F, H, [...front, win(-0.3, 0.3, 7.2, 8.3)], t); wall(ctx, "x", X, -X - e, X + e, F, H, side, t);
  wall(ctx, "z", -X, -X + e, X - e, F, H, [win(-0.3, 0.3, 2.0, 2.8), ...side], t); wall(ctx, "z", X, -X + e, X - e, F, H, side, t);
  windows(ctx, P, "x", -X, -1, [win(-0.3, 0.3, 7.2, 8.3)], t, false, 2);
  if (P.mid) { P.col("oklch(0.5 0.17 28)", 0, 0.7); for (const y of [4.2, 10.5]) box(ctx, -X - e - 0.02, y, -X - e - 0.02, X + e + 0.02, y + 1.4, X + e + 0.02); }
  P.mat("conc"); box(ctx, -X + e, F2 - 0.2, -X + e, -0.95, F2, X - e); box(ctx, -0.95, F2 - 0.2, -X + e, X - e, F2, X - e);
  box(ctx, -X + e, F2 - 0.2, -X + e, -0.95, F2, -1.8);
  P.mat("grey"); stairs(ctx, "z", -1.75, 1, -1.95, -1.05, F, F2, 0.22);
  P.col("oklch(0.25 0.02 250)", 0.6, 0.5); box(ctx, -1.0, F2, -1.75, -0.95, F2 + 1, 1.85);
  if (!solid) for (let y = F2; y < H - 0.5; y += 0.3) box(ctx, 1.6, y, 1.6, 1.9, y + 0.04, 1.65); // ladder rungs up the shaft
  P.mat("conc"); box(ctx, -X - 0.6, H, -X - 0.6, X + 0.6, H + 0.25, X + 0.6);
  if (solid) return;
  P.col("oklch(0.3 0.02 250)", 0.6, 0.5);
  for (const s of [-1, 1]) { box(ctx, -X - 0.6, H + 1.0, s * (X + 0.6) - 0.03, X + 0.6, H + 1.05, s * (X + 0.6) + 0.03); box(ctx, s * (X + 0.6) - 0.03, H + 1.0, -X - 0.6, s * (X + 0.6) + 0.03, H + 1.05, X + 0.6); for (let a = -X; a <= X; a += 1.1) { box(ctx, a, H + 0.25, s * (X + 0.6) - 0.02, a + 0.04, H + 1.0, s * (X + 0.6) + 0.02); box(ctx, s * (X + 0.6) - 0.02, H + 0.25, a, s * (X + 0.6) + 0.02, H + 1.0, a + 0.04); } }
  P.col("oklch(0.7 0.05 90 / 0.55)", 0.3, 0.1); cylY(ctx, 0, 0, 1.2, H + 0.25, H + 2.2, 8);
  P.col("oklch(0.95 0.12 90)", 0, 0.3); blob(ctx, 0, H + 1.2, 0, 0.45, 0.5, 0.45, 8, 5);
  P.col("oklch(0.42 0.14 28)", 0.4, 0.5); blob(ctx, 0, H + 2.2, 0, 1.35, 0.9, 1.35, 8, 4, 0.5); cylY(ctx, 0, 0, 0.08, H + 2.9, H + 3.6, 6);
}
function trawler(ctx, p, solid) {
  const P = painter(ctx, solid), D = 3.2, L = 13, B = 3.6;
  const half = (z) => { const u = z / L; return B * (u < 0 ? Math.pow(Math.max(0, 1 - Math.pow(-u, 2.4)), 0.55) : Math.pow(Math.max(0, 1 - Math.pow(u, 6)), 0.4) * 0.97); };
  if (solid) {
    for (let z = -L; z < L; z += 2) { const w = Math.max(0.6, Math.min(half(z), half(z + 2))); box(ctx, -w, 0, z, w, D, z + 2); }
    box(ctx, -2, D, 2, 2, D + 2.4, 2.15); box(ctx, -2, D, 6.35, 2, D + 2.4, 6.5); box(ctx, -2.15, D, 2, -2, D + 2.4, 6.5); box(ctx, 2, D, 2, 2.15, D + 2.4, 2.6); box(ctx, 2, D, 3.7, 2.15, D + 2.4, 6.5);
    box(ctx, -2.15, D + 2.4, 2, 2.15, D + 2.6, 6.5);
    stairs(ctx, "x", 8.7, -1, -1.0, 0.2, 0, D, 0.3, 0);
    for (const s of [-1, 1]) for (let z = -L + 1; z < L - 1; z += 2) { if (s > 0 && z > -3 && z < 1) continue; const w = half(z + 1); box(ctx, s * w - 0.1, D, z, s * w + 0.1, D + 1.0, z + 2); }
    return;
  }
  const N = 20, keelY = -0.3;
  for (let i = 0; i < N; i++) {
    const z0 = -L + (2 * L * i) / N, z1 = z0 + (2 * L) / N, w0 = half(z0), w1 = half(z1), sh0 = Math.pow(Math.max(0, -z0 / L), 2) * 1.2, sh1 = Math.pow(Math.max(0, -z1 / L), 2) * 1.2;
    for (const s of [-1, 1]) {
      P.col("oklch(0.3 0.04 30)", 0.4, 0.75); ctx.quad(s * w0, D + 0.9 + sh0, z0, s * w1, D + 0.9 + sh1, z1, s * w1, 1.6, z1, s * w0, 1.6, z0);
      P.col("oklch(0.38 0.11 30)", 0.4, 0.75); ctx.quad(s * w0, 1.6, z0, s * w1, 1.6, z1, s * w1 * 0.4, keelY, z1, s * w0 * 0.4, keelY, z0);
      if (P.mid) { P.col("oklch(0.85 0.01 90)", 0.2, 0.6); ctx.quad(s * (w0 + 0.01), D + 0.9 + sh0, z0, s * (w1 + 0.01), D + 0.9 + sh1, z1, s * (w1 + 0.01), D + 0.65 + sh1, z1, s * (w0 + 0.01), D + 0.65 + sh0, z0); }
    }
    P.col("oklch(0.32 0.02 60)", 0.3, 0.85); box(ctx, -Math.min(w0, w1) + 0.1, D - 0.1, z0, Math.min(w0, w1) - 0.1, D, z1);
  }
  P.col("oklch(0.85 0.01 90)", 0.2, 0.7); // wheelhouse
  wall(ctx, "x", 2.07, -2.15, 2.15, D, D + 2.4, [{ a0: -0.4, a1: 0.5, y0: D, y1: D + 2.0 }, win(-1.8, -0.7, D + 1.2, D + 2.0, { broken: true }), win(0.8, 1.9, D + 1.2, D + 2.0, { broken: true })], 0.15);
  wall(ctx, "x", 6.42, -2.15, 2.15, D, D + 2.4, [win(-1, 1, D + 1.2, D + 2.0)], 0.15); wall(ctx, "z", -2.07, 2, 6.5, D, D + 2.4, [win(3.2, 5.2, D + 1.2, D + 2.0)], 0.15);
  wall(ctx, "z", 2.07, 2, 6.5, D, D + 2.4, [{ a0: 2.6, a1: 3.7, y0: D, y1: D + 2.0 }, win(4.2, 5.8, D + 1.2, D + 2.0)], 0.15);
  windows(ctx, P, "x", 2.07, -1, [win(-1.8, -0.7, D + 1.2, D + 2.0, { broken: true }), win(0.8, 1.9, D + 1.2, D + 2.0, { broken: true })], 0.15, false, 3);
  P.mat("rust"); box(ctx, -2.3, D + 2.4, 1.8, 2.3, D + 2.6, 6.7);
  P.col("oklch(0.3 0.02 60)", 0.3, 0.7); box(ctx, -1.2, D, 5.6, 1.2, D + 1.1, 6.2); P.col("oklch(0.6 0.05 70)", 0.5, 0.5); cylZ(ctx, 0, D + 1.4, 0.35, 5.45, 5.5, 10);
  P.col("oklch(0.35 0.05 40)", 0.6, 0.5); // mast, boom, gantry, winch, net drum
  cylY(ctx, 0, -6, 0.15, D, D + 9, 8); box(ctx, -1.6, D + 6.5, -6.05, 1.6, D + 6.6, -5.95); for (let i = 0; i < 8; i++) box(ctx, -0.04, D + 3.5 + i * 0.12, -6 - i * 0.6, 0.04, D + 3.6 + i * 0.12, -5.4 - i * 0.6);
  for (const s of [-1, 1]) box(ctx, s * 2.2 - 0.12, D, 10.5, s * 2.2 + 0.12, D + 4.5, 10.8); box(ctx, -2.3, D + 4.3, 10.5, 2.3, D + 4.6, 10.8);
  P.col("oklch(0.4 0.08 140)", 0.5, 0.5); cylZ(ctx, 0, D + 0.6, 0.6, 8, 9.5, 12); box(ctx, -0.8, D, -1.5, 0.8, D + 0.9, -0.3);
  P.col("oklch(0.25 0.02 60)", 0.3, 0.5); for (const s of [-1, 1]) for (let z = -L + 1; z < L - 1; z += 2) { if (s > 0 && z > -3 && z < 1) continue; const w = half(z + 1); box(ctx, s * w - 0.03, D, z, s * w + 0.03, D + 1.0, z + 0.06); box(ctx, s * w - 0.03, D + 0.95, z, s * w + 0.03, D + 1.0, z + 2); }
  P.mat("grey"); stairs(ctx, "x", 8.7, -1, -1.0, 0.2, 0, D, 0.3, 0);
  P.col("oklch(0.85 0.01 90)"); if (P.mid) { box(ctx, -2.2, 2.6, -11.4, -2.0, 3.0, -9.0); }
}
function jetty(ctx, p, solid) {
  const P = painter(ctx, solid), L = p.L ?? 20, D = 0.9, W = 1.6;
  P.mat("grey"); box(ctx, -W, D - 0.18, 0, W, D, L);
  if (solid) { box(ctx, -W, D, 0, -W + 0.15, D + 0.35, L); box(ctx, W - 0.15, D, 0, W, D + 0.35, L); return; }
  P.col("oklch(0.22 0.02 60)"); for (let z = 1.5; z < L; z += 2.4) if (h01(z) > 0.85) box(ctx, -0.5, D - 0.17, z, 0.6, D + 0.005, z + 0.5);
  P.col("oklch(0.28 0.02 60)", 0, 0.95); for (let z = 0.3; z < L; z += 3) for (const s of [-1, 1]) cylY(ctx, s * (W - 0.15), z, 0.16, -3.5, D + 0.35, 7);
  box(ctx, -W, D - 0.4, 0, -W + 0.2, D - 0.18, L); box(ctx, W - 0.2, D - 0.4, 0, W, D - 0.18, L);
  P.col("oklch(0.3 0.03 50)", 0.6, 0.5); for (const z of [L * 0.4, L - 0.6]) for (const s of [-1, 1]) { cylY(ctx, s * (W - 0.4), z, 0.13, D, D + 0.4, 8); cylY(ctx, s * (W - 0.4), z, 0.18, D + 0.4, D + 0.48, 8); }
  if (P.fine) { P.col("oklch(0.35 0.03 50)", 0.6, 0.5); for (let y = -1.5; y < D; y += 0.35) box(ctx, W - 0.05, y, L - 1.5, W + 0.05, y + 0.04, L - 1.0); }
}
function bridge(ctx, p, solid) {
  const P = painter(ctx, solid), L = p.L ?? 24, D = 0.3, W = 2.2, h = L / 2;
  P.mat("grey"); box(ctx, -h, D - 0.15, -W, h, D, W);
  P.col("oklch(0.32 0.04 40)", 0.6, 0.55);
  for (const s of [-1, 1]) box(ctx, -h, D, s * W - 0.12 * (s > 0), h, D + 1.1, s * W + 0.12 * (s < 0) + 0.0001);
  if (solid) return;
  for (const s of [-1, 1]) { box(ctx, -h, D - 0.9, s * W - 0.15, h, D - 0.15, s * W + 0.15); for (let x = -h; x <= h; x += 3) { box(ctx, x - 0.08, D, s * W - 0.1, x + 0.08, D + 2.4, s * W + 0.1); } box(ctx, -h, D + 2.3, s * W - 0.1, h, D + 2.45, s * W + 0.1);
    for (let x = -h; x < h - 1; x += 3) for (const [a, b] of [[0, 1]]) { const n = 6; for (let i = 0; i < n; i++) { const u = i / n; box(ctx, x + u * 3 - 0.05, D + u * 2.3, s * W - 0.05, x + u * 3 + 0.5, D + u * 2.3 + 0.12, s * W + 0.05); } } }
  P.col("oklch(0.27 0.02 60)", 0, 0.95); for (const x of [-h + 5, 0, h - 5]) { box(ctx, x - 0.2, -4, -W - 0.3, x + 0.2, D - 0.9, -W + 0.1); box(ctx, x - 0.2, -4, W - 0.1, x + 0.2, D - 0.9, W + 0.3); box(ctx, x - 0.2, D - 1.2, -W - 0.3, x + 0.2, D - 0.9, W + 0.3); }
  P.col("oklch(0.2 0.02 60)"); for (let x = -h + 2; x < h; x += 4.7) if (h01(x) > 0.6) box(ctx, x, D - 0.14, -0.5, x + 0.25, D + 0.005, 1.4);
}
const K = { hall, cold, chimney, lighthouse, trawler, jetty, bridge };
export function geometry(ctx) { const p = ctx.params ?? {}; K[p.kind]?.(ctx, p, false); }
export function collider(ctx) { const p = ctx.params ?? {}; if (!K[p.kind]) return null; K[p.kind](ctx, p, true); }
