// The kolkhoz barn: weathered plank walls on a timber frame (x ±5.5, z ±9), 4 m gates open at both ends,
// a side door west onto the yard, a pitched tin roof with missing sheets, a hay loft over the south third.
import { box, cylY } from "./shapes.js";
import { tex, wall, wallBoxes } from "./village-kit.js";
const B = { hw: 5.5, hd: 9, h: 4.6, rise: 3.4 };
const OPS = { gate: [{ a0: -2, a1: 2, y0: -1, y1: 3.9 }], west: [{ a0: -1.2, a1: 0.4, y0: -1, y1: 2.4 }, { a0: -6.5, a1: -5.3, y0: 2.6, y1: 3.4, win: true }], east: [{ a0: 3, a1: 4.4, y0: 2.6, y1: 3.4, win: true }] };
export function geometry(ctx) {
  const { hw, hd, h, rise } = B, fine = ctx.lod <= 2, t = 0.14;
  ctx.roughness(0.95);
  tex(ctx, "plank"); ctx.color("oklch(0.8 0.035 55)");
  wall(ctx, "x", -hd, -hw, hw, 0, h, OPS.gate, { t }); wall(ctx, "x", hd, -hw, hw, 0, h, OPS.gate, { t });
  wall(ctx, "z", -hw, -hd, hd, 0, h, OPS.west, { t }); wall(ctx, "z", hw, -hd, hd, 0, h, OPS.east, { t });
  // gable ends
  for (const z of [-hd, hd]) { ctx.tri(-hw, h, z, hw, h, z, 0, h + rise, z); ctx.tri(-hw, h, z, 0, h + rise, z, hw, h, z); }
  if (fine) {
    // timber frame: corner posts, a sill beam, battens every 1.5 m, gate leaves hanging open
    tex(ctx, "burnt", 1); ctx.color("oklch(0.6 0.02 50)");
    for (const x of [-hw, hw]) for (const z of [-hd, hd]) box(ctx, x - 0.15, 0, z - 0.15, x + 0.15, h, z + 0.15);
    for (let z = -hd + 1.5; z < hd; z += 1.5) for (const x of [-hw, hw]) box(ctx, x - 0.11, 0, z - 0.05, x + 0.11, h, z + 0.05);
    for (const z of [-hd, hd]) { box(ctx, -2.15, 0, z - 0.12, -2, 4.0, z + 0.12); box(ctx, 2, 0, z - 0.12, 2.15, 4.0, z + 0.12); box(ctx, -2.15, 3.9, z - 0.12, 2.15, 4.1, z + 0.12); }
    tex(ctx, "plank", 1); ctx.color("oklch(0.72 0.04 50)");
    const s = 1; box(ctx, -2 - 0.1, 0.1, -hd - 2 * s, -2, 3.8, -hd); box(ctx, 2, 0.1, hd, 2.1, 3.8, hd + 1.9); // two leaves swung out
    // the loft: plank deck on joists over z 3..9, a ladder up its edge
    ctx.color("oklch(0.75 0.03 60)"); box(ctx, -hw + 0.1, 2.9, 3, hw - 0.1, 3.05, hd - 0.1);
    tex(ctx, "hay", 1); ctx.color("oklch(0.9 0.07 88)");
    box(ctx, -hw + 0.3, 3.05, 5, hw - 3, 3.9, hd - 0.4); box(ctx, -hw + 0.6, 3.9, 6.5, hw - 4.5, 4.4, hd - 0.6);
    tex(ctx, "burnt", 1); ctx.color("oklch(0.55 0.02 50)");
    box(ctx, 2.5, 0, 2.9, 2.6, 3.4, 3.0); box(ctx, 3.3, 0, 2.9, 3.4, 3.4, 3.0);
    for (let y = 0.35; y < 3.2; y += 0.35) box(ctx, 2.5, y, 2.92, 3.4, y + 0.05, 2.98);
    // roof trusses
    for (let z = -hd; z <= hd + 0.01; z += 3) { box(ctx, -hw, h - 0.1, z - 0.08, hw, h + 0.05, z + 0.08); box(ctx, -0.08, h, z - 0.08, 0.08, h + rise, z + 0.08); }
  }
  // tin roof, a few sheets gone over the north half
  tex(ctx, "tin"); ctx.color("oklch(0.82 0.06 45)");
  const ov = 0.5, k = rise / hw;
  for (const sgn of [-1, 1]) for (let z = -hd - ov; z < hd + ov - 0.01; z += 1.9) {
    const ze = Math.min(z + 1.9, hd + ov);
    if (sgn > 0 && z > -hd && z < -2 && Math.floor(z) % 2 === 0) continue; // holes the sky shows through
    const x0 = sgn * (hw + ov), y0 = h - ov * k, y1 = h + rise;
    ctx.quad(x0, y0, z, x0, y0, ze, 0, y1, ze, 0, y1, z); ctx.quad(x0, y0, z, 0, y1, z, 0, y1, ze, x0, y0, ze);
  }
}
export function collider() {
  const { hw, hd, h } = B, t = 0.3;
  return [
    ...wallBoxes("x", -hd, -hw, hw, 0, h, OPS.gate, t), ...wallBoxes("x", hd, -hw, hw, 0, h, OPS.gate, t),
    ...wallBoxes("z", -hw, -hd, hd, 0, h, OPS.west.filter((o) => !o.win), t), ...wallBoxes("z", hw, -hd, hd, 0, h, [], t),
    { kind: "box", width: hw * 2 - 0.2, height: 0.15, depth: hd - 3, center: [0, 2.97, (3 + hd) / 2] },
    { kind: "box", width: hw * 2 - 0.3, height: 0.1, depth: hd * 2, center: [0, h + 0.2, 0] },
  ];
}
