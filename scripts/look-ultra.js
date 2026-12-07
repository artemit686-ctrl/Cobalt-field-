// ULTRA look (creator 2026-11-29 «ультра HDR», 2026-12-07 «графику на ультра, как на Unreal Engine 5», «полный реализм»).
// low / medium: the plain frame, so the tablet stays fast (rulings #5453 / #5199). high: grade + contact shadows.
// ultra: + volumetric air marched through the lamps and the sun, film grain.
import { grade, vignette, grain } from "builtin/postfx";
import { vec2, vec3, vec4, float, Loop, mix, select, smoothstep, mx_noise_float, cameraPosition, screenUV, time, deltaTime } from "builtin/tsl";
import { sunDirection, sunRadiance, ambientRadiance, sunVisibility, lightsAt, windTravel } from "builtin/lighting";

const TAPS = 10;

// contact shadows: corners, under props, where a body meets the floor (screen-space ambient occlusion)
function occlusion(ctx) {
  const t = ctx.target("ao", { scale: 0.5 });
  const raw = ctx.pass(t, (uv) => {
    const z = ctx.viewZAt(uv), dist = z.negate();
    const px = uv.mul(t.size);
    const n = px.dot(vec2(0.06711056, 0.00583715)).fract().mul(52.9829189).fract(); // per-pixel jitter
    const rad = float(ctx.param("aoRadius", 0.55)).div(dist.max(0.4)).min(0.07);
    let occ = float(0);
    for (let i = 0; i < TAPS; i++) {
      const a = (i / TAPS) * Math.PI * 2 * 2.4;
      const off = vec2(Math.cos(a), Math.sin(a) * 1.8).mul(rad.mul(n.mul(0.5).add((i + 1) / TAPS)));
      const dz = ctx.viewZAt(uv.add(off)).sub(z); // > 0: the neighbour stands in front
      const range = dist.mul(0.08).add(0.25);
      occ = occ.add(smoothstep(0.02, 0.2, dz).mul(float(1).sub(smoothstep(range, range.mul(2.5), dz))));
    }
    const ao = float(1).sub(occ.div(TAPS).mul(ctx.param("aoStrength", 0.85))).clamp(0, 1);
    return vec4(vec3(select(dist.greaterThan(250), float(1), ao)), 1);
  });
  // a small blur hides the jitter
  let s = raw.sample(screenUV);
  for (const [x, y] of [[-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5]]) s = s.add(raw.sample(screenUV.add(vec2(x, y).div(t.size))));
  return s.x.div(5);
}

// volumetric air: lamp halos and sun shafts you walk through
function air(ctx, c) {
  const size = { width: 640, height: 360 }, now = ctx.target("air", size), mist = ctx.target("mist", size);
  const reach = (uv) => { const ray = ctx.worldPosition(uv).sub(cameraPosition); return ray.normalize().mul(ray.length().min(ctx.param("mistReach", 50))); };
  const a = ctx.pass(now, (uv) => {
    const ray = reach(uv), dir = ray.normalize(), dt = ray.length().div(16);
    const start = uv.mul(now.size).dot(vec2(0.0671, 0.0058)).fract().mul(52.98).add(time.mul(7.31)).fract();
    const toSun = dir.dot(sunDirection).mul(0.5).add(0.5).pow(4).mul(0.6);
    const wind = vec3(windTravel.x, 0, windTravel.y), light = vec3(0).toVar(), clear = float(1).toVar();
    const floorY = ctx.param("mistFloor", 0);
    Loop(16, ({ i }) => {
      const p = cameraPosition.add(dir.mul(float(i).add(start).mul(dt)));
      const fog = ctx.param("density", 0.015).mul(p.y.sub(floorY).max(0).div(-3).exp()).mul(mx_noise_float(p.sub(wind).mul(0.18)).add(1));
      const through = fog.mul(dt).negate().exp();
      light.addAssign(sunRadiance.mul(sunVisibility(p)).mul(toSun).add(ambientRadiance.mul(0.55)).add(lightsAt(p, { shadow: false }).mul(0.35)).mul(clear).mul(float(1).sub(through)));
      clear.mulAssign(through);
    });
    return vec4(light, clear);
  });
  const fog = ctx.pass(mist, (uv) => {
    const at = ctx.previousUv(cameraPosition.add(reach(uv))), seen = at.sub(0.5).abs().lessThanEqual(0.5).all();
    const n = a.sample(uv); let lo = n, hi = n;
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const s = a.sample(uv.add(vec2(x, y).div(now.size))); lo = lo.min(s); hi = hi.max(s); }
    return mix(select(seen, mist.previous.sample(at).clamp(lo, hi), n), n, float(1).sub(deltaTime.mul(-6.5).exp()));
  }).sample(screenUV);
  return c.mul(fog.w).add(fog.rgb);
}

export function look(ctx) {
  const q = ctx.device?.quality ?? ctx.quality;
  if (q !== "high" && q !== "ultra") return ctx.scene;
  let c = ctx.scene.mul(occlusion(ctx));
  if (q === "ultra") c = air(ctx, c);
  c = grade(c, {
    exposure: ctx.param("exposure", 1.06),
    contrast: ctx.param("contrast", 1.14),
    saturation: ctx.param("saturation", 0.96),   // realism: a touch under, not candy
    temperature: ctx.param("temperature", 0.02),
    haze: ctx.param("haze", 0.04),
    lift: -0.012, gamma: 1.04,
  });
  c = vignette(c, ctx.param("vignette", 0.3), { color: [0.01, 0.012, 0.02] });
  if (q === "ultra") c = grain(c, 0.025);
  return c;
}
