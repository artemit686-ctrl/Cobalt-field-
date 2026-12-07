// НУСА ПОДЗЕМЕЛЬЕ: the radioactive cavern and the research block in its middle (creator 2026-12-07).
// params.kind "cavern": a hall w×d×h around the origin, rough rock walls and a hanging ceiling, the bore mouth in the west wall at z 0,
//   glowing green seep pools, yellow waste drums, stalagmite pillars and violet crystal clusters (НУСА's crystals).
// params.kind "building": a two-storey concrete block w×d, floors fh apart: doors west and east, windows, a stair along the north wall,
//   an open upper floor, a flat roof with a parapet. Every wall is a list of boxes: drawn and collided the same.
import { box } from "./nusa-mine.js";
const ROCK = "cdn/texture-terrain-rock-cliff-realistic-albedo.png", CONC = "cdn/texture-weathered-concrete-slab-wall-stains.png";
const FLOOR = "cdn/texture-cracked-stained-concrete-floor.png", RUST = "cdn/texture-rusted-metal-sheet.png";
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1; };
const MOUTH = 2.5, MOUTH_H = 4.4;
// ── the cavern ──
const PILLARS = [[-38, -36, 3.2], [36, -40, 4], [-42, 34, 3.6], [40, 38, 2.8], [-20, -48, 2.4], [18, 46, 2.6], [-50, 0, 2.2], [48, 4, 3]];
const POOLS = [[-26, -20, 4], [28, 22, 5.5], [-30, 26, 3], [24, -28, 4.5], [0, -42, 3.5], [-6, 40, 3]];
const CRYST = [[-44, -14], [44, -18], [-12, 50], [30, -50], [-52, 22], [52, 30]];
const DRUMS = [[-22, -14], [-23.2, -13.2], [-21.4, -12.6], [30, 16], [31, 17.4], [-34, 30], [20, -34], [21.3, -33], [-8, -36], [6, 38]];
function cone(ctx, x, z, r, h, n, y0 = 0, down = false) { // a rough stalagmite (or stalactite hanging from y0 when down)
  for (let k = 0; k < n; k++) { const a0 = (k / n) * 6.283, a1 = ((k + 1) / n) * 6.283, w0 = 1 + vn(x + k, z) * 0.25, w1 = 1 + vn(x + k + 1, z) * 0.25;
    const tip = [x + r * 0.15, y0 + (down ? -h : h), z]; const p = [x + Math.cos(a0) * r * w0, y0, z + Math.sin(a0) * r * w0], q = [x + Math.cos(a1) * r * w1, y0, z + Math.sin(a1) * r * w1];
    const m0 = [x + Math.cos(a0) * r * w0 * 0.55, y0 + (down ? -h : h) * 0.45, z + Math.sin(a0) * r * w0 * 0.55], m1 = [x + Math.cos(a1) * r * w1 * 0.55, y0 + (down ? -h : h) * 0.45, z + Math.sin(a1) * r * w1 * 0.55];
    ctx.quad(...p, ...q, ...m1, ...m0); ctx.tri(...m0, ...m1, ...tip); }
}
function crystal(ctx, x, y, z, s, seed) { // a cluster of violet hexagonal shards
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
function cavern(ctx, P, lod) {
  const w = P.w ?? 120, d = P.d ?? 120, h = P.h ?? 30, hx = w / 2, hz = d / 2, st = lod <= 1 ? 4 : lod <= 2 ? 6 : lod <= 3 ? 15 : 60, amp = lod <= 3 ? 1 : 0;
  ctx.albedo(ROCK); ctx.color("oklch(0.42 0.02 120)"); if (lod <= 2) ctx.smooth();
  // walls: a grid on each side, pushed in by noise, flat at the floor; the west one leaves the bore mouth open
  const wall = (fn) => { const nu = Math.max(1, Math.round(w / st)), nv = Math.max(1, Math.round(h / st));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = fn(i / nu, j / nv), b = fn((i + 1) / nu, j / nv), c = fn((i + 1) / nu, (j + 1) / nv), e = fn(i / nu, (j + 1) / nv); if (!a) continue; ctx.quad(...a, ...b, ...c, ...e); } };
  const bump = (u, v, s) => (v < 0.02 ? 0 : (vn(u * 14 + s, v * 5) * 2.2 + vn(u * 40 + s, v * 14) * 0.7 + 1.6) * Math.min(1, v * 6)) * amp;
  wall((u, v) => [-hx + u * w, v * h, -hz + bump(u, v, 1)]);
  wall((u, v) => [hx - u * w, v * h, hz - bump(u, v, 2)]);
  wall((u, v) => [hx - bump(u, v, 3), v * h, -hz + u * d]);
  // west wall: rows above the mouth full, rows beside it cut around it
  { const nu = Math.max(1, Math.round(d / st)), nv = Math.max(1, Math.round(h / st)), fn = (u, v) => { const z = hz - u * d, y = v * h, near = Math.abs(z) < MOUTH + 3 && y < MOUTH_H + 3; return [-hx + (near ? 0 : bump(u, v, 4)), y, z]; };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const z0 = hz - i / nu * d, z1 = hz - (i + 1) / nu * d, y0 = j / nv * h, y1 = (j + 1) / nv * h;
      if (Math.max(z0, z1) > -MOUTH && Math.min(z0, z1) < MOUTH && y0 < MOUTH_H) { // this cell holds the mouth: frame around it flat
        const zs = [Math.max(z0, z1), MOUTH, -MOUTH, Math.min(z0, z1)];
        if (zs[0] > MOUTH) ctx.quad(-hx, y0, zs[0], -hx, y0, MOUTH, -hx, y1, MOUTH, -hx, y1, zs[0]);
        if (zs[3] < -MOUTH) ctx.quad(-hx, y0, -MOUTH, -hx, y0, zs[3], -hx, y1, zs[3], -hx, y1, -MOUTH);
        if (y1 > MOUTH_H) ctx.quad(-hx, MOUTH_H, MOUTH, -hx, MOUTH_H, -MOUTH, -hx, y1, -MOUTH, -hx, y1, MOUTH);
        continue; }
      const a = fn(i / nu, j / nv), b = fn((i + 1) / nu, j / nv), c = fn((i + 1) / nu, (j + 1) / nv), e = fn(i / nu, (j + 1) / nv); ctx.quad(...a, ...b, ...c, ...e); } }
  // ceiling: hanging rock, lower toward the walls
  { const n = Math.max(1, Math.round(w / st)), Y = (x, z) => h - (vn(x * 0.06, z * 0.06) * 3 + vn(x * 0.2, z * 0.2) * 1 + 2) * amp - Math.max(0, Math.max(Math.abs(x) / hx, Math.abs(z) / hz) - 0.7) * 12 * amp;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x0 = -hx + i / n * w, x1 = -hx + (i + 1) / n * w, z0 = -hz + j / n * d, z1 = -hz + (j + 1) / n * d; ctx.quad(x0, Y(x0, z0), z0, x0, Y(x0, z1), z1, x1, Y(x1, z1), z1, x1, Y(x1, z0), z0); } }
  // floor: packed rubble, a shallow wave
  ctx.color("oklch(0.4 0.025 110)"); { const n = Math.max(1, Math.round(w / (st * 1.5))), Y = (x, z) => lod <= 2 ? Math.max(0, vn(x * 0.09, z * 0.09)) * 0.12 : 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x0 = -hx + i / n * w, x1 = -hx + (i + 1) / n * w, z0 = -hz + j / n * d, z1 = -hz + (j + 1) / n * d; ctx.quad(x0, Y(x0, z0), z0, x0, Y(x0, z1), z1, x1, Y(x1, z1), z1, x1, Y(x1, z0), z0); } }
  ctx.flat();
  if (lod <= 3) { ctx.color("oklch(0.38 0.02 100)"); const n = lod <= 2 ? 9 : 5;
    for (const [x, z, r] of PILLARS) { cone(ctx, x, z, r, h * 0.55, n); cone(ctx, x + 0.6, z - 0.4, r * 0.8, h * 0.5, n, h, true); }
    for (let i = 0; i < (lod <= 2 ? 26 : 10); i++) { const x = (hash(i, 7) - 0.5) * w * 0.9, z = (hash(7, i) - 0.5) * d * 0.9; if (Math.abs(x) < 20 && Math.abs(z) < 14) continue; cone(ctx, x, z, 0.5 + hash(i, 9) * 1.2, 2 + hash(i, 5) * 5, n, h - 2.5, true); } }
  // seep pools: a glowing green film just over the floor
  ctx.albedo(null); ctx.color("oklch(0.62 0.17 130)"); ctx.emissive("oklch(0.55 0.2 128)");
  for (const [x, z, r] of POOLS) { const n = lod <= 2 ? 14 : 7; for (let k = 0; k < n; k++) { const a0 = k / n * 6.283, a1 = (k + 1) / n * 6.283, w0 = r * (1 + vn(x + k, z) * 0.3), w1 = r * (1 + vn(x + k + 1, z) * 0.3);
    ctx.tri(x, 0.06, z, x + Math.cos(a1) * w1, 0.06, z + Math.sin(a1) * w1, x + Math.cos(a0) * w0, 0.06, z + Math.sin(a0) * w0); } }
  ctx.emissive(null);
  if (lod <= 3) for (const [i, [x, z]] of CRYST.entries()) crystal(ctx, x, 0, z, 1.6 + hash(i, 2), i + 3);
  if (lod <= 2) for (const [x, z] of DRUMS) drum(ctx, x, z, lod <= 1 ? 12 : 7);
  ctx.albedo(null);
}
// ── the building ──
function wallsBig(P) { // НУСА v3 (creator 2026-12-07 «здание почти на весь островок, джагернаута внутрь»): a hall w×d, ground storey fh tall for the boss, a gallery floor above, doors 6 m wide on all four sides facing the bridges
  const w = P.w, d = P.d, fh = P.fh ?? 10, H = fh * 2, T = 0.5, hx = w / 2, hz = d / 2, out = [], DW = 3, DH = 5.5;
  out.push([-hx, 0, -hz, hx, 0.2, hz]);
  const run = (horiz, at, L, holes) => { const cuts = [-L / 2, L / 2]; for (const o of holes) cuts.push(o[0], o[1]); const xs = [...new Set(cuts)].sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], m = (a + b) / 2; const hole = holes.filter((o) => m > o[0] && m < o[1]);
      const spans = []; let y = 0; for (const o of hole.sort((p, q) => p[2] - q[2])) { if (o[2] > y) spans.push([y, o[2]]); y = o[3]; } if (y < H + 1) spans.push([y, H + 1]);
      for (const [y0, y1] of spans) out.push(horiz ? [a, y0, at - T / 2, b, y1, at + T / 2] : [at - T / 2, y0, a, at + T / 2, y1, b]); } };
  const holes = (L) => { const h = [[-DW, DW, 0.2, DH]]; for (let s = -L / 2 + 6; s <= L / 2 - 6; s += 8) { if (Math.abs(s) < DW + 2) continue; h.push([s - 1, s + 1, 6, 8.5]); h.push([s - 1, s + 1, fh + 1.6, fh + 3.4]); } return h; };
  run(true, -hz, w, holes(w)); run(true, hz, w, holes(w)); run(false, -hx, d + T, holes(d)); run(false, hx, d + T, holes(d));
  const sx0 = -hx + 0.5, steps = Math.ceil(fh / 0.18), rise = fh / steps, tread = 0.28, hole1 = sx0 + steps * tread + 0.3, sz0 = -hz + T / 2 + 4, sz1 = sz0 + 2;
  // the gallery: a ring 12 m wide round the walls, the boss's hall open to the roof in the middle
  const G = 12; out.push([-hx, fh - 0.3, -hz, hx, fh, -hz + G], [-hx, fh - 0.3, hz - G, hx, fh, hz], [-hx, fh - 0.3, -hz + G, -hx + G, fh, hz - G], [hx - G, fh - 0.3, -hz + G, hx, fh, hz - G]);
  for (let i = 0; i < steps - 1; i++) out.push([sx0 + i * tread, 0.2, sz0, sx0 + (i + 1) * tread, rise * (i + 1), sz1]); // the stair climbs under the north gallery up to it
  const SW = 2; // creator 2026-12-07 «лестницы на второй этаж»: two more stairs from the hall up to the gallery's east and west edges, the rail open where they land; her picks
  out.push([-hx + G, fh, -hz + G - 0.1, hx - G, fh + 1.1, -hz + G], [-hx + G, fh, hz - G, hx - G, fh + 1.1, hz - G + 0.1], [-hx + G - 0.1, fh, -hz + G, -hx + G, fh + 1.1, -SW], [-hx + G - 0.1, fh, SW, -hx + G, fh + 1.1, hz - G], [hx - G, fh, -hz + G, hx - G + 0.1, fh + 1.1, -SW], [hx - G, fh, SW, hx - G + 0.1, fh + 1.1, hz - G]); // gallery rails
  for (const sx of [-1, 1]) { const top = sx * (hx - G); for (let i = 0; i < steps; i++) { const a = top - sx * (steps - i) * tread, b = a + sx * tread; out.push([Math.min(a, b), 0.2, -SW, Math.max(a, b), rise * (i + 1), SW]); }
    for (const z of [-SW - 0.08, SW]) out.push([Math.min(top, top - sx * steps * tread), rise * 2, z, Math.max(top, top - sx * steps * tread), fh + 0.9, z + 0.08]); } // the side rails up the flight
  out.push([-hx - T / 2, H, -hz - T / 2, hx + T / 2, H + 0.4, hz + T / 2]);
  for (const x of [-hx + G, hx - G]) for (const z of [-hz + G, 0, hz - G]) out.push([x - 0.5, 0.2, z - 0.5, x + 0.5, fh - 0.3, z + 0.5]); // the gallery's columns
  return out.filter((b) => b[3] - b[0] > 0.01 && b[4] - b[1] > 0.01 && b[5] - b[2] > 0.01);
}
function walls(P) { if (P.big) return wallsBig(P); // every solid as [x0,y0,z0,x1,y1,z1]: shared by drawing and collider
  const w = P.w ?? 22, d = P.d ?? 14, fh = P.fh ?? 4.2, H = fh * 2, T = 0.3, hx = w / 2, hz = d / 2, out = [];
  out.push([-hx, 0, -hz, hx, 0.2, hz]); // ground slab
  // a wall along x at z (north/south) or along z at x (west/east), with openings [s0, s1, y0, y1] in its own run
  const run = (horiz, at, L, holes) => { const cuts = [-L / 2, L / 2]; for (const o of holes) cuts.push(o[0], o[1]); const xs = [...new Set(cuts)].sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], m = (a + b) / 2; const hole = holes.filter((o) => m > o[0] && m < o[1]);
      const spans = []; let y = 0; for (const o of hole.sort((p, q) => p[2] - q[2])) { if (o[2] > y) spans.push([y, o[2]]); y = o[3]; } if (y < H + 1) spans.push([y, H + 1]);
      for (const [y0, y1] of spans) out.push(horiz ? [a, y0, at - T / 2, b, y1, at + T / 2] : [at - T / 2, y0, a, at + T / 2, y1, b]); } };
  const win = (s, fl) => [s - 0.75, s + 0.75, fl * fh + 1.1, fl * fh + 2.4];
  const nWin = [], sWin = [];
  for (const s of [-6, 0, 6]) for (const fl of [0, 1]) { if (!(fl === 0 && s === -6)) nWin.push(win(s, fl)); sWin.push(win(s, fl)); }
  run(true, -hz, w, nWin); run(true, hz, w, sWin);
  run(false, -hx, d + T, [[-0.9, 0.9, 0.2, 2.6], [3.2, 4.7, fh + 1.1, fh + 2.4], [-4.7, -3.2, fh + 1.1, fh + 2.4]]);
  run(false, hx, d + T, [[-0.9, 0.9, 0.2, 2.6], [3.2, 4.7, fh + 1.1, fh + 2.4], [-4.7, -3.2, fh + 1.1, fh + 2.4]]);
  // the upper floor, a stair hole along the north wall
  const sx0 = -hx + 0.3, steps = Math.ceil(fh / 0.18), rise = fh / steps, tread = 0.28, hole1 = sx0 + steps * tread + 0.3, sz0 = -hz + T / 2, sz1 = sz0 + 1.5;
  out.push([-hx, fh - 0.25, sz1, hx, fh, hz], [hole1, fh - 0.25, -hz, hx, fh, sz1]);
  for (let i = 0; i < steps - 1; i++) out.push([sx0 + i * tread, 0.2, sz0, sx0 + (i + 1) * tread, rise * (i + 1), sz1]);
  out.push([sx0, fh - 0.05, sz1, hole1, fh + 1.0, sz1 + 0.06]); // the rail over the hole
  out.push([-hx - T / 2, H, -hz - T / 2, hx + T / 2, H + 0.3, hz + T / 2]); // roof
  for (const [x, z] of [[-3.7, 2.5], [3.7, 2.5], [-3.7, -2.5], [3.7, -2.5]]) out.push([x - 0.2, 0.2, z - 0.2, x + 0.2, fh - 0.25, z + 0.2]); // columns
  return out.filter((b) => b[3] - b[0] > 0.01 && b[4] - b[1] > 0.01 && b[5] - b[2] > 0.01); // the first tread sits under the slab: no empty boxes
}
function building(ctx, P, lod) {
  const fh = P.fh ?? 4.2;
  for (const b of walls(P)) { const floorish = b[4] - b[1] < 0.35 && b[3] - b[0] > 3; ctx.albedo(floorish ? FLOOR : CONC); ctx.color(floorish ? "oklch(0.62 0.01 80)" : "oklch(0.66 0.012 90)"); box(ctx, ...b); }
  if (lod <= 2) { // a radiation trefoil plate and a lamp housing by each door, sills
    ctx.albedo(null); const w = P.w ?? 22;
    for (const s of [-1, 1]) { ctx.color("oklch(0.8 0.16 92)"); box(ctx, s * (w / 2 + 0.16) - 0.02, 2.9, -0.6, s * (w / 2 + 0.16) + 0.02, 3.6, 0.6);
      ctx.color("oklch(0.15 0.01 250)"); box(ctx, s * (w / 2 + 0.19) - 0.01, 3.1, -0.15, s * (w / 2 + 0.19) + 0.01, 3.4, 0.15);
      ctx.color("oklch(0.28 0.01 250)"); box(ctx, s * (w / 2 + 0.15) - 0.25, 2.7, -0.08, s * (w / 2 + 0.15) + 0.25, 2.8, 0.08); }
    ctx.emissive("oklch(0.85 0.12 80)"); ctx.color("#fff3d0"); for (const s of [-1, 1]) box(ctx, s * (w / 2 + 0.35) - 0.08, 2.62, -0.25, s * (w / 2 + 0.35) + 0.08, 2.7, 0.25); ctx.emissive(null);
    ctx.albedo(RUST); ctx.color("oklch(0.45 0.03 50)"); // a sagging pipe rack along the south face
    { const hz = (P.d ?? 14) / 2; box(ctx, -10, fh * 2 - 0.9, hz + 0.05, 10, fh * 2 - 0.7, hz + 0.25); }
  }
  ctx.albedo(null);
}
export function geometry(ctx) { const P = ctx.params ?? {}, lod = ctx.lod ?? 1; return P.kind === "building" ? building(ctx, P, lod) : cavern(ctx, P, lod); }
export function collider(ctx) {
  const P = ctx.params ?? {};
  if (P.kind === "building") return walls(P).map(([x0, y0, z0, x1, y1, z1]) => ({ kind: "box", width: x1 - x0, height: y1 - y0, depth: z1 - z0, center: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] }));
  const w = P.w ?? 120, d = P.d ?? 120, h = P.h ?? 30, T = 3, out = [];
  out.push({ kind: "box", width: w + 6, height: 2, depth: d + 6, center: [0, -1, 0] }, { kind: "box", width: w + 6, height: 2, depth: d + 6, center: [0, h + 1, 0] });
  out.push({ kind: "box", width: w + 6, height: h, depth: T, center: [0, h / 2, -d / 2 - T / 2 + 1.5] }, { kind: "box", width: w + 6, height: h, depth: T, center: [0, h / 2, d / 2 + T / 2 - 1.5] });
  out.push({ kind: "box", width: T, height: h, depth: d, center: [w / 2 + T / 2 - 1.5, h / 2, 0] });
  const side = (d / 2 - MOUTH); out.push({ kind: "box", width: T, height: h, depth: side, center: [-w / 2 - T / 2, h / 2, -MOUTH - side / 2] }, { kind: "box", width: T, height: h, depth: side, center: [-w / 2 - T / 2, h / 2, MOUTH + side / 2] },
    { kind: "box", width: T, height: h - MOUTH_H, depth: MOUTH * 2, center: [-w / 2 - T / 2, (h + MOUTH_H) / 2, 0] });
  for (const [x, z, r] of PILLARS) out.push({ kind: "cylinder", radiusTop: r * 0.35, radiusBottom: r * 0.9, height: h * 0.5, center: [x, h * 0.25, z] });
  return out;
}
