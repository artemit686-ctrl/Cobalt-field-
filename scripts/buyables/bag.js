// РЮКЗАК ЗА СПОЙНЫ (creator 2026-12-07 «добавь донат, покупка места в рюкзаке: +1к, +5к, +10к, +20к»): the slots come from player.state.purchases in scripts/lib/royale.js bagBuy();
// this hook is only the moment at the buyer's feet.
export function onPurchase(ctx, buyer) {
  const n = { "bag-1k": 1000, "bag-5k": 5000, "bag-10k": 10000, "bag-20k": 20000 }[ctx.purchase?.buyableId] ?? 0;
  ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-rare-loot-reveal-deep-metallic-hit-rising-crystal-chime-v2.mp3", volume: 0.8 }, { audience: { player: buyer.id } });
  ctx.emit("damageNumber", { position: { x: buyer.feetPosition.x, y: buyer.feetPosition.y + 2.2, z: buyer.feetPosition.z }, text: `РЮКЗАК +${n.toLocaleString("ru-RU")}`, color: "#ffd27a", size: 1.6, lifetime: 3 }, { audience: { player: buyer.id } });
}
