// The depot's yard pieces, one script by params.kind:
//  platform: island platform (params len along z, w), 0.8 high, sloped ends, a steel canopy on a centre row of posts.
//  dock: concrete loading dock (params len along z), 1.2 high, 4 wide, a ramp running down off its +z end.
//  watertower: brick water-tower base 6×6, arched openings each side, the rusted ring of the old tank above.
//  sleepers: a pile of old sleepers, params layers.
//  wall: the yard's concrete panel fence (ПО-2 panels on posts), params len along x, 3.6 high.
import { box, cylY } from "./shapes.js";
import { archWall, archWallCollider, cb, tex, BRICK, STEEL, CONCRETE, WOOD } from "./depo-lib.js";
const ramp = (x0, x1, z0, z1, h, n) => Array.from({ length: n }, (_, i) => cb(x0, 0, z0 + ((z1 - z0) * i) / n, x1, (h * (n - i)) / n, z0 + ((z1 - z0) * (i + 1)) / n));
function slab(ctx, x0, x1, z0, z1, h, rampLen, ends) {
  box(ctx, x0, 0, z0, x1, h, z1);
  for (const s of ends) { // a slope off that end
    const ze = s > 0 ? z1 : z0, zf = ze + s * rampLen;
    ctx.quad(x0, h, ze, x1, h, ze, x1, 0.02, zf, x0, 0.02, zf);
    if (s < 0) ctx.quad(x1, h, ze, x0, h, ze, x0, 0.02, zf, x1, 0.02, zf);
    for (const x of [x0, x1]) ctx.tri(x, h, ze, x, 0.02, zf, x, 0.02, ze), ctx.tri(x, 0.02, ze, x, 0.02, zf, x, h, ze);
  }
}
const K = {
  platform: {
    geometry(ctx, p, fine) {
      const L = p.len ?? 24, w = p.w ?? 5, hl = L / 2, hw = w / 2;
      ctx.albedo(tex(ctx, CONCRETE)); ctx.color("oklch(0.78 0.01 250)");
      slab(ctx, -hw, hw, -hl, hl, 0.8, 4, [-1, 1]);
      ctx.color("oklch(0.85 0.12 95)"); ctx.albedo(null); box(ctx, -hw, 0.8, -hl, -hw + 0.25, 0.81, hl); box(ctx, hw - 0.25, 0.8, -hl, hw, 0.81, hl);
      ctx.color("oklch(0.35 0.03 230)"); ctx.metalness(0.5);
      for (let z = -hl + 2; z <= hl - 2; z += 5) { cylY(ctx, 0, z, 0.12, 0.8, 4.2, fine ? 8 : 4); box(ctx, -hw - 0.2, 3.95, z - 0.08, hw + 0.2, 4.15, z + 0.08); }
      ctx.albedo(tex(ctx, STEEL)); ctx.color("oklch(0.55 0.03 220)");
      for (const s of [-1, 1]) { ctx.quad(0, 4.35, -hl + 1, 0, 4.35, hl - 1, s * (hw + 0.4), 4.0, hl - 1, s * (hw + 0.4), 4.0, -hl + 1); ctx.quad(s * (hw + 0.4), 3.95, -hl + 1, s * (hw + 0.4), 3.95, hl - 1, 0, 4.3, hl - 1, 0, 4.3, -hl + 1); }
      ctx.albedo(null); ctx.metalness(0);
      if (fine) { // station name board and a bench
        ctx.color("oklch(0.4 0.08 250)"); box(ctx, -1.6, 3.2, -0.04, 1.6, 3.8, 0.04);
        ctx.color("oklch(0.95 0.01 90)"); for (let i = 0; i < 5; i++) box(ctx, -1.3 + i * 0.55, 3.35, -0.06, -1.0 + i * 0.55, 3.65, 0.06);
        ctx.color("oklch(0.4 0.05 55)"); box(ctx, -0.25, 0.8, 4, 0.25, 1.25, 6.5);
      }
    },
    collider(p) { const L = p.len ?? 24, w = p.w ?? 5, hl = L / 2, hw = w / 2; return [cb(-hw, 0, -hl, hw, 0.8, hl), ...ramp(-hw, hw, hl, hl + 4, 0.8, 5), ...ramp(-hw, hw, -hl, -hl - 4, 0.8, 5), ...Array.from({ length: Math.floor((L - 4) / 5) + 1 }, (_, i) => cb(-0.13, 0.8, -hl + 2 + i * 5 - 0.13, 0.13, 4.2, -hl + 2 + i * 5 + 0.13))]; },
  },
  dock: {
    geometry(ctx, p, fine) {
      const L = p.len ?? 18, hl = L / 2;
      ctx.albedo(tex(ctx, CONCRETE)); ctx.color("oklch(0.72 0.01 250)");
      slab(ctx, -2, 2, -hl, hl, 1.2, 6, [1]);
      ctx.albedo(null);
      if (fine) { ctx.color("oklch(0.8 0.15 90)"); for (let z = -hl; z < hl; z += 1.2) box(ctx, -2.05, 1.0, z, -2.0, 1.2, z + 0.6); ctx.color("oklch(0.18 0.01 0)"); for (let z = -hl + 1.5; z < hl; z += 4) box(ctx, -2.25, 0.5, z, -2.0, 1.0, z + 0.5); }
      ctx.color("oklch(0.96 0.005 240)"); box(ctx, -1.2, 1.2, -hl + 1, 1.6, 1.24, -hl + 5);
    },
    collider(p) { const L = p.len ?? 18, hl = L / 2; return [cb(-2, 0, -hl, 2, 1.2, hl), ...ramp(-2, 2, hl, hl + 6, 1.2, 6)]; },
  },
  watertower: {
    geometry(ctx, p, fine) {
      const b = tex(ctx, BRICK); ctx.albedo(b); ctx.color(b ? "oklch(0.82 0.04 40)" : "oklch(0.46 0.08 35)");
      const o = [{ m: 0, w: 2, spring: 2.2 }];
      archWall(ctx, "x", -3, -3.3, 3.3, 5, 0.6, o, fine); archWall(ctx, "x", 3, -3.3, 3.3, 5, 0.6, o, fine);
      archWall(ctx, "z", -3, -2.7, 2.7, 5, 0.6, o, fine); archWall(ctx, "z", 3, -2.7, 2.7, 5, 0.6, o, fine);
      box(ctx, -3.6, 5, -3.6, 3.6, 5.4, 3.6);
      ctx.albedo(tex(ctx, STEEL)); ctx.color("oklch(0.5 0.08 45)"); ctx.metalness(0.4);
      const seg = fine ? 20 : 8;
      for (let i = 0; i < seg; i++) { // the tank's broken ring: jagged staves
        const a = (i / seg) * 6.2832, c = ((i + 1) / seg) * 6.2832, h = 5.4 + 1.2 + 1.6 * Math.abs(Math.sin(i * 2.3));
        const r = 3.3; ctx.quad(Math.cos(a) * r, 5.4, Math.sin(a) * r, Math.cos(c) * r, 5.4, Math.sin(c) * r, Math.cos(c) * r, h, Math.sin(c) * r, Math.cos(a) * r, h, Math.sin(a) * r);
        ctx.quad(Math.cos(a) * r, h, Math.sin(a) * r, Math.cos(c) * r, h, Math.sin(c) * r, Math.cos(c) * r, 5.4, Math.sin(c) * r, Math.cos(a) * r, 5.4, Math.sin(a) * r);
      }
      ctx.albedo(null); ctx.metalness(0);
    },
    collider() { const o = [{ m: 0, w: 2, spring: 2.2 }]; return [...archWallCollider("x", -3, -3.3, 3.3, 5, 0.6, o), ...archWallCollider("x", 3, -3.3, 3.3, 5, 0.6, o), ...archWallCollider("z", -3, -2.7, 2.7, 5, 0.6, o), ...archWallCollider("z", 3, -2.7, 2.7, 5, 0.6, o), cb(-3.6, 5, -3.6, 3.6, 5.4, 3.6)]; },
  },
  sleepers: {
    geometry(ctx, p, fine) {
      const n = p.layers ?? 4; ctx.albedo(tex(ctx, WOOD, 1));
      for (let l = 0; l < n; l++) for (let i = 0; i < 5; i++) {
        const s = ctx.random(), c = `oklch(${0.55 + s * 0.2} 0.03 55)`; ctx.color(ctx.lod <= 1 ? c : "oklch(0.32 0.02 55)");
        const o = (i - 2) * 0.48, y = l * 0.16, j = (s - 0.5) * 0.15;
        if (l % 2) box(ctx, o - 0.12, y, -1.3 + j, o + 0.12, y + 0.16, 1.3 + j); else box(ctx, -1.3 + j, y, o - 0.12, 1.3 + j, y + 0.16, o + 0.12);
      }
      ctx.albedo(null); ctx.color("oklch(0.96 0.005 240)"); box(ctx, -1.1, n * 0.16, -1.0, 1.0, n * 0.16 + 0.05, 1.1);
    },
    collider(p) { const n = p.layers ?? 4; return [cb(-1.35, 0, -1.35, 1.35, n * 0.16 + 0.05, 1.35)]; },
  },
  wall: {
    geometry(ctx, p, fine) {
      const L = p.len ?? 116, hl = L / 2; ctx.albedo(tex(ctx, CONCRETE)); ctx.color("oklch(0.7 0.01 240)");
      box(ctx, -hl, 0, -0.08, hl, 3.6, 0.08);
      ctx.color("oklch(0.6 0.01 240)");
      for (let x = -hl; x <= hl + 0.01; x += 4) box(ctx, x - 0.25, -0.5, -0.25, x + 0.25, 3.8, 0.25);
      if (fine) { ctx.color("oklch(0.64 0.01 240)"); for (let x = -hl + 2; x < hl; x += 4) for (const y of [0.9, 1.8, 2.7]) for (const s of [-1, 1]) box(ctx, x - 1.4, y - 0.25, s * 0.08, x + 1.4, y + 0.25, s * 0.12); }
      ctx.albedo(null); ctx.color("oklch(0.96 0.005 240)"); box(ctx, -hl, 3.6, -0.1, hl, 3.66, 0.1);
    },
    collider(p) { const L = p.len ?? 116; return [cb(-L / 2, -0.5, -0.3, L / 2, 4.5, 0.3)]; },
  },
};
export function geometry(ctx) { const p = ctx.params ?? {}; ctx.roughness(0.9); K[p.kind ?? "sleepers"].geometry(ctx, p, ctx.lod <= 2); }
export function collider(ctx) { const p = ctx.params ?? {}; return K[p.kind ?? "sleepers"].collider(p); }
