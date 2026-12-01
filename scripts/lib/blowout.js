// ВЫБРОС: the raid copy's sim schedules it in place.state.blow; each player's own machine judges cover (fps.js)
import B from "./data/blowout.yml";
export { B as BLOW };
const SIREN = "cdn/moodboard-realistic-gritty/sfx-soviet-air-raid-siren-wailing-distant-echo.mp3";
const RUMBLE = "cdn/moodboard-realistic-gritty/sfx-deep-earth-rumble-psychic-emission-building-low-drone.mp3";
const WAVE = "cdn/moodboard-realistic-gritty/sfx-massive-energy-blast-shockwave-boom-with-crackling.mp3";
const THUNDER = "cdn/moodboard-realistic-gritty/sfx-close-lightning-strike-thunder-crack.mp3";
const CLEAR = "cdn/moodboard-realistic-gritty/sfx-radio-static-all-clear-beep.mp3";
const VOICE = "/cdn/voice-gruff-russian-male-military-commander-on-a-crackling-radio-saying-" + encodeURIComponent("Внимание! Приближается выброс! Всем в укрытие!") + ".mp3";
const BOLT = `fx
pop bolt burst=14 on=line(70,0,1,0).c(35) life=.12..0.3 size=.6..1.6 col=hdr(5,.9,.6) a=1>0 sz=$size*(1>.3) r=sprite(soft-disc,add)
pop spark burst=30 on=disc(2) life=.4..0.9 v=up(4..9)+sdir()*3 size=.05..0.12 acc=grav() col=hdr(4,1.2,.5) a=1>0 r=sprite(ember,add,velocity,.03)
pop glow burst=1 life=.35 a=1>0 r=light(<1,.25,.15>,600,140)`;
export function phaseOf(b, now) {
  if (!b) return null;
  if (now < b.warn) return "idle";
  if (now < b.hit) return "warn";
  if (now < b.end) return "hit";
  if (now < b.end + B.fadeSec * 1000) return "fade";
  return "done";
}
export function blowTick(ctx) {
  const now = ctx.now(), P = ctx.place, raiders = (P.players ?? []).filter((p) => p.state?.raid?.at);
  if (!raiders.length) return;
  let b = P.state.blow;
  if (!b) { const t = now + (B.startMin + ctx.random() * (B.startMax - B.startMin)) * 1000; b = P.state.blow = { warn: t, hit: t + B.warnSec * 1000, end: t + (B.warnSec + B.hitSec) * 1000, ph: "idle" }; return; }
  const ph = phaseOf(b, now), all = { audience: { place: P.id } };
  if (ph !== b.ph) {
    if (ph === "warn") { ctx.emit("playSound", { clip: SIREN, volume: 0.9 }, all); ctx.emit("playSound", { clip: VOICE, volume: 1 }, all); ctx.emit("playSound", { clip: RUMBLE, volume: 0.6 }, all); }
    if (ph === "hit") { ctx.emit("playSound", { clip: WAVE, volume: 1 }, all); ctx.emit("screenFlash", { color: "#ff3a1a", duration: 0.9, intensity: 0.8 }, all); ctx.emit("screenShake", { intensity: 0.9, duration: 1.2 }, all); }
    if (ph === "fade") ctx.emit("playSound", { clip: CLEAR, volume: 0.7 }, all);
    P.state.blow = { ...b, ph };
  }
  if (ph === "hit" && now >= (b.nextBolt ?? 0)) { // a red strike somewhere near a raider
    const p = raiders[Math.floor(ctx.random() * raiders.length)], a = ctx.random() * 6.283, d = 18 + ctx.random() * 45;
    const at = { x: p.feetPosition.x + Math.cos(a) * d, y: (P.terrain?.heightAt?.(p.feetPosition.x + Math.cos(a) * d, p.feetPosition.z + Math.sin(a) * d) ?? p.feetPosition.y), z: p.feetPosition.z + Math.sin(a) * d };
    ctx.emit("fx", { position: at, script: BOLT }, all);
    ctx.emit("playSound", { clip: THUNDER, position: at, volume: 1, pitch: 0.85 + ctx.random() * 0.3, maxDistance: 220 }, all);
    ctx.emit("screenFlash", { color: "#ff5a3a", duration: 0.25, intensity: 0.35 }, { audience: { nearby: at, radius: 90 } });
    const [lo, hi] = B.strikeEvery; P.state.blow = { ...P.state.blow, nextBolt: now + (lo + ctx.random() * (hi - lo)) * 1000 };
  }
}
