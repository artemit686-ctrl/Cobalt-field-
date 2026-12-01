// СЕВЕР-9 (CONFLICT ZONE raid, 2026-12-01): a snowy coastal plateau. Every district stands on a flat pad at y 0,
// roads of packed snow join them, rolling drifts and rock outcrops between, the frozen bay south of z ≈ 98 at y −1.2,
// a natural ridge past ±140 (pressure ridges of ice on the sea side). Pads mirror the layout in cells/*.scene.
const c01 = (v) => Math.min(1, Math.max(0, v));
export const ICE = -1.2;
const CIRC = [[0, -2, 64], // ЯДРО: the walled base (creator 2026-12-01), ring wall at r 60 stands on this pad
  [-100, -22, 32], [15, -100, 30], [-125, 35, 10], [-130, -128, 9], [132, -128, 9], [-133, 72, 9], [133, 80, 9]];
const RECT = [[66, -134, 124, 56], [-78, 60, 38, 97]]; // airstrip (runway, hangar, tower) · harbour shore
const ROADS = [[[44, -6], [72, -12]], [[4, 44], [4, 64]], [[-46, -6], [-72, -16]], [[6, -48], [12, -72]], [[-108, 6], [-124, 30]], [[-72, 62], [-98, 8]], [[66, -92], [42, -100]], [[36, 58], [66, 40]]];
function segD(x, z, [ax, az], [bx, bz]) { const dx = bx - ax, dz = bz - az, t = c01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - ax - t * dx, z - az - t * dz); }
export function coast(x) { return 98 + 7 * Math.sin(x / 19) * c01((Math.abs(x + 20) - 58) / 15); }
function flat(x, z) {
  let f = 0;
  for (const [cx, cz, r] of CIRC) { const dx = x - cx, dz = z - cz, R = r + 12, d2 = dx * dx + dz * dz; if (d2 >= R * R) continue; f = Math.max(f, c01((R - Math.sqrt(d2)) / 12)); if (f >= 1) return 1; } // cheap: skip far pads
  for (const [x0, z0, x1, z1] of RECT) { const d = Math.max(x0 - x, x - x1, z0 - z, z - z1, 0); f = Math.max(f, c01((10 - d) / 10)); }
  return f;
}
const RBOX = ROADS.map(([[ax, az], [bx, bz]]) => [Math.min(ax, bx) - 8, Math.max(ax, bx) + 8, Math.min(az, bz) - 8, Math.max(az, bz) + 8]);
function road(x, z) { let d = 99; for (let i = 0; i < ROADS.length; i++) { const b = RBOX[i]; if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) continue; d = Math.min(d, segD(x, z, ROADS[i][0], ROADS[i][1])); } return c01((8 - d) / 5); }
function H(noise, so, x, z) {
  const fl = Math.max(flat(x, z), road(x, z) * 0.9); // pads and roads first: a flat pad skips the noise
  let h = 0;
  if (fl < 1) {
    const n = noise.fbm2({ x, z, frequency: 1 / 60, octaves: 3, seed: so(1) });
    const drift = Math.abs(noise.fbm2({ x, z, frequency: 1 / 22, octaves: 2, seed: so(2) }));
    const ditch = Math.max(0, 1 - Math.abs(noise.fbm2({ x, z, frequency: 1 / 45, octaves: 1, seed: so(4) })) * 9); // frozen gullies
    h = (Math.max(0, n + 0.15) * 9 + drift * 1.6 - ditch * 1.4) * (1 - fl);
  }
  const c = coast(x), sea = c01((z - c) / 5); // the shore drops to the bay ice
  h = h * (1 - sea) + ICE * sea + (sea >= 1 ? Math.abs(noise.fbm2({ x, z, frequency: 1 / 9, octaves: 1, seed: so(5) })) * 0.15 : 0);
  const edge = Math.max(Math.abs(x), Math.abs(z));
  return h + (z > c + 5 ? 4 : 9) * c01((edge - 140) / 10) + 2 * c01((edge - 150) / 8);
}
export function heightAt(ctx) { return H(ctx.noise, ctx.seedOffset, ctx.x, ctx.z); }
export function materialAt(ctx) {
  const { x, z, noise, seedOffset: so } = ctx;
  const h = H(noise, so, x, z), sl = Math.abs(H(noise, so, x + 0.7, z + 0.7) - h); // one diagonal sample, not two
  const n = noise.fbm2({ x, z, frequency: 1 / 10, octaves: 2, seed: so(3) });
  const ice = c01((z - coast(x) - 3) / 2);
  const rock = c01((sl - 0.32) * 4 + n * 0.6) * (1 - ice);
  const packed = c01(road(x, z) * 1.3 + flat(x, z) * 0.35 + n * 0.4 - 0.2) * (1 - rock) * (1 - ice);
  return { snow: Math.max(0, 1 - rock - packed - ice), packed, rock, ice };
}
