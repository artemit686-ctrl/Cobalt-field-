// Weapon skins (creator's ask, 2026-11-28: "красивые и красочные", a few for every gun). Free to pick in МЕНЮ → СКИНЫ.
// A skin repaints a gun's body slots (metal and polymer) by material name; ports, bores and the scope glass keep theirs.
const T = (n) => `cdn/texture-${n}.png`;
export const SKINS = {
  neon:   { name: "НЕОН",       swatch: "linear-gradient(135deg,#00f0ff,#ff2ad4)", metal: { texture: T("neon-cyan-magenta-geometric-camo-glowing-lines"), color: "oklch(0.95 0.02 300)", metalness: 0.4, roughness: 0.35, emissive: "#ff2ad4", emissiveIntensity: 0.04 } /* creator «исправь» on a solid-pink M4A4: the glow drowned the camo, now a faint edge */, poly: { color: "oklch(0.25 0.06 300)", roughness: 0.5 } },
  inferno:{ name: "ИНФЕРНО",    swatch: "linear-gradient(135deg,#ff3b0a,#ffd23a)", metal: { texture: T("orange-red-flames-on-black-hot-rod-paint"), color: "oklch(0.97 0.01 60)", metalness: 0.5, roughness: 0.3, emissive: "#ff5a0a", emissiveIntensity: 0.15 }, poly: { color: "oklch(0.2 0.02 40)", roughness: 0.55 } },
  gold:   { name: "ЗОЛОТО",     swatch: "linear-gradient(135deg,#f7d774,#a8741a)", metal: { texture: T("ornate-engraved-gold-scrollwork-metal"), color: "oklch(0.97 0.03 90)", metalness: 1, roughness: 0.22 }, poly: { color: "oklch(0.22 0.01 60)", roughness: 0.4 } },
  jade:   { name: "НЕФРИТ",     swatch: "linear-gradient(135deg,#1f9e6a,#c8f0d8)", metal: { texture: T("jade-green-dragon-scales-polished"), color: "oklch(0.97 0.02 160)", metalness: 0.3, roughness: 0.25 }, poly: { color: "oklch(0.9 0.02 90)", roughness: 0.4 } },
  ocean:  { name: "ВОЛНА",      swatch: "linear-gradient(135deg,#0a3a8a,#7ad8ff)", metal: { texture: T("japanese-great-wave-ocean-pattern-blue-white"), color: "oklch(0.97 0.01 240)", metalness: 0.3, roughness: 0.35 }, poly: { color: "oklch(0.3 0.08 250)", roughness: 0.5 } },
  candy:  { name: "КОНФЕТА",    swatch: "linear-gradient(135deg,#ff8ad8,#9a6aff)", metal: { texture: T("pink-purple-candy-marble-swirl-glossy"), color: "oklch(0.97 0.02 330)", metalness: 0.2, roughness: 0.2 }, poly: { color: "oklch(0.96 0.02 330)", roughness: 0.35 } },
};
// МЕГАОРУЖИЕ (creator 2026-12-01): not in the free menu; won from the container, worn in CONFLICT ZONE
SKINS.cobra = { name: "КОБРА", metal: { texture: T("black-snake-scales-with-thin-gold-lines-gunmetal"), color: "oklch(0.92 0.02 85)", metalness: 0.7, roughness: 0.32 }, poly: { color: "oklch(0.2 0.01 80)", roughness: 0.5 } };
SKINS.steel = { name: "СТАЛЬНОЙ ФРОНТ", metal: { texture: T("dark-navy-blued-steel-brushed-plates-rivets"), color: "oklch(0.9 0.02 255)", metalness: 0.85, roughness: 0.38 }, poly: { color: "oklch(0.27 0.05 255)", roughness: 0.55 } };
export const SKIN_ORDER = ["neon", "inferno", "gold", "jade", "ocean", "candy"];
// which slots a skin paints: the body's metal and the furniture; others (ports, bores, glass, gold trim of the sniper) stay
const METAL = /^(M4_D|steel|steel_worn|steel_blued|steel_tenifer|Barrely-Dark|DarkPlastic(\.\d+)?|DarkerPlastic)$/;
const POLY = /^(polymer.*|plum_polymer|Wood|walnut.*|bakelite.*|paint_white|paint_red)$/;
const SLOTS = {
  m4: ["M4_D", "weapon_rif_m4a4"], ksvk: ["weapon_snip_awp"], ak74: ["steel", "steel_worn", "plum_polymer", "polymer_black"], mp5: ["steel", "steel_worn", "polymer_black"],
  saiga: ["steel", "steel_worn", "polymer_black"], val: ["steel", "steel_worn", "polymer_black"], bizon: ["steel", "steel_worn", "polymer_black"], svd: ["steel", "steel_worn", "Wood", "polymer_black"], mk14: ["steel", "steel_worn", "polymer_black", "alu_black", "rubber"], aps: ["steel", "steel_worn", "bakelite", "bakelite_check"], glock: ["steel_tenifer", "steel_worn", "polymer", "polymer_edge", "polymer_stippled"],
  pkm: ["steel", "steel_worn", "plum_polymer"], m249: ["steel", "polymer"], mg3: ["steel", "polymer"], minigun: ["steel", "steel_dark", "polymer", "steel_green"], rpg7: ["steel", "wood"], obrez: ["case_steel", "cut_steel", "blued", "walnut", "walnut_dark"],
  pm: ["steel_blued", "steel_worn", "bakelite_checkered", "bakelite_worn", "bakelite_smooth"], sniper: ["DarkPlastic", "Barrely-Dark", "Wood", "DarkPlastic.002", "DarkerPlastic", "DarkPlastic.003"],
};
// a model (a /cdn/ path or { id, offset }) wearing the skin; no skin = the model untouched
export function skinned(model, weapon, key) {
  const sk = SKINS[key]; if (!sk || !model) return model;
  const materials = {};
  for (const slot of SLOTS[weapon] ?? []) materials[slot] = METAL.test(slot) || weapon === "m4" ? sk.metal : POLY.test(slot) ? sk.poly : sk.metal;
  return typeof model === "string" ? { id: model, materials } : { ...model, materials };
}
