// НУСА: bosses (filled by its builder). export function tick(ctx) runs from places/cz-nusa-solo/sim.js
// Четыре босса (creator «по карте будут разбросаны 4 вида боссов, в каждого свои способности»): once per raid copy, when
// the first raider stands in it, one of each kind at its home (scripts/lib/data/nusa-bosses.yml spots); продвинутый рейд
// gives them more hp. Then, twice a second at most, the map's list ctx.place.state.nusaBosses = [{ kind, name, x, z, alive }],
// written only when it changed.
import B from "../lib/data/nusa-bosses.yml";
const KINDS = {
  golem:  { model: "scripts/gen/nusa-boss-golem.js",  behavior: "scripts/nusa/boss-golem.js" },
  matka:  { model: "scripts/gen/nusa-boss-matka.js",  behavior: "scripts/nusa/boss-matka.js" },
  exo:    { model: "scripts/gen/nusa-boss-exo.js",    behavior: "scripts/nusa/boss-exo.js", muzzle: [1.2, 1.85, -1.85] },
  strazh: { model: "scripts/gen/nusa-boss-strazh.js", behavior: "scripts/nusa/boss-strazh.js" },
};
export function spawnBosses(ctx, tier, persist) {
  const ids = {};
  for (const kind in KINDS) {
    const K = B[kind], S = B.spots[kind], D = KINDS[kind];
    const y = ctx.place.terrain?.heightAt?.(S.x, S.z) ?? 0, hp = Math.round(K.hp * (tier === "adv" ? B.advHp : 1));
    const spec = { tags: ["boss", "nusa-boss", "nusa-boss-" + kind], feetPosition: { x: S.x, y, z: S.z }, rotation: { yaw: Math.round(ctx.random() * 360) },
      primitive: { kind: "scripted", script: D.model }, material: { pbr: true }, physics: { body: "kinematic", collider: "auto" },
      behavior: D.behavior, state: { kind, name: K.name, hp, max: hp, home: { x: S.x, z: S.z } } };
    if (D.muzzle) spec.children = [{ tags: ["exo-muzzle"], feetPosition: { x: D.muzzle[0], y: D.muzzle[1], z: D.muzzle[2] } }];
    ids[kind] = ctx.spawn(spec);
  }
  return ids;
}
let at = 0, last = "";
export function tick(ctx) {
  const s = ctx.place.state, players = (ctx.place.players ?? []).filter((p) => (p.feetPosition?.y ?? 0) > -150); // surface bosses never reach the underground
  if (!s.nusaBossIds) {
    const r = players.find((p) => p.state?.raid?.at); if (!r) return;
    s.nusaBossIds = spawnBosses(ctx, r.state.raid.tier);
  }
  const now = ctx.now(); if (now < at) return; at = now + 500;
  const list = [];
  for (const kind in s.nusaBossIds) { const o = ctx.getObject(s.nusaBossIds[kind]), f = o?.feetPosition;
    list.push({ kind, name: B[kind].name, x: Math.round(f?.x ?? B.spots[kind].x), z: Math.round(f?.z ?? B.spots[kind].z), alive: !!o && !o.state?.dead && (o.state?.hp ?? 1) > 0 }); }
  const key = JSON.stringify(list); if (key !== last) { last = key; s.nusaBosses = list; }
}
