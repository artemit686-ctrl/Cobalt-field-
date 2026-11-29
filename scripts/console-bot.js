// БОТ ИЗ КОНСОЛИ (creator's ask, 2026-11-29): "bot <поза>" stands a spetsnaz in front of you, "bot_kick" takes him away.
// He doesn't walk or shoot: a target in the pose you named. Shot down, he falls limp and stands back up in the same pose in 3 s (her pick).
import { holdBones } from "./lib/hold.js";
import { knock, standUp } from "./lib/ragdoll.js";
export const POSES = {
  stand:  { name: "стоя",    gun: true },
  crouch: { name: "присед",  gun: true, crouch: true },
  sit:    { name: "сидя",    clip: "cdn/clip-sit-floor-loop.glb" },
  lie:    { name: "лёжа",    clip: "cdn/clip-sleep-loop.glb" },
  dance:  { name: "танец",   clip: "cdn/clip-dance-loop.glb" },
  wave:   { name: "привет",  clip: "cdn/clip-waving-single-hand-loop.glb" },
  up:     { name: "руки вверх", clip: "cdn/clip-cheer-loop.glb" },
};
export const POSE_WORDS = { stand: "stand", стоя: "stand", стой: "stand", crouch: "crouch", присед: "crouch", сесть: "sit", sit: "sit", сидя: "sit", сидит: "sit", lie: "lie", лежа: "lie", лёжа: "lie", лежит: "lie", prone: "lie", dance: "dance", танец: "dance", танцует: "dance", wave: "wave", привет: "wave", up: "up", руки: "up", сдаюсь: "up" };
const HP = 100, BACK_MS = 3000;
function pose(ctx) {
  const b = ctx.self, P = POSES[b.state.pose] ?? POSES.stand;
  b.state.crouch = !!P.crouch;
  b.anim.pose = P.clip ? { clip: P.clip, loop: "loop", weight: 2, blendIn: 0.2 } : null; // weight over 1: the gait yields to it
  const gun = ctx.getObject(b.id + "/gun"); if (gun) gun.visible = !!P.gun;
  b.bones = P.gun ? holdBones(b.id, {}, b.state.weapon) : {};
}
export function onSpawn(ctx) { pose(ctx); }
export function update(ctx) {
  const b = ctx.self, s = b.state, now = ctx.now();
  if (!s.dead && (s.hp ?? HP) <= 0) { s.dead = true; s.upAt = now + BACK_MS; b.anim.pose = null; knock(b); return ctx.sleep(BACK_MS / 1000); }
  if (s.dead && now >= (s.upAt ?? 0)) { standUp(b); s.dead = false; s.hp = HP; s.lastBy = null; pose(ctx); }
  ctx.sleep(s.dead ? Math.max(0.1, (s.upAt - now) / 1000) : undefined);
}
