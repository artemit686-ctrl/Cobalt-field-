// First-person eye: at your eyes (lower in a crouch, on the floor when down), the red dot narrows the view,
// each shot climbs the muzzle a little and the look keeps it.
import CAMERA from './lib/data/camera.yml'
const RAD = 180 / Math.PI
export function update(ctx, dt) {
  ctx.self.hideLocalPlayer = true
  const target = ctx.self.target
  if (!target) return
  const st = ctx.player?.state ?? {}, c = ctx.self.state
  const goal = st.dead ? 0.45 : st.crouch ? 1.05 : CAMERA.eyeHeight ?? 1.6
  c.eye = (c.eye ?? goal) + (goal - (c.eye ?? goal)) * Math.min(1, dt * 10)
  const pos = target.feetPosition
  ctx.self.feetPosition = { x: pos.x, y: pos.y + c.eye, z: pos.z }
  const fovGoal = st.ads ? 50 : 70
  c.fov = (c.fov ?? 70) + (fovGoal - (c.fov ?? 70)) * Math.min(1, dt * 12)
  ctx.self.fov = c.fov
  ctx.self.sensitivity = st.ads ? 1.9 : 3
  const view = ctx.self.view
  // recoil climb: the gun's session sums it, the eye takes it once
  const fps = ctx.player?.session?.fps
  if (view && fps && (fps.climb || fps.climbX)) {
    c.pitch = view.pitch + fps.climb; c.yaw = view.yaw + (fps.climbX ?? 0)
    fps.climb = 0; fps.climbX = 0
  }
  if (view) ctx.self.rotation = { yaw: view.yaw * RAD, pitch: view.pitch * RAD }
}
