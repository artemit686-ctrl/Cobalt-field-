// Footsteps that change by surface (creator's idea #14: «снег хрустит, металл звенит, слышно врага за стеной").
// Every walking body (players and bots) plays a spatial step everyone near hears, through walls too.
// Crouch-walking is silent: that is the counterplay. One raycast per step, nothing per frame when still.
import { raycast } from "builtin/physics";

const DIR = "cdn/moodboard-realistic-gritty/sfx-footstep-";
const CLIP = {
  snow: DIR + "snow-crunch.mp3", metal: DIR + "metal-clang.mp3", wood: DIR + "wood-plank.mp3",
  gravel: DIR + "gravel.mp3", sand: DIR + "sand.mp3", grass: DIR + "grass.mp3",
  concrete: DIR + "concrete.mp3", tile: DIR + "tile.mp3", mud: DIR + "mud-squelch.mp3",
};
// what a struck thing is made of, read off its id/tags (first match wins: a train's bench is still a train)
const BY_NAME = [
  ["metal", ["train", "container", "cont-", "wagon", "crane", "metal", "drum", "barrel", "van", "catwalk"]],
  ["wood", ["izba", "barn", "church", "plank", "door", "bench", "crate", "haystack"]],
  ["tile", ["tile", "platform", "station", "lobby", "metro", "kiosk"]],
];
// terrain material id → surface; a place can rename (main/range "grass" is painted desert sand)
const BY_MAT = { snow: "snow", ballast: "gravel", gravel: "gravel", sand: "sand", grass: "grass", mud: "mud", dirt: "mud", earth: "sand", paving: "tile", rock: "concrete" };
const PLACE_MAT = { main: { grass: "sand" }, range: { grass: "sand" } };
const PLACE_DEFAULT = { depo: "snow", lobby: "tile" };
const STEP = { walk: 0.5, run: 0.33 }, MIN_SPEED = 1.2;

function baseOf(place) { return String(place ?? "").replace(/-solo$/, "").replace(/^arena-/, ""); }

function surface(ctx, f) {
  const base = baseOf(ctx.place.id ?? ctx.self.place);
  const hit = raycast(ctx, { x: f.x, y: f.y + 0.4, z: f.z }, { x: 0, y: -1, z: 0 }, { distance: 1.2, physicsOnly: true });
  if (hit && hit.id) {
    let name = String(hit.id).toLowerCase();
    const o = ctx.getObject(hit.id);
    if (o && o.tags) name += " " + o.tags.join(" ").toLowerCase();
    for (const [kind, keys] of BY_NAME) for (const k of keys) if (name.includes(k)) return kind;
  }
  const mat = ctx.place.terrain?.materialAt?.(f.x, f.z);
  if (mat != null) { const m = String(mat); return PLACE_MAT[base]?.[m] ?? BY_MAT[m] ?? PLACE_DEFAULT[base] ?? "concrete"; }
  return PLACE_DEFAULT[base] ?? "concrete";
}

export function update(ctx, dt) {
  const b = ctx.self, s = b.state ?? {}, ss = b.session;
  const isPlayer = (b.tags ?? []).includes("player");
  if (s.dead || s.crouch || Date.now() < (s.adminQuiet ?? 0) || s.adminQuiet === true || (isPlayer && s.menu !== false) || !b.grounded) { ss.stepT = 0; return; }
  const v = b.velocity; if (!v) return;
  const speed = Math.hypot(v.x, v.z);
  if (speed < MIN_SPEED) { ss.stepT = 0; return; }
  const run = !!s.sprint || speed > 6.6; // walk is 5.2 m/s, sprint 8.4 (player.yml)
  ss.stepT = (ss.stepT ?? 0) + dt;
  const every = run ? STEP.run : STEP.walk;
  if (ss.stepT < every) return;
  ss.stepT = 0;
  const f = b.feetPosition, kind = surface(ctx, f);
  if (ss.lastKind !== kind) { ss.lastKind = kind; ctx.log("footstep", b.id, kind, run ? "run" : "walk"); }
  ctx.emit("playSound", {
    clip: CLIP[kind] ?? CLIP.concrete, position: { x: f.x, y: f.y + 0.05, z: f.z },
    volume: (run ? 0.6 : 0.35) * (0.85 + ctx.random() * 0.3), pitch: 0.9 + ctx.random() * 0.2,
    refDistance: 2, maxDistance: run ? 22 : 14,
  });
}
