// СЕВЕР-9 props (CONFLICT ZONE raid): one script, params.kind picks the piece; each piece is one merged primitive.
// radar · an2 · icebreaker · tank · piperack · mast · screens · fence · truck · pile · flarepost · ventshaft · crane · runway
// Front is −Z. Feet at the ground. collider(ctx) emits the few solids a body meets.
import { box, cylZ, cylY, blob } from "./shapes.js";
const RUST = "cdn/texture-worn-painted-steel-plate-light-grey.png", CONC = "cdn/texture-weathered-concrete-wall.png",
  PLANK = "cdn/texture-weathered-wood-planks.png", SIDING = "cdn/texture-faded-red-painted-metal-siding.png";
const h01 = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const SNOW = "oklch(0.96 0.01 240)";
// a square beam between two points, r = half side
function beam(ctx, ax, ay, az, bx, by, bz, r) {
  let dx = bx - ax, dy = by - ay, dz = bz - az; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
  const ux = Math.abs(dy) < 0.9 ? 0 : 1, uy = Math.abs(dy) < 0.9 ? 1 : 0;
  let s1x = dy * 0 - dz * uy, s1y = dz * ux - dx * 0, s1z = dx * uy - dy * ux; const m = Math.hypot(s1x, s1y, s1z) || 1; s1x /= m; s1y /= m; s1z /= m;
  const s2x = dy * s1z - dz * s1y, s2y = dz * s1x - dx * s1z, s2z = dx * s1y - dy * s1x;
  const c = [0, 1, 2, 3].map((k) => { const a = Math.PI / 4 + k * Math.PI / 2, co = Math.cos(a) * r * 1.414, si = Math.sin(a) * r * 1.414; return [s1x * co + s2x * si, s1y * co + s2y * si, s1z * co + s2z * si]; });
  for (let k = 0; k < 4; k++) { const p = c[k], q = c[(k + 1) % 4];
    ctx.quad(ax + p[0], ay + p[1], az + p[2], ax + q[0], ay + q[1], az + q[2], bx + q[0], by + q[1], bz + q[2], bx + p[0], by + p[1], bz + p[2]); }
}
// a loft through sections [{ z, pts: [[x, y]…] ccw }] sorted by z; caps both ends
function loft(ctx, S, cap = true) {
  for (let s = 0; s < S.length - 1; s++) { const A = S[s], B = S[s + 1], n = A.pts.length;
    for (let i = 0; i < n; i++) { const a = A.pts[i], b = A.pts[(i + 1) % n], c = B.pts[(i + 1) % n], d = B.pts[i];
      ctx.quad(a[0], a[1], A.z, b[0], b[1], A.z, c[0], c[1], B.z, d[0], d[1], B.z); } }
  if (!cap) return;
  for (const [S0, sg] of [[S[0], -1], [S[S.length - 1], 1]]) { const n = S0.pts.length; let cx = 0, cy = 0; for (const p of S0.pts) { cx += p[0] / n; cy += p[1] / n; }
    for (let i = 0; i < n; i++) { const a = S0.pts[i], b = S0.pts[(i + 1) % n]; sg > 0 ? ctx.tri(cx, cy, S0.z, a[0], a[1], S0.z, b[0], b[1], S0.z) : ctx.tri(cx, cy, S0.z, b[0], b[1], S0.z, a[0], a[1], S0.z); } }
}
const oct = (w, h, cy, n = 8, e = 0.6) => Array.from({ length: n }, (_, k) => { const a = (k + 0.5) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [w * Math.sign(c) * Math.abs(c) ** e, cy + h * Math.sign(s) * Math.abs(s) ** e]; });
// a transformed emitter: shapes.js helpers draw through it
const xform = (ctx, T) => ({ quad: (...v) => { const o = []; for (let i = 0; i < 12; i += 3) o.push(...T(v[i], v[i + 1], v[i + 2])); ctx.quad(...o); },
  tri: (...v) => { const o = []; for (let i = 0; i < 9; i += 3) o.push(...T(v[i], v[i + 1], v[i + 2])); ctx.tri(...o); } });
function painter(ctx, solid) {
  const low = ctx.quality === "low";
  return { tex: (t) => { if (!solid) ctx.albedo(t && ctx.lod <= 2 && !low ? t : null); }, col: (c) => { if (!solid) ctx.color(c); },
    met: (v) => { if (!solid) ctx.metalness(v == null ? v : Math.min(v, 0.12)); }, rough: (v) => { if (!solid) ctx.roughness(v); } };
}

// ---- radar: a lattice tower 16 m, platform, a faceted radome, a ladder, footings and a cable hut ----
function radar(ctx, solid) {
  const { tex, col, met } = painter(ctx, solid), mid = ctx.lod <= 2, H = 16, B = 3, Tt = 1.6, leg = (y) => B + (Tt - B) * y / H;
  tex(CONC); col("oklch(0.66 0.01 240)");
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(ctx, sx * B - 0.5, 0, sz * B - 0.5, sx * B + 0.5, 0.6, sz * B + 0.5);
  if (solid) { for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(ctx, sx * B - 0.25, 0, sz * B - 0.25, sx * B + 0.25, H, sz * B + 0.25); box(ctx, -1.6, 0, 3.6, 1.6, 2.6, 6.4); return; }
  tex(null); col("oklch(0.5 0.08 35)"); met(0.6);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) beam(ctx, sx * B, 0.5, sz * B, sx * Tt, H, sz * Tt, 0.1);
  const lv = [0.5, 4.2, 7.7, 10.9, 13.7, H];
  for (let i = 0; i < lv.length; i++) { const y = lv[i], b = leg(y);
    for (const [a, c] of [[[-b, -b], [b, -b]], [[b, -b], [b, b]], [[b, b], [-b, b]], [[-b, b], [-b, -b]]]) {
      beam(ctx, a[0], y, a[1], c[0], y, c[1], 0.06);
      if (i < lv.length - 1 && mid) { const y2 = lv[i + 1], b2 = leg(y2), f = b2 / b; beam(ctx, a[0], y, a[1], c[0] * f, y2, c[1] * f, 0.04); beam(ctx, c[0], y, c[1], a[0] * f, y2, a[1] * f, 0.04); } } }
  // the platform, grating, rail, the dome on its ring
  col("oklch(0.38 0.02 40)"); box(ctx, -2.6, H, -2.6, 2.6, H + 0.18, 2.6);
  col("oklch(0.5 0.08 35)");
  if (mid) for (const [a, c] of [[[-2.6, -2.6], [2.6, -2.6]], [[2.6, -2.6], [2.6, 2.6]], [[2.6, 2.6], [-2.6, 2.6]], [[-2.6, 2.6], [-2.6, -2.6]]]) { beam(ctx, a[0], H + 1.1, a[1], c[0], H + 1.1, c[1], 0.035); beam(ctx, a[0], H + 0.6, a[1], c[0], H + 0.6, c[1], 0.025); for (let t = 0; t <= 1; t += 0.25) beam(ctx, a[0] + (c[0] - a[0]) * t, H + 0.18, a[1] + (c[1] - a[1]) * t, a[0] + (c[0] - a[0]) * t, H + 1.1, a[1] + (c[1] - a[1]) * t, 0.03); }
  met(null); col("oklch(0.55 0.01 240)"); cylY(ctx, 0, 0, 2.2, H + 0.18, H + 0.9, 16);
  const R = 3.1, cy = H + 2.4, NS = mid ? 16 : 10, NR = mid ? 8 : 5;
  for (let j = 0; j < NR; j++) for (let i = 0; i < NS; i++) { // facets alternate in tone: the panels of a weathered radome
    const t0 = -0.35 + (j / NR) * (Math.PI / 2 + 0.35), t1 = -0.35 + ((j + 1) / NR) * (Math.PI / 2 + 0.35), p0 = i / NS * Math.PI * 2, p1 = (i + 1) / NS * Math.PI * 2;
    const P = (t, p) => [Math.cos(t) * Math.cos(p) * R, cy + Math.sin(t) * R, Math.cos(t) * Math.sin(p) * R];
    const g = h01(i * 31 + j * 7); col(j >= NR - 2 && g > 0.3 ? SNOW : `oklch(${0.84 + g * 0.08} ${0.005 + (j < 2 ? 0.02 : 0)} ${j < 2 ? 60 : 240})`);
    const a = P(t0, p0), b = P(t0, p1), c = P(t1, p1), d = P(t1, p0); ctx.quad(...a, ...d, ...c, ...b);
  }
  // the ladder up the -z,-x leg, a cage at the top; a cable hut at the foot, cables up the leg
  if (mid) { col("oklch(0.32 0.02 40)"); met(0.6);
    for (const dx of [-0.25, 0.25]) beam(ctx, dx, 0.6, -B - 0.15, dx, H, -Tt - 0.15, 0.025);
    if (ctx.lod <= 1) for (let y = 0.9; y < H; y += 0.35) { const zz = -(B + (Tt - B) * y / H) - 0.15; box(ctx, -0.25, y, zz - 0.015, 0.25, y + 0.03, zz + 0.015); }
    col("oklch(0.15 0.01 240)"); for (const dx of [0.6, 0.7]) beam(ctx, B - 0.2 + dx * 0.1, 0.6, B - 0.2, Tt - 0.1, H, Tt - 0.1, 0.03); met(null); }
  tex(SIDING); col("oklch(0.62 0.07 40)"); box(ctx, -1.5, 0, 3.7, 1.5, 2.4, 6.3); tex(RUST); col("oklch(0.7 0.03 60)"); box(ctx, -1.7, 2.4, 3.5, 1.7, 2.6, 6.5);
  tex(null); col(SNOW); box(ctx, -1.6, 2.6, 3.6, 1.6, 2.72, 6.4); col("oklch(0.3 0.02 60)"); box(ctx, -0.45, 0.05, 3.66, 0.45, 2.0, 3.7);
  col("oklch(0.45 0.18 28)"); cylY(ctx, 0, 0, 0.12, cy + R - 0.1, cy + R + 0.3, 8); // the obstruction beacon
}

// ---- an2: a broken An-2 biplane: left main gear folded, lower left wing snapped, prop bent ----
function an2(ctx, solid) {
  const { tex, col, met } = painter(ctx, solid), mid = ctx.lod <= 2;
  const T = (x, y, z) => [x, y - 0.1 * (z + 2.6) + 0.085 * x, z], E = xform(ctx, T);
  if (solid) { box(E, -0.85, 1.0, -6.2, 0.85, 3.0, 5.8); box(E, -7, 0.95, -3.0, 7, 1.25, -0.9); box(ctx, -9, 3.3, -3.4, 9, 3.6, -1.0); return; }
  const RED = "oklch(0.55 0.15 32)", GREY = "oklch(0.74 0.01 240)";
  // fuselage: a loft of rounded sections, the red cheat line along it, cockpit glazing
  col(GREY); met(0.4); tex(RUST);
  const S = [[-6.0, 0.55, 0.55, 1.9], [-5.0, 0.72, 0.78, 1.95], [-3.6, 0.82, 1.0, 2.05], [-1.0, 0.84, 1.02, 2.0], [2.0, 0.72, 0.85, 2.1], [4.5, 0.45, 0.55, 2.35], [6.2, 0.16, 0.25, 2.6]]
    .map(([z, w, h, cy]) => ({ z, pts: oct(w, h, cy, mid ? 12 : 8).map(([x, y]) => [x, y]) }));
  const ES = S.map((s) => ({ z: s.z, pts: s.pts })); loft({ quad: (...v) => E.quad(...v), tri: (...v) => E.tri(...v) }, ES);
  tex(null); col(RED); box(E, -0.86, 1.95, -5.0, 0.86, 2.15, 4.4); // cheat line
  col("oklch(0.25 0.02 230)"); box(E, -0.75, 2.55, -4.6, 0.75, 3.0, -3.1); // windshield
  col("oklch(0.3 0.02 230)"); for (let z = -2.6; z < 2.2; z += 0.9) for (const s of [-1, 1]) box(E, s * 0.86 - 0.03, 2.25, z, s * 0.86 + 0.03, 2.6, z + 0.45); // cabin windows
  col("oklch(0.25 0.01 240)"); box(E, 0.82, 1.3, 0.6, 0.88, 2.9, 1.8); // the cargo door, sprung
  // engine cowl and a bent four-blade prop
  col("oklch(0.3 0.01 240)"); met(0.7); cylZ(E, 0, 1.9, 0.62, -6.6, -5.9, 14); col("oklch(0.18 0.01 240)"); cylZ(E, 0, 1.9, 0.25, -6.9, -6.6, 8);
  col("oklch(0.22 0.01 240)");
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.3, bend = k === 1 ? 0.6 : k === 2 ? 0.35 : 0; const tx = Math.cos(a) * 1.7, ty = 1.9 + Math.sin(a) * 1.7;
    const p0 = T(0, 1.9, -6.95), p1 = T(tx * 0.6, 1.9 + (ty - 1.9) * 0.6, -6.95), p2 = T(tx, ty, -6.95 + bend);
    beam(ctx, ...p0, ...p1, 0.07); beam(ctx, ...p1, ...p2, 0.06); }
  met(0.3);
  // upper wing whole, lower right whole, lower left snapped at the strut and drooped to the snow
  const wing = (x0, x1, y, z0, z1, th) => { tex(null); col(GREY); box(E, x0, y, z0, x1, y + th, z1); col(SNOW); box(E, x0 + 0.1, y + th, z0 + 0.15, x1 - 0.1, y + th + 0.12, z1 - 0.15);
    col(RED); box(E, x0 - 0.02, y - 0.01, z0 - 0.02, x0 + 0.6, y + th + 0.01, z1 + 0.02); box(E, x1 - 0.6, y - 0.01, z0 - 0.02, x1 + 0.02, y + th + 0.01, z1 + 0.02); };
  wing(-9.1, 9.1, 3.55, -3.4, -1.0, 0.16); wing(0.8, 7.1, 1.05, -3.0, -0.9, 0.14); wing(-3.2, -0.8, 1.05, -3.0, -0.9, 0.14);
  { const r = T(-3.2, 1.05, -2), q = [[-3.2, 0], [-7.0, -1.3]]; col(GREY); // the snapped panel: hinged down from -3.2 to the ground
    const hy = r[1], gy = 0.15, A = [-3.2, hy], Bp = [-7.0, gy];
    for (const [z0, z1] of [[-3.0, -0.9]]) { ctx.quad(A[0], A[1] + 0.14, z0, A[0], A[1] + 0.14, z1, Bp[0], Bp[1] + 0.14, z1, Bp[0], Bp[1] + 0.14, z0); ctx.quad(A[0], A[1], z0, Bp[0], Bp[1], z0, Bp[0], Bp[1], z1, A[0], A[1], z1);
      col(SNOW); ctx.quad(A[0] - 0.2, A[1] + 0.24, z0 + 0.2, A[0] - 0.2, A[1] + 0.24, z1 - 0.2, Bp[0] + 0.3, Bp[1] + 0.3, z1 - 0.2, Bp[0] + 0.3, Bp[1] + 0.3, z0 + 0.2); } void q; }
  col("oklch(0.3 0.01 240)"); met(0.6); // I-struts, wire braces
  for (const x of [-5.2, 5.2]) for (const z of [-2.8, -1.2]) { const a = T(x, x < 0 ? 0.9 : 1.2, z), b = T(x, 3.55, z); if (x < 0) { beam(ctx, a[0], 3.55 - 1.5 + a[1] * 0, a[2], ...b, 0.05); } else beam(ctx, ...a, ...b, 0.05); }
  if (mid) for (const s of [-1, 1]) { const a = T(s * 0.9, 1.2, -2), b = T(s * 5.2, 3.55, -2); beam(ctx, ...a, ...b, 0.015); }
  // tail: stabilizer, fin with the red band, rudder
  tex(null); col(GREY); box(E, -3.6, 2.45, 4.6, 3.6, 2.6, 6.0); col(RED); box(E, -3.62, 2.44, 5.5, 3.62, 2.61, 6.0);
  col(GREY); ctx.quad(...T(0.05, 2.6, 4.2), ...T(0.05, 2.6, 6.4), ...T(0.05, 4.6, 6.6), ...T(0.05, 4.3, 5.6)); ctx.quad(...T(-0.05, 2.6, 4.2), ...T(-0.05, 4.3, 5.6), ...T(-0.05, 4.6, 6.6), ...T(-0.05, 2.6, 6.4));
  col(RED); box(E, -0.07, 3.7, 5.2, 0.07, 4.0, 6.5);
  // gear: right leg standing, left leg folded under, tail wheel; wheels half in a drift
  col("oklch(0.28 0.01 240)"); met(0.6);
  { const a = T(0.6, 1.3, -2.6), b = [1.6, 0.45, -2.6]; beam(ctx, ...a, ...b, 0.07); cylZ(ctx, 0, 0, 0, 0, 0, 3); }
  col("oklch(0.12 0.01 240)"); met(null);
  const wheel = (x, y, z, r, w) => { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, b = (i + 1) / 12 * Math.PI * 2; ctx.quad(x - w, y + Math.cos(a) * r, z + Math.sin(a) * r, x - w, y + Math.cos(b) * r, z + Math.sin(b) * r, x + w, y + Math.cos(b) * r, z + Math.sin(b) * r, x + w, y + Math.cos(a) * r, z + Math.sin(a) * r);
    ctx.tri(x + w, y, z, x + w, y + Math.cos(a) * r, z + Math.sin(a) * r, x + w, y + Math.cos(b) * r, z + Math.sin(b) * r); ctx.tri(x - w, y, z, x - w, y + Math.cos(b) * r, z + Math.sin(b) * r, x - w, y + Math.cos(a) * r, z + Math.sin(a) * r); } };
  wheel(1.6, 0.45, -2.6, 0.45, 0.14); wheel(-1.3, 0.3, -2.4, 0.45, 0.14); wheel(0, 0.22, 5.8, 0.22, 0.07);
  col(SNOW); ctx.smooth(); blob(ctx, -1.4, 0, -2.2, 1.6, 0.45, 1.4, 8, 3, 1); blob(ctx, 0.3, 0, 5.4, 1.2, 0.35, 1.3, 8, 3, 1); ctx.flat();
  if (ctx.lod <= 1) { col("oklch(0.18 0.01 240)"); box(E, -0.87, 2.2, -0.4, -0.86, 2.4, 0.9); col("oklch(0.9 0.01 240)"); box(E, 0.86, 1.6, 2.6, 0.87, 1.9, 4.0); } // СССР reg band, faded
}

// ---- icebreaker: a rusted hull locked in ice, deck walkable, a gangway down the starboard (+x) side ----
const IB = { L: 60, Bm: 7.2, deck: 7.4, gz: 6, grun: 13 };
function hullB(z) { const t = (z + IB.L / 2) / IB.L; // half-breadth along z: −Z is the bow
  return IB.Bm * (t < 0.3 ? Math.sin(t / 0.3 * Math.PI / 2) ** 0.8 : t > 0.88 ? 0.55 + 0.45 * Math.cos((t - 0.88) / 0.12 * Math.PI / 2) : 1); }
function icebreaker(ctx, solid) {
  const { tex, col, met } = painter(ctx, solid), mid = ctx.lod <= 2, L = IB.L, D = IB.deck;
  const zs = []; for (let z = -L / 2; z <= L / 2 + 0.01; z += mid ? 2.5 : 5) zs.push(z);
  if (solid) {
    for (let i = 0; i < zs.length - 1; i++) { const b = Math.min(hullB(zs[i]), hullB(zs[i + 1])); box(ctx, -b, -1, zs[i], b, D, zs[i + 1]); }
    box(ctx, -5, D, 2, 5, D + 9, 16); // the superstructure
    const gx = IB.Bm + 0.2, z0 = IB.gz - 0.7, z1 = IB.gz + 0.7, run = IB.grun; // the gangway ramp from ice to deck, its rail
    const H = (i, j, k) => [gx + (1 - i) * run, j ? i * D + 0.03 : 0, k ? z1 : z0];
    ctx.quad(...H(0, 1, 0), ...H(0, 1, 1), ...H(1, 1, 1), ...H(1, 1, 0)); ctx.quad(...H(0, 0, 0), ...H(1, 0, 0), ...H(1, 0, 1), ...H(0, 0, 1));
    ctx.quad(...H(0, 0, 0), ...H(0, 1, 0), ...H(1, 1, 0), ...H(1, 0, 0)); ctx.quad(...H(0, 0, 1), ...H(1, 0, 1), ...H(1, 1, 1), ...H(0, 1, 1));
    // bulwarks: low walls on the deck rim, open at the gangway
    for (let i = 0; i < zs.length - 1; i++) { const b = Math.min(hullB(zs[i]), hullB(zs[i + 1])); box(ctx, -b, D, zs[i], -b + 0.2, D + 1.1, zs[i + 1]);
      if (zs[i + 1] < IB.gz - 0.8 || zs[i] > IB.gz + 0.8) box(ctx, b - 0.2, D, zs[i], b, D + 1.1, zs[i + 1]); }
    return;
  }
  // hull: sections from keel below the ice to the deck, flaring; black above a red boot top, rust streaks
  const sec = (z) => { const b = hullB(z), bb = b * 0.82; return [[bb, -2], [b, 2.0], [b * 1.02, D], [-b * 1.02, D], [-b, 2.0], [-bb, -2]].map(([x, y]) => [x, y]).reverse(); };
  tex(RUST); met(0.5); col("oklch(0.3 0.02 30)");
  const S = zs.map((z) => ({ z, pts: [[0, -2], ...sec(z).slice(0, 3), ...sec(z).slice(3)].slice(1) }));
  // side panels only (the deck is drawn apart): walk the 6-point outline minus the top edge
  for (let s = 0; s < zs.length - 1; s++) { const A = sec(zs[s]), B = sec(zs[s + 1]);
    for (let i = 0; i < A.length - 1; i++) { if (A[i][1] === D && A[i + 1][1] === D) continue; const a = A[i], b = A[i + 1], c = B[i + 1], d = B[i];
      col(Math.max(a[1], b[1]) <= 2.0 ? "oklch(0.46 0.12 32)" : "oklch(0.36 0.02 40)");
      ctx.quad(a[0], a[1], zs[s], b[0], b[1], zs[s], c[0], c[1], zs[s + 1], d[0], d[1], zs[s + 1]); } }
  void S;
  // transom at the stern, deck planking, the bulwark rim
  col("oklch(0.36 0.02 40)"); { const A = sec(L / 2); ctx.quad(A[0][0], A[0][1], L / 2, A[0][0] * 0 + A[2][0], A[2][1], L / 2, A[3][0], A[3][1], L / 2, A[5][0], A[5][1], L / 2); }
  tex(PLANK); met(null); col("oklch(0.62 0.03 60)");
  for (let s = 0; s < zs.length - 1; s++) { const b0 = hullB(zs[s]), b1 = hullB(zs[s + 1]); ctx.quad(-b0, D, zs[s], -b1, D, zs[s + 1], b1, D, zs[s + 1], b0, D, zs[s]); }
  tex(RUST); met(0.5);
  for (let s = 0; s < zs.length - 1; s++) { const b0 = hullB(zs[s]), b1 = hullB(zs[s + 1]); col("oklch(0.32 0.03 35)");
    for (const sg of [-1, 1]) { if (sg > 0 && zs[s + 1] > IB.gz - 0.8 && zs[s] < IB.gz + 0.8) continue;
      const q = (x0, x1) => { ctx.quad(sg * x0, D, zs[s], sg * x0, D + 1.1, zs[s], sg * x0 * b1 / b0, D + 1.1, zs[s + 1], sg * x0 * b1 / b0, D, zs[s + 1]); };
      box(ctx, Math.min(sg * b0, sg * (b0 - 0.2)), D, zs[s], Math.max(sg * b0, sg * (b0 - 0.2)), D + 1.1, zs[s + 1]); void q; }
    if (mid) { tex(null); col(SNOW); ctx.quad(-b0 + 0.3, D + 0.06, zs[s], -b1 + 0.3, D + 0.06, zs[s + 1], -b1 + 2.2, D + 0.06, zs[s + 1], -b0 + 2.2, D + 0.06, zs[s]); tex(RUST); } }
  met(null);
  // superstructure: three tiers in faded cream, bridge windows wrapping, a red-banded funnel, masts and radar
  tex(SIDING); col("oklch(0.85 0.03 80)");
  box(ctx, -5, D, 2, 5, D + 3, 16); box(ctx, -4.4, D + 3, 3, 4.4, D + 5.8, 13); box(ctx, -5.8, D + 5.8, 2.5, 5.8, D + 8.6, 8);
  tex(null); col("oklch(0.18 0.02 230)");
  for (let x = -5.2; x < 5.2; x += 1.25) box(ctx, x, D + 6.7, 2.4, x + 0.95, D + 8.0, 2.5);
  for (const s of [-1, 1]) for (let z = 3; z < 15.5; z += 1.6) { box(ctx, s * 5 - 0.03, D + 1.3, z, s * 5 + 0.03, D + 2.2, z + 0.8); if (z < 12.5) box(ctx, s * 4.4 - 0.03, D + 4.1, z, s * 4.4 + 0.03, D + 5.0, z + 0.8); }
  col("oklch(0.2 0.01 240)"); box(ctx, -0.6, D, 1.94, 0.6, D + 2.2, 2.0); // a steel door to the deckhouse
  col(SNOW); box(ctx, -5.9, D + 8.6, 2.4, 5.9, D + 8.85, 8.1); box(ctx, -4.5, D + 5.8, 8, 4.5, D + 6.0, 13.1);
  tex(RUST); met(0.5); col("oklch(0.35 0.03 50)");
  { const fz = 11, n = 14, pts = Array.from({ length: n }, (_, k) => { const a = (k + 0.5) / n * Math.PI * 2; return [Math.cos(a) * 1.5, Math.sin(a) * 2.4]; });
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n];
      for (const [y0, y1, c] of [[D + 5.8, D + 9.5, "oklch(0.35 0.03 50)"], [D + 9.5, D + 10.6, "oklch(0.5 0.17 28)"], [D + 10.6, D + 11.6, "oklch(0.2 0.01 240)"]]) { col(c); ctx.quad(a[0], y0, fz + a[1], a[0], y1, fz + a[1], b[0], y1, fz + b[1], b[0], y0, fz + b[1]); } } }
  col("oklch(0.3 0.02 40)"); cylY(ctx, 0, 6, 0.18, D + 8.6, D + 16, 8); box(ctx, -2, D + 14, 5.9, 2, D + 14.15, 6.1); box(ctx, -1.2, D + 16, 5.6, 1.2, D + 16.25, 6.4);
  cylY(ctx, 0, -24, 0.2, D, D + 11, 8); box(ctx, -2.5, D + 8, -24.1, 2.5, D + 8.15, -23.9);
  // deck gear: hatch coamings, a derrick, bollards, a lifeboat hanging from one davit
  if (mid) { col("oklch(0.42 0.04 60)"); box(ctx, -3, D, -14, 3, D + 0.9, -8); box(ctx, -2.5, D, -21, 2.5, D + 0.7, -17); col(SNOW); box(ctx, -2.9, D + 0.9, -13.9, 2.9, D + 1.05, -8.1);
    col("oklch(0.4 0.1 50)"); beam(ctx, 0, D, -6, 0, D + 9, -6, 0.18); beam(ctx, 0, D + 1.5, -6, 0, D + 7, -15, 0.12);
    col("oklch(0.25 0.01 240)"); for (const z of [-26, -10, 20, 26]) for (const s of [-1, 1]) cylY(ctx, s * (hullB(z) - 0.9), z, 0.22, D, D + 0.7, 8);
    col("oklch(0.55 0.14 45)"); { const z0 = 3.5, z1 = 10.5; box(ctx, -6.6, D + 2.4, z0, -5.4, D + 3.4, z1); col("oklch(0.85 0.03 80)"); box(ctx, -6.5, D + 3.4, z0 + 0.3, -5.5, D + 3.6, z1 - 0.3);
      col("oklch(0.3 0.02 40)"); beam(ctx, -5, D + 3, z0 + 0.5, -6, D + 5.2, z0 + 0.5, 0.08); } }
  met(null);
  // the gangway: a stepped ramp on stringers with a rope rail, ice humped at its foot
  { const gx = IB.Bm + 0.2, z0 = IB.gz - 0.7, z1 = IB.gz + 0.7, run = IB.grun, n = 26;
    tex(PLANK); col("oklch(0.55 0.03 60)"); for (let i = 0; i < n; i++) { const x = gx + run - (i + 1) * run / n, y = (i + 1) * D / n; box(ctx, x, y - 0.12, z0, x + run / n + 0.05, y, z1); }
    tex(null); col("oklch(0.3 0.02 40)"); met(0.6); for (const z of [z0 - 0.06, z1]) { beam(ctx, gx + run, 0, z + 0.03, gx, D, z + 0.03, 0.06); beam(ctx, gx + run, 1.0, z + 0.03, gx, D + 1.0, z + 0.03, 0.03);
      for (let t = 0; t <= 1.001; t += 0.25) beam(ctx, gx + run * (1 - t), t * D, z + 0.03, gx + run * (1 - t), t * D + 1.0, z + 0.03, 0.025); } met(null); }
  // the ice that holds her: tilted floes heaped against the hull
  tex(null); ctx.smooth();
  if (ctx.lod <= 3) for (let i = 0; i < (mid ? 22 : 10); i++) { const z = -L / 2 + 2 + h01(i * 3.1) * (L - 4), s = i % 2 ? 1 : -1; if (s > 0 && Math.abs(z - IB.gz) < 3) continue;
    const x = s * (hullB(z) + 0.8 + h01(i * 7.7) * 2.2), w = 1.2 + h01(i) * 1.8, tl = 0.4 + h01(i * 5.3) * 0.6;
    col(`oklch(${0.86 + h01(i * 2.2) * 0.08} 0.025 225)`);
    const C = (a, b, c) => [x + (a ? w : -w) * 0.8, (b ? 0.25 : -0.2) + (a ? -s : s) * tl * (b ? 1 : 0) + 0.2, z + (c ? w : -w)];
    const q = (a, b, c, d) => ctx.quad(...a, ...b, ...c, ...d);
    q(C(0, 1, 0), C(0, 1, 1), C(1, 1, 1), C(1, 1, 0)); q(C(1, 0, 0), C(1, 1, 0), C(1, 1, 1), C(1, 0, 1)); q(C(0, 0, 0), C(0, 0, 1), C(0, 1, 1), C(0, 1, 0));
    q(C(0, 0, 1), C(1, 0, 1), C(1, 1, 1), C(0, 1, 1)); q(C(0, 0, 0), C(0, 1, 0), C(1, 1, 0), C(1, 0, 0)); }
  ctx.flat();
}

// ---- tank: a vertical fuel tank, params { r, h }: banded shell, cone roof, a caged ladder, a roof rail, a low bund ----
function tank(ctx, p, solid) {
  const { tex, col, met } = painter(ctx, solid), mid = ctx.lod <= 2, r = p.r ?? 4, h = p.h ?? 7, n = mid ? 20 : 12;
  if (solid) { cylY(ctx, 0, 0, r, 0, h + 1.2, 12); return; }
  tex(CONC); col("oklch(0.62 0.01 240)"); cylY(ctx, 0, 0, r + 0.3, 0, 0.4, n);
  tex(RUST); met(0.5);
  const rings = 4; for (let k = 0; k < rings; k++) { const y0 = 0.4 + k * (h - 0.4) / rings, y1 = 0.4 + (k + 1) * (h - 0.4) / rings;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, g = h01(i * 13 + k);
      col(g > 0.82 ? "oklch(0.45 0.07 45)" : p.tint ?? `oklch(${0.8 + g * 0.06} 0.01 240)`);
      ctx.quad(Math.cos(a) * r, y0, Math.sin(a) * r, Math.cos(a) * r, y1, Math.sin(a) * r, Math.cos(b) * r, y1, Math.sin(b) * r, Math.cos(b) * r, y0, Math.sin(b) * r); }
    if (mid) { col("oklch(0.55 0.02 240)"); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, R = r + 0.04; ctx.quad(Math.cos(a) * R, y1 - 0.06, Math.sin(a) * R, Math.cos(a) * R, y1 + 0.06, Math.sin(a) * R, Math.cos(b) * R, y1 + 0.06, Math.sin(b) * R, Math.cos(b) * R, y1 - 0.06, Math.sin(b) * R); } } }
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; // the roof cone, snow on it
    col("oklch(0.6 0.02 240)"); ctx.tri(0, h + 1.0, 0, Math.cos(b) * (r + 0.1), h, Math.sin(b) * (r + 0.1), Math.cos(a) * (r + 0.1), h, Math.sin(a) * (r + 0.1));
    col(SNOW); ctx.tri(0, h + 1.06, 0, Math.cos(b) * (r - 0.3), h + 0.14, Math.sin(b) * (r - 0.3), Math.cos(a) * (r - 0.3), h + 0.14, Math.sin(a) * (r - 0.3)); }
  tex(null); col("oklch(0.5 0.16 30)"); { const a0 = -Math.PI / 2 - 0.5, a1 = -Math.PI / 2 + 0.5, y0 = h * 0.45, y1 = h * 0.62, R = r + 0.02; // a stenciled red band facing −Z
    for (let i = 0; i < 6; i++) { const a = a0 + (a1 - a0) * i / 6, b = a0 + (a1 - a0) * (i + 1) / 6; ctx.quad(Math.cos(a) * R, y0, Math.sin(a) * R, Math.cos(a) * R, y1, Math.sin(a) * R, Math.cos(b) * R, y1, Math.sin(b) * R, Math.cos(b) * R, y0, Math.sin(b) * R); } }
  if (mid) { col("oklch(0.3 0.03 40)"); met(0.6); const lx = r + 0.25; // ladder with hoops on +x, a roof rail
    for (const dz of [-0.25, 0.25]) beam(ctx, lx, 0.4, dz, lx, h + 1.1, dz, 0.025);
    if (ctx.lod <= 1) { for (let y = 0.7; y < h; y += 0.35) box(ctx, lx - 0.015, y, -0.25, lx + 0.015, y + 0.03, 0.25); for (let y = 2.5; y < h + 1; y += 0.9) { for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI, b = -Math.PI / 2 + (i + 1) / 6 * Math.PI; beam(ctx, lx + 0.35 + Math.cos(a) * 0.4 - 0.35, y, Math.sin(a) * 0.4, lx + Math.cos(b) * 0.4, y, Math.sin(b) * 0.4, 0.015); } } }
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, b = (i + 1) / 10 * Math.PI * 2, R = r - 0.2; beam(ctx, Math.cos(a) * R, h + 0.15 + 1.0, Math.sin(a) * R, Math.cos(b) * R, h + 0.15 + 1.0, Math.sin(b) * R, 0.025); if (i % 2 === 0) beam(ctx, Math.cos(a) * R, h + 0.1, Math.sin(a) * R, Math.cos(a) * R, h + 1.15, Math.sin(a) * R, 0.025); }
    col("oklch(0.4 0.08 140)"); cylZ(ctx, 0, 0.9, 0.22, -r - 1.2, -r + 0.1, 8); col("oklch(0.5 0.17 28)"); cylY(ctx, 0, -r - 0.9, 0.25, 1.1, 1.25, 10); }
  met(null);
}
// ---- piperack: params.len along x: two lagged pipes on H-frames, flanges, a valve wheel, frost on the lagging ----
function piperack(ctx, p, solid) {
  const { tex, col, met } = painter(ctx, solid), mid = ctx.lod <= 2, L = p.len ?? 16, h = p.h ?? 0.9;
  if (solid) { box(ctx, -L / 2, 0, -0.75, L / 2, h + 0.45, 0.75); return; }
  tex(RUST); met(0.6); col("oklch(0.4 0.05 50)");
  for (let x = -L / 2; x <= L / 2 + 0.01; x += 4) { box(ctx, x - 0.08, 0, -0.75, x + 0.08, h + 0.4, -0.6); box(ctx, x - 0.08, 0, 0.6, x + 0.08, h + 0.4, 0.75); box(ctx, x - 0.1, h - 0.3, -0.75, x + 0.1, h - 0.18, 0.75); tex(CONC); col("oklch(0.6 0.01 240)"); box(ctx, x - 0.25, -0.2, -0.9, x + 0.25, 0.12, 0.9); tex(RUST); col("oklch(0.4 0.05 50)"); }
  const pipe = (z, r, c) => { col(c); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, b = (i + 1) / 10 * Math.PI * 2; ctx.quad(-L / 2, h + Math.sin(a) * r, z + Math.cos(a) * r, -L / 2, h + Math.sin(b) * r, z + Math.cos(b) * r, L / 2, h + Math.sin(b) * r, z + Math.cos(b) * r, L / 2, h + Math.sin(a) * r, z + Math.cos(a) * r); } };
  pipe(-0.33, 0.25, "oklch(0.55 0.04 70)"); tex(null); pipe(0.33, 0.18, "oklch(0.72 0.01 240)");
  if (mid) { col("oklch(0.3 0.02 40)"); for (let x = -L / 2 + 2; x < L / 2; x += 6) { for (const [z, r] of [[-0.33, 0.33], [0.33, 0.25]]) cylY(xform(ctx, (a, b, c) => [b - 1 + x, h + (a), z + c]), 0, 0, r, 0.94, 1.06, 10); }
    col("oklch(0.5 0.17 28)"); const wx = p.valve ?? 0; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, b = (i + 1) / 8 * Math.PI * 2; beam(ctx, wx + Math.cos(a) * 0.3, h + 0.75, -0.33 + Math.sin(a) * 0.3, wx + Math.cos(b) * 0.3, h + 0.75, -0.33 + Math.sin(b) * 0.3, 0.025); }
    beam(ctx, wx, h + 0.25, -0.33, wx, h + 0.75, -0.33, 0.04);
    col(SNOW); box(ctx, -L / 2, h + 0.2, -0.5, L / 2, h + 0.28, -0.18); box(ctx, -L / 2, h + 0.14, 0.2, L / 2, h + 0.2, 0.46); }
  met(null);
}
// ---- mast: a guyed triangular weather mast 18 m, a cup anemometer and vane on top, a work platform ----
function mast(ctx, p, solid) {
  const { col, met } = painter(ctx, solid), mid = ctx.lod <= 2, H = p.h ?? 18, r = 0.35;
  if (solid) { box(ctx, -0.7, 0, -0.7, 0.7, 2.5, 0.7); return; }
  col("oklch(0.62 0.01 240)"); box(ctx, -0.9, 0, -0.9, 0.9, 0.5, 0.9);
  met(0.6); const L = [0, 1, 2].map((k) => [Math.cos(k * 2.094) * r, Math.sin(k * 2.094) * r]);
  for (let s = 0; s < H; s += 3) { const band = Math.floor(s / 3) % 2; col(band ? "oklch(0.55 0.17 30)" : "oklch(0.9 0.01 240)");
    for (const [x, z] of L) beam(ctx, x, s, z, x, s + 3, z, 0.035);
    if (mid) for (let k = 0; k < 3; k++) { const a = L[k], b = L[(k + 1) % 3]; beam(ctx, a[0], s, a[1], b[0], s + 1.5, b[1], 0.015); beam(ctx, b[0], s + 1.5, b[1], a[0], s + 3, a[1], 0.015); } }
  col("oklch(0.35 0.01 240)"); box(ctx, -0.8, H * 0.55, -0.8, 0.8, H * 0.55 + 0.08, 0.8);
  beam(ctx, 0, H, 0, 0, H + 1.2, 0, 0.03); beam(ctx, -0.9, H + 0.6, 0, 0.9, H + 0.6, 0, 0.02);
  for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.3; beam(ctx, 0.9, H + 0.6, 0, 0.9 + Math.cos(a) * 0.3, H + 0.6, Math.sin(a) * 0.3, 0.012); blob(ctx, 0.9 + Math.cos(a) * 0.32, H + 0.6, Math.sin(a) * 0.32, 0.07, 0.06, 0.07, 6, 3); }
  col("oklch(0.55 0.17 30)"); box(ctx, -1.3, H + 0.5, -0.01, -0.9, H + 0.8, 0.01);
  if (mid) { col("oklch(0.25 0.01 240)"); for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5, R = H * 0.55; for (const y of [H * 0.5, H * 0.95]) beam(ctx, 0, y, 0, Math.cos(a) * R, 0.2, Math.sin(a) * R, 0.008);
      col("oklch(0.6 0.01 240)"); box(ctx, Math.cos(a) * R - 0.3, 0, Math.sin(a) * R - 0.3, Math.cos(a) * R + 0.3, 0.35, Math.sin(a) * R + 0.3); col("oklch(0.25 0.01 240)"); } }
  met(null);
}
// ---- screens: an instrument plot: two louvred Stevenson screens on legs, a rain gauge, a sunshine ball, a low rail ----
function screens(ctx, solid) {
  const { col, tex } = painter(ctx, solid), mid = ctx.lod <= 2, S = [[-2, 0], [1.6, -0.8]];
  if (solid) { for (const [x, z] of S) box(ctx, x - 0.5, 0, z - 0.4, x + 0.5, 2, z + 0.4); return; }
  for (const [x, z] of S) { col("oklch(0.92 0.005 240)"); for (const [a, b] of [[-0.4, -0.3], [0.35, -0.3], [-0.4, 0.25], [0.35, 0.25]]) box(ctx, x + a, 0, z + b, x + a + 0.06, 1.3, z + b + 0.06);
    box(ctx, x - 0.5, 1.3, z - 0.4, x + 0.5, 1.95, z + 0.4); col("oklch(0.75 0.01 240)");
    if (mid) for (let y = 1.38; y < 1.9; y += 0.08) box(ctx, x - 0.47, y, z - 0.42, x + 0.47, y + 0.03, z - 0.4);
    col(SNOW); box(ctx, x - 0.55, 1.95, z - 0.45, x + 0.55, 2.08, z + 0.45); }
  col("oklch(0.5 0.01 240)"); cylY(ctx, -0.2, 1.6, 0.13, 0, 1.0, 10); col("oklch(0.3 0.01 240)"); cylY(ctx, 3.5, 1.2, 0.04, 0, 1.4, 6); blob(ctx, 3.5, 1.5, 1.2, 0.13, 0.13, 0.13, 8, 5);
  if (mid) { tex(PLANK); col("oklch(0.6 0.03 60)"); for (const [a, b] of [[[-4, -2.5], [4.5, -2.5]], [[4.5, -2.5], [4.5, 2.5]], [[4.5, 2.5], [-4, 2.5]], [[-4, 2.5], [-4, -2.5]]]) { beam(ctx, a[0], 0.9, a[1], b[0], 0.9, b[1], 0.04); beam(ctx, a[0], 0, a[1], a[0], 1.0, a[1], 0.05); } }
}
// ---- fence: params.len along x, a wooden snow fence: slats on posts, some missing, drift piled on the windward (−Z) side ----
function fence(ctx, p, solid) {
  const { tex, col } = painter(ctx, solid), mid = ctx.lod <= 2, L = p.len ?? 10, h = p.h ?? 1.7;
  if (solid) { box(ctx, -L / 2, 0, -0.12, L / 2, h, 0.12); return; }
  tex(PLANK); col("oklch(0.55 0.03 60)");
  for (let x = -L / 2; x <= L / 2 + 0.01; x += 2.5) box(ctx, x - 0.07, 0, -0.07, x + 0.07, h + 0.15, 0.07);
  for (const y of [0.35, h - 0.3]) box(ctx, -L / 2, y, 0.07, L / 2, y + 0.1, 0.12);
  col("oklch(0.62 0.03 65)");
  if (mid) for (let x = -L / 2 + 0.05, i = 0; x < L / 2 - 0.1; x += 0.24, i++) { const g = h01(i + L * 7 + (p.seed ?? 0)); if (g < 0.1) continue; const tilt = g > 0.93 ? 0.25 : 0; box(ctx, x, 0.1 + tilt, 0.12, x + 0.12, h - tilt * 2, 0.15); }
  else box(ctx, -L / 2, 0.1, 0.12, L / 2, h, 0.15);
  tex(null); col(SNOW); ctx.smooth();
  const n = Math.max(2, Math.round(L / 3)); for (let i = 0; i < n; i++) { const x0 = -L / 2 + i * L / n, x1 = x0 + L / n, hh = 0.5 + h01(i * 3 + L) * 0.7;
    ctx.quad(x0, 0.02, -2.4, x0, hh, -0.1, x1, hh, -0.1, x1, 0.02, -2.4); ctx.quad(x0, hh, -0.1, x0, 0.02, 0.6, x1, 0.02, 0.6, x1, hh, -0.1); }
  ctx.flat();
}
// ---- truck: a snowed-in Ural six-wheeler, params.body: kung (a box van) | tanker | flat ----
function truck(ctx, p, solid) {
  const { tex, col, met } = painter(ctx, solid), mid = ctx.lod <= 2, body = p.body ?? "kung";
  if (solid) { box(ctx, -1.25, 0, -4, 1.25, 2.6, 4.2); if (body !== "flat") box(ctx, -1.25, 1.2, -1.2, 1.25, 3.4, 4.2); return; }
  const G = p.tint ?? "oklch(0.42 0.04 130)";
  col("oklch(0.18 0.01 240)"); met(0.5); box(ctx, -0.5, 0.75, -4.1, 0.5, 1.05, 4.0); // frame
  col("oklch(0.12 0.01 240)"); met(null);
  for (const z of [-2.9, 1.4, 2.9]) for (const s of [-1, 1]) { const x = s * 1.0, R = 0.6, w = 0.25, n = mid ? 12 : 8;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; ctx.quad(x - w, R + Math.cos(a) * R, z + Math.sin(a) * R, x - w, R + Math.cos(b) * R, z + Math.sin(b) * R, x + w, R + Math.cos(b) * R, z + Math.sin(b) * R, x + w, R + Math.cos(a) * R, z + Math.sin(a) * R);
      ctx.tri(x + s * w, R, z, x + s * w, R + Math.cos(s > 0 ? a : b) * R, z + Math.sin(s > 0 ? a : b) * R, x + s * w, R + Math.cos(s > 0 ? b : a) * R, z + Math.sin(s > 0 ? b : a) * R); } }
  tex(RUST); col(G); met(0.4);
  box(ctx, -1.0, 1.05, -4.2, 1.0, 2.0, -2.6); // hood
  ctx.quad(-1.0, 2.0, -4.2, -1.0, 2.0, -2.6, 1.0, 2.0, -2.6, 1.0, 2.0, -4.2);
  box(ctx, -1.2, 1.25, -2.6, 1.2, 2.85, -1.2); // cab
  for (const s of [-1, 1]) box(ctx, s * 1.25 - 0.15, 1.2, -3.6, s * 1.25 + 0.15, 1.4, -2.2); // wings over the front wheels
  tex(null); col("oklch(0.2 0.02 230)"); box(ctx, -1.05, 2.0, -2.62, 1.05, 2.65, -2.58); for (const s of [-1, 1]) box(ctx, s * 1.2 - 0.02, 2.0, -2.4, s * 1.2 + 0.02, 2.6, -1.6);
  col("oklch(0.15 0.01 240)"); for (let x = -0.8; x < 0.8; x += 0.2) box(ctx, x, 1.15, -4.22, x + 0.1, 1.9, -4.2);
  col("oklch(0.85 0.04 90)"); for (const s of [-1, 1]) cylZ(ctx, s * 0.75, 1.6, 0.14, -4.3, -4.2, 8);
  tex(RUST); col(G);
  if (body === "kung") { box(ctx, -1.25, 1.2, -1.1, 1.25, 3.4, 4.2); tex(null); col("oklch(0.25 0.01 240)"); box(ctx, -0.4, 1.4, 4.2, 0.4, 3.0, 4.24); col("oklch(0.3 0.02 230)"); box(ctx, -1.27, 2.4, 1.0, -1.25, 2.9, 2.0); }
  else if (body === "tanker") { col("oklch(0.6 0.02 240)"); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, b = (i + 1) / 14 * Math.PI * 2; ctx.quad(Math.cos(a) * 1.15, 2.25 + Math.sin(a) * 1.0, -1.0, Math.cos(b) * 1.15, 2.25 + Math.sin(b) * 1.0, -1.0, Math.cos(b) * 1.15, 2.25 + Math.sin(b) * 1.0, 4.1, Math.cos(a) * 1.15, 2.25 + Math.sin(a) * 1.0, 4.1); }
    tex(null); col("oklch(0.5 0.17 30)"); box(ctx, -1.17, 2.0, 0.5, 1.17, 2.3, 2.6); col("oklch(0.55 0.02 240)"); cylY(ctx, 0, 1.5, 0.35, 3.2, 3.4, 10); }
  else { box(ctx, -1.25, 1.2, -1.1, 1.25, 1.35, 4.2); for (const s of [-1, 1]) box(ctx, s * 1.2 - 0.05, 1.35, -1.1, s * 1.2 + 0.05, 1.9, 4.2); tex(null); col("oklch(0.2 0.02 40)"); box(ctx, -1.0, 1.35, 1.0, 1.0, 1.0 + 0.95, 2.0); }
  tex(null); met(null); col(SNOW); ctx.smooth();
  box(ctx, -1.15, 2.85, -2.5, 1.15, 3.0, -1.3); if (body === "kung") box(ctx, -1.2, 3.4, -1.0, 1.2, 3.62, 4.1); box(ctx, -0.95, 2.0, -4.1, 0.95, 2.12, -2.7);
  blob(ctx, -1.6, 0, 1.5, 1.1, 0.8, 3.4, 8, 3, 1); blob(ctx, 0, 0, -4.2, 1.6, 0.5, 0.9, 8, 3, 1); ctx.flat();
}
// ---- pile: cover: a stack of crates, oil drums, a tarp; params.seed varies the heap ----
function pile(ctx, p, solid) {
  const { tex, col, met } = painter(ctx, solid), sd = p.seed ?? 1;
  if (solid) { box(ctx, -1.6, 0, -0.8, 1.6, 1.5, 0.8); return; }
  tex(PLANK); col("oklch(0.6 0.04 70)");
  const cr = [[-1.6, 0, -0.8, -0.2, 0.9, 0.7], [-0.15, 0, -0.75, 1.2, 0.8, 0.75], [-1.3, 0.9, -0.6, 0.1, 1.6, 0.6]];
  for (const c of cr) { box(ctx, ...c); if (ctx.lod <= 1) { tex(null); col("oklch(0.4 0.04 60)"); box(ctx, c[0] - 0.02, c[1] + 0.1, c[2] - 0.02, c[3] + 0.02, c[1] + 0.18, c[5] + 0.02); col(SNOW); box(ctx, c[0] + 0.05, c[4], c[2] + 0.05, c[3] - 0.05, c[4] + 0.08, c[5] - 0.05); tex(PLANK); col("oklch(0.6 0.04 70)"); } }
  tex(RUST); met(0.5);
  for (let i = 0; i < 3; i++) { const x = 1.5 + (i % 2) * 0.5, z = -0.5 + i * 0.55; col(h01(sd + i) > 0.5 ? "oklch(0.45 0.12 30)" : "oklch(0.4 0.06 140)"); cylY(ctx, x, z, 0.29, 0, 0.88, 10); }
  met(null); tex(null); col("oklch(0.35 0.05 140)"); ctx.quad(-1.6, 0.92, 0.72, -0.2, 0.92, 0.72, 0.0, 0.2, 1.1, -1.7, 0.2, 1.1);
}
// ---- flarepost: an evac marker: a red-white striped pole, a flare rack, a lamp head, a windsock; params.sign hangs a board ----
function flarepost(ctx, solid) {
  const { tex, col, met } = painter(ctx, solid);
  if (solid) { box(ctx, -0.2, 0, -0.2, 0.2, 4.5, 0.2); box(ctx, 0.5, 0, -0.4, 1.3, 0.8, 0.4); return; }
  tex(CONC); col("oklch(0.62 0.01 240)"); box(ctx, -0.45, 0, -0.45, 0.45, 0.35, 0.45);
  tex(null); met(0.4);
  for (let i = 0; i < 8; i++) { col(i % 2 ? "oklch(0.92 0.01 240)" : "oklch(0.55 0.19 28)"); cylY(ctx, 0, 0, 0.1, 0.35 + i * 0.55, 0.35 + (i + 1) * 0.55, 10); }
  col("oklch(0.25 0.01 240)"); box(ctx, -0.25, 4.75, -0.25, 0.25, 4.85, 0.25); box(ctx, -0.18, 4.85, -0.18, 0.18, 5.05, 0.18); // the lamp housing
  col("oklch(0.3 0.02 40)"); beam(ctx, 0, 4.2, 0, 1.0, 4.2, 0, 0.03); col("oklch(0.6 0.19 40)"); // a windsock, limp-full in the wind
  { const S = [0, 1, 2, 3].map((k) => ({ z: 0, x: 1.0 + k * 0.45, r: 0.22 - k * 0.04, y: 4.2 - k * 0.12 }));
    for (let k = 0; k < 3; k++) { const A = S[k], B = S[k + 1]; col(k % 2 ? "oklch(0.92 0.01 240)" : "oklch(0.6 0.19 40)"); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, b = (i + 1) / 8 * Math.PI * 2;
      ctx.quad(A.x, A.y + Math.cos(a) * A.r, Math.sin(a) * A.r, A.x, A.y + Math.cos(b) * A.r, Math.sin(b) * A.r, B.x, B.y + Math.cos(b) * B.r, Math.sin(b) * B.r, B.x, B.y + Math.cos(a) * B.r, Math.sin(a) * B.r); } } }
  tex(PLANK); col("oklch(0.5 0.04 60)"); box(ctx, 0.5, 0, -0.4, 1.3, 0.55, 0.4); tex(null); col("oklch(0.55 0.19 28)"); box(ctx, 0.52, 0.55, -0.38, 1.28, 0.6, 0.38);
  col("oklch(0.6 0.2 30)"); for (let i = 0; i < 4; i++) cylZ(ctx, 0.62 + i * 0.18, 0.7, 0.05, -0.3, 0.3, 6); // flares in the box
  col(SNOW); box(ctx, -0.5, 0.35, -0.5, 0.5, 0.42, 0.5);
  met(null);
}
// ---- ventshaft: the head of a mine ventilation shaft: a concrete house, louvred grilles, a rusted fan cowl, a hatch ----
function ventshaft(ctx, solid) {
  const { tex, col, met } = painter(ctx, solid), mid = ctx.lod <= 2;
  if (solid) { box(ctx, -2.5, 0, -2.5, 2.5, 3.4, 2.5); return; }
  tex(CONC); col("oklch(0.66 0.01 240)"); box(ctx, -2.5, 0, -2.5, 2.5, 3.2, 2.5); col("oklch(0.55 0.01 240)"); box(ctx, -2.7, 3.2, -2.7, 2.7, 3.45, 2.7);
  tex(null); col("oklch(0.18 0.01 240)");
  for (const s of [-1, 1]) { box(ctx, -1.2, 0.8, s * 2.5 - 0.03, 1.2, 2.4, s * 2.5 + 0.03); box(ctx, s * 2.5 - 0.03, 0.8, -1.2, s * 2.5 + 0.03, 2.4, 1.2); }
  tex(RUST); met(0.6); col("oklch(0.45 0.07 45)");
  if (mid) for (let y = 0.85; y < 2.4; y += 0.16) for (const s of [-1, 1]) { box(ctx, -1.2, y, s * 2.5 - 0.02 + s * 0.04, 1.2, y + 0.05, s * 2.5 + 0.06 * s + 0.02); box(ctx, s * 2.5 - 0.02 + s * 0.04, y, -1.2, s * 2.5 + 0.06 * s + 0.02, y + 0.05, 1.2); }
  cylY(ctx, 0, 0, 1.4, 3.45, 5.2, 16); col("oklch(0.3 0.03 40)"); cylY(ctx, 0, 0, 1.55, 5.2, 5.4, 16); col("oklch(0.15 0.01 240)"); cylY(ctx, 0, 0, 1.25, 5.4, 5.45, 16);
  if (mid) { col("oklch(0.35 0.03 40)"); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; beam(ctx, 0, 5.43, 0, Math.cos(a) * 1.25, 5.43, Math.sin(a) * 1.25, 0.06); } }
  col("oklch(0.4 0.09 40)"); box(ctx, 2.5, 0, -0.8, 3.6, 0.5, 0.8); // the escape hatch
  tex(null); col("oklch(0.55 0.19 28)"); box(ctx, 2.6, 0.5, -0.7, 3.5, 0.56, 0.7); col(SNOW); box(ctx, -2.6, 3.45, -2.6, 2.6, 3.55, 2.6);
  met(null);
}
// ---- crane: a rusted harbour portal crane on its quay rails, the jib dropped low over the ice (+Z) ----
function crane(ctx, solid) {
  const { tex, col, met } = painter(ctx, solid), mid = ctx.lod <= 2;
  if (solid) { for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) box(ctx, x - 0.35, 0, z - 0.35, x + 0.35, 8, z + 0.35); return; }
  tex(RUST); met(0.5); col("oklch(0.48 0.1 45)");
  for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { beam(ctx, x, 0.6, z, x * 0.6, 8, z * 0.6, 0.25); box(ctx, x - 0.6, 0, z - 0.4, x + 0.6, 0.6, z + 0.4); }
  for (const s of [-1, 1]) { beam(ctx, -3, 0.6, s * 3, 3, 0.6, s * 3, 0.15); beam(ctx, -3, 0.6, s * 3, 3 * 0.6, 8, s * 1.8, 0.08); }
  box(ctx, -2.2, 8, -2.2, 2.2, 8.6, 2.2); col("oklch(0.6 0.08 60)"); box(ctx, -1.6, 8.6, -2.4, 1.6, 11.2, 1.4); // the turret house
  tex(null); col("oklch(0.2 0.02 230)"); box(ctx, -1.3, 9.8, 1.4, 1.3, 10.8, 1.44); col(SNOW); box(ctx, -1.7, 11.2, -2.5, 1.7, 11.4, 1.5);
  tex(RUST); col("oklch(0.48 0.1 45)"); const a0 = [0, 9.2, 1.2], a1 = [0, 15, 20];
  for (const s of [-1, 1]) { beam(ctx, a0[0] + s * 0.6, a0[1], a0[2], a1[0] + s * 0.25, a1[1], a1[2], 0.1); beam(ctx, a0[0] + s * 0.6, a0[1] + 1.2, a0[2], a1[0] + s * 0.25, a1[1] + 0.3, a1[2], 0.08); }
  if (mid) for (let t = 0.1; t < 1; t += 0.12) { const p = (o) => [a0[0] + (a1[0] - a0[0]) * t, a0[1] + (a1[1] - a0[1]) * t + o, a0[2] + (a1[2] - a0[2]) * t]; const q = p(0), r = p(1.2 - t * 0.9); beam(ctx, q[0] - 0.55, q[1], q[2], q[0] + 0.55, q[1], q[2], 0.04); beam(ctx, q[0], q[1], q[2], r[0], r[1], r[2], 0.04); }
  col("oklch(0.4 0.02 40)"); beam(ctx, 0, 11.2, -1.5, 0, 14.5, -0.5, 0.15); beam(ctx, 0, 14.5, -0.5, 0, 15.2, 20, 0.02);
  col("oklch(0.15 0.01 240)"); beam(ctx, 0, 15, 20, 0, 4, 20, 0.02); col("oklch(0.5 0.15 60)"); box(ctx, -0.3, 3.3, 19.7, 0.3, 4.0, 20.3);
  tex(null); col("oklch(0.3 0.01 240)"); met(0.7); for (const x of [-3, 3]) box(ctx, x - 0.08, 0, -8, x + 0.08, 0.12, 8);
  met(null);
}
// ---- runway: params.len along z: edge marker posts, orange-black, every 25 m both sides, threshold bars ----
function runway(ctx, p, solid) {
  if (solid) return;
  const L = p.len ?? 180, W = p.w ?? 15;
  for (let z = -L / 2, i = 0; z <= L / 2; z += 25, i++) for (const s of [-1, 1]) { const x = s * W;
    ctx.color("oklch(0.25 0.01 240)"); box(ctx, x - 0.05, 0, z - 0.05, x + 0.05, 1.0, z + 0.05);
    ctx.color(i % 2 ? "oklch(0.65 0.18 45)" : "oklch(0.15 0.01 240)"); box(ctx, x - 0.25, 0.6, z - 0.04, x + 0.25, 1.0, z + 0.04); }
  ctx.color("oklch(0.55 0.15 45)"); for (const e of [-1, 1]) for (let x = -W + 2; x < W - 2; x += 2.4) box(ctx, x, 0, e * L / 2 - 0.3, x + 1.4, 0.04, e * L / 2 + 0.3);
}
// ---- dispatch ----
function build(ctx, solid) {
  const p = ctx.params ?? {};
  if (!solid) ctx.roughness(0.85);
  switch (p.kind) {
    case "radar": return radar(ctx, solid); case "an2": return an2(ctx, solid); case "icebreaker": return icebreaker(ctx, solid);
    case "tank": return tank(ctx, p, solid); case "piperack": return piperack(ctx, p, solid); case "mast": return mast(ctx, p, solid);
    case "screens": return screens(ctx, solid); case "fence": return fence(ctx, p, solid); case "truck": return truck(ctx, p, solid);
    case "pile": return pile(ctx, p, solid); case "flarepost": return flarepost(ctx, solid); case "ventshaft": return ventshaft(ctx, solid);
    case "crane": return crane(ctx, solid); case "runway": return runway(ctx, p, solid);
  }
}
export function geometry(ctx) { build(ctx, false); }
export function collider(ctx) { build(ctx, true); }
