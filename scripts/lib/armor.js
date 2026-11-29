// One way every hit lands on a soldier: armor soaks half a body hit, a helmet halves a head hit (shop.yml).
// t: the soldier's handle; dmg: raw; head: a head hit; pierce: 0..1 armor ignored (the sniper).
export function hurt(t, dmg, head, pierce = 0) {
  const st = t.state, ar = st.armor ?? 0;
  if (st.god) return 0; // console: god
  let d = dmg;
  if (ar > 0 && (!head || st.helmet)) { const soak = Math.min(ar, dmg * 0.5 * (1 - pierce)); d = dmg - soak; st.armor = Math.max(0, Math.round(ar - soak)); }
  st.hp -= d;
  return d;
}
