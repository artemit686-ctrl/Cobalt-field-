// First-person eye: at your eyes (lower in a crouch, on the floor when down), the red dot narrows the view,
// each shot climbs the muzzle a little and the look keeps it.
import CAMERA from './lib/data/camera.yml'
const RAD = 180 / Math.PI
export function update(ctx, dt) {
  ctx.self.hideLocalPlayer = true // your own soldier body never draws from your eye (creator, 2026-11-28: "убери ноги от первого лица"); others still see it
  const target = ctx.self.target
  if (!target) return
  const st = ctx.player?.state ?? {}, c = ctx.self.state
  const goal = st.dead ? 0.45 : st.crouch ? 1.05 : CAMERA.eyeHeight ?? 1.6
  c.eye = (c.eye ?? goal) + (goal - (c.eye ?? goal)) * Math.min(1, dt * 10)
  const pos = target.feetPosition
  ctx.self.feetPosition = { x: pos.x, y: pos.y + c.eye, z: pos.z }
  const fovGoal = st.scoped ? 14 : st.ads ? 50 : 70
  c.fov = st.scoped && c.fov > 30 ? fovGoal : (c.fov ?? 70) + (fovGoal - (c.fov ?? 70)) * Math.min(1, dt * 12)
  ctx.self.fov = c.fov
  ctx.self.sensitivity = st.scoped ? 0.75 : st.ads ? 1.9 : 3
  const view = ctx.self.view
  // recoil climb: the gun's session sums it, the eye takes it once
  const fps = ctx.player?.session?.fps
  if (view && fps && (fps.climb || fps.climbX)) {
    c.pitch = view.pitch + fps.climb; c.yaw = view.yaw + (fps.climbX ?? 0)
    fps.climb = 0; fps.climbX = 0
  }
  // the punch: each shot throws the eye up and to a side, a spring brings it back onto the line
  if (fps && (fps.recP || fps.recY)) { c.rpV = (c.rpV || 0) + (fps.recP || 0) * 22; c.ryV = (c.ryV || 0) + (fps.recY || 0) * 22; fps.recP = 0; fps.recY = 0 }
  const K = 160, D = 22, h = Math.min(0.05, Number.isFinite(dt) ? dt : 1 / 60)
  for (const k of ['rp', 'rpV', 'ry', 'ryV']) if (!Number.isFinite(c[k])) c[k] = 0
  c.rpV += (-K * c.rp - D * c.rpV) * h; c.rp += c.rpV * h
  c.ryV += (-K * c.ry - D * c.ryV) * h; c.ry += c.ryV * h
  if (Math.abs(c.rp) < 1e-5 && Math.abs(c.rpV) < 1e-4) { c.rp = 0; c.rpV = 0 }
  if (Math.abs(c.ry) < 1e-5 && Math.abs(c.ryV) < 1e-4) { c.ry = 0; c.ryV = 0 }
  if (view) ctx.self.rotation = { yaw: (view.yaw + c.ry) * RAD, pitch: (view.pitch + c.rp) * RAD }
}
