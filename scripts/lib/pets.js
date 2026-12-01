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
const seesPet = (me, p) => p.id === me.id || !(p.state?.team && me.state?.team && p.state.team !== me.state.team);
export function petsTick(ctx, dt, mem) {
  const me = ctx.self, live = (mem.compPets ??= {}), seen = new Set();
  for (const p of ctx.place.players ?? []) {
    const want = p.state?.pet, k = want?.k;
    if (!k || !PETS[k] || !p.state?.purchases?.[petBuyable(k)] && !p.isEditor || !p.feetPosition || !seesPet(me, p) || p.state?.dead) continue;
    const sz = Math.min(SIZE_MAX, Math.max(SIZE_MIN, want.size ?? 1)), f = p.feetPosition;
    let L = live[p.id];
    if (L && (L.k !== k || L.sz !== sz || !ctx.getObject(L.id))) { ctx.destroy(L.id); L = null; }
    if (!L) {
      const side = 0.9 + sz * 0.4, start = { x: f.x + side, y: f.y, z: f.z + side };
      const id = ctx.spawn(`pet-${p.id.replace(/[^\w]/g, "")}`, { audience: "local", scope: "session", tags: ["pet"], feetPosition: start, scale: sz, physics: "none", castShadow: true,
        primitive: { kind: "scripted", script: "scripts/gen/pet.js", params: { kind: k } } });
      L = live[p.id] = { id, k, sz, x: start.x, y: start.y, z: start.z, yaw: 0, gait: null };
    }
    seen.add(p.id);
    const o = ctx.getObject(L.id); if (!o) continue;
    const dx = f.x - L.x, dz = f.z - L.z, d = Math.hypot(dx, dz), keep = 0.7 + (LEN[k] ?? 0.4) * sz * 0.9; // a lion at 2× keeps clear of your camera
    let v = 0;
    if (d > 25) { L.x = f.x + keep; L.z = f.z; } // left far behind (a train, a door): it catches up at once
    else if (d > keep) { v = Math.min(9, (d - keep) * 3 + 0.6); const st = Math.min(d - keep, v * dt); L.x += dx / d * st; L.z += dz / d * st; L.yaw = Math.atan2(-dx, -dz) * 180 / Math.PI; }
    else { const tx = (f.x - L.x), tz = (f.z - L.z); if (Math.hypot(tx, tz) > 0.05) L.yaw = Math.atan2(-tx, -tz) * 180 / Math.PI; }
    L.y += (f.y - L.y) * Math.min(1, dt * 8);
    o.feetPosition = { x: L.x, y: L.y, z: L.z }; o.rotation = { yaw: L.yaw };
    const g = v > 0.3 ? "walk" : "idle";
    if (g !== L.gait) { L.gait = g; o.anim.gait = { clip: g === "walk" ? WALK : IDLE, loop: "loop", weight: 1, blendIn: 0.2 }; }
    if (g === "walk") { const rate = Math.max(0.6, v / (sz * SPEED[k] * 1.2)); if (Math.abs((L.rate ?? 1) - rate) > 0.15) { L.rate = rate; o.anim.gait = { ...o.anim.gait, speed: rate }; } }
  }
  for (const [pid, L] of Object.entries(live)) if (!seen.has(pid)) { ctx.destroy(L.id); delete live[pid]; }
}
