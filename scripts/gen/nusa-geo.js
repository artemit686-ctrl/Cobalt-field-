// НУСА bosses: the shared modelling kit for scripts/gen/nusa-boss-*.js (tubes, lumpy rock, crystal prisms, plated bars).
// Every face here is wound by its own centre, so a part reads lit right whichever way it was listed.
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const mix = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const hash = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
// detail per level: 1 every bevel, 3 the big forms, 4–5 a silhouette of a few dozen faces
export const det = (ctx) => { const lod = ctx.lod ?? 1; return { lod, n: lod >= 5 ? 4 : lod >= 4 ? 5 : lod >= 3 ? 7 : lod >= 2 ? 9 : 12, fine: lod < 3, mid: lod < 4 }; };
function frame(t) { const ref = Math.abs(t[1]) > 0.8 ? [0, 0, -1] : [0, 1, 0]; const s = norm(cross(t, ref)); return [s, cross(s, t)]; }
// a quad/tri facing away from `c`
export function quadOut(ctx, a, b, c, d, ctr) { const nrm = cross(sub(b, a), sub(c, a)); if (dot(nrm, sub(a, ctr)) < 0) ctx.quad(...a, ...d, ...c, ...b); else ctx.quad(...a, ...b, ...c, ...d); }
export function triOut(ctx, a, b, c, ctr) { const nrm = cross(sub(b, a), sub(c, a)); if (dot(nrm, sub(a, ctr)) < 0) ctx.tri(...a, ...c, ...b); else ctx.tri(...a, ...b, ...c); }
// a swept tube through points P with per-ring radii [rx, ry]; col a colour or (point, ring) => colour
export function tube(ctx, P, R, n, col, capA = true, capB = true) {
  let side = null; const rings = P.map((c, i) => {
    const t = norm(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]));
    if (!side) side = frame(t)[0]; else { side = norm(sub(side, mul(t, dot(side, t)))); }
    const up = cross(side, t);
    return Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2; return add(c, add(mul(side, Math.cos(a) * R[i][0]), mul(up, Math.sin(a) * R[i][1]))); });
  });
  let last = null; const paint = (p, i) => { const c = typeof col === "function" ? col(p, i) : col; if (c !== last) { ctx.color(c); last = c; } };
  for (let i = 0; i < rings.length - 1; i++) { const ctr = mix(P[i], P[i + 1], 0.5); for (let k = 0; k < n; k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % n], c = rings[i + 1][(k + 1) % n], d = rings[i + 1][k];
    paint(mul(add(add(a, b), add(c, d)), 0.25), i); quadOut(ctx, a, b, c, d, ctr); } }
  const cap = (ring, c, inner) => { paint(c, -1); for (let k = 0; k < n; k++) triOut(ctx, c, ring[k], ring[(k + 1) % n], inner); };
  if (capA) cap(rings[0], P[0], P[1]); if (capB) cap(rings[rings.length - 1], P[P.length - 1], P[P.length - 2]);
}
export const rod = (ctx, a, b, r, n, col) => tube(ctx, [a, b], [[r, r], [r, r]], n, col);
// a lumpy boulder: a lat-long sphere pushed by a hashed bump field (faceted: call before ctx.smooth or with flat normals)
export function rock(ctx, c, r, n, seed = 0, rough = 0.22, col) {
  if (col) ctx.color(col);
  const m = Math.max(3, n >> 1), g = [];
  for (let j = 0; j <= m; j++) { const row = [], phi = -Math.PI / 2 + j / m * Math.PI;
    for (let k = 0; k < n; k++) { const th = k / n * Math.PI * 2, pole = j === 0 || j === m;
      const bump = pole ? 1 : 1 + rough * (hash(j * 31 + k * 7, seed) - 0.5) * 2 + rough * 0.5 * (hash(k * 3 + seed, j) - 0.5);
      row.push([c[0] + Math.cos(phi) * Math.cos(th) * r[0] * bump, c[1] + Math.sin(phi) * r[1] * (pole ? 1 : 0.92 + 0.16 * hash(k + j * 13, seed + 1)), c[2] + Math.cos(phi) * Math.sin(th) * r[2] * bump]); }
    g.push(row); }
  for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) { const a = g[j][k], b = g[j][(k + 1) % n], d = g[j + 1][k], e = g[j + 1][(k + 1) % n];
    if (j === 0) triOut(ctx, a, e, d, c); else if (j === m - 1) triOut(ctx, a, b, d, c); else quadOut(ctx, a, b, e, d, c); }
}
// a crystal: a six-sided prism from `base` along `dir`, its last quarter a point
export function crystal(ctx, base, dir, len, rad, sides = 6, twist = 0) {
  const t = norm(dir), [s, u] = frame(t), top = add(base, mul(t, len * 0.74)), tip = add(base, mul(t, len)), ctr = add(base, mul(t, len * 0.5));
  const ring = (o, r) => Array.from({ length: sides }, (_, k) => { const a = k / sides * Math.PI * 2 + twist; return add(o, add(mul(s, Math.cos(a) * r), mul(u, Math.sin(a) * r))); });
  const A = ring(add(base, mul(t, -0.15 * len)), rad * 0.8), B = ring(top, rad);
  for (let k = 0; k < sides; k++) { const k2 = (k + 1) % sides; quadOut(ctx, A[k], A[k2], B[k2], B[k], ctr); triOut(ctx, B[k], B[k2], tip, ctr); }
}
export function cluster(ctx, at, dir, len, rad, count, seed, sides = 6) {
  crystal(ctx, at, dir, len, rad, sides, seed);
  for (let i = 1; i < count; i++) { const h1 = hash(i, seed) - 0.5, h2 = hash(i + 9, seed) - 0.5, d = norm(add(norm(dir), [h1 * 1.3, Math.abs(h2) * 0.3, h2 * 1.3]));
    crystal(ctx, add(at, [h1 * rad * 2.2, 0, h2 * rad * 2.2]), d, len * (0.45 + 0.35 * hash(i + 3, seed)), rad * (0.5 + 0.3 * hash(i + 5, seed)), sides, i); }
}
// a plated bar: a box from a to b, w across, h up (its own frame), with a chamfer ring at fine detail
export function bar(ctx, a, b, w, h, col, bev = 0) {
  if (col) ctx.color(col);
  const t = norm(sub(b, a)), [s0, u0] = frame(t), s = mul(s0, w / 2), u = mul(u0, h / 2), ctr = mix(a, b, 0.5);
  const e = bev > 0 ? mul(t, bev) : [0, 0, 0], ks = bev > 0 ? (w / 2 - bev) / (w / 2) : 1, ku = bev > 0 ? (h / 2 - bev) / (h / 2) : 1;
  const C = (o, kx, ky) => [add(add(o, mul(s, -kx)), mul(u, -ky)), add(add(o, mul(s, kx)), mul(u, -ky)), add(add(o, mul(s, kx)), mul(u, ky)), add(add(o, mul(s, -kx)), mul(u, ky))];
  const rs = bev > 0 ? [C(a, ks, ku), C(add(a, e), 1, 1), C(sub(b, e), 1, 1), C(b, ks, ku)] : [C(a, 1, 1), C(b, 1, 1)];
  for (let i = 0; i < rs.length - 1; i++) for (let k = 0; k < 4; k++) quadOut(ctx, rs[i][k], rs[i][(k + 1) % 4], rs[i + 1][(k + 1) % 4], rs[i + 1][k], ctr);
  const f = rs[0], l = rs[rs.length - 1]; quadOut(ctx, f[0], f[1], f[2], f[3], ctr); quadOut(ctx, l[0], l[1], l[2], l[3], ctr);
}
