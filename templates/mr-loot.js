// CONFLICT ZONE: what you search in the zone (creator's ask, 2026-11-30). Tag mr-loot + state.kind; scripts/lib/royale.js
// rolls its contents the first time someone opens it (royale.yml containers). The map's lanes place these by template.
const P = (w, h, d) => ({ kind: "box", width: w, height: h, depth: d });
const wood = { color: "#6b5236", roughness: 0.9, texture: "cdn/texture-weathered-wood-planks.png" };
const plank = { color: "#5a4429", roughness: 0.95 };
const olive = { color: "#4a5233", roughness: 0.7, metalness: 0.25 };
const steel = { color: "#3a3d40", roughness: 0.45, metalness: 0.7 };
const green = { color: "#56604c", roughness: 0.6, metalness: 0.45 };
const base = (kind, w, h, d) => ({ tags: ["mr-loot"], state: { kind }, physics: { body: "static", collider: "box" }, castShadow: true, visibleRange: { max: 90 } });

export const crate = { ...base("crate"), primitive: P(0.9, 0.7, 0.7), material: wood,
  children: [
    { feetPosition: { x: 0, y: 0.7, z: 0 }, primitive: P(0.94, 0.05, 0.74), material: plank },
    { feetPosition: { x: -0.46, y: 0.05, z: 0 }, primitive: P(0.03, 0.6, 0.72), material: plank },
    { feetPosition: { x: 0.46, y: 0.05, z: 0 }, primitive: P(0.03, 0.6, 0.72), material: plank },
    { feetPosition: { x: 0, y: 0.32, z: -0.36 }, primitive: P(0.86, 0.06, 0.02), material: plank, rotation: { yaw: 0, pitch: 0, roll: 38 } },
  ] };
// ЯДРО СЕВЕР-9: a sealed military crate, yellow hazard band and a stencilled trefoil
const hazard = { color: "#d8b21c", roughness: 0.6 };
export const core = { ...base("core"), primitive: P(1.1, 0.75, 0.75), material: { color: "#3e4a36", roughness: 0.65, metalness: 0.35, texture: "cdn/texture-worn-painted-steel-plate-light-grey.png" },
  children: [
    { feetPosition: { x: 0, y: 0.75, z: 0 }, primitive: P(1.14, 0.06, 0.79), material: { color: "#2f3829", roughness: 0.6, metalness: 0.4 } },
    { feetPosition: { x: 0, y: 0.3, z: 0 }, primitive: P(1.12, 0.12, 0.77), material: hazard },
    ...[-0.5, 0.5].map((x) => ({ feetPosition: { x, y: 0.42, z: -0.385 }, primitive: P(0.08, 0.14, 0.03), material: steel })),
    { feetPosition: { x: 0, y: 0.46, z: -0.381 }, vector: "<svg viewBox='0 0 40 40' width='0.24m'><circle cx='20' cy='20' r='19' fill='#d8b21c'/><circle cx='20' cy='20' r='4' fill='#111'/><path d='M20 20 L11 4 A18 18 0 0 1 29 4Z M20 20 L38 20 A18 18 0 0 1 29 36Z M20 20 L11 36 A18 18 0 0 1 2 20Z' fill='#111'/></svg>", rotation: { yaw: 180 } },
  ] };
export const cabinet = { ...base("cabinet"), primitive: P(0.6, 1.8, 0.5), material: green,
  children: [
    { feetPosition: { x: 0, y: 0.05, z: -0.255 }, primitive: P(0.56, 1.7, 0.01), material: { color: "#4d5644", roughness: 0.55, metalness: 0.5 } },
    { feetPosition: { x: 0.2, y: 0.95, z: -0.27 }, primitive: P(0.03, 0.14, 0.03), material: steel },
    ...[1.45, 1.5, 1.55].map((y) => ({ feetPosition: { x: 0, y, z: -0.262 }, primitive: P(0.3, 0.015, 0.01), material: { color: "#22261f" } })),
  ] };
export const medbox = { ...base("medbox"), primitive: P(0.6, 0.35, 0.4), material: { color: "#d9d6cc", roughness: 0.6 },
  children: [
    { feetPosition: { x: 0, y: 0.12, z: -0.205 }, primitive: P(0.2, 0.06, 0.01), material: { color: "#c22a22", emissive: "#5a0a08", emissiveIntensity: 0.3 } },
    { feetPosition: { x: 0, y: 0.05, z: -0.205 }, primitive: P(0.06, 0.2, 0.01), material: { color: "#c22a22", emissive: "#5a0a08", emissiveIntensity: 0.3 } },
    { feetPosition: { x: 0, y: 0.35, z: 0 }, primitive: P(0.2, 0.04, 0.04), material: steel },
  ] };
export const weaponbox = { ...base("weaponbox"), primitive: P(1.2, 0.42, 0.5), material: olive,
  children: [
    { feetPosition: { x: 0, y: 0.42, z: 0 }, primitive: P(1.22, 0.06, 0.52), material: { color: "#424a2d", roughness: 0.7, metalness: 0.25 } },
    ...[-0.4, 0.4].map((x) => ({ feetPosition: { x, y: 0.22, z: -0.26 }, primitive: P(0.08, 0.12, 0.03), material: steel })),
    { feetPosition: { x: 0, y: 0.18, z: -0.252 }, primitive: P(0.5, 0.08, 0.005), material: { color: "#d8d0a8", roughness: 0.9 } },
  ] };
export const safe = { ...base("safe"), primitive: P(0.7, 0.8, 0.6), material: steel,
  children: [
    { feetPosition: { x: 0, y: 0.06, z: -0.302 }, primitive: P(0.6, 0.68, 0.01), material: { color: "#2c2f31", roughness: 0.4, metalness: 0.8 } },
    { feetPosition: { x: 0.12, y: 0.4, z: -0.32 }, rotation: { yaw: 0, pitch: 90, roll: 0 }, pivot: "center", primitive: { kind: "cylinder", radiusTop: 0.07, radiusBottom: 0.07, height: 0.03 }, material: { color: "#b8a070", roughness: 0.3, metalness: 0.9 } },
    { feetPosition: { x: -0.16, y: 0.36, z: -0.32 }, primitive: P(0.04, 0.16, 0.03), material: { color: "#b8a070", roughness: 0.3, metalness: 0.9 } },
  ] };
