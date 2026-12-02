// ВЫБРОС: the raid copy's sim schedules it in place.state.blow; each player's own machine judges cover (fps.js)
import B from "./data/blowout.yml";
import R from "./data/royale.yml";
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
export function blowTick(ctx, forcedOnly = false) { // forcedOnly: a map with no blowout of its own runs one only when the admin starts it
  const now = ctx.now(), P = ctx.place, raiders = (P.players ?? []).filter((p) => p.state?.raid?.at);
  if (!raiders.length) { if (P.state.blow) { delete P.state.blow; for (const o of ctx.query({ tags: ["anomaly"], radius: 2000, center: { x: 0, y: 0, z: 0 } })) ctx.destroy(o.id); } return; } // the copy empties: the next raid gets its own blowout
  let b = P.state.blow;
  if (!b && forcedOnly) return;
  if (!b) { const t = now + (B.startMin + ctx.random() * (B.startMax - B.startMin)) * 1000; b = P.state.blow = { warn: t, hit: t + B.warnSec * 1000, end: t + (B.warnSec + B.hitSec) * 1000, ph: "idle" }; return; }
  const ph = phaseOf(b, now), all = { audience: { place: P.id } };
  if (ph !== b.ph) {
    if (ph === "warn") { ctx.emit("playSound", { clip: SIREN, volume: 0.9 }, all); ctx.emit("playSound", { clip: VOICE, volume: 1 }, all); ctx.emit("playSound", { clip: RUMBLE, volume: 0.6 }, all); }
    if (ph === "hit") { ctx.emit("playSound", { clip: WAVE, volume: 1 }, all); ctx.emit("screenFlash", { color: "#ff3a1a", duration: 0.9, intensity: 0.8 }, all); ctx.emit("screenShake", { intensity: 0.9, duration: 1.2 }, all); }
    if (ph === "fade") { ctx.emit("playSound", { clip: CLEAR, volume: 0.7 }, all); leaveAnomalies(ctx, b.hits ?? []); }
    P.state.blow = { ...b, ph };
  }
  if (ph === "hit" && now >= (b.nextBolt ?? 0)) { // a red strike somewhere near a raider
    const p = raiders[Math.floor(ctx.random() * raiders.length)], a = ctx.random() * 6.283, d = 18 + ctx.random() * 45;
    const at = { x: p.feetPosition.x + Math.cos(a) * d, y: (P.terrain?.heightAt?.(p.feetPosition.x + Math.cos(a) * d, p.feetPosition.z + Math.sin(a) * d) ?? p.feetPosition.y), z: p.feetPosition.z + Math.sin(a) * d };
    ctx.emit("fx", { position: at, script: BOLT }, all);
    ctx.emit("playSound", { clip: THUNDER, position: at, volume: 1, pitch: 0.85 + ctx.random() * 0.3, maxDistance: 220 }, all);
    ctx.emit("screenFlash", { color: "#ff5a3a", duration: 0.25, intensity: 0.35 }, { audience: { nearby: at, radius: 90 } });
    const [lo, hi] = B.strikeEvery; P.state.blow = { ...P.state.blow, hits: [...(P.state.blow.hits ?? []), { x: Math.round(at.x * 10) / 10, y: Math.round(at.y * 10) / 10, z: Math.round(at.z * 10) / 10 }].slice(-24), nextBolt: now + (lo + ctx.random() * (hi - lo)) * 1000 };
  }
}

// АНОМАЛИИ: where the lightning struck, a few spots keep glowing; searched like a crate, one may hold an artifact (royale.js roll "anomaly")
const GLOW = `fx
pop core n=1 at=point() size=.9 sz=$size*flick(1.3,.25) col=hdr(1.4,2.6,3.2) a=.8 r=sprite(soft-disc,add)
pop motes rate=14 on=sphere(.9) life=1..2 v=up(.3..0.8)+curl(.6) size=.04..0.09 acc=curl(.8)+buoy(.2) col=hdr(1.2,2.8,3.4)>hdr(.4,1.2,2) a=0>.2:1>.8:.6>0 r=sprite(ember,add)
pop arc rate=flick(.6,.5)*6 on=sphere(.6) life=.08..0.16 size=.2..0.5 col=hdr(3,3.6,4.5) a=1>0 r=sprite(spark,add,velocity,.05)
pop glow n=1 at=point().c(.6) r=light(<.45,.8,1>,fire()*6+5,9)`;
function leaveAnomalies(ctx, hits) {
  const n = Math.min(hits.length, R.anomaly?.count ?? 3), pool = [...hits];
  for (let i = 0; i < n; i++) {
    const h = pool.splice(Math.floor(ctx.random() * pool.length), 1)[0];
    ctx.spawn({ tags: ["mr-loot", "anomaly"], feetPosition: { x: h.x, y: h.y + 0.6, z: h.z }, physics: "none", fx: { script: GLOW },
      audio: { clip: "cdn/moodboard-realistic-gritty/sfx-anomaly-electric-hum-crackle-eerie-loop.mp3", gain: 0.5, loop: true, spatial: true, maxDistance: 30 },
      state: { kind: "anomaly", name: "АНОМАЛИЯ" } });
  }
}
