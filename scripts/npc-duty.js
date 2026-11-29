// ДЕЖУРНАЯ (creator's ask, 2026-11-29): a woman on duty at Кобальтовая. She turns to whoever is near; a player's words reach her
// through fps.js (llm:chat on the asker's own machine, memory per player); her answer names one act she then plays here.
const ACTS = {
  wave: { clip: "cdn/clip-waving-single-hand-loop.glb", sec: 2.5 },
  salute: { clip: "cdn/clip-salute.glb", sec: 2.5 },
  laugh: { clip: "cdn/clip-laugh-loop.glb", sec: 3 },
  dance: { clip: "cdn/clip-dance-loop.glb", sec: 8 },
  nod: { clip: "cdn/clip-nod-yes.glb", sec: 2 },
  no: { clip: "cdn/clip-shake-no.glb", sec: 2 },
  clap: { clip: "cdn/clip-clap-loop.glb", sec: 3 },
  shrug: { clip: "cdn/clip-shrug.glb", sec: 2 },
  angry: { clip: "cdn/clip-angry.glb", sec: 2.5 },
  thumb: { clip: "cdn/clip-thumbs-up.glb", sec: 2 },
};
const FOLLOW_MS = 20000, WALK = 1.6, RUN = 3.2; // her picks
export const updateSchedule = { every: { seconds: 0.1 } };
export const ears = {
  "npc:act": (ctx, p) => {
    const s = ctx.self.state, now = ctx.now();
    s.face = p.by ?? s.face;
    if (p.act === "follow") { s.follow = { id: p.by, until: now + FOLLOW_MS }; return; }
    if (p.act === "stay") { s.follow = null; return; }
    const A = ACTS[p.act]; if (!A) return;
    ctx.self.anim.act = { clip: A.clip, loop: "loop", weight: 6, blendIn: 0.25 };
    s.actUntil = now + A.sec * 1000;
  },
};
export function onSpawn(ctx) {
  ctx.self.anim.idle = { clip: "cdn/clip-idle-female-loop.glb", loop: "loop", weight: 1 };
  ctx.self.anim.walk = { clip: "Walk", loop: "loop", weight: 0.001 };
  ctx.self.anim.run = { clip: "Run", loop: "loop", weight: 0.001 };
}
export function update(ctx, dt) {
  const s = ctx.self.state, now = ctx.now(), me = ctx.self.feetPosition, home = s.home ?? { x: me.x, y: me.y, z: me.z };
  s.home ??= home;
  if (s.actUntil && now > s.actUntil) { s.actUntil = 0; ctx.self.anim.act = null; }
  const players = ctx.place.players;
  let goal = null, look = null;
  if (s.follow && now < s.follow.until) { const p = players.find((q) => q.id === s.follow.id); if (p) { goal = p.feetPosition; look = p.feetPosition; } }
  else if (s.follow) s.follow = null;
  if (!goal) {
    if (Math.hypot(home.x - me.x, home.z - me.z) > 0.4) goal = home;
    let best = 5; for (const p of players) { const d = Math.hypot(p.feetPosition.x - me.x, p.feetPosition.z - me.z); if (d < best) { best = d; look = p.feetPosition; } }
  }
  let vx = 0, vz = 0;
  if (goal) { const dx = goal.x - me.x, dz = goal.z - me.z, d = Math.hypot(dx, dz), stop = s.follow ? 1.6 : 0.3; if (d > stop) { const sp = d > 4 ? RUN : WALK; vx = (dx / d) * sp; vz = (dz / d) * sp; look = goal; } }
  ctx.self.velocity = { x: vx, y: (ctx.self.velocity?.y ?? 0) + ctx.place.gravity.y * dt, z: vz };
  const sp = Math.hypot(vx, vz), moving = sp > 0.1;
  if (moving && s.actUntil) { s.actUntil = 0; ctx.self.anim.act = null; }
  const w = moving ? (sp > 2.5 ? "run" : "walk") : "idle";
  if (s.gait !== w) { s.gait = w; ctx.self.anim.idle = { ...ctx.self.anim.idle, weight: w === "idle" ? 1 : 0.001, blendIn: 0.2 }; ctx.self.anim.walk = { ...ctx.self.anim.walk, weight: w === "walk" ? 1 : 0.001, blendIn: 0.2 }; ctx.self.anim.run = { ...ctx.self.anim.run, weight: w === "run" ? 1 : 0.001, blendIn: 0.2 }; }
  const target = look ? (Math.atan2(-(look.x - me.x), -(look.z - me.z)) * 180) / Math.PI : s.homeYaw ?? 90;
  const cur = ctx.self.yaw ?? 0, diff = ((target - cur + 540) % 360) - 180;
  if (Math.abs(diff) > 2) ctx.self.yaw = cur + Math.sign(diff) * Math.min(Math.abs(diff), 240 * dt);
}
