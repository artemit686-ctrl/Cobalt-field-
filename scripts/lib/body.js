// ТЕЛО БОЙЦА (creator 2026-11-30): the heavy CT agent everywhere you fight (range, every match);
// CONFLICT ZONE (bunker + raid) and the metro keep the spetsnaz in the gas mask
// БЛОЧНЫЙ СПЕЦНАЗ (creator 2026-12-05 «модель неплохая, заменяй его вместо спецназа»): the R6 blocky spetsnaz, art/roblox-spetsnaz/build.py
// СТАРЫЕ МОДЕЛИ (creator 2026-12-08, голосование подписчиков): the pre-Roblox 3D models are back; the blocky ones stay as *_BLOCK for a switch back
export const SPETSNAZ_BLOCK = { id: "/cdn/value.ef37b4783c36ddd405553fe554f5b089332798c4f44dc1bb4b1ed9e03cf260db.glb", forward: "+z" };
export const SPETSNAZ = "cdn/model-humanoid-spetsnaz-soldier-gas-mask-helmet-tactical-vest.glb";
// БЛОЧНЫЙ ШТУРМОВИК (creator 2026-12-05 «делай, только в стиле роблокс пальцев нет»): art/roblox-storm/build.py
export const HEAVY_BLOCK = { id: "/cdn/value.0a188684301e7290bf601ffc058d02222613beba6965e223e5862a5f368eeb2b.glb", forward: "+z" };
export const HEAVY = "/cdn/model-humanoid-heavy-ct-agent-green-armor-zxiesuwz.glb";
const KEEP = new Set(["lobby", "royale-hub", "royale-solo", "cz-sever-solo", "cz-gavan-solo", "cz-nerpa-solo", "cz-chaes-solo", "cz-nusa-solo"]); // creator 2026-12-08 «запускаюсь, и модель превращается в груду металла»: НУСА was missing, so the raid body fell to HEAVY
// ВСЕМ СПЕЦНАЗ (creator 2026-12-02: «поставь всем модельки спецназовцев, только в меня будет модель штурмовика»): bots and players everywhere wear the spetsnaz; the heavy stormtrooper is the creator's alone
export const bodyFor = (ctx) => SPETSNAZ;
const DEV = "pa_9de45b835f50d39793df38dc9b01b2e4";
const isDev = (ctx) => ctx.self?.userId === DEV || String(ctx.self?.id ?? "").includes(DEV);
// БОЕЦ ЗОНЫ КОНФЛИКТА (creator 2026-11-30: «в этом режиме удали эту модель, сделай мужика в штанах, куртке, перчатках, балаклаве и очках»):
// players in the bunker and the raid wear art/cz-soldier/build.py; raiders (bots) keep the spetsnaz
// БЛОЧНЫЙ БОЕЦ ЗОНЫ (creator 2026-12-05 «займись человеком в балаклаве ... перестроить броню, шлемы и рюкзаки»): art/roblox-cz/build.py, on the blocky spetsnaz rig
export const CZ_BLOCK = "/cdn/value.8383e86de5d484e1f38b1467947d00fcf661c609c6729638d08210c19e951d7c.glb";
export const CZ = "/cdn/value.787bb2935cd82fddb237e0b5f2c59a8615e71b85ea6f3263b9dcf621e73053fc.glb";
const CZ_PLACES = new Set(["royale-hub", "royale-solo", "cz-sever-solo", "cz-gavan-solo", "cz-nerpa-solo", "cz-chaes-solo", "cz-nusa-solo"]); // creator 2026-12-08 «запускаюсь, и модель превращается в груду металла»: НУСА was missing, so the raid body fell to HEAVY
export const isCZ = (ctx) => CZ_PLACES.has(String(ctx.place.mintedFrom ?? ctx.place.id ?? ""));
// МЕТРО (creator 2026-12-01: «надень на меня модель штурмовика в метро»): players in the lobby wear the heavy agent; lobby NPCs/bots keep bodyFor
const inMetro = (ctx) => String(ctx.place.mintedFrom ?? ctx.place.id ?? "") === "lobby";
const SAVI = "pa_e5bb114d69ad3e7912b2510389b7df13"; // Savi's own actor: tagged "helper" while she watches, "player" while she plays
const isSavi = (ctx) => !!ctx.self?.tags?.includes?.("helper") || String(ctx.self?.id ?? "").includes(SAVI);
// Savi's own body (tag "helper") keeps the spetsnaz in the metro: the stormtrooper is the creator's (creator 2026-12-01 «зачем нарядила моего штурмовика, надень обратно спецназовца»)
// creator 2026-12-08 «тогда нахрен удали модель штурмовика»: the stormtrooper is gone from play; where it stood (the creator, admin heavy) the zone fighter stands,
// the body his M249 and minigun poses were made on. HEAVY stays exported only so old references read; nothing wears it.
const CZ_BODY = { id: CZ, forward: "+z" };
import { CHAR } from "./data/characters.js";
const picked = (ctx) => CHAR[ctx.self?.state?.charSkin]?.model ?? null; // ГАРДЕРОБ: the fighter the player chose wears everywhere
// БРОНЯ ДЖАГГЕРНАУТА (creator 2026-12-08): the suit is gloves to boots, so under it the fighter is pulled 3.5 cm inside it (art/juggernaut/wear.py), any skin picked
// v3 (creator «что за дефекты брони»): suit and head in ONE skinned file, seams welded: no leg pokes out, no plate splits on the move
const JUGG_BODY = { id: "/cdn/value.a3e85f8a11ef60b8a2edb5aa7405905a89e9ca8084190d7214416d079ab9cc7a.glb", forward: "+z" };
const juggSuit = (ctx) => { const s = ctx.self?.state; if (!s || !isCZ(ctx)) return false; const raidK = s.raid?.kit, K = raidK ?? s.mr?.kit; return (raidK ? s.mrArmor?.lvl === 7 : K?.armor === 7) && K?.skin?.armor === "jugg"; };
export const playerBody = (ctx) => (juggSuit(ctx) ? JUGG_BODY : null) ?? picked(ctx) ?? ((ctx.self?.state?.adminHeavy ?? 0) > Date.now() ? CZ_BODY : isCZ(ctx) ? CZ_BODY : isDev(ctx) && !isSavi(ctx) ? CZ_BODY : SPETSNAZ);
// Third-person display (src/main.js): refreshPlayerBody() wears playerBody(ctx) here, and
// loadBodyInto() must keep the gunHolder under bodyHolder alive across body swaps, or the
// soldier reappears empty-handed after a skin/place switch. Fallback body when a referenced
// skin GLB is missing from cdn/ (a 404 GLB once left the third-person soldier invisible):
// the spetsnaz file ships in the corpus and main.js assetUrl resolves it to ./cdn/...
export const FALLBACK_BODY = SPETSNAZ;
