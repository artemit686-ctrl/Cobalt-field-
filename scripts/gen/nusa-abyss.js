// НУСА ПОДЗЕМЕЛЬЕ v2 (creator 2026-12-07 «недлинные рельсы, потом огромная пещера, посередине главное здание, вокруг маленькие домики,
// вокруг большая пропасть, закрытая невидимой стеной, 4 моста с четырёх сторон к главному зданию, туман зелёный»).
// params.kind "hall":  the cavern w×w×h around the origin (floor y 0): a rock ledge along every wall, a pit E from the centre down `pit` metres,
//   an island of radius R in the middle; the bore mouth in the west wall at z 0. Collider: faces, with invisible walls 4 m tall on every
//   pit edge, gaps only where the four bridges land (along the x and z axes, width bw).
// params.kind "bridge": a steel truss bridge along local −Z from z 0 to −len, deck top at y 0, invisible side walls.
// params.kind "hut":    a small corrugated shack w×d, door on local +Z.
import { box } from "./nusa-mine.js";
const ROCK = "cdn/texture-terrain-rock-cliff-realistic-albedo.png", RUST = "cdn/texture-rusted-metal-sheet.png";
const WOOD = "cdn/texture-weathered-wood-planks.png", CONC = "cdn/texture-weathered-concrete-slab-wall-stains.png";
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1; };
const MOUTH = 2.5, MOUTH_H = 4.4;
const P0 = (P) => ({ hw: (P.w ?? 300) / 2, h: P.h ?? 70, E: P.edge ?? 132, R: P.r ?? 60, pit: P.pit ?? 90, bw: P.bw ?? 6 });

function cone(ctx, x, z, r, h, n, y0 = 0, down = false) {
  for (let k = 0; k < n; k++) { const a0 = (k / n) * 6.283, a1 = ((k + 1) / n) * 6.283, w0 = 1 + vn(x + k, z) * 0.25, w1 = 1 + vn(x + k + 1, z) * 0.25;
    const H = down ? -h : h, tip = [x + r * 0.15, y0 + H, z];
    const p = [x + Math.cos(a0) * r * w0, y0, z + Math.sin(a0) * r * w0], q = [x + Math.cos(a1) * r * w1, y0, z + Math.sin(a1) * r * w1];
    const m0 = [x + Math.cos(a0) * r * w0 * 0.55, y0 + H * 0.45, z + Math.sin(a0) * r * w0 * 0.55], m1 = [x + Math.cos(a1) * r * w1 * 0.55, y0 + H * 0.45, z + Math.sin(a1) * r * w1 * 0.55];
    if (down) { ctx.quad(...q, ...p, ...m0, ...m1); ctx.tri(...m1, ...m0, ...tip); } else { ctx.quad(...p, ...q, ...m1, ...m0); ctx.tri(...m0, ...m1, ...tip); } }
}
function crystal(ctx, x, y, z, s, seed) {
  ctx.albedo(null); ctx.color("oklch(0.55 0.2 305)"); ctx.emissive("oklch(0.7 0.25 305)");
  for (let i = 0; i < 5; i++) { const a = hash(seed, i) * 6.283, t = 0.35 + hash(i, seed) * 0.5, L = s * (0.6 + hash(seed + i, 3) * 0.9), r = s * 0.12;
    const dir = [Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t)], base = [x + Math.cos(a) * s * 0.2, y, z + Math.sin(a) * s * 0.2];
    const tip = [base[0] + dir[0] * L, base[1] + dir[1] * L, base[2] + dir[2] * L];
    for (let k = 0; k < 6; k++) { const b0 = k / 6 * 6.283, b1 = (k + 1) / 6 * 6.283; const p = [base[0] + Math.cos(b0) * r, base[1], base[2] + Math.sin(b0) * r], q = [base[0] + Math.cos(b1) * r, base[1], base[2] + Math.sin(b1) * r];
      const pm = [p[0] + dir[0] * L * 0.8, p[1] + dir[1] * L * 0.8, p[2] + dir[2] * L * 0.8], qm = [q[0] + dir[0] * L * 0.8, q[1] + dir[1] * L * 0.8, q[2] + dir[2] * L * 0.8];
      ctx.quad(...p, ...q, ...qm, ...pm); ctx.tri(...pm, ...qm, ...tip); } }
  ctx.emissive(null);
}
function drum(ctx, x, z, n) { const r = 0.3, h = 0.88; ctx.albedo(RUST); ctx.color("oklch(0.72 0.14 95)");
  for (let k = 0; k < n; k++) { const a0 = k / n * 6.283, a1 = (k + 1) / n * 6.283; ctx.quad(x + Math.cos(a0) * r, 0, z + Math.sin(a0) * r, x + Math.cos(a1) * r, 0, z + Math.sin(a1) * r, x + Math.cos(a1) * r, h, z + Math.sin(a1) * r, x + Math.cos(a0) * r, h, z + Math.sin(a0) * r);
    ctx.tri(x, h, z, x + Math.cos(a1) * r, h, z + Math.sin(a1) * r, x + Math.cos(a0) * r, h, z + Math.sin(a0) * r); } }
const flat = (ctx, x0, z0, x1, z1, y) => ctx.quad(x0, y, z0, x0, y, z1, x1, y, z1, x1, y, z0); // faces up
// a grid wall facing the origin: side 0 north (z −a), 1 south, 2 east, 3 west; y from y0 to y1; bump pushes it toward the origin
function wallGrid(ctx, side, a, y0, y1, st, amp, seed, skip) {
  const L = a * 2, nu = Math.max(1, Math.round(L / st)), nv = Math.max(1, Math.round((y1 - y0) / st));
  const at = (u, v) => { const t = -a + u * L, y = y0 + v * (y1 - y0), b = (v < 0.02 || v > 0.98 ? 0.3 : 1) * (vn(u * L * 0.07 + seed, y * 0.12) * 2.4 + vn(u * L * 0.25 + seed, y * 0.4) * 0.8 + 1.8) * amp;
    return side === 0 ? [t, y, -a + b] : side === 1 ? [-t, y, a - b] : side === 2 ? [a - b, y, t] : [-a + b, y, -t]; };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { if (skip && skip(-a + (i + 0.5) / nu * L, y0 + (j + 0.5) / nv * (y1 - y0))) continue;
    ctx.quad(...at(i / nu, j / nv), ...at((i + 1) / nu, j / nv), ...at((i + 1) / nu, (j + 1) / nv), ...at(i / nu, (j + 1) / nv)); }
}
function hall(ctx, P, lod) {
  const { hw, h, E, R, pit } = P0(P), st = lod <= 1 ? 7 : lod <= 2 ? 11 : lod <= 3 ? 25 : 75, amp = lod <= 3 ? 1 : 0;
  ctx.albedo(ROCK); ctx.color("oklch(0.4 0.025 125)"); if (lod <= 2) ctx.smooth();
  wallGrid(ctx, 0, hw, 0, h, st, amp, 1); wallGrid(ctx, 1, hw, 0, h, st, amp, 2); wallGrid(ctx, 2, hw, 0, h, st, amp, 3);
  // west: the mouth at z 0 stays open, framed flat
  wallGrid(ctx, 3, hw, 0, h, st, amp, 4, (t, y) => Math.abs(t) < MOUTH + st && y < MOUTH_H + st);
  { const z0 = -(MOUTH + st), z1 = MOUTH + st, yt = MOUTH_H + st, x = -hw + 0.4;
    ctx.quad(x, 0, z0, x, 0, -MOUTH, x, yt, -MOUTH, x, yt, z0); ctx.quad(x, 0, MOUTH, x, 0, z1, x, yt, z1, x, yt, MOUTH); ctx.quad(x, MOUTH_H, -MOUTH, x, MOUTH_H, MOUTH, x, yt, MOUTH, x, yt, -MOUTH); }
  // ceiling: hanging rock, lower toward the walls; faces down
  { const n = Math.max(1, Math.round(hw * 2 / (st * 1.4))), Y = (x, z) => h - (vn(x * 0.03, z * 0.03) * 6 + vn(x * 0.12, z * 0.12) * 1.5 + 6) * amp - Math.max(0, Math.max(Math.abs(x), Math.abs(z)) / hw - 0.75) * 30 * amp;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x0 = -hw + i / n * hw * 2, x1 = -hw + (i + 1) / n * hw * 2, z0 = -hw + j / n * hw * 2, z1 = -hw + (j + 1) / n * hw * 2;
      ctx.quad(x0, Y(x0, z0), z0, x1, Y(x1, z0), z0, x1, Y(x1, z1), z1, x0, Y(x0, z1), z1); } }
  ctx.flat();
  // the ledge: four strips round the pit
  ctx.color("oklch(0.37 0.025 115)");
  flat(ctx, -hw, -hw, hw, -E, 0); flat(ctx, -hw, E, hw, hw, 0); flat(ctx, -hw, -E, -E, E, 0); flat(ctx, E, -E, hw, E, 0);
  // the pit: its walls drop from the ledge lip (they face the pit), a glowing green sump far below
  ctx.color("oklch(0.3 0.03 130)"); for (let s = 0; s < 4; s++) wallGrid(ctx, s, E, -pit, 0, st * 1.3, amp * 1.4, 10 + s);
  ctx.albedo(null); ctx.color("oklch(0.45 0.16 135)"); ctx.emissive("oklch(0.42 0.18 135)"); flat(ctx, -E, -E, E, E, -pit); ctx.emissive(null);
  // the island: a rock mesa standing out of the pit, flat top, the sides breaking out wider as they fall
  ctx.albedo(ROCK); ctx.color("oklch(0.36 0.025 120)"); { const n = lod <= 2 ? 40 : 20, rows = lod <= 2 ? 8 : 3, rad = (a, y) => R * (1 + (-y / pit) * 0.35) + vn(a * 3, y * 0.08) * 3 * amp * Math.min(1, -y / 4);
    for (let k = 0; k < n; k++) { const a0 = k / n * 6.283, a1 = (k + 1) / n * 6.283;
      ctx.tri(0, 0, 0, Math.cos(a1) * R, 0, Math.sin(a1) * R, Math.cos(a0) * R, 0, Math.sin(a0) * R);
      for (let j = 0; j < rows; j++) { const yt = -j / rows * pit, yb = -(j + 1) / rows * pit, P = (a, y) => [Math.cos(a) * rad(a, y), y, Math.sin(a) * rad(a, y)];
        ctx.quad(...P(a1, yb), ...P(a0, yb), ...P(a0, yt), ...P(a1, yt)); } } }
  // the rock's life: stalactites over the pit, columns on the ledge corners, crystals and waste drums on the ledge, a kerb of rubble at the island rim
  if (lod <= 3) { const n = lod <= 2 ? 8 : 5; ctx.color("oklch(0.36 0.02 110)");
    for (let i = 0; i < (lod <= 2 ? 60 : 24); i++) { const x = (hash(i, 7) - 0.5) * hw * 1.9, z = (hash(7, i) - 0.5) * hw * 1.9; if (Math.hypot(x, z) < 22) continue; cone(ctx, x, z, 1 + hash(i, 9) * 2.5, 4 + hash(i, 5) * 14, n, h - 8, true); }
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = sx * (hw - 8), z = sz * (hw - 8); cone(ctx, x, z, 6, h * 0.6, n); cone(ctx, x, z, 5, h * 0.45, n, h, true); }
    for (let i = 0; i < 14; i++) { const s = i % 4, t = (hash(i, 3) - 0.5) * 2 * (E - 14), off = E + 4 + hash(3, i) * (hw - E - 10); const [x, z] = s === 0 ? [t, -off] : s === 1 ? [t, off] : s === 2 ? [off, t] : [-off, t];
      if (Math.abs(t) < 10) continue; crystal(ctx, x, 0, z, 2 + hash(i, 2) * 2.2, i + 3); }
    ctx.color("oklch(0.34 0.02 110)"); for (let k = 0; k < (lod <= 2 ? 36 : 14); k++) { const a = k / (lod <= 2 ? 36 : 14) * 6.283 + 0.09; if (Math.abs(Math.sin(a * 2)) < 0.12) continue; cone(ctx, Math.cos(a) * (R - 1.2), Math.sin(a) * (R - 1.2), 0.9 + hash(k, 1) * 0.8, 0.6 + hash(1, k) * 0.9, 6); } }
  if (lod <= 2) for (let i = 0; i < 18; i++) { const s = i % 4, t = (hash(i, 13) - 0.5) * 2 * (E - 12), off = E + 3 + hash(13, i) * 8; const [x, z] = s === 0 ? [t, -off] : s === 1 ? [t, off] : s === 2 ? [off, t] : [-off, t]; if (Math.abs(t) < 8) continue; drum(ctx, x, z, lod <= 1 ? 12 : 7); }
  ctx.albedo(null);
}
function hallCollider(ctx, P) {
  const { hw, h, E, R, pit, bw } = P0(P), g = bw / 2, W = 5;
  const vq = (x0, z0, x1, z1, y0, y1) => ctx.quad(x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0);
  flat(ctx, -hw, -hw, hw, -E, 0); flat(ctx, -hw, E, hw, hw, 0); flat(ctx, -hw, -E, -E, E, 0); flat(ctx, E, -E, hw, E, 0); flat(ctx, -E, -E, E, E, -pit);
  for (let k = 0; k < 48; k++) { const a0 = k / 48 * 6.283, a1 = (k + 1) / 48 * 6.283; ctx.tri(0, 0, 0, Math.cos(a1) * R, 0, Math.sin(a1) * R, Math.cos(a0) * R, 0, Math.sin(a0) * R); }
  // outer walls and ceiling, the mouth left open
  vq(-hw, -hw, hw, -hw, 0, h); vq(hw, hw, -hw, hw, 0, h); vq(hw, -hw, hw, hw, 0, h);
  vq(-hw, hw, -hw, MOUTH, 0, h); vq(-hw, -MOUTH, -hw, -hw, 0, h); vq(-hw, MOUTH, -hw, -MOUTH, MOUTH_H, h);
  ctx.quad(-hw, h, -hw, hw, h, -hw, hw, h, hw, -hw, h, hw);
  // invisible walls on the ledge lip, a gap for each bridge
  for (const s of [-1, 1]) { vq(-E, s * E, -g, s * E, 0, W); vq(g, s * E, E, s * E, 0, W); vq(s * E, -E, s * E, -g, 0, W); vq(s * E, g, s * E, E, 0, W); }
  // … and round the island rim
  for (let k = 0; k < 64; k++) { const a0 = k / 64 * 6.283, a1 = (k + 1) / 64 * 6.283, m = (a0 + a1) / 2; const x0 = Math.cos(a0) * R, z0 = Math.sin(a0) * R, x1 = Math.cos(a1) * R, z1 = Math.sin(a1) * R;
    if ((Math.abs(Math.sin(m)) * R < g + 0.5) || (Math.abs(Math.cos(m)) * R < g + 0.5)) continue; vq(x0, z0, x1, z1, 0, W); }
}
// ── a bridge: two steel girders, a plank deck on cross-beams, rails, lamps, a truss below ──
function bridge(ctx, P, lod) {
  const L = P.len ?? 72, w = P.bw ?? 6, g = w / 2;
  ctx.albedo(RUST); ctx.color("oklch(0.4 0.04 55)");
  for (const s of [-1, 1]) box(ctx, s * g - 0.25, -1.6, -L, s * g + 0.25, -0.15, 0); // girders
  for (let z = 0; z > -L; z -= 3) box(ctx, -g, -0.5, z - 0.2, g, -0.15, z); // cross beams
  if (lod <= 2) { ctx.color("oklch(0.36 0.035 55)"); for (let z = 0; z > -L + 4; z -= 6) for (const s of [-1, 1]) { // the truss under the deck: diagonals between the girders' bottom chord and a keel
      const za = z, zb = z - 6; ctx.quad(s * g, -1.6, za, s * g, -1.6, za - 0.25, 0, -4.2, zb, 0, -4.2, zb + 0.25); }
    box(ctx, -0.2, -4.4, -L + 2, 0.2, -4.0, -2); }
  ctx.albedo(WOOD); ctx.color("oklch(0.48 0.04 60)"); box(ctx, -g + 0.1, -0.15, -L, g - 0.1, 0, 0); // deck
  ctx.albedo(RUST); ctx.color("oklch(0.42 0.04 50)");
  for (const s of [-1, 1]) { for (let z = 0; z >= -L; z -= 3) box(ctx, s * g - 0.06, 0, z - 0.06, s * g + 0.06, 1.15, z + 0.06); box(ctx, s * g - 0.06, 1.05, -L, s * g + 0.06, 1.17, 0); box(ctx, s * g - 0.04, 0.55, -L, s * g + 0.04, 0.62, 0); }
  ctx.albedo(null); // lamps on tall posts at each third
  for (const z of [-L * 0.2, -L * 0.5, -L * 0.8]) for (const s of [-1, 1]) { ctx.color("oklch(0.22 0.01 250)"); box(ctx, s * (g + 0.1) - 0.07, 0, z - 0.07, s * (g + 0.1) + 0.07, 3.4, z + 0.07); box(ctx, s * (g + 0.1) - 0.5 * s - 0.07, 3.3, z - 0.07, s * (g + 0.1) + 0.07, 3.4, z + 0.07);
    ctx.emissive("oklch(0.9 0.12 80)"); ctx.color("#fff1c8"); box(ctx, s * (g - 0.4) - 0.14, 3.05, z - 0.14, s * (g - 0.4) + 0.14, 3.3, z + 0.14); ctx.emissive(null); }
}
function bridgeCollider(P) { const L = P.len ?? 72, w = P.bw ?? 6, g = w / 2;
  return [{ kind: "box", width: w, height: 0.4, depth: L + 1, center: [0, -0.2, -L / 2] },
    { kind: "box", width: 0.3, height: 5, depth: L + 1, center: [-g - 0.15, 2.5, -L / 2] }, { kind: "box", width: 0.3, height: 5, depth: L + 1, center: [g + 0.15, 2.5, -L / 2] }]; }
// ── a hut: corrugated walls on a timber frame, a door on +Z, a lean-to roof ──
function hutBoxes(P) { const w = P.w ?? 6, d = P.d ?? 5, h = 2.9, T = 0.12, hx = w / 2, hz = d / 2, dw = 0.6;
  return [[-hx, 0, -hz, hx, h + 0.5, -hz + T], [-hx, 0, -hz, -hx + T, h, hz], [hx - T, 0, -hz, hx, h, hz],
    [-hx, 0, hz - T, -dw, h, hz], [dw, 0, hz - T, hx, h, hz], [-dw, 2.1, hz - T, dw, h, hz], [-hx, 0, -hz, hx, 0.12, hz]]; }
function hut(ctx, P, lod) { const w = P.w ?? 6, d = P.d ?? 5, hx = w / 2, hz = d / 2, tint = P.tint ?? "oklch(0.45 0.05 60)";
  ctx.albedo(RUST); ctx.color(tint); for (const b of hutBoxes(P)) box(ctx, ...b);
  ctx.color("oklch(0.36 0.03 50)"); { const y0 = 3.4, y1 = 2.9; ctx.quad(-hx - 0.4, y0, -hz - 0.4, -hx - 0.4, y1, hz + 0.6, hx + 0.4, y1, hz + 0.6, hx + 0.4, y0, -hz - 0.4); ctx.quad(hx + 0.4, y0, -hz - 0.4, hx + 0.4, y1, hz + 0.6, -hx - 0.4, y1, hz + 0.6, -hx - 0.4, y0, -hz - 0.4); }
  if (lod <= 2) { ctx.albedo(WOOD); ctx.color("oklch(0.42 0.04 60)"); box(ctx, -0.55, 0, hz + 0.3, 0.55, 2.05, hz + 0.36); // the door, hanging open off its hinge
    ctx.albedo(null); ctx.color("oklch(0.8 0.16 92)"); box(ctx, -0.3, 2.3, hz + 0.01, 0.3, 2.7, hz + 0.03);
    ctx.emissive("oklch(0.85 0.12 75)"); ctx.color("#ffe9b8"); box(ctx, 0.9, 2.5, hz + 0.05, 1.1, 2.7, hz + 0.2); ctx.emissive(null); }
  ctx.albedo(null);
}
export function geometry(ctx) { const P = ctx.params ?? {}, lod = ctx.lod ?? 1;
  return P.kind === "bridge" ? bridge(ctx, P, lod) : P.kind === "hut" ? hut(ctx, P, lod) : hall(ctx, P, lod); }
export function collider(ctx) { const P = ctx.params ?? {};
  if (P.kind === "bridge") return bridgeCollider(P);
  if (P.kind === "hut") return hutBoxes(P).map(([x0, y0, z0, x1, y1, z1]) => ({ kind: "box", width: x1 - x0, height: y1 - y0, depth: z1 - z0, center: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] }));
  return hallCollider(ctx, P); }
