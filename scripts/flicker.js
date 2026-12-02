// a dying lamp: holds, stutters off/on in bursts, then holds again (creator 2026-12-02: «мигает и трещит»)
export function update(ctx) {
  const s = ctx.self.session, L = ctx.self.light;
  if (!L) return;
  s.base ??= L.intensity || 6;
  if (Date.now() < (ctx.place.state?.adminDark ?? 0)) { if (L.intensity !== 0) ctx.self.light = { ...L, intensity: 0 }; ctx.sleep(1); return; } // БЛЭКАУТ (admin)
  s.n ??= 0;
  if (s.n <= 0) { // a calm stretch, then a fit of 3–8 stutters
    ctx.self.light = { ...L, intensity: s.base };
    s.n = 3 + Math.floor(ctx.random() * 6);
    ctx.sleep(1.5 + ctx.random() * 4);
    return;
  }
  s.n--;
  const off = ctx.random() < 0.55;
  ctx.self.light = { ...L, intensity: off ? s.base * 0.04 : s.base * (0.5 + ctx.random() * 0.6) };
  if (!off && ctx.random() < 0.5) ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-fluorescent-tube-electric-zap-crackle-short.mp3", position: ctx.self.feetPosition, volume: 0.45, pitch: 0.9 + ctx.random() * 0.2, maxDistance: 18 });
  ctx.sleep(0.04 + ctx.random() * 0.16);
}
