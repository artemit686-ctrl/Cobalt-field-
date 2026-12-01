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
  bow: { clip: "cdn/clip-bow.glb", sec: 2.5 },
  point: { clip: "cdn/clip-point.glb", sec: 2 },
  cheer: { clip: "cdn/clip-cheer-loop.glb", sec: 3 },
  cry: { clip: "cdn/clip-cry-loop.glb", sec: 3 },
  victory: { clip: "cdn/clip-victory.glb", sec: 3 },
  backflip: { clip: "cdn/clip-backflip.glb", sec: 2.2 },
  hiphop: { clip: "cdn/clip-step-hip-hop-dance-loop.glb", sec: 8 },
  waveboth: { clip: "cdn/clip-waving-both-hands-loop.glb", sec: 2.5 },
  talk: { clip: "cdn/clip-talk-female-loop.glb", sec: 3 },
};
// seated, a gesture plays its sitting cut; one with none keeps her sitting
const SEATED = { laugh: "cdn/clip-sitting-laughing-loop.glb", clap: "cdn/clip-sitting-clapping-female-loop.glb", cheer: "cdn/clip-sitting-cheering-loop.glb", thumb: "cdn/clip-sitting-thumbs-up.glb", point: "cdn/clip-sitting-pointing.glb", talk: "cdn/clip-sitting-talking-female-loop.glb", wave: "cdn/clip-sitting-talking-female-loop.glb" };
// СКАМЕЙКА (creator's ask, 2026-11-29: «пусть тоже сможет садиться на скамейку»): the same three seats a bench as players (fps.js sitBench)
const SEATS = [-0.72, 0, 0.72], SIT_OFFSET = [0, -0.36, 0.18];
function freeSeat(ctx, near) {
  const taken = new Set(ctx.place.players.filter((p) => p.state?.emote?.k === "bench").map((p) => p.state.benchSeat));
  let best = null, bd = Infinity;
  for (const b of ctx.query({ tags: ["metro-kit"], center: near, radius: 14 })) {
    if (!String(b.id).includes("bench")) continue;
    const bp = b.feetPosition;
    SEATS.forEach((o, i) => { const key = `${b.id}:${i}`; if (taken.has(key)) return; const d = Math.hypot(bp.x + o - near.x, bp.z - near.z); if (d < bd) { bd = d; best = { key, x: bp.x + o, y: bp.y, z: bp.z, bx: bp.x }; } });
  }
  return best;
}
function standUp(ctx) {
  const s = ctx.self.state; if (!s.seat) return;
  if (s.sat) { ctx.self.model = s.model0 ?? ctx.self.model?.id ?? ctx.self.model; ctx.self.feetPosition = { x: s.seat.x, y: s.seat.y + 0.02, z: s.seat.z - 0.62 }; ctx.self.anim.sit = null; }
  // the way home rounds the bench's nearer end, never through its back (she stuck on it, creator 2026-11-29)
  const h = s.home, side = (h && h.x < s.seat.bx) ? -1.7 : 1.7, out = s.seat.z - 1.1;
  s.back = h ? [{ x: s.seat.bx + side, z: out }, { x: s.seat.bx + side, z: h.z }, { x: h.x, z: h.z }] : null;
  s.seat = null; s.sat = false; s.benchSeat = null; s.route = null;
}
// ПОЦЕЛУЙ (creator 2026-12-01): she turns to him, rises on her toes and leans in, head tilted the other way; hearts and a soft kiss
const KISS_HER = { duration: 3.2, tracks: {
  Hips: { y: [[0, 0], [0.7, 3], [2.6, 3], [3.2, 0]] },
  LeftFoot: { pitch: [[0, 0], [0.7, 25], [2.6, 25], [3.2, 0]] }, RightFoot: { pitch: [[0, 0], [0.7, 25], [2.6, 25], [3.2, 0]] },
  Spine: { pitch: [[0, 0], [0.7, 5], [2.6, 5], [3.2, 0]] }, Spine1: { pitch: [[0, 0], [0.7, 5], [2.6, 5], [3.2, 0]] },
  Neck: { pitch: [[0, 0], [0.8, -6], [2.6, -6], [3.2, 0]] },
  Head: { pitch: [[0, 0], [0.8, -8], [2.6, -8], [3.2, 0]], roll: [[0, 0], [0.8, 12], [2.6, 12], [3.2, 0]] },
} };
const HEARTS = `fx
pop hearts burst=14..18 life=1.4..2.2 on=sphere(.18) v=up(.5..0.9)+sdir()*.25 size=.05..0.09 acc=curl(.6)*.4+drag(.8) col=hdr(2.6,.5,1.1)>hdr(1.6,.3,.7) a=0>.15:1>.7:.8>0 sz=$size*flick(3,.25) r=sprite(soft-disc,add)
pop glow burst=1 life=1.6 r=light(<1,.45,.6>,a=1>0,3)`;
function kissBack(ctx, by, now) {
  const s = ctx.self.state, p = ctx.place.players.find((q) => q.id === by); if (!p) return;
  if (s.seat) standUp(ctx); s.follow = null; s.back = null;
  const me = ctx.self.feetPosition, f = p.feetPosition;
  ctx.self.yaw = (Math.atan2(-(f.x - me.x), -(f.z - me.z)) * 180) / Math.PI; s.face = by;
  ctx.self.anim.act = { clip: KISS_HER, loop: false, weight: 8, blendIn: 0.3 }; s.actUntil = now + 3200;
  const mid = { x: (me.x + f.x) / 2, y: me.y + 1.62, z: (me.z + f.z) / 2 };
  ctx.after(0.8, "kissFx", mid);
}
export function kissFx(ctx, mid) {
  ctx.emit("fx", { position: mid, script: HEARTS });
  ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-soft-romantic-kiss-on-lips-short.mp3", position: mid, volume: 0.8 });
}
const FOLLOW_MS = 20000, WALK = 1.6, RUN = 3.2; // her picks
export const updateSchedule = { every: { seconds: 0.1 } };
export const ears = {
  "npc:act": (ctx, p) => {
    const s = ctx.self.state, now = ctx.now();
    s.face = p.by ?? s.face;
    if (p.act === "sit") {
      if (s.seat) return;
      const by = ctx.place.players.find((q) => q.id === p.by), seat = freeSeat(ctx, by?.feetPosition ?? ctx.self.feetPosition);
      if (!seat) return;
      s.follow = null; s.seat = seat; s.benchSeat = seat.key; s.sat = false;
      const me = ctx.self.feetPosition, side = me.x < seat.bx ? -1.7 : 1.7; // round the bench's end when she starts behind it
      s.route = me.z > seat.z - 0.3 ? [{ x: seat.bx + side, z: me.z }, { x: seat.bx + side, z: seat.z - 1.1 }, { x: seat.x, z: seat.z - 0.62 }] : [{ x: seat.x, z: seat.z - 0.62 }];
      return;
    }
    if (p.act === "stand" || p.act === "follow" || p.act === "stay") standUp(ctx);
    if (p.act === "follow") { s.follow = { id: p.by, until: now + FOLLOW_MS }; return; }
    if (p.act === "stay" || p.act === "stand") { s.follow = null; return; }
    if (p.act === "kiss") return kissBack(ctx, p.by, now);
    const A = ACTS[p.act]; if (!A) return;
    if (s.sat && SEATED[p.act]) { const c = SEATED[p.act]; ctx.self.anim.act = { clip: c, loop: "loop", weight: 7, blendIn: 0.25 }; s.actUntil = now + A.sec * 1000; return; }
    if (s.seat) standUp(ctx); // a dance, a bow, a flip: she gets up off the bench (or forgets it on the way) and plays it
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
  if (s.sat) { const v = ctx.self.velocity; ctx.self.velocity = { x: 0, y: Math.min(0, v?.y ?? 0) + ctx.place.gravity.y * dt, z: 0 }; return ctx.sleep(0.5); }
  if (s.seat && s.route?.length) {
    const wp = s.route[0], dx = wp.x - me.x, dz = wp.z - me.z, d = Math.hypot(dx, dz);
    if (d < 0.3) { s.route = s.route.slice(1); if (!s.route.length) {
      s.sat = true; s.model0 = ctx.self.model?.id ?? ctx.self.model;
      ctx.self.model = { id: s.model0, offset: SIT_OFFSET };
      ctx.self.feetPosition = { x: s.seat.x, y: s.seat.y + 0.47, z: s.seat.z - 0.12 }; ctx.self.velocity = { x: 0, y: 0, z: 0 }; ctx.self.yaw = 0;
      ctx.self.anim.sit = { clip: "cdn/clip-sit-female-loop.glb", loop: "loop", weight: 5, blendIn: 0.35 };
      ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-wooden-bench-creak-sit-down.mp3", position: { x: s.seat.x, y: 0.5, z: s.seat.z }, volume: 0.6 });
      if (s.gait !== "idle") { s.gait = "idle"; ctx.self.anim.walk = { ...ctx.self.anim.walk, weight: 0.001 }; ctx.self.anim.run = { ...ctx.self.anim.run, weight: 0.001 }; ctx.self.anim.idle = { ...ctx.self.anim.idle, weight: 1 }; }
      return;
    } }
    const sp = WALK; ctx.self.velocity = { x: (dx / Math.max(d, 0.01)) * sp, y: (ctx.self.velocity?.y ?? 0) + ctx.place.gravity.y * dt, z: (dz / Math.max(d, 0.01)) * sp };
    if (s.gait !== "walk") { s.gait = "walk"; ctx.self.anim.idle = { ...ctx.self.anim.idle, weight: 0.001, blendIn: 0.2 }; ctx.self.anim.walk = { ...ctx.self.anim.walk, weight: 1, blendIn: 0.2 }; ctx.self.anim.run = { ...ctx.self.anim.run, weight: 0.001 }; }
    const t = (Math.atan2(-dx, -dz) * 180) / Math.PI, cur = ctx.self.yaw ?? 0, diff = ((t - cur + 540) % 360) - 180;
    ctx.self.yaw = cur + Math.sign(diff) * Math.min(Math.abs(diff), 300 * dt);
    return;
  }
  let goal = null, look = null;
  if (s.follow && now < s.follow.until) { const p = players.find((q) => q.id === s.follow.id); if (p) { goal = p.feetPosition; look = p.feetPosition; } }
  else if (s.follow) s.follow = null;
  if (!goal && s.back?.length && !s.actUntil) { const wp = s.back[0]; if (Math.hypot(wp.x - me.x, wp.z - me.z) < 0.35) s.back = s.back.length > 1 ? s.back.slice(1) : null; else goal = wp; }
  if (goal && s.follow) s.back = null;
  if (!goal) {
    if (Math.hypot(home.x - me.x, home.z - me.z) > 0.4) goal = home;
    let best = 5; for (const p of players) { const d = Math.hypot(p.feetPosition.x - me.x, p.feetPosition.z - me.z); if (d < best) { best = d; look = p.feetPosition; } }
  }
  let vx = 0, vz = 0;
  if (goal) { const dx = goal.x - me.x, dz = goal.z - me.z, d = Math.hypot(dx, dz), stop = s.follow ? 1.6 : 0.3; if (d > stop) { const sp = d > 4 ? RUN : WALK; vx = (dx / d) * sp; vz = (dz / d) * sp; look = goal; } }
  ctx.self.velocity = { x: vx, y: (ctx.self.velocity?.y ?? 0) + ctx.place.gravity.y * dt, z: vz };
  const sp = Math.hypot(vx, vz), moving = sp > 0.1;
  const mem = ctx.self.session; // stuck guard: wants to walk, hasn't moved 0.3 m in 2.5 s
  if (moving && !s.follow) {
    if (!mem.at || Math.hypot(me.x - mem.x, me.z - mem.z) > 0.3) { mem.at = now; mem.x = me.x; mem.z = me.z; }
    else if (now - mem.at > 2500) { mem.at = 0; if (s.back?.length) s.back = s.back.slice(1).length ? s.back.slice(1) : null; else { ctx.self.feetPosition = { x: home.x, y: home.y, z: home.z }; } }
  } else mem.at = 0;
  if (moving && s.actUntil) { s.actUntil = 0; ctx.self.anim.act = null; }
  const w = moving ? (sp > 2.5 ? "run" : "walk") : "idle";
  if (s.gait !== w) { s.gait = w; ctx.self.anim.idle = { ...ctx.self.anim.idle, weight: w === "idle" ? 1 : 0.001, blendIn: 0.2 }; ctx.self.anim.walk = { ...ctx.self.anim.walk, weight: w === "walk" ? 1 : 0.001, blendIn: 0.2 }; ctx.self.anim.run = { ...ctx.self.anim.run, weight: w === "run" ? 1 : 0.001, blendIn: 0.2 }; }
  const target = look ? (Math.atan2(-(look.x - me.x), -(look.z - me.z)) * 180) / Math.PI : s.homeYaw ?? 90;
  const cur = ctx.self.yaw ?? 0, diff = ((target - cur + 540) % 360) - 180;
  if (Math.abs(diff) > 2) ctx.self.yaw = cur + Math.sign(diff) * Math.min(Math.abs(diff), 240 * dt);
}
