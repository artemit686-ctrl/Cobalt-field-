// Shared emitters for the CONFLICT ZONE bunker pieces (scripts/gen/hub-*.js): a transform pen, x-cylinders,
// pipes along a polyline, sagging cables, a notched-edge box, and the bunker's small kit: rifle, ammo can, jerrycan, sandbag.
import { box, cylY, cylZ, blob } from "./shapes.js";
export { box, cylY, cylZ, blob };
const D = Math.PI / 180;

// a pen that turns (roll about z, then pitch about x, then yaw about y) and moves everything drawn through it; nests
export function xf(ctx, ox, oy, oz, yaw = 0, pitch = 0, roll = 0) {
  const cy = Math.cos(yaw * D), sy = Math.sin(yaw * D), cp = Math.cos(pitch * D), sp = Math.sin(pitch * D), cr = Math.cos(roll * D), sr = Math.sin(roll * D);
  const P = (x, y, z) => {
    const x1 = x * cr - y * sr, y1 = x * sr + y * cr;
    const y2 = y1 * cp - z * sp, z2 = y1 * sp + z * cp;
    return [ox + x1 * cy + z2 * sy, oy + y2, oz - x1 * sy + z2 * cy];
  };
  return {
    quad: (...a) => ctx.quad(...P(a[0], a[1], a[2]), ...P(a[3], a[4], a[5]), ...P(a[6], a[7], a[8]), ...P(a[9], a[10], a[11])),
    tri: (...a) => ctx.tri(...P(a[0], a[1], a[2]), ...P(a[3], a[4], a[5]), ...P(a[6], a[7], a[8])),
    color: (...a) => ctx.color(...a), emissive: (...a) => ctx.emissive(...a), metalness: (v) => ctx.metalness(v), roughness: (v) => ctx.roughness(v),
    albedo: (t) => ctx.albedo(t), smooth: () => ctx.smooth(), flat: () => ctx.flat(), random: () => ctx.random(), lod: ctx.lod, quality: ctx.quality,
  };
}
// cylinder along x
export function cylX(c, cy, cz, r, x0, x1, seg = 10, caps = true) {
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * 6.2832, b = ((i + 1) / seg) * 6.2832;
    const ay = cy + Math.cos(a) * r, az = cz + Math.sin(a) * r, by = cy + Math.cos(b) * r, bz = cz + Math.sin(b) * r;
    c.quad(x0, ay, az, x0, by, bz, x1, by, bz, x1, ay, az);
    if (caps) { c.tri(x1, cy, cz, x1, ay, az, x1, by, bz); c.tri(x0, cy, cz, x0, by, bz, x0, ay, az); }
  }
}
// a round pipe through points [[x,y,z]…]; joints share a mitred ring so bends read as one pipe
export function tube(c, pts, r, seg = 8) {
  const n = pts.length, norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const rings = [];
  let u0 = null;
  for (let i = 0; i < n; i++) {
    const p = pts[i], dIn = i > 0 ? norm([p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]]) : null;
    const dOut = i < n - 1 ? norm([pts[i + 1][0] - p[0], pts[i + 1][1] - p[1], pts[i + 1][2] - p[2]]) : null;
    const d = norm(dIn && dOut ? [dIn[0] + dOut[0], dIn[1] + dOut[1], dIn[2] + dOut[2]] : dIn ?? dOut);
    if (!u0) { const up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; u0 = norm(cross(d, up)); }
    let u = norm(cross(cross(d, u0), d)); if (!isFinite(u[0])) u = u0; u0 = u;
    const v = norm(cross(d, u));
    const ring = [];
    for (let j = 0; j < seg; j++) { const a = (j / seg) * 6.2832, cs = Math.cos(a) * r, sn = Math.sin(a) * r; ring.push([p[0] + u[0] * cs + v[0] * sn, p[1] + u[1] * cs + v[1] * sn, p[2] + u[2] * cs + v[2] * sn]); }
    rings.push(ring);
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
    const a = rings[i][j], b = rings[i][(j + 1) % seg], cc = rings[i + 1][(j + 1) % seg], d = rings[i + 1][j];
    c.quad(...a, ...d, ...cc, ...b);
  }
}
// points of a cable hung from a to b, dipping s in the middle
export function hang(a, b, s, n = 8) {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - s * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); }
  return out;
}
// a box whose edges are broken by e (three overlapping slabs): catches a highlight on every edge
export function rbox(c, x0, y0, z0, x1, y1, z1, e = 0.01) {
  box(c, x0 + e, y0, z0 + e, x1 - e, y1, z1 - e);
  box(c, x0, y0 + e, z0 + e, x1, y1 - e, z1 - e);
  box(c, x0 + e, y0 + e, z0, x1 - e, y1 - e, z1);
}
// a flat irregular patch on the plane y (grime, a stain); r radius, alpha a per layer, three soft layers
export function stain(c, x, y, z, r, col, a, k = 3) {
  for (let l = 0; l < k; l++) {
    const rr = r * (1 - l * 0.28), seg = 11, rad = [];
    for (let i = 0; i < seg; i++) rad.push(rr * (0.65 + c.random() * 0.5));
    c.color(col, a);
    for (let i = 0; i < seg; i++) {
      const t0 = (i / seg) * 6.2832, t1 = ((i + 1) / seg) * 6.2832, r0 = rad[i], r1 = rad[(i + 1) % seg];
      c.tri(x, y + l * 0.0015, z, x + Math.cos(t1) * r1, y + l * 0.0015, z + Math.sin(t1) * r1, x + Math.cos(t0) * r0, y + l * 0.0015, z + Math.sin(t0) * r0);
    }
  }
  c.color(null);
}

// ── the kit ────────────────────────────────────────────────────────────────
export const WOOD = "oklch(0.36 0.075 42)", GUNMETAL = "oklch(0.2 0.006 250)", OLIVE = "oklch(0.36 0.045 125)", OLIVE_D = "oklch(0.28 0.035 125)";
// an AK-pattern rifle, muzzle +x, side faces ±z, origin at the receiver's underside; each part apart for a stripped rifle
export const RIFLE = {
  stock(c) { c.color(WOOD); c.roughness(0.7); c.metalness(0.05); const s = xf(c, -0.33, 0.0, 0, 0, 0, -5); rbox(s, -0.14, -0.045, -0.018, 0.13, 0.035, 0.018, 0.006); c.color(GUNMETAL); c.metalness(0.6); box(c, -0.48, -0.06, -0.019, -0.465, 0.035, 0.019); },
  receiver(c) { c.color(GUNMETAL); c.metalness(0.65); c.roughness(0.45); rbox(c, -0.2, -0.02, -0.024, 0.14, 0.05, 0.024, 0.005); box(c, -0.1, -0.035, -0.012, -0.06, -0.02, 0.012); const g = xf(c, -0.12, -0.02, 0, 0, 0, -18); box(g, -0.02, -0.11, -0.016, 0.02, 0, 0.016); box(c, -0.06, -0.06, -0.003, -0.02, -0.055, 0.003); },
  cover(c) { c.color(GUNMETAL); c.metalness(0.65); c.roughness(0.4); box(c, -0.18, 0.05, -0.021, 0.11, 0.066, 0.021); box(c, 0.08, 0.05, -0.012, 0.13, 0.072, 0.012); },
  mag(c) { c.color("oklch(0.3 0.07 40)"); c.metalness(0.3); c.roughness(0.6); const a = xf(c, 0.04, -0.02, 0, 0, 0, 10); rbox(a, -0.026, -0.11, -0.013, 0.026, 0.005, 0.013, 0.004); const b = xf(c, 0.06, -0.125, 0, 0, 0, 26); rbox(b, -0.026, -0.11, -0.013, 0.026, 0.01, 0.013, 0.004); },
  barrel(c) { c.color(WOOD); c.roughness(0.7); c.metalness(0.05); rbox(c, 0.14, -0.012, -0.022, 0.33, 0.04, 0.022, 0.006); cylX(c, 0.058, 0, 0.016, 0.14, 0.32, 8); c.color(GUNMETAL); c.metalness(0.7); c.roughness(0.35); cylX(c, 0.02, 0, 0.011, 0.13, 0.52, 8); box(c, 0.44, 0.02, -0.01, 0.47, 0.066, 0.01); cylX(c, 0.02, 0, 0.016, 0.5, 0.56, 8); box(c, 0.32, 0.03, -0.014, 0.35, 0.07, 0.014); },
  bolt(c) { c.color("oklch(0.55 0.01 250)"); c.metalness(0.85); c.roughness(0.3); cylX(c, 0, 0, 0.012, -0.08, 0.1, 8); box(c, -0.1, -0.012, -0.016, -0.02, 0.016, 0.016); box(c, -0.02, 0.0, 0.012, 0.0, 0.01, 0.04); },
};
export function rifle(c) { for (const k of ["stock", "receiver", "cover", "mag", "barrel", "bolt"]) RIFLE[k](c); }
// a steel ammo can, 0.28 long (x) × 0.18 tall × 0.12 deep, feet at its centre
export function ammoCan(c, x, y, z, yaw = 0) {
  const p = xf(c, x, y, z, yaw);
  p.color(OLIVE); p.metalness(0.45); p.roughness(0.55);
  rbox(p, -0.14, 0, -0.06, 0.14, 0.165, 0.06, 0.008);
  p.color(OLIVE_D); box(p, -0.145, 0.15, -0.065, 0.145, 0.185, 0.065);
  p.color(GUNMETAL); p.metalness(0.7); box(p, -0.06, 0.185, -0.008, 0.06, 0.195, 0.008); box(p, -0.06, 0.185, -0.008, -0.05, 0.2, 0.008); box(p, 0.05, 0.185, -0.008, 0.06, 0.2, 0.008);
  box(p, 0.145, 0.1, -0.025, 0.155, 0.17, 0.025);
  p.color("oklch(0.75 0.12 90)"); p.metalness(0.1); box(p, -0.1, 0.06, 0.0605, 0.1, 0.085, 0.062); box(p, -0.1, 0.06, -0.062, 0.1, 0.085, -0.0605);
}
// a 20 l jerrycan, 0.35 (x) × 0.47 × 0.17, feet at its centre
export function jerrycan(c, x, y, z, yaw = 0, col = "oklch(0.36 0.06 130)") {
  const p = xf(c, x, y, z, yaw);
  p.color(col); p.metalness(0.4); p.roughness(0.55);
  rbox(p, -0.175, 0, -0.085, 0.175, 0.42, 0.085, 0.02);
  for (const s of [-1, 1]) { // the pressed X on each face
    const f = xf(p, 0, 0.2, s * 0.087, 0, 0, 0);
    for (const r of [33, -33]) { const q = xf(f, 0, 0, 0, 0, 0, r); box(q, -0.19, -0.012, -0.006, 0.19, 0.012, 0.006); }
  }
  p.color("oklch(0.25 0.03 130)"); box(p, -0.16, 0.42, -0.06, 0.16, 0.435, 0.06);
  for (const hx of [-0.11, -0.01, 0.09]) box(p, hx, 0.435, -0.012, hx + 0.02, 0.5, 0.012);
  box(p, -0.12, 0.49, -0.014, 0.11, 0.51, 0.014);
  p.color(GUNMETAL); p.metalness(0.7); const sp = xf(p, 0.13, 0.42, 0, 0, 0, -30); cylY(sp, 0, 0, 0.022, 0, 0.07, 8);
}
// one burlap sandbag centred at x,y,z, long along x (yaw turns it)
export function bag(c, x, y, z, yaw = 0) {
  const p = xf(c, x, y, z, yaw); const sh = 0.46 + c.random() * 0.1;
  p.color(`oklch(${sh + 0.3} 0.035 75)`);
  blob(p, 0, 0, 0, 0.27, 0.1, 0.17, 8, 5);
}
