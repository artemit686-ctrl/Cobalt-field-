// ЛОББИ: the metro train (creator's ask, 2026-11-29): it rolls in from one tunnel, stands at the platform,
// leaves into the other, then comes back the other way. Her numbers: hidden 25 s, in 7 s, standing 12 s, out 7 s.
import { animate } from "builtin/tween";
export const cadence = "250ms";
const FAR = 85, HIDE = 25, IN = 7, STAND = 12, OUT = 7;
const SND = {
  arrive: "cdn/moodboard-realistic-gritty/sfx-subway-train-arriving-brakes-squeal-and-hiss-of-air.mp3",
  chime: "cdn/moodboard-realistic-gritty/sfx-metro-door-closing-two-tone-chime.mp3",
  depart: "cdn/moodboard-realistic-gritty/sfx-subway-train-departing-electric-motor-whine-accelerating.mp3",
};
export function tick(ctx) {
  const tr = ctx.place.objects.train;
  if (!tr) return;
  const s = ctx.place.state, now = ctx.now();
  if (!s.train) s.train = { phase: "hidden", dir: 1, until: now + 5000 };
  const t = s.train;
  if (now < t.until) return;
  const from = -FAR * t.dir, to = FAR * t.dir, at = { x: 0, y: 1, z: 7.6 };
  if (t.phase === "hidden") {
    tr.feetPosition = { x: from, y: -0.85, z: 7.6 };
    animate(ctx, tr, { "feetPosition.x": 0 }, { duration: IN, easing: "easeOutCubic" });
    ctx.emit("playSound", { clip: SND.arrive, position: at, volume: 0.9, maxDistance: 80 });
    s.train = { ...t, phase: "in", until: now + IN * 1000 };
  } else if (t.phase === "in") {
    ctx.emit("screenShake", { intensity: 0.08, duration: 0.4 }, { audience: { nearby: at, radius: 14 } });
    s.train = { ...t, phase: "stand", until: now + STAND * 1000 };
  } else if (t.phase === "stand") {
    ctx.emit("playSound", { clip: SND.chime, position: at, volume: 0.8, maxDistance: 60 });
    ctx.emit("playSound", { clip: SND.depart, position: at, volume: 0.9, maxDistance: 80 });
    animate(ctx, tr, { "feetPosition.x": to }, { duration: OUT, easing: "easeInCubic" });
    s.train = { ...t, phase: "out", until: now + OUT * 1000 };
  } else {
    s.train = { phase: "hidden", dir: -t.dir, until: now + HIDE * 1000 }; // next time from the other tunnel
  }
}
