// РОБОТ-СКОРПИОН (creator 2026-12-01): СЕВЕР-9's boss. A walking war machine ~6 m from claw to sting:
// an armoured carapace in gunmetal plates with hazard stripes and rust at the seams, eight jointed legs on pistons,
// two hydraulic pincers, a five-segment tail arching over the back to a glowing green reactor sting, red optic cluster.
// Front is −Z, feet on y 0. Bones: body; l1..l4 / r1..r4 legs; cl / cr claws; t1→t2→t3→t4→sting chain.
const METAL = "oklch(0.34 0.015 250)", PLATE = "oklch(0.44 0.02 240)", DARK = "oklch(0.2 0.01 250)", RUST = "oklch(0.42 0.07 45)";
const HAZ = "oklch(0.8 0.16 88)", BLACK = "oklch(0.14 0.01 250)", STEEL = "oklch(0.62 0.01 240)";
const BY = 1.05; // carapace centre height
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function tube(ctx, P, R, n, col, capA = true, capB = true) {
  let side = null; const rings = P.map((c, i) => {
    const t = norm(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]));
    if (!side) { const ref = Math.abs(t[1]) > 0.7 ? [0, 0, -1] : [0, 1, 0]; side = norm(cross(t, ref)); }
    else { const d = side[0] * t[0] + side[1] * t[1] + side[2] * t[2]; side = norm(sub(side, mul(t, d))); }
    const up = cross(side, t);
    return Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2; return add(c, add(mul(side, Math.cos(a) * R[i][0]), mul(up, Math.sin(a) * R[i][1]))); });
  });
  let last = null; const paint = (p, i) => { const c = typeof col === "function" ? col(p, i) : col; if (c !== last) { ctx.color(c); last = c; } };
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % n], c = rings[i + 1][(k + 1) % n], d = rings[i + 1][k];
    paint(mul(add(add(a, b), add(c, d)), 0.25), i); ctx.quad(...a, ...d, ...c, ...b);
  }
  const cap = (ring, c, end) => { paint(c, end ? rings.length : -1); for (let k = 0; k < n; k++) { const p = ring[k], q = ring[(k + 1) % n]; end ? ctx.tri(...c, ...q, ...p) : ctx.tri(...c, ...p, ...q); } };
  if (capA) cap(rings[0], P[0], false); if (capB) cap(rings[rings.length - 1], P[P.length - 1], true);
}
function ball(ctx, c, r, n, col) { const P = [], R = [], m = Math.max(4, n >> 1);
  for (let j = 0; j <= m; j++) { const a = -Math.PI / 2 + j / m * Math.PI; P.push([c[0], c[1], c[2] + Math.sin(a) * r[2]]); const s = Math.max(0.001, Math.cos(a)); R.push([s * r[0], s * r[1]]); }
  tube(ctx, P, R, n, col, false, false); }
const rod = (ctx, a, b, r, n, col) => tube(ctx, [a, b], [[r, r], [r, r]], n, col);
// a segment of plated armour: a fat ring with a lip, the lip in a darker seam
const seg = (ctx, a, b, rx, ry, n, col, lip = DARK) => { const m = mul(add(a, b), 0.5);
  tube(ctx, [a, add(mul(a, 0.8), mul(b, 0.2)), m, add(mul(a, 0.2), mul(b, 0.8)), b], [[rx * 0.82, ry * 0.82], [rx, ry], [rx * 1.04, ry * 1.04], [rx, ry], [rx * 0.86, ry * 0.86]], n, (p, i) => (i <= 0 || i >= 3 ? lip : typeof col === "function" ? col(p) : col)); };

const LEGS = [["l1", -1, -1.05], ["l2", -1, -0.45], ["l3", -1, 0.15], ["l4", -1, 0.72], ["r1", 1, -1.05], ["r2", 1, -0.45], ["r3", 1, 0.15], ["r4", 1, 0.72]];
const TAIL = [[0, BY + 0.15, 1.75], [0, BY + 0.85, 2.45], [0, BY + 1.75, 2.7], [0, BY + 2.6, 2.35], [0, BY + 3.05, 1.6], [0, BY + 2.85, 0.85]];
export function skeleton() {
  const out = { body: { pivot: [0, BY, 0] } };
  for (const [b, sx, z] of LEGS) out[b] = { parent: "body", pivot: [sx * 0.62, BY - 0.05, z] };
  out.cl = { parent: "body", pivot: [-0.55, BY - 0.05, -1.55] }; out.cr = { parent: "body", pivot: [0.55, BY - 0.05, -1.55] };
  ["t1", "t2", "t3", "t4", "sting"].forEach((b, i) => { out[b] = { parent: i ? ["t1", "t2", "t3", "t4"][i - 1] : "body", pivot: TAIL[i] }; });
  return out;
}
export function geometry(ctx) {
  const lod = ctx.lod ?? 1, n = lod >= 3 ? 8 : 14, fine = lod < 3;
  ctx.smooth(); ctx.metalness(0.75); ctx.roughness(0.45);
  ctx.bone("body");
  // ── carapace: the cephalothorax shield, then six abdomen plates stepping down to the tail root ──
  tube(ctx, [[0, BY - 0.05, -2.05], [0, BY + 0.05, -1.85], [0, BY + 0.12, -1.3], [0, BY + 0.14, -0.6], [0, BY + 0.1, -0.3]],
    [[0.35, 0.2], [0.62, 0.32], [0.82, 0.44], [0.86, 0.46], [0.78, 0.42]], n, (p) => (p[1] > BY + 0.38 && Math.abs(p[0]) < 0.12 ? HAZ : PLATE));
  for (let i = 0; i < 6; i++) { const z0 = -0.3 + i * 0.34, z1 = z0 + 0.36, s = 1 - i * 0.075;
    seg(ctx, [0, BY + 0.1 - i * 0.01, z0], [0, BY + 0.12, z1], 0.84 * s, 0.46 * s, n, (p) => (i % 2 === 0 && p[1] > BY + 0.25 && Math.abs(p[0]) > 0.3 * s && Math.abs(p[0]) < 0.48 * s ? HAZ : i === 5 && p[1] < BY ? RUST : METAL)); }
  ctx.color(DARK); tube(ctx, [[0, BY - 0.25, -1.8], [0, BY - 0.3, 0], [0, BY - 0.2, 1.6]], [[0.5, 0.18], [0.62, 0.2], [0.4, 0.16]], n, DARK); // belly frame
  if (fine) for (let i = 0; i < 7; i++) for (const sx of [-1, 1]) ball(ctx, [sx * 0.55, BY + 0.3, -1.6 + i * 0.5], [0.04, 0.04, 0.04], 6, STEEL); // rivets
  // ── head: a wedge with the red optic cluster and two mandible cutters ──
  ctx.color(DARK); tube(ctx, [[0, BY - 0.08, -2.0], [0, BY - 0.1, -2.35]], [[0.4, 0.2], [0.22, 0.12]], n, DARK);
  ctx.emissive(3.2, 0.25, 0.15);
  for (const [x, y, r] of [[-0.18, 0.12, 0.07], [0.18, 0.12, 0.07], [-0.32, 0.04, 0.045], [0.32, 0.04, 0.045], [-0.08, 0.2, 0.04], [0.08, 0.2, 0.04]]) ball(ctx, [x, BY + y, -2.0], [r, r, r * 0.6], 8, "#ff3020");
  ctx.emissive(null);
  for (const sx of [-1, 1]) tube(ctx, [[sx * 0.14, BY - 0.18, -2.25], [sx * 0.2, BY - 0.26, -2.5], [sx * 0.08, BY - 0.3, -2.65]], [[0.06, 0.05], [0.045, 0.035], [0.005, 0.005]], 6, STEEL);
  // ── legs: hip servo, an upper strut rising to a knee, a lower blade to a spiked foot ──
  for (const [b, sx, z] of LEGS) {
    ctx.bone(b);
    const hip = [sx * 0.62, BY - 0.05, z], knee = [sx * 1.45, BY + 0.6, z * 1.25], foot = [sx * 2.15, 0.02, z * 1.45];
    ball(ctx, hip, [0.17, 0.17, 0.17], n, DARK);
    tube(ctx, [hip, mul(add(hip, knee), 0.5), knee], [[0.11, 0.14], [0.13, 0.16], [0.1, 0.12]], n, (p) => (Math.abs(p[0]) > 1.1 && Math.abs(p[0]) < 1.2 ? HAZ : METAL));
    if (fine) rod(ctx, add(hip, [0, -0.12, 0]), add(mul(add(hip, knee), 0.5), [0, -0.12, 0]), 0.035, 6, STEEL); // piston
    ball(ctx, knee, [0.13, 0.13, 0.13], n, DARK);
    tube(ctx, [knee, add(mul(knee, 0.5), mul(foot, 0.5)), add(foot, [0, 0.12, 0]), foot], [[0.09, 0.1], [0.08, 0.09], [0.05, 0.05], [0.012, 0.012]], n, (p) => (p[1] < 0.3 ? RUST : PLATE));
  }
  // ── claws: shoulder, a heavy arm, a forearm and the pincer, fixed jaw and the jaw that snaps ──
  for (const [b, sx] of [["cl", -1], ["cr", 1]]) {
    ctx.bone(b);
    const sh = [sx * 0.55, BY - 0.05, -1.55], el = [sx * 1.25, BY + 0.35, -2.35], wr = [sx * 1.0, BY + 0.2, -3.2];
    ball(ctx, sh, [0.2, 0.2, 0.2], n, DARK);
    tube(ctx, [sh, mul(add(sh, el), 0.5), el], [[0.14, 0.17], [0.17, 0.2], [0.14, 0.16]], n, METAL);
    ball(ctx, el, [0.16, 0.16, 0.16], n, DARK);
    tube(ctx, [el, mul(add(el, wr), 0.5), wr], [[0.16, 0.18], [0.2, 0.24], [0.24, 0.27]], n, (p) => (p[2] < -2.85 && p[2] > -2.98 ? HAZ : PLATE));
    ball(ctx, wr, [0.3, 0.26, 0.34], n, PLATE); // the pincer's palm
    tube(ctx, [add(wr, [sx * 0.1, 0.05, -0.2]), add(wr, [sx * 0.22, 0.08, -0.65]), add(wr, [sx * 0.05, 0.02, -1.05])], [[0.12, 0.1], [0.1, 0.08], [0.01, 0.01]], n, METAL); // fixed finger
    tube(ctx, [add(wr, [-sx * 0.12, -0.05, -0.2]), add(wr, [-sx * 0.25, -0.06, -0.6]), add(wr, [-sx * 0.05, -0.02, -0.98])], [[0.1, 0.09], [0.085, 0.07], [0.01, 0.01]], n, STEEL); // moving finger
  }
  // ── tail: five plated segments, a reactor core glowing in the sting bulb, the needle ──
  ["t1", "t2", "t3", "t4"].forEach((b, i) => { ctx.bone(b); const a = TAIL[i], c = TAIL[i + 1], s = 1 - i * 0.12;
    seg(ctx, a, c, 0.34 * s, 0.3 * s, n, (p) => (i % 2 ? METAL : PLATE)); ball(ctx, c, [0.22 * s, 0.22 * s, 0.22 * s], n, DARK);
    if (fine) rod(ctx, add(a, [0, -0.25 * s, 0]), add(c, [0, -0.25 * s, 0]), 0.03, 6, STEEL); });
  ctx.bone("sting");
  const b0 = TAIL[4], b1 = TAIL[5];
  ball(ctx, mul(add(b0, b1), 0.5), [0.3, 0.3, 0.42], n, PLATE);
  ctx.emissive(0.6, 3.2, 0.8); ball(ctx, add(mul(add(b0, b1), 0.5), [0, 0.02, 0]), [0.2, 0.33, 0.3], n, "#60ff70"); ctx.emissive(null);
  tube(ctx, [b1, add(b1, [0, -0.3, -0.3]), add(b1, [0, -0.75, -0.42])], [[0.1, 0.1], [0.06, 0.06], [0.004, 0.004]], n, STEEL);
  ctx.bone(null);
}
