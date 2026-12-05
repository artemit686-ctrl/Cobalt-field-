// a showcase dummy: stands and breathes on the library idle (creator 2026-12-05: «заспавнишь возле меня бота, я гляну»)
export function onSpawn(ctx) {
  ctx.self.anim.base = { clip: "cdn/clip-idle-loop.glb", loop: true, weight: 1 };
}
