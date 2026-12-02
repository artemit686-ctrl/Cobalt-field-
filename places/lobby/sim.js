// ЛОББИ: two metro trains (creator's ask, 2026-11-29), one per track. Each rolls in from one tunnel,
// stands at the platform, leaves into the other, then comes back the other way.
// Each arrival rolls a random map and mode (shown on the board in ui.js). Stand at its doors when they close and it takes you there:
// two or more riders go online together, one rider goes to the map's solo copy with bots.
// Her numbers: in 7 s, standing 12 s, out 7 s; the trains take turns: one leaves, the other rolls in at once (creator's ask).
import { animate } from "builtin/tween";
import MAPS from "../../scripts/lib/data/maps.yml";
import MODES from "../../scripts/lib/data/modes.yml";
import { weekOf } from "../../scripts/lib/extras.js";
// КУДА: each arrival rolls a fresh route: any fighting map (not the range), any mode; МИРАЖ only takes БОМБА (creator's ask, 2026-11-29)
function roll(ctx) {
  const shut = ctx.world.state?.adminClosed ?? {}; // НА ОБСЛУЖИВАНИИ (admin): a closed map is never rolled
  const all = Object.keys(MAPS).filter((k) => MAPS[k]?.ready && !MAPS[k]?.hidden), open = all.filter((k) => !shut[k]), maps = open.length ? open : all;
  const map = maps[Math.floor(ctx.random() * maps.length)];
  const modes = MAPS[map].bombOnly ? ["bomb"] : MODES.order;
  return { map, mode: modes[Math.floor(ctx.random() * modes.length)] };
}
export const cadence = "250ms";
const FAR = 85, HIDE = 25, IN = 7, STAND = 12, OUT = 7;
const TRAINS = [
  { id: "train", z: 7.6, dir: 1, firstIn: 5, map: "main" },
  { id: "train2", z: -7.6, dir: -1, firstIn: 30, map: "depo" },
];
const SND = {
  arrive: "cdn/moodboard-realistic-gritty/sfx-subway-train-arriving-brakes-squeal-and-hiss-of-air.mp3",
  chime: "cdn/moodboard-realistic-gritty/sfx-metro-door-closing-two-tone-chime.mp3",
  depart: "cdn/moodboard-realistic-gritty/sfx-subway-train-departing-electric-motor-whine-accelerating.mp3",
};
function run(ctx, T, now) {
  const tr = ctx.place.objects[T.id];
  if (!tr) return;
  const st = (ctx.place.state.trains ??= {});
  if (T.id === "train" && ctx.place.state.train && !st.train) { st.train = ctx.place.state.train; delete ctx.place.state.train; }
  if (st.v !== 2) { // ПО ОЧЕРЕДИ (creator's ask, 2026-11-29): one train on the line at a time; old schedules start over
    for (const k of TRAINS) { st[k.id] = { phase: "hidden", dir: k.dir, until: now + 2000 }; const o = ctx.place.objects[k.id]; if (o) o.visible = false; }
    st.turn = TRAINS[0].id; st.v = 2;
  }
  { const go = ctx.place.state.adminTrainGo, cur = st[T.id]; if (go && st["go_" + T.id] !== go && Date.now() - go < 20000 && (cur.phase === "stand" || (cur.phase === "hidden" && st.turn === T.id))) { st["go_" + T.id] = go; st[T.id] = { ...cur, until: now }; } } // ПОЕЗД СЕЙЧАС (admin)
  const t = st[T.id];
  if (t.phase === "hidden" && st.turn !== T.id) return; // waits in the tunnel till the other has left
  if (now < t.until) return;
  if (ctx.place.state.adminTrainsStop && (t.phase === "stand" || t.phase === "hidden")) return; // ПОЕЗДА СТОЯТ (admin): one waits at the platform, none rolls in
  const from = -FAR * t.dir, to = FAR * t.dir, at = { x: 0, y: 1, z: T.z };
  if (t.phase === "hidden") {
    tr.feetPosition = { x: from, y: -0.85, z: T.z };
    if (tr.visible === false) tr.visible = true;
    animate(ctx, tr, { "feetPosition.x": 0 }, { duration: IN, easing: "easeOutCubic" });
    ctx.emit("playSound", { clip: SND.arrive, position: at, volume: 0.9, maxDistance: 80 });
    st[T.id] = { ...t, ...roll(ctx), phase: "in", until: now + IN * 1000 };
  } else if (t.phase === "in") {
    ctx.emit("screenShake", { intensity: 0.08, duration: 0.4 }, { audience: { nearby: at, radius: 14 } });
    st[T.id] = { ...t, phase: "stand", until: now + STAND * 1000 };
  } else if (t.phase === "stand") {
    // ПОСАДКА: whoever stands at this train's doors when they close rides it into the fight (creator's ok, 2026-11-29)
    const sz = Math.sign(T.z); const riders = (ctx.place.players ?? []).filter((p) => { const f = p.feetPosition; return f && Math.abs(f.x) < 27 && f.z * sz > 3.6 && f.z * sz < 6.2; }).map((p) => p.id);
    { const cap = ctx.world.state?.adminCap?.[t.map ?? T.map]; if (cap && riders.length > cap) riders.length = cap; } // ЛИМИТ ИГРОКОВ (admin): the first ones at the doors ride
    if (riders.length) ctx.place.state.board = { id: T.id, map: t.map ?? T.map, mode: t.mode ?? "tdm3", at: now, riders, online: riders.length > 1 };
    ctx.emit("playSound", { clip: SND.chime, position: at, volume: 0.8, maxDistance: 60 });
    ctx.emit("playSound", { clip: SND.depart, position: at, volume: 0.9, maxDistance: 80 });
    animate(ctx, tr, { "feetPosition.x": to }, { duration: OUT, easing: "easeInCubic" });
    st[T.id] = { ...t, phase: "out", until: now + OUT * 1000 };
  } else {
    st[T.id] = { phase: "hidden", dir: -t.dir, until: now }; // next time from the other tunnel
    const next = TRAINS[(TRAINS.findIndex((k) => k.id === T.id) + 1) % TRAINS.length].id;
    st.turn = next; if (st[next]) st[next] = { ...st[next], until: now }; // the other rolls in the moment this one is gone
    tr.visible = false; // a train in the tunnel draws nothing and lights nothing (her cut for the tablet's frame)
  }
}
// ТАБЛО НАД ДВЕРЯМИ: who stands at this train's doors right now: one = solo with bots, two+ = online (creator's ok, 2026-11-29)
const SIGNS = ["riders-9", "riders0", "riders9"];
function signs(ctx, T) {
  const t = ctx.place.state.trains?.[T.id], sz = Math.sign(T.z);
  const open = t?.phase === "stand" || t?.phase === "in";
  const n = open ? (ctx.place.players ?? []).filter((p) => { const f = p.feetPosition; return f && Math.abs(f.x) < 27 && f.z * sz > 3.6 && f.z * sz < 6.2; }).length : 0;
  const key = open ? n : -1;
  if (t && t.count !== key) t.count = key; // written on change only
  for (const k of SIGNS) {
    const o = ctx.place.objects[T.id + "/" + k]; if (!o) continue;
    if (o.visible !== open) o.visible = open;
    if (!open || o.state.n === n) continue;
    o.state = { n, top: n === 0 ? "ВСТАНЬ У ДВЕРЕЙ" : n === 1 ? "1 БОЕЦ" : n + (n < 5 ? " БОЙЦА" : " БОЙЦОВ"),
      sub: n === 0 ? "1 = с ботами · 2+ = онлайн" : n === 1 ? "поедешь с ботами" : "ОНЛАЙН · без ботов", col: n > 1 ? "#7ee08a" : "#ffd27a" };
  }
}
export function tick(ctx) {
  { // ТИР: a round that beats the station's record takes the board
    const rec = ctx.place.state.tirRec;
    for (const p of ctx.place.players ?? []) { const L = p.state?.tirLast; if (L && L.n > (rec?.n ?? 0) && L.at !== rec?.at) { ctx.place.state.tirRec = { n: L.n, name: p.displayName ?? "Игрок", at: L.at }; const b = ctx.place.objects["tir-board"]; if (b) b.state = { ...(b.state ?? {}), rec: L.n, who: p.displayName ?? "Игрок" }; break; } }
  }
  if (ctx.now() >= topAt && (ctx.place.players?.length ?? 0) > 0) { topAt = ctx.now() + 30000; onTop(ctx); }
  const now = ctx.now();
  for (const T of TRAINS) { run(ctx, T, now); signs(ctx, T); }
}

// ТАБЛИЦА НЕДЕЛИ: the week's top ten, read every 30 s while someone stands here; the board draws place.state.top
let topAt = 0, topBusy = false;
export async function onTop(ctx) {
  if (topBusy) return; topBusy = true;
  try { const wk = weekOf(ctx.world.date); const r = await ctx.sql`SELECT name, kills, wins FROM week WHERE wk = ${wk} AND NOT test ORDER BY kills DESC, wins DESC LIMIT 10`; ctx.place.state.top = { wk, rows: r.rows }; }
  catch (e) { ctx.log("top", e?.detail ?? String(e)); } finally { topBusy = false; }
}
