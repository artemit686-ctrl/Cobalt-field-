// ULTRA HDR look (creator's ask, 2026-11-29: «Сделай ультра HDR графику»).
// Only on high and ultra quality: low and medium keep the plain frame, so the tablet stays fast
// (rulings #5453 / #5199: simplified on minimum, full realism on maximum).
import { grade, vignette, grain } from 'builtin/postfx';
export function look(ctx) {
  const q = ctx.device?.quality ?? ctx.quality;
  if (q !== 'high' && q !== 'ultra') return ctx.scene;
  let c = grade(ctx.scene, {
    exposure: ctx.param('exposure', 1.08),
    contrast: ctx.param('contrast', 1.18),     // deep blacks, bright highlights: the HDR punch
    saturation: ctx.param('saturation', 1.12),
    temperature: ctx.param('temperature', 0.03),
    haze: ctx.param('haze', 0.04),
  });
  c = vignette(c, ctx.param('vignette', 0.28), { color: [0.01, 0.012, 0.02] });
  if (q === 'ultra') c = grain(c, 0.03);       // film grain on ultra alone
  return c;
}
