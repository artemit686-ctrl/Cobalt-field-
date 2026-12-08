// ДЖАГГЕРНАУТ (НУСА подземелье, creator 2026-12-07 «огромный джагернаут, с 120к здоровьем, при убийстве с него выпадает самое лучшее снаряжение»).
// One boss, one behavior (scorpion.js's frame): it guards the РАДИОАКТИВНАЯ ПЕЩЕРА, hunts the raider it sees, and fights with
//  • ТОПОТ: a raised boot, then a ground shockwave round it (close range);
//  • ОЧЕРЕДЬ: the rotary cannon spins up glowing (telegraph), then sweeps an arc spraying tracers; cover stops it;
//  • ТАРАН: a roar, a crouch, then a straight charge that tramples what stands in its line;
//  • under 30 % hp it enrages: faster, harder, shorter cooldowns.
// Hits on it: scripts/lib/boss.js (tag "boss"; the helmet over WEAK_Y counts double). Numbers: scripts/lib/data/nusa-dungeon.yml juggernaut.
// Children (spawned by scripts/nusa/dungeon.js): <id>/bar (the hp bar, state.pct) and <id>/muzzle (the cannon's fx). Dead: a long beat, then the wreck (mr-loot kind juggernaut).
import D from "../lib/data/nusa-dungeon.yml";
import { hurt } from "../lib/armor.js";
import { animate } from "builtin/tween";
import { raycast } from "builtin/physics";
const J = D.juggernaut, FLOOR = D.floorY ?? -200, CAV = D.cavern, BLD = D.building;
const SND = {
  step: "cdn/moodboard-realistic-gritty/sfx-giant-armored-juggernaut-heavy-footstep-metal-thud.mp3",
  roar: "cdn/moodboard-realistic-gritty/sfx-juggernaut-distorted-helmet-roar-servo-growl.mp3",
  spin: "cdn/moodboard-realistic-gritty/sfx-minigun-barrel-spin-up-whine.mp3",
  fire: "cdn/moodboard-realistic-gritty/sfx-heavy-minigun-sustained-burst.mp3",
  stomp: "cdn/moodboard-realistic-gritty/sfx-giant-ground-stomp-shockwave-boom.mp3",
  boom: "cdn/moodboard-realistic-gritty/sfx-giant-robot-explosion-death-metal-collapse.mp3",
};
const sec = (d, tr) => { for (const b in tr) for (const ax in tr[b]) tr[b][ax] = tr[b][ax].map(([u, v]) => [u * d, v]); return { duration: d, tracks: tr }; };
const swing = (a) => [[0, a], [0.5, -a], [1, a]];
// the combat stance (creator 2026-12-08): legs apart, left foot forward, right back, torso a little forward and turned a little right; arms and head undo the lean so the minigun stays level and he looks ahead
const STANCE = { legL: { pitch: -12, roll: 6 }, legR: { pitch: 10, roll: -6 }, torso: { pitch: 8, yaw: -10 }, armL: { pitch: -40, yaw: -25 }, armR: { pitch: 10 }, gun: { pitch: -25 }, head: { pitch: -6, yaw: 8 } }; // creator 2026-12-08 «Джагернауту примени стойку как у меня с миниганом»: his own minigun hold, the gun level at the right hip, left hand across onto it (was armL/armR −8, the barrel sloping to the floor) // signs read off a side render: leg pitch − = forward, torso pitch + = forward lean, yaw − = his right
const HOLD = ["armL", "armR", "gun"]; // the hold rides the walk and the run too, like the creator's own walking minigun
const stance = (tr, only) => { for (const b in STANCE) if (!only || only.includes(b)) for (const ax in STANCE[b]) { const v = STANCE[b][ax]; tr[b] ??= {}; tr[b][ax] = tr[b][ax] ? tr[b][ax].map(([u, x]) => [u, x + v]) : [[0, v], [1, v]]; } return tr; };
const CLIP = { // straight limbs: legs and arms swing whole at the hip and shoulder
  idle: () => sec(3.2, stance({ torso: { pitch: [[0, 0], [0.5, 1.5], [1, 0]] }, head: { yaw: [[0, -4], [0.5, 4], [1, -4]] }, armL: { pitch: [[0, 0], [0.5, -2], [1, 0]] }, armR: { pitch: [[0, 0], [0.5, -2], [1, 0]] } })),
  walk: () => sec(1.4, stance({ legL: { pitch: swing(16) }, legR: { pitch: swing(-16) }, armL: { pitch: swing(-9) }, armR: { pitch: swing(5) }, hips: { roll: [[0, -2], [0.5, 2], [1, -2]] }, torso: { yaw: swing(3) } }, HOLD)),
  run: () => sec(0.8, stance({ legL: { pitch: swing(26) }, legR: { pitch: swing(-26) }, armL: { pitch: swing(-16) }, armR: { pitch: swing(8) }, hips: { roll: [[0, -3], [0.5, 3], [1, -3]] }, torso: { pitch: [[0, 8], [0.5, 6], [1, 8]] } }, HOLD)),
  stomp: (w) => sec(w + 0.7, stance({ legR: { pitch: [[0, 0], [w / (w + 0.7), -38], [(w + 0.15) / (w + 0.7), 4], [1, 0]] }, torso: { pitch: [[0, 0], [w / (w + 0.7), 6], [(w + 0.15) / (w + 0.7), -10], [1, 0]] }, armL: { pitch: [[0, 0], [w / (w + 0.7), 30], [(w + 0.15) / (w + 0.7), -10], [1, 0]] } })),
  aim: () => sec(0.6, stance({ armR: { pitch: [[0, 0], [1, 6]] }, torso: { pitch: [[0, 0], [1, -4]] }, gun: { roll: [[0, 0], [1, -720]] } })),
  spin: () => sec(0.25, stance({ armR: { pitch: [[0, 6], [1, 6]] }, gun: { roll: [[0, 0], [1, -360]] }, torso: { pitch: [[0, -4], [0.5, -3], [1, -4]] } })),
  crouch: (w) => sec(w, stance({ torso: { pitch: [[0, 0], [1, -18]] }, head: { pitch: [[0, 0], [1, 10]] }, armL: { pitch: [[0, 0], [1, 25]] }, legL: { pitch: [[0, 0], [1, 12]] }, legR: { pitch: [[0, 0], [1, -10]] } })),
  die: () => sec(3.2, { torso: { pitch: [[0, 0], [0.25, 12], [0.55, -10], [1, -62]], roll: [[0, 0], [0.55, 6], [1, 14]] }, head: { pitch: [[0, 0], [1, -25]] }, armL: { pitch: [[0, 0], [0.5, 40], [1, 70]] }, armR: { pitch: [[0, 0], [0.5, 25], [1, 55]] },
    legL: { pitch: [[0, 0], [0.55, 0], [1, -12]] }, legR: { pitch: [[0, 0], [0.55, 0], [1, 8]] } }),
};
const TELE = `fx
pop glow n=1 at=point() glo=time()*0+(3..3) r=light(<1,.35,.1>,$glo*6,10)
pop heat rate=?mobile:18|36 on=disc(.35) life=.2..0.35 v=<0,0,-1>*(1..2)+sdir()*.4 size=.15..0.3 col=hdr(4,1.4,.3) a=0>.2:1>0 r=sprite(soft-disc,add)`;
const FIRE = `fx
pop flash rate=?mobile:28|50 on=disc(.3) life=.04..0.07 v=<0,0,-1>*2 size=.7..1.2 col=hdr(6,3.4,1) a=1>0 rot=spin(3) r=sprite(flame-wisp,add)
pop shells rate=?mobile:10|22 on=point() life=.6..0.9 v=<1,.8,.6>*(3..5)+sdir()*.8 size=.04 acc=grav() col=<.8,.6,.25> a=1 floor=bounce(.3) r=sprite(chip,alpha,velocity,.02)
pop glow n=1 at=point() glo=flick(18,.6) r=light(<1,.6,.25>,$glo*28,18)`;
const TRACE = `fx
pop tr burst=3..4 life=.18 v=<%dir|0,0,-1>*(110..140)+sdir()*3 size=.05 col=hdr(6,3.5,1) a=1 r=sprite(ember,add,velocity,.02)`;
const STOMPFX = `fx
pop dust burst=?mobile:16|32 on=disc(1.5) life=.9..1.6 v=radial(7..12)+up(.6..1.4) size=.8..1.4 acc=drag(2.2)+buoy(.2) sz=$size*(.6>2.6) col=<.42,.4,.33> a=0>.08:.55>.6:.3>0 rot=spin(.2) r=sprite(smoke-puff,alpha)
pop grit burst=24..36 on=disc(1) life=.5..1 v=radial(5..9)+up(3..6) size=.05..0.1 spin=-8..8 acc=grav() col=<.35,.33,.3> a=1 rot=$age*$spin floor=stick r=sprite(grain,alpha)`;
const CHARGEFX = `fx
pop dust rate=?mobile:14|28 on=disc(1.2) life=.6..1.1 v=up(.8..1.6)+sdir()*1 size=.6..1 acc=buoy(.3)+drag(1.5) sz=$size*(.6>2.2) col=<.4,.38,.32> a=0>.1:.45>.6:.2>0 r=sprite(smoke-puff,alpha)`;
const BOOM = `fx
pop fire burst=30..44 life=.6..1.2 v=sdir()*(4..9)+up(2..5) size=.7..1.3 acc=drag(2)+buoy(1.2) sz=$size*(.6>2.6) col=hdr(5,3,1)>.3:hdr(3,1.2,.3)>hdr(.4,.3,.3) a=1>.6:.8>0 rot=spin(.4) r=sprite(flame-wisp,add)
pop smoke burst=?mobile:10|22 life=2..4 v=sdir()*(2..4)+up(2..4) size=1..1.8 acc=drag(1.2)+buoy(.5)+curl(.3) sz=$size*(.7>3.5) col=<.18,.17,.16> a=0>.1:.8>.6:.5>0 r=sprite(smoke-puff,alpha)
pop sparks burst=?mobile:30|70 life=.5..1.2 v=sdir()*(6..14)+up(3..6) size=.03..0.06 acc=grav() col=hdr(6,3.5,1) a=1>0 floor=bounce(.3) r=sprite(ember,add,velocity,.03)
pop flash burst=1 life=.5 glo=60>0 r=light(<1,.6,.3>,$glo,40)`;
const SMOLDER = `fx
pop smoke rate=?mobile:5|10 on=disc(1.5) life=3..5 v=up(1.2..2) size=.8..1.4 acc=buoy(.3)+curl(.3)*.5 sz=$size*(.6>3) col=<.15,.15,.14> a=0>.1:.6>.6:.35>0 r=sprite(smoke-puff,alpha)
pop arc rate=3 on=disc(1.2).c(1.5) life=.12..0.25 v=sdir()*2 size=.15..0.3 col=hdr(5,2.5,1) a=1>0 r=sprite(ember,add)`;

const alive = (p) => p.state?.raid?.at && !p.state?.dead && (p.state?.hp ?? 1) > 0 && p.feetPosition.y < FLOOR + 40;
const yawTo = (dx, dz) => Math.atan2(-dx, -dz) * 57.2958;
const angDiff = (a, b) => ((b - a + 540) % 360) - 180;
const fwd = (yaw) => ({ x: -Math.sin(yaw / 57.2958), z: -Math.cos(yaw / 57.2958) });
const kid = (ctx, n) => ctx.getObject(`${ctx.self.id}/${n}`);
// v2 body (creator 2026-12-08): the CZ fighter's mixamo skeleton under the creator's suit. He walks on the player's own rifle clips with the
// creator's sent minigun hold over them (baked-poses.js), so he holds it as the creator does; the attack beats keep their keys, renamed onto his bones
// (arms and gun tracks drop: the hold owns the arms)
import { BAKED_POSES } from "../lib/data/baked-poses.js";
const GAIT = { idle: "cdn/clip-straight-clip-sp-rifle-aiming-idle-87328d24-loop.glb", walk: "cdn/clip-straight-clip-sp-walking-31477c2d-loop.glb", run: "cdn/clip-straight-clip-sp-rifle-run-b290e12d-loop.glb" };
const BONE = { hips: "Hips", torso: "Spine1", head: "Head", legL: "LeftUpLeg", legR: "RightUpLeg" };
function mix(c) { const tr = {}; for (const b in c.tracks) if (BONE[b]) tr[BONE[b]] = c.tracks[b]; return { duration: c.duration, tracks: tr }; }
function hold(o) { const B = {}; for (const [k, v] of Object.entries(BAKED_POSES.minigun.idle)) if (k !== "Gun") B[k] = { pitch: v.pitch ?? 0, yaw: v.yaw ?? 0, roll: v.roll ?? 0, x: (v.x ?? 0) / 100, y: (v.y ?? 0) / 100, z: -(v.z ?? 0) / 100 }; o.bones = B; }
function play(o, name, speed = 1) { if (GAIT[name]) { o.anim.body = { clip: GAIT[name], loop: "loop", weight: 1, blendIn: 0.25, speed }; return; } o.anim.body = { clip: mix(CLIP[name]()), loop: name === "die" ? "once" : "loop", weight: 1, blendIn: 0.25, speed, clampWhenFinished: name === "die" }; }
function act(o, clip, loop = "once") { o.anim.act = { clip: mix(clip), loop, weight: 3, blendIn: 0.12, blend: "override", clampWhenFinished: loop === "once" }; }
function snd(ctx, clip, at, vol = 1, max = 140, pitch = 1) { ctx.emit("playSound", { clip, position: at, volume: vol, maxDistance: max, pitch }, { audience: { place: ctx.place.id } }); }
function strikeP(ctx, p, dmg, from, kind, pow = 5) {
  p.state.hp = p.state.hp ?? 100; const d = hurt(p, dmg, false);
  p.state.hitAt = ctx.now(); p.state.hitDmg = Math.max(0, Math.round(d)); p.state.hitHead = false; p.state.hitFrom = { x: from.x, z: from.z }; p.state.hitPow = pow;
  p.state.lastBy = { id: ctx.self.id, name: J.name ?? "ДЖАГГЕРНАУТ", team: "boss", head: false, w: kind };
  ctx.emit("screenShake", { intensity: Math.min(1, pow * 0.1), duration: 0.3 }, { audience: { player: p.id } });
}
const inBld = (x, z, pad) => Math.abs(x - BLD.x) < BLD.w / 2 + pad && Math.abs(z - BLD.z) < BLD.d / 2 + pad;
const inCav = (x, z) => Math.hypot(x - CAV.x, z - CAV.z) < (CAV.island ?? 60) - 5; // v2: the island over the pit is its whole ground
function stepTo(o, nx, nz) { // walls of the cavern and the lab stop it; it slides along them
  const f = o.feetPosition; let x = nx, z = nz;
  const ok = (x, z) => inBld(x, z, -4); // v3: the hall is its cage, never out the doors
  if (!ok(x, z)) { if (ok(x, f.z)) z = f.z; else if (ok(f.x, z)) x = f.x; else return false; }
  o.feetPosition = { x, y: FLOOR, z }; return true;
}
function face(o, dx, dz, dt, rate) { const cur = o.rotation?.yaw ?? 0, d = angDiff(cur, yawTo(dx, dz)), s = Math.max(-rate * dt, Math.min(rate * dt, d)); if (Math.abs(d) > 0.5) o.rotation = { yaw: cur + s, pitch: 0, roll: 0 }; return Math.abs(d); }
function seen(ctx, from, p) { const to = { x: p.feetPosition.x, y: p.feetPosition.y + 1.2, z: p.feetPosition.z }, dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, L = Math.hypot(dx, dy, dz) || 1;
  return !raycast(ctx, from, { x: dx / L, y: dy / L, z: dz / L }, { distance: L - 0.8, ignoreEntities: [ctx.self.id, p.id], physicsOnly: true, bodies: "static" }); }

export function onSpawn(ctx) {
  const o = ctx.self, st = o.state; st.max ??= J.hp; st.hp ??= J.hp; st.home ??= { x: o.feetPosition.x, z: o.feetPosition.z };
  hold(o); play(o, "idle");
}
export function update(ctx, dt) {
  const o = ctx.self, st = o.state, now = ctx.now(), m = (o.session.ai ??= {});
  if (st.dead) { ctx.sleep(); return; }
  if ((st.hp ?? 1) <= 0) return die(ctx);
  const f = o.feetPosition, ps = ctx.place.players ?? [];
  // the bar: whole per cent, written only when it moves
  const pct = Math.max(0, Math.min(100, Math.ceil(st.hp / st.max * 100)));
  if (pct !== m.pct) { m.pct = pct; const b = kid(ctx, "bar"); if (b) b.state.pct = pct; }
  // asleep while nobody stands below
  if (now >= (m.wake ?? 0)) { m.wake = now + 1000; m.near = ps.some((p) => alive(p) && Math.hypot(p.feetPosition.x - f.x, p.feetPosition.z - f.z) < 150); }
  if (!m.near) { if (m.gait !== "idle") { m.gait = "idle"; play(o, "idle"); o.audio = null; } ctx.sleep(1); return; }
  const enr = st.hp < st.max * J.enrage, k = enr ? J.enrageMul : 1;
  if (enr && !st.enr) { st.enr = true; snd(ctx, SND.roar, f, 1, 300, 0.8); ctx.emit("shockwave", { position: { x: f.x, y: f.y + 1, z: f.z }, speed: 22, thickness: 3, intensity: 0.8 }, { audience: { place: ctx.place.id } });
    ctx.emit("damageNumber", { position: { x: f.x, y: f.y + 8, z: f.z }, text: "ЯРОСТЬ", color: "#ff3b1f", size: 2.4, lifetime: 2.5 }, { audience: { place: ctx.place.id } }); }
  if (!m.awake) { m.awake = true; snd(ctx, SND.roar, f, 1, 260, 0.9); }
  // the prey: nearest living raider inside the aggro ring, or whoever shot it last
  if (now >= (m.look ?? 0)) { m.look = now + 400; let best = null, bd = 1e9;
    for (const p of ps) { if (!alive(p)) continue; const d = Math.hypot(p.feetPosition.x - f.x, p.feetPosition.z - f.z), shot = st.lastBy?.id === p.id && now - (st.hitAt ?? -1e9) < 15000;
      if ((d < J.aggro || shot) && d < bd) { bd = d; best = p; } }
    m.prey = best?.id ?? null; }
  const prey = m.prey ? ps.find((p) => p.id === m.prey) : null;
  if (m.atk) return attack(ctx, o, m, prey, k, dt, now);
  let goal = null, speed = J.walk * k;
  if (prey) {
    const dx = prey.feetPosition.x - f.x, dz = prey.feetPosition.z - f.z, d = Math.hypot(dx, dz), off = face(o, dx, dz, dt, 70 * k);
    if (off < 25) {
      const S = J.stomp, W = J.sweep, C = J.charge;
      if (d < S.reach * 0.8 && now >= (m.stompAt ?? 0)) return begin(ctx, o, m, "stomp", now, k);
      if (d > W.min && d < W.max && now >= (m.sweepAt ?? 0) && seen(ctx, { x: f.x, y: f.y + 3, z: f.z }, prey)) return begin(ctx, o, m, "sweep", now, k);
      if (d > C.min && d < C.max && now >= (m.chargeAt ?? 0)) return begin(ctx, o, m, "charge", now, k, prey);
    }
    if (d > J.stomp.reach * 0.6) goal = prey.feetPosition;
  } else if (Math.hypot(st.home.x - f.x, st.home.z - f.z) > 2) goal = st.home;
  if (goal && Math.hypot(goal.x - st.home.x, goal.z - st.home.z) > J.leash) goal = st.home;
  let gait = "idle";
  if (goal) { const dx = goal.x - f.x, dz = goal.z - f.z, d = Math.hypot(dx, dz);
    if (d > 1) { face(o, dx, dz, dt, 60 * k); const v = fwd(o.rotation?.yaw ?? 0), s = Math.min(speed, d / Math.max(dt, 0.016)); if (stepTo(o, f.x + v.x * s * dt, f.z + v.z * s * dt)) gait = enr ? "run" : "walk"; } }
  if (gait !== m.gait) { m.gait = gait; play(o, gait, gait === "idle" ? 1 : k); o.audio = gait === "idle" ? null : { clip: SND.step, loop: true, gain: 1, spatial: true, maxDistance: 90, pitch: gait === "run" ? 1.15 : 0.9 }; }
}
function begin(ctx, o, m, kind, now, k, prey) {
  const f = o.feetPosition; o.audio = null; m.gait = null;
  if (kind === "stomp") { const S = J.stomp, w = S.windup / k; m.stompAt = now + S.cd * 1000 / k; m.atk = { kind, hit: now + w * 1000, end: now + (w + 0.8) * 1000 }; act(o, CLIP.stomp(w)); }
  if (kind === "sweep") { const W = J.sweep, w = W.windup / k; m.sweepAt = now + W.cd * 1000 / k;
    m.atk = { kind, fire: now + w * 1000, end: now + (w + W.sec) * 1000, sgn: ctx.random() < 0.5 ? 1 : -1, tick: 0 }; m.atk.yaw0 = (o.rotation?.yaw ?? 0) + W.arc / 2 * m.atk.sgn;
    act(o, CLIP.aim(), "loop"); snd(ctx, SND.spin, { x: f.x, y: f.y + 3, z: f.z }, 1, 120);
    const mz = kid(ctx, "muzzle"); if (mz) mz.fx = { script: TELE };
    ctx.emit("damageNumber", { position: { x: f.x, y: f.y + 7.5, z: f.z }, text: "ПУЛЕМЁТ!", color: "#ff8a3c", size: 1.8, lifetime: 1.4 }, { audience: { place: ctx.place.id } }); }
  if (kind === "charge") { const C = J.charge, w = C.windup / k; m.chargeAt = now + C.cd * 1000 / k;
    const t = prey.feetPosition, dx = t.x - f.x, dz = t.z - f.z, L = Math.hypot(dx, dz) || 1;
    m.atk = { kind, go: now + w * 1000, end: now + (w + Math.min(C.sec, (L + 6) / C.speed)) * 1000, dir: { x: dx / L, z: dz / L }, hit: {} };
    act(o, CLIP.crouch(w)); snd(ctx, SND.roar, f, 1, 220, 1.1);
    ctx.emit("damageNumber", { position: { x: f.x, y: f.y + 7.5, z: f.z }, text: "ТАРАН!", color: "#ff3b1f", size: 1.8, lifetime: 1.4 }, { audience: { place: ctx.place.id } }); }
}
function attack(ctx, o, m, prey, k, dt, now) {
  const a = m.atk, f = o.feetPosition, ps = ctx.place.players ?? [];
  if (a.kind === "stomp" && now >= a.hit && !a.done) { a.done = true; const S = J.stomp, at = { x: f.x, y: f.y + 0.2, z: f.z };
    snd(ctx, SND.stomp, at, 1, 160); ctx.emit("fx", { position: at, script: STOMPFX }, { audience: { place: ctx.place.id } });
    ctx.emit("shockwave", { position: at, speed: 16, thickness: 2.5, intensity: 0.9 }, { audience: { place: ctx.place.id } });
    ctx.emit("screenShake", { intensity: 0.5, duration: 0.5 }, { audience: { nearby: at, radius: 40 } });
    for (const p of ps) { if (!alive(p)) continue; const d = Math.hypot(p.feetPosition.x - f.x, p.feetPosition.z - f.z);
      if (d < S.reach && p.feetPosition.y < f.y + 1.5) strikeP(ctx, p, Math.round(S.dmg * k * (1 - d / S.reach * 0.5)), f, "stomp", 8); } }
  if (a.kind === "sweep" && now >= a.fire) { const W = J.sweep;
    if (!a.firing) { a.firing = true; act(o, CLIP.spin(), "loop"); const mz = kid(ctx, "muzzle"); if (mz) mz.fx = { script: FIRE };
      o.audio = { clip: SND.fire, loop: true, gain: 1, spatial: true, maxDistance: 140 }; }
    const u = Math.min(1, (now - a.fire) / (W.sec * 1000)), yaw = a.yaw0 - a.sgn * W.arc * u;
    o.rotation = { yaw, pitch: 0, roll: 0 };
    if (now >= a.tick) { a.tick = now + W.tickMs; const v = fwd(yaw), mz = { x: f.x + v.x * 1.57 - v.z * 0.27, y: f.y + 1.38, z: f.z + v.z * 1.57 + v.x * 0.27 };
      ctx.emit("fx", { position: mz, script: TRACE, params: { dir: { x: v.x, y: 0, z: v.z } } }, { audience: { place: ctx.place.id } });
      for (const p of ps) { if (!alive(p)) continue; const dx = p.feetPosition.x - mz.x, dz = p.feetPosition.z - mz.z, d = Math.hypot(dx, dz);
        if (d > W.max) continue; const off = Math.abs(angDiff(yaw, yawTo(dx, dz)));
        if (off < W.cone && seen(ctx, mz, p)) strikeP(ctx, p, Math.round(W.dmg * k), f, "minigun", 3); } } }
  if (a.kind === "charge" && now >= a.go) { const C = J.charge;
    if (!a.running) { a.running = true; play(o, "run", 1.6); o.anim.act = null; o.fx = { script: CHARGEFX }; o.audio = { clip: SND.step, loop: true, gain: 1, spatial: true, maxDistance: 120, pitch: 1.4 }; o.rotation = { yaw: yawTo(a.dir.x, a.dir.z), pitch: 0, roll: 0 }; }
    const s = C.speed * k, nx = f.x + a.dir.x * s * dt, nz = f.z + a.dir.z * s * dt;
    if (!stepTo(o, nx, nz) || Math.hypot(nx - o.state.home.x, nz - o.state.home.z) > J.leash + 8) { a.end = now; ctx.emit("screenShake", { intensity: 0.4, duration: 0.4 }, { audience: { nearby: f, radius: 40 } }); snd(ctx, SND.stomp, f, 0.8, 120, 1.2); }
    for (const p of ps) { if (!alive(p) || a.hit[p.id]) continue; if (Math.hypot(p.feetPosition.x - f.x, p.feetPosition.z - f.z) < C.hitR) { a.hit[p.id] = 1; strikeP(ctx, p, Math.round(C.dmg * k), f, "charge", 10);
      ctx.emit("impulse", { target: p.id, impulse: { x: a.dir.x * 900, y: 500, z: a.dir.z * 900 } }, { audience: { player: p.id } }); } } }
  if (now >= a.end) { m.atk = null; o.anim.act = null; o.fx = null; o.audio = null; m.gait = null; const mz = kid(ctx, "muzzle"); if (mz) mz.fx = null; }
}
function die(ctx) {
  const o = ctx.self, st = o.state, f = o.feetPosition; if (st.dead) return;
  st.dead = true; st.hp = 0; o.audio = null; o.anim.act = null; o.fx = null; play(o, "die");
  const mz = kid(ctx, "muzzle"); if (mz) mz.fx = null; const b = kid(ctx, "bar"); if (b) b.state.pct = 0;
  snd(ctx, SND.roar, f, 1, 400, 0.6);
  for (let i = 0; i < 4; i++) ctx.after(0.6 + i * 0.9, "blast", { i });
  ctx.after(J.deathSec ?? 5, "wreck", {});
  ctx.place.state.jugg = { ...(ctx.place.state.jugg ?? {}), dead: true, by: st.lastBy?.name ?? null, byId: st.lastBy?.id ?? null, at: ctx.now() };
  ctx.emit("damageNumber", { position: { x: f.x, y: f.y + 8, z: f.z }, text: "ДЖАГГЕРНАУТ ПОВЕРЖЕН", color: "#ffd27a", size: 2.6, lifetime: 4 }, { audience: { place: ctx.place.id } });
}
export function blast(ctx, a) {
  const f = ctx.self.feetPosition, r = 1.5 + (a?.i ?? 0) * 0.4, an = (a?.i ?? 0) * 2.1, at = { x: f.x + Math.cos(an) * r, y: f.y + 2 + ctx.random() * 3, z: f.z + Math.sin(an) * r };
  ctx.emit("fx", { position: at, script: BOOM }, { audience: { place: ctx.place.id } }); snd(ctx, SND.boom, at, 1, 300, 0.85 + (a?.i ?? 0) * 0.1);
  ctx.emit("screenShake", { intensity: 0.5, duration: 0.5 }, { audience: { nearby: at, radius: 60 } });
}
const EXIT_SMOKE = `fx
pop smoke rate=?mobile:8|16 on=disc(.6) life=3..5 v=up(2.2..3.2)+sdir()*.3 size=.6..1 acc=buoy(.4)+curl(.4)*.6+drag(.5) sz=$size*(.6>3) col=<.35,.95,.45>><.2,.5,.25> a=0>.1:.45>.7:.25>0 rot=spin(.2) r=sprite(smoke-puff,alpha)`;
export function wreck(ctx) {
  const o = ctx.self, f = o.feetPosition;
  ctx.emit("shockwave", { position: { x: f.x, y: f.y + 1, z: f.z }, speed: 26, thickness: 3, intensity: 1 }, { audience: { place: ctx.place.id } });
  o.fx = { script: SMOLDER }; animate(ctx, o.id, { "feetPosition.y": f.y - 0.6 }, { duration: 1.4, easing: "easeInQuad" });
  const b = kid(ctx, "bar"); if (b) b.visible = false;
  { const by = o.state.lastBy ?? o.state.killer ?? null; ctx.place.state.mrFind = { jugg: true, who: typeof by === "string" ? by : by?.name ?? "", at: ctx.now() };
    ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-rare-loot-reveal-deep-metallic-hit-rising-crystal-chime-v2.mp3", volume: 0.8 }, { audience: { place: ctx.place.id } }); }
  { const PS = ctx.place.state; if (!PS.juggExit) { const c = D.juggernaut.home; PS.juggExit = { id: "jugg", name: "ЭВАКУАЦИЯ: ЗАЛ ДЖАГГЕРНАУТА", x: c.x, z: c.z + 14, y: D.floorY, r: 6 };
    ctx.spawn("nusa-jugg-exit", { tags: ["jugg-exit"], feetPosition: { x: c.x, y: D.floorY + 0.25, z: c.z + 14 }, children: [
      { id: "ring", primitive: { kind: "torus", radius: 6, tube: 0.12, radialSegments: 8, tubularSegments: 48 }, rotation: { pitch: 90 }, feetPosition: { x: 0, y: 0.15, z: 0 }, material: { color: "#7ee08a", emissive: "#7ee08a", emissiveIntensity: 3 } },
      { id: "lamp", feetPosition: { x: 0, y: 3, z: 0 }, light: { kind: "point", color: "#7ee08a", intensity: 3, distance: 18 } }],
      fx: { script: EXIT_SMOKE }, audio: { clip: "cdn/moodboard-realistic-gritty/sfx-signal-flare-burning-hiss-loop.mp3", gain: 0.3, loop: true, spatial: true, maxDistance: 40 } });
    ctx.emit("damageNumber", { position: { x: c.x, y: D.floorY + 6, z: c.z + 14 }, text: "ЭВАКУАЦИЯ ОТКРЫТА", color: "#7ee08a", size: 2.2, lifetime: 5 }, { audience: { place: ctx.place.id } }); } } // the green circle at the hall's heart, beside the wreck
  ctx.spawn("nusa-jugg-wreck", { tags: ["mr-loot", "jugg-wreck"], feetPosition: { x: f.x, y: f.y, z: f.z }, state: { kind: "juggernaut", reach: 8, name: "ОСТАНКИ ДЖАГГЕРНАУТА" } });
}
