// ЧАЭС (CONFLICT ZONE raid, creator 2026-12-01 «новую карту: ЧАЭС, только в мультиплеере»). params.kind:
// reactor : ЭНЕРГОБЛОК-4 под саркофагом, 44×30, stepped concrete, the broken top; solid, cover at its feet
// arch    : НБК, the steel arch parked east of the block, 50 wide, 36 long, open both ends (walk under it)
// stack   : вентиляционная труба, 72 m, red-white bands, the lattice around it
// turbine : машинный зал, 70×16 along x, floor 0.3, gates at both ends and four side doors; turbines inside = cover
// panel   : девятиэтажка Припяти, 36×12 (params.floors), solid; an entry porch
// wheel   : колесо обозрения, 26 m, yellow cabins
// forest  : рыжий лес, params.n dead pines over params.r (seed)
// wrecks  : могильник техники: rows of ЗИЛ, БТР, Ми-8 hulls rusting (seed)
// radar   : «Дуга», 90 long × 46 high lattice wall along x
// sign    : знак радиационной опасности on a post
// blocks  : concrete blocks and barrels, cover (params.n, seed)
// fence   : barbed fence along x, params.L
// kpp     : checkpoint booth + barrier
import { box, cylY, cylZ, blob } from "./shapes.js";
import { painter, wall, win, windows, roof, stairs, h01 } from "./nerpa-kit.js";

const tri = (ctx, a, b, c) => ctx.quad(...a, ...b, ...c, ...c);
function beam(ctx, ax, ay, az, bx, by, bz, w) { // a thin square strut from a to b
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1;
  let ux = -dz, uy = 0, uz = dx; let ul = Math.hypot(ux, uz); if (ul < 1e-4) { ux = 1; uz = 0; ul = 1; } ux *= w / ul; uz *= w / ul;
  const vx = (dy * uz - dz * uy) / L, vy = (dz * ux - dx * uz) / L, vz = (dx * uy - dy * ux) / L;
  const P = (s, t, e) => [ (e ? bx : ax) + s * ux + t * vx, (e ? by : ay) + s * uy + t * vy, (e ? bz : az) + s * uz + t * vz ];
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < 4; i++) { const [s0, t0] = c[i], [s1, t1] = c[(i + 1) % 4]; ctx.quad(...P(s0, t0, 0), ...P(s1, t1, 0), ...P(s1, t1, 1), ...P(s0, t0, 1)); }
}

function reactor(ctx, p, solid) {
  const P = painter(ctx, solid);
  P.mat("conc"); box(ctx, -22, -1, -15, 22, 26, 15); // the block
  box(ctx, -18, 26, -12, 14, 34, 12); // the stepped shelter
  if (solid) { box(ctx, -24, -1, -17, 24, 1.2, 17); return; }
  // buttress steps of the sarcophagus along the north face
  P.col("oklch(0.5 0.008 80)", 0, 0.95); for (let i = 0; i < 6; i++) box(ctx, -20 + i * 7, -1, 15, -15 + i * 7, 22 - i * 1.5, 19 - i * 0.4);
  // west cascade wall, the dark steel of the shelter roof, ribs
  P.mat("rust"); box(ctx, -18.5, 33.6, -12.5, 14.5, 34.4, 12.5);
  P.col("oklch(0.32 0.02 50)", 0.6, 0.6); for (let x = -16; x <= 12; x += 4) box(ctx, x, 34.4, -12.5, x + 0.4, 35.2, 12.5);
  // the torn corner: blackened, broken slabs
  P.col("oklch(0.22 0.01 60)", 0, 1); box(ctx, 14, 22, -15.2, 22.2, 26, 4);
  if (P.mid) { P.col("oklch(0.45 0.01 80)", 0, 0.95); for (let i = 0; i < 9; i++) { const x = 14 + h01(i) * 8, z = -13 + h01(i + 9) * 16, y = 22 + h01(i + 3) * 4; box(ctx, x - 1.2, y, z - 0.3, x + 1.4, y + 0.4, z + 1.8); } }
  // window strips on the old block, rust streaks, red-white stripe at the top
  P.col("oklch(0.18 0.01 240)", 0.2, 0.4); for (let y = 4; y < 22; y += 4.5) for (const z of [-15.05]) box(ctx, -20, y, z - 0.05, 12, y + 1.1, z);
  P.col("oklch(0.42 0.06 45)", 0, 1); for (let i = 0; i < 12; i++) { const x = -21 + h01(i + 40) * 40; box(ctx, x, 6 + h01(i) * 10, -15.1, x + 0.35, 24, -15.04); }
  // debris at the base: slabs, pipe, cover
  P.mat("conc"); for (let i = 0; i < 7; i++) { const x = -20 + i * 6.5 + h01(i + 70) * 2; box(ctx, x, 0, -19 - h01(i) * 2, x + 2.6, 0.9 + h01(i + 1) * 0.6, -17.5); }
  P.col("oklch(0.4 0.03 50)", 0.6, 0.6); cylZ(ctx, 18, 1, 0.6, -24, -16, 10);
}
function arch(ctx, p, solid) { // half ellipse over x, open along z
  const P = painter(ctx, solid), W = 25, H = 32, L = 18, N = solid ? 10 : (ctx.lod <= 1 ? 28 : 14);
  const pt = (i) => { const a = Math.PI * i / N; return [Math.cos(a) * W, Math.sin(a) * H]; };
  P.col("oklch(0.82 0.01 240)", 0.75, 0.35);
  for (let i = 0; i < N; i++) { const [x0, y0] = pt(i), [x1, y1] = pt(i + 1);
    ctx.quad(x0, y0, -L, x1, y1, -L, x1, y1, L, x0, y0, L); // outer skin
    if (!solid) { const k = 0.94; ctx.quad(x0 * k, y0 * k, L, x1 * k, y1 * k, L, x1 * k, y1 * k, -L, x0 * k, y0 * k, -L); }
  }
  if (solid) return;
  // ribs and end trusses
  P.col("oklch(0.6 0.01 240)", 0.8, 0.4); const R = ctx.lod <= 1 ? 7 : 3;
  for (let r = 0; r <= R; r++) { const z = -L + 2 * L * r / R; for (let i = 0; i < N; i++) { const [x0, y0] = pt(i), [x1, y1] = pt(i + 1); beam(ctx, x0 * 1.01, y0 * 1.01, z, x1 * 1.01, y1 * 1.01, z, 0.25); } }
  if (P.mid) for (const z of [-L, L]) for (let i = 1; i < N; i += 2) { const [x, y] = pt(i); beam(ctx, x * 0.94, y * 0.94, z, 0, 0, z, 0.12); }
  P.mat("conc"); box(ctx, -W - 1.5, -0.6, -L - 1, -W + 1.5, 0.6, L + 1); box(ctx, W - 1.5, -0.6, -L - 1, W + 1.5, 0.6, L + 1);
}
function stack(ctx, p, solid) {
  const P = painter(ctx, solid), H = 72;
  if (solid) { cylY(ctx, 0, 0, 3.2, 0, H, 10); return; }
  for (let i = 0; i < 9; i++) { P.col(i % 2 ? "oklch(0.92 0.005 90)" : "oklch(0.5 0.17 28)", 0.1, 0.8); cylY(ctx, 0, 0, 3 - i * 0.12, i * H / 9, (i + 1) * H / 9, 16); }
  P.col("oklch(0.38 0.02 40)", 0.7, 0.5); const S = 7.5, lv = ctx.lod <= 1 ? 10 : 5;
  for (let i = 0; i < lv; i++) { const y0 = i * H / lv, y1 = (i + 1) * H / lv, s0 = S - i * 0.35, s1 = S - (i + 1) * 0.35;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) beam(ctx, a * s0, y0, b * s0, a * s1, y1, b * s1, 0.22);
    for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { beam(ctx, a * s0, y0, b * s0, c * s1, y1, d * s1, 0.12); beam(ctx, a * s1, y1, b * s1, c * s1, y1, d * s1, 0.12); } }
  P.mat("conc"); box(ctx, -9, 0, -9, 9, 1.2, 9);
}
function turbine(ctx, p, solid) {
  const P = painter(ctx, solid), F = 0.3, H = 14, t = 0.5, X = 35, Z = 8, e = t / 2;
  P.mat("conc"); box(ctx, -X - 0.3, -0.9, -Z - 0.3, X + 0.3, F, Z + 0.3);
  const side = [], gate = [{ a0: -3, a1: 3, y0: F, y1: F + 6 }];
  for (const a of [-24, -8, 8, 24]) side.push({ a0: a - 1.2, a1: a + 1.2, y0: F, y1: F + 3 });
  for (let a = -32; a <= 32; a += 4) if (!side.some((o) => Math.abs(o.a0 + 1.2 - a) < 2.2)) side.push(win(a - 1.3, a + 1.3, 7, 12, { broken: true, frame: "oklch(0.3 0.01 240)" }));
  P.mat("conc"); wall(ctx, "x", -Z, -X - e, X + e, F, H, side, t); wall(ctx, "x", Z, -X - e, X + e, F, H, side, t);
  wall(ctx, "z", X, -Z + e, Z - e, F, H, gate, t); wall(ctx, "z", -X, -Z + e, Z - e, F, H, gate, t);
  if (!solid) { windows(ctx, P, "x", -Z, -1, side, t, false, 3); windows(ctx, P, "x", Z, 1, side, t, false, 9); }
  P.mat("rust"); box(ctx, -X - 0.5, H, -Z - 0.5, X + 0.5, H + 0.4, Z + 0.5);
  if (P.mid) { P.col("oklch(0.4 0.02 240)", 0.3, 0.8); for (let a = -X; a <= X; a += 5) for (const z of [-Z - e - 0.3, Z + e]) box(ctx, a - 0.35, F, z, a + 0.35, H, z + 0.3); }
  // turbine sets: long grey casings on plinths, waist-to-chest cover; a gantry crane overhead
  for (const x0 of [-28, -6, 16]) {
    P.col("oklch(0.55 0.02 220)", 0.5, 0.5); box(ctx, x0, F, -2.2, x0 + 14, F + 1, 2.2);
    if (solid) { box(ctx, x0 + 1, F + 1, -1.8, x0 + 13, F + 3.2, 1.8); continue; }
    for (let k = 0; k < 4; k++) { const x = x0 + 1 + k * 3.1; box(ctx, x, F + 1, -1.8, x + 2.8, F + 3.0 - (k === 3 ? 0.6 : 0), 1.8); }
    P.col("oklch(0.35 0.02 220)", 0.6, 0.4); cylZ(ctx, x0 + 7, F + 3.2, 0.3, -3, 3, 8);
  }
  if (!solid) { P.col("oklch(0.6 0.15 85)", 0.5, 0.5); box(ctx, -X + e, H - 2.2, -Z + e, X - e, H - 1.6, -Z + 1.2); box(ctx, -X + e, H - 2.2, Z - 1.2, X - e, H - 1.6, Z - e); box(ctx, 4, H - 2.8, -Z + 1.2, 6, H - 1.6, Z - 1.2); }
  P.mat("conc"); for (const x of [-X - 3.5, X + 0.5]) box(ctx, x, -0.3, -3.5, x + 3, F, 3.5);
}
function panel(ctx, p, solid) {
  const P = painter(ctx, solid), n = p.floors ?? 9, fh = 2.8, X = 18, Z = 6, H = n * fh + 0.6;
  P.col("oklch(0.78 0.01 90)", 0, 0.95); box(ctx, -X, 0, -Z, X, H, Z);
  if (solid) { box(ctx, -2, 0, -Z - 2.2, 2, 2.9, -Z); return; }
  P.col("oklch(0.6 0.01 90)", 0, 0.95); for (let f = 1; f < n; f++) box(ctx, -X - 0.06, f * fh, -Z - 0.06, X + 0.06, f * fh + 0.12, Z + 0.06); // panel seams
  for (let x = -X + 3; x < X; x += 3) { P.col("oklch(0.6 0.01 90)"); box(ctx, x - 0.05, 0, -Z - 0.05, x + 0.05, H, -Z); box(ctx, x - 0.05, 0, Z, x + 0.05, H, Z + 0.05); }
  // windows: dark, some boarded; balconies on the south face
  for (let f = 0; f < n; f++) for (let i = 0; i < 12; i++) { const x = -X + 1.5 + i * 3, y = f * fh + 0.9, r = h01(f * 31 + i + (p.seed ?? 0) * 7);
    P.col(r > 0.85 ? "oklch(0.42 0.04 60)" : "oklch(0.14 0.01 240)", 0.1, r > 0.85 ? 0.9 : 0.25);
    box(ctx, x - 0.65, y, -Z - 0.08, x + 0.65, y + 1.3, -Z - 0.02); box(ctx, x - 0.65, y, Z + 0.02, x + 0.65, y + 1.3, Z + 0.08);
    if (P.mid && f > 0 && i % 2 === 0) { P.col("oklch(0.7 0.01 90)"); box(ctx, x - 1.3, f * fh, Z, x + 1.3, f * fh + 0.12, Z + 1.1); box(ctx, x - 1.3, f * fh + 0.12, Z + 1.0, x + 1.3, f * fh + 1.1, Z + 1.1); } }
  P.col("oklch(0.66 0.01 90)"); box(ctx, -2, 2.6, -Z - 2.2, 2, 2.9, -Z); box(ctx, -1.9, 0, -Z - 2.1, -1.7, 2.6, -Z - 1.9); box(ctx, 1.7, 0, -Z - 2.1, 1.9, 2.6, -Z - 1.9);
  P.col("oklch(0.12 0.01 60)"); box(ctx, -0.8, 0, -Z - 0.05, 0.8, 2.2, -Z);
  P.mat("rust"); box(ctx, -X, H, -Z, X, H + 0.25, Z);
  if (P.fine) { P.col("oklch(0.35 0.05 30)", 0.5, 0.6); for (const x of [-12, 9]) { box(ctx, x, H + 0.25, -0.1, x + 0.1, H + 6, 0.1); } }
}
function wheel(ctx, p, solid) {
  const P = painter(ctx, solid), R = 12, C = R + 1.5, N = solid ? 0 : (ctx.lod <= 1 ? 32 : 16);
  P.col("oklch(0.62 0.03 230)", 0.7, 0.5); beam(ctx, -5, 0, -1.5, 0, C, 0, 0.35); beam(ctx, 5, 0, -1.5, 0, C, 0, 0.35); beam(ctx, -5, 0, 1.5, 0, C, 0, 0.35); beam(ctx, 5, 0, 1.5, 0, C, 0, 0.35);
  if (solid) return;
  P.col("oklch(0.72 0.04 230)", 0.7, 0.45);
  for (let i = 0; i < N; i++) { const a = i / N * 6.283, b = (i + 1) / N * 6.283; for (const z of [-0.9, 0.9]) beam(ctx, Math.cos(a) * R, C + Math.sin(a) * R, z, Math.cos(b) * R, C + Math.sin(b) * R, z, 0.12); if (i % 2 === 0) for (const z of [-0.9, 0.9]) beam(ctx, 0, C, z, Math.cos(a) * R, C + Math.sin(a) * R, z, 0.06); }
  cylZ(ctx, 0, C, 0.7, -1.4, 1.4, 12);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, x = Math.cos(a) * R, y = C + Math.sin(a) * R - 1.8;
    P.col(h01(i) > 0.3 ? "oklch(0.78 0.15 92)" : "oklch(0.55 0.08 70)", 0.3, 0.7); box(ctx, x - 0.8, y, -0.7, x + 0.8, y + 1.5, 0.7); P.col("oklch(0.5 0.02 230)", 0.6, 0.5); box(ctx, x - 0.9, y + 1.5, -0.8, x + 0.9, y + 1.62, 0.8); box(ctx, x - 0.04, y + 1.62, -0.04, x + 0.04, y + 1.8, 0.04); }
}
function forest(ctx, p, solid) {
  const P = painter(ctx, solid), n = p.n ?? 40, r = p.r ?? 25, sd = p.seed ?? 1;
  for (let i = 0; i < n; i++) { const a = h01(i * 3 + sd) * 6.283, d = Math.sqrt(h01(i * 5 + sd + 1)) * r, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 9 + h01(i + sd * 2) * 8, tr = 0.18 + h01(i + 7) * 0.12, dead = h01(i + 11 + sd) > 0.55;
    if (solid) { cylY(ctx, x, z, tr, 0, 3, 6); continue; }
    P.col("oklch(0.3 0.03 45)", 0, 1); cylY(ctx, x, z, tr, 0, h, 6);
    if (dead) { P.col("oklch(0.28 0.02 50)", 0, 1); for (let k = 0; k < 4; k++) { const y = h * (0.45 + k * 0.13), b = h01(i * 9 + k) * 6.283; beam(ctx, x, y, z, x + Math.cos(b) * 1.6, y + 0.8, z + Math.sin(b) * 1.6, 0.05); } if (h01(i + 3) > 0.5) { P.col("oklch(0.28 0.02 50)"); beam(ctx, x + 1, 0.2, z, x + 1 + h * 0.6, 0.6, z + h * 0.3, tr); } }
    else { P.col(h01(i + 21) > 0.5 ? "oklch(0.52 0.13 48)" : "oklch(0.45 0.11 38)", 0, 1); // the needles burnt rust-red
      for (let k = 0; k < 3; k++) { const y0 = h * (0.4 + k * 0.17), rr = 1.9 - k * 0.5; const S = 7; for (let s = 0; s < S; s++) { const u = s / S * 6.283, v = (s + 1) / S * 6.283; tri(ctx, [x + Math.cos(u) * rr, y0, z + Math.sin(u) * rr], [x, y0 + 2.6, z], [x + Math.cos(v) * rr, y0, z + Math.sin(v) * rr]); tri(ctx, [x + Math.cos(v) * rr, y0, z + Math.sin(v) * rr], [x, y0 - 0.3, z], [x + Math.cos(u) * rr, y0, z + Math.sin(u) * rr]); } } }
  }
  if (!solid && P.mid) { P.col("oklch(0.4 0.08 45)", 0, 1); for (let i = 0; i < n / 2; i++) { const x = (h01(i + 300 + sd) - 0.5) * r * 2, z = (h01(i + 400 + sd) - 0.5) * r * 2; box(ctx, x, 0, z, x + 0.15, 0.12, z + 2.5 + h01(i) * 2); } }
}
function truck(ctx, P, solid, x, z, yaw, kind) {
  const c = Math.cos(yaw * Math.PI / 180), s = Math.sin(yaw * Math.PI / 180);
  const B = (x0, y0, z0, x1, y1, z1) => { // a yawed box: four corners turned, a hex
    const pts = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([a, b]) => [x + a * c - b * s, z + a * s + b * c]);
    const q = (i, y) => [pts[i][0], y, pts[i][1]];
    ctx.quad(...q(0, y1), ...q(3, y1), ...q(2, y1), ...q(1, y1)); ctx.quad(...q(0, y0), ...q(1, y0), ...q(2, y0), ...q(3, y0));
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; ctx.quad(...q(i, y0), ...q(j, y0), ...q(j, y1), ...q(i, y1)); }
  };
  if (kind === "heli") { P.col("oklch(0.4 0.04 130)", 0.3, 0.8); B(-1.2, 0.3, -6, 1.2, 2.8, 3); B(-0.4, 1.6, 3, 0.4, 2.4, 10); if (!solid) { P.col("oklch(0.3 0.02 60)", 0.5, 0.6); B(-0.15, 3.0, -7, 0.15, 3.1, 7); B(-7, 3.0, -0.15, 7, 3.1, 0.15); P.col("oklch(0.2 0.02 220)", 0.2, 0.3); B(-1.0, 1.5, -6.1, 1.0, 2.4, -5.9); } return; }
  if (kind === "btr") { P.col("oklch(0.42 0.05 125)", 0.4, 0.7); B(-1.4, 0.5, -3.7, 1.4, 2.1, 3.7); B(-0.6, 2.1, -1.2, 0.6, 2.7, 0.3); if (!solid) { P.col("oklch(0.16 0.01 60)", 0, 0.9); for (const zz of [-2.6, -0.9, 0.9, 2.6]) for (const xx of [-1.45, 1.45]) B(xx - 0.15, 0, zz - 0.55, xx + 0.15, 1.1, zz + 0.55); P.col("oklch(0.3 0.03 60)", 0.6, 0.5); B(-0.07, 2.35, -3.4, 0.07, 2.5, -1.2); } return; }
  P.col(h01(x + z) > 0.5 ? "oklch(0.45 0.07 140)" : "oklch(0.42 0.09 40)", 0.4, 0.75); B(-1.2, 0.9, -3.8, 1.2, 2.7, -1.6); B(-1.3, 0.9, -1.4, 1.3, 2.2, 3.6);
  if (!solid) { P.col("oklch(0.15 0.01 60)", 0, 0.9); for (const zz of [-2.8, 1.2, 2.8]) for (const xx of [-1.1, 1.1]) B(xx - 0.15, 0.1, zz - 0.5, xx + 0.15, 1.1, zz + 0.5); P.col("oklch(0.2 0.02 220)", 0.2, 0.3); B(-1.0, 1.9, -3.85, 1.0, 2.5, -3.8); }
}
function wrecks(ctx, p, solid) {
  const P = painter(ctx, solid), sd = p.seed ?? 3; let i = 0;
  for (let r = -2; r <= 2; r++) for (let k = -2; k <= 2; k++) { i++; if (h01(i + sd) < 0.18) continue; const kind = h01(i * 7 + sd) > 0.82 ? "heli" : h01(i * 3 + sd) > 0.55 ? "btr" : "truck"; truck(ctx, P, solid, k * 9 + (h01(i) - 0.5) * 2, r * 11 + (h01(i + 1) - 0.5) * 2, (h01(i + 2) - 0.5) * 40 + (kind === "heli" ? 30 : 0), kind); }
}
function radar(ctx, p, solid) {
  const P = painter(ctx, solid), L = 45, H = 46, D = 3;
  if (solid) { for (let x = -L; x <= L; x += 15) box(ctx, x - 0.6, 0, -D, x + 0.6, H, D); return; }
  P.col("oklch(0.4 0.03 45)", 0.7, 0.55);
  const nx = ctx.lod <= 1 ? 18 : 9, ny = ctx.lod <= 1 ? 12 : 6;
  for (let i = 0; i <= nx; i++) { const x = -L + 2 * L * i / nx; beam(ctx, x, 0, -D, x, H, -D, 0.22); beam(ctx, x, 0, D, x, H * 0.92, D, 0.22); if (i % 2 === 0) for (let j = 0; j < ny; j += 2) beam(ctx, x, j * H / ny, -D, x, (j + 1) * H / ny, D, 0.1); }
  for (let j = 0; j <= ny; j++) { const y = j * H / ny; beam(ctx, -L, y, -D, L, y, -D, 0.14); if (j % 2 === 0) beam(ctx, -L, y * 0.92, D, L, y * 0.92, D, 0.12); }
  if (P.mid) { P.col("oklch(0.55 0.03 230)", 0.6, 0.5); for (let i = 0; i < nx; i++) for (let j = 1; j < ny; j += 3) { const x = -L + 2 * L * (i + 0.5) / nx, y = j * H / ny; cylZ(ctx, x, y, 0.35, -D - 1.4, -D, 6); } }
  P.mat("conc"); for (let x = -L; x <= L; x += 15) box(ctx, x - 1.2, 0, -D - 1.2, x + 1.2, 0.8, D + 1.2);
}
function sign(ctx, p, solid) {
  const P = painter(ctx, solid);
  P.col("oklch(0.35 0.02 60)", 0.6, 0.6); box(ctx, -0.05, 0, -0.05, 0.05, 2.1, 0.05);
  if (solid) return;
  P.col("oklch(0.82 0.17 92)", 0.1, 0.6); box(ctx, -0.45, 1.25, -0.1, 0.45, 2.15, -0.06);
  P.col("oklch(0.12 0.01 60)", 0, 0.7); const cx = 0, cy = 1.7, z = -0.105, r0 = 0.06, r1 = 0.33;
  for (let k = 0; k < 3; k++) { const a0 = (90 + k * 120 - 30) * Math.PI / 180, a1 = (90 + k * 120 + 30) * Math.PI / 180; const S = 4;
    for (let s = 0; s < S; s++) { const u = a0 + (a1 - a0) * s / S, v = a0 + (a1 - a0) * (s + 1) / S; ctx.quad(cx + Math.cos(u) * r0, cy + Math.sin(u) * r0, z, cx + Math.cos(u) * r1, cy + Math.sin(u) * r1, z, cx + Math.cos(v) * r1, cy + Math.sin(v) * r1, z, cx + Math.cos(v) * r0, cy + Math.sin(v) * r0, z); } }
  for (let s = 0; s < 8; s++) { const u = s / 8 * 6.283, v = (s + 1) / 8 * 6.283; tri(ctx, [cx, cy, z], [cx + Math.cos(u) * 0.045, cy + Math.sin(u) * 0.045, z], [cx + Math.cos(v) * 0.045, cy + Math.sin(v) * 0.045, z]); }
}
function blocks(ctx, p, solid) {
  const P = painter(ctx, solid), n = p.n ?? 6, sd = p.seed ?? 5;
  for (let i = 0; i < n; i++) { const x = (h01(i + sd) - 0.5) * 10, z = (h01(i * 3 + sd) - 0.5) * 10;
    if (h01(i * 7 + sd) > 0.5) { P.mat("conc"); box(ctx, x - 1, 0, z - 0.45, x + 1, 1.1, z + 0.45); }
    else { P.col(h01(i + 9) > 0.5 ? "oklch(0.55 0.13 85)" : "oklch(0.4 0.07 40)", 0.4, 0.7); cylY(ctx, x, z, 0.32, 0, 0.95, solid ? 6 : 10); cylY(ctx, x + 0.7, z + 0.1, 0.32, 0, 0.95, solid ? 6 : 10); } }
}
function fence(ctx, p, solid) {
  const P = painter(ctx, solid), L = p.L ?? 30;
  P.col("oklch(0.42 0.02 60)", 0.6, 0.6);
  for (let x = 0; x <= L; x += 3) box(ctx, x - 0.06, 0, -0.06, x + 0.06, 2.4, 0.06);
  if (solid) { box(ctx, 0, 0, -0.04, L, 2.4, 0.04); return; }
  for (const y of [0.3, 0.9, 1.5, 2.1, 2.35]) box(ctx, 0, y, -0.015, L, y + 0.02, 0.015);
  P.col("oklch(0.5 0.02 240)", 0.7, 0.5); for (let x = 0; x < L; x += 3) beam(ctx, x, 2.4, 0, x, 2.75, -0.35, 0.025);
}
function kpp(ctx, p, solid) {
  const P = painter(ctx, solid);
  P.col("oklch(0.75 0.01 90)", 0, 0.9); box(ctx, -1.5, 0, -1.5, 1.5, 2.6, 1.5); P.mat("rust"); box(ctx, -1.8, 2.6, -1.8, 1.8, 2.8, 1.8);
  if (solid) { box(ctx, 1.5, 0, -0.2, 2.1, 1.1, 0.2); return; }
  P.col("oklch(0.15 0.01 240)", 0.2, 0.3); box(ctx, -1.2, 1.2, -1.52, 1.2, 2.1, -1.5); box(ctx, 1.5, 1.2, -1.2, 1.52, 2.1, 1.2);
  P.col("oklch(0.4 0.02 60)", 0.6, 0.6); box(ctx, 1.6, 0, -0.2, 2.0, 1.1, 0.2);
  for (let i = 0; i < 8; i++) { P.col(i % 2 ? "oklch(0.92 0.005 90)" : "oklch(0.52 0.18 28)", 0.1, 0.7); box(ctx, 2.0 + i * 0.85, 0.95, -0.06, 2.85 + i * 0.85, 1.08, 0.06); }
  P.col("oklch(0.55 0.15 85)", 0.2, 0.7); box(ctx, -1.5, 2.9, -0.04, 1.5, 3.5, 0.04);
}
const K = { reactor, arch, stack, turbine, panel, wheel, forest, wrecks, radar, sign, blocks, fence, kpp };
export function geometry(ctx) { const p = ctx.params ?? {}; K[p.kind]?.(ctx, p, false); }
export function collider(ctx) { const p = ctx.params ?? {}; if (!K[p.kind]) return null; K[p.kind](ctx, p, true); }
