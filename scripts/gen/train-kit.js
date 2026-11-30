// ПОЕЗД: a six-car 81-717 train in a running tunnel. params.kind picks the piece; each piece is one mesh.
// Coordinates (her numbers): the train runs along Z, car floor top y 0, ceiling 2.6, roof 2.9;
// track bed y -1.1, tunnel walls x ±2.3, crown 5.4. A car is 20 m long (local z -10..10), 3.5 m over the skin.
import { box, cylY, cylZ } from "./shapes.js";

const CONC = "cdn/texture-cracked-stained-concrete-floor.png";
const TILE = "cdn/texture-dirty-cracked-white-subway-wall-tiles.png";
const BALLAST = "cdn/texture-terrain-rail-ballast-gravel-realistic-albedo.png";
const GRANITE = "cdn/texture-polished-grey-granite-floor-tiles.png";
const pic = (ctx, p, n = 2) => (ctx.lod <= n && ctx.quality !== "low" ? p : null);

const W = 1.75, I = 1.6, CEIL = 2.6, ROOF = 2.9, EAVE = 2.75;
const BLUE = "oklch(0.44 0.13 255)", BLUE_D = "oklch(0.32 0.1 255)", STRIPE = "oklch(0.86 0.01 250)";
const CREAM = "oklch(0.88 0.04 90)", WOOD = "oklch(0.58 0.06 62)", FLOOR = "oklch(0.46 0.025 50)";
const ROOFC = "oklch(0.55 0.012 250)", RUBBER = "oklch(0.13 0.005 250)", STEEL = "oklch(0.82 0.01 250)", STEEL_D = "oklch(0.2 0.01 250)";
const SEAT = "oklch(0.42 0.1 32)", GLASS = "oklch(0.3 0.03 230)";

const rx = (ctx, x, z0, z1, y0, y1) => ctx.quad(x, y0, z0, x, y1, z0, x, y1, z1, x, y0, z1);
const rz = (ctx, z, x0, x1, y0, y1) => ctx.quad(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z);
const ry = (ctx, y, x0, x1, z0, z1) => ctx.quad(x0, y, z0, x0, y, z1, x1, y, z1, x1, y, z0);
const mat = (ctx, c, m = 0, r = 0.6) => { ctx.color(c); ctx.metalness(m); ctx.roughness(r); };
const glass = (ctx) => { ctx.color(GLASS, 0.32); ctx.metalness(0.4); ctx.roughness(0.05); };
const B = (x0, y0, z0, x1, y1, z1) => ({ kind: "box", width: x1 - x0, height: y1 - y0, depth: z1 - z0, center: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] });
function cylX(ctx, cy, cz, r, x0, x1, seg = 10) {
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * 6.2832, b = ((i + 1) / seg) * 6.2832;
    const ay = cy + Math.cos(a) * r, az = cz + Math.sin(a) * r, by = cy + Math.cos(b) * r, bz = cz + Math.sin(b) * r;
    ctx.quad(x0, ay, az, x0, by, bz, x1, by, bz, x1, ay, az);
    ctx.tri(x1, cy, cz, x1, ay, az, x1, by, bz); ctx.tri(x0, cy, cz, x0, by, bz, x0, ay, az);
  }
}

// ── the car ───────────────────────────────────────────────────────────────
// wall layout along z: solid piers, window bays, doors (+x opens, -x a closed leaf with its window)
const SEGS = [[-10, -9.3, "s"], [-9.3, -6.2, "w"], [-6.2, -5.65, "s"], [-5.65, -4.35, "d"], [-4.35, -3.9, "s"], [-3.9, -0.4, "w"], [-0.4, 0.4, "s"],
  [0.4, 3.9, "w"], [3.9, 4.35, "s"], [4.35, 5.65, "d"], [5.65, 6.2, "s"], [6.2, 9.3, "w"], [9.3, 10, "s"]];
const benches = (cab, s) => [[-9.75, -6.25], [-3.85, 3.85], [6.25, 9.75]].map(([a, b]) => s < 0 && cab < 0 && a < -9 ? [-9.0, b] : s < 0 && cab > 0 && b > 9 ? [a, 9.0] : [a, b]);
const PARTS = [-6.2, -3.9, 3.9, 6.2];

function outerBands(ctx, x, z0, z1, y0, y1) { // the skin: blue, a light stripe under the windows, darker skirt
  const bands = [[-0.9, 0.12, BLUE_D], [0.12, 0.9, BLUE], [0.9, 1.0, STRIPE], [1.0, EAVE, BLUE]];
  for (const [a, b, c] of bands) { const lo = Math.max(a, y0), hi = Math.min(b, y1); if (hi > lo) { mat(ctx, c, 0.45, 0.42); rx(ctx, x, z0, z1, lo, hi); } }
}
function innerBands(ctx, x, z0, z1, y0, y1) {
  const bands = [[0, 0.95, WOOD], [0.95, 1.0, STEEL], [1.0, CEIL, CREAM]];
  for (const [a, b, c] of bands) { const lo = Math.max(a, y0), hi = Math.min(b, y1); if (hi > lo) { mat(ctx, c, c === STEEL ? 0.8 : 0.05, c === STEEL ? 0.3 : 0.55); rx(ctx, x, z0, z1, lo, hi); } }
}
function hole(ctx, s, z0, z1, y0, y1, frame) { // reveals round an opening through the double skin
  const xo = s * W, xi = s * I;
  mat(ctx, frame, 0.3, 0.6);
  if (y0 > 0.01) ry(ctx, y0, Math.min(xo, xi), Math.max(xo, xi), z0, z1); else { mat(ctx, STEEL, 0.85, 0.3); ry(ctx, 0.004, Math.min(xo, xi), Math.max(xo, xi), z0, z1); mat(ctx, frame, 0.3, 0.6); }
  ry(ctx, y1, Math.min(xo, xi), Math.max(xo, xi), z0, z1);
  rz(ctx, z0, Math.min(xo, xi), Math.max(xo, xi), y0, y1); rz(ctx, z1, Math.min(xo, xi), Math.max(xo, xi), y0, y1);
}
function sideWall(ctx, s, f2) {
  const xo = s * W, xi = s * I;
  for (const [z0, z1, k] of SEGS) {
    if (k === "s") { outerBands(ctx, xo, z0, z1, -0.9, EAVE); innerBands(ctx, xi, z0, z1, 0, CEIL); continue; }
    if (k === "d" && s > 0) { // a real doorway: a lintel above, a steel threshold
      outerBands(ctx, xo, z0, z1, 2.0, EAVE); outerBands(ctx, xo, z0, z1, -0.9, 0); innerBands(ctx, xi, z0, z1, 2.0, CEIL);
      hole(ctx, s, z0, z1, 0, 2.0, RUBBER);
      if (f2) { mat(ctx, "oklch(0.8 0.15 85)"); ry(ctx, 0.006, I - 0.3, I, z0, z1); } // the yellow mind-the-gap strip
      continue;
    }
    const y0 = k === "d" ? 1.05 : 1.0, y1 = 1.85;
    if (k === "d") { // the closed leaves on the blind side: grey-blue, a centre seam, a window each
      mat(ctx, BLUE_D, 0.45, 0.45); rx(ctx, xo, z0, z1, -0.9, 0.0);
      mat(ctx, "oklch(0.5 0.08 252)", 0.45, 0.4); rx(ctx, xo, z0, z1, 0, y0); rx(ctx, xo, z0, z1, y1, 2.0);
      outerBands(ctx, xo, z0, z1, 2.0, EAVE); innerBands(ctx, xi, z0, z1, 2.0, CEIL);
      mat(ctx, "oklch(0.78 0.02 85)", 0.1, 0.5); rx(ctx, xi, z0, z1, 0, y0); rx(ctx, xi, z0, z1, y1, 2.0);
      mat(ctx, RUBBER, 0, 0.9); const m = (z0 + z1) / 2; rx(ctx, xo + s * 0.004, m - 0.015, m + 0.015, 0, 2.0); rx(ctx, xi - s * 0.004, m - 0.015, m + 0.015, 0, 2.0);
    } else { outerBands(ctx, xo, z0, z1, -0.9, y0); outerBands(ctx, xo, z0, z1, y1, EAVE); innerBands(ctx, xi, z0, z1, 0, y0); innerBands(ctx, xi, z0, z1, y1, CEIL); }
    hole(ctx, s, z0, z1, y0, y1, k === "d" ? RUBBER : CREAM);
    if (f2) { mat(ctx, RUBBER, 0, 0.9); rx(ctx, xo + s * 0.006, z0, z1, y0 - 0.03, y0); rx(ctx, xo + s * 0.006, z0, z1, y1, y1 + 0.03); }
    if (k === "w" && f2) { mat(ctx, "oklch(0.75 0.01 250)", 0.7, 0.35); const m = (z0 + z1) / 2; box(ctx, Math.min(xi, xo) + 0.04, 1.58, z0, Math.max(xi, xo) - 0.04, 1.61, z1); box(ctx, Math.min(xi, xo) + 0.04, 1.6, m - 0.02, Math.max(xi, xo) - 0.04, 1.85, m + 0.02); } // the fortochka rail
    glass(ctx); rx(ctx, s * (W - 0.05), z0, z1, y0, y1); ctx.color(null);
  }
}
function endWall(ctx, e, cab, f2) {
  const zo = e * 10, zi = e * 9.85;
  if (cab === e) { // the cab's blind face: two windscreens, headlamps, the route lamp
    mat(ctx, BLUE, 0.45, 0.42); rz(ctx, zo, -W, W, -0.9, 1.15); rz(ctx, zo, -W, W, 1.95, EAVE); rz(ctx, zo, -W, -1.45, 1.15, 1.95); rz(ctx, zo, -0.15, 0.15, 1.15, 1.95); rz(ctx, zo, 1.45, W, 1.15, 1.95);
    mat(ctx, STRIPE, 0.4, 0.4); rz(ctx, zo + e * 0.005, -W, W, 0.9, 1.0);
    glass(ctx); rz(ctx, zo - e * 0.03, -1.45, -0.15, 1.15, 1.95); rz(ctx, zo - e * 0.03, 0.15, 1.45, 1.15, 1.95); ctx.color(null);
    mat(ctx, CREAM, 0.05, 0.6); rz(ctx, zi, -I, I, 0, CEIL);
    mat(ctx, STEEL_D, 0.3, 0.6); box(ctx, -I, 0, e > 0 ? 9.1 : -9.85, -0.4, 1.0, e > 0 ? 9.85 : -9.1); // the driver's desk
    mat(ctx, "oklch(0.9 0.05 90)"); ctx.emissive("oklch(0.95 0.08 90)");
    for (const x of [-1.2, 1.2]) box(ctx, x - 0.12, 0.35, e > 0 ? 10 : -10.03, x + 0.12, 0.5, e > 0 ? 10.03 : -10);
    ctx.emissive(null);
    return;
  }
  mat(ctx, BLUE_D, 0.45, 0.45); rz(ctx, zo, -W, -0.5, -0.9, EAVE); rz(ctx, zo, 0.5, W, -0.9, EAVE); rz(ctx, zo, -0.5, 0.5, 2.0, EAVE); rz(ctx, zo, -0.5, 0.5, -0.9, 0);
  mat(ctx, CREAM, 0.05, 0.6); rz(ctx, zi, -I, -0.5, 0, CEIL); rz(ctx, zi, 0.5, I, 0, CEIL); rz(ctx, zi, -0.5, 0.5, 2.0, CEIL);
  mat(ctx, RUBBER, 0, 0.8); rx(ctx, -0.5, Math.min(zo, zi), Math.max(zo, zi), 0, 2.0); rx(ctx, 0.5, Math.min(zo, zi), Math.max(zo, zi), 0, 2.0); ry(ctx, 2.0, -0.5, 0.5, Math.min(zo, zi), Math.max(zo, zi));
  if (f2) { // the scheme of lines over the end door, a fire extinguisher box
    mat(ctx, "oklch(0.95 0.01 90)"); rz(ctx, zi - e * 0.01, -0.45, 0.45, 2.1, 2.5);
    for (const [c, y] of [["oklch(0.55 0.2 25)", 2.38], ["oklch(0.55 0.15 145)", 2.3], ["oklch(0.5 0.16 255)", 2.22], ["oklch(0.65 0.15 60)", 2.14]]) { mat(ctx, c); rz(ctx, zi - e * 0.012, -0.4, 0.4, y, y + 0.025); }
    mat(ctx, "oklch(0.5 0.2 28)", 0.2, 0.4); box(ctx, 1.25, 1.2, e > 0 ? 9.7 : -9.85, 1.55, 1.6, e > 0 ? 9.85 : -9.7);
  }
}
function car(ctx, cab) {
  const f1 = ctx.lod <= 1, f2 = ctx.lod <= 2;
  // underframe, skirts, two bogies
  mat(ctx, STEEL_D, 0.35, 0.85); box(ctx, -1.55, -0.95, -9.7, 1.55, -0.15, 9.7);
  for (const bz of [-6.6, 6.6]) {
    mat(ctx, "oklch(0.16 0.01 250)", 0.4, 0.8); box(ctx, -1.1, -0.75, bz - 1.25, 1.1, -0.45, bz + 1.25);
    if (f2) { mat(ctx, "oklch(0.3 0.01 250)", 0.7, 0.5); for (const az of [-0.95, 0.95]) for (const x of [-0.76, 0.69]) cylX(ctx, -0.48, bz + az, 0.4, x, x + 0.07, f1 ? 12 : 8); }
  }
  mat(ctx, FLOOR, 0, 0.85); ry(ctx, 0, -I, I, -9.85, 9.85);
  if (f2) { mat(ctx, "oklch(0.28 0.015 50)", 0, 0.9); for (let z = -9.5; z < 9.6; z += 1.0) ry(ctx, 0.002, -1.1, 1.1, z, z + 0.04); } // the linoleum seams
  sideWall(ctx, -1, f2); sideWall(ctx, 1, f2);
  endWall(ctx, -1, cab, f2); endWall(ctx, 1, cab, f2);
  // the roof: a shallow crown, grey, ventilators down the middle
  const R = [[-W, EAVE], [-1.3, 2.86], [-0.6, ROOF], [0.6, ROOF], [1.3, 2.86], [W, EAVE]];
  mat(ctx, ROOFC, 0.55, 0.5);
  for (let i = 0; i < R.length - 1; i++) { const [ax, ay] = R[i], [bx, by] = R[i + 1]; ctx.quad(ax, ay, -10, ax, ay, 10, bx, by, 10, bx, by, -10); }
  mat(ctx, BLUE_D, 0.45, 0.45); for (const e of [-1, 1]) for (let i = 0; i < R.length - 1; i++) { const [ax, ay] = R[i], [bx, by] = R[i + 1]; ctx.quad(ax, EAVE, e * 10, bx, EAVE, e * 10, bx, by, e * 10, ax, ay, e * 10); }
  if (f2) { mat(ctx, "oklch(0.45 0.01 250)", 0.6, 0.5); for (const z of [-6, 0, 6]) box(ctx, -0.45, ROOF, z - 0.7, 0.45, ROOF + 0.05, z + 0.7); }
  // the ceiling: cream, two diffuser strips that glow
  mat(ctx, "oklch(0.92 0.025 90)", 0.05, 0.6); ry(ctx, CEIL, -I, I, -9.85, 9.85);
  mat(ctx, "oklch(0.97 0.03 90)"); ctx.emissive("oklch(0.95 0.06 88)");
  for (const x of [-0.55, 0.55]) box(ctx, x - 0.1, CEIL - 0.05, -9.4, x + 0.1, CEIL, 9.4);
  ctx.emissive(null);
  // handrails along the ceiling, poles at the partitions, partitions at the door bays
  mat(ctx, STEEL, 0.9, 0.25);
  if (f2) for (const x of [-0.95, 0.95]) cylZ(ctx, x, 2.05, 0.017, -9.6, 9.6, 6, false);
  for (const s of [-1, 1]) for (const z of PARTS) {
    cylY(ctx, s * 1.08, z, 0.02, 0, CEIL, f1 ? 8 : 5);
    mat(ctx, "oklch(0.82 0.03 85)", 0.1, 0.5); box(ctx, Math.min(s * 1.08, s * I), 0.12, z - 0.02, Math.max(s * 1.08, s * I), 1.12, z + 0.02);
    mat(ctx, STEEL, 0.9, 0.25); box(ctx, Math.min(s * 1.08, s * I), 1.12, z - 0.025, Math.max(s * 1.08, s * I), 1.15, z + 0.025);
  }
  // benches: a leatherette seat, a sloped back, a dark plinth
  for (const s of [-1, 1]) for (const [z0, z1] of benches(cab, s)) {
    const xa = Math.min(s * 1.12, s * I), xb = Math.max(s * 1.12, s * I);
    mat(ctx, "oklch(0.22 0.01 50)", 0.2, 0.8); box(ctx, Math.min(s * 1.2, s * I), 0, z0 + 0.05, Math.max(s * 1.2, s * I), 0.36, z1 - 0.05);
    mat(ctx, SEAT, 0, 0.55); box(ctx, xa, 0.36, z0, xb, 0.48, z1);
    const bx0 = s * (I - 0.12), bx1 = s * I;
    ctx.quad(s * (I - 0.02), 0.95, z0, s * (I - 0.02), 0.95, z1, bx0, 0.5, z1, bx0, 0.5, z0);
    if (f1) { mat(ctx, "oklch(0.36 0.09 32)", 0, 0.6); for (let z = z0 + 0.5; z < z1 - 0.2; z += 0.5) ry(ctx, 0.482, xa, xb, z - 0.01, z + 0.01); }
    void bx1;
  }
  // advertising cards above the windows
  if (f2) {
    const ads = ["oklch(0.62 0.15 30)", "oklch(0.7 0.12 145)", "oklch(0.78 0.14 85)", "oklch(0.55 0.12 260)"];
    let n = 0;
    for (const s of [-1, 1]) for (const [z0, z1, k] of SEGS) if (k === "w") { mat(ctx, ads[n++ % 4], 0, 0.7); rx(ctx, s * (I - 0.006), z0 + 0.4, z1 - 0.4, 2.0, 2.45); }
  }
}
function carCollider(cab) {
  const out = [B(-W, -0.95, -10, W, 0, 10), B(-W, 0, -10, -I, CEIL, 10), B(I, 0, -10, W, CEIL, -5.65), B(I, 0, -4.35, W, CEIL, 4.35), B(I, 0, 5.65, W, CEIL, 10),
    B(I, 2.0, -5.65, W, CEIL, -4.35), B(I, 2.0, 4.35, W, CEIL, 5.65), B(-W, CEIL, -10, W, ROOF, 10)];
  for (const e of [-1, 1]) {
    const za = e > 0 ? 9.85 : -10, zb = e > 0 ? 10 : -9.85;
    if (cab === e) out.push(B(-I, 0, za, I, CEIL, zb), B(-I, 0, e > 0 ? 9.1 : -9.85, -0.4, 1.0, e > 0 ? 9.85 : -9.1));
    else out.push(B(-I, 0, za, -0.5, CEIL, zb), B(0.5, 0, za, I, CEIL, zb), B(-0.5, 2.0, za, 0.5, CEIL, zb));
  }
  for (const s of [-1, 1]) {
    for (const [z0, z1] of benches(cab, s)) out.push(B(Math.min(s * 1.12, s * I), 0, z0, Math.max(s * 1.12, s * I), 0.48, z1));
    for (const z of PARTS) out.push(B(Math.min(s * 1.06, s * I), 0, z - 0.03, Math.max(s * 1.06, s * I), 1.15, z + 0.03));
  }
  return out;
}

// ── the gangway between two cars: plate, bellows, a step stack (-x) to the roofs, a cabinet (+x) ──
const GZ = 0.8;
function gang(ctx) {
  const f2 = ctx.lod <= 2;
  mat(ctx, STEEL_D, 0.4, 0.8); box(ctx, -W, -1.0, -GZ, W, -0.02, GZ);
  mat(ctx, "oklch(0.5 0.005 250)", 0.8, 0.45); ry(ctx, 0, -0.62, 0.62, -GZ, GZ); // the chequer plate
  if (f2) { mat(ctx, "oklch(0.4 0.005 250)", 0.8, 0.5); for (let z = -GZ + 0.1; z < GZ; z += 0.2) ry(ctx, 0.003, -0.6, 0.6, z, z + 0.03); }
  // the steps: steel equipment crates, hazard-striped edges
  mat(ctx, "oklch(0.36 0.02 250)", 0.5, 0.6); box(ctx, -W, 0, -GZ, -0.62, 0.95, 0); box(ctx, -W, 0, 0, -0.62, 1.9, GZ);
  mat(ctx, "oklch(0.78 0.16 85)", 0.2, 0.5); box(ctx, -0.66, 0.9, -GZ, -0.62, 0.95, 0); box(ctx, -0.66, 1.85, 0, -0.62, 1.9, GZ); ry(ctx, 0.953, -W, -0.62, -0.05, 0);
  mat(ctx, "oklch(0.3 0.015 250)", 0.5, 0.6); box(ctx, 0.62, 0, -GZ, W, 2.3, GZ); // the +x cabinet: the door leaf hides in it
  // bellows: folded black rubber both sides of the walk, a canopy over it
  mat(ctx, RUBBER, 0, 0.95);
  const folds = f2 ? 8 : 3;
  for (const s of [-1, 1]) for (let i = 0; i < folds; i++) {
    const za = -GZ + (i / folds) * 2 * GZ, zm = za + GZ / folds, zb = za + (2 * GZ) / folds, xa = s * 0.62, xm = s * 0.56, y0 = s < 0 ? 1.9 : 0;
    ctx.quad(xa, y0, za, xa, 2.3, za, xm, 2.3, zm, xm, y0, zm); ctx.quad(xm, y0, zm, xm, 2.3, zm, xa, 2.3, zb, xa, y0, zb);
  }
  box(ctx, -0.66, 2.22, -GZ, 0.66, 2.32, GZ);
}
const gangCollider = () => [B(-W, -1.0, -GZ, W, 0, GZ), B(-W, 0, -GZ, -0.62, 0.95, 0), B(-W, 0, 0, -0.62, 1.9, GZ), B(0.62, 0, -GZ, W, 2.3, GZ), B(-0.66, 2.22, -GZ, 0.66, 2.32, GZ)];

// a gangway door leaf: 1.24 × 2.0, its window, push plate
function door(ctx) {
  mat(ctx, "oklch(0.5 0.06 250)", 0.5, 0.45); box(ctx, -0.62, 0, -0.025, 0.62, 1.1, 0.025); box(ctx, -0.62, 1.8, -0.025, 0.62, 2.0, 0.025);
  box(ctx, -0.62, 1.1, -0.025, -0.35, 1.8, 0.025); box(ctx, 0.35, 1.1, -0.025, 0.62, 1.8, 0.025);
  glass(ctx); rz(ctx, 0, -0.35, 0.35, 1.1, 1.8); ctx.color(null);
  mat(ctx, STEEL, 0.9, 0.25); for (const z of [-0.03, 0.026]) box(ctx, -0.5, 0.95, z, -0.42, 1.1, z + 0.004);
  mat(ctx, "oklch(0.95 0.01 90)"); rz(ctx, -0.027, 0.1, 0.5, 1.82, 1.95); rz(ctx, 0.027, 0.1, 0.5, 1.82, 1.95); // НЕ ПРИСЛОНЯТЬСЯ plate
}
// a side door leaf in a +x doorway: blue outside, cream inside, window, rubber seam
function side(ctx) {
  mat(ctx, "oklch(0.5 0.08 252)", 0.45, 0.4); rx(ctx, 0.02, -0.65, 0.65, 0, 1.05); rx(ctx, 0.02, -0.65, 0.65, 1.85, 2.0);
  mat(ctx, "oklch(0.78 0.02 85)", 0.1, 0.5); rx(ctx, -0.02, -0.65, 0.65, 0, 1.05); rx(ctx, -0.02, -0.65, 0.65, 1.85, 2.0);
  for (const [a, b] of [[-0.65, -0.5], [-0.05, 0.05], [0.5, 0.65]]) { mat(ctx, "oklch(0.5 0.08 252)", 0.45, 0.4); rx(ctx, 0.02, a, b, 1.05, 1.85); mat(ctx, "oklch(0.78 0.02 85)", 0.1, 0.5); rx(ctx, -0.02, a, b, 1.05, 1.85); }
  mat(ctx, RUBBER, 0, 0.9); rx(ctx, 0.024, -0.015, 0.015, 0, 2.0); rz(ctx, -0.65, -0.02, 0.02, 0, 2.0); rz(ctx, 0.65, -0.02, 0.02, 0, 2.0); ry(ctx, 2.0, -0.02, 0.02, -0.65, 0.65);
  glass(ctx); rx(ctx, 0, -0.5, -0.05, 1.05, 1.85); rx(ctx, 0, 0.05, 0.5, 1.05, 1.85); ctx.color(null);
}

// ── the tunnel ───────────────────────────────────────────────────────────
// cross-section: vertical walls x ±2.3 from the bed up to 3.1, then a half-circle to the crown 5.4
const TR = 2.3, SPR = 3.1, BED = -1.1, TL = 110;
function profile(s, r, n) { const p = [[s * r, BED], [s * r, SPR]]; for (let i = 1; i <= n; i++) { const a = (i / n) * Math.PI / 2; p.push([s * r * Math.cos(a), SPR + r * Math.sin(a)]); } return p; }
function shell(ctx, s, f2) { // one half of the static lining: wall and vault, cables, the contact rail on -x
  const P = profile(s, TR, f2 ? 8 : 4);
  ctx.albedo(pic(ctx, CONC)); mat(ctx, "oklch(0.42 0.01 240)", 0, 0.95);
  for (let i = 0; i < P.length - 1; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1]; ctx.quad(ax, ay, -TL, ax, ay, TL, bx, by, TL, bx, by, -TL); }
  ctx.albedo(null);
  mat(ctx, "oklch(0.12 0.005 250)", 0.2, 0.7);
  for (const y of [1.2, 1.38, 1.56]) cylZ(ctx, s * (TR - 0.06), y, 0.035, -TL, TL, f2 ? 6 : 4, false); // the cable run
  mat(ctx, "oklch(0.24 0.01 250)", 0.5, 0.6); box(ctx, s * TR - s * 0.12 - 0.01, 1.08, -TL, s * TR - s * 0.12 + 0.01, 1.1, TL);
}
function tunnel(ctx) {
  const f2 = ctx.lod <= 2;
  ctx.albedo(pic(ctx, BALLAST)); mat(ctx, "oklch(0.4 0.01 60)", 0, 1); ry(ctx, BED, -TR, TR, -TL, TL); ctx.albedo(null);
  mat(ctx, "oklch(0.55 0.01 250)", 0.9, 0.35); for (const x of [-0.76, 0.76]) { box(ctx, x - 0.035, -1.0, -TL, x + 0.035, -0.86, TL); }
  mat(ctx, "oklch(0.3 0.01 250)", 0.6, 0.6); box(ctx, -1.65, -0.85, -TL, -1.5, -0.75, TL); // the third rail and its cover
  shell(ctx, -1, f2);
}
const tunnelCollider = () => [B(-TR, BED - 0.4, -TL, TR, BED, TL), B(-TR - 0.3, BED, -TL, -TR, 5.6, TL), B(-TR - 0.3, 5.4, -TL, TR + 0.3, 5.7, TL), B(-TR, BED, -64.4, TR, 5.4, -64.1), B(-TR, BED, 64.1, TR, 5.4, 64.4)];
function wallE(ctx) { shell(ctx, 1, ctx.lod <= 2); }
const wallECollider = () => [B(TR, BED, -TL, TR + 0.3, 5.6, TL)];

// the moving lining: tubbing rings every 10 m (the loop distance), seams every 2.5 m, a lamp on each ring;
// side -1 also carries the sleepers so the bed runs too
function ribs(ctx, s) {
  const f2 = ctx.lod <= 2, n = f2 ? 8 : 4;
  const P = profile(s, TR - 0.02, n), Q = profile(s, TR - 0.14, n);
  for (let z = -TL; z <= TL; z += 10) {
    mat(ctx, "oklch(0.3 0.012 240)", 0.6, 0.7);
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, ay] = P[i], [bx, by] = P[i + 1], [cx, cy] = Q[i], [dx, dy] = Q[i + 1];
      ctx.quad(cx, cy, z - 0.18, cx, cy, z + 0.18, dx, dy, z + 0.18, dx, dy, z - 0.18);
      ctx.quad(ax, ay, z - 0.18, cx, cy, z - 0.18, dx, dy, z - 0.18, bx, by, z - 0.18);
      ctx.quad(ax, ay, z + 0.18, bx, by, z + 0.18, dx, dy, z + 0.18, cx, cy, z + 0.18);
    }
    mat(ctx, "oklch(0.2 0.01 60)", 0.3, 0.6); box(ctx, Math.min(s * 2.0, s * 2.16), 3.3, z - 0.2, Math.max(s * 2.0, s * 2.16), 3.5, z + 0.2);
    mat(ctx, "oklch(0.95 0.1 80)"); ctx.emissive(((z / 10) & 1) ? "oklch(0.9 0.14 75)" : "oklch(0.85 0.04 230)");
    box(ctx, Math.min(s * 1.96, s * 2.0), 3.33, z - 0.14, Math.max(s * 1.96, s * 2.0), 3.47, z + 0.14); ctx.emissive(null);
    if (f2) { // a signal box and a kilometre plate on every other ring
      mat(ctx, "oklch(0.95 0.01 90)"); if (!((z / 10) & 1)) rx(ctx, s * 2.15, z + 0.3, z + 0.7, 2.2, 2.5);
    }
  }
  if (f2) { mat(ctx, "oklch(0.18 0.01 240)"); for (let z = -TL + 2.5; z < TL; z += 2.5) if (Math.abs(((z % 10) + 10) % 10) > 0.1) rx(ctx, s * (TR - 0.01), z - 0.03, z + 0.03, BED, SPR); }
  if (s < 0) { // the sleepers, a metre apart
    mat(ctx, "oklch(0.3 0.02 50)", 0, 0.95);
    for (let z = -TL; z <= TL; z += f2 ? 1 : 2) box(ctx, -1.25, BED, z - 0.12, 1.25, -1.0, z + 0.12);
  }
}

// ── the station: a platform on +x, granite floor, marble wall with the name, columns, benches, lamps ──
function platform(ctx) {
  const f2 = ctx.lod <= 2, X0 = 1.78, X1 = 7.3, Z = 70, H = 5.6;
  mat(ctx, "oklch(0.3 0.01 250)", 0, 0.9); rx(ctx, X0, -Z, Z, BED, 0); // the platform face to the track
  ctx.albedo(pic(ctx, GRANITE)); mat(ctx, "oklch(0.72 0.01 60)", 0, 0.35); ry(ctx, 0, X0 + 0.5, X1, -Z, Z); ctx.albedo(null);
  mat(ctx, "oklch(0.92 0.005 90)", 0, 0.4); ry(ctx, 0, X0, X0 + 0.35, -Z, Z);
  mat(ctx, "oklch(0.8 0.16 85)", 0, 0.5); ry(ctx, 0, X0 + 0.35, X0 + 0.5, -Z, Z); // the yellow line
  ctx.albedo(pic(ctx, TILE)); mat(ctx, "oklch(0.9 0.02 80)", 0, 0.3); rx(ctx, X1, -Z, Z, 0, H); for (const e of [-1, 1]) rz(ctx, e * Z, X0, X1, 0, H); ctx.albedo(null);
  mat(ctx, "oklch(0.3 0.02 30)", 0, 0.5); rx(ctx, X1 - 0.005, -Z, Z, 0, 0.3); // the skirting
  mat(ctx, "oklch(0.25 0.04 30)", 0, 0.4); rx(ctx, X1 - 0.006, -Z, Z, 2.7, 3.7); // the name band behind the letters
  mat(ctx, "oklch(0.78 0.03 80)", 0, 0.6); ry(ctx, H, 0, X1, -Z, Z); // the ceiling, closing the vault over the train
  mat(ctx, "oklch(0.7 0.03 80)", 0, 0.6); for (let z = -Z; z < Z; z += 4) box(ctx, 0, H - 0.25, z, X1, H, z + 0.25);
  for (let z = -60; z <= 60; z += 12) { // marble columns with bronze capitals
    mat(ctx, "oklch(0.86 0.02 60)", 0.05, 0.3); box(ctx, 4.25, 0, z - 0.4, 5.05, H - 0.4, z + 0.4);
    mat(ctx, "oklch(0.55 0.08 70)", 0.7, 0.35); box(ctx, 4.15, H - 0.4, z - 0.5, 5.15, H - 0.25, z + 0.5); box(ctx, 4.18, 0, z - 0.47, 5.12, 0.25, z + 0.47);
    mat(ctx, "oklch(0.95 0.06 85)"); ctx.emissive("oklch(0.95 0.1 80)"); // the lamp: a globe under the ceiling
    if (f2) cylY(ctx, 3.0, z + 6, 0.25, H - 1.0, H - 0.5, 8); else box(ctx, 2.75, H - 1.0, z + 5.75, 3.25, H - 0.5, z + 6.25);
    ctx.emissive(null); mat(ctx, "oklch(0.5 0.08 70)", 0.7, 0.35); box(ctx, 2.99, H - 0.5, z + 5.99, 3.01, H, z + 6.01);
  }
  for (const z of [-42, -18, 18, 42]) { // oak benches against the wall
    mat(ctx, "oklch(0.45 0.08 55)", 0, 0.6); box(ctx, 6.4, 0.4, z - 1.2, 6.95, 0.48, z + 1.2); box(ctx, 6.95, 0.48, z - 1.2, 7.05, 1.0, z + 1.2);
    mat(ctx, "oklch(0.3 0.02 50)", 0.5, 0.5); for (const d of [-1, 1]) box(ctx, 6.45, 0, z + d * 1.05 - 0.05, 6.9, 0.4, z + d * 1.05 + 0.05);
  }
}
function platformCollider() {
  const out = [B(1.78, -1.1, -70, 7.3, 0, 70), B(7.3, 0, -70, 7.6, 5.6, 70), B(1.78, 0, -70.3, 7.3, 5.6, -70), B(1.78, 0, 70, 7.3, 5.6, 70.3)];
  for (let z = -60; z <= 60; z += 12) out.push(B(4.25, 0, z - 0.4, 5.05, 5.6, z + 0.4));
  for (const z of [-42, -18, 18, 42]) out.push(B(6.4, 0, z - 1.2, 7.05, 0.48, z + 1.2));
  return out;
}

export function geometry(ctx) {
  const p = ctx.params ?? {};
  switch (p.kind) {
    case "car": return car(ctx, p.cab ?? 0);
    case "gang": return gang(ctx);
    case "door": return door(ctx);
    case "side": return side(ctx);
    case "tunnel": return tunnel(ctx);
    case "wallE": return wallE(ctx);
    case "ribs": return ribs(ctx, p.side ?? -1);
    case "platform": return platform(ctx);
  }
}
export function collider(ctx) {
  const p = ctx.params ?? {};
  switch (p.kind) {
    case "car": return carCollider(p.cab ?? 0);
    case "gang": return gangCollider();
    case "door": return { kind: "box", width: 1.24, height: 2.0, depth: 0.06, center: [0, 1.0, 0] };
    case "side": return { kind: "box", width: 0.06, height: 2.0, depth: 1.3, center: [0, 1.0, 0] };
    case "tunnel": return tunnelCollider();
    case "wallE": return wallECollider();
    case "platform": return platformCollider();
  }
  return null;
}
