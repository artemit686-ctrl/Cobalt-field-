// КОМПАНЬОНЫ (creator 2026-12-01 «компаньон будет всегда бегать за своим хозяином… никак не влияет на геймплей… видны только хозяину и товарищам»):
// each machine draws its own copy (audience local) of every companion it may see: yours and your teammates'; an enemy's machine never makes one.
// No collider, no state that any fight reads: pure company.
export const PETS = {
  puppy:  { name: "Щенок",   icon: "🐶", price: 100 },
  kitten: { name: "Котёнок", icon: "🐱", price: 100 },
  tiger:  { name: "Тигр",    icon: "🐯", price: 250 },
  lion:   { name: "Лев",     icon: "🦁", price: 250 },
  bear:   { name: "Медведь", icon: "🐻", price: 300 },
}; // prices in spoins: her picks
export const petBuyable = (k) => `pet-${k}`;
export const SIZE_MIN = 0.5, SIZE_MAX = 2;
const LEN = { puppy: .34, kitten: .26, tiger: 1.45, lion: 1.5, bear: 1.3 }; // body lengths, as scripts/gen/pet.js builds them
const SPEED = { puppy: 1, kitten: 1, tiger: 1.6, lion: 1.6, bear: 1.5 }; // gait clip rate per metre a second
const WALK = { duration: 0.5, tracks: {
  fl: { pitch: [[0, 28], [0.25, -28], [0.5, 28]] }, br: { pitch: [[0, 28], [0.25, -28], [0.5, 28]] },
  fr: { pitch: [[0, -28], [0.25, 28], [0.5, -28]] }, bl: { pitch: [[0, -28], [0.25, 28], [0.5, -28]] },
  body: { roll: [[0, 2], [0.25, -2], [0.5, 2]] }, head: { pitch: [[0, 3], [0.25, -3], [0.5, 3]] },
  tail: { yaw: [[0, 18], [0.25, -18], [0.5, 18]] },
} };
const IDLE = { duration: 2.4, tracks: { tail: { yaw: [[0, 12], [0.6, -12], [1.2, 12], [1.8, -12], [2.4, 12]] }, head: { yaw: [[0, 0], [1.2, 10], [2.4, 0]] }, body: { pitch: [[0, 0], [1.2, 1.2], [2.4, 0]] } } };
// ── АФК-ИГРЫ (creator 2026-12-01 «когда игрок стоит АФК долго… бегают вокруг хозяина… к каждому свои подходящие анимации») ──
// After AFK_MS of the owner standing still, the companion plays: laps round its owner, then one of its own tricks, then another.
// A clip bends the bones; the code adds what bones cannot (dropping to the floor, a jump's arc, a roll, a spin).
const AFK_MS = 8000; // her pick: eight seconds of stillness
export const LEG = { puppy: .13, kitten: .11, tiger: .52, lion: .56, bear: .42 };
const k2 = (d, tr) => ({ duration: d, tracks: tr });
const ease = (d, v) => [[0, 0], [d * 0.2, v], [d * 0.8, v], [d, 0]]; // in, hold, out
const wag = (d, a, n) => Array.from({ length: n * 2 + 1 }, (_, i) => [d * i / (n * 2), i % 2 ? -a : a]);
export const CLIP = { // + pitch lifts the nose (or swings a paw forward); each pose checked side by side on the platform (2026-12-01)
  sit:    (d) => k2(d, { body: { pitch: ease(d, 26) }, bl: { pitch: ease(d, 30) }, br: { pitch: ease(d, 30) }, fl: { pitch: ease(d, -26) }, fr: { pitch: ease(d, -26) }, head: { pitch: ease(d, -14) }, tail: { yaw: wag(d, 20, 6) } }),
  lie:    (d) => k2(d, { fl: { pitch: ease(d, 80) }, fr: { pitch: ease(d, 80) }, bl: { pitch: ease(d, 80) }, br: { pitch: ease(d, 80) }, head: { pitch: ease(d, 4), yaw: [[0, 0], [d * 0.4, 15], [d * 0.7, -10], [d, 0]] }, tail: { yaw: wag(d, 10, 2) } }),
  bow:    (d) => k2(d, { body: { pitch: ease(d, -20) }, fl: { pitch: ease(d, 60) }, fr: { pitch: ease(d, 60) }, bl: { pitch: ease(d, 20) }, br: { pitch: ease(d, 20) }, head: { pitch: ease(d, 30) }, tail: { yaw: wag(d, 35, 10) } }),
  stretch:(d) => k2(d, { body: { pitch: ease(d, -14) }, fl: { pitch: ease(d, 72) }, fr: { pitch: ease(d, 72) }, bl: { pitch: ease(d, 14) }, br: { pitch: ease(d, 14) }, head: { pitch: [[0, 0], [d * 0.3, 30], [d * 0.6, 30], [d, 0]] } }),
  roar:   (d) => k2(d, { body: { pitch: ease(d, 8) }, head: { pitch: [[0, 0], [d * 0.25, 40], [d * 0.5, 45], [d * 0.6, 38], [d * 0.8, 40], [d, 0]], yaw: [[0, 0], [d * 0.5, 8], [d, 0]] }, fl: { pitch: ease(d, -8) }, fr: { pitch: ease(d, -8) }, bl: { pitch: ease(d, -8) }, br: { pitch: ease(d, -8) }, tail: { yaw: wag(d, 25, 3) } }),
  groom:  (d) => k2(d, { body: { pitch: ease(d, 26) }, bl: { pitch: ease(d, 30) }, br: { pitch: ease(d, 30) }, fr: { pitch: ease(d, -26) },
                         fl: { pitch: [[0, 0], [d * 0.15, 95], [d * 0.3, 75], [d * 0.45, 98], [d * 0.6, 75], [d * 0.75, 95], [d, 0]], yaw: ease(d, -15) }, head: { pitch: [[0, 0], [d * 0.2, -30], [d * 0.4, -20], [d * 0.6, -32], [d * 0.8, -20], [d, 0]], yaw: ease(d, 15) }, tail: { yaw: wag(d, 15, 3) } }),
  stand:  (d) => k2(d, { body: { pitch: ease(d, 60) }, bl: { pitch: ease(d, -60) }, br: { pitch: ease(d, -60) }, fl: { pitch: [[0, 0], [d * 0.2, -30], [d * 0.4, -60], [d * 0.6, -30], [d * 0.8, -60], [d, 0]] }, fr: { pitch: [[0, 0], [d * 0.2, -60], [d * 0.4, -30], [d * 0.6, -60], [d * 0.8, -30], [d, 0]] }, head: { pitch: ease(d, -45), yaw: [[0, 0], [d * 0.4, 20], [d * 0.7, -20], [d, 0]] } }),
  shake:  (d) => k2(d, { body: { roll: wag(d, 22, 7) }, head: { roll: wag(d, 30, 7), yaw: wag(d, 15, 7) }, tail: { yaw: wag(d, 30, 7) } }),
  scratch:(d) => k2(d, { body: { pitch: ease(d, 26), roll: ease(d, -8) }, bl: { pitch: ease(d, 30) }, fl: { pitch: ease(d, -26) }, fr: { pitch: ease(d, -26) },
                         br: { pitch: [[0, 0], [d * 0.15, 55], ...Array.from({ length: 10 }, (_, i) => [d * (0.2 + i * 0.06), i % 2 ? 85 : 55]), [d, 0]], roll: ease(d, -20) }, head: { roll: ease(d, 25), pitch: ease(d, -15) } }),
  kick:   (d) => k2(d, { fl: { pitch: wag(d, 50, 6) }, fr: { pitch: wag(d, -50, 6) }, bl: { pitch: wag(d, -50, 6) }, br: { pitch: wag(d, 50, 6) }, head: { yaw: wag(d, 20, 3) }, tail: { yaw: wag(d, 30, 6) } }),
  crouch: (d) => k2(d, { body: { pitch: ease(d, -6) }, fl: { pitch: ease(d, 40) }, fr: { pitch: ease(d, 40) }, bl: { pitch: ease(d, -35) }, br: { pitch: ease(d, -35) }, head: { pitch: ease(d, 6) }, tail: { yaw: wag(d, 25, 8) } }),
};
// each beast's tricks: [act, seconds, weight]; acts the code animates: circle (laps), spin (chases its tail), jump, roll, pounce
const TRICKS = {
  puppy:  [["circle", 5, 3], ["spin", 1.8, 2], ["bow", 2.2, 2], ["jump", 0.9, 2], ["roll", 2.4, 1.5], ["sit", 3.5, 1], ["shake", 1.2, 1], ["lie", 4, 1]],
  kitten: [["circle", 4, 2], ["groom", 4, 3], ["stretch", 2.6, 2], ["pounce", 1.6, 2], ["sit", 4, 1.5], ["lie", 4.5, 1.5], ["roll", 2.2, 1]],
  tiger:  [["circle", 6, 3], ["roar", 2.6, 2], ["stretch", 3, 2], ["pounce", 1.8, 2], ["lie", 5, 2], ["roll", 2.8, 1], ["groom", 3.5, 1]],
  lion:   [["circle", 6, 2.5], ["roar", 3, 3], ["shake", 1.5, 2], ["lie", 5.5, 2.5], ["stretch", 3, 1.5], ["sit", 4, 1]],
  bear:   [["circle", 5, 2], ["stand", 3.4, 3], ["roar", 2.6, 1.5], ["sit", 4, 2], ["scratch", 3.2, 2], ["roll", 3, 1.5], ["lie", 5, 1.5]],
};
const VOICE = { puppy: "cdn/moodboard-realistic-gritty/sfx-small-puppy-happy-yip-bark.mp3", kitten: "cdn/moodboard-realistic-gritty/sfx-small-kitten-soft-meow.mp3",
  tiger: "cdn/moodboard-realistic-gritty/sfx-tiger-short-rumbling-roar.mp3", lion: "cdn/moodboard-realistic-gritty/sfx-lion-short-deep-roar.mp3", bear: "cdn/moodboard-realistic-gritty/sfx-bear-low-grunting-growl.mp3" };
// РЫК С ЭФФЕКТАМИ (creator 2026-12-01 «он будет рычать с эффектами»): a cone of hot breath and ripples out of the mouth, a ring of dust off the floor
const ROAR_FX = `fx
pop wave burst=3 life=.45..0.9 v=%dir|0,0,-1*(3.5*%s|1) size=.25*%s|1 col=<1,.95,.85> a=.35>0 sz=$size*(1>5) r=sprite(soft-disc,add)
pop breath burst=26..34 life=.5..0.9 v=%dir|0,0,-1*(2.2..3.4)*%s|1+cone(28)*(.4..1)*%s|1 size=.08..0.16 acc=drag(2.4)+buoy(.4) col=<.92,.9,.86> a=0>.35:.4>.6:.2>0 sz=$size*%s|1*(.6>2.6) rot=spin(.4) r=sprite(smoke-puff,alpha)
pop dust burst=30 on=arc(.5*%s|1,6.283,.15) life=.7..1.3 v=radial(1.6..2.6)*%s|1+up(.2..0.5) size=.12..0.24 acc=drag(1.8)+buoy(.2) col=<.55,.5,.45> a=0>.3:.35>.7:.15>0 sz=$size*%s|1*(.7>2.2) rot=spin(.2) r=sprite(smoke-puff,alpha)`;
const VOICED = { roar: 1, bow: 1, jump: 0.5, stand: 1, pounce: 0.6, sit: 0.3, groom: 0.2 };
function pickTrick(ctx, k, last) {
  const T = TRICKS[k].filter((t) => t[0] !== last), sum = T.reduce((a, t) => a + t[2], 0); let r = ctx.random() * sum;
  for (const t of T) if ((r -= t[2]) <= 0) return t; return T[0];
}
// one AFK tick: moves L, returns { gait } for the caller or a clip already set
function play(ctx, dt, L, o, f, keep, now) {
  const A = L.act, k = L.k, sz = L.sz, leg = LEG[k] * sz;
  if (!A || now >= A.until) {
    const [name, secs] = pickTrick(ctx, k, A?.name);
    const a0 = Math.atan2(L.x - f.x, L.z - f.z);
    L.act = { name, t0: now, until: now + secs * 1000, secs, a0, dir: ctx.random() < 0.5 ? 1 : -1, yaw0: L.yaw, x0: L.x, z0: L.z };
    if (CLIP[name]) o.anim.gait = { clip: CLIP[name](secs), loop: "loop", weight: 1, blendIn: 0.25 };
    else o.anim.gait = { clip: name === "roll" ? CLIP.kick(secs) : name === "pounce" ? CLIP.crouch(secs) : WALK, loop: "loop", weight: 1, blendIn: 0.2, speed: name === "circle" || name === "spin" ? 1.6 : 1 };
    L.gait = "act"; L.rate = null;
    if (name === "roar") { const r = L.yaw * Math.PI / 180, fwd = LEN[k] * sz * 0.75, dir = { x: -Math.sin(r), y: 0.35, z: -Math.cos(r) };
      L.roarAt = now + secs * 250; L.roarDir = dir; L.roarAtPos = { x: L.x - Math.sin(r) * fwd, y: L.y + leg * 1.55, z: L.z - Math.cos(r) * fwd }; }
    if (name === "roar" || ctx.random() < (VOICED[name] ?? 0)) ctx.emit("playSound", { clip: VOICE[k], position: { x: L.x, y: L.y + leg, z: L.z }, volume: k === "puppy" || k === "kitten" ? 0.45 : 0.6, pitch: 0.9 + ctx.random() * 0.2, maxDistance: 25 }, { audience: { player: ctx.self.id } });
    return;
  }
  const t = (now - A.t0) / 1000, u = Math.min(1, t / A.secs), sm = (x) => x * x * (3 - 2 * x);
  if (L.roarAt && now >= L.roarAt) { L.roarAt = null; const pos = L.roarAtPos, me = ctx.self.feetPosition, near = me && Math.hypot(me.x - pos.x, me.z - pos.z) < 8;
    ctx.emit("fx", { position: pos, script: ROAR_FX, params: { dir: L.roarDir, s: sz * (k === "tiger" || k === "lion" ? 1 : 0.5) } }, { audience: { player: ctx.self.id } });
    ctx.emit("fx", { position: { x: L.x, y: L.y + 0.05, z: L.z }, script: ROAR_FX.split("\n").filter((l) => !l.startsWith("pop wave") && !l.startsWith("pop breath")).join("\n"), params: { s: sz } }, { audience: { player: ctx.self.id } });
    if (near && (k === "tiger" || k === "lion" || k === "bear")) ctx.emit("screenShake", { intensity: 0.12 * sz, duration: 0.45 }, { audience: { player: ctx.self.id } }); }
  let dy = 0, roll = 0, yaw = L.yaw;
  switch (A.name) {
    case "circle": { // laps round the owner at a trot
      const R = keep * 1.4, a = A.a0 + A.dir * t * (2.6 / Math.max(0.6, R)) * Math.min(1, t * 1.5);
      const tx = f.x + Math.sin(a) * R, tz = f.z + Math.cos(a) * R, mx = tx - L.x, mz = tz - L.z;
      L.x += mx * Math.min(1, dt * 6); L.z += mz * Math.min(1, dt * 6);
      if (Math.hypot(mx, mz) > 0.01) yaw = Math.atan2(-mx, -mz) * 180 / Math.PI;
      dy = Math.abs(Math.sin(t * 9)) * leg * 0.08; break;
    }
    case "spin": yaw = A.yaw0 + A.dir * 720 * sm(u); break; // chasing its own tail
    case "jump": dy = Math.sin(Math.PI * u) * leg * 2.2; roll = A.dir * Math.sin(Math.PI * u) * 8; break;
    case "pounce": { // crouch, wiggle, leap forward, land
      const lp = u < 0.55 ? 0 : (u - 0.55) / 0.45; dy = u < 0.55 ? -leg * 0.25 : Math.sin(Math.PI * lp) * leg * 1.6 - leg * 0.25 * (1 - lp);
      if (u >= 0.55) { const fw = (LEN[k] * sz) * 1.2 * dt / (A.secs * 0.45), r = A.yaw0 * Math.PI / 180; L.x -= Math.sin(r) * fw; L.z -= Math.cos(r) * fw; } yaw = A.yaw0; break;
    }
    case "roll": { // drops onto its back and over, legs kicking
      const r = u < 0.15 ? 0 : u > 0.85 ? 1 : (u - 0.15) / 0.7; roll = A.dir * 360 * sm(r); dy = -leg * 0.75 * Math.sin(Math.PI * Math.min(1, u * 1.15)); yaw = A.yaw0; break;
    }
    case "lie": dy = -leg * 0.85 * Math.min(1, u * 5, (1 - u) * 5); yaw = A.yaw0; break;
    case "sit": case "groom": case "scratch": dy = -leg * 0.15 * Math.min(1, u * 5, (1 - u) * 5); yaw = A.yaw0; break;
    case "stand": dy = leg * 0.25 * Math.min(1, u * 5, (1 - u) * 5); yaw = A.yaw0; break;
    default: yaw = A.yaw0;
  }
  L.yaw = yaw;
  o.feetPosition = { x: L.x, y: L.y + dy, z: L.z }; o.rotation = roll ? { yaw, pitch: 0, roll } : { yaw };
}
const seesPet = (me, p) => p.id === me.id || !(p.state?.team && me.state?.team && p.state.team !== me.state.team);
export function petsTick(ctx, dt, mem) {
  const me = ctx.self, live = (mem.compPets ??= {}), seen = new Set();
  for (const p of ctx.place.players ?? []) {
    const want = p.state?.pet, k = want?.k;
    if (!k || !PETS[k] || !p.state?.purchases?.[petBuyable(k)] && !p.isEditor || !p.feetPosition || !seesPet(me, p) || p.state?.dead) continue;
    const sz = Math.min(SIZE_MAX, Math.max(SIZE_MIN, want.size ?? 1)), f = p.feetPosition;
    let L = live[p.id];
    if (L && (L.k !== k || L.sz !== sz)) { if (ctx.getObject(L.id)) ctx.destroy(L.id); L = null; }
    else if (L && !ctx.getObject(L.id) && ++L.miss > 60) L = null; // gone for 2 s (a reload, a crossing): make it again; a fresh spawn still arriving is waited for, not thrashed
    if (!L) {
      const side = 0.9 + sz * 0.4, start = { x: f.x + side, y: f.y, z: f.z + side };
      const id = ctx.spawn(`pet-${p.id.replace(/[^\w]/g, "")}`, { audience: "local", scope: "session", tags: ["pet"], feetPosition: start, scale: sz, physics: "none", castShadow: true,
        primitive: { kind: "scripted", script: "scripts/gen/pet.js", params: { kind: k } } });
      L = live[p.id] = { id, k, sz, miss: 0, x: start.x, y: start.y, z: start.z, yaw: 0, gait: null };
    }
    seen.add(p.id);
    const o = ctx.getObject(L.id); if (!o) continue; L.miss = 0;
    const dx = f.x - L.x, dz = f.z - L.z, d = Math.hypot(dx, dz), keep = 0.7 + (LEN[k] ?? 0.4) * sz * 0.9; // a lion at 2× keeps clear of your camera
    const now = ctx.now();
    if (!L.still || Math.hypot(f.x - L.still.x, f.z - L.still.z) > 0.2) { L.still = { x: f.x, z: f.z, at: now }; if (L.act) { L.act = null; L.gait = null; } }
    L.y += (f.y - L.y) * Math.min(1, dt * 8);
    if (now - L.still.at > AFK_MS && d < 25) { play(ctx, dt, L, o, f, keep, now); continue; }
    let v = 0;
    if (d > 25) { L.x = f.x + keep; L.z = f.z; } // left far behind (a train, a door): it catches up at once
    else if (d > keep) { v = Math.min(9, (d - keep) * 3 + 0.6); const st = Math.min(d - keep, v * dt); L.x += dx / d * st; L.z += dz / d * st; L.yaw = Math.atan2(-dx, -dz) * 180 / Math.PI; }
    else { const tx = (f.x - L.x), tz = (f.z - L.z); if (Math.hypot(tx, tz) > 0.05) L.yaw = Math.atan2(-tx, -tz) * 180 / Math.PI; }
    o.feetPosition = { x: L.x, y: L.y, z: L.z }; o.rotation = { yaw: L.yaw };
    const g = v > 0.3 ? "walk" : "idle";
    if (g !== L.gait) { L.gait = g; o.anim.gait = { clip: g === "walk" ? WALK : IDLE, loop: "loop", weight: 1, blendIn: 0.2 }; }
    if (g === "walk") { const rate = Math.max(0.6, v / (sz * SPEED[k] * 1.2)); if (Math.abs((L.rate ?? 1) - rate) > 0.15) { L.rate = rate; o.anim.gait = { ...o.anim.gait, speed: rate }; } }
  }
  for (const [pid, L] of Object.entries(live)) if (!seen.has(pid)) { if (ctx.getObject(L.id)) ctx.destroy(L.id); delete live[pid]; }
}
