// A sandbag wall: params.len m long along x, params.rows bags high (0.19 m each), staggered.
// Light on purpose: one flattened bag across the wall's depth, plain burlap colour, no picture.
import { blob, box } from "./shapes.js";
export function geometry(ctx) {
  const len = ctx.params?.len ?? 4, rows = ctx.params?.rows ?? 5;
  ctx.roughness(1);
  if (ctx.lod >= 2) { ctx.color("#9a8462"); box(ctx, -len / 2, 0, -0.3, len / 2, rows * 0.19, 0.3); return; }
  ctx.smooth();
  ctx.albedo(ctx.lod <= 1 && ctx.quality !== "low" && ctx.device?.quality !== "low" ? "cdn/texture-burlap-sandbag-coarse-weave.png" : null);
  for (let r = 0; r < rows; r++) {
    const off = r % 2 ? 0.27 : 0, w = 0.56;
    for (let x = -len / 2 + off; x < len / 2 - 0.1; x += w) {
      const cx = Math.min(x + w / 2, len / 2 - w / 2), shade = 0.5 + ctx.random() * 0.08;
      ctx.color(ctx.lod <= 1 ? `oklch(${shade + 0.4} 0.03 72)` : `oklch(${shade} 0.05 72)`);
      blob(ctx, cx, 0.1 + r * 0.19, (ctx.random() - 0.5) * 0.04, 0.3, 0.11, 0.32, 6, 4);
    }
  }
}
export function collider(ctx) {
  const len = ctx.params?.len ?? 4, rows = ctx.params?.rows ?? 5;
  return { kind: "box", width: len, height: rows * 0.19, depth: 0.62, center: [0, rows * 0.095, 0] };
}
