// The body's legs: stick or WASD relative to the look, jump, gravity, slowed by a crouch or the red dot.
import PLAYER from './lib/data/player.yml'
import C from './lib/data/combat.yml'
function walkOf(ctx) { return (ctx.self.session['player.js'] ??= {}) }
export function onInput(ctx, input) {
  const s = ctx.self.state
  const facingSin = input.axes.aimYawSin ?? 0, facingCos = input.axes.aimYawCos ?? 1
  const moveX = input.axes.moveX ?? 0, moveZ = input.axes.moveZ ?? 0
  const mag = Math.hypot(moveX, moveZ), nx = mag > 1 ? moveX / mag : moveX, nz = mag > 1 ? moveZ / mag : moveZ
  const k = s.dead ? 0 : s.crouch ? C.crouchSpeed : s.ads ? C.adsSpeed : 1
  walkOf(ctx).moveIntent = { x: (facingCos * nx - facingSin * nz) * PLAYER.walkSpeed * k, z: -(facingSin * nx + facingCos * nz) * PLAYER.walkSpeed * k }
  if (input.pressed.jump && ctx.self.grounded && !ctx.self.parent && !s.dead) {
    const v = ctx.self.velocity
    ctx.self.velocity = { x: v.x, y: PLAYER.jumpSpeed, z: v.z }
  }
}
export function update(ctx, dt) {
  if (ctx.self.parent) return
  if (ctx.self.state.dead) return
  const v = ctx.self.velocity
  const intent = walkOf(ctx).moveIntent ?? { x: 0, z: 0 }
  const along = intent.x * v.x + intent.z * v.z > 0 || (v.x === 0 && v.z === 0 && (intent.x !== 0 || intent.z !== 0))
  const step = (along ? PLAYER.acceleration : PLAYER.deceleration) * dt
  const dx = intent.x - v.x, dz = intent.z - v.z, gap = Math.hypot(dx, dz), k = gap > step ? step / gap : 1
  const vx = v.x + dx * k, vz = v.z + dz * k
  ctx.self.velocity = { x: vx, y: v.y + ctx.place.gravity.y * dt, z: vz }
}
