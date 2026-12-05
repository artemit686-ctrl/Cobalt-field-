// Turns the humanoid avatar, plays its 3D GLB clips (Idle/Walk/Run/Sprint) by movement speed and the fall cycle in the
// air (below): the body's own paces pick the clip, and its rate comes from the body's speed and its pace on this body (paceRate below), and sits it
// when it is seated. turnTo picks the heading: the body's own state.turnTo when a script
// wrote one (a world whose places differ writes it as the body changes place), else the world's
// default in lib/data/player.yml. 'movement' (the fresh world's value: the standard third person):
// keys down, the body turns toward where the keys point; keys up, it HOLDS its heading while the
// look swings (the camera orbits a still body) until the look is more than turnInPlace degrees off
// the body, then it turns in place to where the look is: whole, feet with hips, ONE turn to one heading,
// a look still moving is never chased, and holds again.
// Every turn is ONE eased, rate-capped step per tick (turnSmoothing / turnSpeed, shortest arc);
// for a body the keys steer, never the velocity, which dies the moment you stop. 'walk': the same turn toward the keys, and a
// standing body keeps its heading whatever the look does: no turn in place. 'camera' (an aim game:
// the body IS the head): it snaps to the view on every input, walking too; a smoothed head reads as
// input lag. The heading comes from the raw move axes rotated into the camera basis (the same
// rotation player.js gives velocity), so physics can never bend it; the smoothed yaw lives in this
// script's own entry of the body's scratch (gaitOf below). A body no keys steer (an NPC that another
// script moves: not a player's own body, and no player drives it; steeredBody below) turns toward where
// it moves while its legs step, under every turnTo but 'none', and holds its heading when it stands. When
// another script turns that body while it walks, the yaw is that script's while it keeps turning it, and the
// walk takes the body back once it stops (npcHeading below). When something else turned the body (a door whose exit faces
// another way does), the script takes the body's own yaw and turns its held target by the same angle
// (bodyYawOf below). It only animates a 3D model: on a sprite-wearing player it does nothing. The turn
// is stepAngle from builtin/math; this file is its worked example.
// The clips follow what the body DID, never what it was asked to do: this script stands BEFORE
// player.js in the body's behavior list (templates/player.js), so the velocity it reads is what the
// body moved last tick: a body pressed into a wall reads 0 and stands, whatever the keys and the
// camera do.
import PLAYER from './lib/data/player.yml'
import { stepAngle } from 'builtin/math'
// ПРИСЯД (creator 2026-11-29: «сделай нормальный присяд»): degrees each leg bone turns over the clip, the chest's forward lean, metres the body sinks; her picks
import { handsFor } from './lib/hold.js'
import { JUMP, proneFor, IDLE_RIFLE, IDLE_UPPER, WALK, WALK_BACK, RUN_BACK, RUN, SPRINT, CROUCH_WALK, TURN_STEP } from './lib/anims.js'
import { rotate } from 'builtin/vec3'
// АВТОРСКИЕ (creator 2026-11-30: «не бери готовые анимации из библиотеки»): a player's body in a fight wears lib/anims.js; the lobby and the bunker menu keep theirs.
// Gait switches for those clips, m/s: walking from a creep, the run where fps.js hugs the rifle to the chest (2.6), the sprint past the full-stick run.
const OWN_AT = { walk: 0.35, run: 2.6, sprint: 6.6 }
const OWN_EXTRA = ['walkBack', 'turnStep', 'crouchWalk', 'runBack']
const CROUCH_LH = { x: 0.12, y: 0.09, z: -0.2 } // the crouched left hand on the M4's handguard, in the gun's frame (creator-tuned 2026-11-29: up, right, forward)
const crouchLH = (w) => { const L = handsFor(w).L, M = handsFor('m4').L; return { x: +(L.x + CROUCH_LH.x - M.x).toFixed(3), y: +(L.y + CROUCH_LH.y - M.y).toFixed(3), z: +(L.z + CROUCH_LH.z - M.z).toFixed(3) } } // every gun keeps the creator's crouch nudge, from its own handguard
const CROUCH_BEND = { thighL: -84, thighR: -6, knee: 100, kneeL: 88, kneeR: 98, lean: 8, drop: 0.45 } // creator 2026-11-30 «присяд кривой»: a PUBG kneel, left foot planted ahead, right knee on the ground // drop: measured, the bent boots stood 0.45 m off the floor

// The body's own word, else the world's default.
function turnTo(ctx) {
  return ctx.self.state.turnTo ?? PLAYER.turnTo
}

// The turn's working numbers: the smoothed yaw, its target, the turn-in-place flag, the speed the
// clips were last set to: are this machine's alone: nobody else reads them, and a value written to
// state rides the wire and the save on every tick it changes (a turning body would send a row a
// tick). ctx.self.session is this body's own scratch on this machine, never on the wire, gone with
// the body, so an NPC wearing this script has its own. Every script the body wears shares that one
// object, so this script keeps its numbers under its own file name, where no other script's key
// lands. state keeps what others must see (turnTo, the seat flags below).
function gaitOf(ctx) {
  return (ctx.self.session['humanoid-locomotion.js'] ??= {})
}

// An angle in degrees into (-180, 180].
function wrapDeg(deg) {
  let a = deg % 360
  if (a > 180) a -= 360
  else if (a <= -180) a += 360
  return a
}

// The heading to step from: the scratch's, or the body's own when someone else turned it.
function bodyYawOf(ctx, gait) {
  const own = ctx.self.yaw
  if (typeof own === 'number' && typeof gait.wroteYaw === 'number') {
    const turned = wrapDeg(own - gait.wroteYaw)
    if (Math.abs(turned) > 0.05) {
      gait.bodyYaw = own - (PLAYER.modelYaw || 0)
      gait.wroteYaw = own
      if (typeof gait.targetYaw === 'number') gait.targetYaw += turned
    }
  }
  return gait.bodyYaw ?? own
}

// Every humanoid, the player's own body included, reads its own measured paces. The Walk plays at its speed over the
// Walk's pace, and a Run or a Sprint at or under its pace plays the same way, so the feet cover the ground the body
// covers: a Run under its pace slows. Past its pace, a Run or a Sprint takes the speed the way a person running faster
// does, the stride and the cadence each a share: it plays at the square root of the speed over its pace (paceRate below),
// so the legs never cycle at a frantic rate. The grey body's Sprint (pace 3.462) at 6.5 m/s plays at 1.37× and at
// 8.5 m/s at 1.57×, where speed over pace would be 1.88× and 2.46×. Its feet then cover the geometric mean of the pace
// and the speed, 4.74 of 6.5 and 5.42 of 8.5 m/s. Under the Walk's floor, 1/PACE_BAND of its pace
// (0.8×), the Walk keeps the floor's tempo and SHORTENS ITS STRIDE instead: it shares the body with the Idle, its share
// the speed over the floor's pace (the idle→walk blend space every engine walks), from the first step the body moves. So
// a grandmother at 0.85 m/s on a Walk that paces 1.3 takes short steps at 0.8×, and a body that creeps at 0.3 m/s takes
// shorter ones: it never stands while it moves.
const PACE_BAND = 1.25
// The idle ends and the Walk begins at this share of the body's own Walk pace: 0.63 m/s on a man whose Walk paces 1.4,
// 0.35 on a child whose Walk paces 0.77. An NPC creeping under it takes a Walk share (below): only a still one stands.
const WALK_FROM = 0.45
// A gait rung is held down to this share of its threshold, for at most this long, before the body drops to the rung below.
const HOLD = 0.85
const HOLD_SECONDS = 0.35

// Each stepping clip's pace on THIS body, in metres a second, keyed by clip name or library address:
// the engine's measure in ctx.world.assets[<model>].gait, times the body's scale; none until measured.
function pacesOf(ctx) {
  const model = ctx.self.model
  const ref = typeof model === 'string' ? model : model?.id
  const measured = (ref && ctx.world?.assets?.[ref]?.gait) || {}
  const scale = ctx.self.effectiveScale?.y ?? 1
  const paces = {}
  for (const name in measured) paces[name] = measured[name] * scale
  return paces
}

// A gait clip's rate: the body's speed over the clip's pace, so the feet cover what the body covers. A running clip
// (`running`: the Run and the Sprint) past its pace plays at the square root of that ratio. Standing (or with no pace to
// read) the clip plays as authored. This `speed` is the rate the engine plays: nothing overrules it.
function paceRate(speed, pace, running) {
  if (!(speed > 0.1) || !(pace > 0)) return 1
  const ratio = speed / pace
  return running && ratio > 1 ? Math.sqrt(ratio) : ratio
}

// The seat's held pose. A body attached to something (a hull's seat, a mount, a chair) is seated,
// and this script (the body's one channel writer) holds this pose instead of the gait. A constant
// function of time: the mixer bakes it once, no per-frame code. Values are offsets from the
// T-pose bind. Rotations are degrees in each bone's own frame, the same on every humanoid rig; the
// hip drop is a FRACTION of the rig's hips rest height (sit.units), the same on every avatar,
// whatever its rig units. A seat's attach point stands straight under the seated hips, never at the
// seat's top: on the default body the seated Hips joint stands 0.40 m over it, the drawn underside of
// the pelvis and thighs 0.17 m under that joint, and the soles rest on its level about 0.4 m ahead, so
// the body rests on a seat top 0.23 m over that point. Under a seat 0.23 m high the attach point is the
// floor; under a taller one (a 0.45 m chair, a 0.47 m bench) it stands that much less 0.23 m over the
// floor, and the feet hang. A bench's attach point stands under the middle of its slats, never at
// their front edge or where the feet go.
export function sit() {
  return {
    Hips: { position: [0, -0.5, 0] },
    Spine02: { rotation: [-8, 0, 0] },
    LeftUpLeg: { rotation: [-95, 0, 0] },
    RightUpLeg: { rotation: [-95, 0, 0] },
    LeftLeg: { rotation: [85, 0, 0] },
    RightLeg: { rotation: [85, 0, 0] },
    LeftArm: { rotation: [65, 0, 15] },
    RightArm: { rotation: [65, 0, -15] },
    LeftForeArm: { rotation: [60, 0, 30] },
    RightForeArm: { rotation: [60, 0, -30] },
  }
}
sit.units = 'hips'
sit.duration = 0.1

// The channels this script writes.
const GAIT_CHANNELS = ['idle', 'walk', 'run', 'sprint', 'fall', 'stroke', 'tread', 'sit', 'prone'] // prone is the gait's own (creator 2026-11-30 «застрял в положении лёжа»: at weight 8 it read as a held pose and froze the gait that clears it)

// A whole-body pose another script holds stands the gait down: a loop above weight 1 (a sleep, a swim, a dance), or a
// one-shot kept on its last key at weight 1 or more (a death: clampWhenFinished). It writes no clip but still turns the
// body to where it moves, and the write that ends the pose brings the gait back.
function heldPose(ctx) {
  const mixer = ctx.self.mixer
  for (const name in mixer) {
    const ch = mixer[name]
    if (GAIT_CHANNELS.includes(name) || !ch || ch.mask || ch.blend === 'additive' || ch.talking || ch.duration !== undefined) continue
    if (ch.loop === 'once' || ch.loop === false ? ch.clampWhenFinished && (ch.weight ?? 1) >= 1 : ch.weight > 1) return true
  }
  return false
}

// A player's own body: its id is player/<session>. What a player carries (player/<session>/<name>) is a thing.
function playerBody(id) {
  return typeof id === 'string' && id.startsWith('player/') && id.indexOf('/', 7) < 0
}

// A body the keys steer: a player's own, or one a player drives (its controller names that player; a thing that drives a
// body sends it no keys). Any other body hears input only once, the frame the engine hands it when it is born, whose look
// is this machine's camera: that frame turns nothing.
function steeredBody(ctx) {
  return playerBody(ctx.self.id) || playerBody(ctx.self.controller)
}

// The heading of a body that no keys steer: where it moved, while its legs step. `walking` is the gait's own word (a rung
// above the idle at a speed the body moved, or a creep its legs step, below), so only a still body keeps its heading and
// a direction is read only from a velocity the body moved at. A yaw that changed since this script wrote it was written by another script:
// that tick is that script's, and its heading stands. A walking body faces its walk again once that script has left its
// heading unturned for `yieldTicks` ticks, at first none, so a body turned once (shoved, or glancing at a player) walks on
// facing its walk and never backwards. A script that puts its heading straight back over the walk's turn is holding the
// body: each time it does, the wait doubles, so a held heading shows the walk's step on ever fewer ticks. A standing body
// keeps its heading and forgets the wait. A script that owns a walking body's heading for good writes state.turnTo 'none'.
function npcHeading(ctx, gait, vel, walking) {
  const yaw = ctx.self.yaw
  if (typeof yaw === 'number' && typeof gait.wroteYaw === 'number' && Math.abs(wrapDeg(yaw - gait.wroteYaw)) > 0.05) {
    gait.bodyYaw = yaw - (PLAYER.modelYaw || 0)
    gait.wroteYaw = yaw
    gait.targetYaw = null
    gait.yieldTicks = gait.tookBack ? Math.max(1, 2 * (gait.yieldTicks || 0)) : gait.yieldTicks || 0
    gait.tookBack = false
    gait.yielding = true
    gait.unturned = 0
    return
  }
  if (!walking) {
    gait.yielding = false
    gait.tookBack = false
    gait.yieldTicks = 0
    return
  }
  if (gait.yielding) {
    gait.unturned += 1
    if (gait.unturned <= gait.yieldTicks) return
    gait.yielding = false
    gait.tookBack = true
  } else if (gait.tookBack) {
    gait.tookBack = false
    gait.yieldTicks = 0
  }
  // wrapDeg: a walk along +z reads atan2's -180, and the turn step lands on +180, the same heading a standing body compares to sleep.
  gait.targetYaw = wrapDeg((Math.atan2(-(vel.x || 0), -(vel.z || 0)) * 180) / Math.PI)
}

export function onInput(ctx, input) {
  if (ctx.self.sprite || !steeredBody(ctx)) return
  const sin = input.axes.aimYawSin
  const cos = input.axes.aimYawCos
  if (typeof sin !== 'number' || typeof cos !== 'number') return
  const moveX = input.axes.moveX ?? 0
  const moveZ = input.axes.moveZ ?? 0
  const mode = turnTo(ctx)
  const gait = gaitOf(ctx)
  const walking = moveX || moveZ
  const viewYaw = (Math.atan2(sin, cos) * 180) / Math.PI
  const bodyYaw = bodyYawOf(ctx, gait) ?? viewYaw
  if ((mode === 'movement' || mode === 'walk') && walking) {
    // The move axes in the camera basis: the body faces where it walks.
    gait.targetYaw = (Math.atan2(-(cos * moveX - sin * moveZ), sin * moveX + cos * moveZ) * 180) / Math.PI
    gait.turningInPlace = false
  } else if (mode === 'movement') {
    // Standing: hold while the look is within turnInPlace of the body. Past it, ONE turn to where the look is now: the
    // target stays put while the body turns, so a look still moving is never chased, then hold again.
    if (!gait.turningInPlace) {
      if (Math.abs(wrapDeg(viewYaw - bodyYaw)) > (PLAYER.turnInPlace ?? 90)) {
        gait.targetYaw = viewYaw
        gait.turningInPlace = true
      } else {
        gait.targetYaw = null
      }
    }
  } else {
    // 'walk' and 'none': a standing body holds, and keeps no target or turn that a later mode would finish. 'camera': the view heading.
    gait.targetYaw = mode === 'camera' ? viewYaw : null
    gait.turningInPlace = false
  }
}

export function update(ctx, dt) {
  if (ctx.self.sprite) return // sprites animate via the 2D mixer, never these GLB clips
  { const tp = ctx.self.state?.tpose, pl = String(ctx.place?.mintedFrom ?? ctx.place?.id ?? '')
    if (tp === true || (tp === 'hold' && !ctx.self.state?.holstered && pl !== 'lobby' && !pl.startsWith('royale-hub'))) return } // T-ПОЗА / pack stance: fps.js owns the clips in a fight; the metro and bunker keep the gait

  const clips = PLAYER.clips || {}
  // Seated: attached to a hull, a mount, a chair, or a sit someone else wrote on the sit channel
  // (mixer and anim read one table, so the script remembers whether the sit is its own). The seat
  // carries the body; this script holds the sit and sleeps until a row of this body lands from outside it
  // (the sit cleared, a velocity written, the parent changed: any of them wakes it). A held pose clears the clips the
  // same way but keeps the turn. A sit on ANY OTHER channel that is no such pose
  // plays over the walk and the body slides seated: use `sit`, or parent the body to the seat.
  // A sit that is not its own is theirs: never written, never cleared.
  const theirSit = ctx.self.mixer?.sit && ctx.self.state.gaitSit !== 'own'
  const seated = !!(ctx.self.parent || theirSit)
  const theirPose = !theirSit && heldPose(ctx)
  if (seated || theirPose) {
    if (!ctx.self.state.gaitSeated) {
      ctx.self.state.gaitSeated = true
      ctx.self.anim.idle = null
      ctx.self.anim.walk = null
      ctx.self.anim.run = null
      if (ctx.self.anim.sprint) ctx.self.anim.sprint = null
      if (ctx.self.anim.fall) ctx.self.anim.fall = null
      for (const k of OWN_EXTRA) if (ctx.self.anim[k]) ctx.self.anim[k] = null
      // grounding would sink the seated hips
      ctx.self.bones.LeftFoot.ground = 0
      ctx.self.bones.RightFoot.ground = 0
    }
    const ownSit = seated && !theirSit && !theirPose
    if (ownSit !== (ctx.self.state.gaitSit === 'own')) {
      ctx.self.anim.sit = ownSit ? { clip: clips.sit || sit, loop: 'loop', weight: 1, blendIn: 0.15 } : null
      ctx.self.state.gaitSit = ownSit ? 'own' : null
    }
    if (seated) {
      ctx.sleep()
      return
    }
  }
  const gait = gaitOf(ctx)
  if (ctx.self.state.gaitSeated && !theirPose) {
    ctx.self.state.gaitSeated = false
    if (ctx.self.state.gaitSit === 'own') ctx.self.anim.sit = null
    ctx.self.state.gaitSit = null
    ctx.self.bones.LeftFoot.ground = null
    ctx.self.bones.RightFoot.ground = null
    gait.clipSpeed = undefined // the channels were cleared for the seat: the next tick writes them whatever the speed
  }

  const mode = turnTo(ctx)
  const vel = ctx.self.velocity // what the body did last tick: player.js has not written this tick's ask yet (the order above)
  const asked = Math.hypot(vel.x || 0, vel.z || 0)
  // The speed the gait wears is the speed the body MOVED (the feet's ground distance since the last tick over dt), never more
  // than the word it read: a body blocked in a doorway, or pushed while asking for nothing, stands whatever script writes its
  // velocity. The first tick after a spawn or a teleport has no honest distance and wears the word it was given.
  const feet = ctx.self.feetPosition
  const moved =
    feet && gait.lastFeet && dt > 0 ? Math.hypot((feet.x || 0) - gait.lastFeet.x, (feet.z || 0) - gait.lastFeet.z) / dt : null
  if (feet) gait.lastFeet = { x: feet.x || 0, z: feet.z || 0 }
  const movedSpeed = moved === null || moved > asked * 1.5 + 0.5 ? asked : Math.min(asked, moved)
  const speed = typeof PLAYER.speedOverride === 'number' ? PLAYER.speedOverride : movedSpeed
  // The speed the clips blend and play at: the body's, held through float noise. A steady run under a turning camera
  // moves the hypot by a bit a tick, and a channel written with a new number is a new row on the wire.
  if (gait.clipSpeed === undefined || Math.abs(speed - gait.clipSpeed) > 1e-6) gait.clipSpeed = speed
  const clipSpeed = gait.clipSpeed
  // Every switch is THIS body's own, read off its measured paces: the Walk begins at WALK_FROM of its Walk pace, the Run at
  // the geometric mean of its Walk and Run paces (where a stretched Walk and a slowed Run strain alike), the Sprint at the
  // mean of its Run and Sprint, so a child at 3.3 m/s sprints on her own legs while a man at 3.3 runs, and no body wears a
  // clip its speed has left behind. lib/data/player.yml's walkThreshold / runThreshold / sprintThreshold win when a world
  // names them (a world upgraded from 5.x carries its old character's there). Before the measure lands ({} paces) the switches sit at 0.8 and 3 m/s with no Sprint. ONE gait clip at a time: the speed picks the rung and the mixer crossfades
  // the switch in time (blendIn), so no steady speed ever wears two gaits: two clips with two periods drift against each
  // other and the legs fight. A speed on a threshold switches once: a rung is held down to HOLD of its threshold for
  // HOLD_SECONDS, so a wandering speed never flickers and a speed that settles in the hold band (Shift let go) hands over.
  const walkClip = clips.walk || 'Walk'
  const runClip = clips.run || 'Run'
  const sprintClip = clips.sprint || 'Sprint'
  const paces = pacesOf(ctx)
  const placeKey = String(ctx.place.mintedFrom ?? ctx.place.id ?? '')
  const own = placeKey !== 'lobby' && !placeKey.startsWith('royale-hub') && ctx.place.players.some((p) => p.id === ctx.self.id)
  const walkPace = own ? WALK.pace : paces[walkClip]
  const runPace = own ? RUN.pace : paces[runClip]
  const sprintPace = own ? SPRINT.pace : sprintClip === runClip ? 0 : paces[sprintClip]
  // The world's walkSpeed and runSpeed are how fast the body moves, never how fast its legs cycle (paceRate above).
  const walkAt = own ? OWN_AT.walk : typeof PLAYER.walkThreshold === 'number' ? PLAYER.walkThreshold : walkPace > 0 ? WALK_FROM * walkPace : 0.8
  const runAt = own ? OWN_AT.run : Math.max(walkAt, typeof PLAYER.runThreshold === 'number' ? PLAYER.runThreshold : walkPace > 0 && runPace > 0 ? Math.sqrt(walkPace * runPace) : 3)
  const sprintAt = own ? OWN_AT.sprint : Math.max(runAt, typeof PLAYER.sprintThreshold === 'number' ? PLAYER.sprintThreshold : runPace > 0 && sprintPace > 0 ? Math.sqrt(runPace * sprintPace) : Infinity)
  const hasSprint = sprintAt < Infinity
  const runRate = paceRate(clipSpeed, runPace, true)
  const rungs = ['idle', 'walk', 'run', 'sprint']
  const steps = [walkAt, runAt, sprintAt]
  let rung = gait.rung ?? 'idle'
  const worn = Math.max(0, rungs.indexOf(rung))
  // The hold band: the highest threshold at or under the worn rung's that the speed sits just below.
  let band = null
  for (let j = worn - 1; j >= 0 && band === null; j--) if (clipSpeed >= steps[j] * HOLD && clipSpeed < steps[j]) band = rungs[j + 1]
  gait.heldFor = band && band === gait.heldBand ? gait.heldFor + dt : 0
  gait.heldBand = band
  let next = 0
  while (next < 3 && clipSpeed >= steps[next]) next++
  rung = rungs[next]
  if (band && gait.heldFor < HOLD_SECONDS) rung = band
  gait.rung = rung
  // A creeping body moves under the Walk's switch and steps on the Walk's share (below). The Walk's rate floor is its pace
  // over PACE_BAND.
  const walkFloor = walkPace / PACE_BAND
  const creeping = rung === 'idle' && walkFloor > 0 && clipSpeed > 0.1 && clipSpeed < walkFloor
  // A body no keys steer faces its walk under every turnTo but 'none', which leaves it no target to finish.
  const steered = steeredBody(ctx)
  if (!steered && mode === 'none') gait.targetYaw = null
  else if (!steered) npcHeading(ctx, gait, vel, (rung !== 'idle' && movedSpeed >= walkAt * HOLD) || creeping)
  // turnTo 'none': this script turns nothing: another script (or nobody) owns the yaw.
  if (typeof gait.targetYaw === 'number' && mode !== 'none') {
    const from = bodyYawOf(ctx, gait) ?? gait.targetYaw
    const target = gait.targetYaw
    // 'camera' snaps a body the keys steer to the view. Every other turn is the eased step.
    // torso first (creator's ask, 2026-11-29, reversed from legs-first): on a camera-steered body the spine twists to the
    // look at once, the hips follow at FEET_TURN °/s and the feet step while they catch up. Her picks: 220°/s, 70° most.
    const camSteer = mode === 'camera' && steered
    gait.bodyYaw =
      mode === 'movement' || mode === 'walk' || !steered
        ? stepAngle(from, target, dt, { smoothing: PLAYER.turnSmoothing, maxDegPerSec: PLAYER.turnSpeed })
        : camSteer
          ? (() => { const off0 = wrapDeg(target - from), far = Math.max(0, Math.abs(off0) - 70); return stepAngle(from, target, dt, { smoothing: 0.09, maxDegPerSec: (movedSpeed > 0.3 ? 480 : 360) + far * 8 }) })() // eased, never snapped: a wide look turns faster, but still glides (creator 2026-11-30: «чтобы не дёргало»)
          : target
    if (camSteer) gait.twist = wrapDeg(target - gait.bodyYaw)
    gait.wroteYaw = gait.bodyYaw + (PLAYER.modelYaw || 0) // modelYaw: degrees a model's forward is off its rig's
    ctx.self.yaw = gait.wroteYaw
    // A turn in place ends when the body has come round to the look: it holds again until the next threshold.
    if (gait.turningInPlace && Math.abs(wrapDeg(target - gait.bodyYaw)) < 0.5) {
      gait.turningInPlace = false
      gait.targetYaw = null
    }
  }
  const targetYaw = gait.targetYaw
  if (gait.twist || gait.twistShown) {
    if (Math.abs(gait.twist || 0) < 0.5) gait.twist = 0
    const shown = Math.round(gait.twist)
    if (shown !== gait.twistShown && ctx.self.bones) { ctx.self.bones.Spine = shown ? { yaw: shown * 0.3 } : null; ctx.self.bones.Spine1 = shown ? { ...(ctx.self.bones.Spine1 || {}), yaw: shown * 0.3 } : { ...(ctx.self.bones.Spine1 || {}), yaw: 0 }; gait.twistShown = shown }
  }
  // Anim channels are addresses: assign a channel object and the mixer follows (an equal write is a compare, never a row).
  // Each rung's clip plays at the rate paceRate reads off the body's speed and that clip's own pace. `clips: { run: Sprint }` in player.yml puts
  // another clip under the key; a sprint channel stands only on a body whose file carries a Sprint the measure has paced.
  // The Walk's share of the body: whole from its rate floor up; under the floor, the speed over the floor's pace (the feet
  // then cover the body's speed: share × pace/PACE_BAND), the Idle taking the rest. On the idle rung a body that still
  // moves (creeping, under the Walk's switch) wears the same share, so its feet step what it moves. A body with no
  // measured paces walks whole.
  const stepping = rung === 'idle' && !creeping && Math.abs(gait.twist || 0) > 12 // creator 2026-11-30 «при поворотах дёргает»: small looks no longer flick the step clip on and off
  const walkShare = stepping ? 0.75 : creeping ? clipSpeed / walkFloor : rung !== 'walk' ? 0.001 : walkFloor > 0 && clipSpeed < walkFloor ? Math.max(0.001, clipSpeed / walkFloor) : 1
  const idleWeight = rung === 'walk' || creeping || stepping ? Math.max(0.001, 1 - walkShare) : rung === 'idle' ? 1 : 0.001
  const walkRate = stepping ? 0.9 : Math.max(1 / PACE_BAND, paceRate(clipSpeed, walkPace))
  const sprintRate = paceRate(clipSpeed, sprintPace, true)
  // In the air (a character not grounded and moving up or down: a jump, a fall, a glide; never in the water, where a swimmer
  // bobs off its float line) the body wears the fall cycle. Swimming (liquid.swimming: the water floats it; false wading on
  // the bed) it wears the stroke cycle while it moves and the tread cycle while it holds still. Neither wears the gait
  // (clips.fall / swim / swimIdle in player.yml, else the library's); each channel stands from the body's first time there.
  const air = !ctx.self.grounded && (vel.y || 0) !== 0 && ctx.self.physics?.body === 'character' && !ctx.self.liquid?.in
  const swim = ctx.self.liquid?.swimming === true
  // ПРИСЯД (creator 2026-11-29: «я в присяде, а со стороны стою»): fps.js sets state.crouch; the body crouches, idle or creeping
  const crouch = !!ctx.self.state?.crouch && !ctx.self.state?.dead && !air && !swim
  const crouchMoving = crouch && (rung !== 'idle' || creeping)
  const g = air || swim ? 0.001 : 1 // the gait's share: whole on the ground (a crouch too: the legs bend over it), none in the air or the water
  if (!theirPose) {
    if (own) {
      // backing up: the body faces the camera while it moves away from where it faces (fps.js: stick pulled down)
      const fwd = rotate(ctx.self.rotation, { x: 0, y: 0, z: -1 })
      const back = clipSpeed > 0.2 && ((vel.x || 0) * fwd.x + (vel.z || 0) * fwd.z) < -0.35 * clipSpeed
      const sp = Math.max(clipSpeed, 0.01), rate = (c) => Math.min(3, Math.max(0.35, sp / c.pace)) // the body's speed over the clip's stride: feet planted
      const stepClip = stepping ? 'turnStep' : crouchMoving ? 'crouchWalk' : back ? 'walkBack' : 'walk'
      const sw = Math.max(0.001, walkShare * g)
      ctx.self.anim.idle = { clip: IDLE_RIFLE.clip, loop: 'loop', weight: Math.max(0.001, idleWeight * g), blendIn: 0.2 }
      ctx.self.anim.walk = { clip: WALK.clip, loop: 'loop', weight: stepClip === 'walk' ? sw : 0.001, speed: rate(WALK), blendIn: 0.18 }
      ctx.self.anim.walkBack = { clip: WALK_BACK.clip, loop: 'loop', weight: stepClip === 'walkBack' ? sw : 0.001, speed: rate(WALK_BACK), blendIn: 0.18 }
      ctx.self.anim.crouchWalk = { clip: CROUCH_WALK.clip, loop: 'loop', weight: stepClip === 'crouchWalk' ? sw : 0.001, speed: rate(CROUCH_WALK), blendIn: 0.18 }
      ctx.self.anim.turnStep = { clip: TURN_STEP.clip, loop: 'loop', weight: stepClip === 'turnStep' ? sw : 0.001, speed: 1, blendIn: 0.15 }
      ctx.self.anim.run = { clip: RUN.clip, loop: 'loop', weight: rung === 'run' && !back && !crouch ? g : 0.001, speed: rate(RUN), blendIn: 0.15 }
      ctx.self.anim.runBack = { clip: RUN_BACK.clip, loop: 'loop', weight: (rung === 'run' || rung === 'sprint') && back ? g : 0.001, speed: rate(RUN_BACK), blendIn: 0.15 }
      ctx.self.anim.sprint = { clip: SPRINT.clip, loop: 'loop', weight: rung === 'sprint' && !back ? g : 0.001, speed: rate(SPRINT), blendIn: 0.15 }
    } else {
      ctx.self.anim.idle = { clip: (ctx.self.tags?.includes?.('helper') || String(ctx.place.mintedFrom ?? ctx.place.id ?? '') === 'lobby') ? 'cdn/clip-straight-clip-idle-c450a79f-loop.glb' : (clips.idle || 'Idle'), loop: 'loop', weight: Math.max(0.001, idleWeight * g), blendIn: 0.15 }
      ctx.self.anim.walk = { clip: walkClip, loop: 'loop', weight: Math.max(0.001, walkShare * g), speed: walkRate, blendIn: 0.15 }
      ctx.self.anim.run = { clip: runClip, loop: 'loop', weight: rung === 'run' ? g : 0.001, speed: runRate, blendIn: 0.15 }
      if (hasSprint) ctx.self.anim.sprint = { clip: sprintClip, loop: 'loop', weight: rung === 'sprint' ? g : 0.001, speed: sprintRate, blendIn: 0.15 }
      else if (ctx.self.anim.sprint) ctx.self.anim.sprint = null
      for (const k of OWN_EXTRA) if (ctx.self.anim[k]) ctx.self.anim[k] = null
    }
    // the crouch is the shooter's own pose with bent knees: the rifle-aiming arms keep both hands on the gun (hold.js reach),
    // the thighs swing up and the shins fold back, and the feet's ground hold sinks the body until the boots touch (her picks below)
    const bend = crouch ? CROUCH_BEND : null
    const lhOff = ctx.self.bones?.LeftHand?.reach?.to?.offset, CLH = crouchLH(ctx.self.state?.weapon)
    if (ctx.self.bones && ((ctx.self.bones.LeftLeg?.pitch ?? 0) !== (bend ? bend.knee : 0) || (bend && lhOff && (lhOff.x !== CLH.x || lhOff.y !== CLH.y || lhOff.z !== CLH.z)))) { // a tuned crouch grip lands on a body already crouched too
      const b = ctx.self.bones
      for (const side of ['Left', 'Right']) {
        b[side + 'UpLeg'] = { ...(b[side + 'UpLeg'] || {}), pitch: bend ? bend[side === 'Left' ? 'thighL' : 'thighR'] : 0 }
        b[side + 'Leg'] = { ...(b[side + 'Leg'] || {}), pitch: bend ? (bend['knee' + side[0]] ?? bend.knee) : 0 }
      }
      b.Spine2 = { ...(b.Spine2 || {}), pitch: bend ? bend.lean : 0 }
      b.Hips = { ...(b.Hips || {}), y: bend ? -bend.drop : 0 } // the body sinks onto the bent legs
      // the left hand comes up short of the handguard on the crouched walk: in a crouch it grips nearer the magazine well (her pick: 8 cm ahead of the grip's line, not 20)
      if (bend && b.LeftHand?.reach && !gait.leftHold) gait.leftHold = b.LeftHand
      if (bend && gait.leftHold) b.LeftHand = { reach: { to: { object: ctx.self.id + '/gun', offset: CLH }, pole: { object: ctx.self.id, offset: { x: -0.5, y: -0.2, z: -0.2 } }, weight: 1 } } // the elbow down and out, under the rifle
      else if (!bend && gait.leftHold) { const L = handsFor(ctx.self.state?.weapon).L; b.LeftHand = { ...gait.leftHold, reach: { ...gait.leftHold.reach, to: { ...gait.leftHold.reach.to, offset: L } } }; gait.leftHold = null }
      const gun = ctx.getObject(ctx.self.id + '/gun')
      if (gun && !gun.attachment) gun.feetPosition = bend ? { x: 0.12, y: 1.16 - bend.drop, z: -0.34 } : { x: 0.13, y: 1.16, z: -0.4 }
      else if (gun && gun.attachment?.bone === 'Spine2') gun.feetPosition = { x: -0.07, y: 0, z: bend ? 0.36 : 0.49 } // creator 2026-11-29: «почти к концу цевья»: crouched, the rifle comes 13 cm in to the chest so the reaching left hand lands near the handguard's end
    }
    // ЛЁЖА (creator 2026-11-30, PUBG reference): flat on the belly, chest up on the elbows, head up to the sight, legs straight behind (her picks, measured on a range dummy)
    const prone = (!!ctx.self.state?.prone || !!ctx.self.state?.downed) && !ctx.self.state?.dead
    if (!prone && ctx.self.anim.prone) ctx.self.anim.prone = null
    if (ctx.self.bones && prone !== !!gait.proneShown) {
      const b = ctx.self.bones
      // the pose itself is the PRONE clip below (anims.js); the bones only clear what the stand and crouch left
      b.Hips = { ...(b.Hips || {}), pitch: 0, y: 0 }
      b.Spine2 = { ...(b.Spine2 || {}), pitch: 0 }
      b.Neck = { ...(b.Neck || {}), pitch: prone ? -12 : 0 }
      b.Head = { ...(b.Head || {}), pitch: 0 }
      for (const side of ['Left', 'Right']) { b[side + 'UpLeg'] = { ...(b[side + 'UpLeg'] || {}), pitch: 0 }; b[side + 'Leg'] = { ...(b[side + 'Leg'] || {}), pitch: 0 } }
      ctx.self.anim.prone = prone ? { clip: proneFor(ctx.self.model).PRONE.clip, loop: 'loop', weight: 8, blend: 'override', blendIn: 0.3 } : null // creator 2026-11-30 «застряла в положении лёжа»: a 0.001 override still held the pose, so standing up drops the channel whole
      gait.proneShown = prone
    }
    if (prone) { // ПОЛЗАНИЕ: the legs work while the stick moves him; the clip's rate follows his crawl speed so the knees never skate
      const v = ctx.self.velocity ?? { x: 0, z: 0 }, sp = Math.hypot(v.x ?? 0, v.z ?? 0), crawl = sp > 0.25
      const rate = crawl ? Math.round(Math.min(1.6, Math.max(0.5, sp / proneFor(ctx.self.model).PRONE_CRAWL.pace)) * 10) / 10 : 1
      if (crawl !== !!gait.crawlShown || (crawl && rate !== gait.crawlRate)) { ctx.self.anim.prone = { clip: crawl ? proneFor(ctx.self.model).PRONE_CRAWL.clip : proneFor(ctx.self.model).PRONE.clip, loop: 'loop', weight: 8, blend: 'override', blendIn: 0.25, speed: rate }; gait.crawlShown = crawl; gait.crawlRate = rate }
    } else if (gait.crawlShown) gait.crawlShown = false
    for (const k of ['crouch', 'crouchWalk', 'crouchAim']) if (ctx.self.anim[k]) ctx.self.anim[k] = null
    // the walk swings the arms off the rifle: in a crouch the chest and arms keep the aiming pose while the legs step under it
    if (crouch || ctx.self.anim.crouchArms) ctx.self.anim.crouchArms = { clip: own ? IDLE_UPPER.clip : clips.idle || 'cdn/clip-straight-clip-rifle-aiming-idle-b7a81a35-loop.glb', loop: 'loop', weight: crouch ? 3 : 0.001, mask: { from: 'Spine' }, blend: 'override', blendIn: 0.15 }
    if (own) { // a fighter's own jump: legs tucked under him, arms left on the rifle; written when he leaves or meets the ground, never per tick
      if (air !== !!gait.airShown) { ctx.self.anim.fall = air ? { clip: JUMP.clip, loop: 'loop', weight: 4, blend: 'override', blendIn: 0.12 } : null; gait.airShown = air }
    } else if (air || ctx.self.anim.fall) ctx.self.anim.fall = { clip: clips.fall || 'cdn/clip-straight-clip-fall-553e0d3f-loop.glb', loop: 'loop', weight: air ? 1 : 0.001, blendIn: 0.15 }
    if (swim || ctx.self.anim.stroke) {
      const stroke = swim && (rung !== 'idle' || creeping)
      ctx.self.anim.stroke = { clip: clips.swim || 'cdn/clip-straight-clip-swim-bc4e8363-loop.glb', loop: 'loop', weight: stroke ? 1 : 0.001, blendIn: 0.25 }
      ctx.self.anim.tread = { clip: clips.swimIdle || 'cdn/clip-straight-clip-swim-idle-0af3d580-loop.glb', loop: 'loop', weight: swim && !stroke ? 1 : 0.001, blendIn: 0.25 }
    }
  }
  // Standing on the ground, facing where it was told to: the clips hold their weights until the body moves or onInput
  // writes a new heading, either wakes this update.
  if (speed === 0 && !air && !gait.twist && (typeof targetYaw !== 'number' || gait.bodyYaw === targetYaw)) ctx.sleep()
}
