// СТРЕЛЬБИЩЕ: bots that only stand. Four lines (10, 25, 50, 100 m), five on each; one shot down falls
// and stands up again after 3 s at full health. No teams, no rounds: fps.js hits them as it hits any "bot".
import { knock, standUp } from "../../scripts/lib/ragdoll.js";
import { SPETSNAZ } from "../../scripts/lib/body.js";
export const cadence = "250ms";
const MODEL = SPETSNAZ; // creator 2026-12-05 «на стрельбище поменяй ботов на новые модели»: the blocky R6 spetsnaz every bot wears; the stormtrooper is the creator's alone
const LINES = [10, 25, 50, 100], PER = 5, BACK_MS = 3000; // her picks
const IDLE = { clip: "cdn/clip-straight-clip-rifle-aiming-idle-b7a81a35-loop.glb", weight: 1, loop: true };
const SIGN = (d) => `<svg viewBox='0 0 120 60' width='1.4m' billboard='none'><rect x='2' y='2' width='116' height='56' rx='4' fill='#1d1a14' stroke='#e8d9b0' stroke-width='3'/><text x='60' y='44' font-family='display' font-size='36' text-anchor='middle' fill='#f3ead8'>${d} м</text></svg>`;
// ДУЭЛЬ (creator's ask): whoever downs the most targets in 40 s wins; a 3 s countdown first, the result stands 10 s
const DUEL_S = 40, COUNT_S = 3, SHOW_S = 10;
const BOARD_UI = `<div face="front" emissive style="width:2400px;height:1400px;background:#14110ccc;border:14px solid #c8b08a;color:#f3ead8;font-family:sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px;text-align:center">
<div style="font-size:120px;font-weight:900;letter-spacing:14px;color:#ffd27a">ДУЭЛЬ</div>
<div style="font-size:260px;font-weight:900;line-height:1">{{ state.clock }}</div>
<div style="font-size:110px;font-weight:800;color:#8fd0ff">{{ state.a }}</div>
<div style="font-size:110px;font-weight:800;color:#ffb08a">{{ state.b }}</div>
<div style="font-size:80px;opacity:.85">{{ state.msg }}</div>
<div style="font-size:70px;font-weight:800;color:#ffd27a;border-top:6px solid #c8b08a66;padding-top:20px">🏆 {{ state.rec }}</div></div>`;
function board(ctx, d, now) {
  const o = ctx.place.objects["duel-board"]; if (!o) return;
  const rows = Object.entries(d?.score ?? {}).sort((x, y) => y[1] - x[1]);
  const line = (r) => r ? `${d.names?.[r[0]] ?? "Игрок"} — ${r[1]}` : "";
  const left = d ? (d.phase === "count" ? Math.ceil((d.at - now) / 1000) : d.phase === "live" ? Math.max(0, Math.ceil((d.until - now) / 1000)) : 0) : DUEL_S;
  const st = { clock: d?.phase === "count" ? `${left}…` : `0:${String(left).padStart(2, "0")}`, a: line(rows[0]), b: line(rows[1]),
    msg: !d || d.phase === "done" ? (d?.winner ? `ПОБЕДА: ${d.winner}` : "жми ДУЭЛЬ, чтобы начать") : d.phase === "count" ? "приготовься" : "стреляй!" };
  const R = ctx.place.state.record; st.rec = R ? `РЕКОРД: ${R.name} — ${R.score}` : "РЕКОРД: пока нет";
  if (d?.phase === "done" && !d.winner) st.msg = "ничья · жми ДУЭЛЬ ещё раз";
  for (const k in st) if (o.state[k] !== st[k]) o.state[k] = st[k];
}
function duel(ctx, s, now) {
  if (!ctx.place.objects["duel-board"]) { // the board faces the firing line square on, two posts under its edges, a frame behind
    ctx.spawn("duel-board", { feetPosition: { x: -7, z: -1, y: { terrain: 1.6 } }, rotation: 180, primitive: { kind: "box", width: 2.5, height: 1.5, depth: 0.08 }, material: { color: "#2a241a", roughness: 0.8 }, ui: BOARD_UI, state: {},
      children: [
        { id: "post-l", feetPosition: { x: -1.33, y: -1.6, z: 0.02 }, primitive: { kind: "box", width: 0.14, height: 3.25, depth: 0.14 }, material: { color: "#3b3022", roughness: 0.9 }, physics: "static" },
        { id: "post-r", feetPosition: { x: 1.33, y: -1.6, z: 0.02 }, primitive: { kind: "box", width: 0.14, height: 3.25, depth: 0.14 }, material: { color: "#3b3022", roughness: 0.9 }, physics: "static" },
        { id: "frame", feetPosition: { x: 0, y: -0.06, z: 0.06 }, primitive: { kind: "box", width: 2.64, height: 1.62, depth: 0.04 }, material: { color: "#5a4630", roughness: 0.85 } },
      ] });
  }
  for (const c of ctx.changed("place.players.*.state.duelReq")) {
    if (c.value == null) continue;
    if (s.duel && s.duel.phase !== "done") continue; // one duel at a time
    const score = {}, names = {}; for (const p of ctx.place.players) if (p.state.menu === false) { score[p.id] = 0; names[p.id] = p.displayName ?? "Игрок"; }
    s.duel = { phase: "count", at: now + COUNT_S * 1000, until: now + (COUNT_S + DUEL_S) * 1000, score, names };
    for (const q of ctx.query({ tags: ["dummy"], center: { x: 0, y: 0, z: 0 }, radius: 400 })) { const b = ctx.place.objects[q.id]; if (b && q.state.dead) b.state.downAt = 0; } // all stand up for the start
    ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-whistle-start.mp3", volume: 0.8 }, { audience: { place: ctx.place.id } });
  }
  const d = s.duel; if (!d) return board(ctx, null, now);
  if (d.phase === "count" && now >= d.at) { s.duel = { ...d, phase: "live" }; ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-buzzer-go.mp3", volume: 0.9 }, { audience: { place: ctx.place.id } }); }
  else if (d.phase === "live" && now >= d.until) {
    const rows = Object.entries(d.score ?? {}).sort((x, y) => y[1] - x[1]);
    const tie = rows.length > 1 && rows[0][1] === rows[1][1];
    if (rows.length && rows[0][1] > (s.record?.score ?? 0)) { s.record = { score: rows[0][1], name: d.names?.[rows[0][0]] ?? "Игрок" }; d.newRecord = true; }
    s.duel = { ...d, phase: "done", end: now, winner: !rows.length || tie ? null : `${d.names?.[rows[0][0]] ?? "Игрок"} (${rows[0][1]})` };
    ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-buzzer-end.mp3", volume: 0.9 }, { audience: { place: ctx.place.id } });
  } else if (d.phase === "done" && now - d.end > SHOW_S * 1000 * 6) s.duel = null;
  board(ctx, s.duel, now);
}
export function tick(ctx) {
  const s = ctx.place.state, now = ctx.now();
  duel(ctx, s, now);
  // fps.js fires only in phase "live" and only for a player with a side: the range is always live, you are blue, the targets red
  if (s.phase !== "live") s.phase = "live";
  for (const p of ctx.place.players) if (p.state.team !== "blue" && p.state.menu === false) p.state.team = "blue";
  if (!s.laid) {
    s.laid = true;
    LINES.forEach((d, li) => {
      for (let i = 0; i < PER; i++) {
        const x = (i - (PER - 1) / 2) * 6;
        ctx.spawn(`dummy-${d}-${i}`, { model: MODEL, physics: { body: "character", collider: "capsule", capsule: { height: 1.68, radius: 0.32 } } /* fitted to the R6 drawing: 1.66 m tall */, tags: ["bot", "dummy"], rotation: 0,
          feetPosition: { x, z: -d, y: { terrain: 0 } }, state: { hp: 100, team: "red", name: `Мишень ${d} м`, home: { x, z: -d } } });
        // a sandbag knee-wall behind each so a miss reads where it landed
        ctx.spawn(`dummy-wall-${d}-${i}`, { primitive: { kind: "scripted", script: "scripts/gen/sandbags.js", params: { len: 2.2, rows: 2 } }, physics: "static",
          feetPosition: { x, z: -d - 1.4, y: { terrain: 0 } } });
      }
      ctx.spawn(`dist-sign-${d}`, { vector: SIGN(d), feetPosition: { x: -18, z: -d, y: { terrain: 1.6 } } });
      ctx.spawn(`dist-post-${d}`, { primitive: { kind: "box", width: 0.1, height: 1.6, depth: 0.1 }, material: { color: "#3b3022", roughness: 0.9 }, feetPosition: { x: -18, z: -d + 0.06, y: { terrain: 0 } } });
    });
    // the firing line: a bench and a painted stripe
    ctx.spawn("firing-line", { primitive: { kind: "box", width: 30, height: 0.02, depth: 0.25 }, material: { color: "#e8d9b0", roughness: 0.8 }, feetPosition: { x: 0, z: 0, y: { terrain: 0 } } });
    ctx.spawn("firing-bench", { primitive: { kind: "box", width: 6, height: 0.9, depth: 0.7 }, material: { color: "#5a4630", roughness: 0.85 }, physics: "static", feetPosition: { x: 0, z: 1.2, y: { terrain: 0 } } });
  }
  if (!s.props) { // loose things that the bullets push: cans on the bench, barrels and crates among the lines
    s.props = true;
    for (let i = 0; i < 6; i++) ctx.spawn(`range-can-${i}`, { primitive: { kind: "cylinder", radiusTop: 0.04, radiusBottom: 0.04, height: 0.12 }, material: { color: ["#8a2a1e", "#3a5a2a", "#c8b08a"][i % 3], metalness: 0.7, roughness: 0.35 }, physics: { body: "dynamic", collider: "cylinder", mass: 0.3, restitution: 0.3 }, feetPosition: { x: -2.4 + i * 0.9, z: 1.2, y: 0.92 } });
    [[-9, -16], [8, -18], [-6, -38], [10, -40], [-12, -62], [5, -75]].forEach(([x, z], i) => {
      ctx.spawn(`range-barrel-${i}`, { primitive: { kind: "cylinder", radiusTop: 0.29, radiusBottom: 0.29, height: 0.88 }, material: { color: i % 2 ? "#2f4a6a" : "#7a3a1a", metalness: 0.55, roughness: 0.55 }, physics: { body: "dynamic", collider: "cylinder", mass: 25, friction: 0.6 }, feetPosition: { x, z, y: { terrain: 0 } } });
      ctx.spawn(`range-crate-${i}`, { primitive: { kind: "box", width: 0.6, height: 0.6, depth: 0.6 }, material: { texture: "cdn/texture-weathered-wooden-planks.png", color: "#b89870", roughness: 0.85 }, physics: { body: "dynamic", collider: "box", mass: 12, friction: 0.7 }, feetPosition: { x: x + 1.1, z: z + 0.4, y: { terrain: 0 } }, rotation: i * 23 });
    });
  }
  for (const q of ctx.query({ tags: ["dummy"], center: { x: 0, y: 0, z: 0 }, radius: 400 })) {
    const b = ctx.place.objects[q.id]; if (!b) continue;
    if (!b.anim.idle) b.anim.idle = IDLE;
    if (!q.state.dead && (q.state.hp ?? 100) <= 0) {
      b.state.dead = true; b.state.downAt = now; b.state.deaths = (q.state.deaths ?? 0) + 1;
      const d = s.duel, by = q.state.lastBy?.id;
      if (d?.phase === "live" && by) { d.score = { ...d.score, [by]: (d.score?.[by] ?? 0) + 1 }; d.names = { ...d.names, [by]: q.state.lastBy.name }; s.duel = { ...d }; board(ctx, s.duel, now); }
      knock(b);
    } else if (q.state.dead && now - (q.state.downAt ?? 0) > BACK_MS) {
      b.state.dead = false; b.state.hp = 100; b.anim.die = null; standUp(b); b.feetPosition = { x: q.state.home.x, y: ctx.place.terrain.heightAt(q.state.home.x, q.state.home.z) ?? 0, z: q.state.home.z }; b.rotation = 0;
      ctx.emit("fx", { position: { x: q.feetPosition.x, y: q.feetPosition.y + 0.2, z: q.feetPosition.z }, script: "fx\npop dust burst=12 on=disc(.4) life=.5..0.9 v=up(.6..1.2)+sdir()*.5 size=.25..0.4 acc=buoy(.3)+drag(1.4) col=<.7,.62,.5> a=0>.3:.3>.7:.15>0 sz=$size*(.6>1.8) r=sprite(smoke-puff,alpha)" });
    }
  }
}
