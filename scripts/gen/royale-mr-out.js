// СТАРАЯ ЗОНА БЛОКАДЫ, the outskirts (lane mr-out): perimeter wall, watchtowers, the breach, the checkpoint, exits,
// insertion camps, wrecks, dead trees, power line. One script, params.kind picks the piece; geometry and collider are
// built by the same code through an emitter: s() is solid (drawn + collides), d() is drawn only, h() collides only.
// Randomness is a hash of params.seed so the collider and every LOD agree.
import { box } from "./shapes.js";
const TC = "cdn/texture-weathered-concrete-wall.png", TR = "cdn/texture-rusted-metal-sheet.png", TW = "cdn/texture-weathered-wood-planks.png";
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 7.13) * 43758.5453; return v - Math.floor(v); };
const D = Math.PI / 180;
function rot(v, yaw = 0, pitch = 0, roll = 0) { // roll (z), pitch (x), yaw (y), degrees
  let [x, y, z] = v, c, s;
  c = Math.cos(roll * D); s = Math.sin(roll * D); [x, y] = [x * c - y * s, x * s + y * c];
  c = Math.cos(pitch * D); s = Math.sin(pitch * D); [y, z] = [y * c - z * s, y * s + z * c];
  c = Math.cos(yaw * D); s = Math.sin(yaw * D); [x, z] = [x * c + z * s, -x * s + z * c];
  return [x, y, z];
}
function E(ctx, col) {
  const g = !col;
  const e = {
    g, ox: 0, oy: 0, oz: 0, lod: g ? ctx.lod : 1, fine: g ? ctx.lod <= 1 : false,
    c: (v) => { if (g) ctx.color(v); },
    tex: (t) => { if (g) ctx.albedo(t && ctx.lod <= 1 && ctx.quality !== "low" && ctx.device?.quality !== "low" ? t : null); },
    mat: (r, m = 0) => { if (g) { ctx.roughness(r); ctx.metalness(m); } },
    s(x0, y0, z0, x1, y1, z1) { if (g) e.d(x0, y0, z0, x1, y1, z1); else e.h(x0, y0, z0, x1, y1, z1); },
    d(x0, y0, z0, x1, y1, z1) { if (g && x1 > x0 && y1 > y0 && z1 > z0) box(ctx, x0 + e.ox, y0 + e.oy, z0 + e.oz, x1 + e.ox, y1 + e.oy, z1 + e.oz); },
    h(x0, y0, z0, x1, y1, z1) { if (!g && x1 > x0 && y1 > y0 && z1 > z0) col.push({ kind: "box", width: x1 - x0, height: y1 - y0, depth: z1 - z0, center: [(x0 + x1) / 2 + e.ox, (y0 + y1) / 2 + e.oy, (z0 + z1) / 2 + e.oz] }); },
    q(a, b, c, d) { if (g) ctx.quad(a[0] + e.ox, a[1] + e.oy, a[2] + e.oz, b[0] + e.ox, b[1] + e.oy, b[2] + e.oz, c[0] + e.ox, c[1] + e.oy, c[2] + e.oz, d[0] + e.ox, d[1] + e.oy, d[2] + e.oz); },
    t(a, b, c) { if (g) ctx.tri(a[0] + e.ox, a[1] + e.oy, a[2] + e.oz, b[0] + e.ox, b[1] + e.oy, b[2] + e.oz, c[0] + e.ox, c[1] + e.oy, c[2] + e.oz); },
  };
  return e;
}
// an oriented box: centre, half sizes, turned (deco only)
function ob(e, cx, cy, cz, hx, hy, hz, yaw = 0, pitch = 0, roll = 0) {
  if (!e.g) return;
  const P = (sx, sy, sz) => { const r = rot([sx * hx, sy * hy, sz * hz], yaw, pitch, roll); return [cx + r[0], cy + r[1], cz + r[2]]; };
  e.q(P(-1, 1, -1), P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1)); e.q(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1));
  e.q(P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1)); e.q(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1));
  e.q(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)); e.q(P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), P(1, -1, -1));
}
// a round bar from a to b (deco)
function pipe(e, a, b, r, seg = 6, r2 = r) {
  if (!e.g) return;
  const ax = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...ax) || 1, n = ax.map((v) => v / L);
  const up = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let u = [n[1] * up[2] - n[2] * up[1], n[2] * up[0] - n[0] * up[2], n[0] * up[1] - n[1] * up[0]]; const ul = Math.hypot(...u); u = u.map((v) => v / ul);
  const w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const ring = (p, rr, i) => { const t = (i / seg) * Math.PI * 2, c = Math.cos(t) * rr, s = Math.sin(t) * rr; return [p[0] + u[0] * c + w[0] * s, p[1] + u[1] * c + w[1] * s, p[2] + u[2] * c + w[2] * s]; };
  for (let i = 0; i < seg; i++) e.q(ring(a, r, i), ring(a, r, i + 1), ring(b, r2, i + 1), ring(b, r2, i));
}
// a wall along one axis with rectangular holes: axis "x" runs a0..a1 at z = c; holes { a0, a1, y0, y1 }
function wall(e, axis, c, a0, a1, yb, h, T, opens = []) {
  const edges = new Set([a0, a1]);
  for (const o of opens) { edges.add(Math.max(a0, o.a0)); edges.add(Math.min(a1, o.a1)); }
  const ed = [...edges].sort((p, q) => p - q);
  for (let i = 0; i < ed.length - 1; i++) {
    const s0 = ed[i], s1 = ed[i + 1]; if (s1 - s0 < 0.01) continue;
    const mid = (s0 + s1) / 2, holes = opens.filter((o) => o.a0 < mid && o.a1 > mid).sort((p, q) => p.y0 - q.y0);
    let y = yb;
    const seg = (y0, y1) => { if (y1 - y0 < 0.01) return; axis === "x" ? e.s(s0, y0, c - T / 2, s1, y1, c + T / 2) : e.s(c - T / 2, y0, s0, c + T / 2, y1, s1); };
    for (const o of holes) { seg(y, o.y0); y = Math.max(y, o.y1); }
    seg(y, h);
  }
}
// a flight of steps along z: x0..x1, from (zStart, yStart) climbing to yEnd at zEnd; solid down to yBase
function stairs(e, x0, x1, zS, zE, yS, yE, yBase, rise = 0.19) {
  const n = Math.max(1, Math.round(Math.abs(yE - yS) / rise)), dz = (zE - zS) / n, dy = (yE - yS) / n;
  for (let i = 0; i < n; i++) {
    const za = zS + dz * i, zb = za + dz, top = yS + dy * (i + 1);
    e.s(x0, Math.min(yBase, top - 0.2), Math.min(za, zb), x1, top, Math.max(za, zb));
  }
}
const CONC = (k) => `oklch(${0.9 + k * 0.08} 0.012 ${85 + k * 20})`;
// barbed concertina over x0..x1 at height y
function coil(e, x0, x1, y, z = 0) {
  if (!e.g || e.lod >= 3) return;
  e.c("#4b4640"); e.tex(null); e.mat(0.5, 0.8);
  const turns = (x1 - x0) * (e.lod <= 1 ? 2.2 : 1), segs = e.lod <= 1 ? 7 : 5, r = 0.3, n = Math.ceil(turns * segs);
  const P = (i) => { const t = (i / segs) * Math.PI * 2; return [x0 + ((x1 - x0) * i) / n, y + r + Math.cos(t) * r, z + Math.sin(t) * r]; };
  for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1); e.q(a, b, [b[0], b[1] + 0.03, b[2]], [a[0], a[1] + 0.03, a[2]]); }
}
// a heap of broken concrete chunks around (cx, cz), up to height hh (deco)
function rubble(e, cx, cz, rx, rz, hh, n, seed) {
  for (let i = 0; i < n; i++) {
    const a = hash(seed, i) * 6.283, d = Math.sqrt(hash(seed, i + 50)), x = cx + Math.cos(a) * rx * d, z = cz + Math.sin(a) * rz * d;
    const s = 0.18 + hash(seed, i + 90) * 0.45, y = Math.max(0, hh * (1 - d) - s * 0.5);
    e.c(i % 5 === 0 ? "oklch(0.55 0.02 60)" : CONC(hash(seed, i + 7) - 0.5));
    ob(e, x, y + s * 0.4, z, s, s * 0.55, s * 0.8, hash(seed, i + 3) * 180, hash(seed, i + 4) * 40 - 20, hash(seed, i + 5) * 40 - 20);
  }
}
// ───────────────────────── perimeter wall segment: along x, inner face −z, posts at ys
function wallSeg(e, p) {
  const ys = p.ys ?? [0, 0], n = ys.length - 1, L = p.len ?? n * 3.7, m = L / n, H = p.h ?? 3.5, seed = p.seed ?? 1;
  const gaps = new Set(p.gaps ?? []);
  for (let i = 0; i <= n; i++) {
    const x = -L / 2 + i * m;
    e.tex(TC); e.mat(0.95); e.c(CONC(-0.15));
    e.s(x - 0.17, ys[i] - 1.2, -0.22, x + 0.17, ys[i] + H + 0.2, 0.22);
    if (e.fine) { e.tex(null); e.c("#3d3833"); e.mat(0.6, 0.7); e.d(x - 0.03, ys[i] + H + 0.2, -0.03, x + 0.03, ys[i] + H + 0.95, 0.03); }
  }
  for (let i = 0; i < n; i++) {
    const x0 = -L / 2 + i * m + 0.17, x1 = x0 + m - 0.34, yb = Math.min(ys[i], ys[i + 1]) - 0.6, yt = (ys[i] + ys[i + 1]) / 2 + H, k = hash(seed, i);
    if (i === p.breach) continue;
    if (gaps.has(i)) { // collapsed: rubble and a toppled slab fill it; the border still holds
      e.tex(TC); e.mat(0.95);
      rubble(e, (x0 + x1) / 2, -0.6, m * 0.55, 1.4, 1.7, e.lod <= 1 ? 16 : 7, seed * 31 + i);
      e.c(CONC(k - 0.5)); ob(e, (x0 + x1) / 2, yb + 1.6, 0.9, m * 0.48, 1.6, 0.12, 8, -58, 6);
      e.h(x0, yb, -0.8, x1, yt + 2.5, 0.8);
      coil(e, x0, x1, yb + 0.9, -1.4);
      continue;
    }
    e.tex(TC); e.mat(0.95); e.c(CONC(k - 0.5));
    e.s(x0, yb, -0.12, x1, yt, 0.12);
    e.h(x0 - 0.2, yt, -0.3, x1 + 0.2, yt + 2.4, 0.3); // the wire keeps anyone off the top
    if (e.lod <= 2) { // bands of old paint on the inner face, soot, a broken top corner
      e.tex(null); const z = -0.125;
      const paint = k < 0.33 ? "oklch(0.62 0.05 150)" : k < 0.55 ? "oklch(0.66 0.07 80)" : k < 0.7 ? "oklch(0.55 0.05 240)" : null;
      if (paint) { e.c(paint); e.q([x0 + 0.1, yb + 0.7, z], [x0 + 0.1, yb + 1.9 + k, z], [x1 - 0.1 - k, yb + 1.7 + k, z], [x1 - 0.1, yb + 0.7, z]); }
      if (hash(seed, i + 300) < 0.25) for (let s = 0; s < 6; s++) { e.c(s % 2 ? "oklch(0.92 0.01 90)" : "oklch(0.5 0.15 28)"); const a = x0 + s * (x1 - x0) / 6; e.q([a, yb + 0.65, z - 0.002], [a, yb + 1.05, z - 0.002], [a + (x1 - x0) / 6, yb + 1.05, z - 0.002], [a + (x1 - x0) / 6, yb + 0.65, z - 0.002]); }
      if (hash(seed, i + 400) < 0.4) { e.c("oklch(0.3 0.01 60 / 0.55)"); const a = x0 + hash(seed, i + 401) * (x1 - x0 - 1); e.q([a, yt - 2.2, z - 0.003], [a + 0.2, yt, z - 0.003], [a + 1.1, yt, z - 0.003], [a + 0.8, yt - 1.6, z - 0.003]); }
      if (e.fine) { e.c("oklch(0.45 0.02 60)"); e.d(x0, yb + 1.95 + (ys[i] - ys[i + 1]) * 0, -0.13, x1, yb + 2.0, -0.12); }
    }
    coil(e, x0 - 0.17, x1 + 0.17, yt + 0.05);
  }
}
// ───────────────────────── watchtower: platform 3.2 m square at H, stair down toward +z
function tower(e, p) {
  const H = 4.2, hw = 1.6, dep = p.dep ?? 2.5, seed = p.seed ?? 3;
  e.tex(null); e.mat(0.6, 0.7); e.c("oklch(0.42 0.03 50)");
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) e.s(sx * hw - 0.1, -dep, sz * hw - 0.1, sx * hw + 0.1, H + 2.4, sz * hw + 0.1);
  if (e.lod <= 2) for (const [a, b] of [[[-hw, 0, -hw], [hw, H - 0.2, -hw]], [[hw, 0, -hw], [-hw, H - 0.2, -hw]], [[-hw, 0, -hw], [-hw, H - 0.2, hw]], [[-hw, 0, hw], [-hw, H - 0.2, -hw]], [[hw, 0, -hw], [hw, H - 0.2, hw]], [[hw, 0, hw], [hw, H - 0.2, -hw]]]) pipe(e, a, b, 0.04, 4);
  e.tex(TW); e.mat(0.95); e.c("oklch(0.86 0.03 70)");
  e.s(-hw - 0.15, H - 0.15, -hw - 0.15, hw + 0.15, H, hw + 0.15);
  // plank breastwork, open at the stair (+z, x −0.55..0.55)
  e.s(-hw - 0.15, H, -hw - 0.15, hw + 0.15, H + 1.1, -hw + 0.0);
  e.s(-hw - 0.15, H, -hw, -hw, H + 1.1, hw + 0.15); e.s(hw, H, -hw, hw + 0.15, H + 1.1, hw + 0.15);
  e.s(-hw, H, hw, -0.6, H + 1.1, hw + 0.15); e.s(0.6, H, hw, hw, H + 1.1, hw + 0.15);
  e.tex(TR); e.mat(0.7, 0.6); e.c("oklch(0.72 0.06 45)");
  ob(e, 0, H + 2.5, 0, hw + 0.45, 0.06, hw + 0.45, 0, 6, 0); e.h(-hw - 0.4, H + 2.4, -hw - 0.4, hw + 0.4, H + 2.6, hw + 0.4);
  // the stair, 0.2 rise, 0.3 tread, landing on the deck at z = hw
  const n = Math.round(H / 0.2), run = n * 0.3;
  e.tex(TW); e.mat(0.95); e.c("oklch(0.8 0.03 70)");
  for (let i = 0; i < n; i++) { const za = hw + run - (i + 1) * 0.3, top = (i + 1) * 0.2; if (e.g) e.d(-0.55, top - 0.06, za, 0.55, top, za + 0.3); e.h(-0.55, -1.5, za, 0.55, top, za + 0.3); }
  e.tex(null); e.c("oklch(0.4 0.03 50)"); e.mat(0.6, 0.7);
  for (const x of [-0.6, 0.6]) { pipe(e, [x, 0, hw + run], [x, H, hw], 0.05, 4); if (e.fine) pipe(e, [x, 1.0, hw + run], [x, H + 1.0, hw], 0.025, 4); }
  // searchlight on the front rail
  if (e.lod <= 2) { e.c("#2c2e2b"); pipe(e, [0, H + 1.1, -hw - 0.05], [0, H + 1.4, -hw - 0.05], 0.03, 4); e.c("#3a3c38"); pipe(e, [0, H + 1.5, -hw + 0.15], [0, H + 1.45, -hw - 0.35], 0.2, 8, 0.24); e.c("#d8d4b8"); pipe(e, [0, H + 1.45, -hw - 0.351], [0, H + 1.45, -hw - 0.36], 0.22, 8, 0.01); }
  if (e.lod <= 2) { e.tex(null); e.c("oklch(0.5 0.15 28)"); for (let s = 0; s < 4; s++) e.d(-hw - 0.16, H + 0.4, -hw + s * 0.8, -hw - 0.15, H + 0.7, -hw + s * 0.8 + 0.4); }
}
// ───────────────────────── the breach: an inner wall run with one slab knocked flat, a rubble ramp, a ladder
function breach(e, p) {
  e.oz = 3; wallSeg(e, { ys: Array(10).fill(0), len: 33, seed: 77, breach: 4 }); e.oz = 0;
  const m = 3.3, x0 = -m / 2 + 0.17, x1 = m / 2 - 0.17;
  // jagged stubs of the broken slab, rebar poking out
  e.tex(TC); e.mat(0.95); e.c(CONC(0.1));
  for (let k = 0; k < 6; k++) { const a = x0 + k * (x1 - x0) / 6, top = 0.5 + hash(9, k) * (k === 0 || k === 5 ? 2.4 : 0.6); e.s(a, -0.6, 2.88, a + (x1 - x0) / 6, top, 3.12); }
  if (e.lod <= 2) { e.tex(null); e.c("#4a3a2c"); e.mat(0.6, 0.8); for (let k = 0; k < 7; k++) { const a = x0 + 0.2 + k * 0.42; pipe(e, [a, 0.4, 3], [a + (hash(4, k) - 0.5) * 0.6, 1.2 + hash(5, k) * 1.2, 3 + (hash(6, k) - 0.5) * 0.8], 0.015, 3); } }
  // the slab, toppled inward, lying across the rubble: walkable ramp up over the stub
  e.tex(TC); e.mat(0.95); e.c(CONC(-0.2));
  ob(e, 0.3, 0.55, 1.2, 1.6, 0.12, 1.75, 4, -14, 2);
  rubble(e, 0, 3.0, 2.6, 2.2, 1.0, e.lod <= 1 ? 22 : 9, 55);
  for (let i = 0; i < 6; i++) e.h(-1.4, -0.5, -0.4 + i * 0.6, 1.4, 0.2 + i * 0.2, 0.2 + i * 0.6); // ramp up to the stub top
  stairs(e, -1.4, 1.4, 4.0, 6.8, 1.3, 0.0, -0.5, 0.2);
  // a ladder leant on the next slab, right of the hole
  e.tex(null); e.c("oklch(0.45 0.04 60)"); e.mat(0.7, 0.6);
  for (const dx of [2.6, 3.1]) pipe(e, [dx, 0, 2.1], [dx, 3.6, 2.85], 0.03, 4);
  for (let r = 1; r < 11; r++) { const t = r / 11; pipe(e, [2.6, t * 3.6, 2.1 + t * 0.75], [3.1, t * 3.6, 2.1 + t * 0.75], 0.018, 4); }
}
// ───────────────────────── dead trees and dry bushes: params.items [[x, y, z, scale, kind]] (0 tree, 1 bush)
function deadwood(e, p) {
  const seg = e.lod <= 1 ? 6 : e.lod <= 3 ? 4 : 3;
  for (const [i, it] of (p.items ?? []).entries()) {
    const [x, y, z, s, kind] = it, k = hash(i, 17);
    if (kind === 0) {
      const h = 6 * s, r = 0.22 * s;
      e.c(`oklch(${0.36 + k * 0.08} 0.02 60)`); e.tex(null); e.mat(1);
      const lean = [(hash(i, 1) - 0.5) * 0.8, 0, (hash(i, 2) - 0.5) * 0.8];
      const top = [x + lean[0], y + h, z + lean[2]];
      pipe(e, [x, y - 0.3, z], top, r, seg, r * 0.25);
      e.h(x - r, y - 0.3, z - r, x + r, y + h * 0.6, z + r);
      if (e.lod <= 3) for (let b = 0; b < 4; b++) {
        const t = 0.4 + b * 0.14, a = hash(i, b + 5) * 6.283, l = (2.4 - b * 0.4) * s;
        const st = [x + lean[0] * t, y + h * t, z + lean[2] * t], en = [st[0] + Math.cos(a) * l, st[1] + l * 0.7, st[2] + Math.sin(a) * l];
        pipe(e, st, en, r * (0.45 - b * 0.06), Math.max(3, seg - 2), 0.02);
        if (e.lod <= 2) for (let w = 0; w < 2; w++) { const a2 = a + (w ? 0.8 : -0.8); pipe(e, en, [en[0] + Math.cos(a2) * l * 0.4, en[1] + l * 0.35, en[2] + Math.sin(a2) * l * 0.4], 0.03, 3, 0.01); }
      }
    } else if (e.lod <= 3) {
      e.c(`oklch(${0.5 + k * 0.1} 0.06 ${70 + k * 20})`); e.tex(null); e.mat(1);
      for (let b = 0; b < (e.lod <= 1 ? 9 : 5); b++) { const a = hash(i, b + 30) * 6.283, l = (0.7 + hash(i, b + 40) * 0.7) * s; pipe(e, [x, y - 0.1, z], [x + Math.cos(a) * l * 0.6, y + l, z + Math.sin(a) * l * 0.6], 0.03, 3, 0.008); }
    }
  }
}
// ───────────────────────── a rusted Lada: −z front, 4.1 × 1.62
function lada(e, p, ox = 0, oz = 0, yaw = 0) {
  const k = p.seed ?? 1, paint = ["oklch(0.55 0.06 150)", "oklch(0.5 0.07 30)", "oklch(0.6 0.05 240)", "oklch(0.7 0.07 85)", "oklch(0.75 0.01 90)"][Math.floor(hash(k, 1) * 5)];
  const tilt = (hash(k, 2) - 0.5) * 6, R = (v) => { const r = rot(v, yaw, 0, tilt); return [ox + r[0], r[1], oz + r[2]]; };
  const bx = (x0, y0, z0, x1, y1, z1) => ob(e, ...R([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]), (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, yaw, 0, tilt);
  e.tex(TR); e.mat(0.8, 0.4); e.c(paint);
  bx(-0.81, 0.28, -2.05, 0.81, 0.85, 2.05);
  e.c("oklch(0.6 0.08 45)"); bx(-0.82, 0.3, -1.4, 0.82, 0.55, 1.1); // rust bloom along the sills
  if (e.g) { // cabin: a sloped glasshouse
    e.c(paint); const P = (x, y, z) => R([x, y, z]);
    const y0 = 0.85, y1 = 1.36;
    e.q(P(-0.78, y0, -0.75), P(-0.66, y1, -0.35), P(0.66, y1, -0.35), P(0.78, y0, -0.75));
    e.q(P(-0.66, y1, -0.35), P(-0.66, y1, 0.85), P(0.66, y1, 0.85), P(0.66, y1, -0.35));
    e.q(P(0.78, y0, 1.15), P(0.66, y1, 0.85), P(-0.66, y1, 0.85), P(-0.78, y0, 1.15));
    for (const s of [-1, 1]) e.q(P(s * 0.78, y0, -0.75), P(s * 0.78, y0, 1.15), P(s * 0.66, y1, 0.85), P(s * 0.66, y1, -0.35));
    e.tex(null); e.c("#1a1c1d"); e.mat(0.3, 0.2); // empty window holes
    for (const s of [-1, 1]) e.q(P(s * 0.785, y0 + 0.05, -0.65), P(s * 0.785, y0 + 0.05, 1.05), P(s * 0.67, y1 - 0.04, 0.8), P(s * 0.67, y1 - 0.04, -0.32));
    e.q(P(-0.7, y0 + 0.06, -0.74), P(-0.6, y1 - 0.05, -0.37), P(0.6, y1 - 0.05, -0.37), P(0.7, y0 + 0.06, -0.74));
    e.c("#2a2a28"); for (const [x, z] of [[-0.72, -1.35], [0.72, -1.35], [-0.72, 1.3], [0.72, 1.3]]) { const c = R([x, 0.3, z]); pipe(e, [c[0] - (x < 0 ? 0.12 : -0.12) * Math.cos(yaw * D), c[1], c[2]], [c[0] + (x < 0 ? 0.12 : -0.12) * Math.cos(yaw * D), c[1], c[2]], 0.29 - (hash(k, x + z) < 0.4 ? 0.12 : 0), 8); }
    if (e.fine) { e.c("#b8b0a0"); bx(-0.8, 0.45, -2.1, 0.8, 0.55, -2.05); bx(-0.8, 0.45, 2.05, 0.8, 0.55, 2.1); e.c("#d9c78a"); bx(-0.7, 0.62, -2.07, -0.45, 0.76, -2.05); bx(0.45, 0.62, -2.07, 0.7, 0.76, -2.05); }
  }
}
function ladaHit(e, ox, oz, yaw) { const r = Math.abs(Math.sin(yaw * D)) > 0.7; e.h(ox - (r ? 2 : 0.8), 0, oz - (r ? 0.8 : 2), ox + (r ? 2 : 0.8), 1.35, oz + (r ? 0.8 : 2)); }
// campfire ring: stones, charred logs, a log to sit on
function campfire(e, x, z, seed) {
  e.tex(null); e.mat(1);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; e.c(`oklch(${0.5 + hash(seed, i) * 0.15} 0.01 80)`); ob(e, x + Math.cos(a) * 0.55, 0.08, z + Math.sin(a) * 0.55, 0.14, 0.1, 0.11, a / D, 10, 0); }
  e.c("#151312"); e.d(x - 0.4, 0, z - 0.4, x + 0.4, 0.02, z + 0.4);
  e.c("#262019"); for (let i = 0; i < 3; i++) { const a = i * 2.1; pipe(e, [x + Math.cos(a) * 0.4, 0.05, z + Math.sin(a) * 0.4], [x - Math.cos(a) * 0.1, 0.25, z - Math.sin(a) * 0.1], 0.05, 5); }
  e.c("oklch(0.45 0.04 60)"); pipe(e, [x - 0.8, 0.18, z + 1.4], [x + 0.9, 0.18, z + 1.3], 0.17, 7); e.h(x - 0.8, 0, z + 1.15, x + 0.9, 0.35, z + 1.55);
}
// a board fence knocked flat, two posts still leaning
function fallenFence(e, x, z, yaw, seed) {
  e.tex(TW); e.mat(0.95);
  const R = (v) => { const r = rot(v, yaw); return [x + r[0], r[1], z + r[2]]; };
  for (let i = 0; i < 4; i++) { e.c(`oklch(${0.7 + hash(seed, i) * 0.15} 0.03 70)`); ob(e, ...R([-3 + i * 2, 0.08 + (i === 1 ? 0.15 : 0), 0.4]), 1.0, 0.04, 0.9, yaw, i === 1 ? 6 : 0, (hash(seed, i + 9) - 0.5) * 6); }
  e.tex(null); e.c("oklch(0.4 0.03 60)");
  pipe(e, R([-4, -0.3, -0.6]), R([-4.2, 1.6, -0.3]), 0.06, 5); pipe(e, R([4, -0.3, -0.6]), R([4.5, 1.2, 0.3]), 0.06, 5);
}
// ───────────────────────── concrete road blocks: [[x, z, yaw, type]] 0 jersey, 1 hedgehog, 2 cube
function blocks(e, p) {
  for (const [i, [x, z, yaw, t]] of (p.items ?? []).entries()) {
    e.tex(t === 1 ? TR : TC);
    if (t === 0) {
      e.mat(0.95); e.c(CONC(hash(i, 3) - 0.5));
      const R = (a, y, b) => { const r = rot([a, y, b], yaw); return [x + r[0], r[1], z + r[2]]; };
      const prof = [[-0.3, 0], [-0.25, 0.25], [-0.1, 0.4], [-0.08, 0.82], [0.08, 0.82], [0.1, 0.4], [0.25, 0.25], [0.3, 0]];
      for (let j = 0; j < prof.length - 1; j++) e.q(R(-1.5, prof[j][1], prof[j][0]), R(-1.5, prof[j + 1][1], prof[j + 1][0]), R(1.5, prof[j + 1][1], prof[j + 1][0]), R(1.5, prof[j][1], prof[j][0]));
      for (const s of [-1.5, 1.5]) for (let j = 1; j < prof.length - 2; j++) e.t(R(s, prof[0][1], prof[0][0]), R(s, prof[j][1], prof[j][0]), R(s, prof[j + 1][1], prof[j + 1][0]));
      if (e.lod <= 2) { e.tex(null); for (let s = 0; s < 6; s++) { e.c(s % 2 ? "oklch(0.88 0.01 90)" : "oklch(0.5 0.14 28)"); const a = -1.5 + s * 0.5; e.q(R(a, 0.42, -0.105), R(a, 0.8, -0.085), R(a + 0.5, 0.8, -0.085), R(a + 0.5, 0.42, -0.105)); } }
      const r = Math.abs(Math.sin(yaw * D)) > 0.7; e.h(x - (r ? 0.3 : 1.5), 0, z - (r ? 1.5 : 0.3), x + (r ? 0.3 : 1.5), 0.85, z + (r ? 1.5 : 0.3));
    } else if (t === 1) {
      e.mat(0.7, 0.6); e.c("oklch(0.6 0.05 45)");
      for (const [yy, pp, rr] of [[yaw, 0, 55], [yaw, 0, -55], [yaw + 90, 55, 0]]) ob(e, x, 0.62, z, 0.9, 0.08, 0.08, yy, pp, rr);
      e.h(x - 0.7, 0, z - 0.7, x + 0.7, 1.2, z + 0.7);
    } else { e.mat(0.95); e.c(CONC(-0.3)); ob(e, x, 0.5, z, 0.6, 0.5, 0.6, yaw, 0, 0); e.h(x - 0.6, 0, z - 0.6, x + 0.6, 1, z + 0.6); }
  }
}
// ───────────────────────── a power line: poles [[x, y, z]] in a row, one down, wires sagging
function powerline(e, p) {
  const poles = p.poles ?? [], down = p.down ?? -1, H = 8;
  const tops = poles.map(([x, y, z], i) => {
    e.tex(TW); e.mat(1); e.c("oklch(0.55 0.03 60)");
    if (i === down) { const nx = poles[i + 1] ?? poles[i - 1]; const a = Math.atan2(nx[2] - z, nx[0] - x) + 0.5; const tip = [x + Math.cos(a) * H, y + 0.3, z + Math.sin(a) * H]; pipe(e, [x, y + 0.1, z], tip, 0.14, 6, 0.11); e.h(x - 0.2, y, z - 0.2, x + 0.2, y + 0.5, z + 0.2); return [tip[0], tip[1] + 0.1, tip[2]]; }
    const lean = (hash(i, 8) - 0.5) * 0.7, top = [x + lean, y + H, z + lean * 0.5];
    pipe(e, [x, y - 1, z], top, 0.15, 6, 0.11); e.h(x - 0.15, y, z - 0.15, x + 0.15, y + H, z + 0.15);
    const nb = poles[i + 1] ?? poles[i - 1], a = Math.atan2(nb[2] - z, nb[0] - x) + Math.PI / 2;
    e.c("oklch(0.45 0.03 60)"); pipe(e, [top[0] - Math.cos(a) * 0.9, top[1] - 0.4, top[2] - Math.sin(a) * 0.9], [top[0] + Math.cos(a) * 0.9, top[1] - 0.4, top[2] + Math.sin(a) * 0.9], 0.06, 4);
    return top;
  });
  if (e.lod >= 4) return;
  e.tex(null); e.c("#232422"); e.mat(0.5, 0.8);
  for (let i = 0; i < tops.length - 1; i++) for (const off of [-0.8, 0.8]) {
    const a = tops[i], b = tops[i + 1], snapped = i === down || i + 1 === down, sag = snapped ? 0 : 1.1, n = e.lod <= 2 ? 8 : 4;
    let prev = null;
    for (let s = 0; s <= n; s++) {
      const t = s / n, pt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.4 - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t + off * (snapped ? 0.3 : 1)];
      if (snapped) pt[1] = Math.max(poles[i][1] + 0.05, pt[1] - 6 * Math.sin(t * Math.PI));
      if (prev) pipe(e, prev, pt, 0.012, 3); prev = pt;
    }
  }
}
