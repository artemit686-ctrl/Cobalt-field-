// НУСА buildings & big props (CONFLICT ZONE raid, creator 2026-12-07). One script, params.kind picks the piece:
// cabin  : a walk-in room on a floor: геолог вагончик (style "wagon": painted siding on skids, floor 0.5) or a brick hut
//          (style "hut", floor 0.12). params { w, d, h, style, tint }. Door on −Z (x −w/2+0.6 .. +1.6), windows, bunk, table, lamp.
// shed   : the sawmill: open timber shed 18×10, plank back wall, half sides, tin gable roof, saw bench with a log and blade.
// tower  : lattice tower params.h (45: ВЫШКА СВЯЗИ, 18: a camp mast): four legs, X bracing, platforms, dishes, red beacon.
// silo   : the farm's concrete silo r 3.2 × 14 m, banded, cone cap, caged ladder.
// crane  : a rusted gantry crane over the log yard, 16 m span, hoist and hook.
// logs   : a log pile along x, params.len.  rack: a core-sample rack, 3 m.  rock: a weathered boulder, params.s size.
// Every solid a body meets is emitted again in collider(); door and windows stay open.
import { box, cylY, cylZ } from "./shapes.js";
const T = (n) => `cdn/texture-${n}.png`;
const PLANK = T("weathered-wood-planks"), RUST = T("rusted-metal-sheet"), CONC = T("weathered-concrete-wall"), BRICK = T("old-red-brick-wall"),
  SIDING = T("faded-red-painted-metal-siding"), STEEL = T("scratched-rusty-painted-steel-grey"), LOG = T("pine-bark");
const h01 = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function painter(ctx, solid) {
  return { mat(tex, col, rough = 0.9, metal = 0) { if (solid) return; ctx.albedo(ctx.lod <= 3 ? tex : null); ctx.color(col); ctx.roughness(rough); ctx.metalness(metal); },
    glow(c) { if (!solid) ctx.emissive(c); }, solid, fine: !solid && ctx.lod <= 2, mid: !solid && ctx.lod <= 3 };
}
const cylX = (ctx, cy, cz, r, x0, x1, seg = 8) => { for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, b = (i + 1) / seg * 6.2832;
  ctx.quad(x0, cy + Math.sin(a) * r, cz + Math.cos(a) * r, x1, cy + Math.sin(a) * r, cz + Math.cos(a) * r, x1, cy + Math.sin(b) * r, cz + Math.cos(b) * r, x0, cy + Math.sin(b) * r, cz + Math.cos(b) * r);
  ctx.tri(x1, cy, cz, x1, cy + Math.sin(b) * r, cz + Math.cos(b) * r, x1, cy + Math.sin(a) * r, cz + Math.cos(a) * r); ctx.tri(x0, cy, cz, x0, cy + Math.sin(a) * r, cz + Math.cos(a) * r, x0, cy + Math.sin(b) * r, cz + Math.cos(b) * r); } };
// a wall along x at z0..z1 (thickness), span x0..x1, y0..y1, holes [{a0,a1,y0,y1}] cut through
function wallX(ctx, z0, z1, x0, x1, y0, y1, holes = []) {
  let a = x0;
  for (const h of [...holes].sort((p, q) => p.a0 - q.a0)) {
    if (h.a0 > a) box(ctx, a, y0, z0, h.a0, y1, z1);
    if (h.y0 > y0) box(ctx, h.a0, y0, z0, h.a1, h.y0, z1);
    if (h.y1 < y1) box(ctx, h.a0, h.y1, z0, h.a1, y1, z1);
    a = h.a1;
  }
  if (a < x1) box(ctx, a, y0, z0, x1, y1, z1);
}
const swapXZ = (ctx) => { const q = ctx.quad.bind(ctx); return { quad: (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) => q(az, ay, ax, dz, dy, dx, cz, cy, cx, bz, by, bx) }; };
const wallZ = (ctx, x0, x1, z0, z1, y0, y1, holes) => wallX(swapXZ(ctx), x0, x1, z0, z1, y0, y1, holes);
// a beam between two points, square section r
function beam(ctx, a, b, r) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), u = d.map((v) => v / L);
  let s = Math.abs(u[1]) < 0.9 ? [u[2], 0, -u[0]] : [1, 0, 0]; const sl = Math.hypot(...s); s = s.map((v) => v / sl);
  const o = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]];
  const c = (p, i, j) => [p[0] + (s[0] * i + o[0] * j) * r, p[1] + (s[1] * i + o[1] * j) * r, p[2] + (s[2] * i + o[2] * j) * r];
  const ring = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let k = 0; k < 4; k++) { const [i0, j0] = ring[k], [i1, j1] = ring[(k + 1) % 4]; ctx.quad(...c(a, i0, j0), ...c(a, i1, j1), ...c(b, i1, j1), ...c(b, i0, j0)); }
}
function cabin(ctx, p, P) {
  const w = p.w ?? 6, d = p.d ?? 2.6, wag = (p.style ?? "wagon") === "wagon", F = wag ? 0.5 : 0.12, h = p.h ?? 2.5, t = wag ? 0.08 : 0.25;
  const hw = w / 2, hd = d / 2, top = F + h, door = { a0: -hw + 0.6, a1: -hw + 1.6, y0: F, y1: F + 2.05 };
  const win = (a, wd = 1.1) => ({ a0: a - wd / 2, a1: a + wd / 2, y0: F + 0.95, y1: F + 1.75 });
  if (wag) { P.mat(STEEL, "oklch(0.4 0.01 60)", 0.6, 0.5); box(ctx, -hw + 0.2, 0, -hd + 0.15, hw - 0.2, 0.2, -hd + 0.35); box(ctx, -hw + 0.2, 0, hd - 0.35, hw - 0.2, 0.2, hd - 0.15);
    P.mat(CONC, "oklch(0.6 0.01 70)"); box(ctx, door.a0 - 0.1, 0, -hd - 0.7, door.a1 + 0.1, 0.25, -hd); }
  else { P.mat(CONC, "oklch(0.58 0.01 70)"); box(ctx, -hw - 0.15, -0.5, -hd - 0.15, hw + 0.15, 0.08, hd + 0.15); }
  P.mat(PLANK, "oklch(0.62 0.04 60)"); box(ctx, -hw + t, wag ? 0.2 : -0.1, -hd + t, hw - t, F, hd - t);
  P.mat(wag ? SIDING : BRICK, p.tint ?? (wag ? "oklch(0.72 0.06 150)" : "oklch(0.78 0.03 40)"), 0.8, wag ? 0.3 : 0);
  wallX(ctx, -hd, -hd + t, -hw, hw, wag ? 0.2 : 0, top, [door, win(hw - 1.4)]);
  wallX(ctx, hd - t, hd, -hw, hw, wag ? 0.2 : 0, top, [win(0)]);
  wallZ(ctx, -hw, -hw + t, -hd + t, hd - t, wag ? 0.2 : 0, top, w > 4.5 && !wag ? [win(0, 0.9)] : []);
  wallZ(ctx, hw - t, hw, -hd + t, hd - t, wag ? 0.2 : 0, top, [win(0, 0.8)]);
  P.mat(wag ? RUST : CONC, wag ? "oklch(0.55 0.04 50)" : "oklch(0.5 0.01 60)", 0.8, wag ? 0.4 : 0);
  box(ctx, -hw - 0.15, top, -hd - 0.2, hw + 0.15, top + 0.14, hd + 0.2);
  if (P.solid) { box(ctx, hw - 1.9, F, hd - t - 0.85, hw - t, F + 0.55, hd - t); return; }
  if (P.mid) { // glass, frames, door leaf ajar
    ctx.albedo(null); ctx.color("oklch(0.35 0.02 230)"); ctx.roughness(0.1); ctx.metalness(0.6);
    for (const [z, a, wd] of [[-hd + t / 2, hw - 1.4, 1.1], [hd - t / 2, 0, 1.1]]) box(ctx, a - wd / 2, F + 0.95, z - 0.01, a + wd / 2, F + 1.75, z + 0.01);
    P.mat(PLANK, "oklch(0.45 0.05 50)"); const dx = door.a0; ctx.quad(dx, F, -hd, dx, F + 2.05, -hd, dx - 0.55, F + 2.05, -hd - 0.82, dx - 0.55, F, -hd - 0.82);
    ctx.quad(dx - 0.55, F, -hd - 0.82, dx - 0.55, F + 2.05, -hd - 0.82, dx, F + 2.05, -hd, dx, F, -hd);
  }
  if (P.fine) { // a bunk, a table, a stool, the lamp
    P.mat(STEEL, "oklch(0.42 0.03 140)", 0.6, 0.5); box(ctx, hw - 1.9, F, hd - t - 0.85, hw - t, F + 0.45, hd - t);
    P.mat(null, "oklch(0.45 0.05 80)"); box(ctx, hw - 1.85, F + 0.45, hd - t - 0.8, hw - t - 0.05, F + 0.55, hd - t - 0.05);
    P.mat(PLANK, "oklch(0.55 0.05 60)"); box(ctx, -0.6, F + 0.72, hd - t - 0.7, 0.4, F + 0.78, hd - t - 0.05);
    for (const x of [-0.55, 0.35]) box(ctx, x - 0.03, F, hd - t - 0.65, x + 0.03, F + 0.72, hd - t - 0.1);
    P.mat(null, "oklch(0.3 0.01 60)"); box(ctx, -0.02, top - 0.4, -0.02, 0.02, top, 0.02);
    ctx.color("oklch(0.95 0.05 85)"); P.glow("oklch(0.9 0.12 80)"); box(ctx, -0.07, top - 0.52, -0.07, 0.07, top - 0.4, 0.07); P.glow(null);
  }
}
function shed(ctx, p, P) {
  const hw = 9, hd = 5, eave = 4.6, ridge = 6.6;
  P.mat(CONC, "oklch(0.58 0.01 70)"); box(ctx, -hw, -0.4, -hd, hw, 0.15, hd);
  P.mat(PLANK, "oklch(0.55 0.05 55)");
  for (let x = -hw; x <= hw + 0.01; x += 3) for (const z of [-hd, hd]) box(ctx, x - 0.13, 0.15, z - 0.13, x + 0.13, eave, z + 0.13);
  box(ctx, -hw, 0.15, hd - 0.06, hw, 2.6, hd + 0.04); // back wall
  for (const x of [-hw, hw]) box(ctx, x - 0.04, 0.15, -hd, x + 0.06, 1.3, hd);
  box(ctx, -hw - 0.1, eave - 0.3, -hd - 0.15, hw + 0.1, eave, -hd + 0.15); box(ctx, -hw - 0.1, eave - 0.3, hd - 0.15, hw + 0.1, eave, hd + 0.15);
  P.mat(RUST, "oklch(0.55 0.05 45)", 0.75, 0.4);
  for (const s of [-1, 1]) for (let x = -hw - 0.4; x < hw + 0.4; x += 1.2) { if (!P.solid && h01(x * 3 + s) < 0.12) continue; const x1 = Math.min(x + 1.2, hw + 0.4), ze = s * (hd + 0.6), y1 = eave - 0.15;
    ctx.quad(x, ridge, 0, x1, ridge, 0, x1, y1, ze, x, y1, ze); ctx.quad(x, y1 + 0.04, ze, x1, y1 + 0.04, ze, x1, ridge + 0.04, 0, x, ridge + 0.04, 0); }
  P.mat(STEEL, "oklch(0.4 0.02 60)", 0.6, 0.5); box(ctx, -3, 0.15, -1, 3, 0.95, 0.2); // saw bench
  if (P.solid) return;
  P.mat(LOG, "oklch(0.7 0.04 60)"); cylX(ctx, 1.35, -0.4, 0.38, -2.8, 2.8, 10);
  if (P.mid) { P.mat(null, "oklch(0.75 0.01 240)", 0.3, 0.9); cylZ(ctx, 0.5, 1.05, 0.6, -0.42, -0.38, 16); P.mat(null, "oklch(0.55 0.15 60)", 0.6); box(ctx, 0.2, 0.95, -0.9, 0.8, 1.45, 0.1); }
  if (P.fine) { P.mat(PLANK, "oklch(0.65 0.05 60)"); for (let i = 0; i < 6; i++) box(ctx, 4.5, 0.15 + i * 0.12, 1 + (i % 2) * 0.1, 8.3, 0.25 + i * 0.12, 3.6);
    P.mat(null, "oklch(0.3 0.01 60)"); box(ctx, -0.02, eave, -0.02, 0.02, ridge - 0.1, 0.02); ctx.color("oklch(0.95 0.05 85)"); P.glow("oklch(0.9 0.12 80)"); box(ctx, -0.1, eave - 0.15, -0.1, 0.1, eave, 0.1); P.glow(null); }
}
function tower(ctx, p, P) {
  const H = p.h ?? 45, b0 = H > 30 ? 3.2 : 1.4, b1 = H > 30 ? 0.8 : 0.45, sec = H > 30 ? 4.5 : 3, n = Math.round(H / sec), bw = (y) => b0 + (b1 - b0) * (y / H), lr = H > 30 ? 0.12 : 0.07;
  const corner = (y, i) => { const b = bw(y), sx = i === 0 || i === 3 ? -1 : 1, sz = i < 2 ? -1 : 1; return [sx * b, y, sz * b]; };
  P.mat(CONC, "oklch(0.6 0.01 70)"); for (let i = 0; i < 4; i++) { const c = corner(0, i); box(ctx, c[0] - 0.5, -0.5, c[2] - 0.5, c[0] + 0.5, 0.4, c[2] + 0.5); }
  P.mat(STEEL, "oklch(0.62 0.02 60)", 0.6, 0.6);
  for (let i = 0; i < 4; i++) beam(ctx, corner(0, i), corner(H, i), lr);
  if (P.solid) { for (const f of [1 / 3, 2 / 3]) { const y = Math.round(H * f / sec) * sec, b = bw(y) + 0.6; box(ctx, -b, y, -b, b, y + 0.1, b); } return; }
  if (ctx.lod <= 4) for (let k = 0; k < n; k++) { const y0 = k * sec, y1 = y0 + sec;
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; beam(ctx, corner(y0, i), corner(y1, j), lr * 0.5); if (ctx.lod <= 3) beam(ctx, corner(y0, j), corner(y1, i), lr * 0.5); if (ctx.lod <= 3) beam(ctx, corner(y1, i), corner(y1, j), lr * 0.55); } }
  P.mat(STEEL, "oklch(0.5 0.02 60)", 0.6, 0.6);
  for (const f of H > 30 ? [1 / 3, 2 / 3, 1] : [1]) { const y = f === 1 ? H - 0.1 : Math.round(H * f / sec) * sec, b = bw(y) + 0.6; box(ctx, -b, y, -b, b, y + 0.1, b);
    if (ctx.lod <= 3) for (const s of [-1, 1]) { box(ctx, -b, y + 1, s * b - 0.03, b, y + 1.05, s * b + 0.03); box(ctx, s * b - 0.03, y + 1, -b, s * b + 0.03, y + 1.05, b); } }
  if (ctx.lod <= 3) { P.mat(null, "oklch(0.85 0.01 90)", 0.5, 0.3); // dishes and whips
    for (const [y, a] of [[H * 0.62, 0], [H * 0.78, 2.1], [H * 0.92, 4.2]]) { const b = bw(y) + 0.3, x = Math.cos(a) * b, z = Math.sin(a) * b; cylZ(ctx, 0, 0, 0, 0, 0, 3); beam(ctx, [x, y, z], [x * 1.25, y, z * 1.25], 0.05);
      const r = H > 30 ? 0.9 : 0.5; for (let k = 0; k < 10; k++) { const t0 = k / 10 * 6.283, t1 = (k + 1) / 10 * 6.283, cx = x * 1.3, cz = z * 1.3, ox = Math.cos(a) * 0.3, oz = Math.sin(a) * 0.3, px = -Math.sin(a), pz = Math.cos(a);
        const e = (t) => [cx + px * Math.cos(t) * r, y + Math.sin(t) * r, cz + pz * Math.cos(t) * r]; const A = e(t0), B = e(t1); ctx.tri(cx + ox, y, cz + oz, ...A, ...B); ctx.tri(cx + ox, y, cz + oz, ...B, ...A); } }
    beam(ctx, [0, H, 0], [0, H + (H > 30 ? 6 : 3), 0], 0.05); }
  ctx.color("oklch(0.6 0.22 28)"); P.glow("oklch(0.65 0.25 28)"); box(ctx, -0.2, H + 0.1, -0.2, 0.2, H + 0.5, 0.2); if (H > 30) { const y = H * 0.5; box(ctx, bw(y) - 0.1, y, -0.15, bw(y) + 0.2, y + 0.3, 0.15); } P.glow(null);
}
function silo(ctx, p, P) {
  const r = 3.2, h = 14, seg = ctx.lod <= 2 ? 20 : ctx.lod <= 4 ? 10 : 6;
  P.mat(CONC, "oklch(0.7 0.01 80)"); cylY(ctx, 0, 0, r, -0.3, h, seg);
  P.mat(RUST, "oklch(0.5 0.05 45)", 0.7, 0.4); if (ctx.lod <= 3) for (let y = 2; y < h; y += 2.5) cylY(ctx, 0, 0, r + 0.05, y, y + 0.15, seg);
  for (let i = 0; i < seg; i++) { const a = i / seg * 6.283, b = (i + 1) / seg * 6.283; ctx.tri(0, h + 2.4, 0, Math.cos(b) * (r + 0.3), h, Math.sin(b) * (r + 0.3), Math.cos(a) * (r + 0.3), h, Math.sin(a) * (r + 0.3)); }
  if (P.mid) { P.mat(STEEL, "oklch(0.45 0.02 60)", 0.6, 0.6); for (const x of [-0.3, 0.3]) box(ctx, x - 0.03, 0.8, -r - 0.35, x + 0.03, h + 0.5, -r - 0.29);
    for (let y = 1; y < h; y += 0.35) box(ctx, -0.3, y, -r - 0.34, 0.3, y + 0.03, -r - 0.3); }
}
function crane(ctx, p, P) {
  const s = 8, H = 8;
  P.mat(STEEL, "oklch(0.6 0.12 75)", 0.65, 0.4);
  for (const x of [-s, s]) { for (const z of [-2, 2]) beam(ctx, [x, 0, z], [x, H, 0], 0.18); box(ctx, x - 0.3, 0, -2.4, x + 0.3, 0.4, 2.4); }
  box(ctx, -s - 1, H, -0.35, s + 1, H + 0.8, 0.35);
  if (P.solid) return;
  P.mat(RUST, "oklch(0.45 0.04 50)", 0.7, 0.5); box(ctx, 1.2, H - 0.9, -0.5, 2.8, H, 0.5);
  P.mat(null, "oklch(0.25 0.01 60)", 0.5, 0.8); box(ctx, 1.97, 2.2, -0.03, 2.03, H - 0.9, 0.03); box(ctx, 1.75, 1.9, -0.1, 2.25, 2.2, 0.1);
  if (P.mid) { P.mat(null, "oklch(0.25 0.02 60)"); for (const x of [-s, s]) box(ctx, x - 0.08, 0, -12, x + 0.08, 0.12, 12); }
}
function logs(ctx, p, P) {
  const L = p.len ?? 6, r = 0.3, seg = ctx.lod <= 2 ? 9 : 5;
  if (P.solid) { box(ctx, -L / 2, 0, -1.2, L / 2, 1.4, 1.2); return; }
  P.mat(LOG, "oklch(0.68 0.04 60)");
  let k = 0; for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) { const z = (i - (3 - row) / 2) * r * 2, y = r + row * r * 1.72, j = (h01(k++ + L) - 0.5) * 0.6;
    cylX(ctx, y, z, r * (0.85 + h01(k) * 0.3), -L / 2 + j, L / 2 + j, seg); }
}
function rack(ctx, p, P) {
  P.mat(STEEL, "oklch(0.45 0.06 140)", 0.6, 0.5);
  for (const x of [-1.5, 1.5]) for (const z of [-0.35, 0.35]) box(ctx, x - 0.04, 0, z - 0.04, x + 0.04, 1.9, z + 0.04);
  for (const y of [0.3, 0.95, 1.6]) { box(ctx, -1.55, y, -0.4, 1.55, y + 0.04, 0.4);
    if (P.solid) continue; P.mat(PLANK, "oklch(0.62 0.05 60)"); for (let i = 0; i < 3; i++) { const z = -0.3 + i * 0.22; box(ctx, -1.45, y + 0.04, z - 0.09, 1.45, y + 0.16, z + 0.09);
      if (P.fine) { P.mat(CONC, "oklch(0.55 0.02 h)".replace("h", 40 + i * 40)); cylX(ctx, y + 0.13, z, 0.055, -1.4, 1.4, 6); P.mat(PLANK, "oklch(0.62 0.05 60)"); } }
    P.mat(STEEL, "oklch(0.45 0.06 140)", 0.6, 0.5); }
}
function rock(ctx, p, P) {
  const S = p.s ?? 2, rings = P.solid ? 3 : ctx.lod <= 2 ? 6 : ctx.lod <= 4 ? 4 : 3, seg = rings * 2, R = (i, j) => 0.72 + h01(i * 7.3 + j * 13.1 + (p.v ?? 0)) * 0.5;
  P.mat(T("terrain-rock-cliff-realistic-albedo"), "oklch(0.66 0.02 60)", 0.95); if (!P.solid) ctx.smooth();
  const pt = (i, j) => { const th = -0.5 + (j / rings) * (Math.PI / 2 + 0.5), ph = (i % seg) / seg * 6.283, r = j === rings ? 0.35 : R(i % seg, j); return [Math.cos(ph) * Math.cos(th) * S * r * 1.2, Math.max(-0.4 * S, Math.sin(th) * S * 0.75 * r), Math.sin(ph) * Math.cos(th) * S * r]; };
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) ctx.quad(...pt(i, j), ...pt(i, j + 1), ...pt(i + 1, j + 1), ...pt(i + 1, j));
}
const K = { cabin, shed, tower, silo, crane, logs, rack, rock };
export function geometry(ctx) { const p = ctx.params ?? {}; ctx.roughness(0.9); K[p.kind]?.(ctx, p, painter(ctx, false)); }
export function collider(ctx) { const p = ctx.params ?? {}; if (!K[p.kind]) return null; if (p.kind === "silo") return { kind: "cylinder", radiusTop: 3.2, radiusBottom: 3.2, height: 14, center: [0, 7, 0] }; K[p.kind](ctx, p, painter(ctx, true)); }
