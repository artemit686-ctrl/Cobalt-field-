// Five additions (creator's pick, 2026-11-29): weapon drops, daily tasks, destructible sandbags, the metro knife.
// Her numbers throughout, marked here.
import C from "./data/combat.yml";
import { M4_MODEL, SNIPER_TP, AK_TP, PISTOL_TP, LONG_TP } from "./hold.js";

// ---- ДРОП ОРУЖИЯ: a dead soldier's gun lies where he fell for 20 s; walk up and press ДЕЙСТВИЕ (E) ----
export const WNAME = { m4: "M4", ak74: "АК-74М", mp5: "MP5", saiga: "САЙГА-12", pm: "ПМ", glock: "GLOCK 17", sniper: "СНАЙПЕРКА", pkm: "ПКМ", obrez: "ОБРЕЗ", ksvk: "КСВК", val: "ВАЛ", aps: "СТЕЧКИН", bizon: "БИЗОН", svd: "СВД" };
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
// РАЗРУШАЕМЫЕ ЯЩИКИ (creator 2026-11-29: «делай 5 ... на всех картах»): a crate, pallet stack or barrel takes bullets,
// throws chips at every hit and bursts at its hp; a new round stands it again (mendCovers). hp is her pick: ~6 rifle hits a crate
export const PROP_HP = { crate: 180, pallets: 240, barrel: 260, drum: 260, door: 150, pane: 1 }; // ДВЕРИ И ОКНА В ДЕРЕВНЕ (creator 2026-11-29): a door ~4 rifle hits, glass the first
const propKind = (id) => { const m = String(id ?? "").match(/(crate|pallets|barrel|drum|door|pane)/); return m ? m[1] : null; };
const CHIPS = `fx
pop chip burst=10..16 life=.6..1.2 v=<%n|0,1,0>*(2..4)+sdir()*(1..2)+up(1.5) size=.03..0.08 spin=-9..9 acc=grav()+drag(.8) col=<.55,.42,.27> a=1>.8:1>0 sz=$size rot=$age*$spin floor=stick r=sprite(stalk,alpha,velocity,.02)
pop dust burst=3..5 life=.6..1 v=sdir()*.5+up(.3) size=.2..0.35 acc=buoy(.2)+drag(1.5) col=<.5,.44,.36> a=0>.2:.35>.7:.15>0 sz=$size*(.6>1.6) rot=spin(.2) r=sprite(smoke-puff,alpha)`;
const BURST = `fx
pop plank burst=22..30 life=1.2..2 v=sdir()*(3..6)+up(3..5) size=.12..0.3 spin=-8..8 acc=grav()+drag(.4) col=<.6,.46,.3> a=1>.85:1>0 sz=$size rot=$age*$spin floor=bounce(.3) r=sprite(stalk,alpha,velocity,.06)
pop chip burst=30..40 life=.8..1.4 v=sdir()*(2..5)+up(2) size=.03..0.07 acc=grav()+drag(.6) col=<.5,.38,.24> a=1>.8:1>0 sz=$size floor=stick r=sprite(soft-disc,alpha)
pop dust burst=8..12 life=1.4..2.4 v=sdir()*1.2+up(.6) size=.6..1.1 acc=buoy(.25)+drag(1.2) col=<.48,.42,.35> a=0>.3:.4>.7:.2>0 sz=$size*(.6>2) rot=spin(.15) r=sprite(smoke-puff,alpha)`;
export function hitProp(ctx, t, dmg, pos, n) {
  const k = propKind(t.id); if (!k || t.state?.broken) return false;
  t.state.pdmg = (t.state.pdmg ?? 0) + dmg;
  const metal = k === "barrel" || k === "drum", glass = k === "pane";
  if (glass) { // the pane goes at the first hit: shards out along the shot, a bright tinkle
    t.state.broken = true; t.state.phys0 = t.physics?.body ?? "static"; t.visible = false; t.physics = "none";
    const P = ctx.place.state; P.brokenProps = [...(P.brokenProps ?? []).filter((x) => x !== t.id), t.id];
    ctx.emit("fx", { position: pos, script: SHARDS, params: { n: n ?? { x: 0, y: 1, z: 0 } } });
    ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-window-glass-shatter-bullet.mp3", position: pos, volume: 0.9, pitch: 0.9 + ctx.random() * 0.2, maxDistance: 60 });
    return true;
  }
  if (t.state.pdmg < PROP_HP[k]) {
    ctx.emit("fx", { position: pos, script: metal ? STRIKE_SPARK : CHIPS, params: { n: n ?? { x: 0, y: 1, z: 0 } } });
    ctx.emit("playSound", { clip: metal ? "cdn/moodboard-realistic-gritty/sfx-bullet-impact-metal-barrel-ping.mp3" : "cdn/moodboard-realistic-gritty/sfx-bullet-impact-wood-crate-splinter.mp3", position: pos, volume: 0.6, pitch: 0.9 + ctx.random() * 0.2, maxDistance: 50 });
    return true;
  }
  const c = t.bounds?.center ?? { x: t.feetPosition.x, y: t.feetPosition.y + 0.5, z: t.feetPosition.z };
  t.state.broken = true; t.state.phys0 = t.physics?.body ?? "static"; t.visible = false; t.physics = "none";
  const P = ctx.place.state; P.brokenProps = [...(P.brokenProps ?? []).filter((x) => x !== t.id), t.id]; // the round mends exactly these
  ctx.emit("fx", { position: c, script: metal ? DENT : BURST });
  ctx.emit("playSound", { clip: metal ? "cdn/moodboard-realistic-gritty/sfx-metal-barrel-burst-clang-tumble.mp3" : "cdn/moodboard-realistic-gritty/sfx-wooden-crate-smash-break-planks-scatter.mp3", position: c, volume: 0.9, maxDistance: 70 });
  ctx.emit("shake", { target: t.id, intensity: 0.2, duration: 0.1 });
  return true;
}
const SHARDS = `fx
pop shard burst=26..36 life=.6..1.2 v=<%n|0,1,0>*-1*(1.5..3)+sdir()*(1..2.5)+up(1) size=.02..0.06 spin=-12..12 acc=grav()+drag(.4) col=<.75,.85,.9> a=.9>.6:.9>0 sz=$size rot=$age*$spin floor=stick r=sprite(stalk,alpha,velocity,.03)
pop glint burst=8..12 life=.15..0.3 v=sdir()*(2..4) size=.03..0.05 col=hdr(3,3.2,3.4) a=1>0 sz=$size r=sprite(ember,add)`;
const STRIKE_SPARK = `fx
pop spark burst=8..14 life=.15..0.35 v=<%n|0,1,0>*(3..6)+sdir()*2 size=.015..0.03 acc=grav()*.5 col=hdr(4,2.6,1) a=1>0 sz=$size r=sprite(ember,add,velocity,.03)`;
const DENT = `fx
pop spark burst=30..40 life=.2..0.5 v=sdir()*(4..8)+up(2) size=.02..0.04 acc=grav()*.6 col=hdr(4,2.4,.9) a=1>0 sz=$size r=sprite(ember,add,velocity,.04)
pop dust burst=8..12 life=1.2..2 v=sdir()*1+up(.6) size=.5..0.9 acc=buoy(.3)+drag(1.2) col=<.35,.33,.32> a=0>.3:.4>.7:.2>0 sz=$size*(.6>2) r=sprite(smoke-puff,alpha)`;
export function hitCover(ctx, t, dmg, pos, n) {
  if (hitProp(ctx, t, dmg, pos, n)) return true;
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
  for (const id of ctx.place.state.brokenProps ?? []) { // the broken props stand whole again
    const o = ctx.getObject(id); if (!o) continue;
    if (o.state.broken) { o.visible = true; o.physics = o.state.phys0 ?? "static"; }
    o.state.broken = false; o.state.pdmg = 0;
  }
  ctx.place.state.brokenProps = [];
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

// ТАБЛИЦА НЕДЕЛИ: the week a UTC day falls in, Monday first ("2026-W48")
export function weekOf(day) {
  const d = new Date((day ?? "1970-01-01") + "T00:00:00Z"), dow = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dow + 3); const y = d.getUTCFullYear(), jan4 = new Date(Date.UTC(y, 0, 4));
  return y + "-W" + String(1 + Math.round(((d - jan4) / 864e5 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7)).padStart(2, "0");
}
