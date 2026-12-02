import MR from "./data/royale.yml";
// One way every hit lands on a soldier: armor soaks half a body hit, a helmet halves a head hit (shop.yml).
// t: the soldier's handle; dmg: raw; head: a head hit; pierce: 0..1 armor ignored (the sniper).
export function hurt(t, dmg, head, pierce = 0) {
  const st = t.state, ar = st.armor ?? 0;
  if (st.god || st.adminGod || Date.now() < (st.adminShield ?? 0)) return 0; // adminShield: ЩИТ-КУПОЛ // adminGod: the creator's БЕССМЕРТИЕ in the admin panel // console: god
  let d = dmg;
  // CONFLICT ZONE: a vest or helmet of a level soaks its share until its durability is spent (royale.yml)
  const g = head ? st.mrHelmet : st.mrArmor;
  if (g && g.dur > 0) {
    // АКСЕССУАРЫ на бронежилете (creator 2026-12-01): стальная пластина adds to the share soaked, нейлоновый ремень slows the wear
    let plus = 0, slow = 0; if (!head) for (const v of st.raid?.kit?.acc ?? []) { const A = MR.acc?.items?.[v]; plus += A?.soak ?? 0; slow += A?.wear ?? 0; }
    plus += MR.skinStats?.[st.mr?.wearSkin?.[(head ? "helmet:" : "armor:") + g.lvl]]?.soak ?? 0; // СТАЛЬНОЙ ФРОНТ: +защита
    const L = head ? MR.helmet : MR.armor, soak = Math.min(g.dur, d * Math.min(0.95, (L[g.lvl]?.soak ?? 0) + plus) * (1 - pierce * 0.5)); d -= soak;
    st[head ? "mrHelmet" : "mrArmor"] = { lvl: g.lvl, dur: Math.max(0, Math.round((g.dur - soak * (1 - Math.min(0.9, slow))) * 10) / 10) }; st.hp -= d; return d; }
  if (ar > 0 && (!head || st.helmet)) { const soak = Math.min(ar, dmg * 0.5 * (1 - pierce)); d = dmg - soak; st.armor = Math.max(0, Math.round(ar - soak)); }
  st.hp -= d;
  return d;
}
