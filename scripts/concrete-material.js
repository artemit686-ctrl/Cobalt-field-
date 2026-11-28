// Perimeter concrete. Lowest graphics level: flat painted colour, no picture. Higher: the weathered concrete picture,
// projected in world metres (params.scale tiles per metre) so long walls never stretch it.
import { MeshStandardNodeMaterial } from "builtin/three";
import { color, positionWorld, normalWorld, abs, mix, step, float } from "builtin/tsl";
export function material(ctx) {
  const m = new MeshStandardNodeMaterial();
  m.roughness = 0.95; m.metalness = 0;
  const tint = color(ctx.params?.tint ?? "oklch(0.7 0.03 70)");
  if (ctx.device.quality === "low") { m.colorNode = tint; return m; }
  const t = ctx.texture("cdn/texture-weathered-concrete-wall.png");
  const s = float(ctx.params?.scale ?? 0.5);
  const n = abs(normalWorld);
  const side = mix(t.sample(positionWorld.zy.mul(s)), t.sample(positionWorld.xy.mul(s)), step(n.x, n.z));
  const top = t.sample(positionWorld.xz.mul(s));
  m.colorNode = mix(side, top, step(0.7, n.y)).rgb.mul(tint).mul(2.2);
  return m;
}
