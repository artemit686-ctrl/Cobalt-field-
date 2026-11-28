// The soldier you are: the rifle on your eye (hip, red-dot ADS, recoil spring, sway, bob, reload dip),
// hitscan from the eye, health, regen, death and a respawn inside a second at your team's safe ground.
import { getInputRay, raycast } from "builtin/physics";
import C from "./lib/data/combat.yml";
import { MUZZLE, TRACER, DUST, STRIKE, SND } from "./lib/fx.js";
const HIP = { x: 0.19, y: -0.2, depth: 0.42 }, ADS = { x: 0, y: -0.115, depth: 0.3 };
const g = (ctx) => (ctx.self.session.fps ??= { kick: 0, kickV: 0, swayX: 0, swayY: 0, pullX: 0, pullY: 0, ads: 0, adsOn: false, rel: 0 });
const lerp = (a, b, t) => a + (b - a) * t;

function spawnPoint(ctx, team) {
  const b = C.spawns[team] ?? C.spawns.blue, x = b.x + (ctx.random() - 0.5) * 10, z = b.z + (ctx.random() - 0.5) * 4;
  return { x, y: (ctx.place.terrain.heightAt(x, z) ?? 0) + 0.3, z };
}
function respawn(ctx) {
  const s = ctx.self.state, m = g(ctx);
  ctx.self.feetPosition = spawnPoint(ctx, s.team);
  ctx.self.velocity = { x: 0, y: 0, z: 0 };
  s.hp = C.hp; s.dead = false; s.mag = C.mag; s.reserve = C.reserve; s.reloading = false; s.crouch = false;
  m.reloadUntil = 0; m.respawnAt = 0;
  ctx.self.vignette = 0;
}
export function onSpawn(ctx) {
  const s = ctx.self.state;
  s.hp ??= C.hp; s.mag ??= C.mag; s.reserve ??= C.reserve; s.deaths ??= 0;
  s.turnTo = "camera";
}
function startReload(ctx) {
  const s = ctx.self.state, m = g(ctx);
  if (s.reloading || s.mag >= C.mag || s.reserve <= 0 || s.dead) return;
  s.reloading = true; m.reloadUntil = ctx.now() + C.reloadMs;
  ctx.emit("playSound", { clip: SND.reload, position: ctx.self.feetPosition, volume: 0.8 });
}
export function onInput(ctx, input) {
  const s = ctx.self.state, m = g(ctx), a = input.axes, now = ctx.now(), P = ctx.place.state;
  const yaw = Math.atan2(a.aimYawSin ?? 0, a.aimYawCos ?? 1), pitch = (a.aimPitchN ?? 0) * 1.2;
  if (m.lastYaw != null) { const dy = Math.atan2(Math.sin(yaw - m.lastYaw), Math.cos(yaw - m.lastYaw)); m.pullX = Math.max(-0.05, Math.min(0.05, m.pullX + dy * 0.9)); m.pullY = Math.max(-0.04, Math.min(0.04, m.pullY - (pitch - m.lastPitch) * 0.7)); }
  m.lastYaw = yaw; m.lastPitch = pitch;
  if (s.dead) return;
  const touch = a.touchActive === 1;
  // the first press starts the fight; between matches too
  if ((P.phase ?? "waiting") === "waiting" || P.phase === "over") { if (input.pressed.fire) s.ready = now; return; }
  if (touch) { if (input.pressed.aim) m.adsOn = !m.adsOn; } else m.adsOn = !!input.held.aim;
  if (s.reloading) m.adsOn = false;
  if (!!s.ads !== m.adsOn) s.ads = m.adsOn;
  if (input.pressed.crouch) s.crouch = !s.crouch;
  if (input.pressed.jump && s.crouch) s.crouch = false;
  if (input.pressed.reload) startReload(ctx);
  if (P.phase !== "live") return;
  if (!input.held.fire || s.reloading || now < (m.nextShotAt ?? 0)) return;
  if (s.mag <= 0) {
    if (input.pressed.fire) { ctx.emit("playSound", { clip: SND.dry, position: ctx.self.feetPosition, volume: 0.6 }, { audience: { player: ctx.self.id } }); startReload(ctx); }
    return;
  }
  m.nextShotAt = now + C.rateMs;
  s.mag -= 1;
  m.kickV += m.ads > 0.5 ? 5 : 9;
  m.climb = (m.climb ?? 0) + (m.ads > 0.5 ? 0.006 : 0.011);
  m.climbX = (m.climbX ?? 0) + (ctx.random() - 0.5) * 0.008;
  const ray = getInputRay(ctx, input);
  if (!ray) return;
  const v = ctx.self.velocity, moving = Math.hypot(v.x, v.z) > 1;
  const spreadDeg = m.ads > 0.5 ? C.spreadAds : C.spreadHip + (moving ? C.spreadMove : 0);
  const sp = (spreadDeg * Math.PI) / 180, r1 = (ctx.random() - 0.5) * 2 * sp, r2 = (ctx.random() - 0.5) * 2 * sp;
  const d0 = ray.direction, up = Math.abs(d0.y) < 0.95 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  const rx = { x: d0.y * up.z - d0.z * up.y, y: d0.z * up.x - d0.x * up.z, z: d0.x * up.y - d0.y * up.x };
  const rl = Math.hypot(rx.x, rx.y, rx.z) || 1; rx.x /= rl; rx.y /= rl; rx.z /= rl;
  const uy = { x: rx.y * d0.z - rx.z * d0.y, y: rx.z * d0.x - rx.x * d0.z, z: rx.x * d0.y - rx.y * d0.x };
  let dir = { x: d0.x + rx.x * r1 + uy.x * r2, y: d0.y + rx.y * r1 + uy.y * r2, z: d0.z + rx.z * r1 + uy.z * r2 };
  const dl = Math.hypot(dir.x, dir.y, dir.z); dir = { x: dir.x / dl, y: dir.y / dl, z: dir.z / dl };
  const ign = [ctx.self.id]; if (m.gunId) ign.push(m.gunId);
  const hit = raycast(ctx, ray.origin, dir, { distance: C.range, ignoreEntities: ign });
  const end = hit ? hit.position : { x: ray.origin.x + dir.x * C.range, y: ray.origin.y + dir.y * C.range, z: ray.origin.z + dir.z * C.range };
  const mz = m.gunId ? ctx.getObjectSocket(m.gunId, "muzzle") : null;
  const from = mz?.position ?? { x: ray.origin.x + dir.x * 0.6, y: ray.origin.y - 0.15, z: ray.origin.z + dir.z * 0.6 };
  if (m.gunId) ctx.emit("fx", { position: from, attachTo: m.gunId, script: MUZZLE, params: { dir } }, { audience: { player: ctx.self.id } });
  const far = { x: ctx.self.feetPosition.x + dir.x * 0.7, y: ctx.self.feetPosition.y + 1.45, z: ctx.self.feetPosition.z + dir.z * 0.7 };
  ctx.emit("fx", { position: far, script: MUZZLE, params: { dir } }, { audience: { nearby: far, radius: 150 } });
  const dist = Math.hypot(end.x - from.x, end.y - from.y, end.z - from.z);
  ctx.emit("fx", { position: from, script: TRACER, params: { dir, life: Math.max(0.02, dist / 420) } });
  ctx.emit("cameraPunch", { direction: { x: 0, y: 0.3, z: -1 }, intensity: m.ads > 0.5 ? 0.12 : 0.22 }, { audience: { player: ctx.self.id } });
  ctx.emit("playSound", { clip: SND.shot, position: ray.origin, volume: 0.9, pitch: 0.95 + ctx.random() * 0.1, maxDistance: 300 });
  if (s.mag === 0) startReload(ctx);
  if (!hit) return;
  const t = hit.id ? ctx.getObject(hit.id) : null;
  const soldier = t && (t.tags?.includes("bot") || t.tags?.includes("player")) && !t.state.dead;
  if (soldier) {
    const rel = hit.position.y - t.feetPosition.y;
    if (t.state.crouch && rel > 1.25) { ctx.emit("fx", { position: hit.position, script: DUST, params: { normal: hit.normal ?? { x: 0, y: 1, z: 0 } } }); return; }
    if (t.state.team === s.team) return; // no friendly fire
    const head = rel > 1.5, dmg = head ? C.headDmg : C.dmg;
    const kill = (t.state.hp ?? 100) - dmg <= 0;
    t.state.hp -= dmg;
    t.state.hitAt = now;
    t.state.hitFrom = { x: ctx.self.feetPosition.x, z: ctx.self.feetPosition.z };
    t.state.lastBy = { id: ctx.self.id, name: ctx.self.displayName ?? "Игрок", team: s.team, head };
    s.hm = now; if (kill) { s.km = now; s.kills = (s.kills ?? 0) + 1; }
    ctx.emit("fx", { position: hit.position, script: STRIKE, params: { normal: { x: -dir.x, y: -dir.y, z: -dir.z } } });
    ctx.emit("squash", { target: t.id, axis: "y", intensity: 0.06, duration: 0.12 });
    ctx.emit("playSound", { clip: SND.tick, position: ray.origin, volume: kill ? 0.9 : 0.55, pitch: head || kill ? 1.25 : 1 }, { audience: { player: ctx.self.id } });
    ctx.emit("playSound", { clip: SND.flesh, position: hit.position, volume: 0.6 });
    ctx.emit("hitstop", { duration: kill ? 0.05 : 0.02 }, { audience: { player: ctx.self.id } });
  } else {
    const n = hit.normal ?? { x: 0, y: 1, z: 0 };
    ctx.emit("decal", { position: hit.position, normal: n, texture: "cdn/decal-bullet-hole-concrete.png", size: 0.11, lifetime: 30 });
    ctx.emit("fx", { position: hit.position, script: DUST, params: { normal: n } });
    ctx.emit("playSound", { clip: SND.impact, position: hit.position, volume: 0.45, pitch: 0.9 + ctx.random() * 0.2 });
  }
}
export function update(ctx, dt) {
  const s = ctx.self.state, m = g(ctx), now = ctx.now(), P = ctx.place.state;
  if (!ctx.self.isLocal) return;
  // the viewmodel, mine alone
  if (!m.gunId || !ctx.getObject(m.gunId)) {
    m.gunId = ctx.spawn({ audience: "local", scope: "session", interpolation: null, castShadow: false, feetPosition: { attach: "camera", ...HIP, fov: 52 },
      primitive: { kind: "scripted", script: "scripts/gen/rifle.js", params: { hands: true }, sockets: { muzzle: [0, 0.04, -0.67] } } });
    s.gunId = m.gunId;
  }
  // team placement and round resets
  if (s.team && m.placedTeam !== s.team) { m.placedTeam = s.team; respawn(ctx); }
  if (P.roundId != null && m.round !== P.roundId) { m.round = P.roundId; if (s.team) respawn(ctx); }
  // death and the quick way back
  if (!s.dead && (s.hp ?? C.hp) <= 0) {
    s.dead = true; s.deaths = (s.deaths ?? 0) + 1; s.killedBy = s.lastBy ?? null; s.ads = false; s.reloading = false;
    m.respawnAt = now + C.respawnMs; m.adsOn = false;
    ctx.emit("screenShake", { intensity: 0.4, duration: 0.25 }, { audience: { player: ctx.self.id } });
  }
  if (s.dead) {
    ctx.self.velocity = { x: 0, y: ctx.self.velocity.y + ctx.place.gravity.y * dt, z: 0 };
    ctx.self.vignette = 0.55;
    if (now >= m.respawnAt) respawn(ctx);
    return;
  }
  // reload, regen
  if (s.reloading && now >= m.reloadUntil) { const need = C.mag - s.mag, take = Math.min(need, s.reserve); s.mag += take; s.reserve -= take; s.reloading = false; }
  if (s.hp < C.hp && now - (s.hitAt ?? 0) > C.regenDelayMs && now - (m.regenAt ?? 0) > 250) { m.regenAt = now; s.hp = Math.min(C.hp, s.hp + C.regenPerSec / 4); }
  // hurt: a pulse that rises as you bleed
  const hurt = Math.max(0, (70 - s.hp) / 70) * 0.32 + (now - (s.hitAt ?? -1e9) < 220 ? 0.14 : 0);
  if (Math.abs((m.vig ?? 0) - hurt) > 0.01) { m.vig = hurt; ctx.self.vignette = hurt; }
  // the gun's pose
  const gun = ctx.getObject(m.gunId); if (!gun) return;
  m.ads += ((m.adsOn ? 1 : 0) - m.ads) * Math.min(1, dt * 14);
  m.kickV += (-200 * m.kick - 15 * m.kickV) * dt; m.kick += m.kickV * dt;
  m.pullX *= Math.max(0, 1 - dt * 6); m.pullY *= Math.max(0, 1 - dt * 6);
  m.swayX += (m.pullX - m.swayX) * Math.min(1, dt * 14); m.swayY += (m.pullY - m.swayY) * Math.min(1, dt * 14);
  m.rel += ((s.reloading ? 1 : 0) - m.rel) * Math.min(1, dt * 9);
  const v = ctx.self.velocity, w = Math.min(1, Math.hypot(v.x, v.z) / 5) * (1 - m.ads * 0.85), t = now / 1000;
  const bobX = Math.sin(t * 9) * 0.012 * w, bobY = Math.abs(Math.cos(t * 9)) * 0.01 * w;
  const sw = 1 - m.ads * 0.8;
  gun.feetPosition = { attach: "camera", x: lerp(HIP.x, ADS.x, m.ads) + (m.swayX + bobX) * sw, y: lerp(HIP.y, ADS.y, m.ads) + (m.swayY + bobY) * sw + m.kick * 0.08 - m.rel * 0.12, depth: lerp(HIP.depth, ADS.depth, m.ads) - m.kick * 0.25, fov: lerp(52, 40, m.ads) };
  gun.rotation = { yaw: -m.swayX * 140 * sw, pitch: m.kick * 30 + m.swayY * 140 * sw - m.rel * 25, roll: -m.swayX * 70 * sw + m.rel * 35 };
}
