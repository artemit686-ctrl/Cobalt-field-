// Dusty compound: a flat floor in the middle, walled all round (no ridges),
// a dry gully cutting north-south on the west flank, low berms and wadi scars.
const c01 = (v) => Math.min(1, Math.max(0, v));
const sstep = (a, b, v) => { const t = c01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export function heightAt(ctx) {
  const { x, z, noise, seedOffset } = ctx;
  // no mountains: the map ends at the perimeter wall (x ±58, z ±78), the ground stays low out to it
  const az = Math.abs(z);
  const ridge = 0, ends = 0;
  // compound floor stays near flat; the noise is only sampled where it shows (r > 30): same ground, a cheaper chunk build
  const r = Math.hypot(x, z * 0.9);
  const w = sstep(30, 60, r);
  const rough = w > 0 ? w * (1.4 * noise.fbm2({ x, z, frequency: 1 / 60, octaves: 3, seed: seedOffset(1) }) + 0.35 * noise.fbm2({ x, z, frequency: 1 / 14, octaves: 2, seed: seedOffset(2) })) : 0;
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
