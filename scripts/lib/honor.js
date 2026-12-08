// НАГРАДЫ ЗА ЧЕСТЬ (creator 2026-12-08): ранги сезона, задания недели, очки чести. Data: scripts/lib/data/honor.yml.
// Lives in player.state.mr.hon = { s: season, pts, got: { r1: true }, w: week, k, haul, sec, mg: { m1: true } }.
// What a reward gives stays for good in mr: cpn, cpnP (купоны рулеток), uc, frames, tags, gold, gearFree6, megaFree.
import H from "./data/honor.yml";
export const HONOR = H;
const EPOCH = Date.parse(H.epoch ?? "2026-12-07T21:00:00Z");
const WEEK = 7 * 864e5;
const RN = ["V", "IV", "III", "II", "I"];
// сезон: календарный месяц от старта (8 дек → 8 янв → 8 фев …), номера бесконечно
export function seasonOf(t = Date.now()) {
  const e = new Date(EPOCH); let n = 0;
  const startOf = (k) => Date.UTC(e.getUTCFullYear(), e.getUTCMonth() + k, e.getUTCDate(), e.getUTCHours(), e.getUTCMinutes());
  while (startOf(n + 1) <= t && n < 100000) n++;
  return { n: n + 1, start: startOf(n), end: startOf(n + 1) };
}
export function weekOf(t = Date.now()) { const k = Math.max(0, Math.floor((t - EPOCH) / WEEK)); return { n: k, end: EPOCH + (k + 1) * WEEK }; }
// a read that never writes: the season and the week the numbers belong to
export function honView(mr, t = Date.now()) {
  const S = seasonOf(t), W = weekOf(t), h = mr?.hon ?? {};
  const same = h.s === S.n, wk = same && h.w === W.n;
  return { S, W, pts: same ? h.pts ?? 0 : 0, got: same ? h.got ?? {} : {}, k: wk ? h.k ?? 0 : 0, haul: wk ? h.haul ?? 0 : 0, sec: wk ? h.sec ?? 0 : 0, mg: wk ? h.mg ?? {} : {} };
}
// the writable copy: a new season or week starts its own numbers
export function honOf(mr, t = Date.now()) { const v = honView(mr, t); mr.hon = { s: v.S.n, w: v.W.n, pts: v.pts, got: { ...v.got }, k: v.k, haul: v.haul, sec: v.sec, mg: { ...v.mg } }; return mr.hon; }
// rank by points: { i (rank index), d (0 = V … 4 = I), name, into, need }
export function rankOf(pts) {
  let left = Math.max(0, pts | 0);
  for (let i = 0; i < H.ranks.length - 1; i++) { const st = H.ranks[i].step; for (let d = 0; d < 5; d++) { if (left < st) return { i, d, name: `${H.ranks[i].name} ${RN[d]}`, into: left, need: st, R: H.ranks[i] }; left -= st; } }
  const L = H.ranks.length - 1; return { i: L, d: 0, name: H.ranks[L].name, into: 0, need: 0, R: H.ranks[L], top: true };
}
export const rankName = (i, d = 0) => i >= H.ranks.length - 1 ? H.ranks[H.ranks.length - 1].name : `${H.ranks[i].name} ${RN[d]}`;
export const mProgress = (v, M) => Math.min(M.n, M.kind === "kill" ? v.k : M.kind === "haul" ? v.haul : Math.floor(v.sec / 60));
// what a reward lands as in the account
export function grant(mr, give, season) {
  for (const [k, n] of Object.entries(give ?? {})) {
    if (k === "cpn") mr.cpn = (mr.cpn ?? 0) + n;
    else if (k === "cpnP") mr.cpnP = (mr.cpnP ?? 0) + n;
    else if (k === "uc") mr.uc = (mr.uc ?? 0) + n;
    else if (k === "gold") mr.gold = (mr.gold ?? 0) + n;
    else if (k === "frame") mr.frames = { ...(mr.frames ?? {}), [n]: true };
    else if (k === "tag") mr.tags = { ...(mr.tags ?? {}), ["s" + season]: true };
    else if (k === "gear6") mr.gearFree6 = (mr.gearFree6 ?? 0) + n;
    else if (k === "mega") mr.megaFree = (mr.megaFree ?? 0) + n;
    else if (k === "pts") honOf(mr).pts += n;
  }
}
// a raid's end: frags, what was carried out, minutes spent
export function honRaid(mr, kills, haul, sec) { const h = honOf(mr); h.k += kills | 0; h.haul += Math.max(0, haul | 0); h.sec += Math.max(0, Math.round(sec)); }
