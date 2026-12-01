// A round or a blade landing on the РОБОТ-СКОРПИОН (scripts/scorpion.js): sparks off armour, a clang, the number,
// and the hp stepped in place (two shooters at once both count). The glowing sting is its weak point: ×2.
import R from "./data/royale.yml";
const S = R.scorpion ?? {};
const SPARK = `fx
pop spark burst=10..16 life=.15..0.35 v=<%normal|0,1,0>*(3..6)+sdir()*(2..4) size=.02..0.04 acc=grav()*.5 col=hdr(6,3.6,1.2) a=1>0 r=sprite(ember,add,velocity,.03)
pop flash burst=1 life=.06 size=.35 col=hdr(4,3,1.5) a=1>0 r=sprite(soft-disc,add)`;
const WEAK = `fx
pop goo burst=12..18 life=.4..0.7 v=<%normal|0,1,0>*(2..4)+sdir()*1.5 size=.08..0.16 acc=grav() col=hdr(.5,3,.7) a=1>0 r=sprite(soft-disc,add)`;
const CLANG = "cdn/moodboard-realistic-gritty/sfx-bullet-hit-thick-armor-plate-metal-ricochet.mp3";
export function bossHit(ctx, t, pos, dir, dmg, weak) {
  if (!t || t.state?.dead || (t.state?.hp ?? 1) <= 0) return 0;
  const d = Math.max(1, Math.round(dmg * (weak ? 2 : 1)));
  t.state.hp -= d; t.state.hitAt = ctx.now();
  t.state.lastBy = { id: ctx.self.id, name: ctx.self.displayName ?? "боец" };
  const normal = { x: -dir.x, y: -dir.y, z: -dir.z };
  ctx.emit("fx", { position: pos, script: weak ? WEAK : SPARK, params: { normal } });
  ctx.emit("playSound", { clip: CLANG, position: pos, volume: 0.55, pitch: weak ? 1.25 : 0.9 + ctx.random() * 0.2, maxDistance: 80 });
  ctx.emit("damageNumber", { position: { x: pos.x, y: pos.y + 0.3, z: pos.z }, value: d, color: weak ? "#7dff8a" : "#ffd27a", crit: weak }, { audience: { player: ctx.self.id } });
  ctx.emit("flash", { target: t.id, color: weak ? "#60ff70" : "#ffffff", duration: 0.06 }, { audience: { player: ctx.self.id } });
  return d;
}
export const isBoss = (t) => !!t?.tags?.includes?.("boss");
export const WEAK_Y = S.weakY ?? 3.2;
