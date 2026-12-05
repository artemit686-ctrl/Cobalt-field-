// ДВОЙНИК (creator 2026-12-05 «копию меня поставь рядом, и чтобы она повторяла мои действия один в один»)
// stands 2.2 m in front of state.owner, facing him, (a userId) and copies, every frame, his body model, facing,
// height (jumps, crouch), every animation channel, bone pose and hand reach, and the held gun.
// Her pick: 1.6 m to the right.
const SIDE = 2.2; // her pick: 2.2 m ahead of him
const sub = (o, from, to) => JSON.parse(JSON.stringify(o ?? {}).split(from).join(to));

export function update(ctx) {
  const s = ctx.self.state, m = ctx.self.session;
  const p = ctx.place.players.find((q) => q.userId === s.owner) ?? null;
  if (!p) { if (ctx.self.visible !== false) ctx.self.visible = false; return; }
  if (ctx.self.visible === false) ctx.self.visible = true;
  const b = ctx.getObject(p.id); if (!b) return;
  const pid = b.id, tid = ctx.self.id, gun = ctx.getObject(pid + "/gun"), tg = ctx.getObject(tid + "/gun");
  // place: beside him, his facing
  const q = b.worldRotation ?? { x: 0, y: 0, z: 0, w: 1 };
  // creator 2026-12-05 «перестань смотреть на меня спиной»: it stands in front of him, facing him, like a mirror
  const fx = -2 * (q.x * q.z + q.w * q.y), fz = -(1 - 2 * (q.x * q.x + q.y * q.y)); // his forward in world
  const f = b.feetPosition;
  ctx.self.feetPosition = { x: f.x + fx * SIDE, y: f.y, z: f.z + fz * SIDE };
  ctx.self.rotation = { x: -q.z, y: q.w, z: q.x, w: -q.y }; // his facing turned 180°
  // body model
  const mk = JSON.stringify(b.model);
  if (m.model !== mk) { m.model = mk; ctx.self.model = b.model; }
  // animation channels, re-sent only when his change
  const anim = b.anim ?? {}, ak = JSON.stringify(anim);
  if (m.anim !== ak) {
    const old = m.animObj ?? {};
    for (const k of Object.keys(old)) if (!(k in anim) || anim[k] == null) ctx.self.anim[k] = null;
    for (const k of Object.keys(anim)) if (JSON.stringify(anim[k]) !== JSON.stringify(old[k])) ctx.self.anim[k] = anim[k];
    m.anim = ak; m.animObj = JSON.parse(ak);
  }
  // bones: his pose; reach targets pointing at him or his gun point at the twin and its gun
  const bk = JSON.stringify(b.bones ?? {});
  if (m.bones !== bk) { m.bones = bk; ctx.self.bones = sub(b.bones, pid, tid); }
  // the gun: his own machine writes it onto creator-twin/gun (scripts/fps.js), where the true one is known
}
