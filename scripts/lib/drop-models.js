// ВЫБРОС ИЗ РЮКЗАКА (creator 2026-12-01 «всем предметам, в том числе снаряжению 3д модель которая будет валяться на земле»):
// a dropped bag item lies where you stood as its own small model; it is an mr-loot pile you search and take back.
import R from "./data/royale.yml";
import { TP } from "./extras.js";
const B = (w, h, d) => ({ kind: "box", width: w, height: h, depth: d });
const C = (r, h, s = 12) => ({ kind: "cylinder", radiusTop: r, radiusBottom: r, height: h, radialSegments: s });
const S = (r) => ({ kind: "sphere", radius: r, widthSegments: 12, heightSegments: 8 });
const m = (color, rough = 0.7, metal = 0, extra = {}) => ({ color, roughness: rough, metalness: metal, ...extra });
const at = (x, y, z, primitive, material, rot) => ({ feetPosition: { x, y, z }, primitive, material, ...(rot ? { rotation: rot } : {}), castShadow: false });
const OLIVE = m("#76804f", 0.85), DARK = m("#23262a", 0.6, 0.3), STEEL = m("#7c8186", 0.4, 0.8), GOLD = m("#e2b437", 0.25, 1);
const TIER = ["#9a9a9a", "#4caf50", "#3b82f6", "#a855f7", "#ec4899", "#e53935"]; // gear rarity by level 1..6, matches the UI

// one model per item key: a few primitives each, sized as the thing really is (meters)
const ITEMS = {
  scrap: () => [at(0, 0, 0, B(0.22, 0.04, 0.12), m("#6d5a48", 0.9, 0.6), { yaw: 20 }), at(0.05, 0.04, 0.03, C(0.025, 0.12), m("#8a6b4e", 0.8, 0.7), { roll: 90 }), at(-0.06, 0.04, -0.03, B(0.08, 0.02, 0.08), STEEL)],
  wires: () => [at(0, 0, 0, { kind: "torus", radius: 0.08, tube: 0.015, radialSegments: 8, tubularSegments: 20 }, m("#c0392b", 0.6), { pitch: 90 }), at(0.03, 0.02, 0.02, { kind: "torus", radius: 0.06, tube: 0.012, radialSegments: 8, tubularSegments: 18 }, m("#2c3e50", 0.6), { pitch: 90 })],
  canned: () => [at(0, 0, 0, C(0.045, 0.11, 16), m("#a7a9ac", 0.35, 0.9)), at(0, 0.03, 0, C(0.047, 0.05, 16), m("#7a3b1e", 0.7))],
  meds: () => [at(0, 0, 0, B(0.2, 0.07, 0.14), m("#e8e4dc", 0.6)), at(0, 0.071, 0, B(0.08, 0.002, 0.025), m("#d32f2f", 0.5)), at(0, 0.071, 0, B(0.025, 0.002, 0.08), m("#d32f2f", 0.5))],
  vodka: () => [at(0, 0, 0, C(0.04, 0.24, 14), m("#dfe9ee", 0.05, 0, { opacity: 0.6, transparent: true })), at(0, 0.24, 0, C(0.014, 0.06), m("#c62828", 0.5)), at(0, 0.08, 0, C(0.041, 0.08, 14), m("#f5f0e1", 0.6))],
  radio: () => [at(0, 0, 0, B(0.07, 0.17, 0.04), DARK), at(0.022, 0.17, 0, C(0.006, 0.15), DARK), at(0, 0.06, -0.021, B(0.05, 0.05, 0.002), m("#555", 0.9))],
  battery: () => [at(0, 0, 0, B(0.22, 0.17, 0.14), m("#1c1d1f", 0.6)), at(-0.06, 0.17, 0, C(0.015, 0.025), m("#c62828", 0.5)), at(0.06, 0.17, 0, C(0.015, 0.025), m("#333", 0.5)), at(0, 0.1, -0.071, B(0.16, 0.04, 0.002), m("#f2c230", 0.6))],
  docs: () => [at(0, 0, 0, B(0.24, 0.02, 0.32), m("#c9a46a", 0.9)), at(0.02, 0.021, 0.02, B(0.2, 0.002, 0.26), m("#efe9da", 0.9)), at(0, 0.022, -0.1, B(0.1, 0.002, 0.03), m("#b71c1c", 0.7))],
  gpu: () => [at(0, 0, 0, B(0.27, 0.04, 0.11), m("#1a1a1a", 0.5, 0.4)), at(-0.05, 0.04, 0, C(0.04, 0.005, 16), m("#333", 0.5)), at(0.06, 0.04, 0, C(0.04, 0.005, 16), m("#333", 0.5)), at(0, 0, 0.055, B(0.2, 0.012, 0.01), GOLD)],
  watch: () => [at(0, 0, 0, C(0.022, 0.01, 18), GOLD), at(0, 0.011, 0, C(0.018, 0.001, 18), m("#f5f1e6", 0.3)), at(0, 0, 0.045, B(0.018, 0.004, 0.05), m("#3e2a1a", 0.8)), at(0, 0, -0.045, B(0.018, 0.004, 0.05), m("#3e2a1a", 0.8))],
  laptop: () => [at(0, 0, 0, B(0.34, 0.03, 0.24), m("#5d6849", 0.7, 0.2)), at(0, 0.03, 0.115, B(0.34, 0.22, 0.012), m("#5d6849", 0.7, 0.2), { pitch: -20 }), at(0, 0.031, 0, B(0.28, 0.002, 0.14), m("#111", 0.6))],
  goldbar: () => [at(0, 0, 0, B(0.18, 0.045, 0.08), GOLD), at(0, 0.045, 0, B(0.15, 0.002, 0.06), m("#f3cf5a", 0.2, 1))],
  diamond: () => [at(0, 0, 0, { kind: "octahedron", radius: 0.05 }, m("#d8f3ff", 0.02, 0.1, { emissive: "#7fd7ff", emissiveIntensity: 0.4 }))],
  keycard: () => [at(0, 0, 0, B(0.086, 0.003, 0.054), m("#1d4ed8", 0.4, 0.3, { emissive: "#1d4ed8", emissiveIntensity: 0.3 })), at(0.02, 0.004, 0, B(0.03, 0.001, 0.025), GOLD)],
  t_order: () => [at(0, 0, 0, { kind: "cylinder", radiusTop: 0.04, radiusBottom: 0.04, height: 0.008, radialSegments: 5 }, GOLD), at(0, 0.008, 0, C(0.018, 0.004, 16), m("#b71c1c", 0.4)), at(0, 0, 0.06, B(0.03, 0.004, 0.04), m("#1e40af", 0.8))],
  t_egg: () => [at(0, 0, 0, S(0.05), m("#9b1c4a", 0.2, 0.6), null), at(0, 0.05, 0, { kind: "torus", radius: 0.05, tube: 0.005, radialSegments: 6, tubularSegments: 24 }, GOLD, { pitch: 90 })],
  t_icon: () => [at(0, 0, 0, B(0.22, 0.02, 0.28), m("#5a3a1e", 0.8)), at(0, 0.02, 0, B(0.18, 0.002, 0.24), GOLD), at(0, 0.022, 0.02, C(0.04, 0.002, 18), m("#c79a3a", 0.3, 1))],
  t_samovar: () => [at(0, 0, 0, C(0.07, 0.04), m("#c0c4c8", 0.2, 1)), at(0, 0.04, 0, S(0.1), m("#c0c4c8", 0.2, 1)), at(0, 0.18, 0, C(0.03, 0.08), m("#c0c4c8", 0.2, 1)), at(0.11, 0.08, 0, C(0.01, 0.06), m("#c0c4c8", 0.2, 1), { roll: 60 })],
  t_ak: () => [at(0, 0, 0, B(0.7, 0.05, 0.06), GOLD), at(0.08, -0, 0.05, B(0.05, 0.03, 0.14), GOLD, { yaw: 15 }), at(-0.38, 0.0, 0, B(0.22, 0.05, 0.05), m("#5b3a1e", 0.6))],
  t_skull: () => [at(0, 0, 0, S(0.07), m("#cfeaff", 0.05, 0.1, { opacity: 0.75, transparent: true, emissive: "#9fd8ff", emissiveIntensity: 0.3 })), at(0, 0, 0.05, B(0.07, 0.05, 0.06), m("#cfeaff", 0.05, 0.1, { opacity: 0.75, transparent: true }))],
  t_tape: () => [at(0, 0, 0, C(0.09, 0.025, 24), m("#2b2b2b", 0.5, 0.4)), at(0, 0.026, 0, C(0.02, 0.002, 12), m("#888", 0.4, 0.8)), at(0, 0.026, 0.05, B(0.06, 0.001, 0.02), m("#e8e0c8", 0.9))],
  t_dev: () => [at(0, 0, 0, B(0.5, 0.06, 0.22), m("#151515", 0.3, 0.2)), // black plinth, a gold hypercar on it: low body, cabin, horseshoe grille, spoiler, four wheels
    at(0, 0.08, 0, B(0.42, 0.06, 0.18), GOLD), at(-0.03, 0.14, 0, B(0.2, 0.05, 0.15), m("#c99a26", 0.15, 1)), at(0.2, 0.08, 0, B(0.03, 0.05, 0.05), m("#1a1a1a", 0.5)), at(-0.23, 0.2, 0, B(0.05, 0.012, 0.2), GOLD), at(-0.2, 0.14, 0.05, B(0.015, 0.06, 0.01), GOLD), at(-0.2, 0.14, -0.05, B(0.015, 0.06, 0.01), GOLD), at(-0.1, 0.19, 0, B(0.16, 0.04, 0.008), GOLD),
    ...[[-0.14, 0.095], [0.14, 0.095], [-0.14, -0.095], [0.14, -0.095]].map(([x, z]) => at(x, 0.06, z, C(0.035, 0.02, 14), m("#b8901f", 0.2, 1), { pitch: 90 })), at(0, 0.04, -0.111, B(0.16, 0.025, 0.002), GOLD)],
  t_meteor: () => [at(0, 0, 0, { kind: "dodecahedron", radius: 0.07 }, m("#3a2c2c", 0.9, 0.3, { emissive: "#ff5a1f", emissiveIntensity: 0.6 }), { yaw: 30, pitch: 20 })],
};
const tierRing = (c) => at(0, 0.005, 0, { kind: "ring", innerRadius: 0.26, outerRadius: 0.3, thetaSegments: 28 }, { color: c, emissive: c, emissiveIntensity: 1.1, opacity: 0.55, transparent: true }, { pitch: -90 });

function gear(t) {
  const c = TIER[(t.lvl ?? 1) - 1] ?? TIER[0];
  if (t.g === "armor") return [at(0, 0, 0, B(0.42, 0.08, 0.5), OLIVE), at(0, 0.08, 0.04, B(0.34, 0.035, 0.3), m("#636c45", 0.85)), // vest lying flat: front plate, pouches, shoulder straps, rarity stripe
    ...[-0.12, 0, 0.12].map((x) => at(x, 0.08, -0.17, B(0.1, 0.07, 0.08), m("#5c6540", 0.9))), at(-0.13, 0.08, 0.22, B(0.07, 0.02, 0.1), DARK), at(0.13, 0.08, 0.22, B(0.07, 0.02, 0.1), DARK), at(0, 0.116, 0.1, B(0.3, 0.003, 0.03), m(c, 0.5, 0, { emissive: c, emissiveIntensity: 0.4 }))];
  if (t.g === "helmet") return [at(0, 0, 0, { kind: "sphere", radius: 0.14, widthSegments: 18, heightSegments: 10, thetaStart: 0, thetaLength: Math.PI / 2 }, m("#68704f", 0.7, 0.1)), // a dome on its rim, the rail and the strap
    at(0, 0.0, 0, C(0.145, 0.025, 20), m("#4d5340", 0.8)), at(0.14, 0.05, 0, B(0.02, 0.03, 0.12), DARK), at(0, 0.06, -0.12, B(0.06, 0.04, 0.03), DARK), at(0, 0.13, 0, C(0.03, 0.006, 12), m(c, 0.5, 0, { emissive: c, emissiveIntensity: 0.4 }))];
  if (t.g === "bag") { const h = 0.26 + (t.lvl ?? 1) * 0.03; return [at(0, 0, 0, B(0.34, h, 0.22), m("#7a7552", 0.9), { pitch: 0 }), // a pack standing up, flap, two side pouches, roll mat on top
    at(0, h - 0.08, -0.115, B(0.3, 0.1, 0.02), m("#66613f", 0.9)), at(-0.19, 0.04, 0, B(0.05, 0.14, 0.14), m("#66613f", 0.9)), at(0.19, 0.04, 0, B(0.05, 0.14, 0.14), m("#66613f", 0.9)),
    at(0, h, 0, C(0.05, 0.32, 12), m("#7d8c55", 0.9), { roll: 90 }), at(0, h * 0.45, -0.111, B(0.2, 0.025, 0.004), m(c, 0.5, 0, { emissive: c, emissiveIntensity: 0.4 }))]; }
  return [at(0, 0, 0, B(0.16, 0.08, 0.1), OLIVE)]; // an accessory pouch
}

// the pile row: one parent at the feet, its children the model; tagged mr-loot so ОБЫСКАТЬ opens it and ВЗЯТЬ takes it back
export function dropSpec(ctx, t, pos) {
  const name = t.k ? R.items[t.k]?.name ?? "Предмет" : t.g === "gun" ? "Оружие" : "Снаряжение";
  const y = ctx.place.terrain?.heightAt?.(pos.x, pos.z), fy = Math.max(y ?? pos.y, pos.y - 0.3) + 0.01;
  const a = ctx.random() * 6.283, r = 0.6 + ctx.random() * 0.3; // in front-ish, a step away so piles don't stack on one spot
  const spec = { feetPosition: { x: pos.x + Math.cos(a) * r, y: fy, z: pos.z + Math.sin(a) * r }, rotation: { yaw: ctx.random() * 360 }, tags: ["mr-loot", "mr-drop"], visibleRange: { max: 70 },
    state: { kind: "drop", name, items: [t] }, children: [] };
  if (t.g === "gun") { spec.children.push({ feetPosition: { x: 0, y: 0.04, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 90 }, model: TP(t.w), castShadow: false }); spec.children.push(tierRing("#ffd27a")); }
  else if (t.g) spec.children.push(...gear(t), tierRing(TIER[(t.lvl ?? 1) - 1] ?? TIER[0]));
  else { spec.children.push(...(ITEMS[t.k]?.() ?? [at(0, 0, 0, B(0.12, 0.08, 0.1), OLIVE)])); if ((R.items[t.k]?.tier ?? 1) >= 4) spec.children.push(tierRing(R.items[t.k]?.trophy ? "#ec4899" : "#a855f7")); }
  return spec;
}
