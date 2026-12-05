// ТЕЛО БОЙЦА (creator 2026-11-30): the heavy CT agent everywhere you fight (range, every match);
// CONFLICT ZONE (bunker + raid) and the metro keep the spetsnaz in the gas mask
// БЛОЧНЫЙ СПЕЦНАЗ (creator 2026-12-05 «модель неплохая, заменяй его вместо спецназа»): the R6 blocky spetsnaz, art/roblox-spetsnaz/build.py
export const SPETSNAZ = { id: "/cdn/value.1a64f1d093c32aacd90556f6d29a17d0e92992559965b460fb92e3647c8d37fe.glb", forward: "+z" };
export const SPETSNAZ_OLD = "cdn/model-humanoid-spetsnaz-soldier-gas-mask-helmet-tactical-vest.glb";
// БЛОЧНЫЙ ШТУРМОВИК (creator 2026-12-05 «делай, только в стиле роблокс пальцев нет»): art/roblox-storm/build.py
export const HEAVY = { id: "/cdn/value.fd230212693a8afe5f4287072b30941e571c420d8fd4b6f4db6633c6fc2e9002.glb", forward: "+z" };
export const HEAVY_OLD = "/cdn/model-humanoid-heavy-ct-agent-green-armor-zxiesuwz.glb";
const KEEP = new Set(["lobby", "royale-hub", "royale-solo", "cz-sever-solo", "cz-gavan-solo", "cz-nerpa-solo", "cz-chaes-solo"]);
// ВСЕМ СПЕЦНАЗ (creator 2026-12-02: «поставь всем модельки спецназовцев, только в меня будет модель штурмовика»): bots and players everywhere wear the spetsnaz; the heavy stormtrooper is the creator's alone
export const bodyFor = (ctx) => SPETSNAZ;
const DEV = "pa_9de45b835f50d39793df38dc9b01b2e4";
const isDev = (ctx) => ctx.self?.userId === DEV || String(ctx.self?.id ?? "").includes(DEV);
// БОЕЦ ЗОНЫ КОНФЛИКТА (creator 2026-11-30: «в этом режиме удали эту модель, сделай мужика в штанах, куртке, перчатках, балаклаве и очках»):
// players in the bunker and the raid wear art/cz-soldier/build.py; raiders (bots) keep the spetsnaz
// БЛОЧНЫЙ БОЕЦ ЗОНЫ (creator 2026-12-05 «займись человеком в балаклаве ... перестроить броню, шлемы и рюкзаки»): art/roblox-cz/build.py, on the blocky spetsnaz rig
export const CZ = "/cdn/value.d26942116cc735a76898f3c3a9bf168e43ac1928a9aa7871b983d5a25c6c3450.glb";
export const CZ_OLD = "/cdn/value.787bb2935cd82fddb237e0b5f2c59a8615e71b85ea6f3263b9dcf621e73053fc.glb";
const CZ_PLACES = new Set(["royale-hub", "royale-solo", "cz-sever-solo", "cz-gavan-solo", "cz-nerpa-solo", "cz-chaes-solo"]);
export const isCZ = (ctx) => CZ_PLACES.has(String(ctx.place.mintedFrom ?? ctx.place.id ?? ""));
// МЕТРО (creator 2026-12-01: «надень на меня модель штурмовика в метро»): players in the lobby wear the heavy agent; lobby NPCs/bots keep bodyFor
const inMetro = (ctx) => String(ctx.place.mintedFrom ?? ctx.place.id ?? "") === "lobby";
const SAVI = "pa_e5bb114d69ad3e7912b2510389b7df13"; // Savi's own actor: tagged "helper" while she watches, "player" while she plays
const isSavi = (ctx) => !!ctx.self?.tags?.includes?.("helper") || String(ctx.self?.id ?? "").includes(SAVI);
// Savi's own body (tag "helper") keeps the spetsnaz in the metro: the stormtrooper is the creator's (creator 2026-12-01 «зачем нарядила моего штурмовика, надень обратно спецназовца»)
export const playerBody = (ctx) => ((ctx.self?.state?.adminHeavy ?? 0) > Date.now() ? HEAVY : isCZ(ctx) ? { id: CZ, forward: "+z" } : isDev(ctx) && !isSavi(ctx) ? HEAVY : SPETSNAZ);
