// СТРЕЛЬБИЩЕ: bots that only stand. Four lines (10, 25, 50, 100 m), five on each; one shot down falls
// and stands up again after 3 s at full health. No teams, no rounds: fps.js hits them as it hits any "bot".
export const cadence = "250ms";
const MODEL = "cdn/model-humanoid-spetsnaz-soldier-gas-mask-helmet-tactical-vest.glb";
const LINES = [10, 25, 50, 100], PER = 5, BACK_MS = 3000; // her picks
const IDLE = { clip: "cdn/clip-rifle-aiming-idle-loop.glb", weight: 1, loop: true };
const SIGN = (d) => `<svg viewBox='0 0 120 60' width='1.4m' billboard='none'><rect x='2' y='2' width='116' height='56' rx='4' fill='#1d1a14' stroke='#e8d9b0' stroke-width='3'/><text x='60' y='44' font-family='display' font-size='36' text-anchor='middle' fill='#f3ead8'>${d} м</text></svg>`;
export function tick(ctx) {
  const s = ctx.place.state, now = ctx.now();
  // fps.js fires only in phase "live" and only for a player with a side: the range is always live, you are blue, the targets red
  if (s.phase !== "live") s.phase = "live";
  for (const p of ctx.place.players) if (p.state.team !== "blue" && p.state.menu === false) p.state.team = "blue";
  if (!s.laid) {
    s.laid = true;
    LINES.forEach((d, li) => {
      for (let i = 0; i < PER; i++) {
        const x = (i - (PER - 1) / 2) * 6;
        ctx.spawn(`dummy-${d}-${i}`, { model: MODEL, physics: "character", tags: ["bot", "dummy"], rotation: 0,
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
  for (const q of ctx.query({ tags: ["dummy"], center: { x: 0, y: 0, z: 0 }, radius: 400 })) {
    const b = ctx.place.objects[q.id]; if (!b) continue;
    if (!b.anim.idle) b.anim.idle = IDLE;
    if (!q.state.dead && (q.state.hp ?? 100) <= 0) {
      b.state.dead = true; b.state.downAt = now; b.state.deaths = (q.state.deaths ?? 0) + 1;
      b.anim.die = { clip: "cdn/clip-die.glb", weight: 10, clampWhenFinished: true, loop: false };
    } else if (q.state.dead && now - (q.state.downAt ?? 0) > BACK_MS) {
      b.state.dead = false; b.state.hp = 100; b.anim.die = null;
      ctx.emit("fx", { position: { x: q.feetPosition.x, y: q.feetPosition.y + 0.2, z: q.feetPosition.z }, script: "fx\npop dust burst=12 on=disc(.4) life=.5..0.9 v=up(.6..1.2)+sdir()*.5 size=.25..0.4 acc=buoy(.3)+drag(1.4) col=<.7,.62,.5> a=0>.3:.3>.7:.15>0 sz=$size*(.6>1.8) r=sprite(smoke-puff,alpha)" });
    }
  }
}
