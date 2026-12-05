import { bodyFor } from "./lib/body.js";
import { dropWeapon } from "./lib/extras.js";
import { knock, standUp, pushOf } from "./lib/ragdoll.js";
import { holdBones, gunChild, GUN_AT, showWeapon, handGrip } from "./lib/hold.js";
import { hurt } from "./lib/armor.js";
import SHOP from "./lib/data/shop.yml";
// One squad brain for every bot on both sides. Each bot: sees by raycast, moves by findPath,
// shoots in bursts, and picks a plan (cover / flank / suppress / advance) from jev:decide every few seconds.
import { raycast } from "builtin/physics";
import { findPath } from "builtin/nav";
import C from "./lib/data/combat.yml";
import { mapOf, modeOf, seat } from "./lib/match.js";
import { BOT_MUZZLE as MUZZLE, TRACER, DUST, STRIKE, SND, GUN_SND } from "./lib/fx.js";
const B0 = C.bot;
let B = B0; // CONFLICT ZONE swaps in its easier raider numbers (royale.yml raiderAim) while a raid's bots think
import ROYALE_D from "./lib/data/royale.yml";
const B_RAID = { ...B0, ...(ROYALE_D.raiderAim ?? {}) };
const MUFFLED = "cdn/moodboard-realistic-gritty/sfx-gunshot-heard-through-concrete-wall-muffled-low-thump.mp3";
const NAMES = { blue: ["Гром", "Сокол", "Витязь", "Тень", "Медведь", "Барс", "Кедр", "Рысь", "Буран", "Беркут"], red: ["Шакал", "Кобра", "Ворон", "Скорпион", "Волк", "Гюрза", "Варан", "Койот", "Гиена", "Фаланга"] };
const nameOf = (team, i) => NAMES[team][i % 10] + (i >= 10 ? "-" + (Math.floor(i / 10) + 1) : "");
const mem = {};
const other = (t) => (t === "blue" ? "red" : "blue");
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// a body's velocity is held until rewritten: a grounded bot keeping its stride sends nothing
function move(ctx, b, m, vx, vz, dt) {
  const g = ctx.place.gravity.y * dt;
  if (b.grounded && m.vx === vx && m.vz === vz && m.vSet) return;
  m.vx = vx; m.vz = vz; m.vSet = b.grounded;
  b.velocity = { x: vx, y: b.grounded ? g : b.velocity.y + g, z: vz };
}
function face(b, m, yaw) { if (m.yaw == null || Math.abs(((yaw - m.yaw + 540) % 360) - 180) > 4) { m.yaw = yaw; b.rotation = { yaw }; } }

function body(ctx, team, i) {
  const sp = seat(mapOf(ctx), team, i), x = sp.x, z = sp.z + (ctx.random() - 0.5);
  const col = team === "blue" ? "#4f6a8a" : "#8a4a3a";
  const id = ctx.spawn({
    model: bodyFor(ctx), physics: "character", // heavy agent in matches, spetsnaz raiders in CONFLICT ZONE (lib/body.js); was spetsnaz in a gas mask, helmet and vest, same as the players (creator's ask)
    behavior: ["scripts/humanoid-locomotion.js", "scripts/footsteps.js"], tags: ["bot", "soldier", team],
    feetPosition: { x, y: (ctx.place.terrain.heightAt(x, z) ?? 0) + 0.3, z },
    state: { team, hp: B.hp, name: nameOf(team, i), turnTo: "none", deaths: 0, slot: i },
    children: [
      { primitive: { kind: "box", width: 0.13, height: 0.09, depth: 0.13 }, material: { color: col, emissive: col, emissiveIntensity: 0.6 }, castShadow: false, attachment: { bone: "LeftArm" }, visibleRange: { max: 60 }, feetPosition: { x: 0, y: 0.12, z: 0 } }, // team armband
      gunChild(),
    ],
  });
  const o = ctx.getObject(id); if (o) o.bones = holdBones(id, {}, o.state?.weapon);
  return id;
}
function coverPoints(ctx) {
  const pts = [];
  for (const c of ctx.query({ tags: ["cover"], center: { x: 0, y: 0, z: 0 }, radius: 400 })) {
    const len = c.state.len ?? 4, along = c.state.axis === "z";
    for (let o = -len / 2 + 0.6; o <= len / 2 - 0.5; o += 1.3) {
      for (const side of [-1, 1]) {
        const p = along ? { x: c.feetPosition.x + side * 0.95, z: c.feetPosition.z + o } : { x: c.feetPosition.x + o, z: c.feetPosition.z + side * 0.95 };
        // which way the wall shields: from the opposite side
        pts.push({ ...p, y: c.feetPosition.y, shield: along ? { x: -side, z: 0 } : { x: 0, z: -side } });
      }
    }
  }
  return pts;
}
function enemiesOf(ctx, team) {
  const out = [];
  for (const p of ctx.place.players) if (p.state.team && p.state.team !== team && !p.state.dead && !p.state.observer) out.push(p); // observer: Savi's body, never a target
  for (const b of ctx.query({ tags: ["bot", other(team)], center: { x: 0, y: 0, z: 0 }, radius: 500 })) if (!b.state.dead) out.push(b);
  return out;
}
// a smoke cloud (tag smoke, state.r) on the line of sight hides what is behind it
let smokes = [], smokesAt = -1;
function smoky(ctx, a, b) {
  const now = ctx.now(); if (now - smokesAt > 500) { smokesAt = now; smokes = ctx.query({ tags: ["smoke"], center: { x: 0, y: 0, z: 0 }, radius: 600 }); }
  for (const s of smokes) {
    const c = s.feetPosition, r = (s.state?.r ?? 4) * 0.9, abx = b.x - a.x, abz = b.z - a.z, l2 = abx * abx + abz * abz || 1;
    const u = Math.max(0, Math.min(1, ((c.x - a.x) * abx + (c.z - a.z) * abz) / l2)), px = a.x + abx * u - c.x, pz = a.z + abz * u - c.z;
    if (px * px + pz * pz < r * r) return true;
  }
  return false;
}
function sees(ctx, bot, t) {
  if ((bot.state.blindUntil ?? 0) > ctx.now()) return null; // flashed: white, nothing
  const eye = { x: bot.feetPosition.x, y: bot.feetPosition.y + 1.55, z: bot.feetPosition.z };
  const aim = { x: t.feetPosition.x, y: t.feetPosition.y + (t.state.crouch ? 0.9 : 1.35), z: t.feetPosition.z };
  const dx = aim.x - eye.x, dy = aim.y - eye.y, dz = aim.z - eye.z, d = Math.hypot(dx, dy, dz);
  if (d > B.range) return null;
  if (smoky(ctx, eye, aim)) return null;
  const hit = raycast(ctx, eye, { x: dx / d, y: dy / d, z: dz / d }, { distance: d, ignoreEntities: [bot.id] });
  if (!hit || hit.id === t.id || hit.distance > d - 0.7) return { d, eye, aim };
  return null;
}
function pickGoal(ctx, bot, m, plan, target) {
  const me = bot.feetPosition, team = bot.state.team, foe = mapOf(ctx).spawns[other(team)];
  const threat = target?.feetPosition ?? m.lastSeen ?? { x: foe.x, z: foe.z * 0.4 };
  const covers = ctx.place.state._covers ?? [];
  const good = covers.filter((c) => { const tx = threat.x - c.x, tz = threat.z - c.z, l = Math.hypot(tx, tz) || 1; return (tx * c.shield.x + tz * c.shield.z) / l > 0.5; });
  const score = (c, w) => d2(c, me) * w.me + d2(c, threat) * w.threat + (ctx.random() * 6);
  let best = null, bs = Infinity;
  const pool = good.length ? good : covers;
  const W = plan === "advance" ? { me: 0.3, threat: 1 } : plan === "cover" ? { me: 1, threat: 0.15 } : plan === "flank" ? { me: 0.2, threat: 0.4 } : { me: 1.5, threat: 0.1 };
  for (const c of pool) {
    if (plan === "flank") { const side = (bot.state.slot % 2 ? 1 : -1); if (Math.sign(c.x - threat.x) !== side) continue; }
    if (plan !== "advance" && d2(c, threat) < 12) continue;
    const s = score(c, W); if (s < bs) { bs = s; best = c; }
  }
  if (!best && plan === "advance") best = { x: threat.x * 0.5 + me.x * 0.5, z: threat.z * 0.5 + me.z * 0.5 };
  return best ?? { x: me.x, z: me.z };
}
// CONFLICT ZONE: a raider keeps to his post and wanders a little round it; seen or heard a fight, he plays it like any soldier
// (creator 2026-11-30: «далеко по карте в своих точках, стояли бы на месте, при виде игрока стреляли, сложными не делай»):
// he stands on his post and never walks off it; seeing you, he turns and shoots from where he stands
// СБОР (creator 2026-12-01 «делай всё»): a landed airdrop or a helicopter coming down pulls the raiders within RALLY_R off their posts;
// they gather round it (each his own spot on a ring) and fight there until the call runs out, then walk home
const RALLY_R = 150, RALLY_RING = 9; // her picks
function raidGoal(ctx, bot, m, target, now) {
  const post = seat(mapOf(ctx), bot.state.team, bot.state.slot ?? 0);
  const R = ctx.place.state.rally;
  if (R && now < R.until && Math.hypot(post.x - R.x, post.z - R.z) < RALLY_R) { const a = (bot.state.slot ?? 0) * 2.39996; return { x: R.x + Math.cos(a) * RALLY_RING, z: R.z + Math.sin(a) * RALLY_RING }; }
  return { x: post.x, z: post.z };
}
function all0(ctx) { return ctx.query({ tags: ["bot"], center: { x: 0, y: 0, z: 0 }, radius: 600, select: "ids" }).length; }
// the bomb round: red carries it to the site and plants, the rest escort; blue holds both sites, then runs to the bomb
function bombGoal(ctx, bot, m, P) {
  const B = P.bomb, map = mapOf(ctx), team = bot.state.team, j = () => (ctx.random() - 0.5) * 7;
  if (!B) return null;
  if (team === "red") {
    if (B.state === "carried" && B.carrier === bot.id) { const st = map.sites[B.target ?? "A"]; return { x: st.x, z: st.z }; }
    if (B.state === "carried" && !B.carrier && B.at) {
      const reds = ctx.query({ tags: ["bot", "red"], center: B.at, radius: 600 }).filter((r) => !r.state.dead);
      if (reds[0]?.id === bot.id) return { x: B.at.x, z: B.at.z };
    }
    const st = B.at && B.state === "planted" ? B.at : map.sites[B.target ?? "A"];
    return { x: st.x + j(), z: st.z + j() - (B.state === "planted" ? 0 : 6) };
  }
  if (B.state === "planted") return bot.state.slot % 2 === 0 ? { x: B.at.x, z: B.at.z } : { x: B.at.x + j(), z: B.at.z + j() };
  const st = map.sites[bot.state.slot % 2 ? "B" : "A"];
  return { x: st.x + j(), z: st.z + j() + 3 };
}
function ask(ctx, bot, m, vis, nearest, allies, foes) {
  m.askAt = ctx.now() + 8000 + ctx.random() * 5000;
  ctx.job("jev:decide", {
    state: { role: "soldier in a 5-man squad, desert compound firefight", hp: bot.state.hp, ammo: m.mag, enemiesVisible: vis, nearestEnemyMeters: nearest ? Math.round(nearest) : null, alliesAlive: allies, enemiesAlive: foes, inCover: !!m.inCover, underFireSecondsAgo: m.hurtAt ? Math.round((ctx.now() - m.hurtAt) / 1000) : null, recent: m.recent ?? [] },
    questions: { act: { type: "choice", instructions: "What does this soldier do for the next ten seconds?", criteria: { cover: "falls back to the nearest wall that shields him and holds", flank: "swings wide to hit the enemy from the side", suppress: "stays put and lays fire on the enemy to pin them", advance: "pushes forward to the next cover toward the enemy" } } },
  }, "decided", { id: bot.id });
}
export function decided(ctx, r, payload) {
  const m = mem[payload?.id]; if (!m || !r.ok) return;
  const act = r.data.answers.act; let roll = ctx.random(), pick = act.choice;
  for (const [o, p] of Object.entries(act.probabilities)) if ((roll -= p) <= 0) { pick = o; break; }
  m.plan = pick; m.goal = null; m.recent = [...(m.recent ?? []).slice(-3), pick];
}
function respawnBot(ctx, b) {
  const sp = seat(mapOf(ctx), b.state.team, b.state.slot), x = sp.x, z = sp.z + (ctx.random() - 0.5);
  b.feetPosition = { x, y: (ctx.place.terrain.heightAt(x, z) ?? 0) + 0.3, z };
  b.velocity = { x: 0, y: 0, z: 0 };
  b.state.hp = B.hp; b.state.dead = false; b.state.crouch = false; b.state.lastBy = null; b.state.blindUntil = 0;
  // ЗАКЛАДКА: everyone starts on a pistol; from round 2 the bots have bought a rifle and armor (her picks)
  const P = ctx.place.state, team = b.state.team;
  const L = P.mode === "gungame" ? modeOf(ctx).ladder : null;
  const w = L ? L[Math.min(b.state.gg ?? 0, L.length - 1)] : P.mode === "bomb" ? ((P.round ?? 1) <= 1 ? SHOP.pistol[team] : team === "red" ? "ak74" : "m4") : b.state.baseWeapon ?? b.state.weapon;
  if (P.mode === "bomb") { b.state.baseWeapon ??= b.state.weapon; b.state.armor = (P.round ?? 1) <= 1 ? 0 : 100; b.state.helmet = (P.round ?? 1) > 1; } else { b.state.armor = 0; b.state.helmet = false; }
  if (w && w !== b.state.weapon) { b.state.weapon = w; if (ctx.getObject(b.id + "/gun")) showWeapon(ctx, b.id, w); }
  b.anim.die = null; b.anim.crouch = null; standUp(b);
  mem[b.id] = { mag: B.mag, plan: "advance" };
}
const SP = { // the player's own combat pack (fps.js SP): creator 2026-12-01 «все анимации вставь и ботам тоже» idle: "cdn/clip-straight-clip-sp-rifle-aiming-idle-87328d24-loop.glb", walk: "cdn/clip-straight-clip-sp-walking-31477c2d-loop.glb", run: "cdn/clip-straight-clip-sp-rifle-run-b290e12d-loop.glb",
  walkBack: "cdn/clip-straight-clip-sp-walking-backwards-1110b465-loop.glb", runBack: "cdn/clip-straight-clip-sp-run-backwards-4256a51b-loop.glb",
  left: "cdn/clip-straight-clip-sp-strafe-left-b1cfff92-loop.glb", right: "cdn/clip-straight-clip-sp-strafe-right-c6eeb6d2-loop.glb",
  fire: "cdn/clip-straight-clip-sp-firing-rifle-ed10b7ac.glb", reload: "cdn/clip-straight-clip-sp-reloading-92ebaf14.glb", jump: "cdn/clip-straight-clip-sp-rifle-jump-05db10df.glb",
  hit: "cdn/clip-straight-clip-sp-hit-reaction-97f54250.glb", grenade: "cdn/clip-straight-clip-sp-toss-grenade-6d702ff1.glb",
  // ДОП ПАК (creator 2026-11-30 «держи доп анимации»): crouch and prone in the fight stance
  crouch: "cdn/clip-straight-crouch-aim-5a98563e-loop.glb", crouchWalk: "cdn/clip-straight-clip-sp2-crouch-walking-169d464c-loop.glb", crouchBack: "cdn/clip-straight-clip-sp2-walk-crouching-backward-02f31e9-5c04a232.glb", crouchFire: "cdn/clip-straight-clip-sp2-crouch-rapid-fire-6f62f5b4-loop.glb",
  prone: "cdn/clip-straight-clip-sp2-prone-idle-898e4457-loop.glb", proneFire: "cdn/clip-straight-clip-sp2-prone-firing-rifle-0b3c361c-loo-99196e23.glb", proneHit: "cdn/clip-straight-clip-sp2-rifle-prone-hit-reaction-bd273a-43fc9fe5.glb", proneBackStop: "cdn/clip-straight-clip-sp2-prone-backwards-stop-3a9daefe.glb",
  toProne: "cdn/clip-straight-clip-sp2-rifle-kneel-to-prone-e1783bae.glb", fromProne: "cdn/clip-straight-clip-sp2-rifle-prone-to-kneel-920e39a0.glb",
  // ПАК 3 (creator 2026-12-01, pack-animations(1).zip): forward/back crawl, prone reload, the pistol stance and death
  crawlFwd: "cdn/clip-straight-clip-pack3-prone-forward-a0f33379-loop.glb", crawlBack: "cdn/clip-straight-clip-pack3-crawl-backwards-in-prone-8922-a2efc517.glb", proneReload: "cdn/clip-straight-clip-pack3-prone-reloading-3591afdc-loop.glb",
  pIdle: "cdn/clip-straight-clip-pack3-pistol-idle-e0ce4eca-loop.glb", pRun: "cdn/clip-straight-clip-pack3-pistol-run-2393c378-loop.glb", pBack: "cdn/clip-straight-clip-pack3-pistol-walk-backward-0103193d.glb", pStrafe: "cdn/clip-straight-clip-pack3-pistol-strafe-0f2f2b68-loop.glb", pJump: "cdn/clip-straight-clip-pack3-pistol-jump-0b04fbbf-loop.glb",
  death: "cdn/clip-straight-clip-pack3-death-from-right-6cef0372.glb" };
const PISTOLS = new Set(["pm", "glock", "aps"]);
const PBASE = { idle: "pIdle", walk: "pRun", run: "pRun", walkBack: "pBack", runBack: "pBack", left: "pStrafe", right: "pStrafe", jump: "pJump" }; // pistol in hand: the pack's pistol takes stand in

const HAND_GUN = { attachment: { bone: "RightHand" }, feetPosition: { x: -0.056, y: 0.28, z: -0.094 }, rotation: { x: -0.615, y: -0.178, z: 0.2, w: -0.742 } }; // the same grip fps.js gives the player's rifle under the pack
function spBot(ctx, b, m, now) { // the bot's whole stance from the player's pack: idle, walk, run, strafes, backpedal, crouch, jump, fire, reload, hit
  if (b.state.tpose !== "hold") b.state.tpose = "hold"; // locomotion stands down, as it does for the player in a fight
  if (b.anim.crouch) b.anim.crouch = null;
  const v = b.velocity ?? { x: 0, z: 0 }, yr = (b.rotation?.yaw ?? 0) * Math.PI / 180;
  const fwd = -(v.x ?? 0) * Math.sin(yr) - (v.z ?? 0) * Math.cos(yr), side = (v.x ?? 0) * Math.cos(yr) - (v.z ?? 0) * Math.sin(yr), sp = Math.hypot(v.x ?? 0, v.z ?? 0);
  const cr = !!b.state.crouch, air = b.grounded === false && Math.abs(v.y ?? 0) > 1.5;
  const base = cr ? (sp < 0.4 ? "crouch" : fwd >= 0 || Math.abs(side) > Math.abs(fwd) ? "crouchWalk" : "crouchBack")
    : air ? "jump" : sp < 0.4 ? "idle" : Math.abs(side) > Math.abs(fwd) * 1.2 ? (side > 0 ? "right" : "left") : fwd >= 0 ? (sp > 3.2 ? "run" : "walk") : (sp > 3.2 ? "runBack" : "walkBack");
  { const key = (PISTOLS.has(b.state.weapon) && PBASE[base]) || base; if (key !== m.spBase) { m.spBase = key; b.anim.spBase = { clip: SP[key], loop: key === "jump" || key === "pJump" ? "once" : "loop", weight: 1, blendIn: 0.2, clampWhenFinished: key === "jump" || key === "pJump" }; } } // ПАК 3: a bot with a pistol stands and runs the pistol way
  const g = ctx.getObject(b.id + "/gun"); if (g && (g.attachment?.bone !== "RightHand" || m.gripW !== b.state.weapon)) { m.gripW = b.state.weapon; const G = handGrip(b.state.weapon); g.attachment = G.attachment; g.feetPosition = G.feetPosition; g.rotation = G.rotation; }
  if (b.bones && Object.keys(b.bones).length) b.bones = {}; // the old hand reach and chest twist fought the pack's own arms, as on the player
  const rel = !!m.reloadUntil && now < m.reloadUntil;
  if (rel !== !!m.spRel) { m.spRel = rel; b.anim.spReload = rel ? { clip: SP.reload, loop: "once", weight: 6, blendIn: 0.15, speed: 3.3 / (B.reloadMs / 1000), mask: { from: "Spine" } } : null; }
  const firing = !rel && now < (m.nextShot ?? 0) + 250, fc = cr ? SP.crouchFire : SP.fire;
  if ((firing ? fc : false) !== (m.spFire ?? false)) { m.spFire = firing ? fc : false; b.anim.spFire = firing ? { clip: fc, loop: "loop", weight: 4, blendIn: 0.05, mask: { from: "Spine" } } : null; }
  if (b.state.hitAt && b.state.hitAt !== m.spHitSeen) { m.spHitSeen = b.state.hitAt; b.anim.spHit = { clip: SP.hit, loop: "once", weight: 3, blendIn: 0.05, mask: { from: "Spine" } }; m.spHitUntil = now + 450; }
  if (m.spHitUntil && now >= m.spHitUntil) { m.spHitUntil = null; b.anim.spHit = null; }
}
function spOff(b, m) { for (const k of ["spBase", "spFire", "spReload", "spHit"]) b.anim[k] = null; m.spBase = null; m.spFire = false; m.spRel = false; if (b.state.tpose) b.state.tpose = null; }
export function update(ctx, dt) {
  B = mapOf(ctx)?.raid ? B_RAID : B0;
  const P = ctx.place.state, now = ctx.now();
  if (!ctx.place.players.length) { ctx.sleep(1); return; }
  if (!P._covers) P._covers = coverPoints(ctx);
  // seats, once a second
  if (now >= (mem._seatsAt ?? 0)) { mem._seatsAt = now + 1000;
  for (const team of ["blue", "red"]) {
    const want = P.seats?.[team] ?? 0, have = ctx.query({ tags: ["bot", team], center: { x: 0, y: 0, z: 0 }, radius: 500 });
    const used = new Set(have.map((b) => b.state.slot));
    for (let i = 0; have.length < want && i < 20; i++) if (!used.has(i)) { body(ctx, team, i); used.add(i); have.push({}); }
    if (have.length > want) for (const b of have.slice(want)) if (b.id) ctx.destroy(b.id);
  } }
  const all = ctx.query({ tags: ["bot"], center: { x: 0, y: 0, z: 0 }, radius: 500 });
  const live = P.phase === "live", M = modeOf(ctx), respawns = M.respawn !== false, crowd = all.length; // one census a tick, not two
  const roundChanged = ctx.self.state.round !== P.roundId;
  if (roundChanged) ctx.self.state.round = P.roundId;
  for (const b of all) {
    const m = (mem[b.id] ??= { mag: B.mag, plan: "advance" });
    if (roundChanged && P.roundId != null) { b.state.gg = 0; b.state.ggWin = null; respawnBot(ctx, b); continue; }
    const v = b.velocity;
    if (b.state.dead) { if (live && respawns && now >= (m.respawnAt ?? 0)) respawnBot(ctx, b); else move(ctx, b, m, 0, 0, dt); continue; }
    if (b.state.hp <= 0) {
      b.state.dead = true; b.state.deaths = (b.state.deaths ?? 0) + 1; b.state.killedBy = b.state.lastBy ?? null;
      spOff(b, m); knock(b); // limp, thrown along the killing shot
      if (P.mode !== "gungame") dropWeapon(ctx, b.feetPosition, b.state.weapon ?? "m4"); // ДРОП: his gun stays where he fell
      m.respawnAt = now + B.respawnMs; b.velocity = { x: 0, y: 0, z: 0 }; m.vSet = false; continue;
    }
    if (b.state.hitAt && b.state.hitAt !== m.seenHit) { m.seenHit = b.state.hitAt; m.hurtAt = now; if (b.state.hp < 45 && m.plan !== "cover") { m.plan = "cover"; m.goal = null; } }
    // eyes, a few times a second, staggered
    if (now >= (m.lookAt ?? 0)) {
      m.lookAt = now + (450 + ctx.random() * 200) * Math.max(1, crowd / 12); // her pick: eyes ~2x/s, was ~3x
      let best = null, bd = Infinity, vis = 0;
      for (const e of enemiesOf(ctx, b.state.team)) { const s = sees(ctx, b, e); if (s) { vis++; if (s.d < bd) { bd = s.d; best = e; } } }
      if (best && m.targetId !== best.id) m.spotAt = now;
      m.targetId = best?.id ?? null; m.vis = vis; m.dist = best ? bd : null;
      if (best) { m.lastSeen = { x: best.feetPosition.x, z: best.feetPosition.z }; m.lastSeenAt = now; }
      else if (m.hadTarget && m.lastSeen && P.mode !== "bomb") { m.goal = { ...m.lastSeen }; m.goalUntil = now + 6000; m.route = null; } // lost him: hunt the corner he vanished behind, like a player would
      m.hadTarget = !!best;
      if (live && M.teamSize <= 5 && P.mode !== "bomb" && now >= (m.askAt ?? now + 1000 * (b.state.slot + 1))) {
        const foes = enemiesOf(ctx, b.state.team).length, allies = all.filter((o) => o.state.team === b.state.team && !o.state.dead).length;
        ask(ctx, b, m, vis, bd === Infinity ? null : bd, allies, foes);
      }
      if (m.askAt == null) m.askAt = now + 1000 * (b.state.slot + 1);
    }
    const target = m.targetId ? (ctx.place.players.find((p) => p.id === m.targetId) ?? ctx.getObject(m.targetId)) : null;
    // where to stand
    if (!live || now < (P.freezeUntil ?? 0)) { move(ctx, b, m, 0, 0, dt); spBot(ctx, b, m, now); continue; }
    const bk = P.mode === "bomb" ? `${P.bomb?.state}|${P.bomb?.carrier}|${P.bomb?.at?.x}` : "";
    if (bk !== m.bk) { m.bk = bk; m.goal = null; }
    if (!m.goal || now > (m.goalUntil ?? 0)) { m.goal = P.mode === "bomb" ? bombGoal(ctx, b, m, P) ?? pickGoal(ctx, b, m, m.plan, target) : M.raid ? raidGoal(ctx, b, m, target, now) : pickGoal(ctx, b, m, m.plan, target); m.goalUntil = now + (M.raid && !target ? 6000 + ctx.random() * 8000 : 9000); m.route = null; }
    const me = b.feetPosition, gd = d2(me, m.goal);
    let vx = 0, vz = 0;
    const holding = !!target; // in a firefight a player stops to shoot and strafes between bursts, never walks while spraying
    if (gd > 0.7 && !holding) {
      if ((!m.route || now - m.route.at > 2500 || m.route.partial) && mem._pathTick !== now) {
        mem._pathTick = now; // one route a tick across the squad: no burst of path searches in a single tick
        const r = findPath(ctx, me, { x: m.goal.x, y: m.goal.y ?? me.y, z: m.goal.z });
        m.route = { pts: r.points ?? [], i: 0, at: now, partial: r.partial };
      }
      let p = m.route?.pts[m.route.i];
      while (p && d2(me, p) < 0.6 && m.route.i < m.route.pts.length - 1) p = m.route.pts[++m.route.i];
      p ??= m.goal;
      const dx = p.x - me.x, dz = p.z - me.z, l = Math.hypot(dx, dz) || 1, sp = B.speed * (target ? 0.75 : 1);
      vx = (dx / l) * sp; vz = (dz / l) * sp;
    }
    m.inCover = gd <= 1.2;
    if (target && !m.inCover) { // strafe: sidestep across his aim between bursts, dead still on the trigger (counter-strafe)
      if (now >= (m.strafeFlip ?? 0)) { m.strafeDir = ctx.random() < 0.5 ? -1 : 1; m.strafeFlip = now + 450 + ctx.random() * 700; }
      const shooting = m.burst > 0 && now >= (m.burstPause ?? 0);
      if (!shooting) { const tx = target.feetPosition.x - me.x, tz = target.feetPosition.z - me.z, l = Math.hypot(tx, tz) || 1; vx = (-tz / l) * B.strafe * m.strafeDir; vz = (tx / l) * B.strafe * m.strafeDir; } else { vx = 0; vz = 0; }
    }
    move(ctx, b, m, Math.round(vx * 20) / 20, Math.round(vz * 20) / 20, dt);
    // face the fight, else the walk
    const fx = target ? target.feetPosition.x - me.x : vx, fz = target ? target.feetPosition.z - me.z : vz;
    if (Math.hypot(fx, fz) > 0.01) face(b, m, (Math.atan2(-fx, -fz) * 180) / Math.PI);
    spBot(ctx, b, m, now);
    // crouch behind cover while not shooting or reloading
    const wantCrouch = m.inCover && (!target || m.reloadUntil > now); // behind cover he crouches to reload, peeks up to fight
    if (wantCrouch !== !!b.state.crouch) { b.state.crouch = wantCrouch; b.anim.crouch = wantCrouch ? { clip: "cdn/clip-straight-clip-crouch-idle-b73ee0b3-loop.glb", weight: 3 } : null; const g = ctx.getObject(b.id + "/gun"); if (g && !g.attachment) g.feetPosition = wantCrouch ? { x: GUN_AT.x, y: GUN_AT.y - 0.44, z: GUN_AT.z - 0.08 } : GUN_AT; } // the rifle sinks to chest height with the crouch
    // the trigger
    if (m.reloadUntil && now >= m.reloadUntil) { m.reloadUntil = 0; m.mag = B.mag; }
    if (!target || (b.state.blindUntil ?? 0) > now || m.reloadUntil || now - (m.spotAt ?? now) < B.reactionMs || now < (m.nextShot ?? 0)) continue;
    if (m.burst == null || m.burst <= 0) { if (now < (m.burstPause ?? 0)) continue; m.burst = B.burstMin + Math.floor(ctx.random() * (B.burstMax - B.burstMin + 1)); }
    m.burst--; m.mag--; m.nextShot = now + B.burstGapMs;
    if (m.burst <= 0) m.burstPause = now + B.pauseMinMs + ctx.random() * (B.pauseMaxMs - B.pauseMinMs);
    if (m.mag <= 0) { m.reloadUntil = now + B.reloadMs; m.burst = 0; }
    fire(ctx, b, m, target);
  }
}
const BOT_DMG = { pm: 0.75, glock: 0.75, mp5: 0.85, saiga: 1.4, sniper: 2.5 }; // her picks: a bot's hit by its gun
function fire(ctx, b, m, t) {
  const now = ctx.now(), me = b.feetPosition;
  const yaw = Math.atan2(t.feetPosition.x - me.x, t.feetPosition.z - me.z);
  const muzzle = { x: me.x + Math.sin(yaw) * 0.55, y: me.y + 1.4, z: me.z + Math.cos(yaw) * 0.55 };
  const aim = { x: t.feetPosition.x, y: t.feetPosition.y + (t.state.crouch ? 0.85 : 1.3), z: t.feetPosition.z };
  const d = Math.hypot(aim.x - muzzle.x, aim.y - muzzle.y, aim.z - muzzle.z);
  const moving = Math.hypot(b.velocity.x, b.velocity.z) > 1, tMoving = Math.hypot(t.velocity?.x ?? 0, t.velocity?.z ?? 0) > 2;
  const settle = Math.min(1, 0.55 + (now - (m.spotAt ?? now)) / 1500); // the first shots after spotting are looser, then he locks on
  let chance = B.acc * settle * Math.max(0.3, 1 - d / 180) * (moving ? 0.7 : 1) * (tMoving ? 0.85 : 1) * (t.state.crouch ? 0.85 : 1);
  const hitIt = ctx.random() < chance;
  let end = aim;
  if (!hitIt) { const s = 0.3 + ctx.random() * 0.8; end = { x: aim.x + (ctx.random() - 0.5) * s, y: aim.y + (ctx.random() - 0.3) * s, z: aim.z + (ctx.random() - 0.5) * s }; }
  const dx = end.x - muzzle.x, dy = end.y - muzzle.y, dz = end.z - muzzle.z, l = Math.hypot(dx, dy, dz), dir = { x: dx / l, y: dy / l, z: dz / l };
  ctx.emit("fx", { position: muzzle, script: MUZZLE, params: { dir } }, { audience: { nearby: muzzle, radius: 70 } });
  m.shots = (m.shots ?? 0) + 1;
  if (m.shots % 2) ctx.emit("fx", { position: muzzle, script: TRACER, params: { dir, life: Math.max(0.02, l / 420) } }, { audience: { nearby: muzzle, radius: 90 } });
  { // ЗВУК СКВОЗЬ СТЕНЫ (#14): a player behind a wall hears this rifle as a dull thump; asked 3× a second per bot
    const clip = GUN_SND[b.state.weapon] ?? GUN_SND.m4, pitch = 0.96 + ctx.random() * 0.08;
    if (!m.ears || now >= m.ears.until) { const walled = {}; for (const p of ctx.place.players ?? []) { const f = p.feetPosition; if (!f) continue; const to = { x: f.x - muzzle.x, y: f.y + 1.5 - muzzle.y, z: f.z - muzzle.z }, dd = Math.hypot(to.x, to.y, to.z); if (dd > 2 && dd < 350 && raycast(ctx, muzzle, { x: to.x / dd, y: to.y / dd, z: to.z / dd }, { distance: dd - 0.5, ignoreEntities: [b.id, p.id], physicsOnly: true, bodies: "static" })) walled[p.id] = 1; } m.ears = { until: now + 330, walled }; }
    for (const p of ctx.place.players ?? []) ctx.emit("playSound", m.ears.walled[p.id] ? { clip: MUFFLED, position: muzzle, volume: 0.75, pitch: pitch * 0.9, refDistance: 6, maxDistance: 210 } : { clip, position: muzzle, volume: 1, pitch, refDistance: 8, maxDistance: 350 }, { audience: { player: p.id } });
  }
  if (hitIt) {
    const head = ctx.random() < B.headChance, dmg = Math.round(B.dmg * (BOT_DMG[b.state.weapon] ?? 1) * (head ? 2.5 : 1)); t.state.hitDmg = Math.max(0, Math.round(hurt(t, dmg, head))); t.state.hitHead = head; t.state.hitAt = now; t.state.hitFrom = { x: me.x, z: me.z }; t.state.hitPow = pushOf(B.dmg);
    t.state.lastBy = { id: b.id, name: b.state.name, team: b.state.team, w: b.state.weapon ?? "m4" };
    if ((t.state.hp ?? 1) <= 0 && ctx.place.state.mode === "gungame") { const L = modeOf(ctx).ladder; b.state.gg = (b.state.gg ?? 0) + 1; if (b.state.gg >= L.length) { b.state.gg = L.length - 1; b.state.ggWin = now; } else { b.state.weapon = L[b.state.gg]; if (ctx.getObject(b.id + "/gun")) showWeapon(ctx, b.id, b.state.weapon); } } // ГОНКА
    ctx.emit("fx", { position: aim, script: STRIKE, params: { normal: { x: -dir.x, y: 0, z: -dir.z } } });
    ctx.emit("playSound", { clip: SND.flesh, position: aim, volume: 0.5 });
  } else {
    const hit = raycast(ctx, muzzle, dir, { distance: l + 25, ignoreEntities: [b.id] });
    if (hit && ctx.random() < 0.2) { const n = hit.normal ?? { x: 0, y: 1, z: 0 }; ctx.emit("fx", { position: hit.position, script: DUST, params: { normal: n } }); ctx.emit("decal", { position: hit.position, normal: n, texture: "cdn/decal-bullet-hole-concrete.png", size: 0.1, lifetime: (() => { const e = ctx.place.state?.roundEndsAt; return e ? Math.max(4, Math.min(240, (e - now) / 1000 + 6)) : 120; })() }); }
    if (t.tags?.includes("player")) ctx.emit("playSound", { clip: SND.whiz, position: end, volume: 0.6 }, { audience: { player: t.id } });
  }
}
