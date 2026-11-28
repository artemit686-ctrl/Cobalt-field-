// A sandbag wall: params.len metres long along x, params.rows bags high (0.19 m each), staggered, burlap.
import { blob, box } from "./shapes.js";
export function geometry(ctx) {
  const len = ctx.params?.len ?? 4, rows = ctx.params?.rows ?? 5;
  ctx.roughness(1);
  if (ctx.lod >= 3) { ctx.color("#9a8462"); box(ctx, -len / 2, 0, -0.32, len / 2, rows * 0.19, 0.32); return; }
  ctx.albedo("cdn/texture-burlap-sandbag-cloth.png");
  ctx.smooth();
  for (let r = 0; r < rows; r++) {
    const off = r % 2 ? 0.27 : 0, w = 0.56;
    for (let x = -len / 2 + off; x < len / 2 - 0.1; x += w) {
      const cx = Math.min(x + w / 2, len / 2 - w / 2), shade = 0.85 + ctx.random() * 0.15;
      ctx.color(`oklch(${0.9 * shade} 0.04 75)`);
      for (const z of [-0.16, 0.16]) blob(ctx, cx, 0.1 + r * 0.19, z + (ctx.random() - 0.5) * 0.03, 0.3, 0.11, 0.17, 8, 5);
    }
  }
}
export function collider(ctx) {
  const len = ctx.params?.len ?? 4, rows = ctx.params?.rows ?? 5;
  return { kind: "box", width: len, height: rows * 0.19, depth: 0.62, center: [0, rows * 0.095, 0] };
}
