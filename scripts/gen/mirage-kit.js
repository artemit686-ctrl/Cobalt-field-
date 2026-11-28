// МИРАЖ: the sandstone town, one script by params.kind.
// Big zones are drawn in WORLD coordinates (their placement stands at the origin): every footprint lives in FOOT below,
// so a facade only puts windows and doors where a street sees them. Cover pieces (kind "cover") are local, one cluster each.
import { box, cylY, cylZ } from "./shapes.js";
import { archWall, archWallCollider, cb, tex, cylX } from "./depo-lib.js";
export const SAND = "cdn/texture-sandstone-plaster-wall-weathered.png";
export const STONE = "cdn/texture-sandstone-block-masonry-worn.png";
export const PLANK = "cdn/texture-weathered-wooden-planks-sunbleached.png";
const C = {
  wall: "oklch(0.82 0.06 75)", wallT: "oklch(0.96 0.035 78)", base: "oklch(0.6 0.05 60)", baseT: "oklch(0.8 0.05 62)",
  trim: "oklch(0.88 0.045 80)", blue: "oklch(0.5 0.12 240)", dark: "oklch(0.28 0.03 60)", wood: "oklch(0.55 0.07 60)", woodT: "oklch(0.92 0.04 70)",
};
// ---- the town plan: plain blocks by zone [x0, z0, x1, z1, h] ----
export const BLOCKS = {
  perim: [[-70, -80, 70, -72, 10], [-70, 72, 70, 80, 10], [-70, -72, -64, 72, 10], [62, -72, 70, 72, 10]],
  west: [[-54, -50, -46, -20, 8], [-38, -50, -8, -20, 8.5], [-38, -16, -8, 12, 7], [-64, 40, -36, 44, 7], [-26, 40, -16, 44, 7]],
  east: [[8, -50, 44, -20, 9], [8, -16, 40, 4, 7], [54, -50, 62, -16, 8], [8, 15, 22, 34, 7], [48, 34, 62, 42, 6]],
  ct: [[-64, 52, -44, 72, 8], [40, 48, 62, 72, 8.5], [18, 56, 30, 66, 6]],
};
const SPECIAL = [[-64, -20, -46, 14], [40, -16, 62, 8], [-8, 22, 8, 34], [5, 4, 22, 11], [8, 11, 22, 15], [-16, 19, -8, 40], [22, 34, 48, 42]];
const FOOT = [...Object.values(BLOCKS).flat(), ...SPECIAL];
const inside = (x, z) => x < -64 || x > 62 || z < -72 || z > 72 || FOOT.some((b) => x > b[0] + 0.01 && x < b[2] - 0.01 && z > b[1] + 0.01 && z < b[3] - 0.01);
const paint = (ctx, pic, cT, cP) => { const t = tex(ctx, pic); ctx.albedo(t); ctx.color(t ? cT : cP); };
// a box in a face's frame: u along the face, y up, d out from it
function fbox(ctx, F, u0, y0, d0, u1, y1, d1) {
  const a = F.c + F.n * d0, b = F.c + F.n * d1;
  F.axis === "x" ? box(ctx, u0, y0, Math.min(a, b), u1, y1, Math.max(a, b)) : box(ctx, Math.min(a, b), y0, u0, Math.max(a, b), y1, u1);
}
// windows with blue shutters, blue doors, awnings: only on bays a street can see
function facade(ctx, F, a0, a1, h, lod, seed) {
  const len = a1 - a0; if (len < 3.5) return;
  const n = Math.max(1, Math.floor(len / 4.6)), step = len / n;
  for (let i = 0; i < n; i++) {
    const m = a0 + step * (i + 0.5), [px, pz] = F.axis === "x" ? [m, F.c + F.n * 0.6] : [F.c + F.n * 0.6, m];
    if (inside(px, pz)) continue;
    const k = (i * 7 + seed * 3) % 5;
    for (let y = 0; y + 3.2 <= h - 0.8; y += 3.4) {
      const ground = y === 0;
      if (ground && k === 1) { // a door: plaster frame, blue leaf, wooden awning
        ctx.albedo(null); ctx.color(C.trim); fbox(ctx, F, m - 0.85, 0, 0, m + 0.85, 2.65, 0.06);
        ctx.color(C.blue); fbox(ctx, F, m - 0.65, 0, 0.04, m + 0.65, 2.4, 0.09);
        if (lod <= 1) { ctx.color(C.dark); fbox(ctx, F, m - 0.06, 0.1, 0.09, m + 0.06, 2.3, 0.1); }
        if (lod <= 2) { paint(ctx, PLANK, C.woodT, C.wood); fbox(ctx, F, m - 1.2, 2.95, 0, m + 1.2, 3.05, 1.1); ctx.albedo(null); }
        continue;
      }
      if (ground && k === 3) continue; // a blank bay
      const wy = ground ? 1.5 : y + 1.0, ww = ground ? 0.5 : 0.55;
      ctx.albedo(null); ctx.color(C.dark); fbox(ctx, F, m - ww, wy, 0, m + ww, wy + 1.45, 0.02);
      ctx.color(C.blue);
      if ((k + y) % 3 === 0) fbox(ctx, F, m - ww, wy, 0.02, m + ww, wy + 1.45, 0.06); // shutters closed
      else { fbox(ctx, F, m - ww - 0.55, wy, 0, m - ww - 0.03, wy + 1.45, 0.06); fbox(ctx, F, m + ww + 0.03, wy, 0, m + ww + 0.55, wy + 1.45, 0.06); }
      if (lod <= 1) { ctx.color(C.trim); fbox(ctx, F, m - ww - 0.12, wy - 0.12, 0, m + ww + 0.12, wy, 0.12); fbox(ctx, F, m - ww - 0.1, wy + 1.45, 0, m + ww + 0.1, wy + 1.6, 0.05); }
    }
  }
}
// a block: plastered mass, dark stone base band, cornice, parapet cap, facades
function block(ctx, b, lod, seed) {
  const [x0, z0, x1, z1, h] = b;
  paint(ctx, SAND, C.wallT, C.wall); box(ctx, x0, 0, z0, x1, h, z1);
  if (lod <= 3) {
    paint(ctx, STONE, C.baseT, C.base); box(ctx, x0 - 0.06, 0, z0 - 0.06, x1 + 0.06, 0.9, z1 + 0.06);
    ctx.albedo(null); ctx.color(C.trim);
    box(ctx, x0 - 0.15, h - 0.55, z0 - 0.15, x1 + 0.15, h - 0.35, z1 + 0.15); // cornice
    box(ctx, x0 - 0.08, h, z0 - 0.08, x1 + 0.08, h + 0.12, z1 + 0.08); // cap
  }
  if (lod <= 2) {
    facade(ctx, { axis: "x", c: z0, n: -1 }, x0, x1, h, lod, seed);
    facade(ctx, { axis: "x", c: z1, n: 1 }, x0, x1, h, lod, seed + 1);
    facade(ctx, { axis: "z", c: x0, n: -1 }, z0, z1, h, lod, seed + 2);
    facade(ctx, { axis: "z", c: x1, n: 1 }, z0, z1, h, lod, seed + 3);
  }
}
// sloped walkway: from (x0..x1) at za height ha to zb height hb (axis z), or along x
function slope(ctx, axis, w0, w1, a, b, ha, hb) {
  if (axis === "z") { ctx.quad(w0, ha, a, w1, ha, a, w1, hb, b, w0, hb, b); for (const x of [w0, w1]) ctx.quad(x, 0, a, x, ha, a, x, hb, b, x, 0, b); }
  else { ctx.quad(a, ha, w0, a, ha, w1, b, hb, w1, b, hb, w0); for (const z of [w0, w1]) ctx.quad(a, 0, z, a, ha, z, b, hb, z, b, 0, z); }
}
function steps(axis, w0, w1, a, b, ha, hb) {
  const n = Math.max(2, Math.ceil(Math.abs(hb - ha) / 0.2)), out = [];
  for (let i = 0; i < n; i++) {
    const s0 = a + ((b - a) * i) / n, s1 = a + ((b - a) * (i + 1)) / n, top = ha + ((hb - ha) * (i + 0.5)) / n;
    out.push(axis === "z" ? cb(w0, 0, Math.min(s0, s1), w1, top, Math.max(s0, s1)) : cb(Math.min(s0, s1), 0, w0, Math.max(s0, s1), top, w1));
  }
  return out;
}
const T = 0.6;
// walls: [axis, c, a0, a1, h, opens]
function walls(ctx, list, lod) {
  paint(ctx, SAND, C.wallT, C.wall);
  for (const [ax, c, a0, a1, h, o] of list) archWall(ctx, ax, c, a0, a1, h, T, o, lod <= 2);
  if (lod <= 2) { // keystones and arch rims on the arches
    ctx.albedo(null); ctx.color(C.trim);
    for (const [ax, c, , , , o] of list) for (const q of o) if (q.arch !== false) {
      const top = q.spring + q.w / 2, d = T / 2 + 0.08;
      ax === "x" ? box(ctx, q.m - 0.22, top - 0.1, c - d, q.m + 0.22, top + 0.45, c + d) : box(ctx, c - d, top - 0.1, q.m - 0.22, c + d, top + 0.45, q.m + 0.22);
      for (const s of [-1, 1]) { const u = q.m + s * (q.w / 2 + 0.15); ax === "x" ? box(ctx, u - 0.15, (q.y0 ?? 0), c - d, u + 0.15, q.spring, c + d) : box(ctx, c - d, (q.y0 ?? 0), u - 0.15, c + d, q.spring, u + 0.15); }
    }
  }
}
const wallCols = (list) => list.flatMap(([ax, c, a0, a1, h, o]) => archWallCollider(ax, c, a0, a1, h, T, o));
function cap(ctx, x0, z0, x1, z1, h, lod) { // roof slab, cornice and cap
  paint(ctx, SAND, C.wallT, C.wall); box(ctx, x0, h - 0.3, z0, x1, h, z1);
  if (lod <= 3) { ctx.albedo(null); ctx.color(C.trim); box(ctx, x0 - 0.15, h - 0.55, z0 - 0.15, x1 + 0.15, h - 0.35, z1 + 0.15); box(ctx, x0 - 0.08, h, z0 - 0.08, x1 + 0.08, h + 0.5, z1 + 0.08); }
  if (lod <= 3) { paint(ctx, STONE, C.baseT, C.base); box(ctx, x0 - 0.06, 0, z0 - 0.06, x1 + 0.06, 0.9, z1 + 0.06); }
}
function rail(ctx, x0, y, z0, x1, z1) { ctx.albedo(null); ctx.color(C.trim); box(ctx, x0, y, z0, x1, y + 1.0, z1); }
function dome(ctx, cx, cz, y, r, lod) {
  const seg = lod <= 1 ? 20 : 10, rings = lod <= 1 ? 7 : 4;
  paint(ctx, SAND, C.wallT, C.wall); cylY(ctx, cx, cz, r + 0.3, y, y + 1.2, seg);
  ctx.albedo(null); ctx.color("oklch(0.62 0.1 225)"); ctx.smooth();
  const P = (i, j) => { const t = (j / rings) * Math.PI / 2, p = (i / seg) * Math.PI * 2; return [cx + Math.cos(t) * Math.cos(p) * r, y + 1.2 + Math.sin(t) * r * 0.95, cz + Math.cos(t) * Math.sin(p) * r]; };
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) ctx.quad(...P(i, j), ...P(i, j + 1), ...P(i + 1, j + 1), ...P(i + 1, j));
  ctx.flat(); ctx.color(C.trim); cylY(ctx, cx, cz, 0.12, y + 1.2 + r * 0.95, y + 2.4 + r * 0.95, 6);
}
// ---- the special buildings ----
const PAL = [
  ["x", -19.7, -64, -46, 8, [{ m: -59, w: 3, spring: 2.4 }]],
  ["x", 13.7, -64, -46, 8, [{ m: -60, w: 3, spring: 1.9 }, { m: -55, w: 2.4, y0: 3.6, spring: 5.4 }, { m: -50, w: 3, spring: 1.9 }]],
  ["z", -46.3, -19.4, 13.4, 8, [{ m: -8, w: 2, y0: 1.2, spring: 2.4, arch: false }, { m: 4, w: 2.4, spring: 2.2 }]],
  ["z", -63.7, -19.4, 13.4, 8, []],
];
const APT = [
  ["x", -15.7, 40, 62, 8, [{ m: 49, w: 3, spring: 2.4 }]],
  ["x", 7.7, 40, 62, 8, [{ m: 44, w: 1.8, y0: 4.3, spring: 5.6, arch: false }, { m: 49, w: 3, spring: 2.8, arch: false }, { m: 55, w: 1.8, y0: 4.3, spring: 5.6, arch: false }]],
  ["z", 40.3, -15.4, 7.4, 8, []], ["z", 61.7, -15.4, 7.4, 8, []],
];
const WIN = [
  ["x", 22.3, -8, 8, 7, [{ m: 0, w: 3, y0: 3.4, spring: 4.7, arch: false }]],
  ["x", 33.7, -8, 8, 7, [{ m: 0, w: 3, y0: 2.4, spring: 4.6 }]],
  ["z", -7.7, 22.6, 33.4, 7, []], ["z", 7.7, 22.6, 33.4, 7, []],
];
const CON = [
  ["z", -15.7, 19, 40, 6, [{ m: 28, w: 2.2, spring: 2.3 }]],
  ["x", 39.7, -15.4, -8.6, 6, [{ m: -12, w: 2.4, spring: 2.3 }]],
  ["x", 19.3, -15.4, -8.6, 6, [{ m: -12, w: 2.4, spring: 2.3 }]],
  ["z", -8.3, 19, 40, 6, []],
];
const ARC = [27, 33, 39, 45].map((m) => ({ m, w: 3.4, spring: 2.4 }));
const MKT = [["x", 34.3, 22, 48, 6, ARC], ["x", 41.7, 22, 48, 6, ARC], ["z", 22.3, 34.6, 41.4, 6, [{ m: 38, w: 2.6, spring: 2.2 }]], ["z", 47.7, 34.6, 41.4, 6, []]];
const CLOTH = ["oklch(0.5 0.16 28)", "oklch(0.55 0.12 240)", "oklch(0.75 0.13 85)", "oklch(0.5 0.1 150)"];
const K = {
  blocks: {
    geometry(ctx, p, lod) { (BLOCKS[p.zone] ?? []).forEach((b, i) => block(ctx, b, lod, i * 5 + (p.zone?.length ?? 0))); },
    collider(p) { return (BLOCKS[p.zone] ?? []).map(([x0, z0, x1, z1, h]) => cb(x0, 0, z0, x1, h + 0.12, z1)); },
  },
  palace: {
    geometry(ctx, p, lod) {
      walls(ctx, PAL, lod); cap(ctx, -64, -20, -46, 14, 8, lod);
      paint(ctx, SAND, C.wallT, C.wall);
      box(ctx, -63.4, 3.3, 8, -46.6, 3.6, 13.4); // the gallery floor inside
      box(ctx, -63, 3.3, 14, -47, 3.6, 16.6); // the balcony over A
      slope(ctx, "z", -63.4, -61, -14, 8, 0, 3.6);
      rail(ctx, -61, 3.6, 7.8, -46.6, 8.05); rail(ctx, -63, 3.6, 16.4, -47, 16.6); rail(ctx, -63, 3.6, 14, -62.8, 16.6); rail(ctx, -47.2, 3.6, 14, -47, 16.6);
      ctx.color(C.trim); for (const x of [-55, -55]) for (const z of [-8, 1]) cylY(ctx, x, z, 0.45, 0, 7.7, lod <= 1 ? 12 : 6);
      if (lod <= 2) { ctx.color(C.trim); for (const x of [-62.5, -58, -52, -47.5]) box(ctx, x - 0.15, 2.6, 14, x + 0.15, 3.3, 16); } // balcony brackets
      dome(ctx, -55, -3, 8, 5, lod);
      if (lod <= 2) { paint(ctx, PLANK, C.woodT, C.wood); box(ctx, -63.6, 0, -19.4, -61, 0.6, -15); ctx.albedo(null); }
    },
    collider() {
      return [...wallCols(PAL), cb(-64, 7.7, -20, -46, 8.5, 14), cb(-63.4, 3.3, 8, -46.6, 3.6, 13.4), cb(-63, 3.3, 14, -47, 3.6, 16.6),
        ...steps("z", -63.4, -61, -14, 8, 0, 3.6), cb(-61, 3.6, 7.8, -46.6, 4.6, 8.05), cb(-63, 3.6, 16.4, -47, 4.6, 16.6), cb(-63, 3.6, 14, -62.8, 4.6, 16.6), cb(-47.2, 3.6, 14, -47, 4.6, 16.6),
        cb(-55.45, 0, -8.45, -54.55, 7.7, -7.55), cb(-55.45, 0, 0.55, -54.55, 7.7, 1.45)];
    },
  },
  apartments: {
    geometry(ctx, p, lod) {
      walls(ctx, APT, lod); cap(ctx, 40, -16, 62, 8, 8, lod);
      paint(ctx, SAND, C.wallT, C.wall); box(ctx, 40.6, 3.1, -4, 61.4, 3.4, 7.4);
      slope(ctx, "z", 58.4, 61.4, -15, -4, 0, 3.4); rail(ctx, 40.6, 3.4, -4.2, 58.4, -4);
      if (lod <= 2) { // blue window boxes over B and a hanging awning above the door
        ctx.albedo(null); ctx.color(C.blue); for (const m of [44, 55]) box(ctx, m - 1.1, 4.1, 8, m + 1.1, 4.3, 8.35);
        paint(ctx, PLANK, C.woodT, C.wood); box(ctx, 47, 3.1, 8, 51, 3.2, 9.4); ctx.albedo(null);
      }
    },
    collider() { return [...wallCols(APT), cb(40, 7.7, -16, 62, 8.5, 8), cb(40.6, 3.1, -4, 61.4, 3.4, 7.4), ...steps("z", 58.4, 61.4, -15, -4, 0, 3.4), cb(40.6, 3.4, -4.2, 58.4, 4.4, -4)]; },
  },
  window: { // the mid window: a raised room at mid's south end, its sill over the whole street
    geometry(ctx, p, lod) {
      walls(ctx, WIN, lod); cap(ctx, -8, 22, 8, 34, 7, lod);
      paint(ctx, SAND, C.wallT, C.wall); box(ctx, -7.4, 0, 22.6, 7.4, 2.4, 33.4);
      paint(ctx, STONE, C.baseT, C.base); slope(ctx, "z", -1.6, 1.6, 34, 44, 2.4, 0); ctx.albedo(null);
      ctx.color(C.trim); box(ctx, -1.8, 0, 34, -1.6, 2.8, 37); box(ctx, 1.6, 0, 34, 1.8, 2.8, 37);
      if (lod <= 2) { ctx.color(C.blue); box(ctx, -2, 5.0, 21.3, 2, 5.12, 22.0); ctx.color(C.dark); box(ctx, -1.6, 3.3, 21.9, 1.6, 3.4, 22.1); }
    },
    collider() { return [...wallCols(WIN), cb(-8, 6.7, 22, 8, 7.5, 34), cb(-7.4, 0, 22.6, 7.4, 2.4, 33.4), ...steps("z", -1.6, 1.6, 44, 34, 0, 2.4)]; },
  },
  catwalk: { // short: a raised walk from mid toward B over a solid footing; the tunnel runs beside it
    geometry(ctx, p, lod) {
      paint(ctx, SAND, C.wallT, C.wall); box(ctx, 8, 0, 4, 22, 3.1, 11);
      paint(ctx, STONE, C.baseT, C.base); box(ctx, 7.94, 0, 3.94, 22.06, 0.9, 11.06);
      slope(ctx, "z", 5, 8, -8, 4, 0, 3.1); box(ctx, 5, 0, 4, 8, 3.1, 11);
      slope(ctx, "x", 4, 9, 22, 30, 3.1, 0);
      rail(ctx, 8, 3.1, 3.8, 22, 4); rail(ctx, 5, 3.1, 10.8, 22, 11);
      paint(ctx, SAND, C.wallT, C.wall); box(ctx, 8, 3.0, 11, 22, 3.6, 15); // the tunnel's roof
      ctx.albedo(null); ctx.color(C.trim); box(ctx, 7.8, 2.6, 11, 8.2, 3.0, 15); box(ctx, 21.8, 2.6, 11, 22.2, 3.0, 15);
      if (lod <= 2) { paint(ctx, PLANK, C.woodT, C.wood); for (let x = 9; x < 22; x += 2.5) box(ctx, x, 2.7, 11, x + 0.3, 3.0, 15); ctx.albedo(null); }
    },
    collider() { return [cb(5, 0, 4, 22, 3.1, 11), ...steps("z", 5, 8, -8, 4, 0, 3.1), ...steps("x", 4, 9, 30, 22, 0, 3.1), cb(8, 3.1, 3.8, 22, 4.1, 4), cb(5, 3.1, 10.8, 22, 4.1, 11), cb(8, 3.0, 11, 22, 3.6, 15)]; },
  },
  connector: {
    geometry(ctx, p, lod) { walls(ctx, CON, lod); cap(ctx, -16, 19, -8, 40, 6, lod); },
    collider() { return [...wallCols(CON), cb(-16, 5.7, 19, -8, 6.5, 40)]; },
  },
  market: { // the arcade south of B: arches both sides, cloth canopies over the stalls
    geometry(ctx, p, lod) {
      walls(ctx, MKT, lod); cap(ctx, 22, 34, 48, 42, 6, lod);
      ARC.forEach((a, i) => { // a canopy over each arch on the B side
        ctx.albedo(null); ctx.color(CLOTH[i % 4]); const y = 4.6;
        ctx.quad(a.m - 1.6, y, 34, a.m + 1.6, y, 34, a.m + 1.6, y - 0.9, 32.2, a.m - 1.6, y - 0.9, 32.2);
        if (lod <= 2) { ctx.color(C.wood); box(ctx, a.m - 1.6, y - 0.95, 32.15, a.m - 1.5, y - 0.85, 34); box(ctx, a.m + 1.5, y - 0.95, 32.15, a.m + 1.6, y - 0.85, 34); }
      });
      if (lod <= 2) { paint(ctx, PLANK, C.woodT, C.wood); for (const x of [30, 42]) box(ctx, x - 1, 0, 37.2, x + 1, 0.9, 38.8); ctx.albedo(null); }
    },
    collider() { return [...wallCols(MKT), cb(22, 5.7, 34, 48, 6.5, 42), cb(29, 0, 37.2, 31, 0.9, 38.8), cb(41, 0, 37.2, 43, 0.9, 38.8)]; },
  },
};
// ---- cover: crates, stacks, low walls, a van, a bench, a cart, barrels, a ticket kiosk (local) ----
function crate(ctx, x, y, z, s, lod) {
  const h = s / 2; paint(ctx, PLANK, C.woodT, C.wood); box(ctx, x - h, y, z - h, x + h, y + s, z + h);
  if (lod <= 2) { ctx.albedo(null); ctx.color("oklch(0.42 0.06 55)"); const e = 0.08, o = 0.03;
    box(ctx, x - h - o, y, z - h - o, x + h + o, y + e, z + h + o); box(ctx, x - h - o, y + s - e, z - h - o, x + h + o, y + s, z + h + o);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(ctx, x + sx * h - e, y, z + sz * h - e, x + sx * h + e, y + s, z + sz * h + e); }
}
const ITEM = {
  crate: { g: (ctx, x, z, lod) => crate(ctx, x, 0, z, 1.2, lod), c: (x, z) => [cb(x - 0.6, 0, z - 0.6, x + 0.6, 1.2, z + 0.6)] },
  stack3: { g: (ctx, x, z, lod) => { crate(ctx, x - 0.65, 0, z, 1.25, lod); crate(ctx, x + 0.65, 0, z, 1.25, lod); crate(ctx, x, 1.25, z, 1.25, lod); },
    c: (x, z) => [cb(x - 1.3, 0, z - 0.63, x + 1.3, 1.25, z + 0.63), cb(x - 0.63, 1.25, z - 0.63, x + 0.63, 2.5, z + 0.63)] },
  lowwall: { g: (ctx, x, z, lod) => { paint(ctx, STONE, C.baseT, C.base); box(ctx, x - 2, 0, z - 0.3, x + 2, 1.15, z + 0.3); ctx.albedo(null); ctx.color(C.trim); box(ctx, x - 2.08, 1.15, z - 0.36, x + 2.08, 1.25, z + 0.36); },
    c: (x, z) => [cb(x - 2.08, 0, z - 0.36, x + 2.08, 1.25, z + 0.36)] },
  barrels: { g: (ctx, x, z, lod) => { ctx.albedo(null); ctx.color("oklch(0.45 0.1 245)"); ctx.metalness(0.3); for (const [dx, dz] of [[0, 0], [0.65, 0.3], [0.1, 0.7]]) cylY(ctx, x + dx, z + dz, 0.3, 0, 0.95, lod <= 1 ? 12 : 7); ctx.metalness(0); },
    c: (x, z) => [cb(x - 0.3, 0, z - 0.3, x + 0.95, 0.95, z + 1.0)] },
  bench: { g: (ctx, x, z, lod) => { paint(ctx, PLANK, C.woodT, C.wood); box(ctx, x - 1.1, 0.45, z - 0.25, x + 1.1, 0.53, z + 0.25); box(ctx, x - 1.1, 0.55, z + 0.2, x + 1.1, 0.95, z + 0.26); ctx.albedo(null); ctx.color(C.dark); for (const s of [-1, 1]) box(ctx, x + s * 0.95 - 0.05, 0, z - 0.22, x + s * 0.95 + 0.05, 0.45, z + 0.22); },
    c: (x, z) => [cb(x - 1.1, 0, z - 0.25, x + 1.1, 0.95, z + 0.26)] },
  van: { g(ctx, x, z, lod) { // an old delivery van, long along z
      ctx.albedo(null); ctx.color("oklch(0.86 0.02 90)"); box(ctx, x - 1, 0.45, z - 1.2, x + 1, 2.4, z + 2.6); box(ctx, x - 1, 0.45, z - 2.6, x + 1, 1.6, z - 1.2);
      ctx.color("oklch(0.3 0.03 230)"); ctx.quad(x - 0.95, 1.6, z - 1.3, x + 0.95, 1.6, z - 1.3, x + 0.95, 2.3, z - 1.21, x - 0.95, 2.3, z - 1.21);
      ctx.color("oklch(0.55 0.13 30)"); box(ctx, x - 1.02, 1.2, z - 1.0, x + 1.02, 1.45, z + 2.5);
      ctx.color("oklch(0.18 0.01 0)"); for (const zz of [-1.8, 1.7]) cylX(ctx, 0.42, z + zz, 0.42, x - 1.08, x + 1.08, lod <= 1 ? 12 : 7); },
    c: (x, z) => [cb(x - 1, 0, z - 1.2, x + 1, 2.4, z + 2.6), cb(x - 1, 0, z - 2.6, x + 1, 1.6, z - 1.2)] },
  cart: { g(ctx, x, z, lod) { paint(ctx, PLANK, C.woodT, C.wood); box(ctx, x - 0.8, 0.6, z - 1.3, x + 0.8, 1.35, z + 1.3); box(ctx, x - 0.08, 0.6, z - 2.6, x + 0.08, 0.75, z - 1.3); ctx.albedo(null);
      ctx.color(C.dark); for (const s of [-1, 1]) cylX(ctx, 0.6, z + 0.2, 0.6, x + s * 0.85 - 0.06, x + s * 0.85 + 0.06, lod <= 1 ? 12 : 6); },
    c: (x, z) => [cb(x - 0.91, 0, z - 1.3, x + 0.91, 1.35, z + 1.3)] },
  kiosk: { g(ctx, x, z, lod) { // the ticket booth: plaster box, a blue-framed hatch, wooden roof
      paint(ctx, SAND, C.wallT, C.wall); box(ctx, x - 1.3, 0, z - 1.3, x + 1.3, 2.6, z + 1.3);
      ctx.albedo(null); ctx.color(C.dark); box(ctx, x - 0.8, 1.1, z - 1.33, x + 0.8, 2.0, z - 1.3); ctx.color(C.blue); box(ctx, x - 0.95, 0.95, z - 1.45, x + 0.95, 1.05, z - 1.3);
      paint(ctx, PLANK, C.woodT, C.wood); box(ctx, x - 1.6, 2.6, z - 1.8, x + 1.6, 2.8, z + 1.6); ctx.albedo(null); },
    c: (x, z) => [cb(x - 1.3, 0, z - 1.3, x + 1.3, 2.8, z + 1.3)] },
};
K.cover = {
  geometry(ctx, p, lod) { for (const [k, x, z] of p.items ?? []) ITEM[k]?.g(ctx, x, z, lod); },
  collider(p) { return (p.items ?? []).flatMap(([k, x, z]) => ITEM[k]?.c(x, z) ?? []); },
};
export function geometry(ctx) { const p = ctx.params ?? {}; ctx.roughness(0.92); K[p.kind ?? "cover"].geometry(ctx, p, ctx.lod ?? 1); }
export function collider(ctx) { const p = ctx.params ?? {}; return K[p.kind ?? "cover"].collider(p); }
