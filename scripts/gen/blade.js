// ЗОЛОТОЕ ВООРУЖЕНИЕ (creator 2026-12-01, by his screenshot): three legendary blades, params.kind = thunder | sun | ice.
// Grip centred on the origin, the blade rising along +Y, its edge facing −Z. Sized for a hand: sword 0.95 m, karambit 0.27 m, folding knife 0.31 m.
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function tube(ctx, P, R, n, capA = true, capB = true) {
  let side = null; const rings = P.map((c, i) => { const t = norm(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]));
    if (!side) { const ref = Math.abs(t[1]) > 0.7 ? [0, 0, -1] : [0, 1, 0]; side = norm(cross(t, ref)); } else { const d = side[0] * t[0] + side[1] * t[1] + side[2] * t[2]; side = norm(sub(side, mul(t, d))); }
    const up = cross(side, t); return Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2; return add(c, add(mul(side, Math.cos(a) * R[i][0]), mul(up, Math.sin(a) * R[i][1]))); }); });
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) { const a = rings[i][k], b = rings[i][(k + 1) % n], c = rings[i + 1][(k + 1) % n], d = rings[i + 1][k]; ctx.quad(...a, ...d, ...c, ...b); }
  const cap = (ring, c, end) => { for (let k = 0; k < n; k++) { const p = ring[k], q = ring[(k + 1) % n]; end ? ctx.tri(...c, ...q, ...p) : ctx.tri(...c, ...p, ...q); } };
  if (capA) cap(rings[0], P[0], false); if (capB) cap(rings[rings.length - 1], P[P.length - 1], true);
}
const ball = (ctx, c, r, n = 10) => { const P = [], R = []; for (let j = 0; j <= 6; j++) { const a = -Math.PI / 2 + j / 6 * Math.PI; P.push([c[0], c[1] + Math.sin(a) * r[1], c[2]]); const s = Math.max(0.001, Math.cos(a)); R.push([s * r[0], s * r[2]]); } tube(ctx, P, R, n, false, false); };
// a flat blade: a profile of (y, back z, edge z) rows, thickness t at the spine tapering to an edge; both faces, spine and edge closed
function blade(ctx, rows, t, x0 = 0) {
  const L = rows.length;
  const F = rows.map(([y, zb, ze]) => ({ s0: [x0 - t / 2, y, zb], s1: [x0 + t / 2, y, zb], m0: [x0 - t * 0.28, y, zb + (ze - zb) * 0.55], m1: [x0 + t * 0.28, y, zb + (ze - zb) * 0.55], e: [x0, y, ze] }));
  for (let i = 0; i < L - 1; i++) { const A = F[i], B = F[i + 1];
    ctx.quad(...A.s0, ...B.s0, ...B.m0, ...A.m0); ctx.quad(...A.m0, ...B.m0, ...B.e, ...A.e); // left face
    ctx.quad(...A.s1, ...A.m1, ...B.m1, ...B.s1); ctx.quad(...A.m1, ...A.e, ...B.e, ...B.m1); // right face
    ctx.quad(...A.s0, ...A.s1, ...B.s1, ...B.s0); } // spine
  const A = F[0]; ctx.quad(...A.s0, ...A.m0, ...A.m1, ...A.s1); ctx.tri(...A.m0, ...A.e, ...A.m1);
}
const GOLD = "oklch(0.8 0.15 85)", GOLD2 = "oklch(0.62 0.12 75)", DARKG = "oklch(0.35 0.06 70)", SILVER = "oklch(0.8 0.01 250)", ICE = "oklch(0.82 0.09 230)", ICE2 = "oklch(0.6 0.12 245)";
export function geometry(ctx) {
  const k = ctx.params?.kind ?? "thunder"; ctx.smooth();
  if (k === "thunder") { // ГРОЗОВОЙ ВЕРШИТЕЛЬ: a broad gold longsword, fuller in dark gold, a jagged lightning crossguard, braided grip, spiked pommel
    ctx.metalness(1); ctx.roughness(0.22); ctx.color(GOLD);
    const rows = []; for (let i = 0; i <= 10; i++) { const u = i / 10, y = 0.13 + u * 0.72, w = 0.03 * (1 - Math.pow(u, 6)) + 0.002; rows.push([y, w * 0.2, -w]); }
    blade(ctx, rows, 0.012); blade(ctx, rows.map(([y, zb, ze]) => [y, -zb, -ze]), 0.012); // two edges: a double-edged sword
    ctx.color(DARKG); tube(ctx, [[0, 0.16, 0], [0, 0.72, 0]], [[0.0068, 0.006], [0.0062, 0.003]], 6); // the fuller
    ctx.emissive(1.4, 1.0, 0.3); ctx.color(GOLD); for (const s of [-1, 1]) tube(ctx, [[0, 0.1, 0], [0, 0.12, s * 0.07], [0, 0.17, s * 0.1], [0, 0.14, s * 0.13], [0, 0.2, s * 0.17]], [[0.012, 0.01], [0.012, 0.01], [0.01, 0.009], [0.008, 0.007], [0.001, 0.001]], 6); ctx.emissive(null);
    ctx.color(GOLD2); ball(ctx, [0, 0.105, 0], [0.024, 0.022, 0.03]);
    ctx.color(DARKG); tube(ctx, [[0, 0.09, 0], [0, -0.12, 0]], [[0.014, 0.014], [0.016, 0.016]], 10);
    ctx.color(GOLD); for (let i = 0; i < 7; i++) tube(ctx, [[0, 0.08 - i * 0.03, 0], [0, 0.065 - i * 0.03, 0]], [[0.0175, 0.0175], [0.0175, 0.0175]], 10, false, false);
    ball(ctx, [0, -0.145, 0], [0.026, 0.026, 0.026]); tube(ctx, [[0, -0.165, 0], [0, -0.2, 0]], [[0.01, 0.01], [0.001, 0.001]], 6);
  } else if (k === "sun") { // КЕРАМБИТ «ПАЛЯЩЕЕ СОЛНЦЕ»: a talon of glowing gold, a silver grip with finger scallops and holes, the gold ring
    ctx.metalness(1); ctx.roughness(0.25);
    const rows = []; for (let i = 0; i <= 12; i++) { const u = i / 12, a = u * 1.25, y = 0.045 + Math.sin(a) * 0.13, z = -(1 - Math.cos(a)) * 0.11, w = 0.022 * (1 - u * u) + 0.0015; rows.push([y, z + w * 0.3, z - w]); }
    ctx.emissive(0.9, 0.55, 0.08); ctx.color(GOLD); blade(ctx, rows, 0.0045); ctx.emissive(null);
    ctx.color(GOLD); tube(ctx, [[0, 0.04, 0.006], [0, 0.052, 0.006]], [[0.0105, 0.019], [0.0095, 0.017]], 10); // gold bolster
    ctx.color(SILVER); tube(ctx, [[0, 0.045, 0.006], [0, 0.015, 0.012], [0, -0.025, 0.012], [0, -0.06, 0.004], [0, -0.082, -0.006]], [[0.009, 0.017], [0.009, 0.019], [0.009, 0.018], [0.009, 0.016], [0.0085, 0.012]], 10);
    for (let i = 0; i < 3; i++) ball(ctx, [0, 0.022 - i * 0.027, -0.006], [0.0088, 0.009, 0.007], 8); // finger scallop ridges on the edge side
    ctx.color("oklch(0.28 0.01 250)"); for (let i = 0; i < 3; i++) tube(ctx, [[-0.0096, 0.008 - i * 0.027, 0.014], [0.0096, 0.008 - i * 0.027, 0.014]], [[0.0035, 0.0035], [0.0035, 0.0035]], 8);
    ctx.color(GOLD); const ring = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2; ring.push([0, -0.104 + Math.cos(a) * 0.022, -0.008 + Math.sin(a) * 0.022]); } tube(ctx, ring, ring.map(() => [0.0065, 0.0065]), 8, false, false);
  } else { // ЛЕДЯНОЙ АРБИТР: a frosted crystal blade with a snowflake etch, silver open-frame handles set with blue stones
    ctx.metalness(0.3); ctx.roughness(0.08);
    const rows = []; for (let i = 0; i <= 10; i++) { const u = i / 10, y = 0.03 + u * 0.15, w = 0.019 * (1 - Math.pow(u, 2.4)) + 0.001, z = -u * u * 0.012; rows.push([y, z + 0.006, z - w]); }
    ctx.emissive(0.25, 0.5, 0.9); ctx.color(ICE); blade(ctx, rows, 0.004); ctx.emissive(null);
    ctx.metalness(1); ctx.roughness(0.3); ctx.color(SILVER);
    for (const sx of [-1, 1]) { const x = sx * 0.0055; // two skeletal handles: a top rail, a bottom rail, cross braces, an open frame between
      tube(ctx, [[x, 0.03, 0.006], [x, -0.03, 0.012], [x, -0.09, 0.012], [x, -0.13, 0.004]], [[0.0028, 0.0035], [0.0028, 0.0035], [0.0028, 0.0035], [0.0028, 0.004]], 6);
      tube(ctx, [[x, 0.03, -0.01], [x, -0.03, -0.012], [x, -0.09, -0.01], [x, -0.13, -0.004]], [[0.0028, 0.0035], [0.0028, 0.0035], [0.0028, 0.0035], [0.0028, 0.004]], 6);
      for (const y of [0.025, -0.02, -0.065, -0.125]) tube(ctx, [[x, y, -0.011], [x, y, 0.012]], [[0.0026, 0.003], [0.0026, 0.003]], 6); }
    ctx.color(ICE2); ctx.emissive(0.2, 0.4, 1.2); for (const y of [0.022, -0.125]) ball(ctx, [0, y, 0.0], [0.0085, 0.007, 0.007], 8); for (const y of [-0.042, -0.088]) ball(ctx, [0, y, 0.0], [0.004, 0.012, 0.008], 8); ctx.emissive(null);
    ctx.color(SILVER); tube(ctx, [[0, -0.13, 0.004], [0, -0.142, 0.016], [0, -0.138, 0.026]], [[0.003, 0.003], [0.003, 0.003], [0.002, 0.002]], 6); // the latch
  }
}
