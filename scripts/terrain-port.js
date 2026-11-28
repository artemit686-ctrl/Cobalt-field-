// ПОРТ: one flat paved yard inside the wall (painted lines lie on it), the ground beyond the
// wall falls off to the harbour on the west and stays low elsewhere. No ridges inside.
const c01 = (v) => Math.min(1, Math.max(0, v));
export function heightAt(ctx) {
  const { x, z, noise, seedOffset } = ctx;
  const out = Math.max(Math.abs(x) - 57, Math.abs(z) - 77, 0); // 0 inside the wall
  if (out === 0) return 0;
  if (x < -57) return -3.2 * c01((-57 - x) / 2); // the quay drops to the seabed
  return 0.6 * c01(out / 8) * (0.6 + 0.4 * noise.fbm2({ x, z, frequency: 1 / 30, octaves: 2, seed: seedOffset(1) }));
}
export function materialAt(ctx) {
  const { x, z, noise, seedOffset } = ctx;
  const n = noise.fbm2({ x, z, frequency: 1 / 11, octaves: 3, seed: seedOffset(5) });
  const quay = c01((-44 - x) * 0.5 + n * 1.2); // concrete apron along the water
  const patch = c01((n - 0.25) * 3) * (1 - quay) * 0.7; // patched, cracked asphalt
  const gravel = c01((Math.max(Math.abs(x) - 54, Math.abs(z) - 74)) * 0.5) * (1 - quay);
  const a = Math.max(0, 1 - quay - patch - gravel);
  return { asphalt: a, patch, concrete: quay, gravel };
}
