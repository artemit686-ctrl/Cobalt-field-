// Five additions (creator's pick, 2026-11-29): weapon drops, daily tasks, destructible sandbags, the metro knife.
// Her numbers throughout, marked here.
import C from "./data/combat.yml";
import { M4_MODEL, SNIPER_TP, AK_TP, PISTOL_TP, LONG_TP } from "./hold.js";

// ---- ДРОП ОРУЖИЯ: a dead soldier's gun lies where he fell for 20 s; walk up and press ДЕЙСТВИЕ (E) ----
export const WNAME = { m4: "M4", ak74: "АК-74М", mp5: "MP5", saiga: "САЙГА-12", pm: "ПМ", glock: "GLOCK 17", sniper: "СНАЙПЕРКА", pkm: "ПКМ", obrez: "ОБРЕЗ", ksvk: "КСВК" };
const TP = (w) => (w === "sniper" ? SNIPER_TP : w === "ak74" ? AK_TP : PISTOL_TP[w] ?? LONG_TP[w] ?? M4_MODEL);
export const statsOf = (w) => (w === "sniper" || w === "ksvk" ? C[w] : C[w] && w !== "m4" ? { ...C, ...C[w] } : C);
export const DROP_REACH = 1.8; // her pick
export function dropWeapon(ctx, pos, w, mag, reserve) {
  if (!w || !pos) return null;
  const S = statsOf(w);
  const y = (ctx.place.terrain?.heightAt?.(pos.x, pos.z) ?? pos.y) ;
  const at = { x: pos.x + (ctx.random() - 0.5) * 0.4, y: Math.max(y, pos.y - 0.2) + 0.04, z: pos.z + (ctx.random() - 0.5) * 0.4 };
  return ctx.spawn({ feetPosition: at, rotation: { yaw: ctx.random() * 360, pitch: 0, roll: 90 }, model: TP(w), castShadow: false, tags: ["drop"], lifetime: 20, visibleRange: { max: 60 },
    state: { w, mag: mag ?? S.mag, reserve: reserve ?? S.reserve },
    children: [{ feetPosition: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: -90 }, primitive: { kind: "ring", innerRadius: 0.32, outerRadius: 0.38, thetaSegments: 24 }, material: { color: "#ffd27a", emissive: "#ffb84a", emissiveIntensity: 1.2, opacity: 0.55, transparent: true }, castShadow: false }] });
}

// ---- ЕЖЕДНЕВНЫЕ ЗАДАНИЯ: three a day, the same three for everyone, new at midnight UTC; each pays 50 опыта ----
export const DAILY_XP = 50; // her pick
const POOL = [
  { k: "kill", name: "убей 15 врагов", goal: 15 },
  { k: "head", name: "5 убийств в голову", goal: 5 },
  { k: "air", name: "2 убийства в прыжке", goal: 2 },
  { k: "pistol", name: "5 убийств из пистолета", goal: 5 },
  { k: "sniper", name: "3 убийства из снайперки", goal: 3 },
  { k: "win", name: "выиграй матч", goal: 1 },
  { k: "knife", name: "10 ударов ножом в метро", goal: 10 },
];
export function dailyFor(date) {
  let h = 0; for (const c of date) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const idx = [], pool = POOL.map((_, i) => i);
  while (idx.length < 3) { h = (h * 1103515245 + 12345) >>> 0; idx.push(pool.splice(h % pool.length, 1)[0]); }
  return { date, t: idx.map((i) => ({ k: POOL[i].k, name: POOL[i].name, goal: POOL[i].goal, n: 0, done: false })) };
}
// returns the tasks this bump finished (the caller pays the experience)
export function bumpDaily(s, k, n = 1) {
  if (!s.daily?.t) return [];
  const done = [];
  const t = s.daily.t.map((x) => { if (x.k !== k || x.done) return x; const nn = Math.min(x.goal, x.n + n), d = nn >= x.goal; if (d) done.push(x.name); return { ...x, n: nn, done: d }; });
  if (t.some((x, i) => x !== s.daily.t[i])) s.daily = { ...s.daily, t };
  return done;
}

// ---- РАЗРУШАЕМЫЕ УКРЫТИЯ: a sandbag wall loses a row of bags every 120 damage, down to its last row; whole again next round ----
export const ROW_HP = 120; // her pick: four rifle hits a row
const SAND = `fx
pop sand burst=16..24 life=.6..1.1 v=<%n|0,1,0>*(1.5..3)+sdir()*(.8..1.6)+up(1) size=.05..0.1 acc=grav()*.8+drag(1.2) col=<.62,.52,.38> a=1>.7:1>0 sz=$size floor=die r=sprite(soft-disc,alpha)
pop dust burst=5..8 life=1..1.8 v=sdir()*.6+up(.4) size=.4..0.7 acc=buoy(.2)+drag(1.5) col=<.6,.53,.42> a=0>.15:.4>.7:.2>0 sz=$size*(.6>1.8) rot=spin(.2) r=sprite(smoke-puff,alpha)`;
export function hitCover(ctx, t, dmg, pos, n) {
  const pr = t.primitive;
  if (!pr || !String(pr.script ?? "").endsWith("sandbags.js")) return false;
  const rows = pr.params?.rows ?? 5;
  if (t.state.rows0 == null) t.state.rows0 = rows;
  t.state.cdmg = (t.state.cdmg ?? 0) + dmg;
  const want = Math.max(1, t.state.rows0 - Math.floor(t.state.cdmg / ROW_HP));
  if (want < rows) {
    t.primitive = { ...pr, params: { ...(pr.params ?? {}), rows: want } };
    const top = { x: t.feetPosition.x, y: t.feetPosition.y + want * 0.19 + 0.1, z: t.feetPosition.z };
    ctx.emit("fx", { position: top, script: SAND, params: { n: n ?? { x: 0, y: 1, z: 0 } } });
    ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-sandbag-burst-sand-pouring-thud.mp3", position: top, volume: 0.8, maxDistance: 60 });
  } else ctx.emit("fx", { position: pos, script: SAND, params: { n: n ?? { x: 0, y: 1, z: 0 } } });
  return true;
}
export function mendCovers(ctx) {
  for (const c of ctx.query({ tags: ["cover"], center: { x: 0, y: 0, z: 0 }, radius: 600 })) {
    if (c.state?.rows0 == null) continue;
    const o = ctx.getObject(c.id); if (!o?.primitive) continue;
    o.primitive = { ...o.primitive, params: { ...(o.primitive.params ?? {}), rows: c.state.rows0 } };
    o.state.cdmg = 0;
  }
}

// ---- НОЖ В МЕТРО: a swing, a shove, a count; nobody bleeds (creator's ok, 2026-11-29) ----
export const KNIFE = { reach: 2.2, cone: 0.55, cooldownMs: 450, shove: 7, lift: 3.5 }; // her picks
export const KNIFE_SND = { swing: "cdn/moodboard-realistic-gritty/sfx-knife-swing-whoosh-fast.mp3", hit: "cdn/moodboard-realistic-gritty/sfx-knife-hit-body-thud-cloth.mp3" };
export const KNIFE_HIT = `fx
pop puff burst=8..12 life=.25..0.45 v=sdir()*(1.5..3) size=.05..0.09 acc=drag(4) col=<1,.95,.85> a=1>0 sz=$size r=sprite(soft-disc,add)`;
