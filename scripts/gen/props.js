// The compound's hard props, one script by params.kind: shipping container, oil drum, jersey barrier, burnt car.
// Painted with realistic textures up close (lod 1–2); far away each collapses to its plain big forms.
import { box, cylY } from "./shapes.js";

const STEEL = "cdn/texture-scratched-rusty-painted-steel-grey.png";
const CONCRETE = "cdn/texture-weathered-concrete-wall.png";
const BURNT = "cdn/texture-burnt-scorched-rusty-car-metal.png";

function cylX(ctx, cy, cz, r, x0, x1, seg = 10) {
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2;
    const ay = cy + Math.cos(a) * r, az = cz + Math.sin(a) * r, by = cy + Math.cos(b) * r, bz = cz + Math.sin(b) * r;
    ctx.quad(x0, ay, az, x0, by, bz, x1, by, bz, x1, ay, az);
    ctx.tri(x1, cy, cz, x1, ay, az, x1, by, bz);
    ctx.tri(x0, cy, cz, x0, by, bz, x0, ay, az);
  }
}

function container(ctx, p) {
  const w = p.w ?? 6, h = p.h ?? 2.6, d = p.d ?? 2.4, hw = w / 2, hd = d / 2, fine = ctx.lod <= 2;
  ctx.albedo(ctx.lod <= 2 && ctx.quality !== "low" && ctx.device?.quality !== "low" ? STEEL : null); ctx.metalness(0.45); ctx.roughness(0.75);
  ctx.color(p.tint ?? "oklch(0.92 0.08 35)");
  box(ctx, -hw + 0.08, 0.1, -hd + 0.04, hw - 0.08, h - 0.08, hd - 0.04); // the skin
  if (!fine) return;
  // corrugation: vertical ribs proud of both long sides and the blind end
  for (let x = -hw + 0.35; x < hw - 0.3; x += 0.28) {
    box(ctx, x, 0.14, -hd, x + 0.12, h - 0.12, -hd + 0.04);
    box(ctx, x, 0.14, hd - 0.04, x + 0.12, h - 0.12, hd);
  }
  for (let z = -hd + 0.3; z < hd - 0.25; z += 0.28) box(ctx, -hw, 0.14, z, -hw + 0.08, h - 0.12, z + 0.12);
  // frame: corner posts, top and bottom rails, darker steel
  ctx.color("oklch(0.75 0.03 60)");
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(ctx, sx * hw - (sx > 0 ? 0.16 : 0), 0, sz * hd - (sz > 0 ? 0.16 : 0), sx * hw + (sx < 0 ? 0.16 : 0), h, sz * hd + (sz < 0 ? 0.16 : 0));
    // corner castings
    box(ctx, sx * hw - (sx > 0 ? 0.18 : -0.0), h - 0.12, sz * hd - (sz > 0 ? 0.18 : 0), sx * hw + (sx < 0 ? 0.18 : 0), h + 0.02, sz * hd + (sz < 0 ? 0.18 : 0));
  }
  for (const sz of [-1, 1]) {
    box(ctx, -hw, 0, sz * hd - 0.09, hw, 0.16, sz * hd + 0.09);
    box(ctx, -hw, h - 0.14, sz * hd - 0.08, hw, h, sz * hd + 0.08);
  }
  // door end (+x): two leaves, a seam, four locking bars with handles
  ctx.color(p.tint ?? "oklch(0.92 0.08 35)");
  box(ctx, hw - 0.1, 0.16, -hd + 0.16, hw - 0.02, h - 0.14, -0.01);
  box(ctx, hw - 0.1, 0.16, 0.01, hw - 0.02, h - 0.14, hd - 0.16);
  ctx.color("oklch(0.6 0.02 60)");
  for (const z of [-hd + 0.4, -0.35, 0.35, hd - 0.4]) {
    cylY(ctx, hw + 0.02, z, 0.025, 0.2, h - 0.18, 6);
    box(ctx, hw - 0.02, 1.1, z - 0.02, hw + 0.08, 1.16, z + 0.22);
  }
}

function barrel(ctx, p) {
  const r = p.r ?? 0.3, h = p.h ?? 0.9, fine = ctx.lod <= 2, seg = fine ? 16 : 8;
  ctx.albedo(ctx.lod <= 2 && ctx.quality !== "low" && ctx.device?.quality !== "low" ? STEEL : null); ctx.metalness(0.5); ctx.roughness(0.65);
  ctx.color(p.tint ?? "oklch(0.92 0.06 150)");
  if (fine) ctx.smooth();
  cylY(ctx, 0, 0, r, 0.02, h - 0.02, seg);
  if (ctx.lod > 1) return; // hoops and bungs: up close only
  ctx.color("oklch(0.8 0.03 60)");
  // rolling hoops and chimes
  for (const y of [h * 0.33, h * 0.66]) cylY(ctx, 0, 0, r + 0.012, y - 0.02, y + 0.02, seg);
  cylY(ctx, 0, 0, r + 0.006, 0, 0.04, seg);
  cylY(ctx, 0, 0, r + 0.006, h - 0.04, h, seg);
  // bungs on the lid
  cylY(ctx, r * 0.5, 0, 0.035, h - 0.02, h + 0.015, 6);
  cylY(ctx, -r * 0.55, 0.05, 0.022, h - 0.02, h + 0.012, 6);
}

function barrier(ctx, p) {
  const len = p.len ?? 3, hl = len / 2;
  // jersey profile (z, y), front half mirrored: wide foot, sloped shin, narrow upright crown
  const prof = [[-0.3, 0], [0.3, 0], [0.3, 0.08], [0.17, 0.33], [0.1, 0.85], [-0.1, 0.85], [-0.17, 0.33], [-0.3, 0.08]];
  ctx.albedo(ctx.lod <= 2 && ctx.quality !== "low" && ctx.device?.quality !== "low" ? CONCRETE : null); ctx.roughness(0.95);
  ctx.color("oklch(0.95 0.01 80)");
  const segs = ctx.lod <= 1 ? 3 : 1; // chipped joints between castings up close
  for (let s = 0; s < segs; s++) {
    const x0 = -hl + (len / segs) * s + (s ? 0.015 : 0), x1 = -hl + (len / segs) * (s + 1) - (s < segs - 1 ? 0.015 : 0);
    for (let i = 0; i < prof.length; i++) {
      const [za, ya] = prof[i], [zb, yb] = prof[(i + 1) % prof.length];
      ctx.quad(x0, ya, za, x0, yb, zb, x1, yb, zb, x1, ya, za);
    }
    for (let i = 1; i < prof.length - 1; i++) {
      ctx.tri(x1, prof[0][1], prof[0][0], x1, prof[i][1], prof[i][0], x1, prof[i + 1][1], prof[i + 1][0]);
      ctx.tri(x0, prof[0][1], prof[0][0], x0, prof[i + 1][1], prof[i + 1][0], x0, prof[i][1], prof[i][0]);
    }
  }
  if (ctx.lod > 1) return;
  // a rebar lifting loop on top, a forklift slot at the foot
  ctx.albedo(null); ctx.color("oklch(0.35 0.04 45)"); ctx.metalness(0.6);
  box(ctx, -0.12, 0.85, -0.015, -0.09, 0.95, 0.015); box(ctx, 0.09, 0.85, -0.015, 0.12, 0.95, 0.015); box(ctx, -0.12, 0.93, -0.015, 0.12, 0.96, 0.015);
  ctx.color("oklch(0.25 0.01 60)");
  box(ctx, -0.35, 0, -0.31, 0.35, 0.07, 0.31);
}

function wreck(ctx, p) {
  const fine = ctx.lod <= 2;
  ctx.albedo(ctx.lod <= 2 && ctx.quality !== "low" && ctx.device?.quality !== "low" ? BURNT : null); ctx.metalness(0.55); ctx.roughness(0.9);
  ctx.color("oklch(0.9 0.02 50)");
  // sagging body on its rims: sills, the tub, a bonnet that slopes down, a boot
  box(ctx, -0.95, 0.28, -2.15, 0.95, 0.85, 2.15);
  if (!fine) { box(ctx, -0.82, 0.85, -0.7, 0.82, 1.42, 1.0); return; }
  // the charred cabin interior (was its own child box: one draw fewer per wreck)
  ctx.albedo(null); ctx.metalness(0); ctx.color("#1d1a18");
  box(ctx, -0.85, 0.9, -0.75, 0.85, 1.5, 1.35);
  ctx.albedo(ctx.quality !== "low" && ctx.device?.quality !== "low" ? BURNT : null); ctx.metalness(0.55); ctx.color("oklch(0.9 0.02 50)");
  ctx.quad(-0.93, 0.85, -2.1, 0.93, 0.85, -2.1, 0.93, 0.98, -0.8, -0.93, 0.98, -0.8); // bonnet top
  box(ctx, -0.93, 0.85, -0.8, 0.93, 0.98, -0.7);
  box(ctx, -0.93, 0.85, 1.0, 0.93, 0.95, 2.1); // boot lid
  // cabin: empty window frames, pillars and a caved roof
  ctx.color("oklch(0.82 0.02 50)");
  const pil = (x, z0, z1, yt) => box(ctx, x - 0.05, 0.85, z0, x + 0.05, yt, z1);
  for (const sx of [-0.8, 0.8]) { pil(sx, -0.72, -0.62, 1.4); pil(sx, 0.12, 0.2, 1.42); pil(sx, 0.9, 1.0, 1.4); }
  box(ctx, -0.82, 1.38, -0.7, 0.82, 1.44, 1.0);
  ctx.quad(-0.6, 1.36, -0.3, 0.6, 1.36, -0.3, 0.6, 1.32, 0.6, -0.6, 1.32, 0.6); // the dent
  if (ctx.lod > 1) { // past close range: wheels as plain dark drums, no seats, rims or bumpers
    ctx.albedo(null); ctx.color("oklch(0.12 0.005 60)");
    for (const sx of [-1, 1]) for (const z of [-1.35, 1.35]) cylX(ctx, 0.32, z, 0.32, sx > 0 ? 0.78 : -0.98, sx > 0 ? 0.98 : -0.78, 8);
    return;
  }
  // inside: seats burnt to frames
  ctx.albedo(null); ctx.color("oklch(0.16 0.01 50)");
  for (const sx of [-0.4, 0.4]) { box(ctx, sx - 0.25, 0.6, -0.1, sx + 0.25, 0.7, 0.4); box(ctx, sx - 0.25, 0.7, 0.35, sx + 0.25, 1.2, 0.42); }
  // wheels: bare rims and melted tyres
  for (const sx of [-1, 1]) for (const z of [-1.35, 1.35]) {
    ctx.color("oklch(0.12 0.005 60)"); cylX(ctx, 0.32, z, 0.32, sx > 0 ? 0.78 : -0.98, sx > 0 ? 0.98 : -0.78, fine ? 12 : 8);
    ctx.color("oklch(0.4 0.03 50)"); cylX(ctx, 0.32, z, 0.2, sx > 0 ? 0.97 : -1.0, sx > 0 ? 1.0 : -0.97, 8);
  }
  // bumpers hanging off, an exhaust
  ctx.color("oklch(0.3 0.02 50)");
  box(ctx, -0.9, 0.3, -2.25, 0.9, 0.48, -2.12);
  box(ctx, -0.9, 0.25, 2.12, 0.9, 0.42, 2.24);
  cylZ(ctx, 0.5, 0.25, 0.04, 1.9, 2.3);
}
function cylZ(ctx, cx, cy, r, z0, z1) {
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, b = ((i + 1) / 6) * Math.PI * 2; ctx.quad(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z0, cx + Math.cos(b) * r, cy + Math.sin(b) * r, z0, cx + Math.cos(b) * r, cy + Math.sin(b) * r, z1, cx + Math.cos(a) * r, cy + Math.sin(a) * r, z1); }
}

// The compound's perimeter run: the slab, its cap and the pilasters on the inside face, one mesh, one draw.
// params: axis "x"|"z" (the run's direction), len, h, t, cap: [len, h, t], posts: [along…], in: ±1 (inside side), pw, pd, ph
function wall(ctx, p) {
  const ax = p.axis ?? "x", L = p.len ?? 100, H = p.h ?? 7, T = p.t ?? 0.6, [cl, ch, ct] = p.cap ?? [L, 0.25, 0.9];
  const pw = p.pw ?? 0.7, pd = p.pd ?? 0.4, ph = p.ph ?? H + 0.1, po = (p.in ?? 1) * (p.off ?? 0.45);
  const B = (a0, y0, c0, a1, y1, c1) => (ax === "x" ? box(ctx, a0, y0, c0, a1, y1, c1) : box(ctx, c0, y0, a0, c1, y1, a1));
  B(-L / 2, 0, -T / 2, L / 2, H, T / 2);
  B(-cl / 2, H, -ct / 2, cl / 2, H + ch, ct / 2);
  if (ctx.lod > 3) return;
  for (const a of p.posts ?? []) B(a - pw / 2, 0, po - pd / 2, a + pw / 2, ph, po + pd / 2);
}

export function geometry(ctx) {
  const p = ctx.params ?? {};
  ({ container, barrel, barrier, wreck, wall })[p.kind ?? "container"](ctx, p);
}
export function collider(ctx) {
  const p = ctx.params ?? {};
  if (p.kind === "barrel") return { kind: "cylinder", radiusTop: p.r ?? 0.3, radiusBottom: p.r ?? 0.3, height: p.h ?? 0.9, center: [0, (p.h ?? 0.9) / 2, 0] };
  if (p.kind === "barrier") return { kind: "box", width: p.len ?? 3, height: 0.85, depth: 0.6, center: [0, 0.425, 0] };
  if (p.kind === "wall") { const L = p.len ?? 100, H = p.h ?? 7, T = p.t ?? 0.6; return p.axis === "z" ? { kind: "box", width: T, height: H, depth: L, center: [0, H / 2, 0] } : { kind: "box", width: L, height: H, depth: T, center: [0, H / 2, 0] }; }
  if (p.kind === "wreck") return { kind: "box", width: 1.9, height: 1.45, depth: 4.3, center: [0, 0.72, 0] };
  return { kind: "box", width: p.w ?? 6, height: p.h ?? 2.6, depth: p.d ?? 2.4, center: [0, (p.h ?? 2.6) / 2, 0] };
}
