// ДЕПО shared bits: textures (pictures only above the lowest graphics level), walls with arched openings, collider boxes.
import { box } from "./shapes.js";
export const BRICK = "cdn/texture-weathered-red-brick-wall-soviet.png";
export const STEEL = "cdn/texture-scratched-rusty-painted-steel-grey.png";
export const CONCRETE = "cdn/texture-weathered-concrete-wall.png";
export const WOOD = "cdn/texture-old-creosote-railway-sleeper-wood.png";
export const tex = (ctx, pic, lod = 2) => (ctx.lod <= lod && ctx.quality !== "low" && ctx.device?.quality !== "low" ? pic : null);
// collider box from two corners
export const cb = (x0, y0, z0, x1, y1, z1) => ({ kind: "box", width: Math.abs(x1 - x0), height: Math.abs(y1 - y0), depth: Math.abs(z1 - z0), center: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] });
// a wall along axis ("x" runs along x at z=c; "z" runs along z at x=c), thickness t, from a0 to a1, height h.
// opens: [{ m, w, y0 = 0, spring, arch = true }]: a hole centred at m, w wide, from y0 to spring (+ a half-round arch above).
const holeTop = (o, a) => o.arch === false ? o.spring : o.spring + Math.sqrt(Math.max(0, (o.w / 2) ** 2 - (a - o.m) ** 2));
export function archWall(ctx, axis, c, a0, a1, h, t, opens, fine = true) {
  const e = new Set([a0, a1]);
  for (const o of opens) {
    const s0 = o.m - o.w / 2, s1 = o.m + o.w / 2; e.add(s0); e.add(s1);
    if (o.arch !== false) { const n = fine ? 10 : 4; for (let i = 1; i < n; i++) e.add(s0 + (o.w * i) / n); }
  }
  const E = [...e].filter((v) => v >= a0 && v <= a1).sort((p, q) => p - q);
  const B = (s0, y0, s1, y1) => { if (y1 - y0 < 0.01) return; axis === "x" ? box(ctx, s0, y0, c - t / 2, s1, y1, c + t / 2) : box(ctx, c - t / 2, y0, s0, c + t / 2, y1, s1); };
  for (let i = 0; i < E.length - 1; i++) {
    const s0 = E[i], s1 = E[i + 1]; if (s1 - s0 < 0.005) continue;
    const mid = (s0 + s1) / 2, o = opens.find((q) => mid > q.m - q.w / 2 && mid < q.m + q.w / 2);
    if (!o) { B(s0, 0, s1, h); continue; }
    const top = Math.min(h, holeTop(o, mid));
    B(s0, 0, s1, o.y0 ?? 0); B(s0, top, s1, h);
  }
}
export function archWallCollider(axis, c, a0, a1, h, t, opens) {
  const out = [], B = (s0, y0, s1, y1) => { if (y1 - y0 < 0.01 || s1 - s0 < 0.01) return; out.push(axis === "x" ? cb(s0, y0, c - t / 2, s1, y1, c + t / 2) : cb(c - t / 2, y0, s0, c + t / 2, y1, s1)); };
  const os = [...opens].sort((p, q) => p.m - q.m);
  let a = a0;
  for (const o of os) {
    const s0 = o.m - o.w / 2, s1 = o.m + o.w / 2;
    B(a, 0, s0, h); B(s0, 0, s1, o.y0 ?? 0); B(s0, o.arch === false ? o.spring : o.spring + o.w * 0.35, s1, h); a = s1;
  }
  B(a, 0, a1, h);
  return out;
}
// cylinder along x: centre (cy, cz), radius r, from x0 to x1
export function cylX(ctx, cy, cz, r, x0, x1, seg = 10) {
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2;
    const ay = cy + Math.cos(a) * r, az = cz + Math.sin(a) * r, by = cy + Math.cos(b) * r, bz = cz + Math.sin(b) * r;
    ctx.quad(x0, ay, az, x0, by, bz, x1, by, bz, x1, ay, az);
    ctx.tri(x1, cy, cz, x1, ay, az, x1, by, bz); ctx.tri(x0, cy, cz, x0, by, bz, x0, ay, az);
  }
}
