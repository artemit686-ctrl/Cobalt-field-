// СТРЕЛЬБИЩЕ: a flat range floor, a low berm rising behind the 100 m line, gravel lanes
const c01 = (v) => Math.min(1, Math.max(0, v));
export function heightAt(ctx) {
  const { x, z } = ctx;
  return 3.5 * c01((-108 - z) / 8) + 1.2 * c01((Math.abs(x) - 26) / 10);
}
export function materialAt(ctx) {
  const { x, z, noise, seedOffset } = ctx;
  const n = noise.fbm2({ x, z, frequency: 1 / 9, octaves: 2, seed: seedOffset(3) });
  const lane = c01(1 - Math.abs(((x + 30) % 6 + 6) % 6 - 3) / 1.2) * c01((z + 105) / 2) * c01((12 - z) / 2) * 0.6;
  const gravel = c01(lane + (n - 0.4) * 1.5);
  return { grass: Math.max(0, 1 - gravel), gravel, rock: c01((-110 - z) / 3) };
}
