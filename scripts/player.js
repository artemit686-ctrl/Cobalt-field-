// The body's legs: stick or WASD relative to the look, jump, gravity, slowed by a crouch or the red dot.
import PLAYER from './lib/data/player.yml'
import C from './lib/data/combat.yml'
const BREATH = { calm: 'cdn/moodboard-realistic-gritty/sfx-man-breathing-slowly-through-gas-mask-inhale-exhale-hollow-rubber-v2-loop.mp3', heavy: 'cdn/moodboard-realistic-gritty/sfx-man-panting-hard-through-gas-mask-fast-inhale-exhale-v2-loop.mp3' }
function walkOf(ctx) { return (ctx.self.session['player.js'] ??= {}) }
// the touch-button editor (scripts/ui.js) sends its edits here as the "pad" action
const PAD_KEYS = ['fire', 'aim', 'reload', 'jump', 'crouch', 'sprint', 'swap', 'nade', 'shop', 'inspect', 'mark', 'qchat', 'leanL', 'leanR'] // every button ui.js PAD draws; a new one goes here too or its drag is dropped
function padEdit(ctx, d) {
  const s = ctx.self.state, pad = { ...(s.pad ?? {}) }
  if (d.edit != null) s.padEdit = !!d.edit
  if (d.keys) ctx.emit('openSettings', { page: 'keys' })
  if (d.reset) { s.pad = {}; return }
  const WINS = ['score', 'map', 'hp', 'feed', 'raid', 'fps'] // every window ui.js WIN wraps
  if (d.winReset) { s.hud = {}; return }
  if (WINS.includes(d.win)) { // ОКНА: a window's shift (vw/vh) and size
    const hud = { ...(s.hud ?? {}) }, w = { ...(hud[d.win] ?? {}) }
    if (typeof d.dx === 'number' && typeof d.dy === 'number') { w.dx = Math.round(Math.max(-95, Math.min(95, d.dx)) * 10) / 10; w.dy = Math.round(Math.max(-95, Math.min(95, d.dy)) * 10) / 10 }
    if (typeof d.ds === 'number') w.s = Math.round(Math.max(0.5, Math.min(2, (w.s ?? 1) + d.ds)) * 100) / 100
    hud[d.win] = w; s.hud = hud; return
  }
  if (typeof d.size === 'number') pad.size = Math.max(0.6, Math.min(1.8, d.size))
  if (typeof d.alpha === 'number') pad.alpha = Math.max(0.2, Math.min(1, d.alpha))
  if (PAD_KEYS.includes(d.k) && typeof d.x === 'number' && typeof d.y === 'number') pad[d.k] = { x: Math.max(3, Math.min(97, d.x)), y: Math.max(3, Math.min(97, d.y)) }
  if (d.edit == null && !d.keys) s.pad = pad
}
export function onInput(ctx, input) {
  const s = ctx.self.state
  if (input.pressed.pad && input.actionData?.pad) padEdit(ctx, input.actionData.pad)
  if (s.menu !== false) { const w0 = walkOf(ctx); w0.moveIntent = { x: 0, z: 0 }; if (w0.auto || s.autoRun) { w0.auto = false; s.autoRun = false } return } // the main menu holds the body still
  if (s.flying && !s.isAdmin && ctx.self.userId !== 'pa_9de45b835f50d39793df38dc9b01b2e4') s.flying = false // flight removed (creator, 2026-11-28); admins fly from the panel (creator 2026-12-02)
  const facingSin = input.axes.aimYawSin ?? 0, facingCos = input.axes.aimYawCos ?? 1
  let moveX = input.axes.moveX ?? 0, moveZ = input.axes.moveZ ?? 0
  const touch = input.axes.touchActive === 1, w = walkOf(ctx)
  { // АВТОБЕГ (creator 2026-12-01 «если провести дальше пальцем, то джойстик закрепится»): the stick held all the way forward for 0.7 s locks a run;
    // let go and he keeps running; touch the stick again, aim, fire, crouch, lie down or press the lock to stop. Fights only, not the metro or the bunker
    const pid = ctx.place.mintedFrom ?? ctx.place.id, ok = touch && !s.dead && !s.ads && pid !== 'lobby' && pid !== 'royale-hub'
    const m0 = Math.hypot(moveX, moveZ), full = moveZ > 0.9 && Math.abs(moveX) < 0.35, now = ctx.now()
    if (!w.auto) {
      if (ok && full) { w.armAt ??= now; if (!s.autoArm) s.autoArm = true; if (now - w.armAt > 700) { w.auto = true; w.autoRel = false; w.armAt = null; s.autoArm = false; s.autoRun = true; ctx.emit('playSound', { clip: 'cdn/moodboard-realistic-gritty/sfx-tactical-gear-buckle-click-short.mp3', position: ctx.self.feetPosition, volume: 0.5 }, { audience: { player: ctx.self.id } }) } }
      else if (w.armAt != null || s.autoArm) { w.armAt = null; s.autoArm = false }
    } else {
      if (m0 < 0.15) w.autoRel = true
      const stop = !ok || input.pressed.autorun || input.held.fire || input.held.aim || input.pressed.crouch || input.pressed.prone || s.crouch || s.prone || (w.autoRel && m0 > 0.2)
      if (stop) { w.auto = false; s.autoRun = false }
      else { moveX = 0; moveZ = 1; w.sprintT = true }
    }
  }
  const mag = Math.hypot(moveX, moveZ), nx = mag > 1 ? moveX / mag : moveX, nz = mag > 1 ? moveZ / mag : moveZ
  // sprint: Shift held, the БЕГ button (a toggle) or the stick pushed all the way; forward only, no aim, no fire
  if (input.pressed.sprint && touch) w.sprintT = !w.sprintT
  const fwd = moveZ > 0.45 && Math.abs(moveX) < 0.8
  if (!fwd || input.held.fire || input.held.aim || s.ads || s.dead) w.sprintT = false
  const heavy7 = s.mrArmor?.lvl === 7 && /^(royale-solo|cz-)/.test(String(ctx.place.mintedFrom ?? ctx.place.id ?? '')) // БРОНЯ ур.7: no run, a slow heavy step
  if (heavy7) w.sprintT = false
  const want = !heavy7 && fwd && !s.ads && !s.dead && !input.held.fire && (input.held.sprint && !touch || w.sprintT || touch && mag > 0.96)
  if (want && s.crouch) s.crouch = false
  if (!!s.sprint !== want) s.sprint = want
  // gas-mask breath on the body (others nearby hear it too): calm, the same while running
  if (want) w.puffUntil = ctx.now() + 3000
  const br = null // breathing cut at the creator's word (2026-11-29: «Убери дыхание персонажа»)
  if (w.breath !== br) { w.breath = br; ctx.self.audio = br ? { clip: BREATH[br], gain: br === 'heavy' ? 0.35 : 0.14, loop: true, spatial: true, maxDistance: 12, bus: 'sfx' } : null }
  const k = s.dead ? 0 : want ? PLAYER.runSpeed / PLAYER.walkSpeed : s.crouch ? C.crouchSpeed : s.ads ? C.adsSpeed : 1 * ((s.isAdmin || ctx.self.userId === 'pa_9de45b835f50d39793df38dc9b01b2e4') ? (s.adminSpeed || 1) : 1) // АДМИН: СКОРОСТЬ ×2 ×3
  const kh = heavy7 ? k * (PLAYER.heavy7Speed ?? 0.45) : k
  walkOf(ctx).moveIntent = { x: (facingCos * nx - facingSin * nz) * PLAYER.walkSpeed * kh, z: -(facingSin * nx + facingCos * nz) * PLAYER.walkSpeed * kh }
  // flight: stick flies where you look, ПРЫЖОК held climbs, ПРИСЕД held sinks (her pick: 9 m/s level, 6 m/s up/down)
  if (s.flying) {
    const w2 = walkOf(ctx), F = 9 / PLAYER.walkSpeed
    w2.moveIntent = { x: w2.moveIntent.x * F / k, z: w2.moveIntent.z * F / k }
    w2.flyY = (input.held.jump ? 6 : 0) - (input.held.crouch ? 6 : 0)
    return
  }
  if (input.pressed.jump && ctx.self.grounded && !ctx.self.parent && !s.dead) {
    const v = ctx.self.velocity
    ctx.self.velocity = { x: v.x, y: (heavy7 ? (PLAYER.heavy7Jump ?? 0.5) : 1) * PLAYER.jumpSpeed * (s.adminSpeed > 1 && (s.isAdmin || ctx.self.userId === 'pa_9de45b835f50d39793df38dc9b01b2e4') ? 1 + (s.adminSpeed - 1) * 0.35 : 1), z: v.z }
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
  if (ctx.self.state.flying) {
    const w = walkOf(ctx), a = Math.min(1, dt * 4), fy = w.flyY ?? 0
    ctx.self.velocity = { x: v.x + (intent.x - v.x) * a, y: v.y + (fy - v.y) * a, z: v.z + (intent.z - v.z) * a }
    return
  }
  const gy = ctx.place.gravity.y * (Date.now() < (ctx.place.state?.adminGrav?.until ?? 0) ? 0.22 : 1) // ЛУННАЯ ГРАВИТАЦИЯ (admin)
  if (ctx.now() < (ctx.place.state?.freezeUntil ?? 0)) { ctx.self.velocity = { x: 0, y: v.y + gy * dt, z: 0 }; return } // bomb round's buy freeze
  const vx = v.x + dx * k, vz = v.z + dz * k
  ctx.self.velocity = { x: vx, y: v.y + gy * dt, z: vz }
}
