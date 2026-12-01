// ЧАЭС (CONFLICT ZONE raid, 2026-12-01): flat plant ground in the middle, Pripyat's pad north-west, the vehicle graveyard north-east,
// the «Дуга» pad south-east, the red forest's rolling ground south-west, the cooling pond's basin north (water at −1.2), a ridge past ±140.
const c01 = (v) => Math.min(1, Math.max(0, v));
export const POND = { x: 10, z: 100, rx: 38, rz: 24, level: -1.2 };
const CIRC = [[-95, 70, 40], [95, 70, 30], [-135, -130, 9], [135, -135, 9], [-135, 130, 9], [135, 130, 9], [55, 40, 12], [-138, 0, 10], [138, 0, 10]];
const RECT = [[-62, -52, 72, 26], [38, -114, 142, -86]]; // the plant · Дуга
export const ROADS = [[[-138, 0], [-62, 0]], [[-50, 26], [-80, 45]], [[60, 26], [88, 48]], [[40, -52], [80, -88]], [[72, 0], [138, 0]], [[-95, 30], [-95, -55]], [[-60, -52], [-80, -70]]];
function segD(x, z, [ax, az], [bx, bz]) { const dx = bx - ax, dz = bz - az, t = c01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - ax - t * dx, z - az - t * dz); }
function flat(x, z) {
  let f = 0;
  for (const [cx, cz, r] of CIRC) { const dx = x - cx, dz = z - cz, R = r + 12, d2 = dx * dx + dz * dz; if (d2 >= R * R) continue; f = Math.max(f, c01((R - Math.sqrt(d2)) / 12)); if (f >= 1) return 1; }
  for (const [x0, z0, x1, z1] of RECT) { const d = Math.max(x0 - x, x - x1, z0 - z, z - z1, 0); f = Math.max(f, c01((12 - d) / 12)); }
  return f;
}
export function road(x, z) { let d = 99; for (const r of ROADS) d = Math.min(d, segD(x, z, r[0], r[1])); return c01((6 - d) / 3); }
function pondK(x, z) { const u = (x - POND.x) / POND.rx, v = (z - POND.z) / POND.rz; return Math.hypot(u, v); }
function H(noise, so, x, z) {
  const fl = Math.max(flat(x, z), road(x, z) * 0.9);
  let h = 0;
  if (fl < 1) {
    const n = noise.fbm2({ x, z, frequency: 1 / 70, octaves: 3, seed: so(1) });
    const forest = c01(1 - Math.hypot(x + 95, z + 85) / 55); // the red forest's ground rolls harder
    h = (Math.max(0, n + 0.1) * (4 + forest * 5) + Math.abs(noise.fbm2({ x, z, frequency: 1 / 18, octaves: 2, seed: so(2) })) * 0.8) * (1 - fl);
  }
  const k = pondK(x, z); if (k < 1.35) { const bowl = c01((1.35 - k) / 0.35); h = h * (1 - bowl) + (POND.level - 1.8) * bowl; }
  const edge = Math.max(Math.abs(x), Math.abs(z));
  return h + 8 * c01((edge - 140) / 10) + 3 * c01((edge - 150) / 8);
}
export function heightAt(ctx) { return H(ctx.noise, ctx.seedOffset, ctx.x, ctx.z); }
export function materialAt(ctx) {
  const { x, z, noise, seedOffset: so } = ctx;
  const n = noise.fbm2({ x, z, frequency: 1 / 12, octaves: 2, seed: so(3) });
  const asph = c01(road(x, z) * 1.4 - 0.1);
  const plant = (x > -62 && x < 72 && z > -52 && z < 26) || (x > 38 && x < 142 && z > -114 && z < -86) ? 1 : 0;
  const conc = c01(plant * (0.75 + n * 0.5)) * (1 - asph);
  const red = c01(1.4 - Math.hypot(x + 95, z + 85) / 34 + n * 0.3) * (1 - asph); // рыжий лес: needles turned rust
  const mud = c01((1.5 - pondK(x, z)) * 3) * (1 - asph);
  const grass = Math.max(0, 1 - asph - conc - red - mud);
  return { grass, asphalt: asph, conc, red, mud };
}
