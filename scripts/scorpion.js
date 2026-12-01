// РОБОТ-СКОРПИОН (creator 2026-12-01): СЕВЕР-9's boss event. 1200 ОЗ, walks the rim of the ЯДРО zone, hunts what it sees:
// claws in close, the reactor sting at range. Numbers: royale.yml scorpion. Hits on it: scripts/lib/boss.js (from fps.js).
// state: { hp, max, home: { x, z }, dead, lastBy, enr }. Dead, it leaves a lootable wreck (mr-loot, kind scorpion).
import R from "./lib/data/royale.yml";
import { hurt } from "./lib/armor.js";
import { animate } from "builtin/tween";
import { raycast } from "builtin/physics";
const S = R.scorpion;
const SND = {
  step: "cdn/moodboard-realistic-gritty/sfx-giant-robot-scorpion-hydraulic-legs-walking-loop.mp3",
  roar: "cdn/moodboard-realistic-gritty/sfx-giant-robot-scorpion-roar-servo-screech.mp3",
  claw: "cdn/moodboard-realistic-gritty/sfx-robot-scorpion-claw-snap-heavy-metal-clang.mp3",
  sting: "cdn/moodboard-realistic-gritty/sfx-robot-scorpion-sting-charge-and-acid-shot.mp3",
  splash: "cdn/moodboard-realistic-gritty/sfx-toxic-acid-splash-sizzle.mp3",
  boom: "cdn/moodboard-realistic-gritty/sfx-giant-robot-explosion-death-metal-collapse.mp3",
};
const L = ["l1", "l2", "l3", "l4"], Rr = ["r1", "r2", "r3", "r4"];
const legTr = (sw, lift) => { const t = {}; [...L, ...Rr].forEach((b, i) => { const right = b[0] === "r", grp = (i % 2) ^ (right ? 1 : 0), ph = grp ? 0.5 : 0;
  const key = (u) => (u + ph) % 1; t[b] = { yaw: [[0, 0], [0.25, sw], [0.5, 0], [0.75, -sw], [1, 0]].map(([u, v]) => [u, grp ? -v : v]).sort((a, z) => a[0] - z[0]),
    roll: [[0, 0], [0.25, (right ? 1 : -1) * lift * (grp ? 0 : 1)], [0.5, 0], [0.75, (right ? 1 : -1) * lift * (grp ? 1 : 0)], [1, 0]] }; key; }); return t; };
const sec = (d, tr) => { for (const b in tr) for (const ax in tr[b]) tr[b][ax] = tr[b][ax].map(([u, v]) => [u * d, v]); return { duration: d, tracks: tr }; };
const CLIP = {
  idle: sec(2.6, { t1: { yaw: [[0, -6], [0.5, 6], [1, -6]] }, t4: { pitch: [[0, 0], [0.5, 8], [1, 0]] }, cl: { yaw: [[0, 0], [0.5, 4], [1, 0]] }, cr: { yaw: [[0, 0], [0.5, -4], [1, 0]] }, body: { pitch: [[0, 0], [0.5, 1], [1, 0]] } }),
  walk: sec(0.9, { ...legTr(14, 16), body: { roll: [[0, -1.5], [0.5, 1.5], [1, -1.5]] }, t1: { yaw: [[0, -5], [0.5, 5], [1, -5]] } }),
  run: sec(0.55, { ...legTr(20, 22), body: { roll: [[0, -2.5], [0.5, 2.5], [1, -2.5]], pitch: [[0, 2], [0.5, -1], [1, 2]] }, t1: { yaw: [[0, -8], [0.5, 8], [1, -8]] } }),
  claw: sec(0.9, { cl: { yaw: [[0, 0], [0.4, 28], [0.6, -22], [1, 0]], pitch: [[0, 0], [0.4, 12], [0.6, -14], [1, 0]] }, cr: { yaw: [[0, 0], [0.45, -28], [0.65, 22], [1, 0]], pitch: [[0, 0], [0.45, 12], [0.65, -14], [1, 0]] }, body: { pitch: [[0, 0], [0.5, -5], [1, 0]] } }),
  sting: sec(1.2, { t1: { pitch: [[0, 0], [0.55, 18], [0.7, -32], [1, 0]] }, t2: { pitch: [[0, 0], [0.55, 10], [0.7, -20], [1, 0]] }, t3: { pitch: [[0, 0], [0.55, 8], [0.7, -16], [1, 0]] }, sting: { pitch: [[0, 0], [0.55, 15], [0.7, -30], [1, 0]] }, body: { pitch: [[0, 0], [0.55, 3], [0.7, -6], [1, 0]] } }),
  die: sec(1.8, { body: { pitch: [[0, 0], [0.3, -8], [1, 6]], roll: [[0, 0], [1, 10]] }, t1: { pitch: [[0, 0], [1, 55]] }, t2: { pitch: [[0, 0], [1, 30]] }, t3: { pitch: [[0, 0], [1, 25]] },
    ...Object.fromEntries([...L, ...Rr].map((b) => [b, { roll: [[0, 0], [1, (b[0] === "r" ? 1 : -1) * 42]] }])), cl: { pitch: [[0, 0], [1, 20]] }, cr: { pitch: [[0, 0], [1, 20]] } }),
};
const ACID = `fx
pop glob burst=1 life=.5 v=<0,0,0> size=.5 col=hdr(.6,3,.8) a=1 r=sprite(soft-disc,add)
pop drip rate=60 life=.3..0.5 v=sdir()*.4 size=.12..0.2 acc=grav()*.3 col=hdr(.4,2.4,.6) a=1>0 r=sprite(soft-disc,add)`;
const SPLASH = `fx
pop acid burst=22..30 life=.5..0.9 v=up(1.5..3)+sdir()*(1.5..3) size=.12..0.25 acc=grav() col=hdr(.5,2.6,.7)>hdr(.2,.8,.2) a=1>0 floor=stick r=sprite(soft-disc,add)
pop fume burst=6 life=1.2..2 v=up(.6..1.2)+sdir()*.4 size=.6..1 acc=buoy(.4)+drag(1) sz=$size*(.6>2.2) col=<.4,.9,.35> a=0>.1:.35>.6:.2>0 r=sprite(smoke-puff,alpha)
pop glow n=1 life=.6 r=light(<.4,1,.4>,$age<.6?8*(1-$age/.6):0,9)`;
const BOOM = `fx
pop fire burst=40..55 life=.6..1.2 v=sdir()*(4..9)+up(2..5) size=.6..1.2 acc=drag(2)+buoy(1.2) sz=$size*(.6>2.6) col=hdr(5,3,1)>.3:hdr(3,1.2,.3)>hdr(.4,.3,.3) a=1>.6:.8>0 rot=spin(.4) r=sprite(flame-wisp,add)
pop smoke burst=24 life=2..4 v=sdir()*(2..4)+up(2..4) size=1..1.8 acc=drag(1.2)+buoy(.5)+curl(.3) sz=$size*(.7>3.5) col=<.18,.17,.16> a=0>.1:.8>.6:.5>0 rot=spin(.15) r=sprite(smoke-puff,alpha)
pop sparks burst=60..80 life=.5..1.2 v=sdir()*(6..14)+up(3..6) size=.03..0.06 acc=grav() col=hdr(6,3.5,1) a=1>0 floor=bounce(.3) r=sprite(ember,add,velocity,.03)
pop flash n=1 life=.5 r=light(<1,.6,.3>,$age<.5?60*(1-$age/.5):0,40)`;
const SMOLDER = `fx
pop smoke rate=?mobile:6|12 on=disc(1.2) life=3..5 v=up(1.2..2) size=.8..1.4 acc=buoy(.3)+curl(.3)*.5+wind()*.5 sz=$size*(.6>3) col=<.15,.15,.14> a=0>.1:.6>.6:.35>0 r=sprite(smoke-puff,alpha)
pop arc rate=3 on=disc(1) life=.12..0.25 v=sdir()*2 size=.15..0.3 col=hdr(1,2.5,5) a=1>0 r=sprite(ember,add)`;

const alive = (p) => p.state?.raid?.at && !p.state?.dead && (p.state?.hp ?? 1) > 0;
const yawTo = (dx, dz) => Math.atan2(-dx, -dz) * 57.2958;
function play(o, name, speed = 1) { o.anim.body = { clip: CLIP[name], loop: name === "die" ? "once" : "loop", weight: 1, blendIn: 0.2, speed, clampWhenFinished: name === "die" }; }
function act(o, name) { o.anim.act = { clip: CLIP[name], loop: "once", weight: 3, blendIn: 0.08, blend: "override" }; }
function snd(ctx, clip, at, vol = 1, max = 120, pitch = 1) { ctx.emit("playSound", { clip, position: at, volume: vol, maxDistance: max, pitch }, { audience: { place: ctx.place.id } }); }
function strikeP(ctx, p, dmg, from, kind) {
  const was = p.state.hp ?? 100; p.state.hp = was; const d = hurt(p, dmg, false);
  p.state.hitAt = ctx.now(); p.state.hitDmg = Math.max(0, Math.round(d)); p.state.hitHead = false; p.state.hitFrom = { x: from.x, z: from.z }; p.state.hitPow = kind === "claw" ? 6 : 4;
  p.state.lastBy = { id: ctx.self.id, name: "РОБОТ-СКОРПИОН", team: "boss", head: false, w: kind };
  ctx.emit("screenShake", { intensity: kind === "claw" ? 0.6 : 0.45, duration: 0.3 }, { audience: { player: p.id } });
}

export function onSpawn(ctx) {
  const o = ctx.self, st = o.state; st.max ??= S.hp; st.hp ??= S.hp; st.home ??= { x: o.feetPosition.x, z: o.feetPosition.z };
  play(o, "idle"); snd(ctx, SND.roar, o.feetPosition, 1, 260, 0.9);
}
export function update(ctx, dt) {
  const o = ctx.self, st = o.state, now = ctx.now(), m = (o.session.ai ??= {});
  if (st.dead) { ctx.sleep(); return; }
  if ((st.hp ?? 1) <= 0) return die(ctx);
  const f = o.feetPosition, enr = st.hp < st.max * S.enrage;
  if (enr && !st.enr) { st.enr = true; snd(ctx, SND.roar, f, 1, 300, 1.15); ctx.emit("shockwave", { position: f, speed: 18, thickness: 2, intensity: 0.6 }, { audience: { place: ctx.place.id } }); }
  const k = enr ? 1.3 : 1;
  // the prey: the nearest living raider in sight range; one who shot it is hunted from further
  if (now >= (m.look ?? 0)) { m.look = now + 300;
    let best = null, bd = 1e9; for (const p of ctx.place.players ?? []) { if (!alive(p)) continue; const d = Math.hypot(p.feetPosition.x - f.x, p.feetPosition.z - f.z), shot = st.lastBy?.id === p.id && now - (st.hitAt ?? -1e9) < 12000;
      if ((d < S.aggro || (shot && d < S.leash)) && d < bd) { bd = d; best = p; } }
    m.prey = best?.id ?? null; }
  const prey = m.prey ? (ctx.place.players ?? []).find((p) => p.id === m.prey) : null;
  // an attack under way: hold still, land it at its moment
  if (m.atk) {
    if (now >= m.atk.hit && !m.atk.done) { m.atk.done = true; const p = prey && alive(prey) ? prey : null;
      if (m.atk.kind === "claw") { snd(ctx, SND.claw, f, 1, 60); if (p && Math.hypot(p.feetPosition.x - f.x, p.feetPosition.z - f.z) < S.claw.reach + 0.8) strikeP(ctx, p, Math.round(S.claw.dmg * k), f, "claw"); }
      else { const tip = { x: f.x, y: f.y + 4, z: f.z }; snd(ctx, SND.sting, tip, 1, 140);
        if (p) { const tp = { x: p.feetPosition.x, y: p.feetPosition.y + 1.1, z: p.feetPosition.z }, dx = tp.x - tip.x, dy = tp.y - tip.y, dz = tp.z - tip.z, L = Math.hypot(dx, dy, dz) || 1;
          const wall = raycast(ctx, tip, { x: dx / L, y: dy / L, z: dz / L }, { distance: L - 1, ignoreEntities: [o.id, p.id], physicsOnly: true, bodies: "static" });
          const land = wall ? wall.position : tp;
          ctx.spawn({ lifetime: 0.4, feetPosition: tip, fx: { script: ACID } }); // the glob leaves the sting
          ctx.emit("fx", { position: land, script: SPLASH }, { audience: { place: ctx.place.id } }); snd(ctx, SND.splash, land, 0.9, 50);
          if (!wall && L < S.sting.max + 2) strikeP(ctx, p, Math.round(S.sting.dmg * k), f, "sting"); } } }
    if (now >= m.atk.end) m.atk = null;
    o.velocity = { x: 0, y: 0, z: 0 }; return;
  }
  let goal = null, speed = S.walk;
  if (prey) {
    const dx = prey.feetPosition.x - f.x, dz = prey.feetPosition.z - f.z, d = Math.hypot(dx, dz);
    face(o, dx, dz, dt, 160 * k);
    const facing = Math.abs(angDiff(o.rotation?.yaw ?? 0, yawTo(dx, dz))) < 30;
    if (facing && d < S.claw.reach && now >= (m.clawAt ?? 0)) { m.clawAt = now + S.claw.cd * 1000 / k; m.atk = { kind: "claw", hit: now + S.claw.windup * 1000 / k, end: now + 900 / k }; act(o, "claw"); o.anim.act.speed = k; return; }
    if (facing && d > S.sting.min && d < S.sting.max && now >= (m.stingAt ?? 0)) { m.stingAt = now + S.sting.cd * 1000 / k; m.atk = { kind: "sting", hit: now + S.sting.windup * 1000 / k, end: now + 1200 / k }; act(o, "sting"); o.anim.act.speed = k; return; }
    if (d > S.claw.reach * 0.75) { goal = prey.feetPosition; speed = S.run * k; }
  } else {
    if (!m.roam || now > m.roamUntil || Math.hypot(m.roam.x - f.x, m.roam.z - f.z) < 1.5) { const a = ctx.random() * 6.283, r = ctx.random() * S.roam; m.roam = { x: st.home.x + Math.cos(a) * r, z: st.home.z + Math.sin(a) * r }; m.roamUntil = now + 6000 + ctx.random() * 6000; m.restUntil = now + 1500 + ctx.random() * 2500; }
    if (now > (m.restUntil ?? 0)) goal = m.roam;
  }
  if (goal && Math.hypot(goal.x - st.home.x, goal.z - st.home.z) > S.leash) goal = st.home; // never leaves its ground
  let gait = "idle";
  if (goal) { const dx = goal.x - f.x, dz = goal.z - f.z, d = Math.hypot(dx, dz);
    if (d > 0.6) { face(o, dx, dz, dt, 120 * k); const yaw = (o.rotation?.yaw ?? 0) / 57.2958, fx = -Math.sin(yaw), fz = -Math.cos(yaw), v = Math.min(speed, d / Math.max(dt, 0.016));
      const nx = f.x + fx * v * dt, nz = f.z + fz * v * dt, gy = ctx.place.terrain?.heightAt?.(nx, nz) ?? f.y;
      o.feetPosition = { x: nx, y: gy, z: nz }; gait = speed > S.walk + 0.1 ? "run" : "walk"; } }
  if (gait !== m.gait) { m.gait = gait; play(o, gait, gait === "run" ? k : 1); o.audio = gait === "idle" ? null : { clip: SND.step, loop: true, gain: 0.9, spatial: true, maxDistance: 70, pitch: gait === "run" ? 1.2 : 1 }; }
}
const angDiff = (a, b) => ((b - a + 540) % 360) - 180;
function face(o, dx, dz, dt, rate) { const cur = o.rotation?.yaw ?? 0, want = yawTo(dx, dz), d = angDiff(cur, want), step = Math.max(-rate * dt, Math.min(rate * dt, d)); if (Math.abs(d) > 0.5) o.rotation = { yaw: cur + step, pitch: 0, roll: 0 }; }

function die(ctx) {
  const o = ctx.self, st = o.state, f = o.feetPosition; if (st.dead) return;
  st.dead = true; st.hp = 0; o.velocity = { x: 0, y: 0, z: 0 }; o.audio = null; o.anim.act = null; play(o, "die");
  const at = { x: f.x, y: f.y + 1.2, z: f.z };
  ctx.emit("fx", { position: at, script: BOOM }, { audience: { place: ctx.place.id } });
  ctx.emit("shockwave", { position: at, speed: 26, thickness: 3, intensity: 1 }, { audience: { place: ctx.place.id } });
  ctx.emit("screenShake", { intensity: 0.8, duration: 0.6 }, { audience: { nearby: at, radius: 60 } });
  snd(ctx, SND.boom, at, 1, 400);
  o.fx = { script: SMOLDER };
  animate(ctx, o.id, { "feetPosition.y": f.y - 0.45 }, { duration: 1.6, easing: "easeInQuad" });
  // the wreck to search: its own boss loot (royale.yml containers.scorpion), the tail and the golden ticket rolled in royale.js
  ctx.spawn("scorpion-wreck", { tags: ["mr-loot", "scorpion-wreck"], feetPosition: { x: f.x, y: f.y, z: f.z }, state: { kind: "scorpion", name: "ОБЛОМКИ СКОРПИОНА" } });
  ctx.place.state.boss = { ...(ctx.place.state.boss ?? {}), dead: true, by: st.lastBy?.name ?? null, byId: st.lastBy?.id ?? null, at: ctx.now() };
}
