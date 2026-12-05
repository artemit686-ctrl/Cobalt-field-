// a showcase dummy for the blocky spetsnaz: its own breathing, no library clip (creator's rule: animations made by hand)
// a slow chest rise and a glance aside, small enough that the R6 blocks stay square
const BREATHE = { duration: 4, tracks: {
  Spine: { pitch: [0, -1.6, 0, -1.2, 0] },
  Spine01: { pitch: [0, -0.8, 0, -0.6, 0] },
  Head: { yaw: [0, 0, 9, 9, 0], pitch: [0, 1, 0, 1, 0] },
} };
export function onSpawn(ctx) {
  ctx.self.anim.base = { clip: BREATHE, loop: "loop", weight: 1 };
}
