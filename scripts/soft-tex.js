// A conjured picture on a wall or floor. Low graphics (creator 2026-12-05 «чуть мыльными на низкой, может ФПС повысится»):
// the picture is read from a small mip, soft and cheap to fetch. Medium and up: read whole, as before; ultra untouched.
// params: tex, tint, rough, metal, tile (tiles per metre, world-projected; 0 = the shape's own uv, the picture fits once)
import { MeshStandardNodeMaterial, SRGBColorSpace } from "builtin/three";
import { color, uv, positionWorld, normalWorld, abs, mix, step, float, textureLevel } from "builtin/tsl";
export function material(ctx) {
  const p = ctx.params ?? {}, m = new MeshStandardNodeMaterial();
  m.roughness = p.rough ?? 0.9; m.metalness = p.metal ?? 0;
  if (!p.tex) { m.colorNode = color(p.tint ?? "#888888"); return m; }
  const t = ctx.texture(p.tex); t.colorSpace = SRGBColorSpace;
  const low = ctx.device?.quality === "low" || ctx.quality === "low";
  const read = (c) => (low ? textureLevel(t, c, float(3)) : t.sample(c));
  let col;
  if (p.tile) {
    const s = float(p.tile), n = abs(normalWorld);
    const side = mix(read(positionWorld.zy.mul(s)), read(positionWorld.xy.mul(s)), step(n.x, n.z));
    col = mix(side, read(positionWorld.xz.mul(s)), step(0.7, n.y));
  } else col = read(uv());
  m.colorNode = col.rgb.mul(color(p.tint ?? "#ffffff"));
  return m;
}
