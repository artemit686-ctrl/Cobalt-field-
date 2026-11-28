// Every lit surface in this world is shaded by this one function. The engine hands it the surface
// and the lights that reach it — the sun with its shadow, every placed light with its falloff and
// shadow, the sky's ambient — and takes back a color. This file is the standard model (Cook-Torrance
// GGX + Lambert, the math a PBR engine runs). Edit a line and every surface follows; delete one and
// see what it did. Toon, flat, hatching: the "looks" skill shows each as a few edits of this file.
import { dot, max, mix, normalize, pow, clamp, float, vec3, oneMinus, PI } from "builtin/tsl";

export function lighting(surface, lights) {
  const { albedo, normal: N, view: V, roughness, metalness } = surface;
  // f0: how much a surface reflects head-on — 4% for anything that is not metal, its own color for metal.
  const f0 = mix(vec3(0.04), albedo, metalness);

  // One call per light that reaches this point. light.direction points at the light; light.radiance is
  // its color × intensity after falloff and shadow (light.color and light.shadow are the two halves);
  // light.specular is the share of it the highlight takes (1 unless the light sets less).
  // Cheap on a phone's GPU: Lambert diffuse plus a Blinn highlight whose tightness follows roughness.
  const shin = float(2).div(max(roughness.mul(roughness), 0.02));
  const direct = lights.each((light) => {
    const L = light.direction;
    const NdotL = max(dot(N, L), 0);
    const NdotH = max(dot(N, normalize(V.add(L))), 0);
    const spec = f0.mul(pow(NdotH, shin).mul(shin.add(2).mul(1 / 8)));
    const diffuse = albedo.mul(oneMinus(metalness)).div(PI);
    return diffuse.add(spec.mul(light.specular)).mul(light.radiance).mul(NdotL);
  });

  // The sky and the ambient, on the diffuse and on f0; the environment reflection the engine folded for this surface.
  const ambient = albedo.mul(oneMinus(metalness)).add(f0).mul(lights.ambient).mul(1 / Math.PI);
  return direct.add(ambient.add(lights.environment).mul(surface.occlusion));
}
