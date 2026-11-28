// МИРАЖ ground: dead flat (y 0) everywhere inside the town walls; only the surface changes:
// worn paving in the streets and plazas, drifted sand along the walls, cracked earth patches.
const c01 = (v) => Math.min(1, Math.max(0, v));
export function heightAt() { return 0; }
export function materialAt(ctx) {
  const { x, z, noise, seedOffset } = ctx;
  const n = noise.fbm2({ x, z, frequency: 1 / 9, octaves: 3, seed: seedOffset(5) });
  const m = noise.fbm2({ x, z, frequency: 1 / 23, octaves: 2, seed: seedOffset(7) });
  const edge = c01((Math.max(Math.abs(x) - 50, Math.abs(z) - 60)) / 10); // sand banked toward the outer walls
  const sand = c01(0.15 + n * 0.9 + edge * 0.8);
  const earth = c01((m - 0.2) * 1.6) * (1 - sand);
  return { sand, earth, paving: Math.max(0, 1 - sand - earth) };
}
