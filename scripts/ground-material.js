// The ground's material. On the lowest graphics level: plain ground colour, no pictures, no relief.
// Higher levels draw the full textured sand, gravel and rock.
import { MeshStandardNodeMaterial } from "builtin/three";
export function material(ctx) {
  const m = new MeshStandardNodeMaterial();
  m.roughness = 0.95; m.metalness = 0;
  if (ctx.device.quality === "low") return m; // no colorNode: the ground's own averaged colour, nothing sampled
  const g = ctx.terrain.ground;
  m.colorNode = g.color; m.normalNode = g.normal; m.roughnessNode = g.roughness; m.metalnessNode = g.metalness; m.emissiveNode = g.emissive;
  return m;
}
