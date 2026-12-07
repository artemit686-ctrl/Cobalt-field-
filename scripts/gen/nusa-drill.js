// НУСА: небольшая буровая установка в центре кратера (creator 2026-12-07). params.part:
//  "frame": skid base, a 4 m four-leg derrick with braces, crown block and sheave, the diesel motor with exhaust and belt guard,
//           a gearbox at the rotary table, and the control pedestal at the front (−Z) where the panel object sits.
//  "bit":   the turning drill string: a kelly pipe 4.8 m with collars, a fluted auger and a tri-cone bit at its foot (origin = bit tip).
// Worn safety-yellow paint over rust, dark steel, hazard stripes. Levels: 1 bolts and braces, 3 the big forms, 4–5 a few boxes.
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const YEL = "oklch(0.68 0.13 78)", YEL2 = "oklch(0.58 0.11 70)", RUST = "oklch(0.42 0.08 45)", STEEL = "oklch(0.42 0.01 250)", DARK = "oklch(0.24 0.01 250)", BLACK = "oklch(0.15 0.005 250)", RED = "oklch(0.5 0.18 28)";
function tube(ctx, P, R, n, col, capA = true, capB = true) {
  let side = null; const rings = P.map((c, i) => {
    const t = norm(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]));
    if (!side) { const ref = Math.abs(t[1]) > 0.7 ? [0, 0, -1] : [0, 1, 0]; side = norm(cross(t, ref)); }
    else { const d = side[0] * t[0] + side[1] * t[1] + side[2] * t[2]; side = norm(sub(side, mul(t, d))); }
    const up = cross(side, t);
    return Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2; return add(c, add(mul(side, Math.cos(a) * R[i]), mul(up, Math.sin(a) * R[i]))); });
  });
  let last = null; const paint = (p, i) => { const c = typeof col === "function" ? col(p, i) : col; if (c !== last) { ctx.color(c); last = c; } };
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) { const a = rings[i][k], b = rings[i][(k + 1) % n], c = rings[i + 1][(k + 1) % n], d = rings[i + 1][k]; paint(mul(add(add(a, b), add(c, d)), 0.25), i); ctx.quad(...a, ...d, ...c, ...b); }
  const cap = (ring, c, end) => { paint(c, end ? rings.length : -1); for (let k = 0; k < n; k++) { const p = ring[k], q = ring[(k + 1) % n]; end ? ctx.tri(...c, ...q, ...p) : ctx.tri(...c, ...p, ...q); } };
  if (capA) cap(rings[0], P[0], false); if (capB) cap(rings[rings.length - 1], P[P.length - 1], true);
}
// a bevelled box: six faces with a chamfer band, x0..x1 etc.
function box(ctx, x0, y0, z0, x1, y1, z1, col, bev = 0.02) {
  if (col) ctx.color(col); const b = Math.min(bev, (x1 - x0) / 3, (y1 - y0) / 3, (z1 - z0) / 3);
  const q = (...v) => ctx.quad(...v);
  q(x0 + b, y1, z0 + b, x0 + b, y1, z1 - b, x1 - b, y1, z1 - b, x1 - b, y1, z0 + b); // top
  q(x0 + b, y0, z0 + b, x1 - b, y0, z0 + b, x1 - b, y0, z1 - b, x0 + b, y0, z1 - b); // bottom
  q(x0 + b, y0 + b, z0, x0 + b, y1 - b, z0, x1 - b, y1 - b, z0, x1 - b, y0 + b, z0); // front −z
  q(x1 - b, y0 + b, z1, x1 - b, y1 - b, z1, x0 + b, y1 - b, z1, x0 + b, y0 + b, z1); // back
  q(x0, y0 + b, z1 - b, x0, y1 - b, z1 - b, x0, y1 - b, z0 + b, x0, y0 + b, z0 + b); // left
  q(x1, y0 + b, z0 + b, x1, y1 - b, z0 + b, x1, y1 - b, z1 - b, x1, y0 + b, z1 - b); // right
  if (b > 0.004) { // chamfers along the top and the verticals
    q(x0 + b, y1, z0 + b, x1 - b, y1, z0 + b, x1 - b, y1 - b, z0, x0 + b, y1 - b, z0);
    q(x1 - b, y1, z1 - b, x0 + b, y1, z1 - b, x0 + b, y1 - b, z1, x1 - b, y1 - b, z1);
    q(x0 + b, y1, z1 - b, x0 + b, y1, z0 + b, x0, y1 - b, z0 + b, x0, y1 - b, z1 - b);
    q(x1 - b, y1, z0 + b, x1 - b, y1, z1 - b, x1, y1 - b, z1 - b, x1, y1 - b, z0 + b);
    for (const [xa, za, xb, zb] of [[x0 + b, z0, x0, z0 + b], [x1, z0 + b, x1 - b, z0], [x1 - b, z1, x1, z1 - b], [x0, z1 - b, x0 + b, z1]]) q(xa, y0 + b, za, xa, y1 - b, za, xb, y1 - b, zb, xb, y0 + b, zb);
  }
}
const rod = (ctx, a, b, r, n, col) => tube(ctx, [a, b], [r, r], n, col);
const H = 4.0, BASE = 1.15, TOP = 0.32, DECK = 0.32;
function frame(ctx, lod) {
  const n = lod >= 3 ? 6 : 10, fine = lod < 3;
  ctx.flat(); ctx.metalness(0.55); ctx.roughness(0.6);
  // skids and the deck plate
  for (const sx of [-1, 1]) box(ctx, sx * 1.25 - 0.12, 0, -1.55, sx * 1.25 + 0.12, 0.2, 1.55, DARK, 0.03);
  ctx.albedo("cdn/texture-rusty-diamond-plate-steel.png"); box(ctx, -1.4, 0.2, -1.5, 1.4, DECK, 1.5, "oklch(0.82 0.03 60)", 0.02); ctx.albedo(null);
  // derrick: four legs leaning to the crown, hazard bands at the foot
  const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  ctx.albedo("cdn/texture-chipped-yellow-paint-rusty-metal.png");
  for (const [sx, sz] of legs) { const a = [sx * BASE, DECK, sz * BASE], b = [sx * TOP, H, sz * TOP];
    tube(ctx, [a, add(a, mul(sub(b, a), 0.08)), b], [0.07, 0.065, 0.055], lod >= 3 ? 4 : 6, (p, i) => (i === 0 ? BLACK : YEL)); }
  // braces: rungs on every side, X braces on the side faces
  if (lod < 4) for (let k = 1; k <= (fine ? 4 : 2); k++) { const t = k / (fine ? 4.6 : 2.8), y = DECK + (H - DECK) * t, w = BASE + (TOP - BASE) * t;
    for (let i = 0; i < 4; i++) { const [ax, az] = legs[i], [bx, bz] = legs[(i + 1) % 4]; if (i === 0 && k === 1) continue; // the front stays open at the bottom for the pipe
      rod(ctx, [ax * w, y, az * w], [bx * w, y, bz * w], 0.035, 5, YEL2);
      if (fine && k < 4 && (i === 1 || i === 3)) { const t2 = (k + 1) / 4.6, y2 = DECK + (H - DECK) * t2, w2 = BASE + (TOP - BASE) * t2; rod(ctx, [ax * w, y, az * w], [bx * w2, y2, bz * w2], 0.025, 4, YEL2); } } }
  ctx.albedo(null);
  // crown block: a box on top with the sheave wheel and its hazard stripes
  box(ctx, -0.45, H - 0.05, -0.45, 0.45, H + 0.22, 0.45, DARK, 0.03);
  ctx.metalness(0.8); tube(ctx, [[-0.12, H + 0.45, 0], [0.12, H + 0.45, 0]], [0.3, 0.3], n + 4, STEEL); tube(ctx, [[-0.14, H + 0.45, 0], [0.14, H + 0.45, 0]], [0.12, 0.12], n, BLACK); ctx.metalness(0.55);
  box(ctx, -0.18, H + 0.2, -0.06, 0.18, H + 0.4, 0.06, YEL);
  // rotary table + gearbox around the pipe, the guide collar halfway up
  tube(ctx, [[0, DECK, 0], [0, DECK + 0.32, 0]], [0.42, 0.38], n + 4, DARK); tube(ctx, [[0, DECK + 0.32, 0], [0, DECK + 0.38, 0]], [0.3, 0.22], n + 4, STEEL);
  box(ctx, 0.35, DECK, -0.3, 0.85, DECK + 0.45, 0.3, YEL2, 0.04);
  if (lod < 4) { box(ctx, -0.3, 2.2, -0.3, 0.3, 2.32, 0.3, DARK, 0.02); for (const [sx, sz] of legs) rod(ctx, [sx * 0.25, 2.26, sz * 0.25], [sx * (BASE + (TOP - BASE) * 0.5), 2.26, sz * (BASE + (TOP - BASE) * 0.5)], 0.025, 4, DARK); }
  // the diesel: a block on the right with a belt guard to the gearbox, exhaust stack, radiator grille
  ctx.albedo("cdn/texture-chipped-yellow-paint-rusty-metal.png");
  box(ctx, 1.0, DECK, 0.1, 1.95, DECK + 0.85, 1.35, YEL, 0.05); box(ctx, 1.05, DECK + 0.85, 0.2, 1.9, DECK + 0.95, 1.25, YEL2, 0.03);
  ctx.albedo(null);
  box(ctx, 1.0, DECK + 0.1, -0.05, 1.95, DECK + 0.75, 0.1, BLACK, 0.01); // radiator face
  if (fine) for (let i = 0; i < 7; i++) box(ctx, 1.05 + i * 0.13, DECK + 0.14, -0.09, 1.09 + i * 0.13, DECK + 0.72, -0.05, STEEL, 0);
  box(ctx, 0.8, DECK + 0.25, -0.15, 1.02, DECK + 0.7, 0.55, DARK, 0.03); // belt guard
  tube(ctx, [[1.75, DECK + 0.95, 1.1], [1.75, DECK + 1.9, 1.1], [1.75, DECK + 2.05, 1.0]], [0.07, 0.07, 0.07], n, (p, i) => (i >= 1 ? BLACK : RUST));
  // fuel tank on the left
  ctx.metalness(0.4); tube(ctx, [[-1.95, DECK + 0.42, 0.2], [-1.95, DECK + 0.42, 1.3]], [0.36, 0.36], n + 2, RED); ctx.metalness(0.55);
  for (const z of [0.35, 1.15]) box(ctx, -2.2, DECK, z - 0.05, -1.7, DECK + 0.12, z + 0.05, DARK, 0.01);
  if (fine) rod(ctx, [-1.6, DECK + 0.42, 0.8], [-0.45, DECK + 0.2, 0.3], 0.03, 5, BLACK); // fuel line
  // control pedestal at the front: a post and a slanted desk the panel object sits on (panel at y 1.0, z −2.0)
  box(ctx, -0.12, 0, -2.08, 0.12, 0.95, -1.88, DARK, 0.02);
  box(ctx, -0.46, 0.92, -2.12, 0.46, 1.0, -1.84, YEL2, 0.02);
  if (fine) { rod(ctx, [0.1, 0.5, -1.92], [0.5, DECK + 0.3, -0.3], 0.025, 5, BLACK); // cable to the gearbox
    ctx.emissive(2.5, 0.4, 0.1); box(ctx, 0.36, 1.0, -2.0, 0.42, 1.06, -1.94, "#ff5020", 0); ctx.emissive(null); } // the warning lamp
  // hazard tape on the front skid ends
  ctx.color(BLACK);
  ctx.metalness(null); ctx.roughness(null);
}
function bit(ctx, lod) {
  const n = lod >= 3 ? 6 : 10, fine = lod < 3;
  ctx.smooth(); ctx.metalness(0.85); ctx.roughness(0.35);
  // tri-cone bit: three toothed cones under a body
  tube(ctx, [[0, 0.18, 0], [0, 0.42, 0]], [0.17, 0.12], n, DARK);
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283, c = [Math.cos(a) * 0.08, 0.14, Math.sin(a) * 0.08];
    tube(ctx, [add(c, [0, 0.06, 0]), [Math.cos(a) * 0.04, 0.0, Math.sin(a) * 0.04]], [0.08, 0.01], n, (p, k) => (k < 0 ? STEEL : "oklch(0.55 0.02 80)")); }
  // fluted auger: a helical blade round the shaft, the flutes show the turn
  tube(ctx, [[0, 0.4, 0], [0, 1.6, 0]], [0.07, 0.07], n, STEEL, false, false);
  const turns = fine ? 36 : 14; ctx.flat();
  for (let i = 0; i < turns; i++) { const a0 = i / turns * 6.283 * 3, a1 = (i + 1) / turns * 6.283 * 3, y0 = 0.42 + i / turns * 1.15, y1 = 0.42 + (i + 1) / turns * 1.15;
    ctx.color(i % 6 < 3 ? STEEL : "oklch(0.5 0.015 250)");
    ctx.quad(Math.cos(a0) * 0.07, y0, Math.sin(a0) * 0.07, Math.cos(a0) * 0.19, y0 - 0.02, Math.sin(a0) * 0.19, Math.cos(a1) * 0.19, y1 - 0.02, Math.sin(a1) * 0.19, Math.cos(a1) * 0.07, y1, Math.sin(a1) * 0.07); }
  ctx.smooth();
  // kelly: a square pipe with a painted stripe that reads as it turns, collars every metre
  ctx.flat(); const k = 0.075;
  for (let s = 0; s < 4; s++) { const a0 = s / 4 * 6.283 + 0.785, a1 = (s + 1) / 4 * 6.283 + 0.785, c0 = [Math.cos(a0) * k * 1.41, Math.sin(a0) * k * 1.41], c1 = [Math.cos(a1) * k * 1.41, Math.sin(a1) * k * 1.41];
    ctx.color(s === 0 ? RED : s === 2 ? YEL : STEEL); ctx.quad(c0[0], 1.6, c0[1], c0[0], 4.8, c0[1], c1[0], 4.8, c1[1], c1[0], 1.6, c1[1]); }
  ctx.smooth();
  for (const y of fine ? [1.6, 2.6, 3.6, 4.6] : [1.6, 4.6]) tube(ctx, [[0, y, 0], [0, y + 0.14, 0]], [0.13, 0.13], n, DARK);
  ctx.metalness(null); ctx.roughness(null);
}
function hull(ctx) { // level 5: deck, a four-sided spire for the derrick, the motor block
  box(ctx, -1.4, 0, -1.5, 1.4, DECK, 1.5, DARK, 0); box(ctx, 1.0, DECK, 0.1, 1.95, DECK + 0.95, 1.35, YEL, 0);
  tube(ctx, [[0, DECK, 0], [0, H + 0.2, 0]], [BASE * 1.3, TOP * 1.3], 4, YEL2, false, true);
}
export function geometry(ctx) { const lod = ctx.lod ?? 1, bitP = ctx.params?.part === "bit"; if (lod >= 5) return bitP ? (ctx.color(STEEL), tube(ctx, [[0, 0, 0], [0, 4.8, 0]], [0.12, 0.1], 4, STEEL)) : hull(ctx); (bitP ? bit : frame)(ctx, lod); }
export function collider(ctx) {
  if (ctx.params?.part === "bit") return null;
  return [{ kind: "box", width: 2.9, height: DECK, depth: 3.1, center: [0, DECK / 2, 0] }, { kind: "box", width: 2.2, height: H - DECK, depth: 2.2, center: [0, DECK + (H - DECK) / 2, 0] },
    { kind: "box", width: 1.0, height: 1.0, depth: 1.3, center: [1.48, DECK + 0.5, 0.72] }, { kind: "box", width: 0.25, height: 1.0, depth: 0.25, center: [0, 0.5, -1.98] }];
}
