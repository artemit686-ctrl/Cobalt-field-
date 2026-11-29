// ЗВАНИЯ: experience from the fight (creator's ok, 2026-11-29). Her numbers: a kill 10, a headshot +5,
// a won match 60, a lost one 20; ~10 kills reach the first rank. Each rank from Ефрейтор opens one skin, in SKIN_ORDER.
export const XP = { kill: 10, head: 5, win: 60, loss: 20 };
export const RANKS = [
  { name: "РЯДОВОЙ", xp: 0, mark: "▫" },
  { name: "ЕФРЕЙТОР", xp: 100, mark: "▪" },
  { name: "МЛ. СЕРЖАНТ", xp: 250, mark: "❯" },
  { name: "СЕРЖАНТ", xp: 500, mark: "❯❯" },
  { name: "СТ. СЕРЖАНТ", xp: 850, mark: "❯❯❯" },
  { name: "СТАРШИНА", xp: 1300, mark: "⧫" },
  { name: "ПРАПОРЩИК", xp: 1900, mark: "★" },
  { name: "ЛЕЙТЕНАНТ", xp: 2700, mark: "★★" },
  { name: "КАПИТАН", xp: 3800, mark: "★★★" },
  { name: "МАЙОР", xp: 5200, mark: "✪" },
];
export function rankOf(xp = 0) { let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1].xp) i++; return i; }
// the skin at SKIN_ORDER[i] opens at rank i + 1
export const skinRank = (order, k) => (k ? order.indexOf(k) + 1 : 0);
