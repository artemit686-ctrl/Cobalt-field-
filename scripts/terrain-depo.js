// ДЕПО ground: a flat yard (the tracks, shed, sites and spawns dead level), soft snow drifts on the flanks
// rising gently against the perimeter wall (x ±58, z ±78). No ridges inside the wall.
const c01 = (v) => Math.min(1, Math.max(0, v));
const sstep = (a, b, v) => { const t = c01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const FLAT = [[0, 62, 9], [0, -64, 9], [-22, 12, 9], [24, 16, 8]]; // spawns and sites, x z radius
function level(x, z) {
  let k = 1;
  for (const [fx, fz, r] of FLAT) k = Math.min(k, sstep(r, r + 6, Math.hypot(x - fx, z - fz)));
  k = Math.min(k, sstep(13, 17, Math.abs(x))); // the four tracks
  if (x > -33 && x < -11 && z > -12 && z < 36) k = 0; // the engine shed
  if (x > 15 && x < 39 && z > -14 && z < 40) k = Math.min(k, sstep(0, 3, Math.min(x - 15, 39 - x, z + 14, 40 - z))); // wagon yard and dock
  return k;
}
export function heightAt(ctx) {
  const { x, z, noise, seedOffset } = ctx;
  const n1 = noise.fbm2({ x, z, frequency: 1 / 40, octaves: 3, seed: seedOffset(1) });
  const n2 = noise.fbm2({ x, z, frequency: 1 / 11, octaves: 2, seed: seedOffset(2) });
  const drift = 0.55 * n1 + 0.15 * n2; // soft snow, under a metre
  const edge = Math.max(sstep(46, 58, Math.abs(x)), sstep(68, 78, Math.abs(z))) * 1.2; // snow banked against the wall
  return (drift + edge) * level(x, z);
}
export function materialAt(ctx) {
  const { x, z, noise, seedOffset } = ctx;
  const n = noise.fbm2({ x, z, frequency: 1 / 7, octaves: 3, seed: seedOffset(5) });
  const tracks = Math.abs(x) < 12.5 && Math.abs(z) < 56 ? 1 : (Math.abs(x - 19) < 2.6 && z > -14 && z < 40 ? 1 : 0);
  const ballast = c01(tracks * (0.75 + n * 0.6));
  const trodden = c01(1 - Math.min(Math.abs(x - 34), Math.abs(x + 36), Math.abs(z + 32), Math.abs(z - 42)) / 4); // the worn paths
  const mud = c01((n * 1.4 + 0.15 + trodden * 0.7) * (1 - ballast));
  return { ballast, mud: mud * 0.85, snow: Math.max(0, 1 - ballast - mud * 0.85) };
}
