// ДВОЙНИК (creator 2026-12-05 «копию меня поставь рядом, и чтобы она повторяла мои действия один в один»)
// stands 1.6 m to the right of state.owner (a userId) and copies, every frame, his body model, facing,
// height (jumps, crouch), every animation channel, bone pose and hand reach, and the held gun.
// Her pick: 1.6 m to the right.
const SIDE = 1.6;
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
  const rx = 1 - 2 * (q.y * q.y + q.z * q.z), rz = 2 * (q.x * q.z - q.w * q.y); // his local +X in world
  const f = b.feetPosition;
  ctx.self.feetPosition = { x: f.x + rx * SIDE, y: f.y, z: f.z + rz * SIDE };
  ctx.self.rotation = q;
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
  // the gun in his hand
  if (!tg && !m.warned) { m.warned = 1; ctx.log("twin: no gun child", tid); }
  if (tg) {
    const gk = gun ? JSON.stringify([gun.model, gun.attachment, gun.feetPosition, gun.rotation, gun.visible, gun.scale]) : "none";
    if (m.gun !== gk) {
      m.gun = gk; ctx.log("twin gun", gun ? "has" : "none", gun?.attachment);
      if (!gun) tg.visible = false;
      else { tg.model = gun.model; tg.attachment = gun.attachment; tg.feetPosition = gun.feetPosition; tg.rotation = gun.rotation; tg.scale = gun.scale; tg.visible = gun.visible !== false; }
    }
  }
}
