// One railway track along z: ballast bed, creosote sleepers every 0.65 m, two rusted rails (gauge 1.52), flat at the ground and walkable.
// params: len (m), buffers (true = a buffer stop at each end; the only solid part).
import { box } from "./shapes.js";
import { tex, WOOD, STEEL, cb } from "./depo-lib.js";
export function geometry(ctx) {
  const L = ctx.params?.len ?? 100, hl = L / 2, buffers = ctx.params?.buffers ?? true;
  ctx.roughness(1);
  // ballast bed: a low trapezoid of grey stone
  ctx.color("oklch(0.5 0.01 250)");
  ctx.quad(-1.4, 0.07, -hl, -1.4, 0.07, hl, 1.4, 0.07, hl, 1.4, 0.07, -hl);
  ctx.quad(-1.75, -0.04, -hl, -1.75, -0.04, hl, -1.4, 0.07, hl, -1.4, 0.07, -hl);
  ctx.quad(1.4, 0.07, -hl, 1.4, 0.07, hl, 1.75, -0.04, hl, 1.75, -0.04, -hl);
  if (ctx.lod <= 3) {
    const t = tex(ctx, WOOD, 1);
    ctx.albedo(t);
    for (let z = -hl + 0.3; z < hl - 0.2; z += 0.65) {
      const s = ctx.random();
      ctx.color(t ? `oklch(${0.82 + s * 0.12} 0.02 60)` : `oklch(${0.3 + s * 0.06} 0.02 55)`);
      box(ctx, -1.3, 0.04, z - 0.12, 1.3, 0.15, z + 0.12);
      if (ctx.lod <= 1 && s > 0.6) { ctx.color("oklch(0.96 0.01 240)"); box(ctx, -1.1 + s, 0.15, z - 0.1, -0.2 + s, 0.165, z + 0.1); ctx.color(null); } // snow caught on a sleeper
    }
    ctx.albedo(null);
  }
  // rails: foot, web, head
  ctx.metalness(0.6); ctx.roughness(0.55);
  for (const sx of [-0.76, 0.76]) {
    ctx.color("oklch(0.38 0.06 45)");
    box(ctx, sx - 0.075, 0.15, -hl, sx + 0.075, 0.17, hl);
    box(ctx, sx - 0.02, 0.17, -hl, sx + 0.02, 0.24, hl);
    ctx.color("oklch(0.58 0.02 60)");
    box(ctx, sx - 0.036, 0.24, -hl, sx + 0.036, 0.28, hl);
  }
  if (buffers) {
    ctx.metalness(0.4); ctx.albedo(tex(ctx, STEEL));
    for (const s of [-1, 1]) {
      const z = s * (hl - 0.6);
      ctx.color(ctx.lod <= 2 ? "oklch(0.75 0.03 60)" : "oklch(0.35 0.02 60)");
      box(ctx, -0.9, 0.15, z - 0.35, -0.6, 1.1, z + 0.35); box(ctx, 0.6, 0.15, z - 0.35, 0.9, 1.1, z + 0.35);
      box(ctx, -0.8, 0.15, z + s * 0.2, 0.8, 0.5, z + s * 0.6); // the sloping struts, as a back block
      ctx.color("oklch(0.55 0.17 28)"); box(ctx, -1.15, 0.8, z - s * 0.5, 1.15, 1.15, z - s * 0.3); // red beam
      ctx.color("oklch(0.92 0.01 90)"); box(ctx, -0.3, 0.82, z - s * 0.52, 0.3, 1.13, z - s * 0.49);
    }
    ctx.albedo(null);
  }
}
export function collider(ctx) {
  const L = ctx.params?.len ?? 100, hl = L / 2;
  if (!(ctx.params?.buffers ?? true)) return [];
  return [-1, 1].map((s) => cb(-1.15, 0, s * (hl - 0.6) - 0.55, 1.15, 1.15, s * (hl - 0.6) + 0.6));
}
