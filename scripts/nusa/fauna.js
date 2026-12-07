// НУСА: заражённые звери у кристальных кратеров (creator 2026-12-07 «волки, ястребы, с некоторым шансом и оборотни»).
// tick(ctx): from places/cz-nusa-solo/sim.js, once per raid copy when the first raider stands in it: spawns every crater's
//   pack (3–4 wolves, 1–2 hawks, a werewolf at 25 %) and ONE manager object that carries this same file as its behavior.
// update(ctx, dt): the manager steps every beast: roam, see a raider (35 m) or whoever shot it, chase inside the leash (60 m
//   from the crater), bite / dive / slam; a running drill (scripts/nusa/drill.js) draws its crater's beasts to it.
//   A crater with no raider within 150 m holds still; none awake, the manager sleeps. Beasts are tagged boss → gunfire
//   lands through scripts/lib/boss.js (state.hp). Dead: it falls on its side, a searchable carcass (mr-loot beast /
//   werewolf nusaboss) for 300 s. Numbers: scripts/lib/data/nusa-fauna.yml.
import F from "../lib/data/nusa-fauna.yml";
import { CRATERS } from "../terrain-nusa.js";
import { hurt } from "../lib/armor.js";
import { animate } from "builtin/tween";
const SND = {
  growl: "cdn/moodboard-realistic-gritty/sfx-infected-wolf-snarl-growl-distorted.mp3",
  bite: "cdn/moodboard-realistic-gritty/sfx-wolf-bite-snap-tear-flesh.mp3",
  yelp: "cdn/moodboard-realistic-gritty/sfx-wolf-death-yelp-whimper.mp3",
  screech: "cdn/moodboard-realistic-gritty/sfx-hawk-screech-dive-distorted.mp3",
  roar: "cdn/moodboard-realistic-gritty/sfx-werewolf-monster-roar-deep-guttural.mp3",
  slam: "cdn/moodboard-realistic-gritty/sfx-monster-ground-slam-heavy-impact-debris.mp3",
  bigdie: "cdn/moodboard-realistic-gritty/sfx-werewolf-death-howl-collapse.mp3",
};
const NAME = { wolf: "ЗАРАЖЁННЫЙ ВОЛК", hawk: "ЗАРАЖЁННЫЙ ЯСТРЕБ", werewolf: "ОБОРОТЕНЬ" };
const GEO = { wolf: "scripts/gen/nusa-wolf.js", hawk: "scripts/gen/nusa-hawk.js", werewolf: "scripts/gen/nusa-werewolf.js" };
const SLAM = `fx
pop rock burst=26..36 on=disc(1.2) life=.6..1.1 v=up(3..6)+sdir()*(2..4) size=.06..0.14 spin=-9..9 acc=grav() col=<.3,.27,.3> a=1 rot=$age*$spin floor=stick r=sprite(chip,alpha,velocity,.02)
pop dust burst=?mobile:8|16 on=disc(1.5) life=1.2..2 v=sdir()*(3..5)+up(.5..1) size=.8..1.4 acc=drag(2)+buoy(.3) sz=$size*(.6>2.6) col=<.4,.36,.4> a=0>.1:.6>.6:.3>0 rot=spin(.1) r=sprite(smoke-puff,alpha)
pop shard burst=14 on=disc(.8) life=.4..0.8 v=up(3..5)+sdir()*3 size=.03..0.05 acc=grav() col=hdr(1.8,.6,3.4) a=1>0 r=sprite(shard,add,velocity,.03)`;
const BLOOD = `fx
pop drop burst=8..12 life=.4..0.7 v=<%normal|0,1,0>*(1.5..3)+sdir()*(.5..1) size=.03..0.06 acc=grav() col=<.35,.05,.35> a=1>0 floor=stick r=sprite(droplet,alpha,velocity,.02)
pop shard burst=4..7 life=.3..0.6 v=up(1..2.5)+sdir()*1.5 size=.02..0.04 acc=grav() col=hdr(1.6,.5,3) a=1>0 r=sprite(shard,add,velocity,.02)`;

// ---- clips (bone → axis → [[t, deg]]) ----
const sec = (d, tr) => { for (const b in tr) for (const ax in tr[b]) tr[b][ax] = tr[b][ax].map(([u, v]) => [u * d, v]); return { duration: d, tracks: tr }; };
const sw = (a, ph = 0) => [[0, ph ? -a : a], [0.5, ph ? a : -a], [1, ph ? -a : a]];
const CLIPS = {
  wolf: () => ({
    idle: sec(2.4, { head: { pitch: [[0, 0], [0.5, -4], [1, 0]], yaw: [[0, -6], [0.5, 6], [1, -6]] }, tail: { yaw: [[0, -8], [0.5, 8], [1, -8]] }, body: { pitch: [[0, 0], [0.5, 1], [1, 0]] } }),
    trot: sec(0.62, { fl: { pitch: sw(22) }, br: { pitch: sw(22) }, fr: { pitch: sw(22, 1) }, bl: { pitch: sw(22, 1) }, head: { pitch: [[0, -3], [0.25, 0], [0.5, -3], [0.75, 0], [1, -3]] }, tail: { pitch: sw(5) } }),
    run: sec(0.42, { fl: { pitch: sw(40) }, fr: { pitch: [[0, 34], [0.5, -40], [1, 34]] }, bl: { pitch: sw(38, 1) }, br: { pitch: [[0, -32], [0.5, 40], [1, -32]] },
      body: { pitch: [[0, 4], [0.5, -4], [1, 4]] }, head: { pitch: [[0, -8], [0.5, -2], [1, -8]] }, tail: { pitch: [[0, 10], [0.5, -6], [1, 10]] } }),
    bite: sec(0.5, { head: { pitch: [[0, 0], [0.25, 12], [0.5, -18], [1, 0]] }, jaw: { pitch: [[0, 0], [0.25, -38], [0.5, 0], [1, 0]] }, body: { pitch: [[0, 0], [0.3, 6], [0.55, -5], [1, 0]] } }),
    growl: sec(1.2, { head: { pitch: [[0, 0], [0.2, -12], [0.8, -12], [1, 0]] }, jaw: { pitch: [[0, 0], [0.2, -14], [0.5, -8], [0.8, -14], [1, 0]] }, tail: { pitch: [[0, 0], [0.2, -15], [1, 0]] } }),
  }),
  hawk: () => ({
    glide: sec(2.2, { wl: { roll: [[0, -4], [0.5, 3], [1, -4]] }, wr: { roll: [[0, 4], [0.5, -3], [1, 4]] }, body: { roll: [[0, -12], [0.5, -16], [1, -12]] }, tail: { yaw: [[0, -6], [0.5, 6], [1, -6]] } }),
    flap: sec(0.42, { wl: { roll: [[0, -38], [0.5, 30], [1, -38]] }, wr: { roll: [[0, 38], [0.5, -30], [1, 38]] }, body: { pitch: [[0, 3], [0.5, -3], [1, 3]] } }),
    dive: sec(0.5, { wl: { roll: [[0, -55], [1, -50]], yaw: [[0, 38], [1, 42]] }, wr: { roll: [[0, 55], [1, 50]], yaw: [[0, -38], [1, -42]] }, head: { pitch: [[0, 10], [1, 14]] } }),
  }),
  werewolf: () => ({
    idle: sec(2.8, { chest: { pitch: [[0, 0], [0.5, 3], [1, 0]] }, head: { yaw: [[0, -8], [0.5, 8], [1, -8]] }, al: { pitch: [[0, 2], [0.5, -2], [1, 2]] }, ar: { pitch: [[0, -2], [0.5, 2], [1, -2]] } }),
    walk: sec(1.05, { ll: { pitch: sw(22) }, lr: { pitch: sw(22, 1) }, al: { pitch: sw(16, 1) }, ar: { pitch: sw(16) }, chest: { yaw: sw(6) }, hips: { roll: sw(3) } }),
    run: sec(0.62, { ll: { pitch: sw(38) }, lr: { pitch: sw(38, 1) }, al: { pitch: sw(34, 1) }, ar: { pitch: sw(34) }, chest: { pitch: [[0, -12], [0.5, -16], [1, -12]], yaw: sw(9) }, head: { pitch: [[0, 8], [1, 8]] } }),
    slam: sec(1.1, { al: { pitch: [[0, 0], [0.45, 150], [0.6, 40], [1, 0]] }, ar: { pitch: [[0, 0], [0.45, 150], [0.6, 40], [1, 0]] }, chest: { pitch: [[0, 0], [0.45, 14], [0.6, -30], [0.85, -26], [1, 0]] }, head: { pitch: [[0, 0], [0.45, 10], [0.6, -10], [1, 0]] }, jaw: { pitch: [[0, 0], [0.5, -30], [1, 0]] } }),
    roar: sec(1.8, { chest: { pitch: [[0, 0], [0.2, 16], [0.8, 16], [1, 0]] }, head: { pitch: [[0, 0], [0.2, 26], [0.8, 22], [1, 0]] }, jaw: { pitch: [[0, 0], [0.2, -42], [0.8, -40], [1, 0]] }, al: { roll: [[0, 0], [0.2, -35], [0.8, -35], [1, 0]] }, ar: { roll: [[0, 0], [0.2, 35], [0.8, 35], [1, 0]] } }),
  }),
};
const CL = Object.fromEntries(Object.entries(CLIPS).map(([k, f]) => [k, f()]));
const play = (o, kind, name, speed = 1) => { o.anim.body = { clip: CL[kind][name], loop: "loop", weight: 1, blendIn: 0.2, speed }; };
const act = (o, kind, name) => { o.anim.act = { clip: CL[kind][name], loop: "once", weight: 3, blendIn: 0.06, blend: "override" }; };
const snd = (ctx, clip, at, vol = 1, max = 70, pitch = 1) => ctx.emit("playSound", { clip, position: at, volume: vol, maxDistance: max, pitch }, { audience: { place: ctx.place.id } });
const alive = (p) => p.state?.raid?.at && !p.state?.dead && (p.state?.hp ?? 1) > 0;
const yawTo = (dx, dz) => Math.atan2(-dx, -dz) * 57.2958;
const angDiff = (a, b) => ((b - a + 540) % 360) - 180;
const gy = (ctx, x, z) => ctx.place.terrain?.heightAt?.(x, z) ?? 0;

// ---------------- tick: once per raid copy ----------------
export function tick(ctx) {
  const ps = ctx.place.state; if (ps.nusaFauna) return;
  const raider = (ctx.place.players ?? []).find((p) => p.state?.raid?.at); if (!raider) return;
  ps.nusaFauna = true;
  const adv = raider.state.raid.tier === "adv", k = adv ? F.advHp : 1, R = (a, b) => a + ctx.random() * (b - a);
  ctx.spawn("nusa-fauna-mgr", { feetPosition: { x: 0, z: 0, y: { terrain: 0 } }, behavior: "scripts/nusa/fauna.js", audience: "all", state: { mgr: true } });
  const beast = (kind, i, x, z, y, extra = {}) => { const hp = Math.round(F[kind].hp * k);
    ctx.spawn({ tags: ["boss", "nusa-beast", "nusa-" + kind], feetPosition: { x, y, z }, rotation: { yaw: R(0, 360) },
      primitive: { kind: "scripted", script: GEO[kind] }, physics: "kinematic", visibleRange: { max: kind === "hawk" ? 260 : 200 },
      state: { kind, hp, max: hp, crater: i, home: { x: CRATERS[i][0], z: CRATERS[i][1] }, name: NAME[kind], ...extra } }); };
  CRATERS.forEach(([cx, cz], i) => {
    const nw = F.wolves[0] + Math.floor(ctx.random() * (F.wolves[1] - F.wolves[0] + 1)), nh = F.hawks[0] + Math.floor(ctx.random() * (F.hawks[1] - F.hawks[0] + 1));
    const a0 = R(0, 6.283);
    for (let j = 0; j < nw; j++) { const a = a0 + j * 0.5, d = R(9, 15), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; beast("wolf", i, x, z, gy(ctx, x, z)); }
    for (let j = 0; j < nh; j++) { const alt = R(F.hawk.alt[0], F.hawk.alt[1]), ring = R(F.hawk.ring[0], F.hawk.ring[1]), ph = R(0, 6.283), x = cx + Math.cos(ph) * ring, z = cz + Math.sin(ph) * ring;
      beast("hawk", i, x, z, gy(ctx, cx, cz) + alt, { alt, ring, ph, dir: j % 2 ? 1 : -1 }); }
    if (ctx.random() < F.werewolfChance) { const a = a0 + 3.14, x = cx + Math.cos(a) * 12, z = cz + Math.sin(a) * 12; beast("werewolf", i, x, z, gy(ctx, x, z)); }
  });
}

// ---------------- update: the manager steps every beast ----------------
const MEM = new Map();
function strikeP(ctx, o, p, dmg, kind, pow) {
  const was = p.state.hp ?? 100; p.state.hp = was; const d = hurt(p, dmg, false), f = o.feetPosition;
  p.state.hitAt = ctx.now(); p.state.hitDmg = Math.max(0, Math.round(d)); p.state.hitHead = false; p.state.hitFrom = { x: f.x, z: f.z }; p.state.hitPow = pow;
  p.state.lastBy = { id: o.id, name: NAME[kind], team: "boss", head: false, w: kind };
  ctx.emit("screenShake", { intensity: kind === "werewolf" ? 0.7 : 0.3, duration: 0.25 }, { audience: { player: p.id } });
  const at = { x: p.feetPosition.x, y: p.feetPosition.y + 1.1, z: p.feetPosition.z }, n = { x: p.feetPosition.x - f.x, y: 0.3, z: p.feetPosition.z - f.z };
  ctx.emit("fx", { position: at, script: BLOOD, params: { normal: n } }, { audience: { place: ctx.place.id } });
}
export function onSpawn(ctx) { if (ctx.self.state?.mgr) MEM.clear(); }
export function update(ctx, dt) {
  if (!ctx.self.state?.mgr) return;
  const now = ctx.now(), players = (ctx.place.players ?? []).filter((p) => alive(p) && (p.feetPosition?.y ?? 0) > -150) /* creator 2026-12-07 «от кого я урон получаю»: a wolf on the surface bit through 200 m of rock; the underground is out of reach */;
  const awake = CRATERS.map(([cx, cz]) => players.some((p) => Math.hypot(p.feetPosition.x - cx, p.feetPosition.z - cz) < F.wake));
  const rows = ctx.query({ tags: ["nusa-beast"], center: { x: 0, y: 0, z: 0 } });
  // a corpse past its time goes; nothing awake → sleep a second
  for (const r of rows) { const m = MEM.get(r.id); if (r.state?.dead && m?.goneAt && now > m.goneAt) { ctx.destroy(r.id); MEM.delete(r.id); } }
  if (!awake.some(Boolean)) { ctx.sleep(1); return; }
  const lure = CRATERS.map((_, i) => { const p = ctx.getObject(`nusa-drill-${i}/panel`)?.state; return p && p.busy && !p.notRun ? { x: CRATERS[i][0], z: CRATERS[i][1] } : null; });
  const alert = CRATERS.map(() => null);
  for (const r of rows) { const o = r.state; if (!o || o.dead || !awake[o.crater]) continue; // pack alert: one sees, the crater knows
    for (const p of players) { const d = Math.hypot(p.feetPosition.x - r.feetPosition.x, p.feetPosition.z - r.feetPosition.z);
      const shot = o.lastBy?.id === p.id && now - (o.hitAt ?? -1e9) < F.shotMemory * 1000;
      if ((d < F.aggro || shot) && Math.hypot(p.feetPosition.x - o.home.x, p.feetPosition.z - o.home.z) < F.leash && (!alert[o.crater] || d < alert[o.crater].d)) alert[o.crater] = { p, d }; } }
  for (const r of rows) {
    const st = r.state; if (!st || !awake[st.crater]) continue;
    const o = ctx.getObject(r.id); if (!o) continue;
    let m = MEM.get(r.id); if (!m) { m = {}; MEM.set(r.id, m); }
    if (st.dead) continue;
    if ((st.hp ?? 1) <= 0) { die(ctx, o, st, m); continue; }
    if (st.kind === "hawk") hawk(ctx, o, st, m, dt, now, alert[st.crater]?.p, lure[st.crater]);
    else walker(ctx, o, st, m, dt, now, alert[st.crater]?.p, lure[st.crater]);
  }
}
function setGait(o, st, m, g, speed = 1) { if (g !== m.gait) { m.gait = g; play(o, st.kind, g, speed); } }
function step(ctx, o, f, dx, dz, d, v, dt, turn) {
  const cur = o.rotation?.yaw ?? 0, want = yawTo(dx, dz), a = angDiff(cur, want), s = Math.max(-turn * dt, Math.min(turn * dt, a)), yaw = cur + s;
  const go = Math.abs(a) < 70 ? Math.min(v * dt, d) : v * dt * 0.3, y = yaw / 57.2958, nx = f.x - Math.sin(y) * go, nz = f.z - Math.cos(y) * go;
  o.feetPosition = { x: nx, y: gy(ctx, nx, nz), z: nz }; o.rotation = { yaw, pitch: 0, roll: 0 };
}
function walker(ctx, o, st, m, dt, now, prey, lure) {
  const S = F[st.kind], f = o.feetPosition, isW = st.kind === "werewolf";
  // an attack under way: wait for its hit frame
  if (m.atk) { if (!m.atk.done && now >= m.atk.hit) { m.atk.done = true; landAttack(ctx, o, st, m); } if (now < m.atk.end) return; m.atk = null; }
  if (prey && !m.seen) { m.seen = true; act(o, st.kind, isW ? "roar" : "growl"); snd(ctx, isW ? SND.roar : SND.growl, f, isW ? 1 : 0.8, isW ? 120 : 50, 0.9 + ctx.random() * 0.2); m.roarAt = now; if (isW) shout(ctx, f); return; }
  if (!prey) m.seen = false;
  let goal = null, speed = isW ? S.walk : S.trot, ring = 0;
  if (prey) { goal = prey.feetPosition; speed = S.run; ring = S.reach * 0.8; }
  else if (lure) { goal = lure; speed = S.run * 0.7; ring = F.lureStop; }
  else { if (!m.roam || now > m.roamUntil) { const a = ctx.random() * 6.283, d = ctx.random() * F.roam; m.roam = { x: st.home.x + Math.cos(a) * d, z: st.home.z + Math.sin(a) * d }; m.roamUntil = now + 4000 + ctx.random() * 5000; }
    goal = m.roam; ring = 0.8; }
  if (Math.hypot(f.x - st.home.x, f.z - st.home.z) > F.leash) { goal = st.home; speed = S.run; ring = 2; } // never leaves its crater
  const dx = goal.x - f.x, dz = goal.z - f.z, d = Math.hypot(dx, dz);
  if (prey && d < S.reach && now >= (m.cdAt ?? 0)) { // in reach: bite / slam
    m.cdAt = now + S.cd * 1000; o.rotation = { yaw: yawTo(dx, dz), pitch: 0, roll: 0 };
    if (isW) { m.atk = { kind: "slam", hit: now + S.windup * 1000, end: now + 1100 }; act(o, "werewolf", "slam"); snd(ctx, SND.roar, f, 0.7, 80, 1.2); }
    else { m.atk = { kind: "bite", hit: now + 220, end: now + 500, prey: prey.id }; act(o, "wolf", "bite"); }
    setGait(o, st, m, "idle"); return;
  }
  if (isW && prey && now - (m.roarAt ?? 0) > S.roarEvery * 1000) { m.roarAt = now; act(o, "werewolf", "roar"); snd(ctx, SND.roar, f, 1, 120); shout(ctx, f); }
  if (d > ring) { step(ctx, o, f, dx, dz, d - ring, speed, dt, S.turn ?? 360); setGait(o, st, m, speed > (isW ? S.walk : S.trot) + 0.1 ? "run" : isW ? "walk" : "trot", speed > S.run * 0.8 ? 1 : 0.85); }
  else if (prey || lure) { const cur = o.rotation?.yaw ?? 0, a = angDiff(cur, yawTo(dx, dz)); if (Math.abs(a) > 3) o.rotation = { yaw: cur + Math.sign(a) * Math.min(Math.abs(a), (S.turn ?? 360) * dt), pitch: 0, roll: 0 }; setGait(o, st, m, "idle"); }
  else setGait(o, st, m, "idle");
}
function shout(ctx, f) { ctx.emit("screenShake", { intensity: 0.25, duration: 0.6 }, { audience: { nearby: f, radius: 25 } }); }
function landAttack(ctx, o, st, m) {
  const f = o.feetPosition, S = F[st.kind], players = (ctx.place.players ?? []).filter((p) => alive(p) && (p.feetPosition?.y ?? 0) > -150) /* creator 2026-12-07 «от кого я урон получаю»: a wolf on the surface bit through 200 m of rock; the underground is out of reach */;
  if (st.kind === "wolf") { snd(ctx, SND.bite, f, 0.9, 40, 0.9 + ctx.random() * 0.2);
    const p = players.find((q) => q.id === m.atk.prey); if (p && Math.hypot(p.feetPosition.x - f.x, p.feetPosition.z - f.z) < S.reach + 0.6) strikeP(ctx, o, p, S.bite, "wolf", 2); return; }
  // werewolf slam: the ground in front breaks, everyone in the area is hurt and thrown back
  const y = (o.rotation?.yaw ?? 0) / 57.2958, c = { x: f.x - Math.sin(y) * 1.4, y: f.y, z: f.z - Math.cos(y) * 1.4 };
  ctx.emit("fx", { position: c, script: SLAM }, { audience: { place: ctx.place.id } });
  ctx.emit("shockwave", { position: c, speed: 14, thickness: 1.2, intensity: 0.5 }, { audience: { nearby: c, radius: 40 } });
  snd(ctx, SND.slam, c, 1, 90);
  for (const p of players) { const dx = p.feetPosition.x - c.x, dz = p.feetPosition.z - c.z, d = Math.hypot(dx, dz); if (d > S.area) continue;
    strikeP(ctx, o, p, Math.round(S.slam * (1 - 0.4 * d / S.area)), "werewolf", 8);
    const n = Math.max(d, 0.3), J = S.push * F.mass; ctx.emit("impulse", { target: p.id, impulse: { x: dx / n * J, y: J * 0.45, z: dz / n * J } }); }
}
function hawk(ctx, o, st, m, dt, now, prey, lure) {
  const S = F.hawk, f = o.feetPosition, base = gy(ctx, st.home.x, st.home.z) + 6;
  const keep = (x, y, z, pitch) => { const dx = x - f.x, dz = z - f.z; if (Math.hypot(dx, dz) > 0.01) o.rotation = { yaw: yawTo(dx, dz), pitch, roll: 0 }; o.feetPosition = { x, y, z }; };
  if (m.mode === "dive" && prey) {
    const t = { x: prey.feetPosition.x, y: prey.feetPosition.y + 1.3, z: prey.feetPosition.z }, dx = t.x - f.x, dy = t.y - f.y, dz = t.z - f.z, d = Math.hypot(dx, dy, dz);
    if (d < S.reach) { strikeP(ctx, o, prey, S.dive, "hawk", 2); snd(ctx, SND.bite, f, 0.6, 30, 1.4); m.mode = "climb"; m.cdAt = now + S.cd * 1000; }
    else { const v = Math.min(S.diveSpeed * dt, d); keep(f.x + dx / d * v, f.y + dy / d * v, f.z + dz / d * v, Math.max(-60, Math.min(0, Math.atan2(dy, Math.hypot(dx, dz)) * 57.3))); setGait(o, st, m, "dive"); return; }
  } else if (m.mode === "dive") m.mode = "climb";
  if (prey && m.mode !== "climb" && now >= (m.cdAt ?? 0) && Math.hypot(prey.feetPosition.x - f.x, prey.feetPosition.z - f.z) < F.aggro) {
    m.mode = "dive"; snd(ctx, SND.screech, f, 1, 110, 0.9 + ctx.random() * 0.2); return; }
  // circle the crater (or the running drill), climbing back to its height
  const c = lure ?? st.home; m.a = (m.a ?? st.ph ?? 0) + st.dir * (S.glide / st.ring) * dt;
  const tx = c.x + Math.cos(m.a) * st.ring, tz = c.z + Math.sin(m.a) * st.ring, ty = base + st.alt, climb = ty - f.y;
  const dx = tx - f.x, dz = tz - f.z, dh = Math.hypot(dx, dz), v = S.glide * dt * (dh > 4 ? 1.4 : 1);
  const nx = dh > 0.01 ? f.x + dx / dh * Math.min(v, dh) : tx, nz = dh > 0.01 ? f.z + dz / dh * Math.min(v, dh) : tz, ny = f.y + Math.sign(climb) * Math.min(Math.abs(climb), 5 * dt);
  keep(nx, ny, nz, climb > 1 ? 12 : 0);
  if (m.mode === "climb" && Math.abs(climb) < 1) m.mode = null;
  setGait(o, st, m, climb > 1 ? "flap" : "glide");
}
function die(ctx, o, st, m) {
  const f = o.feetPosition, now = ctx.now(), big = st.kind === "werewolf";
  st.dead = true; st.hp = 0; o.anim.act = null; o.anim.body = null; m.goneAt = now + F.carcassLife * 1000;
  snd(ctx, big ? SND.bigdie : st.kind === "hawk" ? SND.screech : SND.yelp, f, 1, big ? 120 : 60, st.kind === "hawk" ? 0.7 : 1);
  ctx.emit("fx", { position: { x: f.x, y: f.y + (big ? 1.5 : 0.6), z: f.z }, script: BLOOD, params: { normal: { x: 0, y: 1, z: 0 } } }, { audience: { place: ctx.place.id } });
  const g = gy(ctx, f.x, f.z);
  if (st.kind === "hawk") animate(ctx, o.id, { "feetPosition.y": g + 0.1 }, { duration: Math.max(0.6, (f.y - g) / 12), easing: "easeInQuad" });
  animate(ctx, o.id, { "rotation.roll": big ? 84 : 86, "rotation.pitch": 0 }, { duration: big ? 1.4 : 0.7, easing: "easeOutBounce", delay: st.kind === "hawk" ? 0.6 : 0 });
  if (big) ctx.emit("screenShake", { intensity: 0.4, duration: 0.5 }, { audience: { nearby: f, radius: 30 } });
  ctx.spawn({ tags: ["mr-loot", "nusa-carcass"], feetPosition: { x: f.x, y: g + 0.3, z: f.z }, lifetime: F.carcassLife,
    state: { kind: big ? "nusaboss" : "beast", reach: big ? 3.2 : 2.2, name: big ? "ТУША ОБОРОТНЯ" : st.kind === "hawk" ? "ТУШКА ЯСТРЕБА" : "ТУША ВОЛКА" } });
  if (big) ctx.place.state.nusaWere = { ...(ctx.place.state.nusaWere ?? {}), [st.crater]: { by: st.lastBy?.name ?? null, at: now } };
}
