// a door to another world: a walker who meets the glass crosses to state.link
export function onTriggerEnter(ctx, other) {
  if (!other?.id || !String(other.id).startsWith("player")) return;
  ctx.cross(other, ctx.self.state.link);
}
export function onCross(ctx) {
  ctx.emit("playSound", { clip: "cdn/moodboard-scifi-neon/sfx-portal-whoosh-warp.mp3", position: ctx.self.worldFeetPosition ?? ctx.self.feetPosition, volume: 0.7 });
}
