// First-person eye: at your eyes (lower in a crouch, on the floor when down), the red dot narrows the view,
// each shot climbs the muzzle a little and the look keeps it.
import CAMERA from './lib/data/camera.yml'
import { raycast } from 'builtin/physics'
const RAD = 180 / Math.PI
export function update(ctx, dt) {
  ctx.self.hideLocalPlayer = !ctx.player?.state?.dead && !(ctx.self.state.tp > 0.05) // dead: the death cam watches your own thrown body; your own soldier body never draws from your eye (creator, 2026-11-28: "убери ноги от первого лица"); others still see it
  const target = ctx.self.target
  if (!target) return
  const st = ctx.player?.state ?? {}, c = ctx.self.state
  // ТУРНИРНАЯ КАМЕРА (creator's ask, 2026-11-29): on Savi's filming page (state.director) a director cuts between
  // behind fighter A at B, behind B at A, high over the map, and from the side of the duel: a shot each ~6 s
  if (st.director) { director(ctx, dt, c); return }
  // ТРЕЙЛЕР: a film shot Savi sets on her own body's session (never a player's): orbit or dolly around a point
  const film = target.session?.film ?? ctx.player?.session?.film ?? ctx.player?.state?.film
  if (film) {
    c.ft = film.id === c.fid ? (c.ft ?? 0) + dt : 0; c.fid = film.id
    const k = c.ft, f = film
    let eye, aim
    if (f.kind === 'dolly') { const u = Math.min(1, k / (f.dur ?? 7)), e = u * u * (3 - 2 * u); eye = { x: f.a[0] + (f.b[0] - f.a[0]) * e, y: f.a[1] + (f.b[1] - f.a[1]) * e, z: f.a[2] + (f.b[2] - f.a[2]) * e }; aim = { x: f.aim[0] + (f.aim2?.[0] ?? f.aim[0]) * 0 + ((f.aim2 ?? f.aim)[0] - f.aim[0]) * e, y: f.aim[1] + ((f.aim2 ?? f.aim)[1] - f.aim[1]) * e, z: f.aim[2] + ((f.aim2 ?? f.aim)[2] - f.aim[2]) * e } }
    else { const a = (f.a0 ?? 0) + k * (f.spin ?? 0.15), r = f.r - k * (f.dr ?? 0.8), h = f.h - k * (f.dh ?? 0.4); eye = { x: f.c[0] + Math.sin(a) * r, y: f.c[1] + h, z: f.c[2] + Math.cos(a) * r }; aim = { x: f.c[0], y: f.c[1] + (f.ay ?? 1.5), z: f.c[2] } }
    const dx = aim.x - eye.x, dy = aim.y - eye.y, dz = aim.z - eye.z
    ctx.self.feetPosition = eye; ctx.self.fov = f.fov ?? 60; ctx.self.hideLocalPlayer = true
    ctx.self.rotation = { yaw: Math.atan2(-dx, -dz) * RAD, pitch: Math.atan2(dy, Math.hypot(dx, dz)) * RAD }
    return
  }
  const goal = st.dead ? 0.45 : st.crouch ? 1.05 : CAMERA.eyeHeight ?? 1.6
  c.eye = (c.eye ?? goal) + (goal - (c.eye ?? goal)) * Math.min(1, dt * 10)
  // КАМЕРА СМЕРТИ (creator's ask, 2026-11-29): the look freezes where you last looked; the eye drifts back and up
  // behind the thrown body (its hips bone, wherever the ragdoll carries it), still facing that frozen way
  if (st.dead) {
    const view0 = ctx.self.view
    if (!c.dc) c.dc = { yaw: view0?.yaw ?? 0, pitch: Math.min(view0?.pitch ?? 0, 0.1), t: 0, at: null }
    const d = c.dc; d.t = Math.min(1, d.t + dt / 0.8)
    const hip = target.skeleton?.[0]?.currentWorldPosition, f = target.feetPosition
    const body = hip && Number.isFinite(hip.x) ? hip : { x: f.x, y: f.y + 0.6, z: f.z }
    d.at = d.at ? { x: d.at.x + (body.x - d.at.x) * Math.min(1, dt * 8), y: d.at.y + (body.y - d.at.y) * Math.min(1, dt * 8), z: d.at.z + (body.z - d.at.z) * Math.min(1, dt * 8) } : { ...body }
    const e = d.t * d.t * (3 - 2 * d.t), back = 0.2 + 2.6 * e, up = 1.0 + 0.9 * e, pitch = d.pitch - 0.45 * e
    const fx = -Math.sin(d.yaw), fz = -Math.cos(d.yaw)
    ctx.self.feetPosition = { x: d.at.x - fx * back, y: d.at.y + up, z: d.at.z - fz * back }
    ctx.self.fov = c.fov = 70
    ctx.self.rotation = { yaw: d.yaw * RAD, pitch: pitch * RAD }
    return
  }
  if (c.dc) { c.dc = null; c.eye = goal }
  const pos = target.feetPosition
  // ЭМОЦИИ (creator's ask, 2026-11-29): an emote pulls the eye back behind your soldier, looking at him; it ends and the eye glides home
  c.tp = Math.max(0, Math.min(1, (c.tp ?? 0) + (st.emote ? dt / 0.45 : -dt / 0.3)))
  if (c.tp > 0) {
    const v = ctx.self.view, yaw = v?.yaw ?? 0, pitch = Math.max(-0.9, Math.min(0.5, v?.pitch ?? 0)), e = c.tp * c.tp * (3 - 2 * c.tp)
    const head = { x: pos.x, y: pos.y + 1.45, z: pos.z }
    const dir = { x: Math.sin(yaw) * Math.cos(pitch), y: -Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch) } // straight back from the look
    let far = 3.0
    try { const hit = raycast(ctx, head, dir, { distance: far + 0.3, ignoreEntities: [target.id], physicsOnly: true }); if (hit) far = Math.max(0.6, hit.distance - 0.3) } catch (err) {}
    const d = far * e, side = 0.35 * e
    const eye = { x: pos.x + (head.x - pos.x), y: pos.y + c.eye + (head.y + dir.y * d - pos.y - c.eye) * e, z: pos.z }
    ctx.self.feetPosition = { x: eye.x + dir.x * d + Math.cos(yaw) * side, y: eye.y + 0.25 * e, z: eye.z + dir.z * d - Math.sin(yaw) * side }
    ctx.self.fov = c.fov = 70
    if (v) ctx.self.rotation = { yaw: yaw * RAD, pitch: (v.pitch - 0.12 * e) * RAD }
    return
  }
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

function director(ctx, dt, c) {
  ctx.self.hideLocalPlayer = true
  const seen = new Map()
  for (const p of ctx.place?.players ?? []) if (p.state?.team && !p.state?.observer && !p.state?.director) seen.set(p.id, p)
  try { for (const o of ctx.query({ anyTags: ['player', 'helper'], center: { x: 0, y: 0, z: 0 }, radius: 600 }) ?? []) if (o.state?.team && !o.state?.observer && !o.state?.director && !seen.has(o.id)) seen.set(o.id, o) } catch (e) {}
  const F = [...seen.values()].sort((a, b) => (a.state.team < b.state.team ? -1 : 1))
  c.dt = (c.dt ?? 0) + dt
  const SHOT = 6, n = Math.floor(c.dt / SHOT) % 4
  const cut = n !== c.dn; c.dn = n
  const A = F[0]?.feetPosition ?? { x: 0, y: 0, z: 0 }, B = F[1]?.feetPosition ?? F[0]?.feetPosition ?? { x: 0, y: 0, z: 8 }
  const mid = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2, z: (A.z + B.z) / 2 }
  const dx = B.x - A.x, dz = B.z - A.z, len = Math.max(0.5, Math.hypot(dx, dz)), ux = dx / len, uz = dz / len
  let eye, aim, fov = 58
  const behind = (P, Q, sx, sz) => { // over the shoulder of P, looking at Q; pulled in where a wall stands behind
    const head = { x: P.x, y: P.y + 1.7, z: P.z }; let back = 3.4
    try { const hit = raycast(ctx, head, { x: -sx, y: 0.35, z: -sz }, { distance: back + 0.4, physicsOnly: true, ignoreEntities: F.map((f) => f.id) }); if (hit) back = Math.max(0.8, hit.distance - 0.4) } catch (e) {}
    return { eye: { x: P.x - sx * back + sz * 0.7, y: P.y + 2.3, z: P.z - sz * back - sx * 0.7 }, aim: { x: Q.x, y: Q.y + 1.1, z: Q.z } }
  }
  if (n === 0 && F.length) ({ eye, aim } = behind(A, B, ux, uz))
  else if (n === 1 && F.length > 1) ({ eye, aim } = behind(B, A, -ux, -uz))
  else if (n === 2 || !F.length) { const h = Math.max(26, len * 1.1); eye = { x: mid.x + uz * 6, y: mid.y + h, z: mid.z - ux * 6 }; aim = { x: mid.x, y: mid.y, z: mid.z }; fov = 55 }
  else { const d = Math.max(12, len * 0.85); eye = { x: mid.x - uz * d, y: mid.y + 4.5, z: mid.z + ux * d }; aim = { x: mid.x, y: mid.y + 1.2, z: mid.z }; fov = 52 }
  const k = cut || !c.de ? 1 : Math.min(1, dt * 3.5)
  c.de = c.de ? { x: c.de.x + (eye.x - c.de.x) * k, y: c.de.y + (eye.y - c.de.y) * k, z: c.de.z + (eye.z - c.de.z) * k } : eye
  c.da = c.da ? { x: c.da.x + (aim.x - c.da.x) * k, y: c.da.y + (aim.y - c.da.y) * k, z: c.da.z + (aim.z - c.da.z) * k } : aim
  const ax = c.da.x - c.de.x, ay = c.da.y - c.de.y, az = c.da.z - c.de.z
  ctx.self.feetPosition = c.de; ctx.self.fov = fov
  ctx.self.rotation = { yaw: Math.atan2(-ax, -az) * RAD, pitch: Math.atan2(ay, Math.hypot(ax, az)) * RAD }
}
