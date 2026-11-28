// Shared pieces for the village's wooden and brick buildings: a log or plank wall with openings,
// x-axis cylinders, gated textures (pictures only up close and above the lowest graphics level).
import { box, cylZ } from "./shapes.js";
export const TEX = {
  log: "cdn/texture-weathered-grey-log-cabin-wood.png",
  burnt: "cdn/texture-charred-burnt-black-wood.png",
  trim: "cdn/texture-peeling-white-painted-wood.png",
  tin: "cdn/texture-rusty-corrugated-tin-roof.png",
  plank: "cdn/texture-weathered-grey-wooden-planks.png",
  brick: "cdn/texture-old-red-brick-wall-weathered.png",
  plaster: "cdn/texture-crumbling-whitewash-plaster.png",
  hay: "cdn/texture-dry-straw-hay.png",
  rust: "cdn/texture-rusty-peeling-red-paint-metal.png",
  birch: "cdn/texture-birch-bark-white.png",
};
export function tex(ctx, name, maxLod = 2) {
  ctx.albedo(name && ctx.lod <= maxLod && ctx.quality !== "low" && ctx.device?.quality !== "low" ? TEX[name] : null);
}
export function cylX(ctx, cy, cz, r, x0, x1, seg = 8, caps = true) {
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2;
    const ay = cy + Math.cos(a) * r, az = cz + Math.sin(a) * r, by = cy + Math.cos(b) * r, bz = cz + Math.sin(b) * r;
    ctx.quad(x0, ay, az, x0, by, bz, x1, by, bz, x1, ay, az);
    if (caps) { ctx.tri(x1, cy, cz, x1, ay, az, x1, by, bz); ctx.tri(x0, cy, cz, x0, by, bz, x0, ay, az); }
  }
}
// intervals of [a0, a1] left after cutting the openings that cover height y
export function pieces(a0, a1, ops, y) {
  let out = [[a0, a1]];
  for (const o of ops) {
    if (y < o.y0 || y > o.y1) continue;
    const nx = [];
    for (const [s, e] of out) { if (o.a1 <= s || o.a0 >= e) nx.push([s, e]); else { if (o.a0 > s) nx.push([s, o.a0]); if (o.a1 < e) nx.push([o.a1, e]); } }
    out = nx;
  }
  return out.filter(([s, e]) => e - s > 0.05);
}
// a wall along `axis` at the fixed coord c, from a0 to a1, height h above base; ops = openings {a0,a1,y0,y1};
// jag(a) lowers the top (a ruin). logs: round courses notched past the corners; else flat bands (boards, brick, far levels).
export function wall(ctx, axis, c, a0, a1, base, h, ops, { logs = false, r = 0.13, t = 0.26, jag = null, ext = 0.25 } = {}) {
  const put = (s, e, y0, y1) => axis === "x" ? box(ctx, s, y0, c - t / 2, e, y1, c + t / 2) : box(ctx, c - t / 2, y0, s, c + t / 2, y1, e);
  if (logs) {
    const step = r * 1.85, off = axis === "z" ? step / 2 : 0;
    for (let y = base + r + off; y < base + h - r * 0.5; y += step) {
      for (let [s, e] of pieces(a0, a1, ops, y)) {
        if (s <= a0 + 0.01) s -= ext; if (e >= a1 - 0.01) e += ext; // the notched ends standing proud of the corner
        const cut = jag ? Math.ceil((e - s) / 1.1) : 1;
        for (let k = 0; k < cut; k++) {
          const ss = s + ((e - s) * k) / cut, ee = s + ((e - s) * (k + 1)) / cut;
          if (jag && y > base + h - jag((ss + ee) / 2)) continue;
          if (axis === "x") cylX(ctx, y, c, r, ss, ee, 7); else cylZ(ctx, c, y, r, ss, ee, 7);
        }
      }
    }
    return;
  }
  const ys = new Set([base, base + h]);
  for (const o of ops) { ys.add(Math.max(base, Math.min(base + h, o.y0))); ys.add(Math.max(base, Math.min(base + h, o.y1))); }
  const band = [...ys].sort((p, q) => p - q);
  for (let i = 0; i < band.length - 1; i++) {
    const y0 = band[i], y1 = band[i + 1]; if (y1 - y0 < 0.01) continue;
    for (const [s, e] of pieces(a0, a1, ops, (y0 + y1) / 2)) {
      if (!jag) { put(s, e, y0, y1); continue; }
      const cut = Math.ceil((e - s) / 0.9);
      for (let k = 0; k < cut; k++) {
        const ss = s + ((e - s) * k) / cut, ee = s + ((e - s) * (k + 1)) / cut, top = base + h - jag((ss + ee) / 2);
        if (top > y0) put(ss, ee, y0, Math.min(y1, top));
      }
    }
  }
}
// collider boxes for the same wall: full-height pieces round the doors, lintels over them
export function wallBoxes(axis, c, a0, a1, base, h, doors, t = 0.3, jag = null) {
  const out = [], bx = (s, e, y0, y1) => out.push(axis === "x"
    ? { kind: "box", width: e - s, height: y1 - y0, depth: t, center: [(s + e) / 2, (y0 + y1) / 2, c] }
    : { kind: "box", width: t, height: y1 - y0, depth: e - s, center: [c, (y0 + y1) / 2, (s + e) / 2] });
  for (const [s, e] of pieces(a0, a1, doors, base + 0.5)) {
    const top = jag ? Math.max(0.9, h - jag((s + e) / 2)) : h; bx(s, e, base, base + top);
  }
  if (!jag) for (const d of doors) if (d.y1 < h) bx(d.a0, d.a1, base + d.y1, base + h);
  return out;
}
