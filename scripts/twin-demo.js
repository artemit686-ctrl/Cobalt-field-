// ДВОЙНИК-ДЕМО (creator 2026-11-30: «пусть он побегает кругом, стрейфит, попрыгает, поприседает, постреляет, ляжет, и всё это несколько раз»)
// a show loop for the test twin: the same pack clips the player's fighter plays, one after another, round and round. Durations are her picks.
const C = "cdn/clip-";
const SP = {
  idle: C + "sp-rifle-aiming-idle-332c914d-loop.glb", run: C + "sp-rifle-run-03f43fd2-loop.glb",
  left: C + "sp-strafe-left-817d76ba-loop.glb", right: C + "sp-strafe-right-badf6bb9-loop.glb",
  jump: C + "sp-rifle-jump-3be9d6ac.glb", fire: C + "sp-firing-rifle-80616c4f.glb",
  crouch: C + "sp2-idle-crouching-aiming-6945caea-loop.glb", crouchWalk: C + "sp2-crouch-walking-eaee03e6-loop.glb",
  crouchFire: C + "sp2-crouch-rapid-fire-6c3b0157-loop.glb", prone: C + "sp2-prone-idle-e8fa7f76-loop.glb",
  proneFire: C + "sp2-prone-firing-rifle-0b3c361c-loop.glb",
};
// { clip, s: seconds, move: "circle" | "left" | "right" | "jump" | null, speed m/s, fire: shots a second }
const PLAN = [
  { clip: "run", s: 6, move: "circle", speed: 4 },
  { clip: "idle", s: 1 },
  { clip: "left", s: 2, move: "left", speed: 2.2 },
  { clip: "right", s: 2, move: "right", speed: 2.2 },
  { clip: "left", s: 2, move: "left", speed: 2.2 },
  { clip: "right", s: 2, move: "right", speed: 2.2 },
  { clip: "jump", s: 1.1, move: "jump" }, { clip: "jump", s: 1.1, move: "jump" }, { clip: "jump", s: 1.1, move: "jump" },
  { clip: "crouch", s: 1.5 }, { clip: "idle", s: 0.8 }, { clip: "crouch", s: 1.5 },
  { clip: "crouchWalk", s: 3, move: "circle", speed: 1.3 },
  { clip: "crouchFire", s: 2, fire: 8 },
  { clip: "idle", s: 0.6 },
  { clip: "fire", s: 2.5, fire: 8 },
  { clip: "prone", s: 3 },
  { clip: "proneFire", s: 2.5, fire: 8 },
  { clip: "idle", s: 1 },
];
const R = 3;

export function onSpawn(ctx) { const s = ctx.self.state; if (!s.home) s.home = { x: ctx.self.feetPosition.x, z: ctx.self.feetPosition.z + R }; }

export function update(ctx, dt) {
  const s = ctx.self.state, m = ctx.self.session, now = ctx.now();
  s.home ??= { x: ctx.self.feetPosition.x, z: ctx.self.feetPosition.z + R };
  m.i ??= -1; m.ang ??= Math.PI / 2; m.until ??= 0;
  if (now >= m.until) { // next beat
    m.i = (m.i + 1) % PLAN.length; const p = PLAN[m.i];
    m.until = now + p.s * 1000; m.start = now; m.shotAt = now;
    const loop = p.move === "jump" ? "once" : "loop";
    ctx.self.anim.spBase = { clip: SP[p.clip], loop, weight: 1, blendIn: 0.2, clampWhenFinished: loop === "once" };
    if (p.move === "left" || p.move === "right") m.strafeYaw ??= ctx.self.rotation?.yaw ?? 0;
  }
  const p = PLAN[m.i], f = ctx.self.feetPosition;
  let x = f.x, z = f.z, yaw = ctx.self.rotation?.yaw ?? 0;
  if (p.move === "circle") { // counter-clockwise round the home, facing along the run
    m.ang += (p.speed / R) * dt;
    x = s.home.x + Math.cos(m.ang) * R; z = s.home.z + Math.sin(m.ang) * R;
    const dx = -Math.sin(m.ang), dz = Math.cos(m.ang); yaw = Math.atan2(-dx, -dz) * 180 / Math.PI;
  } else if (p.move === "left" || p.move === "right") { // sideways along his own right axis, eyes kept ahead
    const yr = yaw * Math.PI / 180, sgn = p.move === "right" ? 1 : -1;
    x += Math.cos(yr) * p.speed * sgn * dt; z += -Math.sin(yr) * p.speed * sgn * dt;
  }
  const g = s.groundY ?? ctx.place.terrain?.heightAt?.(x, z) ?? 0;
  let y = g;
  if (p.move === "jump") { const t = (now - m.start) / (p.s * 1000); y = g + Math.max(0, 4 * 0.55 * t * (1 - t)); } // a 55 cm hop
  ctx.self.feetPosition = { x, y, z };
  if (Math.abs((ctx.self.rotation?.yaw ?? 0) - yaw) > 0.1) ctx.self.rotation = { yaw };
  if (p.fire && now - m.shotAt >= 1000 / p.fire) { // muzzle flash and the shot, at the barrel
    m.shotAt = now; const yr = yaw * Math.PI / 180, h = p.clip === "proneFire" ? 0.3 : p.clip === "crouchFire" ? 0.95 : 1.4;
    const pos = { x: x - Math.sin(yr) * 0.9 + Math.cos(yr) * 0.12, y: y + h, z: z - Math.cos(yr) * 0.9 - Math.sin(yr) * 0.12 };
    ctx.emit("fx", { position: pos, script: `fx
pop flash burst=1 life=.06 size=.35 col=hdr(5,3.2,1.2) a=1>0 sz=$size r=sprite(soft-disc,add)
pop glow burst=1 life=.07 r=light(<1,.7,.35>,6,4)` });
    ctx.emit("playSound", { clip: "/cdn/moodboard-realistic-gritty/sfx-rifle-shot.mp3", position: pos, volume: 0.5, maxDistance: 60 });
  }
}
