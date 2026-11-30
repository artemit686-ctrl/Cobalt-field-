// ТЕЛО БОЙЦА (creator 2026-11-30): the heavy CT agent everywhere you fight (range, every match);
// CONFLICT ZONE (bunker + raid) and the metro keep the spetsnaz in the gas mask
export const SPETSNAZ = "cdn/model-humanoid-spetsnaz-soldier-gas-mask-helmet-tactical-vest.glb";
export const HEAVY = "/cdn/model-humanoid-heavy-ct-agent-green-armor-zxiesuwz.glb";
const KEEP = new Set(["lobby", "royale-hub", "royale-solo"]);
export const bodyFor = (ctx) => KEEP.has(String(ctx.place.mintedFrom ?? ctx.place.id ?? "")) ? SPETSNAZ : HEAVY;
