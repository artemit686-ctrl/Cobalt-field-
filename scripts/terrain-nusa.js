// НУСА (CONFLICT ZONE, creator 2026-12-07 «огроменная карта, горы на которые можно забраться, 5 кратеров с фиолетовыми кристаллами»).
// A kilometre of steppe and taiga clearings, x/z −500..500. Four mountain massifs you can walk up (slopes held under ~30°),
// five crater bowls with a drill pad at each centre (y of the pad = CRATER floor), flat pads for inserts, exits and the camps.
// Her picks: massif peaks 55–75 m, crater radius 26 m, floor 6 m under the plain, rim 2.5 m above it.
const c01 = (v) => Math.min(1, Math.max(0, v));
export const MOUNTS = [[-310, -290, 150, 72], [320, -260, 140, 64], [-290, 300, 135, 58], [300, 310, 150, 75]]; // x, z, radius, peak
export const CRATERS = [[70, -40], [-170, 30], [200, 110], [-40, 220], [130, -230]]; // creator: 5 small craters
export const CR = 26, CR_DEPTH = 6, CR_RIM = 2.5;
const PADS = [[-430, -430, 14], [430, -430, 14], [-430, 430, 14], [430, 430, 14], // inserts
  [0, -440, 12], [440, 0, 12], [-440, 40, 12], // exits
  [-20, 40, 40], [-200, -150, 28], [190, -80, 26], [80, 250, 26], [-250, 160, 22], [-390, -10, 24]]; // посёлок, лесопилка, база геологов, ферма, вышка связи, вход в шахту
function mountain(x, z, noise, so) {
  let h = 0;
  for (const [mx, mz, r, pk] of MOUNTS) {
    const dx = x - mx, dz = z - mz, d2 = dx * dx + dz * dz; if (d2 > r * r * 1.3) continue;
    const d = Math.sqrt(d2) / r, wob = 1 + 0.18 * noise.fbm2({ x, z, frequency: 1 / 70, octaves: 2, seed: so(11) });
    const t = c01(1 - d * wob); // 0 at the foot, 1 at the top
    const shape = t * t * (3 - 2 * t); // a smooth cone you can climb
    const crag = Math.abs(noise.fbm2({ x, z, frequency: 1 / 18, octaves: 2, seed: so(12) })) * 5 * t;
    h = Math.max(h, shape * pk + crag);
  }
  return h;
}
function pad(x, z) { let f = 0; for (const [px, pz, r] of PADS) { const dx = x - px, dz = z - pz, R = r + 14; if (Math.abs(dx) > R || Math.abs(dz) > R) continue; f = Math.max(f, c01((R - Math.hypot(dx, dz)) / 14)); } return f; }
export function crater(x, z) { // { k: 0..1 inside the bowl, rim height } of the nearest crater
  for (const [cx, cz] of CRATERS) { const d = Math.hypot(x - cx, z - cz); if (d > CR + 14) continue;
    const u = d / CR; const bowl = u < 1 ? -CR_DEPTH * (1 - u * u) + (u < 0.22 ? CR_DEPTH * (1 - u / 0.22) * 0 : 0) : 0;
    const rim = CR_RIM * Math.exp(-((u - 1) * (u - 1)) / 0.025);
    const floor = u < 0.2 ? -CR_DEPTH * (1 - 0.04) : bowl; // a flat drill pad in the middle
    return { h: floor + rim, k: c01(1.15 - u), stain: c01(1.5 - u) }; }
  return null;
}
function H(noise, so, x, z) {
  const fl = pad(x, z);
  let h = 0;
  if (fl < 1) {
    const roll = noise.fbm2({ x, z, frequency: 1 / 120, octaves: 3, seed: so(1) }) * 7;
    const fine = Math.abs(noise.fbm2({ x, z, frequency: 1 / 30, octaves: 2, seed: so(2) })) * 1.5;
    const gully = Math.max(0, 1 - Math.abs(noise.fbm2({ x, z, frequency: 1 / 90, octaves: 1, seed: so(4) })) * 7) * 3;
    h = (roll + fine - gully) * (1 - fl) + mountain(x, z, noise, so) * (1 - fl * 0.9);
  }
  const c = crater(x, z); if (c) h = h * (1 - c.k) + c.h;
  const edge = Math.max(Math.abs(x), Math.abs(z));
  return h + 22 * c01((edge - 470) / 25); // the world's edge rises into hills
}
export function heightAt(ctx) { return H(ctx.noise, ctx.seedOffset, ctx.x, ctx.z); }
export function materialAt(ctx) {
  const { x, z, noise, seedOffset: so } = ctx;
  const h = H(noise, so, x, z), sl = Math.abs(H(noise, so, x + 0.8, z + 0.8) - h);
  const n = noise.fbm2({ x, z, frequency: 1 / 11, octaves: 2, seed: so(3) });
  const c = crater(x, z), stain = c ? c.stain : 0;
  const rock = c01((sl - 0.45) * 3 + n * 0.5 + c01((h - 40) / 20)) * (1 - stain * 0.6);
  const dirt = c01(pad(x, z) * 0.9 + n * 0.5 - 0.15) * (1 - rock);
  const crystal = c01(stain * 0.8 - n * 0.3) * (1 - rock * 0.5);
  return { grass: Math.max(0, 1 - rock - dirt - crystal), dirt, rock, crystal };
}
