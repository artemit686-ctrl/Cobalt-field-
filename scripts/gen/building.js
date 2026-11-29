// A war-torn concrete block: params w (x), d (z), h, ruined (a smashed corner and half the roof gone),
// stairs (an outside stair up the +x wall to a roof with a parapet). Doors front (−z) and back (+z), windows all round.
import { box } from "./shapes.js";
const T = 0.3;
function wall(ctx, axis, c, a0, a1, h, opens, jag) {
  const edges = new Set([a0, a1]);
  for (const o of opens) { edges.add(Math.max(a0, o.a0)); edges.add(Math.min(a1, o.a1)); }
  if (jag) for (let a = a0 + 0.9; a < a1; a += 0.9) edges.add(a);
  const e = [...edges].sort((p, q) => p - q);
  for (let i = 0; i < e.length - 1; i++) {
    const s0 = e[i], s1 = e[i + 1]; if (s1 - s0 < 0.01) continue;
    const mid = (s0 + s1) / 2, top = jag ? Math.max(0.6, h - jag(mid)) : h;
    const holes = opens.filter((o) => o.a0 < mid && o.a1 > mid && o.y0 < top).sort((p, q) => p.y0 - q.y0);
    let y = 0;
    const seg = (y0, y1) => { if (y1 - y0 < 0.01) return; axis === "x" ? box(ctx, s0, y0, c - T / 2, s1, y1, c + T / 2) : box(ctx, c - T / 2, y0, s0, c + T / 2, y1, s1); };
    for (const o of holes) { seg(y, o.y0); y = Math.min(top, o.y1); }
    seg(y, top);
  }
}
function windows(a0, a1, door) {
  const out = [], span = a1 - a0, n = Math.max(1, Math.floor(span / 3.2));
  for (let i = 0; i < n; i++) {
    const m = a0 + (span * (i + 0.5)) / n;
    if (door && Math.abs(m - door) < 1.6) continue;
    out.push({ a0: m - 0.6, a1: m + 0.6, y0: 1.0, y1: 2.0 });
  }
  if (door != null) out.push({ a0: door - 0.6, a1: door + 0.6, y0: -1, y1: 2.25 });
  return out;
}
export function geometry(ctx) {
  const { w = 10, d = 8, h = 3.2, ruined = false, stairs = false } = ctx.params ?? {};
  const hw = w / 2, hd = d / 2, fine = ctx.lod <= 2;
  // texture only up close (lod 1); farther the wall is plain painted concrete
  ctx.albedo(ctx.lod <= 1 && ctx.quality !== "low" && ctx.device?.quality !== "low" ? "cdn/texture-weathered-concrete-wall.png" : null);
  ctx.roughness(0.95);
  ctx.color("oklch(0.93 0.025 75)");
  // footing, sunk into the ground, and the floor slab
  box(ctx, -hw - 0.12, -0.8, -hd - 0.12, hw + 0.12, 0.12, hd + 0.12);
  const jag = ruined ? (a) => Math.max(0, (a - (hw - 3.5)) * 0.9) + (Math.sin(a * 7.3) * 0.5 + 0.5) * 0.35 : null;
  wall(ctx, "x", -hd, -hw, hw, h, windows(-hw, hw, -w * 0.15), jag);
  wall(ctx, "x", hd, -hw, hw, h, windows(-hw, hw, w * 0.2), ruined ? (a) => (Math.sin(a * 5.1) * 0.5 + 0.5) * 0.3 : null);
  wall(ctx, "z", -hw, -hd + T / 2, hd - T / 2, h, windows(-hd, hd, null), null);
  wall(ctx, "z", hw, -hd + T / 2, hd - T / 2, h, ruined ? windows(-hd, hd, null) : [{ a0: -0.5, a1: 0.5, y0: 1.0, y1: 2.0 }], ruined ? (a) => Math.max(0, (hd - 3 - a) * -1.1) : null);
  // roof slab: whole, or the back half on a ruin
  ctx.color("oklch(0.85 0.02 70)");
  if (ruined) box(ctx, -hw, h, 0, hw - 3, h + 0.25, hd);
  else {
    box(ctx, -hw - 0.15, h, -hd - 0.15, hw + 0.15, h + 0.25, hd + 0.15);
    // parapet with a gap where the stair arrives (+x, front end)
    const ph = 0.75, py = h + 0.25;
    box(ctx, -hw - 0.15, py, -hd - 0.15, hw + 0.15, py + ph, -hd + 0.1);
    box(ctx, -hw - 0.15, py, hd - 0.1, hw + 0.15, py + ph, hd + 0.15);
    box(ctx, -hw - 0.15, py, -hd + 0.1, -hw + 0.1, py + ph, hd - 0.1);
    box(ctx, hw - 0.1, py, stairs ? -hd + 1.6 : -hd + 0.1, hw + 0.15, py + ph, hd - 0.1);
  }
  // lintels and sills: darker cast bands, up close only (lod 1)
  if (ctx.lod <= 1) {
    ctx.color("oklch(0.7 0.02 60)");
    box(ctx, -hw - 0.02, h - 0.25, -hd - 0.02, hw + 0.02, h, -hd + 0.02 - T / 2 + T / 2);
    box(ctx, -hw - 0.02, 0.12, -hd - 0.04, hw + 0.02, 0.4, -hd + 0.0);
    box(ctx, -hw - 0.02, 0.12, hd, hw + 0.02, 0.4, hd + 0.04);
  }
  // outside stair up the +x wall, climbing toward −z
  if (stairs && !ruined) {
    ctx.color("oklch(0.88 0.02 70)");
    const n = Math.ceil((h + 0.25) / 0.19), rise = (h + 0.25) / n, run = (d - 1.8) / n;
    for (let i = 0; i < n; i++) {
      const z1 = hd - i * run, z0 = z1 - run;
      box(ctx, hw + 0.15, 0, z0, hw + 1.45, rise * (i + 1), z1);
    }
    box(ctx, hw + 0.15, 0, -hd - 0.15, hw + 1.45, h + 0.25, -hd + 1.6 + 0.01); // landing
    ctx.color("oklch(0.55 0.02 60)"); ctx.metalness(0.6); ctx.albedo(null);
    if (fine) for (let i = 0; i <= n; i += 3) { const z = hd - i * run; box(ctx, hw + 1.4, rise * i, z - 0.03, hw + 1.46, rise * i + 1.0, z + 0.03); }
    ctx.metalness(0);
  }
  // rubble heaps at a ruin's broken corner
  if (ruined) {
    ctx.albedo(null);
    for (let i = 0; i < (ctx.lod <= 1 ? 12 : 5); i++) {
      const x = hw - 3 + ctx.random() * 4.5, z = -hd - 1.4 + ctx.random() * 3.2, s = 0.2 + ctx.random() * 0.45;
      ctx.color(`oklch(${0.7 + ctx.random() * 0.2} 0.02 70)`);
      box(ctx, x - s, 0, z - s * 0.8, x + s, s * (0.6 + ctx.random()), z + s * 0.8);
    }
    ctx.color("#4a3a2c"); ctx.metalness(0.7); ctx.albedo(null);
    if (ctx.lod <= 1) for (let i = 0; i < 6; i++) { const x = hw - 2.5 + i * 0.4; box(ctx, x, h - 1.2 + i * 0.1, -hd - 0.03, x + 0.03, h + 0.4, -hd + 0.03); } // rebar
  }
}
