// ТУМАННАЯ ГАВАНЬ: shared emitters for the port's buildings and props (walls with openings, window dressing, stairs, rails).
import { box, cylY, cylZ } from "./shapes.js";
export { box, cylY, cylZ };
export const h01 = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const T = {
  concrete: "cdn/texture-weathered-concrete-wall.png", floor: "cdn/texture-cracked-stained-concrete-floor.png",
  brick: "cdn/texture-weathered-red-brick-wall-soviet.png", rust: "cdn/texture-scratched-rusty-painted-steel-grey.png",
  red: "cdn/texture-rusty-peeling-red-paint-metal.png", corr: "cdn/texture-corrugated-galvanized-steel-sheet-weathered.png",
  wood: "cdn/texture-weathered-grey-wooden-planks.png", bag: "cdn/texture-burlap-sandbag-coarse-weave.png",
};
// a painter bound to solid (collider pass: no paint, no textures)
export function painter(ctx, solid) {
  return {
    tex: (name) => { if (!solid) ctx.albedo(name && ctx.lod <= 2 && ctx.quality !== "low" ? T[name] ?? name : null); },
    col: (c) => { if (!solid) ctx.color(c); },
    glow: (c) => { if (!solid) ctx.emissive(c ?? null); },
    met: (m, r) => { if (!solid) { ctx.metalness(m); ctx.roughness(r ?? 0.8); } },
    fine: !solid && ctx.lod <= 1, mid: !solid && ctx.lod <= 2, solid,
  };
}
// x-box helper that sorts its corners
export const B = (ctx, x0, y0, z0, x1, y1, z1) => box(ctx, Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1));
// a wall along axis "x" (at z = c) or "z" (at x = c), from a0 to a1, y0..y1, thickness t, with openings {a0,a1,y0,y1}
export function wall(ctx, axis, c, a0, a1, y0, y1, opens, t) {
  const edges = new Set([a0, a1]);
  for (const o of opens) for (const v of [o.a0, o.a1]) if (v > a0 && v < a1) edges.add(v);
  const e = [...edges].sort((p, q) => p - q);
  for (let i = 0; i < e.length - 1; i++) {
    const s0 = e[i], s1 = e[i + 1]; if (s1 - s0 < 0.01) continue;
    const mid = (s0 + s1) / 2;
    const holes = opens.filter((o) => o.a0 < mid && o.a1 > mid && o.y1 > y0 && o.y0 < y1).sort((p, q) => p.y0 - q.y0);
    const seg = (ya, yb) => { if (yb - ya < 0.01) return; axis === "x" ? box(ctx, s0, ya, c - t / 2, s1, yb, c + t / 2) : box(ctx, c - t / 2, ya, s0, c + t / 2, yb, s1); };
    let y = y0;
    for (const o of holes) { seg(y, Math.max(y, o.y0)); y = Math.max(y, Math.min(y1, o.y1)); }
    seg(y, y1);
  }
}
// frames, sills, glass (some lit, some broken) and door leaves on a wall's openings; out = ±1 the outside direction
export function dress(ctx, P, axis, c, t, out, opens, seed, litChance = 0.12) {
  if (P.solid) return;
  let k = seed;
  const BB = (a0, y0, a1, y1, d0, d1) => axis === "x" ? B(ctx, a0, y0, c + d0, a1, y1, c + d1) : B(ctx, c + d0, y0, a0, c + d1, y1, a1);
  for (const o of opens) {
    k++; const f = 0.07, face = out * t / 2;
    P.tex(null);
    if (o.win) {
      P.col("oklch(0.4 0.01 240)"); P.met(0.2, 0.6);
      BB(o.a0, o.y0, o.a1, o.y0 + f, face - out * 0.12, face - out * 0.04); BB(o.a0, o.y1 - f, o.a1, o.y1, face - out * 0.12, face - out * 0.04);
      BB(o.a0, o.y0, o.a0 + f, o.y1, face - out * 0.12, face - out * 0.04); BB(o.a1 - f, o.y0, o.a1, o.y1, face - out * 0.12, face - out * 0.04);
      if (P.mid) BB((o.a0 + o.a1) / 2 - 0.03, o.y0, (o.a0 + o.a1) / 2 + 0.03, o.y1, face - out * 0.11, face - out * 0.05);
      P.col("oklch(0.55 0.01 80)"); P.met(0, 0.9); BB(o.a0 - 0.08, o.y0 - 0.07, o.a1 + 0.08, o.y0, face - out * 0.02, face + out * 0.14);
      const r = h01(k * 3.7);
      if (!o.open && r > 0.22) { // glass: dark, a few lit sodium-warm from inside
        if (r > 1 - litChance) { P.col("oklch(0.75 0.1 70)"); P.glow("oklch(0.55 0.12 65)"); } else { P.col("oklch(0.22 0.02 235)"); P.met(0.7, 0.12); }
        BB(o.a0 + f, o.y0 + f, o.a1 - f, o.y1 - f, face - out * 0.09, face - out * 0.08); P.glow(null); P.met(0, 0.9);
      }
    } else if (o.door) { // jamb trim and a steel leaf swung in
      P.col("oklch(0.32 0.02 60)"); P.met(0.3, 0.7);
      BB(o.a0 - 0.08, o.y0, o.a0, o.y1 + 0.08, face - out * 0.02, face + out * 0.05); BB(o.a1, o.y0, o.a1 + 0.08, o.y1 + 0.08, face - out * 0.02, face + out * 0.05);
      BB(o.a0 - 0.08, o.y1, o.a1 + 0.08, o.y1 + 0.1, face - out * 0.02, face + out * 0.05);
      if (!o.noLeaf) { P.col(h01(k) > 0.5 ? "oklch(0.38 0.05 150)" : "oklch(0.36 0.05 30)"); BB(o.a0 + 0.02, o.y0 + 0.02, o.a0 + 0.07, o.y1 - 0.03, -face + 0, -face - out * (o.a1 - o.a0 - 0.1)); }
      P.met(0, 0.9);
    }
  }
}
// a straight flight: steps rise r from y0, starting at (xs) along dir ±1 on x, band z0..z1; solid boxes
export function flightX(ctx, xs, dir, y0, rise, steps, z0, z1, tread = 0.28) {
  const r = rise / steps;
  for (let i = 0; i < steps; i++) B(ctx, xs + dir * i * tread, y0, z0, xs + dir * (i + 1) * tread, y0 + (i + 1) * r, z1);
}
export function flightZ(ctx, zs, dir, y0, rise, steps, x0, x1, tread = 0.28) {
  const r = rise / steps;
  for (let i = 0; i < steps; i++) B(ctx, x0, y0, zs + dir * i * tread, x1, y0 + (i + 1) * r, zs + dir * (i + 1) * tread);
}
// a pipe rail along x or z: posts every ~1.2 m, top rail and mid rail
export function railing(ctx, axis, c, a0, a1, y, h = 1.0, solid = false) {
  if (solid) { axis === "x" ? B(ctx, a0, y, c - 0.03, a1, y + h, c + 0.03) : B(ctx, c - 0.03, y, a0, c + 0.03, y + h, a1); return; }
  const n = Math.max(1, Math.round((a1 - a0) / 1.2));
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; axis === "x" ? B(ctx, a - 0.025, y, c - 0.025, a + 0.025, y + h, c + 0.025) : B(ctx, c - 0.025, y, a - 0.025, c + 0.025, y + h, a + 0.025); }
  for (const yy of [y + h - 0.04, y + h * 0.5]) axis === "x" ? B(ctx, a0, yy, c - 0.025, a1, yy + 0.05, c + 0.025) : B(ctx, c - 0.025, yy, a0, c + 0.025, yy + 0.05, a1);
}
// a slab x0..x1 × z0..z1 at y (thickness th) with rectangular holes {x0,x1,z0,z1}
export function slab(ctx, x0, x1, z0, z1, y, th, holes = []) {
  const xs = new Set([x0, x1]), zs = new Set([z0, z1]);
  for (const h of holes) { xs.add(h.x0); xs.add(h.x1); zs.add(h.z0); zs.add(h.z1); }
  const X = [...xs].sort((a, b) => a - b), Z = [...zs].sort((a, b) => a - b);
  for (let i = 0; i < X.length - 1; i++) {
    let run = null;
    const flush = (zEnd) => { if (run !== null) box(ctx, X[i], y - th, run, X[i + 1], y, zEnd); run = null; };
    for (let j = 0; j < Z.length - 1; j++) {
      const mx = (X[i] + X[i + 1]) / 2, mz = (Z[j] + Z[j + 1]) / 2;
      const hole = holes.some((h) => mx > h.x0 && mx < h.x1 && mz > h.z0 && mz < h.z1);
      if (hole) flush(Z[j]); else if (run === null) run = Z[j];
    }
    flush(Z[Z.length - 1]);
  }
}
