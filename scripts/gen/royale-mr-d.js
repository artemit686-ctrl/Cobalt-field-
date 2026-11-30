// СТАРАЯ ЗОНА БЛОКАДЫ, lane mr-d: the east factory, the west gas station & garages, the south quarantine camp.
// One script, params.kind picks the piece; collider() replays the same builder with decor off, so every door hole,
// floor, stair and wall a body meets is the one drawn. House style: scripts/gen/building.js, port-kit.js.
import { box as B0, cylY, cylZ, blob } from "./shapes.js";
const CONCW = "cdn/texture-weathered-concrete-wall.png";
const CONCF = "cdn/texture-cracked-stained-concrete-floor.png";
const BRICK = "cdn/texture-weathered-red-brick-wall-soviet.png";
const STEEL = "cdn/texture-scratched-rusty-painted-steel-grey.png";
const RUST = "cdn/texture-rusty-peeling-red-paint-metal.png";
const CORR = "cdn/texture-corrugated-galvanized-steel-sheet-weathered.png";
const WOOD = "cdn/texture-weathered-grey-wooden-planks.png";
const ASPH = "cdn/texture-terrain-cracked-patched-asphalt-realistic-albedo.png";
let C = false; // true while collider() replays a builder: no paint, no decor
const P = (ctx) => ctx.params ?? {};
const hash = (k) => { const s = Math.sin(k * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const lowQ = (ctx) => ctx.quality === "low" || ctx.device?.quality === "low";
const fine = (ctx) => !C && ctx.lod <= 1;
const mid = (ctx) => !C && ctx.lod <= 2;
function tex(ctx, t, near = 2) { if (!C) ctx.albedo(t && ctx.lod <= near && !lowQ(ctx) ? t : null); }
function col(ctx, c, a) { if (!C) a == null ? ctx.color(c) : ctx.color(c, a); }
function mat(ctx, m, r) { if (C) return; ctx.metalness(m); ctx.roughness(r); }
function box(ctx, x0, y0, z0, x1, y1, z1) { if (x1 - x0 < 0.004 || y1 - y0 < 0.004 || z1 - z0 < 0.004) return; B0(ctx, x0, y0, z0, x1, y1, z1); }
// a square-section beam between two points (port-kit's strut)
function strut(ctx, ax, ay, az, bx, by, bz, s) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1, ux = dx / L, uy = dy / L, uz = dz / L;
  let px = -uz, pz = ux; const pl = Math.hypot(px, pz); if (pl < 1e-3) { px = 1; pz = 0; } else { px /= pl; pz /= pl; }
  const qx = uy * pz, qy = uz * px - ux * pz, qz = -uy * px, h = s / 2, c = [];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) c.push([px * a * h + qx * b * h, qy * b * h, pz * a * h + qz * b * h]);
  for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4];
    ctx.quad(ax + p[0], ay + p[1], az + p[2], bx + p[0], by + p[1], bz + p[2], bx + q[0], by + q[1], bz + q[2], ax + q[0], ay + q[1], az + q[2]); }
}
function frustum(ctx, cx, cz, y0, r0, y1, r1, seg = 14, cap = true) {
  for (let i = 0; i < seg; i++) { const a = (i / seg) * 6.2832, b = ((i + 1) / seg) * 6.2832, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    ctx.quad(cx + ca * r0, y0, cz + sa * r0, cx + ca * r1, y1, cz + sa * r1, cx + cb * r1, y1, cz + sb * r1, cx + cb * r0, y0, cz + sb * r0);
    if (cap && r1 > 0) ctx.tri(cx, y1, cz, cx + cb * r1, y1, cz + sb * r1, cx + ca * r1, y1, cz + sa * r1); }
}
function cylX(ctx, cy, cz, r, x0, x1, seg = 10) {
  for (let i = 0; i < seg; i++) { const a = (i / seg) * 6.2832, b = ((i + 1) / seg) * 6.2832;
    const ay = cy + Math.cos(a) * r, az = cz + Math.sin(a) * r, by = cy + Math.cos(b) * r, bz = cz + Math.sin(b) * r;
    ctx.quad(x0, ay, az, x1, ay, az, x1, by, bz, x0, by, bz); ctx.tri(x1, cy, cz, x1, ay, az, x1, by, bz); ctx.tri(x0, cy, cz, x0, by, bz, x0, ay, az); }
}
// a wall along x (axis "x", at z = c) or along z, a0..a1, y0..y1, openings [{a0,a1,y0,y1,win}]
function wall(ctx, axis, c, a0, a1, y0, y1, opens = [], t = 0.3) {
  const e = new Set([a0, a1]);
  for (const o of opens) { if (o.a1 <= a0 || o.a0 >= a1) continue; e.add(Math.max(a0, o.a0)); e.add(Math.min(a1, o.a1)); }
  const s = [...e].sort((p, q) => p - q);
  for (let i = 0; i < s.length - 1; i++) {
    const s0 = s[i], s1 = s[i + 1]; if (s1 - s0 < 0.01) continue; const m = (s0 + s1) / 2;
    const holes = opens.filter((o) => o.a0 < m && o.a1 > m && o.y1 > y0 && o.y0 < y1).sort((p, q) => p.y0 - q.y0); let y = y0;
    const seg = (ya, yb) => { if (yb - ya < 0.01) return; axis === "x" ? box(ctx, s0, ya, c - t / 2, s1, yb, c + t / 2) : box(ctx, c - t / 2, ya, s0, c + t / 2, yb, s1); };
    for (const o of holes) { seg(y, Math.max(y, o.y0)); y = Math.max(y, Math.min(y1, o.y1)); } seg(y, y1);
  }
  if (!C && ctx.lod <= 1) glazing(ctx, axis, c, opens, t);
}
// sills, a mullion and glass that is mostly broken
function glazing(ctx, axis, c, opens, t) {
  for (const o of opens) { if (!o.win) continue; const k = hash(o.a0 * 3.7 + o.y0 * 9.1 + c * 1.3), m = (o.a0 + o.a1) / 2;
    const Bx = (a0, y0, d0, a1, y1, d1) => axis === "x" ? box(ctx, a0, y0, c + d0, a1, y1, c + d1) : box(ctx, c + d0, y0, a0, c + d1, y1, a1);
    ctx.albedo(null); ctx.color("oklch(0.62 0.01 80)"); Bx(o.a0 - 0.06, o.y0 - 0.07, -t / 2 - 0.07, o.a1 + 0.06, o.y0, t / 2 + 0.07);
    ctx.color("oklch(0.34 0.03 60)"); Bx(m - 0.03, o.y0, -0.03, m + 0.03, o.y1, 0.03); Bx(o.a0, o.y1 - 0.05, -0.03, o.a1, o.y1, 0.03);
    ctx.color("oklch(0.38 0.02 210)", 0.42);
    const Q = (a, b, cc, d) => axis === "x" ? ctx.quad(a[0], a[1], c, b[0], b[1], c, cc[0], cc[1], c, d[0], d[1], c) : ctx.quad(c, a[1], a[0], c, b[1], b[0], c, cc[1], cc[0], c, d[1], d[0]);
    const Tr = (a, b, cc) => axis === "x" ? ctx.tri(a[0], a[1], c, b[0], b[1], c, cc[0], cc[1], c) : ctx.tri(c, a[1], a[0], c, b[1], b[0], c, cc[1], cc[0]);
    if (k > 0.62) Q([o.a0, o.y0], [m, o.y0], [m, o.y1], [o.a0, o.y1]);
    else if (k > 0.3) Tr([o.a0, o.y0], [m - 0.1, o.y0], [o.a0, o.y0 + (o.y1 - o.y0) * 0.6]);
    if (k < 0.5) Q([m, o.y0], [o.a1, o.y0], [o.a1, o.y1], [m, o.y1]); else if (k < 0.8) Tr([o.a1, o.y1], [m, o.y1], [o.a1, o.y1 - 0.5]);
  }
}
const wins = (a0, a1, y0, y1, step, avoid = [], hw = 0.75) => { const o = [];
  for (let a = a0 + step / 2; a < a1 - 0.5; a += step) if (!avoid.some((v) => a + hw > v.a0 - 0.5 && a - hw < v.a1 + 0.5)) o.push({ a0: a - hw, a1: a + hw, y0, y1, win: true });
  return o; };
// a slab with one rectangular hole [hx0, hz0, hx1, hz1]
function slab(ctx, x0, z0, x1, z1, y0, y1, h) {
  if (!h) return box(ctx, x0, y0, z0, x1, y1, z1);
  const [a, b, c, d] = h; box(ctx, x0, y0, z0, a, y1, z1); box(ctx, c, y0, z0, x1, y1, z1); box(ctx, a, y0, z0, c, y1, b); box(ctx, a, y0, d, c, y1, z1);
}
// a stair flight along z from zs going dir, n steps of rise r and run u from base yb; x0..x1 wide
function flight(ctx, x0, x1, zs, dir, yb, n, r, u, solid = false) {
  for (let i = 0; i < n; i++) { const top = yb + r * (i + 1), za = zs + dir * u * i, zb = za + dir * u;
    box(ctx, x0, solid ? yb : Math.max(yb, top - 0.42), Math.min(za, zb), x1, top, Math.max(za, zb)); }
}
// a pipe railing along x (axis "x" at z = c) or z, a0..a1, floor y, height h
function rail(ctx, axis, c, a0, a1, y, h = 1.05) {
  const Bx = (p0, y0, q0, p1, y1, q1) => axis === "x" ? box(ctx, p0, y0, c + q0, p1, y1, c + q1) : box(ctx, c + q0, y0, p0, c + q1, y1, p1);
  if (C) return Bx(a0, y, -0.04, a1, y + h, 0.04);
  Bx(a0, y + h - 0.05, -0.03, a1, y + h, 0.03); if (ctx.lod <= 2) Bx(a0, y + h * 0.5 - 0.02, -0.02, a1, y + h * 0.5 + 0.02, 0.02);
  const n = Math.max(1, Math.round((a1 - a0) / 1.4)); for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; Bx(a - 0.025, y, -0.025, a + 0.025, y + h, 0.025); }
}
// weeds through the cracks: a few blades a tuft
function weeds(ctx, n, rx, rz, avoid) {
  if (C || ctx.lod > 1) return; tex(ctx, null);
  for (let i = 0; i < n; i++) { const x = (hash(i * 1.7 + rx) - 0.5) * 2 * rx, z = (hash(i * 3.1 + rz) - 0.5) * 2 * rz; if (avoid && avoid(x, z)) continue;
    const s = 0.25 + hash(i * 5.3) * 0.5; ctx.color(`oklch(${0.42 + hash(i) * 0.15} ${0.05 + hash(i * 2) * 0.04} ${95 + hash(i * 4) * 35})`);
    for (let b = 0; b < 5; b++) { const a = b * 1.26 + i, lx = Math.cos(a) * s * 0.5, lz = Math.sin(a) * s * 0.5;
      ctx.tri(x - lz * 0.12, 0, z + lx * 0.12, x + lz * 0.12, 0, z - lx * 0.12, x + lx, s * (0.8 + hash(b + i) * 0.6), z + lz); } }
}
function patch(ctx, x0, z0, x1, z1, y = 0.03) { box(ctx, x0, -0.12, z0, x1, y, z1); }

// ───────────────────────── EAST FACTORY ─────────────────────────
// warehouse: brick shed, gabled rusty roof on trusses, big doors front/back, side doors, two window rows;
// mezz = a steel catwalk along the back wall reached by a steel stair up the +x wall; collapsed = a hole in one roof slope
function wh(ctx, p) {
  const w = p.w ?? 28, d = p.d ?? 16, h = p.h ?? 7, R = p.rise ?? 2, hw = w / 2, hd = d / 2, T = 0.35, F = 0.08, dx = p.door ?? -w / 6;
  mat(ctx, 0, 0.95);
  tex(ctx, CONCF, 2); col(ctx, "oklch(0.72 0.01 80)"); box(ctx, -hw - 0.2, -0.5, -hd - 0.2, hw + 0.2, F, hd + 0.2);
  const fo = [{ a0: dx - 3, a1: dx + 3, y0: -1, y1: 5 }, { a0: -dx - 0.65, a1: -dx + 0.65, y0: -1, y1: 2.3 }];
  const bo = [{ a0: -dx - 2.5, a1: -dx + 2.5, y0: -1, y1: 4.5 }];
  const eo = [{ a0: -hd / 2 - 0.65, a1: -hd / 2 + 0.65, y0: -1, y1: 2.3 }], wo = [{ a0: hd / 2 - 0.65, a1: hd / 2 + 0.65, y0: -1, y1: 2.3 }];
  const rows = (a0, a1, av) => [...wins(a0, a1, 1.3, 2.5, 4, av), ...wins(a0, a1, 4.4, 5.7, 4, av)];
  tex(ctx, BRICK, 1); col(ctx, p.tint ?? "oklch(0.8 0.05 40)");
  wall(ctx, "x", -hd, -hw - T / 2, hw + T / 2, 0, h, [...fo, ...rows(-hw, hw, fo)], T);
  wall(ctx, "x", hd, -hw - T / 2, hw + T / 2, 0, h, [...bo, ...rows(-hw, hw, bo)], T);
  wall(ctx, "z", -hw, -hd + T / 2, hd - T / 2, 0, h, [...wo, ...rows(-hd, hd, wo)], T);
  wall(ctx, "z", hw, -hd + T / 2, hd - T / 2, 0, h, [...eo, ...rows(-hd, hd, eo)], T);
  if (!C) { // gables, door frames, soot, the roof
    for (const z of [-hd, hd]) for (const zz of [z - T / 2, z + T / 2]) ctx.tri(-hw - T / 2, h, zz, hw + T / 2, h, zz, 0, h + R, zz);
    if (ctx.lod <= 2) { tex(ctx, CONCW, 1); col(ctx, "oklch(0.62 0.01 80)"); // belt course and plinth
      for (const z of [-hd - T / 2 - 0.06, hd + T / 2]) { box(ctx, -hw - 0.25, h - 0.3, z, hw + 0.25, h, z + 0.06); }
      for (const x of [-hw - T / 2 - 0.06, hw + T / 2]) box(ctx, x, h - 0.3, -hd - 0.2, x + 0.06, h, hd + 0.2);
      tex(ctx, null); col(ctx, "oklch(0.25 0.01 60)", 0.55); // soot streaks over the big doors
      for (const [a, z, s] of [[dx, -hd - T / 2 - 0.01, -1], [-dx, hd + T / 2 + 0.01, 1]]) ctx.quad(a - 3.2, 4.6, z, a + 3.2, 4.6, z, a + 2.4, h - 0.4, z, a - 2.4, h - 0.4, z);
      col(ctx, "oklch(0.5 0.12 60)"); mat(ctx, 0.5, 0.6); // rusty steel door frames
      for (const [a, ww, yt, z] of [[dx, 6, 5, -hd], [-dx, 5, 4.5, hd]]) { box(ctx, a - ww / 2 - 0.15, 0, z - T / 2 - 0.08, a - ww / 2, yt, z + T / 2 + 0.08); box(ctx, a + ww / 2, 0, z - T / 2 - 0.08, a + ww / 2 + 0.15, yt, z + T / 2 + 0.08); box(ctx, a - ww / 2 - 0.15, yt, z - T / 2 - 0.08, a + ww / 2 + 0.15, yt + 0.5, z + T / 2 + 0.08); }
      // the front shutter, jammed a third of the way down
      tex(ctx, CORR, 1); col(ctx, "oklch(0.58 0.03 230)");
      for (let y = 3.4; y < 5; y += 0.2) box(ctx, dx - 3, y, -hd + T / 2 + 0.02, dx + 3, y + 0.17, -hd + T / 2 + 0.1);
    }
    tex(ctx, CORR, 2); mat(ctx, 0.45, 0.6); col(ctx, "oklch(0.58 0.06 50)");
    const sl = R / hw, roofSide = (s, z0, z1) => { const xa = s * (hw + 0.5), ya = h - 0.5 * sl, t = 0.07;
      ctx.quad(xa, ya + t, z0, 0, h + R + t, z0, 0, h + R + t, z1, xa, ya + t, z1); ctx.quad(xa, ya - t, z0, xa, ya - t, z1, 0, h + R - t, z1, 0, h + R - t, z0);
      ctx.quad(xa, ya - t, z0, xa, ya + t, z0, xa, ya + t, z1, xa, ya - t, z1); };
    roofSide(-1, -hd - 0.4, hd + 0.4);
    if (p.collapsed) { roofSide(1, -hd - 0.4, -2); roofSide(1, 3.5, hd + 0.4); } else roofSide(1, -hd - 0.4, hd + 0.4);
    if (ctx.lod <= 2) { col(ctx, "oklch(0.4 0.04 50)"); box(ctx, -0.25, h + R - 0.05, -hd - 0.45, 0.25, h + R + 0.15, hd + 0.45); }
    // trusses
    if (ctx.lod <= 2) { tex(ctx, STEEL, 1); col(ctx, "oklch(0.45 0.04 60)"); mat(ctx, 0.6, 0.55);
      for (let z = -hd + 3; z < hd - 1; z += 5) { if (p.collapsed && z > -2 && z < 3.5) continue;
        box(ctx, -hw + T / 2, h - 0.3, z - 0.08, hw - T / 2, h - 0.12, z + 0.08);
        strut(ctx, -hw + 0.2, h - 0.2, z, 0, h + R - 0.25, z, 0.16); strut(ctx, hw - 0.2, h - 0.2, z, 0, h + R - 0.25, z, 0.16);
        strut(ctx, 0, h - 0.2, z, 0, h + R - 0.25, z, 0.12);
        if (ctx.lod <= 1) for (const s of [-1, 1]) { strut(ctx, s * hw * 0.5, h - 0.2, z, 0, h + R - 0.3, z, 0.08); strut(ctx, s * hw * 0.5, h - 0.2, z, s * hw * 0.5, h + R * 0.5 - 0.2, z, 0.08); } }
      // pilasters
      for (let z = -hd + 3; z < hd - 1; z += 5) for (const s of [-1, 1]) box(ctx, s * (hw - T / 2) - 0.2, 0, z - 0.15, s * (hw - T / 2) + 0.2, h - 0.12, z + 0.15);
    }
    if (p.collapsed && ctx.lod <= 2) { // the fallen sheets and a bent truss under the hole
      tex(ctx, CORR, 1); col(ctx, "oklch(0.55 0.06 45)"); mat(ctx, 0.45, 0.6);
      for (let i = 0; i < 5; i++) { const x = hw * 0.25 + hash(i) * hw * 0.55, z = -1.5 + hash(i + 9) * 4.5, a = hash(i + 3) * 3, L = 2.4, Wd = 1.1, y0 = 0.1 + i * 0.05, y1 = 0.1 + hash(i + 5) * 1.3;
        const cx = Math.cos(a) * L / 2, cz = Math.sin(a) * L / 2, ox = -Math.sin(a) * Wd / 2, oz = Math.cos(a) * Wd / 2;
        ctx.quad(x - cx - ox, y0, z - cz - oz, x - cx + ox, y0, z - cz + oz, x + cx + ox, y1, z + cz + oz, x + cx - ox, y1, z + cz - oz); }
      tex(ctx, STEEL, 1); col(ctx, "oklch(0.42 0.04 55)"); strut(ctx, hw - 0.5, h - 0.2, 0.5, hw * 0.3, 0.3, 1.2, 0.18);
    }
    mat(ctx, 0, 0.95);
  }
  if (p.mezz) { const my = 4.0, mz = hd - 3.2, n = 18, r = (my - F) / n, u = 0.28, x0 = hw - 1.45, x1 = hw - T / 2 - 0.02, zs = mz - n * u;
    tex(ctx, STEEL, 2); col(ctx, "oklch(0.42 0.03 60)"); mat(ctx, 0.6, 0.55);
    box(ctx, -hw + T / 2, my - 0.14, mz, hw - T / 2, my, hd - T / 2);
    for (let x = -hw + 4; x < hw - 2; x += 6) box(ctx, x - 0.12, F, mz, x + 0.12, my - 0.14, mz + 0.24);
    if (mid(ctx)) { col(ctx, "oklch(0.35 0.03 60)"); box(ctx, -hw + T / 2, my - 0.45, mz, hw - T / 2, my - 0.14, mz + 0.18); }
    col(ctx, "oklch(0.72 0.13 85)"); rail(ctx, "x", mz + 0.05, -hw + T / 2, x0 - 0.05, my, 1.05);
    col(ctx, "oklch(0.4 0.03 60)"); flight(ctx, x0, x1, zs, 1, F, n, r, u);
    col(ctx, "oklch(0.72 0.13 85)"); strut(ctx, x0, F + 1.0, zs, x0, my + 1.0, mz, 0.06);
    if (C) strut(ctx, x0, F + 0.5, zs, x0, my + 0.5, mz, 0.9);
    else for (let i = 0; i <= n; i += 4) box(ctx, x0 - 0.025, F + r * i, zs + u * i, x0 + 0.025, F + r * i + 1.0, zs + u * i + 0.05);
  }
  if (p.machines) { // dead lathes and a press, bolted down
    tex(ctx, STEEL, 1); mat(ctx, 0.55, 0.6);
    for (const [x, z, l] of p.machines) { col(ctx, "oklch(0.5 0.05 160)"); box(ctx, x - l / 2, F, z - 0.5, x + l / 2, F + 0.9, z + 0.5);
      col(ctx, "oklch(0.44 0.04 160)"); box(ctx, x - l / 2, F + 0.9, z - 0.3, x - l / 2 + 0.8, F + 1.6, z + 0.35); if (!C) { col(ctx, "oklch(0.3 0.01 60)"); box(ctx, x - l / 2 + 0.8, F + 1.0, z - 0.08, x + l / 2 - 0.4, F + 1.12, z + 0.08); } }
    mat(ctx, 0, 0.95);
  }
}
// admin: 3 storeys of peeling plaster, a switchback stair in the +x/+z corner, offices behind a partition, a parapet roof
function admin(ctx, p) {
  const w = p.w ?? 12, d = p.d ?? 9, fh = 3.3, N = p.floors ?? 3, hw = w / 2, hd = d / 2, T = 0.3, F = 0.1, H = F + N * fh;
  const sx1 = hw - T / 2, sxm = sx1 - 1.3, sx0 = sx1 - 2.6, zz1 = hd - T / 2 - 1.2, n = 8, r = fh / 2 / n, u = 0.3, zz0 = zz1 - n * u;
  mat(ctx, 0, 0.92);
  tex(ctx, CONCF, 2); col(ctx, "oklch(0.7 0.01 80)"); box(ctx, -hw - 0.15, -0.5, -hd - 0.15, hw + 0.15, F, hd + 0.15);
  for (let k = 1; k <= N; k++) { const y = F + k * fh; col(ctx, k === N ? "oklch(0.6 0.01 80)" : "oklch(0.55 0.03 40)");
    if (k === N) box(ctx, -hw - 0.2, y - 0.25, -hd - 0.2, hw + 0.2, y, hd + 0.2); else slab(ctx, -hw + T / 2, -hd + T / 2, hw - T / 2, hd - T / 2, y - 0.25, y, [sx0, zz0, sx1, hd - T / 2]); }
  // façades: ochre plaster over a faded green ground floor band
  const front = [{ a0: -2.65, a1: -1.35, y0: -1, y1: 2.35 }], west = [{ a0: 1.35, a1: 2.65, y0: -1, y1: 2.35 }];
  const fl = (k, a0, a1, av = [], step = 2.4) => wins(a0, a1, F + k * fh + 0.9, F + k * fh + 2.3, step, av, 0.65);
  let fO = [...front], bO = [], wO = [...west], eO = [];
  for (let k = 0; k < N; k++) { fO.push(...fl(k, -hw, hw, k ? [] : front)); bO.push(...fl(k, -hw, sx0 - 0.4), { a0: sx0 + 0.6, a1: sx1 - 0.6, y0: F + k * fh + fh / 2 + 0.9, y1: F + k * fh + fh / 2 + 2.1, win: true });
    wO.push(...fl(k, -hd, hd, k ? [] : west, 3)); eO.push(...fl(k, -hd, zz0 - 0.3, [], 3)); }
  tex(ctx, CONCW, 1); col(ctx, "oklch(0.8 0.06 80)");
  wall(ctx, "x", -hd, -hw - T / 2, hw + T / 2, 0, H + 0.9, fO, T); wall(ctx, "x", hd, -hw - T / 2, hw + T / 2, 0, H + 0.9, bO, T);
  wall(ctx, "z", -hw, -hd + T / 2, hd - T / 2, 0, H + 0.9, wO, T); wall(ctx, "z", hw, -hd + T / 2, hd - T / 2, 0, H + 0.9, eO, T);
  if (mid(ctx)) { // ground-floor paint band, cornice, entrance canopy, peeling patches, soot over windows
    col(ctx, "oklch(0.62 0.05 150)");
    for (const z of [-hd - T / 2 - 0.02, hd + T / 2]) box(ctx, -hw - 0.17, 0, z, hw + 0.17, 1.0, z + 0.02);
    for (const x of [-hw - T / 2 - 0.02, hw + T / 2]) box(ctx, x, 0, -hd - 0.17, x + 0.02, 1.0, hd + 0.17);
    col(ctx, "oklch(0.66 0.02 80)"); box(ctx, -hw - 0.3, H - 0.1, -hd - 0.3, hw + 0.3, H + 0.1, hd + 0.3); box(ctx, -hw - 0.2, H + 0.9, -hd - 0.2, hw + 0.2, H + 1.0, -hd + 0.15); box(ctx, -hw - 0.2, H + 0.9, hd - 0.15, hw + 0.2, H + 1.0, hd + 0.2);
    box(ctx, -3.2, 2.6, -hd - 1.6, -0.8, 2.8, -hd - 0.15); col(ctx, "oklch(0.5 0.01 80)"); box(ctx, -3.1, 0, -hd - 1.5, -2.95, 2.6, -hd - 1.35); box(ctx, -1.05, 0, -hd - 1.5, -0.9, 2.6, -hd - 1.35);
    tex(ctx, null);
    if (ctx.lod <= 1) { for (let i = 0; i < 14; i++) { const x = -hw + hash(i * 2.3) * w, y = 0.8 + hash(i * 4.1) * (H - 1.5), s = 0.3 + hash(i) * 0.7; col(ctx, "oklch(0.6 0.01 80)");
        box(ctx, x - s, y - s * 0.6, -hd - T / 2 - 0.012, x + s, y + s * 0.6, -hd - T / 2 - 0.002); box(ctx, x - s, y - s * 0.5, hd + T / 2 + 0.002, x + s * 0.8, y + s * 0.4, hd + T / 2 + 0.012); }
      col(ctx, "oklch(0.2 0.01 60)", 0.5); for (const o of fO) if (o.win) ctx.quad(o.a0, o.y1, -hd - T / 2 - 0.015, o.a1, o.y1, -hd - T / 2 - 0.015, o.a1 - 0.2, o.y1 + 0.7, -hd - T / 2 - 0.015, o.a0 + 0.2, o.y1 + 0.7, -hd - T / 2 - 0.015); }
    // roof: water tank and a vent hood
    tex(ctx, RUST, 1); col(ctx, "oklch(0.55 0.05 50)"); mat(ctx, 0.5, 0.6); box(ctx, -4, H, 1, -1.5, H + 1.6, 3); box(ctx, 2, H, -3, 3, H + 1.1, -2); mat(ctx, 0, 0.92);
  }
  // stairs: lane A up +z to the landing, lane B back -z to the floor above
  tex(ctx, CONCF, 2); col(ctx, "oklch(0.62 0.01 80)");
  for (let k = 0; k < N - 1; k++) { const yb = F + k * fh;
    flight(ctx, sxm, sx1, zz0, 1, yb, n, r, u); box(ctx, sx0, yb + fh / 2 - 0.3, zz1, sx1, yb + fh / 2, hd - T / 2); flight(ctx, sx0, sxm, zz1, -1, yb + fh / 2, n, r, u);
    col(ctx, "oklch(0.7 0.04 80)"); box(ctx, sxm - 0.06, yb, zz0 + u, sxm + 0.06, yb + fh - 0.25, zz1); col(ctx, "oklch(0.62 0.01 80)"); }
  tex(ctx, STEEL, 1); col(ctx, "oklch(0.35 0.02 60)"); mat(ctx, 0.5, 0.6);
  for (let k = 1; k < N; k++) rail(ctx, "z", sx0 - 0.05, zz0, hd - T / 2, F + k * fh, 1.0);
  rail(ctx, "x", zz0 - 0.05, sxm, sx1, F + (N - 1) * fh, 1.0);
  // partitions: offices to the west, a door each floor
  tex(ctx, CONCW, 1); col(ctx, "oklch(0.78 0.04 150)"); mat(ctx, 0, 0.92);
  const pd = [-2.6, 1.6, -2.6];
  for (let k = 0; k < N; k++) { const yb = F + k * fh; wall(ctx, "z", -1, -hd + T / 2, hd - T / 2, yb, yb + fh - 0.25, [{ a0: pd[k % 3] - 0.55, a1: pd[k % 3] + 0.55, y0: yb - 1, y1: yb + 2.2 }], 0.18); }
  if (mid(ctx)) { // desks, a toppled chair, papers: the office left in a hurry
    tex(ctx, WOOD, 1); col(ctx, "oklch(0.55 0.05 60)");
    for (let k = 0; k < N; k++) { const yb = F + k * fh; box(ctx, -5.2, yb, -3.6, -3.4, yb + 0.76, -2.8); box(ctx, 0.2, yb, -3.8, 1.8, yb + 0.76, -3.1); if (k === N - 1) box(ctx, -3.6, yb, -0.6, -1.6, yb + 0.76, 0.4); }
    tex(ctx, null); col(ctx, "oklch(0.88 0.02 90)"); for (let i = 0; i < 10; i++) { const x = -5 + hash(i) * 6, z = -3.5 + hash(i + 7) * 6, y = F + Math.floor(hash(i + 3) * N) * fh + 0.005; ctx.quad(x, y, z, x + 0.21, y, z + 0.03, x + 0.19, y, z + 0.33, x - 0.02, y, z + 0.3); }
  }
}
// gantry crane over the yard: two A-frame legs on rails, a box girder, trolley and hook
function gantry(ctx, p) {
  const S = p.span ?? 18, H = p.h ?? 9, L = p.len ?? 30, sx = S / 2;
  tex(ctx, STEEL, 2); mat(ctx, 0.6, 0.6);
  if (!C) { col(ctx, "oklch(0.32 0.02 50)"); for (const x of [-sx, sx]) { box(ctx, x - 0.08, 0, -L / 2, x + 0.08, 0.16, L / 2); if (ctx.lod <= 1) for (let z = -L / 2; z < L / 2; z += 1.2) box(ctx, x - 0.5, 0, z, x + 0.5, 0.06, z + 0.22); } }
  col(ctx, "oklch(0.6 0.1 75)");
  for (const x of [-sx, sx]) { box(ctx, x - 0.4, 0.25, -3.2, x + 0.4, 1.0, 3.2);
    if (C) { box(ctx, x - 0.3, 1, -2.9, x + 0.3, H, 2.9); continue; }
    col(ctx, "oklch(0.25 0.01 60)"); for (const z of [-2.6, 2.6]) cylX(ctx, 0.42, z, 0.4, x - 0.25, x + 0.25, 10);
    col(ctx, "oklch(0.6 0.1 75)"); strut(ctx, x, 1.0, -2.7, x, H, -0.5, 0.55); strut(ctx, x, 1.0, 2.7, x, H, 0.5, 0.55);
    if (ctx.lod <= 2) { strut(ctx, x, 1.4, -2.4, x, H * 0.55, 1.1, 0.18); strut(ctx, x, 1.4, 2.4, x, H * 0.55, -1.1, 0.18); box(ctx, x - 0.15, H * 0.55 - 0.1, -1.6, x + 0.15, H * 0.55 + 0.1, 1.6); } }
  if (C) return;
  col(ctx, "oklch(0.58 0.11 78)"); for (const z of [-0.9, 0.5]) box(ctx, -sx - 2, H, z, sx + 2, H + 1.3, z + 0.4);
  col(ctx, "oklch(0.4 0.04 60)"); box(ctx, -sx - 2, H + 1.3, -1.0, sx + 2, H + 1.38, 1.0);
  if (ctx.lod <= 1) { col(ctx, "oklch(0.62 0.12 80)"); rail(ctx, "x", 1.0, -sx - 2, sx + 2, H + 1.38, 0.9); for (let x = -sx; x < sx; x += 2) { col(ctx, "oklch(0.75 0.14 90)"); box(ctx, x, H + 0.4, -0.92, x + 1, H + 0.9, -0.91); col(ctx, "oklch(0.25 0.01 60)"); box(ctx, x + 1, H + 0.4, -0.92, x + 2, H + 0.9, -0.91); } }
  const tx = p.trolley ?? -3; col(ctx, "oklch(0.5 0.08 70)"); box(ctx, tx - 1.1, H + 1.38, -1.0, tx + 1.1, H + 2.3, 1.0);
  col(ctx, "oklch(0.55 0.1 75)"); box(ctx, sx - 3.2, H - 2.2, 0.9, sx - 1.2, H, 2.6); col(ctx, "oklch(0.25 0.02 210)", 0.7); box(ctx, sx - 3.25, H - 1.6, 1.1, sx - 1.15, H - 0.6, 2.4);
  col(ctx, "oklch(0.22 0.01 60)"); const hy = p.hang ?? 3.2; strut(ctx, tx - 0.1, H, 0, tx - 0.1, hy + 0.6, 0, 0.04); strut(ctx, tx + 0.1, H, 0, tx + 0.1, hy + 0.6, 0, 0.04);
  col(ctx, "oklch(0.55 0.12 70)"); box(ctx, tx - 0.35, hy, -0.25, tx + 0.35, hy + 0.7, 0.25); col(ctx, "oklch(0.3 0.02 60)"); box(ctx, tx - 0.06, hy - 0.6, -0.06, tx + 0.06, hy, 0.06); box(ctx, tx - 0.06, hy - 0.66, -0.06, tx + 0.35, hy - 0.54, 0.06);
}
// containers: [x, z, level, rot (0: long along z, door end at -z; 1: long along x), colour, open]
const CPAL = ["oklch(0.45 0.1 30)", "oklch(0.45 0.07 240)", "oklch(0.48 0.06 150)", "oklch(0.55 0.09 60)", "oklch(0.5 0.01 80)"];
function conts(ctx, p) {
  const L = 6.06, W = 2.44, Hc = 2.59;
  for (const [cx, cz, lv, rot, ci, open] of p.list ?? []) { const cy = lv * Hc;
    const bx = (x0, y0, z0, x1, y1, z1) => rot ? box(ctx, cx + z0, cy + y0, cz + x0, cx + z1, cy + y1, cz + x1) : box(ctx, cx + x0, cy + y0, cz + z0, cx + x1, cy + y1, cz + z1);
    tex(ctx, STEEL, 2); col(ctx, CPAL[ci % CPAL.length]); mat(ctx, 0.5, 0.6);
    if (!open) { bx(-W / 2, 0, -L / 2, W / 2, Hc, L / 2);
      if (fine(ctx)) { for (let z = -L / 2 + 0.2; z < L / 2 - 0.2; z += 0.3) { bx(-W / 2 - 0.03, 0.12, z, -W / 2, Hc - 0.12, z + 0.12); bx(W / 2, 0.12, z, W / 2 + 0.03, Hc - 0.12, z + 0.12); }
        col(ctx, "oklch(0.3 0.02 60)"); for (const x of [-0.8, -0.35, 0.35, 0.8]) bx(x - 0.025, 0.1, -L / 2 - 0.05, x + 0.025, Hc - 0.1, -L / 2); }
      continue; }
    const t = 0.06; bx(-W / 2, 0, -L / 2, W / 2, 0.15, L / 2); bx(-W / 2, Hc - 0.08, -L / 2, W / 2, Hc, L / 2);
    bx(-W / 2, 0, -L / 2, -W / 2 + t, Hc, L / 2); bx(W / 2 - t, 0, -L / 2, W / 2, Hc, L / 2); bx(-W / 2, 0, L / 2 - t, W / 2, Hc, L / 2);
    bx(-W / 2 - 0.1, 0.05, -L / 2, -W / 2 - 0.04, Hc - 0.05, -L / 2 + 1.2); bx(W / 2 + 0.04, 0.05, -L / 2, W / 2 + 0.1, Hc - 0.05, -L / 2 + 1.25); // doors swung back
    if (fine(ctx)) { for (let z = -L / 2 + 1.4; z < L / 2 - 0.2; z += 0.3) { bx(-W / 2 - 0.03, 0.12, z, -W / 2, Hc - 0.12, z + 0.12); bx(W / 2, 0.12, z, W / 2 + 0.03, Hc - 0.12, z + 0.12); }
      tex(ctx, WOOD, 1); col(ctx, "oklch(0.45 0.03 60)"); bx(-W / 2 + t, 0.15, -L / 2, W / 2 - t, 0.16, L / 2 - t); }
  }
  mat(ctx, 0, 0.9);
}
function chimney(ctx, p) {
  const H = p.h ?? 32, r0 = 2.1, r1 = 1.25;
  tex(ctx, BRICK, 2); col(ctx, "oklch(0.72 0.06 35)"); mat(ctx, 0, 0.95);
  box(ctx, -2.8, -0.3, -2.8, 2.8, 3.2, 2.8);
  if (C) { frustum(ctx, 0, 0, 3.2, r0, H, r1, 8); return; }
  if (ctx.lod <= 2) { col(ctx, "oklch(0.25 0.02 40)"); box(ctx, -0.6, 0, -2.85, 0.6, 1.4, -2.8); } // the flue hatch
  col(ctx, "oklch(0.72 0.06 35)"); ctx.smooth();
  const seg = ctx.lod <= 2 ? 18 : 10, rad = (y) => r0 + (r1 - r0) * (y - 3.2) / (H - 3.2);
  frustum(ctx, 0, 0, 3.2, r0, H - 4, rad(H - 4), seg, false);
  col(ctx, "oklch(0.6 0.12 28)"); frustum(ctx, 0, 0, H - 4, rad(H - 4), H - 2.6, rad(H - 2.6), seg, false);
  col(ctx, "oklch(0.78 0.02 80)"); frustum(ctx, 0, 0, H - 2.6, rad(H - 2.6), H - 1.3, rad(H - 1.3), seg, false);
  col(ctx, "oklch(0.2 0.01 40)"); frustum(ctx, 0, 0, H - 1.3, rad(H - 1.3), H, r1, seg, false);
  for (let i = 0; i < seg; i++) { const a = (i / seg) * 6.2832, b = ((i + 1) / seg) * 6.2832; ctx.quad(Math.cos(a) * r1, H, Math.sin(a) * r1, Math.cos(b) * r1, H, Math.sin(b) * r1, Math.cos(b) * (r1 - 0.3), H - 0.8, Math.sin(b) * (r1 - 0.3), Math.cos(a) * (r1 - 0.3), H - 0.8, Math.sin(a) * (r1 - 0.3)); }
  ctx.flat();
  if (ctx.lod <= 2) { tex(ctx, null); col(ctx, "oklch(0.25 0.01 60)"); mat(ctx, 0.6, 0.6);
    for (let y = 6; y < H - 4; y += 4) frustum(ctx, 0, 0, y, rad(y) + 0.04, y + 0.15, rad(y + 0.15) + 0.04, seg, false);
    for (let y = 3.6; y < H - 1; y += 0.4) box(ctx, -0.25, y, -rad(y) - 0.22, 0.25, y + 0.04, -rad(y) - 0.18); }
}
function tanks(ctx, p) {
  tex(ctx, RUST, 2); mat(ctx, 0.5, 0.65);
  for (const [x, z, r, h, c] of [[0, 0, 2.6, 7.5, "oklch(0.62 0.05 60)"], [6.4, 0.6, 2.2, 6, "oklch(0.55 0.04 140)"]]) {
    col(ctx, "oklch(0.55 0.01 80)"); box(ctx, x - r - 0.3, -0.2, z - r - 0.3, x + r + 0.3, 0.35, z + r + 0.3);
    col(ctx, c); if (!C) ctx.smooth(); frustum(ctx, x, z, 0.35, r, h, r, C ? 8 : 18, false); frustum(ctx, x, z, h, r, h + 0.8, 0.3, C ? 8 : 18); if (!C) ctx.flat();
    if (fine(ctx)) { col(ctx, "oklch(0.3 0.02 50)"); for (const s of [-0.25, 0.25]) box(ctx, x + s - 0.03, 0.35, z - r - 0.3, x + s + 0.03, h + 0.9, z - r - 0.25); for (let y = 0.7; y < h + 0.8; y += 0.32) box(ctx, x - 0.25, y, z - r - 0.29, x + 0.25, y + 0.035, z - r - 0.26); } }
  col(ctx, "oklch(0.5 0.04 50)"); cylZ(ctx, -4.5, 1.5, 1.3, -4, 4, C ? 8 : 14); col(ctx, "oklch(0.4 0.02 60)"); for (const z of [-2.8, 2.8]) box(ctx, -5.6, 0, z - 0.25, -3.4, 0.8, z + 0.25);
  if (!C) { col(ctx, "oklch(0.35 0.03 50)"); strut(ctx, 0, 1.2, -2.7, 0, 1.2, -4, 0.3); strut(ctx, 0, 1.2, -4, 6.4, 1.2, -4, 0.3); strut(ctx, 6.4, 1.2, -4, 6.4, 1.2, -1.7, 0.3); strut(ctx, -3.3, 1.5, 0, -2.6, 1.5, 0, 0.3); }
  mat(ctx, 0, 0.9);
}
function dock(ctx, p) {
  const l = p.l ?? 11, d = p.d ?? 3.5, h = 1.2, hl = l / 2;
  tex(ctx, CONCW, 2); col(ctx, "oklch(0.68 0.01 80)"); box(ctx, -hl, -0.2, 0, hl, h, d);
  col(ctx, "oklch(0.62 0.01 80)"); flight(ctx, -hl - 1.5, -hl, 0.4, 1, 0, 6, h / 6, 0.25 * 0 + 0.001, true);
  for (let i = 0; i < 6; i++) box(ctx, -hl - 0.28 * (6 - i), 0, 0.3, -hl - 0.28 * (5 - i), (h / 6) * (i + 1), 1.6);
  if (C) return;
  tex(ctx, STEEL, 1); col(ctx, "oklch(0.45 0.08 70)"); mat(ctx, 0.6, 0.5); box(ctx, -hl, h - 0.08, -0.06, hl, h + 0.01, 0.02);
  col(ctx, "oklch(0.18 0.01 60)"); mat(ctx, 0, 0.9); for (let x = -hl + 1.5; x < hl; x += 3) box(ctx, x - 0.25, 0.3, -0.18, x + 0.25, 0.95, 0);
  if (ctx.lod <= 1) { col(ctx, "oklch(0.8 0.14 90)"); for (let x = -hl; x < hl; x += 0.6) box(ctx, x, h - 0.25, -0.005, x + 0.3, h - 0.1, 0); }
}
function yardE(ctx, p) { // the factory's broken concrete fence, the yard slabs, weeds, the barrier on the road
  if (!C) { tex(ctx, CONCF, 2); mat(ctx, 0, 0.95);
    for (const [x0, z0, x1, z1, c] of [[-26, -8, 30, 8, 0.6], [-6, -34, 12, -8, 0.64], [-8, 8, 10, 30, 0.62], [12, -30, 30, -8, 0.66]]) { col(ctx, `oklch(${c} 0.01 80)`); patch(ctx, x0, z0, x1, z1, 0.03); }
    tex(ctx, null); col(ctx, "oklch(0.3 0.01 60)", 0.6); for (let i = 0; i < 9; i++) { const x = -20 + hash(i * 3) * 45, z = -6 + hash(i * 7) * 12, s = 0.6 + hash(i) * 1.5; ctx.quad(x - s, 0.035, z - s * 0.6, x - s, 0.035, z + s * 0.5, x + s, 0.035, z + s * 0.7, x + s * 0.8, 0.035, z - s * 0.5); }
    weeds(ctx, 90, 34, 34, (x, z) => Math.abs(z) < 3.5);
  }
  // ПО-2 concrete panel fence on the north and south edges, gaps where panels fell
  tex(ctx, CONCW, 2); col(ctx, "oklch(0.7 0.015 80)"); mat(ctx, 0, 0.95);
  const runs = [["x", -36, -24, 30], ["x", 36, -20, 18], ["z", 37, -26, -6], ["z", 37, 6, 14]];
  for (const [ax, c, a0, a1] of runs) for (let a = a0, i = 0; a < a1; a += 4, i++) { if (hash(a * 1.3 + c) < 0.14) continue;
    const lean = !C && hash(a + c * 2) < 0.1; if (lean) continue;
    if (ax === "x") box(ctx, a, 0, c - 0.08, a + 3.9, 2.4, c + 0.08); else box(ctx, c - 0.08, 0, a, c + 0.08, 2.4, a + 3.9);
    if (fine(ctx)) { col(ctx, "oklch(0.62 0.015 80)"); for (let y = 0.4; y < 2.3; y += 0.5) ax === "x" ? box(ctx, a + 0.2, y, c - 0.11, a + 3.7, y + 0.12, c + 0.11) : box(ctx, c - 0.11, y, a + 0.2, c + 0.11, y + 0.12, a + 3.7); col(ctx, "oklch(0.7 0.015 80)"); } }
  if (C) return;
  // the barrier at the west road gate, raised and stuck
  tex(ctx, null); col(ctx, "oklch(0.4 0.01 60)"); box(ctx, -37.3, 0, -4.4, -36.7, 1.1, -3.8);
  for (let i = 0; i < 8; i++) { col(ctx, i % 2 ? "oklch(0.9 0.01 90)" : "oklch(0.5 0.17 27)"); strut(ctx, -37, 1.0 + i * 0.47, -4.1, -37, 1.0 + (i + 1) * 0.47, -4.1 + 0.18, 0.1); }
  col(ctx, "oklch(0.5 0.17 27)"); box(ctx, -37.2, 0, 3.8, -36.8, 1.1, 4.4);
}

// ───────────────────────── WEST: GAS STATION & GARAGES ─────────────────────────
function fuel(ctx, p) {
  mat(ctx, 0, 0.95);
  tex(ctx, CONCF, 2); col(ctx, "oklch(0.6 0.01 80)"); box(ctx, -9, -0.3, -7, 9, 0.06, 14);
  // canopy on four columns, faded blue fascia
  tex(ctx, CONCW, 2); col(ctx, "oklch(0.75 0.01 80)");
  for (const x of [-5.2, 5.2]) for (const z of [-2.6, 2.6]) box(ctx, x - 0.18, 0.06, z - 0.18, x + 0.18, 4.6, z + 0.18);
  if (!C) { box(ctx, -7, 4.6, -4.5, 7, 4.8, 4.5); col(ctx, "oklch(0.62 0.06 240)"); box(ctx, -7.05, 4.8, -4.55, 7.05, 5.25, 4.55); col(ctx, "oklch(0.85 0.02 90)"); box(ctx, -7.06, 5.25, -4.56, 7.06, 5.45, 4.56);
    tex(ctx, null); col(ctx, "oklch(0.25 0.01 60)", 0.5); ctx.quad(-7.07, 4.8, -4.57, -2, 4.8, -4.57, -3, 5.45, -4.57, -7.07, 5.45, -4.57);
    if (ctx.lod <= 1) { col(ctx, "oklch(0.62 0.06 240)"); ctx.quad(4, 4.8, -4.56, 6, 4.8, -4.56, 6.1, 3.7, -4.3, 4.2, 3.6, -4.35); // a fascia panel hanging loose
      col(ctx, "oklch(0.92 0.01 90)"); for (const x of [-3, 0, 3]) box(ctx, x - 0.4, 4.58, -0.3, x + 0.4, 4.6, 0.3); } }
  // pump islands and old Soviet pumps
  for (const x of [-2.4, 2.4]) { tex(ctx, CONCW, 1); col(ctx, "oklch(0.7 0.01 80)"); box(ctx, x - 0.6, 0.06, -3.4, x + 0.6, 0.24, 3.4);
    if (mid(ctx)) { col(ctx, "oklch(0.8 0.14 90)"); for (const z of [-3.4, 3.4]) box(ctx, x - 0.62, 0.06, z - 0.04, x + 0.62, 0.25, z + 0.04); }
    for (const z of [-1.5, 1.5]) { tex(ctx, RUST, 1); col(ctx, x < 0 ? "oklch(0.62 0.09 70)" : "oklch(0.55 0.08 30)"); mat(ctx, 0.3, 0.7);
      box(ctx, x - 0.38, 0.24, z - 0.3, x + 0.38, 1.75, z + 0.3);
      if (mid(ctx)) { col(ctx, "oklch(0.85 0.02 90)"); box(ctx, x - 0.42, 1.75, z - 0.34, x + 0.42, 1.95, z + 0.34); tex(ctx, null);
        col(ctx, "oklch(0.25 0.01 60)"); for (const s of [-1, 1]) { box(ctx, x + s * 0.39 - 0.01, 1.1, z - 0.22, x + s * 0.39 + 0.01, 1.55, z + 0.22); }
        col(ctx, "oklch(0.15 0.01 60)"); strut(ctx, x + 0.38, 1.3, z, x + 0.7, 0.5, z + 0.2, 0.05); strut(ctx, x + 0.7, 0.5, z + 0.2, x + 0.45, 0.24, z + 0.5, 0.05); }
      mat(ctx, 0, 0.95); } }
  // the shop: z 6..13, x -5..5
  const T = 0.25, F = 0.2, Hs = 3.4;
  tex(ctx, CONCF, 2); col(ctx, "oklch(0.55 0.02 60)"); box(ctx, -5.15, -0.3, 5.85, 5.15, F, 13.15);
  const fr = [{ a0: -0.6, a1: 0.6, y0: -1, y1: 2.3 }, { a0: -4.3, a1: -1.2, y0: 0.9, y1: 2.6, win: true }, { a0: 1.2, a1: 4.3, y0: 0.9, y1: 2.6, win: true }];
  tex(ctx, CONCW, 1); col(ctx, "oklch(0.82 0.03 230)");
  wall(ctx, "x", 6, -5 - T / 2, 5 + T / 2, 0, Hs, fr, T);
  wall(ctx, "x", 13, -5 - T / 2, 5 + T / 2, 0, Hs, [{ a0: 3, a1: 4.1, y0: -1, y1: 2.2 }, { a0: -3, a1: -1.8, y0: 1.5, y1: 2.3, win: true }], T);
  wall(ctx, "z", -5, 6 + T / 2, 13 - T / 2, 0, Hs, [{ a0: 7.4, a1: 8.8, y0: 1, y1: 2.3, win: true }], T);
  wall(ctx, "z", 5, 6 + T / 2, 13 - T / 2, 0, Hs, [{ a0: 11, a1: 12, y0: 1.4, y1: 2.3, win: true }], T);
  col(ctx, "oklch(0.75 0.04 90)"); wall(ctx, "x", 10.1, -5, 5, F, Hs, [{ a0: -3.6, a1: -2.6, y0: 0, y1: 2.2 + F }], 0.15);
  col(ctx, "oklch(0.6 0.01 80)"); box(ctx, -5.4, Hs, 5.6, 5.4, Hs + 0.3, 13.4);
  tex(ctx, WOOD, 1); col(ctx, "oklch(0.5 0.05 50)"); box(ctx, 3.9, F, 6.5, 4.8, F + 1.0, 9.4); // counter
  if (mid(ctx)) { box(ctx, -4.85, F, 10.4, -4.4, F + 1.9, 12.8); col(ctx, "oklch(0.45 0.04 50)"); for (const y of [0.6, 1.2, 1.8]) box(ctx, -4.85, F + y, 6.4, -4.35, F + y + 0.04, 9.5); box(ctx, -4.85, F, 6.4, -4.35, F + 0.04, 9.5);
    tex(ctx, null); col(ctx, "oklch(0.55 0.08 140)"); for (let i = 0; i < 8; i++) { const z = 6.6 + hash(i) * 2.6, y = F + [0.6, 1.2, 0.04][i % 3] + 0.04; box(ctx, -4.75, y, z, -4.5, y + 0.22, z + 0.12); }
    col(ctx, "oklch(0.75 0.06 240)"); box(ctx, -5.3, Hs + 0.3, 5.75, 5.3, Hs + 1.0, 5.85); }
  // АЗС sign pylon at the road
  if (!C) { tex(ctx, STEEL, 2); col(ctx, "oklch(0.4 0.02 60)"); mat(ctx, 0.5, 0.6); box(ctx, -8.2, 0, -6.2, -7.9, 5.2, -5.9); col(ctx, "oklch(0.55 0.08 240)"); box(ctx, -9.1, 3.6, -6.12, -7.0, 5.6, -5.98); }
}
function garages(ctx, p) {
  const n = p.n ?? 8, cw = 3.6, d = 6.5, h = 2.7, W = n * cw, x0 = -W / 2, T = 0.25, hd = d / 2, open = new Set(p.open ?? [1, 4, 6]), F = 0.08;
  mat(ctx, 0, 0.95);
  tex(ctx, CONCF, 2); col(ctx, "oklch(0.58 0.01 80)"); box(ctx, x0 - 0.2, -0.3, -hd - 1.4, x0 + W + 0.2, F, hd + 0.2);
  tex(ctx, BRICK, 1); col(ctx, "oklch(0.72 0.06 35)");
  box(ctx, x0 - T / 2, 0, hd - T / 2, x0 + W + T / 2, h, hd + T / 2);
  for (let i = 0; i <= n; i++) box(ctx, x0 + i * cw - T / 2, 0, -hd - T / 2, x0 + i * cw + T / 2, h, hd - T / 2);
  for (let i = 0; i < n; i++) { const a = x0 + i * cw + T / 2, b = x0 + (i + 1) * cw - T / 2;
    tex(ctx, BRICK, 1); col(ctx, "oklch(0.72 0.06 35)"); box(ctx, a, 2.25, -hd - T / 2, b, h, -hd + T / 2);
    if (!open.has(i)) { tex(ctx, CORR, 1); col(ctx, CPAL[(i * 3) % 5]); mat(ctx, 0.4, 0.6); box(ctx, a, F, -hd - 0.02, b, 2.25, -hd + 0.06);
      if (fine(ctx)) { col(ctx, "oklch(0.35 0.02 60)"); for (let y = 0.3; y < 2.2; y += 0.25) box(ctx, a + 0.05, y, -hd - 0.05, b - 0.05, y + 0.04, -hd - 0.02); col(ctx, "oklch(0.25 0.01 60)"); box(ctx, (a + b) / 2 - 0.15, 0.3, -hd - 0.08, (a + b) / 2 + 0.15, 0.4, -hd - 0.02); }
      mat(ctx, 0, 0.95);
    } else if (!C) { tex(ctx, CORR, 1); col(ctx, CPAL[(i * 3) % 5]); mat(ctx, 0.4, 0.6); cylX(ctx, 2.05, -hd + 0.4, 0.2, a, b, 8); mat(ctx, 0, 0.95);
      if (ctx.lod <= 2) { tex(ctx, null); col(ctx, "oklch(0.18 0.01 60)"); const tx = i === 6 ? a + 0.5 : b - 0.5; for (let k = 0; k < 3; k++) { cylY(ctx, tx, -hd + 0.9, 0.34, F + k * 0.22, F + k * 0.22 + 0.2, 10); }
        col(ctx, "oklch(0.2 0.01 60)", 0.6); ctx.quad(a + 0.5, F + 0.01, -1.5, b - 0.5, F + 0.01, -1.4, b - 0.7, F + 0.01, 0.6, a + 0.6, F + 0.01, 0.5); } }
  }
  // flat roof of tar, a slight overhang, rusted gutter
  tex(ctx, CONCW, 2); col(ctx, "oklch(0.32 0.01 60)"); box(ctx, x0 - 0.35, h, -hd - 0.55, x0 + W + 0.35, h + 0.22, hd + 0.35);
  if (mid(ctx)) { tex(ctx, RUST, 1); col(ctx, "oklch(0.45 0.06 45)"); mat(ctx, 0.5, 0.6); box(ctx, x0 - 0.35, h - 0.08, -hd - 0.7, x0 + W + 0.35, h + 0.05, -hd - 0.55);
    tex(ctx, null); col(ctx, "oklch(0.5 0.1 130)"); for (let i = 0; i < 9; i++) { const x = x0 + hash(i * 3.3) * W, z = -hd + hash(i * 1.9) * d; box(ctx, x - 0.3, h + 0.22, z - 0.25, x + 0.3, h + 0.3, z + 0.25); } }
  if (!C) weeds(ctx, 30, W / 2, 1.2);
}
function tanker(ctx, p) { // a burnt-out fuel truck, the tank split along one seam
  if (C) { box(ctx, -1.3, 0, -5.8, 1.3, 3.4, 4.4); return; }
  tex(ctx, STEEL, 2); mat(ctx, 0.4, 0.7);
  col(ctx, "oklch(0.25 0.01 60)"); box(ctx, -0.55, 0.55, -5, 0.55, 0.85, 4.3);
  for (const [z, fl] of [[-4.5, 1], [1.4, 0], [2.8, 1]]) for (const s of [-1, 1]) { col(ctx, "oklch(0.16 0.01 60)"); cylX(ctx, fl && s > 0 ? 0.42 : 0.5, z, 0.5, s > 0 ? 0.8 : -1.15, s > 0 ? 1.15 : -0.8, 10); }
  col(ctx, "oklch(0.35 0.03 50)"); box(ctx, -1.2, 0.85, -5.0, 1.2, 2.9, -3.0); box(ctx, -1.1, 0.85, -6.0, 1.1, 1.8, -5.0);
  col(ctx, "oklch(0.12 0.01 60)"); box(ctx, -1.05, 1.9, -5.02, 1.05, 2.7, -4.98); box(ctx, -1.21, 1.9, -4.6, 1.21, 2.6, -3.5);
  tex(ctx, RUST, 2); col(ctx, "oklch(0.55 0.07 50)"); mat(ctx, 0.5, 0.65); cylZ(ctx, 0, 2.05, 1.15, -2.6, 4.3, 16);
  if (ctx.lod <= 1) { col(ctx, "oklch(0.3 0.02 50)"); for (const z of [-2.3, 0.8, 4.0]) cylZ(ctx, 0, 2.05, 1.18, z, z + 0.08, 16, false); box(ctx, -0.3, 3.2, -0.5, 0.3, 3.35, 0.5); box(ctx, -0.6, 3.15, -2.4, 0.6, 3.2, 4.2); }
}

// ───────────────────────── SOUTH: QUARANTINE CAMP ─────────────────────────
function tent(ctx, p) { // a УСБ medical tent: walls 1.7, ridge 3, doorways at both ends, plank floor, cots
  const l = p.l ?? 9, w = p.w ?? 6, hw = w / 2, hl = l / 2, wh = 1.7, rh = 3.1, dw = 0.75, dh = 2.1;
  mat(ctx, 0, 1);
  tex(ctx, WOOD, 1); col(ctx, "oklch(0.55 0.03 70)"); box(ctx, -hw, 0, -hl, hw, 0.1, hl);
  tex(ctx, null); col(ctx, p.tint ?? "oklch(0.47 0.045 120)");
  for (const s of [-1, 1]) box(ctx, s * hw - 0.04, 0, -hl, s * hw + 0.04, wh, hl);
  for (const s of [-1, 1]) { const z = s * hl; box(ctx, -hw, 0, z - 0.04, -dw, wh, z + 0.04); box(ctx, dw, 0, z - 0.04, hw, wh, z + 0.04); }
  if (C) return;
  const yAt = (x) => rh - (rh - wh) * Math.abs(x) / hw, t = 0.04;
  for (const s of [-1, 1]) { const xa = s * (hw + 0.25), ya = wh - 0.25 * (rh - wh) / hw;
    ctx.quad(xa, ya + t, -hl - 0.15, 0, rh + t, -hl - 0.15, 0, rh + t, hl + 0.15, xa, ya + t, hl + 0.15); ctx.quad(xa, ya - t, -hl - 0.15, xa, ya - t, hl + 0.15, 0, rh - t, hl + 0.15, 0, rh - t, -hl - 0.15); }
  for (const s of [-1, 1]) { const z = s * hl; // gables with the doorway notch
    ctx.quad(-hw, wh, z, -dw, wh, z, -dw, yAt(dw), z, -hw, wh, z); ctx.tri(-hw, wh, z, -dw, yAt(dw), z, -dw, wh, z);
    ctx.tri(dw, wh, z, hw, wh, z, dw, yAt(dw), z);
    ctx.quad(-dw, dh, z, dw, dh, z, dw, yAt(dw), z, -dw, yAt(dw), z); ctx.tri(-dw, yAt(dw), z, dw, yAt(dw), z, 0, rh, z); }
  if (ctx.lod <= 2) { col(ctx, "oklch(0.42 0.04 120)"); for (const s of [-1, 1]) cylX(ctx, dh + 0.1, s * (hl + 0.08), 0.12, -dw - 0.1, dw + 0.1, 8); // rolled flaps
    col(ctx, "oklch(0.92 0.01 90)"); box(ctx, -0.45, 2.25, -hl - 0.07, 0.45, 2.75, -hl - 0.05); col(ctx, "oklch(0.5 0.19 27)"); box(ctx, -0.07, 2.3, -hl - 0.09, 0.07, 2.7, -hl - 0.07); box(ctx, -0.2, 2.43, -hl - 0.09, 0.2, 2.57, -hl - 0.07);
    col(ctx, "oklch(0.75 0.02 200)", 0.5); for (const s of [-1, 1]) for (let z = -hl + 1.5; z < hl - 1; z += 2.5) box(ctx, s * hw - 0.05, 0.9, z, s * hw + 0.05, 1.4, z + 0.8); }
  if (mid(ctx)) { // cots along both walls, a pole down the middle
    const z1 = p.cotsTo ?? hl - 2.6;
    for (const s of [-1, 1]) for (let z = -hl + 1.0; z + 0.75 < z1; z += 1.5) { const xa = s > 0 ? hw - 2.0 : -hw + 0.1, xb = xa + 1.9;
      col(ctx, "oklch(0.35 0.02 120)"); mat(ctx, 0.4, 0.6); for (const xx of [xa, xb - 0.04]) for (const zz of [z, z + 0.71]) box(ctx, xx, 0.1, zz, xx + 0.04, 0.48, zz + 0.04);
      mat(ctx, 0, 1); col(ctx, hash(z * s) > 0.6 ? "oklch(0.62 0.03 110)" : "oklch(0.5 0.04 120)"); box(ctx, xa, 0.44, z, xb, 0.5, z + 0.75);
      if (hash(z + s * 3) > 0.5) { col(ctx, "oklch(0.72 0.02 90)"); box(ctx, s > 0 ? xb - 0.5 : xa + 0.05, 0.5, z + 0.1, s > 0 ? xb - 0.05 : xa + 0.5, 0.6, z + 0.65); } }
    col(ctx, "oklch(0.35 0.02 60)"); for (const z of [-hl + 0.3, 0, hl - 0.3]) box(ctx, -0.04, 0.1, z - 0.04, 0.04, rh - 0.05, z + 0.04);
  }
}
function hosp(ctx, p) { // four portable cabins side by side, raised on blocks, doors in the outer two, connecting doorways
  const n = 4, cw = 2.45, D = 7.4, Hh = 2.7, FL = 0.45, W = n * cw, hw = W / 2, hd = D / 2, t = 0.12;
  mat(ctx, 0.2, 0.75);
  tex(ctx, CONCW, 2); col(ctx, "oklch(0.55 0.01 80)"); for (let i = 0; i < n; i++) for (const z of [-hd + 0.4, hd - 0.4]) for (const s of [0.3, cw - 0.3]) box(ctx, -hw + i * cw + s - 0.25, 0, z - 0.25, -hw + i * cw + s + 0.25, FL - 0.1, z + 0.25);
  tex(ctx, STEEL, 2); col(ctx, "oklch(0.6 0.01 80)"); box(ctx, -hw, FL - 0.12, -hd, hw, FL, hd);
  const doorsX = [-hw + cw / 2, hw - cw / 2], fo = [], bo = [];
  for (let i = 0; i < n; i++) { const c = -hw + i * cw + cw / 2; if (doorsX.includes(c)) fo.push({ a0: c - 0.5, a1: c + 0.5, y0: -1, y1: FL + 2.05 }); else fo.push({ a0: c - 0.55, a1: c + 0.55, y0: FL + 1.0, y1: FL + 1.9, win: true }); bo.push({ a0: c - 0.55, a1: c + 0.55, y0: FL + 1.0, y1: FL + 1.9, win: true }); }
  col(ctx, "oklch(0.82 0.012 100)");
  wall(ctx, "x", -hd, -hw, hw, FL, FL + Hh, fo, t); wall(ctx, "x", hd, -hw, hw, FL, FL + Hh, bo, t);
  wall(ctx, "z", -hw, -hd + t / 2, hd - t / 2, FL, FL + Hh, [], t); wall(ctx, "z", hw, -hd + t / 2, hd - t / 2, FL, FL + Hh, [], t);
  col(ctx, "oklch(0.78 0.012 100)"); for (let i = 1; i < n; i++) wall(ctx, "z", -hw + i * cw, -hd + t / 2, hd - t / 2, FL, FL + Hh, [{ a0: -0.5, a1: 0.5, y0: 0, y1: FL + 2.05 }], 0.1);
  col(ctx, "oklch(0.7 0.01 100)"); box(ctx, -hw - 0.05, FL + Hh, -hd - 0.05, hw + 0.05, FL + Hh + 0.15, hd + 0.05);
  tex(ctx, CONCW, 2); col(ctx, "oklch(0.6 0.01 80)"); for (const x of doorsX) flight(ctx, x - 0.7, x + 0.7, -hd - 0.84, 1, 0, 3, 0.15, 0.28, true);
  if (C) return;
  tex(ctx, STEEL, 1); col(ctx, "oklch(0.45 0.02 100)"); // cabin corner posts and roof rails: four cabins, not one box
  for (let i = 0; i <= n; i++) for (const z of [-hd, hd]) box(ctx, -hw + i * cw - 0.08, FL - 0.1, z - 0.08, -hw + i * cw + 0.08, FL + Hh + 0.2, z + 0.08);
  for (let i = 0; i < n; i++) for (const z of [-hd, hd]) box(ctx, -hw + i * cw, FL + Hh, z - 0.09, -hw + (i + 1) * cw, FL + Hh + 0.2, z + 0.09);
  tex(ctx, null); col(ctx, "oklch(0.95 0.005 90)"); box(ctx, -0.55, FL + 1.1, -hd - t / 2 - 0.03, 0.55, FL + 2.2, -hd - t / 2);
  col(ctx, "oklch(0.5 0.19 27)"); box(ctx, -0.12, FL + 1.25, -hd - t / 2 - 0.05, 0.12, FL + 2.05, -hd - t / 2 - 0.03); box(ctx, -0.4, FL + 1.53, -hd - t / 2 - 0.05, 0.4, FL + 1.77, -hd - t / 2 - 0.03);
  col(ctx, "oklch(0.3 0.03 60)", 0.45); for (let i = 0; i < n; i++) { const x = -hw + i * cw + 0.3; ctx.quad(x, FL, -hd - t / 2 - 0.01, x + 0.5, FL, -hd - t / 2 - 0.01, x + 0.3, FL + Hh * 0.8, -hd - t / 2 - 0.01, x + 0.15, FL + Hh * 0.8, -hd - t / 2 - 0.01); }
  if (mid(ctx)) { // beds along the side walls of the middle cabins, a screen
    for (const i of [1, 2]) { const xa = -hw + i * cw + t / 2 + 0.05; for (const z of [-hd + 0.4, hd - 2.4]) {
      col(ctx, "oklch(0.7 0.01 220)"); mat(ctx, 0.6, 0.4); box(ctx, xa, FL, z, xa + 0.85, FL + 0.5, z + 2.0); box(ctx, xa, FL + 0.5, z + 1.9, xa + 0.85, FL + 1.0, z + 2.0);
      mat(ctx, 0, 1); col(ctx, "oklch(0.78 0.02 90)"); box(ctx, xa + 0.05, FL + 0.5, z + 0.05, xa + 0.8, FL + 0.62, z + 1.9); } }
    col(ctx, "oklch(0.75 0.03 150)"); box(ctx, hw - cw + 0.3, FL, -0.2, hw - cw + 0.33, FL + 1.7, 1.6);
  }
}
function decon(ctx, p) { // a yellow rubber tunnel on arches, a shower frame inside, both ends open
  const l = p.l ?? 7, r = 1.6, wh = 0.9, hl = l / 2;
  tex(ctx, CONCF, 2); col(ctx, "oklch(0.5 0.01 80)"); box(ctx, -r - 0.2, 0, -hl - 0.6, r + 0.2, 0.08, hl + 0.6);
  col(ctx, "oklch(0.62 0.11 75)"); mat(ctx, 0, 0.8); for (const s of [-1, 1]) box(ctx, s * r - 0.04, 0, -hl, s * r + 0.04, wh, hl);
  if (C) return;
  const seg = 10; for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI, b = ((i + 1) / seg) * Math.PI;
    ctx.quad(Math.cos(a) * r, wh + Math.sin(a) * r, -hl, Math.cos(b) * r, wh + Math.sin(b) * r, -hl, Math.cos(b) * r, wh + Math.sin(b) * r, hl, Math.cos(a) * r, wh + Math.sin(a) * r, hl); }
  if (mid(ctx)) { col(ctx, "oklch(0.5 0.1 70)"); for (let z = -hl; z <= hl; z += hl / 2) for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI, b = ((i + 1) / seg) * Math.PI; strut(ctx, Math.cos(a) * (r + 0.05), wh + Math.sin(a) * (r + 0.05), z, Math.cos(b) * (r + 0.05), wh + Math.sin(b) * (r + 0.05), z, 0.08); }
    tex(ctx, STEEL, 1); col(ctx, "oklch(0.55 0.02 220)"); mat(ctx, 0.7, 0.4); for (const s of [-1, 1]) box(ctx, s * 1.1 - 0.03, 0.08, -0.03, s * 1.1 + 0.03, 2.2, 0.03); box(ctx, -1.1, 2.17, -0.03, 1.1, 2.23, 0.03);
    for (const x of [-0.6, 0, 0.6]) box(ctx, x - 0.08, 2.05, -0.08, x + 0.08, 2.17, 0.08);
    col(ctx, "oklch(0.3 0.01 60)"); box(ctx, -0.6, 0.08, -1.2, 0.6, 0.1, 1.2); tex(ctx, null); col(ctx, "oklch(0.2 0.02 220)", 0.6); mat(ctx, 0, 0.1); ctx.quad(-1.3, 0.085, -2.5, 1.2, 0.085, -2.2, 1.4, 0.085, 2.6, -1.2, 0.085, 2.4); }
}
function tower(ctx, p) { // timber watchtower: platform at 5 m, sandbagged rail, roof, a straight stair down the +z side
  const H = p.h ?? 5, s = 1.6, n = 25, r = H / n, u = 0.28;
  tex(ctx, WOOD, 2); col(ctx, "oklch(0.5 0.03 70)"); mat(ctx, 0, 0.95);
  for (const x of [-1.4, 1.4]) for (const z of [-1.4, 1.4]) { if (C) box(ctx, x - 0.12, 0, z - 0.12, x + 0.12, H, z + 0.12); else strut(ctx, x * 1.1, 0, z * 1.1, x, H, z, 0.22); }
  slab(ctx, -s, -s, s, s, H - 0.15, H, [-0.5, s - 0.3, 0.5, s]);
  col(ctx, "oklch(0.47 0.03 70)"); flight(ctx, -0.5, 0.5, s + n * u - 0.3, -1, 0, n, r, u);
  col(ctx, "oklch(0.42 0.04 100)"); // sandbag parapet with the stair gap
  box(ctx, -s, H, -s, s, H + 1.0, -s + 0.35); box(ctx, -s, H, -s + 0.35, -s + 0.35, H + 1.0, s); box(ctx, s - 0.35, H, -s + 0.35, s, H + 1.0, s); box(ctx, -s + 0.35, H, s - 0.35, -0.6, H + 1.0, s); box(ctx, 0.6, H, s - 0.35, s - 0.35, H + 1.0, s);
  if (C) { strut(ctx, -0.55, 0.5, s + n * u - 0.3, -0.55, H + 0.5, s - 0.3, 0.9); strut(ctx, 0.55, 0.5, s + n * u - 0.3, 0.55, H + 0.5, s - 0.3, 0.9); return; }
  tex(ctx, WOOD, 2); col(ctx, "oklch(0.45 0.03 70)"); for (const x of [-s + 0.1, s - 0.1]) for (const z of [-s + 0.1, s - 0.1]) box(ctx, x - 0.07, H + 1.0, z - 0.07, x + 0.07, H + 2.4, z + 0.07);
  tex(ctx, CORR, 2); col(ctx, "oklch(0.45 0.04 120)"); mat(ctx, 0.4, 0.6); ctx.quad(-s - 0.4, H + 2.35, -s - 0.4, s + 0.4, H + 2.35, -s - 0.4, s + 0.4, H + 2.6, s + 0.4, -s - 0.4, H + 2.6, s + 0.4); ctx.quad(-s - 0.4, H + 2.3, -s - 0.4, -s - 0.4, H + 2.55, s + 0.4, s + 0.4, H + 2.55, s + 0.4, s + 0.4, H + 2.3, -s - 0.4);
  mat(ctx, 0, 0.95); tex(ctx, WOOD, 1); col(ctx, "oklch(0.45 0.03 70)");
  for (const x of [-0.55, 0.55]) strut(ctx, x, 1.0, s + n * u - 0.3, x, H + 1.0, s - 0.3, 0.06);
  if (ctx.lod <= 2) { for (const [a, b] of [[[-1.4, 1.4], [1.4, 1.4]], [[-1.4, -1.4], [1.4, -1.4]], [[-1.4, -1.4], [-1.4, 1.4]], [[1.4, -1.4], [1.4, 1.4]]]) { strut(ctx, a[0] * 1.07, 0.3, a[1] * 1.07, b[0], H * 0.55, b[1], 0.1); strut(ctx, b[0] * 1.07, 0.3, b[1] * 1.07, a[0], H * 0.55, a[1], 0.1); }
    tex(ctx, null); col(ctx, "oklch(0.3 0.02 60)"); mat(ctx, 0.6, 0.5); cylZ(ctx, 0, H + 1.25, 0.22, -s - 0.3, -s + 0.1, 10); col(ctx, "oklch(0.85 0.04 90)"); cylZ(ctx, 0, H + 1.25, 0.18, -s - 0.32, -s - 0.3, 10); }
  if (ctx.lod <= 1) { tex(ctx, null); col(ctx, "oklch(0.42 0.04 100)"); for (let i = 0; i < 10; i++) blob(ctx, -s + 0.3 + i * 0.32, H + 1.06, -s + 0.17, 0.2, 0.08, 0.14, 6, 3); }
}
function truck(ctx, p) { // Урал with a canvas cover
  if (C) { box(ctx, -1.25, 0, -4.4, 1.25, 3.0, 3.9); return; }
  tex(ctx, STEEL, 2); mat(ctx, 0.3, 0.75);
  col(ctx, "oklch(0.2 0.01 60)"); box(ctx, -0.55, 0.7, -4.0, 0.55, 1.0, 3.8);
  for (const z of [-3.0, 1.4, 2.9]) for (const s of [-1, 1]) cylX(ctx, 0.62, z, 0.6, s > 0 ? 0.75 : -1.2, s > 0 ? 1.2 : -0.75, 12);
  col(ctx, p.tint ?? "oklch(0.42 0.05 125)"); box(ctx, -1.0, 1.0, -4.35, 1.0, 1.95, -3.0); box(ctx, -1.2, 1.0, -3.0, 1.2, 2.75, -1.4);
  box(ctx, -1.25, 1.2, -1.2, 1.25, 1.8, 3.9);
  col(ctx, "oklch(0.15 0.01 220)", 0.85); box(ctx, -1.05, 2.0, -3.02, 1.05, 2.6, -2.98);
  col(ctx, p.canvas ?? "oklch(0.45 0.04 110)"); mat(ctx, 0, 1); box(ctx, -1.22, 1.8, -1.2, -1.18, 2.6, 3.9); box(ctx, 1.18, 1.8, -1.2, 1.22, 2.6, 3.9); box(ctx, -1.22, 1.8, -1.24, 1.22, 2.6, -1.2);
  const seg = 8; for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI, b = ((i + 1) / seg) * Math.PI; ctx.quad(Math.cos(a) * 1.22, 2.6 + Math.sin(a) * 0.45, -1.24, Math.cos(b) * 1.22, 2.6 + Math.sin(b) * 0.45, -1.24, Math.cos(b) * 1.22, 2.6 + Math.sin(b) * 0.45, 3.9, Math.cos(a) * 1.22, 2.6 + Math.sin(a) * 0.45, 3.9); }
  if (ctx.lod <= 1) { col(ctx, "oklch(0.2 0.01 60)"); box(ctx, -0.8, 1.2, -4.38, 0.8, 1.8, -4.34); col(ctx, "oklch(0.85 0.03 90)"); for (const s of [-1, 1]) box(ctx, s * 0.75 - 0.12, 1.3, -4.4, s * 0.75 + 0.12, 1.45, -4.36); }
}
function barrels(ctx, p) { // 200-litre drums: on pallets, stacked, two tipped over
  const list = p.list ?? [[0, 0, 0], [0.62, 0, 0], [0, 0.62, 0], [0.62, 0.62, 0], [0.3, 0.3, 1], [1.5, 0.2, 0], [1.5, 0.82, 0]];
  const cols = ["oklch(0.42 0.08 240)", "oklch(0.42 0.05 130)", "oklch(0.48 0.1 40)", "oklch(0.35 0.02 60)"];
  if (C) { box(ctx, -0.35, 0, -0.35, 1.9, 1.85, 1.2); box(ctx, -1.6, 0, 0.6, -0.6, 0.6, 1.6); return; }
  tex(ctx, RUST, 1); mat(ctx, 0.5, 0.65);
  list.forEach(([x, z, lv], i) => { col(ctx, cols[(i + (p.seed ?? 0)) % 4]); cylY(ctx, x, z, 0.29, lv * 0.9, lv * 0.9 + 0.88, ctx.lod <= 2 ? 12 : 7);
    if (ctx.lod <= 1) { col(ctx, "oklch(0.3 0.02 50)"); for (const y of [0.3, 0.6]) frustum(ctx, x, z, lv * 0.9 + y, 0.3, lv * 0.9 + y + 0.03, 0.3, 12, false); } });
  col(ctx, "oklch(0.45 0.05 40)"); cylX(ctx, 0.29, 1.1, 0.29, -1.5, -0.62, 12); cylZ(ctx, -1.0, 0.29, 0.29, 0.3, 1.18, 12);
}
function bags(ctx, p) { // body bags on pallets under a torn tarp: closed, dark, nothing showing
  if (C) { box(ctx, -1.4, 0, -1.2, 1.4, 0.8, 1.2); return; }
  tex(ctx, WOOD, 1); col(ctx, "oklch(0.5 0.04 70)"); box(ctx, -1.3, 0, -1.1, 1.3, 0.14, 1.1);
  tex(ctx, null); mat(ctx, 0.1, 0.5);
  for (let i = 0; i < 7; i++) { const lv = i < 4 ? 0 : 1, x = lv ? -0.75 + (i - 4) * 0.62 : -0.95 + i * 0.63, ry = 0.15;
    col(ctx, i % 3 ? "oklch(0.24 0.02 140)" : "oklch(0.2 0.01 250)"); if (ctx.lod <= 2) ctx.smooth(); blob(ctx, x, 0.14 + lv * 0.26 + ry, 0, 0.3, ry, 1.0, 10, 6); ctx.flat();
    if (ctx.lod <= 1) { col(ctx, "oklch(0.65 0.01 90)"); box(ctx, x - 0.01, 0.14 + lv * 0.26 + ry * 2 - 0.02, -0.85, x + 0.01, 0.14 + lv * 0.26 + ry * 2 + 0.01, 0.85); col(ctx, "oklch(0.92 0.01 90)"); box(ctx, x - 0.1, 0.14 + lv * 0.26 + ry * 2 - 0.03, -0.75, x + 0.1, 0.14 + lv * 0.26 + ry * 2 + 0.005, -0.6); } }
  col(ctx, "oklch(0.4 0.05 120)"); ctx.quad(-1.4, 0.05, 1.1, 1.4, 0.05, 1.2, 1.2, 0.75, 0.35, -1.0, 0.8, 0.3);
}
function camp(ctx, p) { // chain-link with barbed wire round the camp, gates on the road, sandbags, duckboards
  const X = p.hx ?? 30, Z0 = p.z0 ?? -21, Z1 = p.z1 ?? 21, gaps = p.gaps ?? { n: [-6, 6], s: [-6, 6], w: [-2, 6], e: [-3, 5] }, Hf = 2.4;
  const runs = [["x", Z0, -X, X, gaps.n], ["x", Z1, -X, X, gaps.s], ["z", -X, Z0, Z1, gaps.w], ["z", X, Z0, Z1, gaps.e]];
  const seg = (ax, c, a0, a1) => { if (a1 - a0 < 0.1) return;
    const Bx = (p0, y0, q0, p1, y1, q1) => ax === "x" ? box(ctx, p0, y0, c + q0, p1, y1, c + q1) : box(ctx, c + q0, y0, p0, c + q1, y1, p1);
    if (C) return Bx(a0, 0, -0.05, a1, Hf, 0.05);
    tex(ctx, null); col(ctx, "oklch(0.5 0.01 80)"); mat(ctx, 0.6, 0.5);
    const n = Math.ceil((a1 - a0) / 3); for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; Bx(a - 0.035, 0, -0.035, a + 0.035, Hf + 0.45, 0.035);
      if (ctx.lod <= 1) { Bx(a - 0.02, Hf, -0.02, a + 0.02, Hf + 0.02, 0.4); } }
    Bx(a0, Hf - 0.04, -0.025, a1, Hf, 0.025);
    if (ctx.lod <= 1) { col(ctx, "oklch(0.35 0.02 60)"); for (const [y, q] of [[Hf + 0.12, 0.1], [Hf + 0.26, 0.22], [Hf + 0.4, 0.36]]) Bx(a0, y, q - 0.008, a1, y + 0.016, q + 0.008); }
    col(ctx, "oklch(0.62 0.01 90)", 0.3); mat(ctx, 0.5, 0.6);
    ax === "x" ? ctx.quad(a0, 0.05, c, a1, 0.05, c, a1, Hf, c, a0, Hf, c) : ctx.quad(c, 0.05, a0, c, 0.05, a1, c, Hf, a1, c, Hf, a0); };
  for (const [ax, c, a0, a1, g] of runs) { seg(ax, c, a0, g[0]); seg(ax, c, g[1], a1); }
  if (C) return;
  // sandbag walls flanking the north gate, the raised boom
  tex(ctx, null); mat(ctx, 0, 1);
  for (const s of [-1, 1]) { col(ctx, "oklch(0.5 0.04 95)"); const x0 = s * 6.4; box(ctx, Math.min(x0, x0 + s * 2.8), 0, Z0 - 1.6, Math.max(x0, x0 + s * 2.8), 1.1, Z0 - 0.9);
    if (ctx.lod <= 1) for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { col(ctx, `oklch(${0.48 + hash(i + r * 7 + s) * 0.08} 0.04 95)`); blob(ctx, x0 + s * (0.3 + i * 0.55 + (r % 2) * 0.27), r * 0.36, Z0 - 1.25, 0.3, 0.2, 0.22, 6, 3); } }
  col(ctx, "oklch(0.4 0.01 60)"); box(ctx, -6.2, 0, Z0 - 0.3, -5.8, 1.1, Z0 + 0.1);
  for (let i = 0; i < 7; i++) { col(ctx, i % 2 ? "oklch(0.9 0.01 90)" : "oklch(0.5 0.17 27)"); strut(ctx, -6, 1.0 + i * 0.5, Z0 - 0.1, -6 + 0.12, 1.0 + (i + 1) * 0.5, Z0 - 0.1, 0.1); }
  // duckboards between the tents, gravel under the hospital
  tex(ctx, WOOD, 1); col(ctx, "oklch(0.45 0.03 70)");
  for (const [x0, z0, x1, z1] of p.boards ?? []) for (let z = z0; z < z1; z += 0.3) box(ctx, x0, 0, z, x1, 0.06, z + 0.24);
  weeds(ctx, 70, X - 1, (Z1 - Z0) / 2 - 1, (x) => Math.abs(x) < 4);
}
function westyard(ctx, p) { // the forecourt's cracked asphalt and a toppled lamp post
  if (C) return;
  tex(ctx, ASPH, 2); mat(ctx, 0, 0.95); col(ctx, "oklch(0.5 0.005 80)");
  for (const [x0, z0, x1, z1] of [[-20, -10, 22, -2], [-24, -2, -6, 22], [6, 14, 18, 24]]) patch(ctx, x0, z0, x1, z1, 0.025);
  tex(ctx, CONCW, 1); col(ctx, "oklch(0.65 0.01 80)"); for (let x = -20; x < 22; x += 1.0) if (hash(x) > 0.2) box(ctx, x, 0, -10.2, x + 0.95, 0.15, -10);
  tex(ctx, null); col(ctx, "oklch(0.4 0.01 60)"); mat(ctx, 0.5, 0.6); strut(ctx, 16, 0.2, -6, 22, 0.3, -9.5, 0.18); box(ctx, 21.6, 0, -10, 22.6, 0.4, -9);
  col(ctx, "oklch(0.5 0.17 27)"); for (let i = 0; i < 4; i++) { col(ctx, i % 2 ? "oklch(0.88 0.01 90)" : "oklch(0.5 0.17 27)"); box(ctx, -18 + i * 0.6, 0, 4, -17.42 + i * 0.6, 0.9, 4.3); }
  weeds(ctx, 70, 24, 22);
}
const KINDS = { wh, admin, gantry, conts, chimney, tanks, dock, yardE, fuel, garages, tanker, tent, hosp, decon, tower, truck, barrels, bags, camp, westyard };
export function geometry(ctx) { C = false; (KINDS[P(ctx).kind] ?? dock)(ctx, P(ctx)); }
export function collider(ctx) { C = true; try { (KINDS[P(ctx).kind] ?? dock)(ctx, P(ctx)); } finally { C = false; } }
