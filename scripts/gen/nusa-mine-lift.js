// НУСА: the cage's call panel (creator 2026-12-07 «в продвинутом режиме… вход в подземелье: спускается вниз»).
// One behavior for every panel; state.lift names its row in scripts/lib/data/nusa-dungeon.yml lifts (down, up, up2).
// The button rings here with the presser's id: a living raider rides; СПУСК takes an advanced raider only.
// state.text / state.btn are what the panel reads (set per copy by scripts/nusa/dungeon.js once the raid's tier is known).
import D from "../lib/data/nusa-dungeon.yml";
const SND = "cdn/moodboard-realistic-gritty/sfx-mine-cage-lift-clanking-chains-descent.mp3";
const BUZZ = "cdn/moodboard-realistic-gritty/sfx-industrial-panel-denied-buzzer.mp3";
export const ears = { "ui:go": (ctx, e) => press(ctx, e?.by) };
function press(ctx, by) {
  const L = D.lifts?.[ctx.self.state.lift]; if (!L || !by) return;
  const p = (ctx.place.players ?? []).find((q) => q.id === by) ?? ctx.getObject(by); if (!p) return;
  const r = p.state?.raid; const at = ctx.self.feetPosition;
  if (!r?.at || p.state.dead) return;
  if (L.adv && r.tier !== "adv") { ctx.emit("playSound", { clip: BUZZ, position: at, volume: 0.7, maxDistance: 20 }, { audience: { player: by } });
    ctx.emit("damageNumber", { position: { x: at.x, y: at.y + 0.6, z: at.z }, text: L.closed ?? "ЗАКРЫТО", color: "#ff5a3c", size: 1.3, lifetime: 2 }, { audience: { player: by } }); return; }
  if ((ctx.self.session.busy ??= {})[by] > ctx.now()) return;
  ctx.self.session.busy[by] = ctx.now() + (D.liftSec ?? 2.2) * 1000 + 800;
  ctx.emit("screenFlash", { color: "#000000", duration: (D.liftSec ?? 2.2) + 0.6, intensity: 1 }, { audience: { player: by } });
  ctx.emit("screenShake", { intensity: 0.12, duration: D.liftSec ?? 2.2 }, { audience: { player: by } });
  ctx.emit("playSound", { clip: SND, position: at, volume: 0.9, maxDistance: 40 }, { audience: { player: by } });
  ctx.after(Math.max(0.4, (D.liftSec ?? 2.2) * 0.5), "arrive", { by, lift: ctx.self.state.lift });
}
export function arrive(ctx, a) {
  const L = D.lifts?.[a?.lift], p = (ctx.place.players ?? []).find((q) => q.id === a?.by) ?? ctx.getObject(a?.by); if (!L || !p) return;
  const t = L.to, y = t.y === "surface" ? (ctx.place.terrain?.heightAt?.(t.x, t.z) ?? 0) + 0.3 : t.y + 0.3;
  p.velocity = { x: 0, y: 0, z: 0 }; p.feetPosition = { x: t.x, y, z: t.z };
  if (p.camera && L.yaw != null) p.camera.rotation = { ...(p.camera.rotation ?? {}), yaw: L.yaw };
  ctx.emit("playSound", { clip: SND, position: { x: t.x, y, z: t.z }, volume: 0.6, pitch: 0.85, maxDistance: 30 }, { audience: { player: a.by } });
}
