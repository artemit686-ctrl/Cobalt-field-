// ТУМАННАЯ ГАВАНЬ (CONFLICT ZONE, 2026-12-01): a flat port on y 0 (every district pad, road and exit), rubble mounds and a
// drainage ditch in the waste between, the quay edge at z 112.5 dropping to a sea floor of -6, a berm past ±140 on land.
const c01 = (v) => Math.min(1, Math.max(0, v));
// district pads [x0, z0, x1, z1]: kept at 0, eased over 10 m
const PADS = [[-55, -48, 55, 68], [-150, 66, 150, 113], [60, -20, 118, 48], [-140, -140, -78, 110], [55, -140, 140, -52], [-80, -140, 25, -82], [-140, -140, -110, -100], [110, 60, 140, 100]];
const ROADS = [[-7, -150, 7, 70], [-150, -66, 150, -54], [55, -60, 68, 70], [-80, 20, -50, 30]];
function inRect(x, z, r, m) { const dx = Math.max(r[0] - x, 0, x - r[2]), dz = Math.max(r[1] - z, 0, z - r[3]); return c01(1 - Math.hypot(dx, dz) / m); }
function flatness(x, z) { let f = 0; for (const r of PADS) f = Math.max(f, inRect(x, z, r, 10)); for (const r of ROADS) f = Math.max(f, inRect(x, z, r, 5)); return f; }
export function heightAt(ctx) {
  const { x, z, noise, seedOffset } = ctx;
  if (z > 112.5) return -6 + noise.fbm2({ x, z, frequency: 1 / 30, octaves: 2, seed: seedOffset(4) }) * 0.8; // harbour floor
  const n = noise.fbm2({ x, z, frequency: 1 / 40, octaves: 3, seed: seedOffset(1) });
  const mounds = Math.max(0, n) * 6 + Math.abs(noise.fbm2({ x, z, frequency: 1 / 14, octaves: 2, seed: seedOffset(2) })) * 0.9;
  const ditch = (z > -45 && z < 62 ? c01((3.2 - Math.abs(x + 67)) / 3.2) : 0) * 1.3; // the drainage ditch between rail yard and terminal
  const keep = 1 - flatness(x, z);
  const edge = Math.max(Math.abs(x), -z);
  return (mounds - ditch) * keep + 4 * c01((edge - 140) / 9);
}
export function materialAt(ctx) {
  const { x, z, noise, seedOffset } = ctx;
  const n = noise.fbm2({ x, z, frequency: 1 / 11, octaves: 2, seed: seedOffset(3) });
  const f = flatness(x, z);
  const rail = x < -78 && x > -140 && z < 110 ? 1 : 0;
  const quay = z > 66 ? 1 : 0;
  const ballast = rail * f * c01(0.7 + n);
  const slabs = quay * f;
  const asphalt = c01(f * 1.2 + n * 0.3) * (1 - ballast) * (1 - slabs);
  const mud = c01((n + 0.25) * 1.6) * (1 - f);
  return { asphalt, slabs, ballast, mud: mud * (1 - asphalt), grass: Math.max(0, 1 - asphalt - slabs - ballast - mud) };
}
