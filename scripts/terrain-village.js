// ДЕРЕВНЯ: a flat autumn village floor inside the palisade (x ±58, z ±78), gentle swells only,
// a dirt main street north-south with two cross lanes, mud by the road edges, yards and the well.
const c01 = (v) => Math.min(1, Math.max(0, v));
const sstep = (a, b, v) => { const t = c01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const roadX = (z) => 1.5 * Math.sin(z / 25);
const flatSpots = [[0, 64, 9], [0, -64, 9], [-20, 10, 8], [22, 14, 8], [-31, 10, 11], [35, 14, 11]];
function flatMask(x, z) {
  let m = 1;
  for (const [fx, fz, r] of flatSpots) m = Math.min(m, sstep(r, r + 6, Math.hypot(x - fx, z - fz)));
  return m;
}
function roadW(x, z) {
  const main = 1 - sstep(2.6, 4.2, Math.abs(x - roadX(z)));
  const cross1 = (1 - sstep(2.2, 3.6, Math.abs(z + 8 - 1.2 * Math.sin(x / 13)))) * (1 - sstep(44, 48, Math.abs(x)));
  const cross2 = (1 - sstep(2.2, 3.6, Math.abs(z - 30 - 1.0 * Math.sin(x / 11)))) * (1 - sstep(44, 48, Math.abs(x)));
  return Math.max(main, cross1, cross2);
}
export function heightAt(ctx) {
  const { x, z, noise, seedOffset } = ctx;
  const n1 = noise.fbm2({ x, z, frequency: 1 / 45, octaves: 3, seed: seedOffset(1) });
  const n2 = noise.fbm2({ x, z, frequency: 1 / 12, octaves: 2, seed: seedOffset(2) });
  const swell = (0.9 * n1 + 0.15 * n2) * flatMask(x, z);
  const edge = 0.8 * sstep(50, 60, Math.abs(x)) + 0.8 * sstep(70, 80, Math.abs(z)); // a soft rise against the palisade
  const rut = -0.12 * roadW(x, z);
  return swell * (1 - 0.7 * roadW(x, z)) + edge + rut;
}
export function materialAt(ctx) {
  const { x, z, noise, seedOffset } = ctx;
  const n = noise.fbm2({ x, z, frequency: 1 / 7, octaves: 3, seed: seedOffset(5) });
  const road = roadW(x, z);
  const yardA = 1 - sstep(5, 9, Math.hypot(x + 20, z - 10));
  const yardB = 1 - sstep(6, 10, Math.hypot(x - 24, z - 14));
  const well = 1 - sstep(2, 5, Math.hypot(x - 2, z - 10));
  const spawn = Math.max(1 - sstep(5, 9, Math.hypot(x, z - 64)), 1 - sstep(5, 9, Math.hypot(x, z + 64)));
  const dirt = c01(Math.max(road, yardA * 0.8, yardB * 0.85, spawn * 0.7) + n * 0.25);
  const ruts = c01((road - 0.3) * 1.4 * c01(0.5 + n * 1.6)) + c01(well * 1.2 + n * 0.3) + c01(yardB * 0.5 * c01(n * 2)) ;
  const m = Math.min(1, ruts * 0.9), d = Math.min(1 - m, dirt * 0.95);
  return { mud: m, dirt: d, grass: Math.max(0, 1 - m - d) };
}
