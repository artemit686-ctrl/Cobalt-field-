// a companion bought: it comes out at once, the owner's pick switches to it (the platform keeps the purchase record itself)
export function onPurchase(ctx, buyer) {
  const k = String(ctx.purchase?.buyableId ?? "").replace(/^pet-/, "");
  buyer.state.pet = { k, size: buyer.state.pet?.size ?? 1 };
  buyer.state.compMenu = false;
  ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-happy-reward-chime-and-soft-sparkle.mp3", position: buyer.feetPosition, volume: 0.8 }, { audience: { player: buyer.id } });
}
