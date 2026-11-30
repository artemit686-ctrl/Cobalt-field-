// СТАРАЯ ЗОНА БЛОКАДЫ (CONFLICT ZONE, 2026-11-30): ground at y 0 inside every district and exit, rolling waste between,
// a raised berm under the perimeter wall. Her picks: districts and radii mirror scripts/lib/data/royale.yml map.
const c01 = (v) => Math.min(1, Math.max(0, v));
const FLAT = [[0, 0, 48], [0, -100, 32], [95, 0, 40], [-95, 10, 32], [0, 95, 38], [115, -115, 20], [-115, 115, 20], [120, 115, 20], [-130, -60, 12], [130, 40, 12], [-40, 135, 12], [40, -135, 12]];
function flatness(x, z) { let f = 0; for (const [cx, cz, r] of FLAT) f = Math.max(f, c01((r + 14 - Math.hypot(x - cx, z - cz)) / 14)); return f; }
function road(x, z) { // the roads joining the districts: a cross and a ring, kept low
  const d = Math.min(Math.abs(x), Math.abs(z), Math.abs(Math.hypot(x, z) - 100));
  return c01((9 - d) / 6);
}
export function heightAt(ctx) {
  const { x, z, noise, seedOffset } = ctx;
  const n = noise.fbm2({ x, z, frequency: 1 / 70, octaves: 3, seed: seedOffset(1) });
  const hills = Math.max(0, n) * 7 + Math.abs(noise.fbm2({ x, z, frequency: 1 / 25, octaves: 2, seed: seedOffset(2) })) * 1.2;
  const keep = 1 - Math.max(flatness(x, z), road(x, z) * 0.85);
  const edge = Math.max(Math.abs(x), Math.abs(z));
  return hills * keep + 3 * c01((edge - 140) / 8);
}
export function materialAt(ctx) {
  const { x, z, noise, seedOffset } = ctx;
  const n = noise.fbm2({ x, z, frequency: 1 / 12, octaves: 2, seed: seedOffset(3) });
  const r = road(x, z), urban = flatness(x, z);
  const gravel = c01(r * 1.2 + urban * 0.5 + (n - 0.3));
  const mud = c01((n + 0.2) * 1.4) * (1 - gravel);
  return { grass: Math.max(0, 1 - gravel - mud), gravel, mud };
}
