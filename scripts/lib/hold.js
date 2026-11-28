// The rifle held at the shoulder, as everyone else sees a soldier: the carbine rides the body (child "gun"),
// stock in the right shoulder, barrel straight ahead; the hands reach onto its pistol grip and foregrip.
// Numbers are her pick: grip 1.32 m up, 0.16 m right, 0.32 m ahead of the body's centre.
export const GUN_AT = { x: 0.16, y: 1.26, z: -0.3 }; // lowered for the spetsnaz body: stock in the shoulder, cheek on the sight
export function holdBones(id, extra = {}) {
  const gun = id + "/gun";
  return {
    ...extra,
    RightHand: { reach: { to: { object: gun, offset: { x: 0, y: -0.075, z: 0.095 } }, pole: { object: id, offset: { x: 0.7, y: 0.9, z: 0.1 } } } },
    LeftHand: { reach: { to: { object: gun, offset: { x: 0, y: -0.04, z: -0.315 } }, pole: { object: id, offset: { x: -0.6, y: 0.8, z: -0.2 } } } },
  };
}
export const gunChild = (extra = {}) => ({ id: "gun", primitive: { kind: "scripted", script: "scripts/gen/rifle.js" }, feetPosition: GUN_AT, castShadow: true, visibleRange: { max: 30 }, ...extra });
