// ПОСЁЛОК НЕРПА (CONFLICT ZONE). North is −z. Sea to the south (z > ~95), the river along the north (z ≈ −138, a mark),
// the swamp lowland west (x < −100), the wooden slope rising north-east, the cape high in the south-east.
// Every building stands on a PAD: flat at its level inside the rect, blended over FALL m; the cells read the same levels.
const c01 = (v) => Math.min(1, Math.max(0, v));
const FALL = 9;
// [x0, z0, x1, z1, level]
export const PADS = [
  [-32, -30, 38, 24, 1.0],            // ЗАВОД: hall, cold store, yard
  [-98, -44, -44, 12, 2.0],           // ПЛОЩАДЬ: сельсовет, магазин, statue
  [-112, 50, 92, 82, 1.0],            // БЕРЕГ: sheds, net racks, the jetty roots
  [96, 90, 141, 141, 4.0],            // МЫС: lighthouse, keeper's house
  // СЛОБОДА terraces (houses each on their own shelf)
  [46, -64, 64, -46, 3.4], [66, -66, 84, -48, 3.6], [91, -63, 109, -45, 3.4], [112, -66, 130, -48, 3.7],
  [50, -92, 70, -74, 5.6], [78, -94, 98, -76, 5.8], [103, -94, 124, -74, 6.0],
  [56, -118, 76, -100, 7.6], [82, -120, 106, -100, 7.8], [36, -120, 54, -100, 7.0],
  // exits and inserts
  [-140, -66, -116, -50, 0.8], [10, -131, 30, -112, 1.6],
  [-136, -113, -118, -95, 0.9], [124, -26, 142, -8, 2.4], [-134, 46, -116, 64, 1.2], [-40, -134, -22, -116, 1.5],
];
// road centrelines [x0, z0, x1, z1, width]
const ROADS = [
  [-44, -6, -32, -6, 7], [-130, -58, -98, -30, 6], [20, -30, 20, -112, 6], [36, -18, 58, -50, 5], [58, -50, 92, -84, 4], [92, -84, 92, -108, 4],
  [0, 24, 0, 52, 6], [-70, 12, -70, 52, 5], [92, 66, 110, 96, 5], [36, 8, 130, -16, 5],
];
function segD(x, z, s) { const [ax, az, bx, bz] = s, dx = bx - ax, dz = bz - az, t = c01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - ax - dx * t, z - az - dz * t); }
export function road(x, z) { let r = 0; for (const s of ROADS) r = Math.max(r, c01((s[4] / 2 + 1.5 - segD(x, z, s)) / 2.5)); return r; }
function ditch(x, z) { let d = 0; for (const s of ROADS) { const e = segD(x, z, s) - s[4] / 2 - 2.2; d = Math.max(d, c01(1 - Math.abs(e) / 1.4)); } return d; }
function pad(x, z) { let best = 0, lv = 0; for (const [x0, z0, x1, z1, l] of PADS) { const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1), f = c01(1 - Math.hypot(dx, dz) / FALL); if (f > best) { best = f; lv = l; } } return [best * best * (3 - 2 * best), lv]; }
function natural(x, z, noise, so) {
  const n = noise.fbm2({ x, z, frequency: 1 / 60, octaves: 3, seed: so(1) });
  const fine = noise.fbm2({ x, z, frequency: 1 / 14, octaves: 2, seed: so(2) });
  let h = 1.4 + Math.max(-0.3, n) * 3.2 + fine * 0.5;
  h += c01((-z - 30) / 90) * 7.5 * c01((x - 26) / 24);           // the slope rising north-east
  const swamp = c01((-96 - x) / 14);                              // west lowland
  h = h * (1 - swamp) + (0.55 + fine * 0.35) * swamp;
  const cape = c01((x - 88) / 12) * c01((z - 70) / 14);
  h = h * (1 - cape) + (4.2 + fine * 0.4) * cape;
  h -= c01((z - 84) / 22) * (h + 2.6) * (1 - cape);              // the shore falls into the sea
  h = Math.min(h, 1.3 + c01((-z - 150) / 6) * 3 + c01((-118 - z) / -10) * 20); // river banks low
  const edge = Math.max(Math.abs(x) - (x < 0 && Math.abs(z + 58) < 7 ? 99 : 0), -z - (z < -145 ? 0 : 0));
  h += 3.5 * c01((Math.max(Math.abs(x), -z) - 141) / 7) * (1 - cape * c01((z - 120) / 10)) * (z < 92 || x > 141 ? 1 : 0) * (edge > -1 ? 1 : 1);
  return h;
}
export function heightAt(ctx) {
  const { x, z, noise, seedOffset } = ctx;
  let h = natural(x, z, noise, seedOffset);
  const r = road(x, z);
  h -= ditch(x, z) * 0.7 * (1 - r);
  const [f, lv] = pad(x, z);
  h = h + (lv - h) * f;
  if (x < -136 && Math.abs(z + 58) < 8) h = Math.min(h, 0.9);     // the swamp road runs out through the berm
  return h;
}
export function materialAt(ctx) {
  const { x, z, noise, seedOffset } = ctx;
  const n = noise.fbm2({ x, z, frequency: 1 / 11, octaves: 2, seed: seedOffset(3) });
  const r = road(x, z), [f] = pad(x, z);
  const cape = c01((x - 88) / 12) * c01((z - 70) / 14);
  const sand = c01((z - 76) / 8) * (1 - cape) * (1 - r);
  const swamp = c01((-96 - x) / 14);
  const gravel = c01(r * 1.3 + f * 0.35 * (n + 0.6)) * (1 - sand);
  const mud = c01(Math.max(swamp * 0.85, (n + 0.15) * 1.3, ditch(x, z) * 0.9)) * (1 - gravel) * (1 - sand);
  return { grass: Math.max(0, 1 - gravel - mud - sand), gravel, mud, sand };
}
