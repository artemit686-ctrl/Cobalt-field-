// First-person eye: at your eyes (lower in a crouch, on the floor when down), the red dot narrows the view,
// each shot climbs the muzzle a little and the look keeps it.
import CAMERA from './lib/data/camera.yml'
import { raycast } from 'builtin/physics'
const RAD = 180 / Math.PI
export function update(ctx, dt) {
  ctx.self.hideLocalPlayer = !ctx.player?.state?.dead && !(ctx.self.state.tp > 0.05) && (!ctx.player?.state?.tpv || (ctx.player.state.ads && ["sniper", "ksvk", "svd", "mk14"].includes(ctx.player.state.weapon))) // dead: the death cam watches your own thrown body; your own soldier body never draws from your eye (creator, 2026-11-28: "убери ноги от первого лица"); others still see it
  const target = ctx.self.target
  if (!target) return
  const st = ctx.player?.state ?? {}, c = ctx.self.state
  // ТУРНИРНАЯ КАМЕРА (creator's ask, 2026-11-29): on Savi's filming page (state.director) a director cuts between
  // behind fighter A at B, behind B at A, high over the map, and from the side of the duel: a shot each ~6 s
  if (st.director) { director(ctx, dt, c); return }
  // CONFLICT ZONE bunker: a still shot of your soldier on his mark, a little off to the side, the menu round him
  if (st.hub) { // ОТРЯД (creator 2026-12-01): a mate joins, the shot eases back to hold the whole plinth (slots x 0, -1.6, 1.6, -3.2)
    const n = Math.max(1, Math.min(4, st.hubN ?? 1)), k = (c.hubK ?? 0) + (((n - 1) / 3) - (c.hubK ?? 0)) * Math.min(1, dt * 2.5); c.hubK = k
    const cx = -0.8 * Math.min(1, (n - 1) / 1.5) * (n > 2 ? 1 : 0.5)
    const eye = { x: 1.1 + (cx - 1.1) * k, y: 0.05 + 1.35 + 0.55 * k, z: 3.4 + 1.6 * k }, aim = { x: 0.35 + (cx - 0.35) * k, y: 0.05 + 1.0, z: 0 }
    const dx = aim.x - eye.x, dy = aim.y - eye.y, dz = aim.z - eye.z
    ctx.self.feetPosition = eye; ctx.self.fov = c.fov = 50 + 8 * k; ctx.self.hideLocalPlayer = false
    ctx.self.rotation = { yaw: Math.atan2(-dx, -dz) * RAD, pitch: Math.atan2(dy, Math.hypot(dx, dz)) * RAD }
    return }
  // ЛУЧШИЙ ИГРОК (creator's pick #10): the match is over: every eye circles the best fighter for 7 s while he celebrates
  { const P = ctx.place?.state, mv = P?.phase === 'over' ? P.mvp : null, hero = mv && (ctx.now() - mv.at < 7000) ? ctx.getObject?.(mv.id) : null
    if (hero?.feetPosition) {
      c.mt = mv.at === c.mat ? (c.mt ?? 0) + dt : 0; c.mat = mv.at
      const f = hero.feetPosition, a = 0.6 + c.mt * 0.35, r = 3.4 - Math.min(1, c.mt / 7) * 0.9
      const eye = { x: f.x + Math.sin(a) * r, y: f.y + 1.55, z: f.z + Math.cos(a) * r }, aim = { x: f.x, y: f.y + 1.15, z: f.z }
      const dx = aim.x - eye.x, dy = aim.y - eye.y, dz = aim.z - eye.z
      ctx.self.feetPosition = eye; ctx.self.fov = c.fov = 55; ctx.self.hideLocalPlayer = false
      ctx.self.rotation = { yaw: Math.atan2(-dx, -dz) * RAD, pitch: Math.atan2(dy, Math.hypot(dx, dz)) * RAD }
      return
    } }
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
  const goal = st.dead ? 0.45 : st.downed ? 0.5 : st.prone ? 0.55 : st.crouch ? 1.05 : CAMERA.eyeHeight ?? 1.6
  c.eye = (c.eye ?? goal) + (goal - (c.eye ?? goal)) * Math.min(1, dt * 10)
  // КАМЕРА СМЕРТИ (creator's ask, 2026-11-29): the look freezes where you last looked; the eye drifts back and up
  // behind the thrown body (its hips bone, wherever the ragdoll carries it), still facing that frozen way
  // НАБЛЮДЕНИЕ (#29): dead for the round, the eye rides over a living teammate's shoulder, looking where he looks
  if (st.dead && st.spec) {
    const mate = ctx.getObject?.(st.spec.id) ?? null
    if (mate && mate.feetPosition) {
      const r = mate.rotation, yaw = typeof r === 'number' ? r / RAD : r?.w != null ? Math.atan2(2 * (r.w * r.y + r.x * r.z), 1 - 2 * (r.y * r.y + r.x * r.x)) : (r?.yaw ?? 0) / RAD
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), f = mate.feetPosition
      const head = { x: f.x, y: f.y + 1.7, z: f.z }
      let back = 1.7
      try { const hit = raycast(ctx, head, { x: -fx, y: 0.15, z: -fz }, { distance: back + 0.3, ignoreEntities: [mate.id, target.id], physicsOnly: true }); if (hit) back = Math.max(0.4, hit.distance - 0.3) } catch (err) {}
      const goal = { x: head.x - fx * back + rx * 0.35, y: head.y + 0.15 + back * 0.12, z: head.z - fz * back + rz * 0.35 }
      c.sp = c.sp && c.spId === st.spec.id ? { x: c.sp.x + (goal.x - c.sp.x) * Math.min(1, dt * 10), y: c.sp.y + (goal.y - c.sp.y) * Math.min(1, dt * 10), z: c.sp.z + (goal.z - c.sp.z) * Math.min(1, dt * 10) } : goal
      c.spId = st.spec.id
      c.syaw = c.syaw == null ? yaw : c.syaw + Math.atan2(Math.sin(yaw - c.syaw), Math.cos(yaw - c.syaw)) * Math.min(1, dt * 8)
      ctx.self.feetPosition = c.sp; ctx.self.fov = c.fov = 70; ctx.self.hideLocalPlayer = true
      ctx.self.rotation = { yaw: c.syaw * RAD, pitch: -6 }
      return
    }
  }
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
  // CONFLICT ZONE (creator 2026-11-30: «геймплей режима только от третьего лица»): over the right shoulder in the raid;
  // aiming pulls in close, a scope still looks through the glass. Her picks: 2.6 m back, 0.6 m right, 1.25 m when aiming.
  if (st.poseMode) { // РЕЖИМ ПОЗЫ (creator 2026-12-05 «персонаж должен смотреть в одну сторону, не следовать за камерой»): the camera orbits the still fighter; a finger drag turns it round him
    const v = ctx.self.view, yaw = v?.yaw ?? 0, pitch = Math.max(-1.5, Math.min(1.45, v?.pitch ?? 0)), D = 2.9 // creator 2026-12-05 «свободно двигать камерой, вверх вниз»: full orbit over and under, the left pad lifts the whole view
    c.pl = (c.pl ?? 0) + ((st.poseLift ?? 0) - (c.pl ?? 0)) * Math.min(1, dt * 12)
    const aim = { x: pos.x, y: pos.y + 1.1 + c.pl, z: pos.z }, back = { x: Math.sin(yaw) * Math.cos(pitch), y: -Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch) }
    ctx.self.feetPosition = { x: aim.x + back.x * D, y: Math.max(pos.y + 0.05, aim.y + back.y * D), z: aim.z + back.z * D }; ctx.self.fov = c.fov = 50; ctx.self.hideLocalPlayer = false
    ctx.self.rotation = { yaw: yaw * RAD, pitch: pitch * RAD }
    return
  }
  const raidTp = !!st.tpv && !(st.ads && !st.dead && ["sniper", "ksvk", "svd", "mk14"].includes(st.weapon)) // creator 2026-12-07 «исправь прицеливание снайперских винтовок»: a sniper aims down the glass in first person, the shoulder view comes back on release
  if (raidTp) {
    const v = ctx.self.view, yaw = v?.yaw ?? 0, pitch = Math.max(-1.1, Math.min(0.9, v?.pitch ?? 0))
    c.sh = (c.sh ?? 0) + ((st.ads ? 1 : 0) - (c.sh ?? 0)) * Math.min(1, dt * 10)
    const head = { x: pos.x, y: pos.y + (st.prone ? 0.6 : st.crouch ? 1.15 : 1.6), z: pos.z }
    const back = { x: Math.sin(yaw) * Math.cos(pitch), y: -Math.sin(pitch) * 0.8, z: Math.cos(yaw) * Math.cos(pitch) }, right = { x: Math.cos(yaw), z: -Math.sin(yaw) }
    c.ln = (c.ln ?? 0) + ((st.dead ? 0 : st.lean ?? 0) - (c.ln ?? 0)) * Math.min(1, dt * 9) // ВЫГЛЯДЫВАНИЕ: the shoulder camera slides out the same side
    const side = 0.6 - 0.15 * c.sh + c.ln * (c.ln < 0 ? 1.45 : 0.75), want = 3.4 - 2.15 * c.sh + /* creator 2026-12-07 «камеру немного дальше»: 2.6 → 3.4 m, aiming still 1.25 m */ Math.abs(c.ln) * (c.ln < 0 ? 0.75 : 0.45) * (1 - c.sh) /* creator 2026-12-01 «наклон влево... персонаж собой закрывает мушку»: left lean swings the eye over the LEFT shoulder (−0.85 m) and 0.75 m further back, her picks */ // creator 2026-12-01 «камера чутка дальше отходит»: on a lean it slides 0.75 m out and 0.45 m back, her picks
    const pivot = { x: head.x + right.x * side, y: head.y + 0.4 * (1 - c.sh) /* creator 2026-12-07 «чутка выше»: +0.4 m, her pick; aiming stays at the shoulder */, z: head.z + right.z * side }
    { c.shFar = want; try { const hit = raycast(ctx, pivot, back, { distance: want + 0.3, ignoreEntities: [target.id], physicsOnly: true }); if (hit) c.shFar = Math.max(0.5, hit.distance - 0.25) } catch (err) {} }
    const d = Math.min(want, c.shFar ?? want)
    c.shD = (c.shD ?? d) + (d - (c.shD ?? d)) * Math.min(1, dt * (d < (c.shD ?? d) ? 20 : 5))
    ctx.self.feetPosition = { x: pivot.x + back.x * c.shD, y: pivot.y + back.y * c.shD, z: pivot.z + back.z * c.shD }
    c.fov = (c.fov ?? 70) + ((st.ads ? 55 : 72) - (c.fov ?? 70)) * Math.min(1, dt * 10); ctx.self.fov = c.fov
    ctx.self.sensitivity = st.ads ? 1.9 : 3
    const fps = recoilOf(st, c)
    if (v && fps && (fps.climb || fps.climbX)) { c.pitch = v.pitch + fps.climb; c.yaw = v.yaw + (fps.climbX ?? 0); fps.climb = 0; fps.climbX = 0 }
    if (v) ctx.self.rotation = { yaw: yaw * RAD, pitch: v.pitch * RAD }
    return
  }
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
  // ВЫГЛЯДЫВАНИЕ (#25): the eye slides 0.38 m to a side and tips 11°, stopped short of any wall
  c.ln = (c.ln ?? 0) + ((st.dead ? 0 : st.lean ?? 0) - (c.ln ?? 0)) * Math.min(1, dt * 9)
  if (Math.abs(c.ln) < 0.002) c.ln = 0
  let lx = 0, lz = 0
  if (c.ln) {
    const yw = ctx.self.view?.yaw ?? 0, rx = Math.cos(yw) * Math.sign(c.ln), rz = -Math.sin(yw) * Math.sign(c.ln)
    let reach = 0.38
    if (Math.abs(c.ln) > 0.05) { try { const hit = raycast(ctx, { x: pos.x, y: pos.y + c.eye, z: pos.z }, { x: rx, y: 0, z: rz }, { distance: 0.6, ignoreEntities: [target.id], physicsOnly: true }); c.lreach = hit ? Math.max(0, hit.distance - 0.22) : 0.38 } catch (err) {} }
    reach = Math.min(reach, c.lreach ?? 0.38)
    lx = rx * reach * Math.abs(c.ln); lz = rz * reach * Math.abs(c.ln)
  }
  ctx.self.feetPosition = { x: pos.x + lx, y: pos.y + c.eye - Math.abs(c.ln) * 0.06, z: pos.z + lz }
  const fovGoal = st.scoped ? 14 : st.ads ? 50 : 70
  c.fov = st.scoped && c.fov > 30 ? fovGoal : (c.fov ?? 70) + (fovGoal - (c.fov ?? 70)) * Math.min(1, dt * 12)
  ctx.self.fov = c.fov
  ctx.self.sensitivity = st.scoped ? 0.75 : st.ads ? 1.9 : 3
  const view = ctx.self.view
  // recoil climb: the gun's session sums it, the eye takes it once
  const fps = recoilOf(st, c)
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
  if (view) ctx.self.rotation = c.ln ? { yaw: (view.yaw + c.ry) * RAD, pitch: (view.pitch + c.rp) * RAD, roll: -c.ln * 11 } : { yaw: (view.yaw + c.ry) * RAD, pitch: (view.pitch + c.rp) * RAD }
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
  const dx = B.x - A.x, dz = B.z - A.z, len = Math.max(0.5, Math.hypot(dx, dz))
  if (cut || !c.ax) { const l = Math.hypot(dx, dz) > 0.5 ? len : 1; c.ax = Math.hypot(dx, dz) > 0.5 ? { x: dx / l, z: dz / l } : { x: 0, z: 1 } } // a shot's axis is frozen at its cut: no swinging, no tilt
  const lx = dx / len, lz = dz / len, ux = c.ax.x, uz = c.ax.z
  const ign = F.map((f) => f.id)
  const clear = (from, dir, want) => { // how far the camera may stand from `from` along dir before a wall
    const l = Math.hypot(dir.x, dir.y, dir.z) || 1, d = { x: dir.x / l, y: dir.y / l, z: dir.z / l }
    try { const hit = raycast(ctx, from, d, { distance: want + 0.5, physicsOnly: true, ignoreEntities: ign }); if (hit) return Math.max(0.6, hit.distance - 0.5) } catch (e) {}
    return want
  }
  let eye, aim, fov = 58
  const behind = (P, Q, sx, sz) => { // over the shoulder of P, looking at Q, level; pulled in where a wall stands behind
    const head = { x: P.x, y: P.y + 1.8, z: P.z }
    const dir = { x: -sx * 3.4 + sz * 0.6, y: 0.5, z: -sz * 3.4 - sx * 0.6 }
    const full = Math.hypot(dir.x, dir.y, dir.z); let t = clear(head, dir, full) / full
    if (t * full < 2.4) { dir.x *= 1.6; dir.z *= 1.6; dir.y = 9; const f2 = Math.hypot(dir.x, dir.y, dir.z); t = clear(head, dir, f2) / f2 } // walled in: lift high over the shoulder instead of filming a wall
    return { eye: { x: head.x + dir.x * t, y: head.y + dir.y * t, z: head.z + dir.z * t }, aim: { x: Q.x, y: Q.y + 1.4, z: Q.z } }
  }
  if (n === 0 && F.length) ({ eye, aim } = behind(A, B, lx, lz))
  else if (n === 1 && F.length > 1) ({ eye, aim } = behind(B, A, -lx, -lz))
  else if (n === 2 || !F.length) { const h = Math.max(30, len * 1.2); eye = { x: mid.x, y: mid.y + h, z: mid.z + h * 0.45 }; aim = { x: mid.x, y: mid.y, z: mid.z }; fov = 55 } // overhead: fixed map north, never rolls with the fighters
  else {
    const want = Math.max(12, len * 0.85), from = { x: mid.x, y: mid.y + 2, z: mid.z }
    const dir = { x: -uz * want, y: 3, z: ux * want }
    let d = clear(from, dir, Math.hypot(dir.x, dir.y, dir.z))
    if (d < 8) { const dir2 = { x: uz * want, y: 3, z: -ux * want }, d2 = clear(from, dir2, Math.hypot(dir2.x, dir2.y, dir2.z)); if (d2 > d) { dir.x = dir2.x; dir.z = dir2.z; d = d2 } }
    if (d < 8) { dir.y = want * 0.9; d = clear(from, dir, Math.hypot(dir.x, dir.y, dir.z)) } // both sides walled: rise over the roofs
    const t = d / Math.hypot(dir.x, dir.y, dir.z)
    eye = { x: from.x + dir.x * t, y: from.y + dir.y * t, z: from.z + dir.z * t }; aim = { x: mid.x, y: mid.y + 1.2, z: mid.z }; fov = 52
  }
  const k = cut || !c.de ? 1 : Math.min(1, dt * 2.5)
  c.de = c.de ? { x: c.de.x + (eye.x - c.de.x) * k, y: c.de.y + (eye.y - c.de.y) * k, z: c.de.z + (eye.z - c.de.z) * k } : eye
  c.da = c.da ? { x: c.da.x + (aim.x - c.da.x) * k, y: c.da.y + (aim.y - c.da.y) * k, z: c.da.z + (aim.z - c.da.z) * k } : aim
  const ax = c.da.x - c.de.x, ay = c.da.y - c.de.y, az = c.da.z - c.de.z
  ctx.self.feetPosition = c.de; ctx.self.fov = fov
  ctx.self.rotation = { yaw: Math.atan2(-ax, -az) * RAD, pitch: Math.atan2(ay, Math.hypot(ax, az)) * RAD }
}

// recoil from fps.js: running sums on player.state.rk = [punchP, punchY, climbP, climbY]; the eye takes what moved since last frame
function recoilOf(st, c) {
  const r = st.rk; if (!Array.isArray(r)) return null
  const L = c.rkL ??= [NaN, 0, 0, 0], o = c.rkO ??= { recP: 0, recY: 0, climb: 0, climbX: 0 } // perf 2026-12-05: reused, not a new array and object every frame
  const first = Number.isNaN(L[0]), back = r[0] < L[0]
  o.recP = r[0] - L[0]; o.recY = r[1] - L[1]; o.climb = r[2] - L[2]; o.climbX = r[3] - L[3]
  L[0] = r[0]; L[1] = r[1]; L[2] = r[2]; L[3] = r[3]
  if (first || back) return null
  return o.recP || o.recY || o.climb || o.climbX ? o : null
}
