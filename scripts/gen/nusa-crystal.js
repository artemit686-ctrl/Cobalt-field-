// НУСА: фиолетовые кристаллы кратеров (creator 2026-12-07). params.kind:
//  "cluster" (params.h = main shard 3–6 m): a split rock throwing up hexagonal shards that glow from within;
//  "pile"    a heap of loose shards on purple-stained grit (what the drill throws up; mr-loot kind drill);
//  "rubble"  purple-stained boulders with a few small shards in their cracks.
// Feet at the ground, −Z forward. Levels: 1–2 every shard and the rock, 3 fewer shards, 4–5 a few prisms.
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const BODY = ["oklch(0.42 0.2 300)", "oklch(0.5 0.22 305)", "oklch(0.36 0.17 295)"], TIP = "oklch(0.82 0.16 310)";
// a hexagonal crystal: a base ring, the widest ring at 70 %, a facetted point; glow brightest at the tip
export function shard(ctx, b, d, L, r, sides, glow) {
  d = norm(d); const ref = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], s = norm(cross(d, ref)), u = cross(s, d), tw = ctx.random() * 6.283;
  const ring = (c, rr) => Array.from({ length: sides }, (_, k) => { const a = k / sides * 6.283 + tw, j = 1 + (k % 2 ? 0.12 : -0.08); return add(c, add(mul(s, Math.cos(a) * rr * j), mul(u, Math.sin(a) * rr * j))); });
  const A = ring(add(b, mul(d, -0.15 * L)), r * 0.8), B = ring(add(b, mul(d, L * 0.7)), r), T = add(b, mul(d, L));
  ctx.flat();
  ctx.color(BODY[Math.floor(ctx.random() * 3)]); ctx.emissive(0.55 * glow, 0.12 * glow, 1.0 * glow); ctx.roughness(0.15); ctx.metalness(0.1);
  for (let k = 0; k < sides; k++) { const k1 = (k + 1) % sides; ctx.quad(...A[k], ...B[k], ...B[k1], ...A[k1]); }
  ctx.color(TIP); ctx.emissive(1.1 * glow, 0.35 * glow, 2.0 * glow);
  for (let k = 0; k < sides; k++) { const k1 = (k + 1) % sides; ctx.tri(...T, ...B[k1], ...B[k]); }
  ctx.emissive(null); ctx.roughness(null); ctx.metalness(null);
}
// a lumpy boulder: a lat-long ball pushed in and out by noise, stained purple toward its foot
export function lump(ctx, c, r, n, stain) {
  const m = Math.max(3, n >> 1), P = [];
  for (let j = 0; j <= m; j++) { const row = [], phi = -Math.PI / 2 + j / m * Math.PI;
    for (let k = 0; k < n; k++) { const th = k / n * 6.283, dir = [Math.cos(phi) * Math.cos(th), Math.sin(phi), Math.cos(phi) * Math.sin(th)];
      const w = 1 + 0.28 * ctx.noise3d(c[0] * 3 + dir[0] * 1.7, c[1] * 3 + dir[1] * 1.7, c[2] * 3 + dir[2] * 1.7); row.push([c[0] + dir[0] * r[0] * w, Math.max(-0.2, c[1] + dir[1] * r[1] * w), c[2] + dir[2] * r[2] * w]); }
    P.push(row); }
  ctx.albedo("cdn/texture-terrain-rock-cliff-realistic-albedo.png");
  for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) { const k1 = (k + 1) % n, a = P[j][k], b = P[j][k1], cc = P[j + 1][k1], d = P[j + 1][k];
    const y = (a[1] + cc[1]) / 2 - c[1]; ctx.color(stain && y < r[1] * 0.1 ? "oklch(0.62 0.09 305)" : "oklch(0.78 0.02 60)"); ctx.quad(...a, ...d, ...cc, ...b); }
  ctx.albedo(null);
}
export function geometry(ctx) {
  const p = ctx.params ?? {}, kind = p.kind ?? "cluster", lod = ctx.lod ?? 1, sides = lod >= 4 ? 4 : 6;
  if (kind === "cluster") {
    const H = p.h ?? 4, n = lod >= 4 ? 3 : lod >= 3 ? 5 : p.n ?? 8;
    if (lod < 4) { ctx.smooth(); lump(ctx, [0, 0.15 * H * 0.25, 0], [H * 0.2, H * 0.12, H * 0.18], lod >= 3 ? 7 : 11, true); }
    shard(ctx, [0, 0.1, 0], [ctx.randomRange(-0.15, 0.15), 1, ctx.randomRange(-0.15, 0.15)], H, H * 0.1, sides, 1.3);
    for (let i = 1; i < n; i++) { const a = i / (n - 1) * 6.283 + ctx.random(), lean = ctx.randomRange(0.35, 1.0), rr = H * ctx.randomRange(0.05, 0.13);
      shard(ctx, [Math.cos(a) * rr, 0.05, Math.sin(a) * rr], [Math.cos(a) * lean, 1, Math.sin(a) * lean], H * ctx.randomRange(0.3, 0.75), H * ctx.randomRange(0.05, 0.085), sides, ctx.randomRange(0.7, 1.3)); }
  } else if (kind === "pile") {
    const n = lod >= 4 ? 4 : lod >= 3 ? 9 : 16;
    if (lod < 4) { ctx.smooth(); ctx.color("oklch(0.4 0.1 305)"); lump(ctx, [0, 0, 0], [0.55, 0.16, 0.45], lod >= 3 ? 6 : 10, true); }
    for (let i = 0; i < n; i++) { const a = ctx.random() * 6.283, rr = ctx.random() * 0.42, lean = ctx.randomRange(0.2, 1.4);
      shard(ctx, [Math.cos(a) * rr, 0.05, Math.sin(a) * rr], [Math.cos(a) * lean, 1, Math.sin(a) * lean], ctx.randomRange(0.18, 0.5), ctx.randomRange(0.04, 0.08), sides, ctx.randomRange(1.2, 2)); }
  } else { // rubble
    const S = p.s ?? 1, n = lod >= 3 ? 1 : 3;
    ctx.smooth();
    for (let i = 0; i < n; i++) { const a = i * 2.1 + ctx.random(), rr = i ? S * 0.7 : 0;
      lump(ctx, [Math.cos(a) * rr, S * 0.2, Math.sin(a) * rr], [S * ctx.randomRange(0.5, 0.8), S * ctx.randomRange(0.35, 0.55), S * ctx.randomRange(0.45, 0.7)], lod >= 3 ? 6 : 10, true); }
    if (lod < 4) for (let i = 0; i < 3; i++) { const a = ctx.random() * 6.283; shard(ctx, [Math.cos(a) * S * 0.5, S * 0.3, Math.sin(a) * S * 0.5], [Math.cos(a), 1.3, Math.sin(a)], S * ctx.randomRange(0.4, 0.8), S * 0.07, sides, 1); }
  }
}
export function collider(ctx) {
  const p = ctx.params ?? {}, kind = p.kind ?? "cluster";
  if (kind === "cluster") { const H = p.h ?? 4; return { kind: "cylinder", radiusTop: H * 0.08, radiusBottom: H * 0.2, height: H * 0.75, center: [0, H * 0.375, 0] }; }
  if (kind === "rubble") { const S = p.s ?? 1; return { kind: "box", width: S * 1.3, height: S * 0.7, depth: S * 1.1, center: [0, S * 0.35, 0] }; }
  return null;
}
