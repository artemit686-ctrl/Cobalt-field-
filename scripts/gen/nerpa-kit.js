// ПОСЁЛОК НЕРПА builder kit: walls with openings, gables, pitched roofs, stairs, windows, a material painter.
// Every piece is fn(ctx, p, solid): solid = collider pass, paint calls do nothing then, the same boxes become the body.
import { box, cylY, cylZ, blob } from "./shapes.js";
export { box, cylY, cylZ, blob };
export const h01 = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const T = (n) => `cdn/texture-${n}.png`;
// name: [texture, tint over texture, plain colour (far lods / low), roughness]
export const MATS = {
  log: [T("weathered-log-cabin-wall"), "oklch(0.86 0.02 70)", "oklch(0.40 0.03 60)", 0.95],
  plank: [T("weathered-wood-planks"), "oklch(0.84 0.02 75)", "oklch(0.47 0.03 65)", 0.92],
  grey: [T("weathered-wood-planks"), "oklch(0.72 0.008 90)", "oklch(0.5 0.01 80)", 0.95],
  brick: [T("old-red-brick-wall"), "oklch(0.86 0.02 40)", "oklch(0.47 0.08 35)", 0.9],
  plaster: [T("peeling-painted-plaster-wall"), "oklch(0.93 0.04 90)", "oklch(0.78 0.07 88)", 0.9],
  conc: [T("weathered-concrete-wall"), "oklch(0.88 0.005 80)", "oklch(0.6 0.008 80)", 0.95],
  rust: [T("rusted-metal-sheet"), "oklch(0.86 0.02 60)", "oklch(0.42 0.06 45)", 0.7],
  slate: [T("corrugated-asbestos-cement-roof"), "oklch(0.9 0.005 100)", "oklch(0.6 0.01 100)", 0.9],
};
export function painter(ctx, solid) {
  const hi = !solid && ctx.lod <= 1 && ctx.quality !== "low";
  return {
    solid, fine: !solid && ctx.lod <= 1, mid: !solid && ctx.lod <= 2,
    mat(n) { if (solid) return; const m = MATS[n]; ctx.metalness(n === "rust" ? 0.35 : 0); ctx.roughness(m[3]); if (hi) { ctx.albedo(m[0]); ctx.color(m[1]); } else { ctx.albedo(null); ctx.color(m[2]); } },
    col(c, metal = 0, rough = 0.9) { if (solid) return; ctx.albedo(null); ctx.color(c); ctx.metalness(metal); ctx.roughness(rough); },
  };
}
export function hex(ctx, c) {
  const q = (a, b, d, e) => ctx.quad(...a, ...b, ...d, ...e);
  q(c(0, 1, 0), c(0, 1, 1), c(1, 1, 1), c(1, 1, 0)); q(c(0, 0, 0), c(1, 0, 0), c(1, 0, 1), c(0, 0, 1));
  q(c(1, 0, 0), c(1, 1, 0), c(1, 1, 1), c(1, 0, 1)); q(c(0, 0, 0), c(0, 0, 1), c(0, 1, 1), c(0, 1, 0));
  q(c(0, 0, 1), c(1, 0, 1), c(1, 1, 1), c(0, 1, 1)); q(c(0, 0, 0), c(0, 1, 0), c(1, 1, 0), c(1, 0, 0));
}
// axis "x": runs along x at z = c; "z": along z at x = c. opens [{a0,a1,y0,y1}]; topFn(a) shapes the top (gables), step = its resolution
export function wall(ctx, axis, c, a0, a1, y0, y1, opens, t, topFn, step = 0.2) {
  const edges = new Set([a0, a1]);
  for (const o of opens) for (const v of [o.a0, o.a1]) if (v > a0 && v < a1) edges.add(v);
  if (topFn) for (let a = Math.ceil(a0 / step) * step; a < a1; a += step) edges.add(+a.toFixed(3));
  const e = [...edges].sort((p, q) => p - q);
  for (let i = 0; i < e.length - 1; i++) {
    const s0 = e[i], s1 = e[i + 1]; if (s1 - s0 < 0.01) continue;
    const mid = (s0 + s1) / 2, top = topFn ? Math.min(y1, topFn(mid)) : y1;
    const holes = opens.filter((o) => o.a0 < mid && o.a1 > mid && o.y1 > y0 && o.y0 < top).sort((p, q) => p.y0 - q.y0);
    const seg = (ya, yb) => { if (yb - ya < 0.01) return; axis === "x" ? box(ctx, s0, ya, c - t / 2, s1, yb, c + t / 2) : box(ctx, c - t / 2, ya, s0, c + t / 2, yb, s1); };
    let y = y0;
    for (const o of holes) { seg(y, Math.max(y, o.y0)); y = Math.max(y, Math.min(top, o.y1)); }
    seg(y, top);
  }
}
// axis-mapped box: u along the wall, v across (offset from c), y up
export function wbox(ctx, axis, c, u0, y0, v0, u1, y1, v1) {
  if (axis === "x") box(ctx, Math.min(u0, u1), y0, c + Math.min(v0, v1), Math.max(u0, u1), y1, c + Math.max(v0, v1));
  else box(ctx, c + Math.min(v0, v1), y0, Math.min(u0, u1), c + Math.max(v0, v1), y1, Math.max(u0, u1));
}
// a pitched roof: ridge runs along `axis` from r0 to r1 at across-coordinate mid, eaves at mid±half; y at eave yE, at ridge yR; slab th
export function roof(ctx, axis, r0, r1, mid, half, yE, yR, th) {
  const M = (u, y, v) => axis === "x" ? [u, y, v] : [v, y, u];
  for (const s of [-1, 1]) hex(ctx, (i, j, k) => { const v = mid + s * half * k, y = yR + (yE - yR) * k + j * th; return M(i ? r1 : r0, y, s < 0 ? v : v); });
}
// stairs: run along `axis` starting at u0 going dir (±1), across w0..w1, rising y0→y1; each step a solid block from base
export function stairs(ctx, axis, u0, dir, w0, w1, y0, y1, tread = 0.27, base = null) {
  const n = Math.max(1, Math.round((y1 - y0) / 0.19)), rise = (y1 - y0) / n, b = base ?? y0;
  for (let i = 0; i < n; i++) {
    const ua = u0 + dir * i * tread, ub = u0 + dir * (i + 1) * tread, top = y0 + (i + 1) * rise;
    axis === "x" ? box(ctx, Math.min(ua, ub), b, w0, Math.max(ua, ub), top, w1) : box(ctx, w0, b, Math.min(ua, ub), w1, top, Math.max(ua, ub));
  }
  return u0 + dir * n * tread;
}
// window dressing on a wall (axis, c), out = ±1 toward the outside: frame, sash cross, glass, sill, a carved наличник when carve
export function windows(ctx, P, axis, c, out, opens, t, carve, seed = 1) {
  if (P.solid) return;
  let k = seed;
  for (const o of opens) {
    if (!o.win) continue; k++;
    const f = 0.055, d = out * t * 0.15;
    const B = (a0, y0, a1, y1, v0, v1) => wbox(ctx, axis, c, a0, y0, v0, a1, y1, v1);
    P.col(o.frame ?? "oklch(0.86 0.01 90)", 0, 0.7);
    B(o.a0, o.y0, o.a1, o.y0 + f, d - 0.04, d + 0.04); B(o.a0, o.y1 - f, o.a1, o.y1, d - 0.04, d + 0.04);
    B(o.a0, o.y0, o.a0 + f, o.y1, d - 0.04, d + 0.04); B(o.a1 - f, o.y0, o.a1, o.y1, d - 0.04, d + 0.04);
    const am = (o.a0 + o.a1) / 2, ym = o.y0 + (o.y1 - o.y0) * 0.66;
    B(am - 0.025, o.y0, am + 0.025, o.y1, d - 0.03, d + 0.03); B(o.a0, ym - 0.025, o.a1, ym + 0.025, d - 0.03, d + 0.03);
    if (!o.broken || h01(k) > 0.5) { P.col("oklch(0.5 0.02 220 / 0.45)", 0.2, 0.1); B(o.a0 + f, o.y0 + f, o.a1 - f, o.y1 - f, d - 0.005, d + 0.005); }
    else if (P.fine) { P.col("oklch(0.6 0.02 220 / 0.5)", 0.2, 0.1); const v = c + d; axis === "x" ? ctx.tri(o.a0 + f, o.y1 - f, v, o.a0 + f + 0.4, o.y1 - f, v, o.a0 + f, o.y1 - 0.6, v) : ctx.tri(v, o.y1 - f, o.a0 + f, v, o.y1 - f, o.a0 + f + 0.4, v, o.y1 - 0.6, o.a0 + f); }
    if (carve) { // наличник: wide painted boards, a peaked crown with fretwork teeth, shutters
      const pc = o.paint ?? "oklch(0.55 0.08 240)", wv = out * (t / 2 + 0.04);
      P.col(pc, 0, 0.8);
      B(o.a0 - 0.14, o.y0 - 0.12, o.a1 + 0.14, o.y0, out * t / 2, wv);
      B(o.a0 - 0.14, o.y0, o.a0, o.y1, out * t / 2, wv); B(o.a1, o.y0, o.a1 + 0.14, o.y1, out * t / 2, wv);
      B(o.a0 - 0.2, o.y1, o.a1 + 0.2, o.y1 + 0.16, out * t / 2, wv + out * 0.03);
      if (P.fine) {
        const v = c + wv + out * 0.03, w = o.a1 - o.a0 + 0.4, x0 = o.a0 - 0.2, yb = o.y1 + 0.16;
        P.col("oklch(0.9 0.01 90)", 0, 0.8);
        axis === "x" ? ctx.tri(x0, yb, v, x0 + w, yb, v, x0 + w / 2, yb + 0.32, v) : ctx.tri(v, yb, x0, v, yb, x0 + w, v, yb + 0.32, x0 + w / 2);
        for (let i = 0; i < 6; i++) { const a = o.a0 + (i + 0.5) * (o.a1 - o.a0) / 6; B(a - 0.03, o.y0 - 0.22, a + 0.03, o.y0 - 0.12, out * t / 2, wv); }
        P.col(o.shutter ?? "oklch(0.45 0.07 150)", 0, 0.85); // open shutters against the wall
        const sw = (o.a1 - o.a0) / 2;
        B(o.a0 - 0.14 - sw, o.y0, o.a0 - 0.15, o.y1, out * t / 2, out * (t / 2 + 0.03));
        B(o.a1 + 0.15, o.y0, o.a1 + 0.14 + sw, o.y1, out * t / 2, out * (t / 2 + 0.03));
      }
    } else { P.col("oklch(0.55 0.01 70)", 0, 0.9); B(o.a0 - 0.06, o.y0 - 0.06, o.a1 + 0.06, o.y0, 0, out * (t / 2 + 0.12)); }
  }
}
export const win = (a0, a1, y0, y1, extra = {}) => ({ a0, a1, y0, y1, win: true, ...extra });
