import MR from "./data/royale.yml";
// One way every hit lands on a soldier: armor soaks half a body hit, a helmet halves a head hit (shop.yml).
// t: the soldier's handle; dmg: raw; head: a head hit; pierce: 0..1 armor ignored (the sniper).
export function hurt(t, dmg, head, pierce = 0) {
  const st = t.state, ar = st.armor ?? 0;
  if (st.god) return 0; // console: god
  let d = dmg;
  // CONFLICT ZONE: a vest or helmet of a level soaks its share until its durability is spent (royale.yml)
  const g = head ? st.mrHelmet : st.mrArmor;
  if (g && g.dur > 0) { const L = head ? MR.helmet : MR.armor, soak = Math.min(g.dur, d * (L[g.lvl]?.soak ?? 0) * (1 - pierce * 0.5)); d -= soak; st[head ? "mrHelmet" : "mrArmor"] = { lvl: g.lvl, dur: Math.max(0, Math.round(g.dur - soak)) }; st.hp -= d; return d; }
  if (ar > 0 && (!head || st.helmet)) { const soak = Math.min(ar, dmg * 0.5 * (1 - pierce)); d = dmg - soak; st.armor = Math.max(0, Math.round(ar - soak)); }
  st.hp -= d;
  return d;
}
