// ГАРДЕРОБ БОЙЦОВ (creator 2026-12-08 «добавь систему скинов ... на персонажей, много разных 3д моделей, выбираешь, и сохраняется везде»):
// the fighter a player picks in МЕНЮ → БОЙЦЫ; kept in player.state.charSkin, worn in the metro, every match, the range, the bunker and the raid.
// pic: a portrait for the card, filled in once the model is shot (null = the name card alone)
export const CHARACTERS = [
  { k: "cz", name: "БОЕЦ ЗОНЫ", sub: "балаклава, очки, куртка", model: { id: "/cdn/value.787bb2935cd82fddb237e0b5f2c59a8615e71b85ea6f3263b9dcf621e73053fc.glb", forward: "+z" }, tint: "#3a3a2a", pic: null },
  { k: "spetsnaz", name: "СПЕЦНАЗ", sub: "противогаз, шлем, разгрузка", model: "cdn/model-humanoid-spetsnaz-soldier-gas-mask-helmet-tactical-vest.glb", tint: "#2a3326", pic: null },
  { k: "stalker", name: "СТАЛКЕР", sub: "плащ с капюшоном, противогаз", model: "cdn/model-humanoid-stalker-soldier-hooded-camo-cloak-gas-mask-backpack.glb", tint: "#3a3220", pic: null },
  { k: "vdv", name: "ДЕСАНТНИК", sub: "тельняшка, голубой берет", model: "cdn/model-humanoid-russian-paratrooper-soldier-striped-telnyashka-shirt-blue-beret-camo-pants.glb", tint: "#1e2e4a", pic: null },
  { k: "ghillie", name: "СНАЙПЕР", sub: "маскхалат гилли", model: "cdn/model-humanoid-sniper-soldier-full-ghillie-suit-hood.glb", tint: "#26361c", pic: null },
  { k: "merc", name: "НАЁМНИК", sub: "чёрная тактика, кепка, гарнитура", model: "cdn/model-humanoid-mercenary-operator-black-tactical-gear-plate-carrier-cap-headset-sunglasses.glb", tint: "#1a1a1e", pic: null },
  { k: "omon", name: "ОМОН", sub: "шлем с забралом, бронежилет", model: "cdn/model-humanoid-riot-police-officer-black-uniform-helmet-visor-body-armor.glb", tint: "#1c2230", pic: null },
  { k: "arctic", name: "АРКТИКА", sub: "белая парка, балаклава", model: "cdn/model-humanoid-arctic-soldier-white-winter-camo-parka-balaclava-goggles.glb", tint: "#4a5560", pic: null },
  { k: "desert", name: "ПУСТЫНЯ", sub: "песочная форма, шемаг", model: "cdn/model-humanoid-desert-special-forces-operator-tan-uniform-shemagh-scarf-goggles.glb", tint: "#5a4a2a", pic: null },
  { k: "chem", name: "ХИМЗАЩИТА", sub: "ОЗК, противогаз", model: "cdn/model-humanoid-soldier-green-rubber-chemical-protection-suit-gas-mask-hood.glb", tint: "#2e4024", pic: null },
  { k: "bandit", name: "БАНДИТ", sub: "кожанка, спортивки, балаклава", model: "cdn/model-humanoid-bandit-leather-jacket-tracksuit-pants-balaclava.glb", tint: "#3a2218", pic: null },
  { k: "tanker", name: "ТАНКИСТ", sub: "шлемофон, комбинезон", model: "cdn/model-humanoid-soviet-tank-crewman-padded-tanker-helmet-overalls.glb", tint: "#2a3020", pic: null },
  { k: "officer", name: "ОФИЦЕР", sub: "шинель, фуражка", model: "cdn/model-humanoid-military-officer-dress-uniform-peaked-cap-greatcoat.glb", tint: "#30261c", pic: null },
];
export const CHAR = Object.fromEntries(CHARACTERS.map((c) => [c.k, c]));
