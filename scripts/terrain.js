// Dusty valley: a flat compound floor in the middle, ridges climbing east and west,
// a dry gully cutting north-south on the west flank, low berms and wadi scars.
const c01 = (v) => Math.min(1, Math.max(0, v));
const sstep = (a, b, v) => { const t = c01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export function heightAt(ctx) {
  const { x, z, noise, seedOffset } = ctx;
  const n1 = noise.fbm2({ x, z, frequency: 1 / 60, octaves: 3, seed: seedOffset(1) });
  const n2 = noise.fbm2({ x, z, frequency: 1 / 14, octaves: 2, seed: seedOffset(2) });
  // ridges: rise past |x| 60, tall past 110
  const ax = Math.abs(x + 6 * Math.sin(z / 37));
  const ridge = sstep(55, 130, ax) * (26 + 10 * n1) + sstep(90, 200, ax) * 30;
  // far north / south: valley closes gently
  const az = Math.abs(z);
  const ends = sstep(110, 220, az) * 18;
  // compound floor stays near flat
  const r = Math.hypot(x, z * 0.9);
  const rough = sstep(30, 60, r) * (1.4 * n1 + 0.35 * n2);
  // west ridge bank to hold: a long low rise at x≈+38 (east bank) and the gully at x≈-38
  const bank = 2.2 * Math.exp(-((x - 40) ** 2) / 60) * sstep(70, 20, az);
  const gx = -38 + 4 * Math.sin(z / 18);
  const gully = -2.8 * Math.exp(-((x - gx) ** 2) / 10) * sstep(95, 60, az);
  return ridge + ends + rough + bank + gully;
}
export function materialAt(ctx) {
  const { worldHeight, slope, noise, x, z, seedOffset } = ctx;
  const n = noise.fbm2({ x, z, frequency: 1 / 9, octaves: 3, seed: seedOffset(5) });
  const rock = c01((slope - 0.18 + n * 0.08) * 5) + c01((worldHeight - 30) / 15) * 0.5;
  const gravel = c01(0.45 + n * 0.9) * c01(1 - Math.hypot(x, z) / 60) + c01(-worldHeight * 0.6);
  const r = Math.min(1, rock), g = Math.min(1 - r, gravel * 0.8);
  return { rock: r, gravel: g, grass: Math.max(0, 1 - r - g) };
}
