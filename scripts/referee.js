// The referee of every map: teams, bot seats, rounds, the kill feed, and the bomb.
// phase: waiting → live → ending (5 s) → live … → over (8 s) → a fresh match on its own.
// Mode and map: scripts/lib/match.js (mode = place.state.mode, set by the player who picks it).
import C from "./lib/data/combat.yml";
import { MODES, mapOf, modeOf, isSolo } from "./lib/match.js";
import Z_CHAES from "./lib/data/zones/chaes.yml";
const NOBOTS = { chaes: !!Z_CHAES.noBots };
const NOBOT_PLACES = /^cz-nusa/; // НУСА (creator 2026-12-07 «убери с нусы ботов»): no raider bots; fauna and bosses stay // a zone with noBots: no raiders, solo too (creator 2026-12-02)
import { mendCovers } from "./lib/extras.js";
import MINI from "./lib/data/mini.yml"; // МИНИ-РЕЖИМЫ (creator 2026-12-02)
import { adminEventAt } from "./lib/royale.js"; // АДМИН: an event aimed at this map
export const cadence = "200ms";
const FREEZE_MS = 15000; // her pick: 15 s to buy before each bomb round
const other = (t) => (t === "blue" ? "red" : "blue");
const BEEP = "cdn/moodboard-realistic-gritty/sfx-c4-bomb-beep-short.mp3";
const BOOM = "cdn/moodboard-realistic-gritty/sfx-huge-explosion-blast-debris.mp3";
const PLANTED = "cdn/moodboard-realistic-gritty/sfx-radio-voice-bomb-has-been-planted.mp3";
const DEFUSED = "cdn/moodboard-realistic-gritty/sfx-radio-voice-bomb-has-been-defused.mp3";
const BLAST = `fx
pop flash burst=1 life=.25 size=14 col=hdr(8,5,2) a=1>0 sz=$size*(.5>1.4) r=sprite(soft-disc,add)
pop fire burst=60 on=sphere(.6) life=.5..1.1 v=sdir()*(5..12)+up(2) size=.8..1.6 acc=drag(3)+buoy(1.5) col=hdr(5,2.4,.6)>.4:hdr(2,.6,.1)>hdr(.3,.1,.05) a=1>.6:.8>0 sz=$size*(.6>1.8) rot=spin(.5) r=sprite(flame-wisp,add)
pop smoke burst=40 on=sphere(1) life=2.5..4.5 v=sdir()*(2..5)+up(3) size=2..3.5 acc=drag(1.5)+buoy(.6) col=<.18,.16,.15> a=0>.1:.75>.6:.5>0 sz=$size*(.6>2.4) rot=spin(.2) r=sprite(smoke-puff,alpha)
pop debris burst=40 on=sphere(.4) life=1..2 v=sdir()*(6..14)+up(5) size=.05..0.12 acc=grav() col=<.2,.18,.15> a=1 floor=bounce(.3) r=sprite(soft-disc,alpha)
pop light burst=1 life=.6 r=light(<1,.6,.25>,300*(1>0),30)`;
function startRound(ctx, fresh) {
  const s = ctx.place.state, M = modeOf(ctx), now = ctx.now();
  if (fresh) { s.wins = { blue: 0, red: 0 }; s.round = 0; s.score = {}; s.mvp = null; }
  s.round = (s.round ?? 0) + 1; s.roundId = (s.roundId ?? 0) + 1;
  const MR = MINI[String(ctx.place.mintedFrom ?? ctx.place.id ?? "")], T = (s.mode === "mini" && MR?.tickets) || M.tickets || 0; // a mini arena's own lives
  s.tickets = { blue: T, red: T }; s.hill = MR?.hill ? { blue: 0, red: 0, holder: null } : null;
  s.prevWinner = fresh ? null : s.winner; // each soldier pays itself its round bonus off this
  // ЗАКЛАДКА: a freeze before each round to buy in (creator's ask); the clock starts when it ends
  s.freezeUntil = s.mode === "bomb" ? now + FREEZE_MS : null;
  s.buyUntil = s.mode === "bomb" ? s.freezeUntil + 10000 : null;
  s.phase = "live"; s.winner = null; s.why = null; s.startedAt = now;
  if (s.mode !== "bomb") radio(ctx, "go"); else s.goCall = false; // a bomb round's «пошли» waits for the buy to end
  s.roundEndsAt = M.roundSec ? (s.freezeUntil ?? now) + M.roundSec * 1000 : null;
  if (s.mode === "bomb") s.bomb = { state: "carried", carrier: null, at: null, prog: 0, dprog: 0, target: ctx.random() < 0.5 ? "A" : "B" };
  else s.bomb = null;
  if (ctx.place.objects["bomb-c4"]) ctx.destroy("bomb-c4");
  mendCovers(ctx); // РАЗРУШАЕМЫЕ МЕШКИ: every wall whole again
  for (const d of ctx.query({ tags: ["drop"], center: { x: 0, y: 0, z: 0 }, radius: 600 })) ctx.destroy(d.id); // last round's guns off the ground
}
// РАЦИЯ (creator 2026-11-29: «рация: голос командира»): one voice per team on its own radio, a subtitle in s.radio
const RADIO = {
  go: { text: "Пошли, пошли, пошли!", clip: "/cdn/voice-gruff-russian-male-military-commander-on-a-crackling-radio-saying-%D0%9F%D0%BE%D1%88%D0%BB%D0%B8%2C%20%D0%BF%D0%BE%D1%88%D0%BB%D0%B8%2C%20%D0%BF%D0%BE%D1%88%D0%BB%D0%B8%21.mp3" },
  planted: { text: "Бомба заложена!", clip: "/cdn/voice-gruff-russian-male-military-commander-on-a-crackling-radio-saying-%D0%91%D0%BE%D0%BC%D0%B1%D0%B0%20%D0%B7%D0%B0%D0%BB%D0%BE%D0%B6%D0%B5%D0%BD%D0%B0%21.mp3" },
  defused: { text: "Бомба обезврежена!", clip: "/cdn/voice-gruff-russian-male-military-commander-on-a-crackling-radio-saying-%D0%91%D0%BE%D0%BC%D0%B1%D0%B0%20%D0%BE%D0%B1%D0%B5%D0%B7%D0%B2%D1%80%D0%B5%D0%B6%D0%B5%D0%BD%D0%B0%21.mp3" },
  mylast: { text: "Ты последний. Соберись, боец.", clip: "/cdn/voice-gruff-russian-male-military-commander-on-a-crackling-radio-saying-%D0%A2%D1%8B%20%D0%BF%D0%BE%D1%81%D0%BB%D0%B5%D0%B4%D0%BD%D0%B8%D0%B9.%20%D0%A1%D0%BE%D0%B1%D0%B5%D1%80%D0%B8%D1%81%D1%8C%2C%20%D0%B1%D0%BE%D0%B5%D1%86..mp3" },
  theirlast: { text: "Остался последний противник!", clip: "/cdn/voice-gruff-russian-male-military-commander-on-a-crackling-radio-saying-%D0%9E%D1%81%D1%82%D0%B0%D0%BB%D1%81%D1%8F%20%D0%BF%D0%BE%D1%81%D0%BB%D0%B5%D0%B4%D0%BD%D0%B8%D0%B9%20%D0%BF%D1%80%D0%BE%D1%82%D0%B8%D0%B2%D0%BD%D0%B8%D0%BA%21.mp3" },
  win: { text: "Раунд наш. Отлично сработали.", clip: "/cdn/voice-gruff-russian-male-military-commander-on-a-crackling-radio-saying-%D0%A0%D0%B0%D1%83%D0%BD%D0%B4%20%D0%BD%D0%B0%D1%88.%20%D0%9E%D1%82%D0%BB%D0%B8%D1%87%D0%BD%D0%BE%20%D1%81%D1%80%D0%B0%D0%B1%D0%BE%D1%82%D0%B0%D0%BB%D0%B8..mp3" },
  lose: { text: "Раунд проигран. Перегруппируемся.", clip: "/cdn/voice-gruff-russian-male-military-commander-on-a-crackling-radio-saying-%D0%A0%D0%B0%D1%83%D0%BD%D0%B4%20%D0%BF%D1%80%D0%BE%D0%B8%D0%B3%D1%80%D0%B0%D0%BD.%20%D0%9F%D0%B5%D1%80%D0%B5%D0%B3%D1%80%D1%83%D0%BF%D0%BF%D0%B8%D1%80%D1%83%D0%B5%D0%BC%D1%81%D1%8F..mp3" },
};
function radio(ctx, key, team) {
  const r = RADIO[key]; if (!r) return;
  const to = ctx.place.players.filter((p) => !team || p.state.team === team);
  // voice muted (creator 2026-12-01 «убери озвучки в матчах, тот самый пошли пошли пошли»): the subtitle stays, the radio says nothing
  const s = ctx.place.state; s.radio = { ...(s.radio ?? {}), [team ?? "all"]: { text: r.text, at: ctx.now() } };
}
function endRound(ctx, w, why) {
  const s = ctx.place.state;
  s.winner = w; s.why = why; s.wins = { ...s.wins, [w]: (s.wins?.[w] ?? 0) + 1 }; s.phase = "ending"; s.endAt = ctx.now() + 5000;
  ctx.emit("slowMo", { scale: 0.4, duration: 1.2 }, { audience: "all" });
  ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-round-end-radio-sting.mp3", volume: 0.8 }, { audience: "all" });
  radio(ctx, "win", w); radio(ctx, "lose", other(w));
}
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// everyone fighting here: people and bots, with where they stand and whether they hold USE
function fighters(ctx) {
  const out = [];
  for (const p of ctx.place.players) if (p.state.team && !p.state.observer && p.state.menu === false) out.push({ id: p.id, team: p.state.team, dead: !!p.state.dead, pos: p.feetPosition, use: !!p.state.use, kit: !!p.state.kit, bot: false, name: p.displayName });
  for (const o of ctx.query({ tags: ["player"], center: { x: 0, y: 0, z: 0 }, radius: 600 })) if (o.state?.team && o.state.menu === false && !out.some((f) => f.id === o.id)) out.push({ id: o.id, team: o.state.team, dead: !!o.state.dead, pos: o.feetPosition, use: !!o.state.use, kit: !!o.state.kit, bot: false, name: o.displayName ?? "Сави" });
  for (const b of ctx.query({ tags: ["bot"], center: { x: 0, y: 0, z: 0 }, radius: 600 })) out.push({ id: b.id, team: b.state.team, dead: !!b.state.dead || (b.state.hp ?? 1) <= 0, pos: b.feetPosition, use: true, bot: true, name: b.state.name });
  return out;
}
function bombTick(ctx, now) {
  if (now < (ctx.place.state.freezeUntil ?? 0)) return; // buying: nothing moves yet
  if (!ctx.place.state.goCall) { ctx.place.state.goCall = true; radio(ctx, "go"); }
  const s = ctx.place.state, M = MODES.bomb, map = mapOf(ctx), dt = 0.2;
  const all = fighters(ctx), alive = { blue: all.filter((f) => f.team === "blue" && !f.dead), red: all.filter((f) => f.team === "red" && !f.dead) };
  const have = { blue: all.filter((f) => f.team === "blue").length, red: all.filter((f) => f.team === "red").length };
  let b = { ...(s.bomb ?? { state: "carried" }) }, changed = false;
  const set = (k, v) => { if (b[k] !== v) { b[k] = v; changed = true; } };
  if (b.state === "carried") {
    let car = b.carrier ? all.find((f) => f.id === b.carrier) : null;
    if (b.carrier && (!car || car.dead)) { set("carrier", null); if (car) set("at", { x: car.pos.x, y: car.pos.y, z: car.pos.z }); car = null; set("prog", 0); }
    if (!b.carrier) {
      const pick = b.at ? alive.red.find((f) => d2(f.pos, b.at) < 1.8) : (alive.red.find((f) => !f.bot) ?? alive.red[0]);
      if (pick) { set("carrier", pick.id); set("carrierName", pick.name); car = pick; }
    }
    if (car) {
      const site = Object.entries(map.sites).find(([, st]) => d2(car.pos, st) < st.r);
      if (site && car.use) {
        set("site", site[0]); set("prog", Math.round(Math.min(1, (b.prog ?? 0) + dt / M.plantSec) * 100) / 100);
        if (b.prog >= 1) {
          b = { state: "planted", site: site[0], at: { x: car.pos.x, y: car.pos.y, z: car.pos.z }, plantedAt: now, dprog: 0, by: car.name }; changed = true;
          s.roundEndsAt = now + M.fuseSec * 1000;
          ctx.spawn("bomb-c4", { feetPosition: b.at, primitive: { kind: "box", width: 0.32, height: 0.12, depth: 0.22 }, material: { color: "#3b3f2a", roughness: 0.7 }, tags: ["bomb"],
            children: [{ feetPosition: { x: 0.08, y: 0.12, z: 0 }, primitive: { kind: "sphere", radius: 0.025 }, material: { color: "#ff2a1a", emissive: "#ff2a1a", emissiveIntensity: 4 }, light: { kind: "point", color: "#ff3a2a", intensity: 1.5, distance: 4 } },
              { feetPosition: { x: -0.05, y: 0.12, z: 0 }, primitive: { kind: "box", width: 0.12, height: 0.01, depth: 0.08 }, material: { color: "#1a1f1a", emissive: "#4aff6a", emissiveIntensity: 0.8 } }] });
          ctx.emit("playSound", { clip: PLANTED, volume: 0.9 }, { audience: "all" }); radio(ctx, "planted");
        }
      } else if (b.prog) set("prog", 0);
    }
  } else if (b.state === "planted") {
    const def = alive.blue.find((f) => d2(f.pos, b.at) < 1.9 && f.use);
    if (def) {
      set("defuser", def.name); set("dprog", Math.round(Math.min(1, (b.dprog ?? 0) + dt / (M.defuseSec * (def.kit ? 0.5 : 1))) * 100) / 100);
      if (b.dprog >= 1) { set("state", "defused"); ctx.emit("playSound", { clip: DEFUSED, volume: 0.9 }, { audience: "all" }); radio(ctx, "defused"); s.bomb = b; endRound(ctx, "blue", "бомба обезврежена"); return; }
    } else if (b.dprog) set("dprog", 0);
    // the beep quickens as the fuse runs out
    const left = (s.roundEndsAt - now) / 1000, gap = left > 20 ? 1 : left > 10 ? 0.6 : left > 5 ? 0.35 : 0.18;
    if (now >= (b.beepAt ?? 0)) { b.beepAt = now + gap * 1000; ctx.emit("playSound", { clip: BEEP, position: b.at, volume: 0.9, maxDistance: 60 }); }
    if (now >= s.roundEndsAt) {
      set("state", "exploded");
      ctx.emit("fx", { position: { ...b.at, y: b.at.y + 0.5 }, script: BLAST });
      ctx.emit("shockwave", { position: b.at, speed: 40, thickness: 3, intensity: 1 }, { audience: "all" });
      ctx.emit("screenShake", { intensity: 0.8, duration: 0.8 }, { audience: { nearby: b.at, radius: 60 } });
      ctx.emit("playSound", { clip: BOOM, position: b.at, volume: 1, maxDistance: 300 });
      for (const p of ctx.place.players) if (p.state.team && !p.state.dead && d2(p.feetPosition, b.at) < 14) { p.state.hp = (p.state.hp ?? 100) - 500; p.state.lastBy = { name: "БОМБА", team: "red", w: "bomb" }; }
      for (const q of ctx.query({ tags: ["bot"], center: b.at, radius: 14 })) if (!q.state.dead) { q.state.hp = -500; q.state.lastBy = { name: "БОМБА", team: "red", w: "bomb" }; }
      if (ctx.place.objects["bomb-c4"]) ctx.destroy("bomb-c4");
      s.bomb = b; endRound(ctx, "red", "бомба взорвана"); return;
    }
  }
  if (changed) s.bomb = b;
  // elimination and time, after both sides have stood up
  if (now - Math.max(s.startedAt, s.freezeUntil ?? 0) < 4000 || !have.blue || !have.red) return;
  for (const t of ["blue", "red"]) if (alive[t].length === 1 && have[t] > 1 && s.lastCall?.[t] !== s.startedAt) { s.lastCall = { ...(s.lastCall ?? {}), [t]: s.startedAt }; radio(ctx, "mylast", t); radio(ctx, "theirlast", other(t)); } // ПОСЛЕДНИЙ: once a round per side
  if (!alive.blue.length) return endRound(ctx, "red", "все защитники убиты");
  if (b.state !== "planted" && !alive.red.length) return endRound(ctx, "blue", "все атакующие убиты");
  if (b.state !== "planted" && s.roundEndsAt && now >= s.roundEndsAt) return endRound(ctx, "blue", "время вышло");
}
export function tick(ctx) {
  const s = ctx.place.state, now = ctx.now();
  s.phase ??= "waiting"; s.wins ??= { blue: 0, red: 0 }; s.tickets ??= { blue: 0, red: 0 }; s.feed ??= []; s.mode ??= "tdm3";
  { // АДМИН-ПАНЕЛЬ (creator 2026-12-02): конец раунда / рестарт матча; an event picked for this map (#84693) fires here once, beside the first fighter
    const ar = s.adminRound; if (ar && ar.at !== s.adminRoundDone) { s.adminRoundDone = ar.at;
      if (ar.k === "win") s.wins = { ...s.wins, [ar.team]: (s.wins?.[ar.team] ?? 0) + 1 };
      else if (ar.k === "pause") { s.adminPausedAt = now; s.freezeUntil = now + 3600000; }
      else if (ar.k === "resume") { if (s.adminPausedAt) { const gap = now - s.adminPausedAt; if (s.roundEndsAt) s.roundEndsAt += gap; s.adminPausedAt = null; } s.freezeUntil = now; }
      else if (ar.k === "restart") startRound(ctx, true); else if (s.phase === "live") endRound(ctx, (s.tickets?.red ?? 0) > (s.tickets?.blue ?? 0) ? "red" : "blue", "админ закончил раунд"); }
    const ev = ctx.world.state.adminEv, pid = String(ctx.place.mintedFrom ?? ctx.place.id ?? "");
    if (ev && ev.zone === pid && s.adminEvDone !== ev.at && Date.now() - ev.at < 600000) { const p = ctx.place.players.find((q) => !q.state?.dead); if (p) { s.adminEvDone = ev.at; adminEventAt(ctx, ev.ev, p.feetPosition, p.camera?.rotation?.yaw ?? p.rotation?.yaw ?? 0); } }
  }
  // the squad brain drives every bot here; a new map gets its own the first tick
  // (an id is one object in the whole world: each place's brain is named after the place)
  if (!s._brain) { const id = "squad-brain-" + String(ctx.place.id).replace(/[^a-z0-9-]/gi, "").slice(0, 40); if (!ctx.place.objects["squad-brain"] && !ctx.place.objects["squad-brain-s"] && !ctx.place.objects[id]) ctx.spawn(id, { behavior: "scripts/bots.js", feetPosition: { x: 0, y: 0, z: 0 }, visibleTo: "editors" }); s._brain = true; }
  // the mode: the one a player picked in the menu; a pick switches the match when no one else is fighting here
  const players = ctx.place.players.filter((p) => !p.state.observer);
  const picks = [...ctx.changed("place.players.*.state.pick")];
  for (const c of picks) {
    const v = c.value; if (!v?.mode || !MODES[v.mode]) continue;
    const id = c.path.split(".")[2], others = players.filter((p) => p.id !== id && p.state.menu === false).length;
    if (v.mode !== s.mode && (others === 0 || s.phase === "waiting" || s.phase === "over")) {
      s.mode = v.mode; for (const p of players) if (p.state.team) p.state.team = null; // fresh sides for the new mode
      startRound(ctx, true); return;
    }
    if (s.phase === "waiting") { startRound(ctx, true); return; }
  }
  const M = modeOf(ctx);
  // teams: the side with fewer people
  const humans = { blue: 0, red: 0 };
  for (const p of players) if (p.state.team) humans[p.state.team]++;
  for (const p of players) if (!p.state.team && p.state.menu === false) { const t = humans.blue <= humans.red ? "blue" : "red"; p.state.team = t; humans[t]++; }
  // bots only on the range copies (creator's ask, 2026-11-28): online seats stay empty, live people alone
  const solo = isSolo(ctx);
  const seats = M.raid ? { blue: 0, red: solo && !NOBOTS[mapOf(ctx).zone] && !NOBOT_PLACES.test(String(ctx.place.mintedFrom ?? ctx.place.id)) ? M.teamSize : 0 } : solo ? { blue: Math.max(0, M.teamSize - humans.blue), red: Math.max(0, M.teamSize - humans.red) } : { blue: 0, red: 0 };
  if (!s.seats || s.seats.blue !== seats.blue || s.seats.red !== seats.red) s.seats = seats;
  // online: no fight until both sides have a person in it
  // a body the room's census leaves out (Savi playing beside the creator) still fights: count tagged soldiers with a side too
  if (!solo && (!humans.blue || !humans.red)) for (const o of ctx.query({ anyTags: ["player", "helper"], center: { x: 0, y: 0, z: 0 }, radius: 600 })) if (o.state?.team && o.state.menu === false && !players.some((p) => p.id === o.id)) humans[o.state.team]++;
  const lonely = !solo && (!humans.blue || !humans.red);
  if (s.lonely !== lonely) s.lonely = lonely;
  if (lonely) { if (s.phase !== "waiting") s.phase = "waiting"; return; }
  if (s.phase === "waiting") { if (players.some((p) => p.state.menu === false)) startRound(ctx, true); return; }
  if (s.phase === "over") {
    // ПОВТОР (creator's pick #24): after the best fighter's lap of honour, his last kill again, slowed, over his shoulder, for everyone
    const mv = s.mvp;
    if (mv?.last && !s.replayed && now >= (s.waitSince ?? 0) + 7000) { s.replayed = true; if (ctx.place.objects[mv.id] || ctx.place.players.some((p) => p.id === mv.id)) ctx.emit("replay", { from: mv.last - 2500, to: mv.last + 900, scale: 0.6, camera: { parent: mv.id, eye: { x: 0.45, y: 1.85, z: 1.5 }, aim: mv.vid ?? mv.id, fov: 50 } }, { audience: "all" }); }
    if (now >= (s.waitSince ?? 0) + (mv?.last ? 14000 : 8000)) {
      const pid = String(ctx.place.mintedFrom ?? ctx.place.id ?? "");
      if (MINI[pid]) { if (ctx.world.state.miniEv?.k === pid) ctx.world.state.miniEv = null; s.phase = "waiting"; for (const p of players) if (p.state.team) p.state.team = null; return; } // МИНИ-РЕЖИМ сыгран: the arena closes, fps.js walks everyone home
      startRound(ctx, true);
    } return;
  }
  // deaths, from people and bots alike
  const deaths = [...ctx.changed("place.players.*.state.deaths"), ...ctx.changed("place.objects.*.state.deaths")];
  const once = new Set(); s.lastDeath ??= {};
  for (const c of deaths) {
    if (!(c.value > (c.prev ?? 0))) continue;
    const id = c.path.split(".")[2], v = ctx.place.players.find((p) => p.id === id) ?? ctx.place.objects[id];
    if (!v) continue;
    // one death, one line (creator, 2026-11-29: "чтобы сообщение килфида не повторялось"): a soldier's body is both a
    // player row and an object row, so the same death surfaced twice; one count per body per death number
    if (once.has(id) || s.lastDeath[id] === c.value) continue;
    once.add(id); s.lastDeath = { ...s.lastDeath, [id]: c.value };
    const vt = v.state.team, k = v.state.killedBy ?? v.state.lastBy;
    if (s.phase === "live" && vt && M.respawn !== false) s.tickets = { ...s.tickets, [vt]: Math.max(0, s.tickets[vt] - 1) };
    if (k?.id && k.id !== id && k.team !== vt) { const sc = s.score?.[k.id] ?? { n: k.name ?? "?", t: k.team, k: 0, h: 0 }; s.score = { ...(s.score ?? {}), [k.id]: { ...sc, k: sc.k + 1, h: sc.h + (k.head ? 1 : 0), last: now, vid: id } }; } // ЛУЧШИЙ ИГРОК: this match's kills
    s.feed = [...s.feed.slice(-4), { at: now, k: k?.name ?? "—", kt: k?.team ?? other(vt), v: v.displayName ?? v.state.name ?? "?", vt, head: !!k?.head, w: k?.w ?? null, ns: !!k?.ns, air: !!k?.air }];
  }
  if (s.phase === "live") {
    if (s.mode === "bomb") bombTick(ctx, now);
    else if (s.mode === "gungame") { // ГОНКА: the first soldier through the whole ladder wins it for the side
      const L = M.ladder ?? [];
      const champ = [...ctx.place.players.filter((p) => (p.state.ggWin ?? 0) >= s.startedAt).map((p) => ({ team: p.state.team, name: p.displayName })),
        ...ctx.query({ tags: ["bot"], center: { x: 0, y: 0, z: 0 }, radius: 600 }).filter((b) => (b.state.ggWin ?? 0) >= s.startedAt).map((b) => ({ team: b.state.team, name: b.state.name }))][0];
      if (champ?.team) endRound(ctx, champ.team, `${champ.name} прошёл все ${L.length} стволов`);
    }
    else if (s.hill) { // ЦАРЬ ГОРЫ: a side alone in the circle scores a point a second; first to hill.win
      const H = MINI[String(ctx.place.mintedFrom ?? ctx.place.id ?? "")]?.hill; const inn = { blue: 0, red: 0 };
      for (const f of fighters(ctx)) if (!f.dead && d2(f.pos, H) < H.r) inn[f.team]++;
      const holder = inn.blue && !inn.red ? "blue" : inn.red && !inn.blue ? "red" : inn.blue && inn.red ? "contest" : null;
      if (now >= (s.hillAt ?? 0)) { s.hillAt = now + 1000; const hl = { ...s.hill, holder }; if (holder === "blue" || holder === "red") hl[holder] = (hl[holder] ?? 0) + 1; s.hill = hl;
        if (hl[holder] >= H.win) return endRound(ctx, holder, "держали гору " + H.win + " секунд"); }
      else if (s.hill.holder !== holder) s.hill = { ...s.hill, holder };
    }
    else { const loser = s.tickets.blue <= 0 ? "blue" : s.tickets.red <= 0 ? "red" : null; if (loser) endRound(ctx, other(loser), "у противника кончились жизни"); }
  } else if (s.phase === "ending" && now >= s.endAt) {
    if (s.wins[s.winner] >= M.roundsToWin || (M.maxRounds && s.wins.blue + s.wins.red >= M.maxRounds)) { s.phase = "over"; s.waitSince = now; const best = Object.entries(s.score ?? {}).sort((a, b) => b[1].k - a[1].k || b[1].h - a[1].h)[0]; s.mvp = best && best[1].k > 0 ? { id: best[0], name: best[1].n, team: best[1].t, k: best[1].k, h: best[1].h, at: now, last: best[1].last, vid: best[1].vid } : null; s.replayed = false; } // creator: bomb mode is 12 rounds at most; 7 wins it, 6:6 is a draw
    else startRound(ctx, false);
  }
}
