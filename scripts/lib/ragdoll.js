// Ragdoll on a kill (creator's ask, 2026-11-28): the body goes limp and is thrown along the shot.
// push (N·s) rides the victim's state from the shooter: hitPow, written beside hitFrom.
// A soldier is ~80 kg: 250 N·s ≈ 3 m/s back. Her picks: up 0.35 of the push, a headshot +30 %.
export const pushOf = (dmg) => Math.max(160, Math.min(600, 100 + dmg * 5));
export function knock(b) {
  const st = b.state, f = st.hitFrom, p = b.feetPosition, pow = (st.hitPow ?? 220) * (st.lastBy?.head ? 1.3 : 1);
  let dx = 0, dz = 1;
  if (f) { dx = p.x - f.x; dz = p.z - f.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
  b.anim.die = null;
  b.ragdoll = { impulse: { x: dx * pow, y: pow * 0.35, z: dz * pow }, settleSeconds: 2 };
}
export function standUp(b) { if (b.ragdoll) b.ragdoll = null; }
