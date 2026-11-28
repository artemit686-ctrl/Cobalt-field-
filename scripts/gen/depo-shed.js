// The engine shed (локомотивное депо): long red-brick hall along z, big arched gates at both ends, arched windows,
// side doors (E at z −8 and +10, W at z 0), two inspection pits with rails, workbenches, a half-fallen gable roof.
// Local: x −8..8, z −20..20. params none.
import { box } from "./shapes.js";
import { archWall, archWallCollider, cb, tex, BRICK, STEEL, WOOD } from "./depo-lib.js";
const W = 8, L = 20, H = 7, T = 0.5;
const SIDE_E = [{ m: -8, w: 3, spring: 2.6 }, { m: 10, w: 3, spring: 2.6 }];
const SIDE_W = [{ m: 0, w: 3, spring: 2.6 }];
const GATE = [{ m: 0, w: 6, spring: 4 }];
const winsFor = (doors) => [-16, -12, -4, 4, 14, 17.5].filter((m) => !doors.some((d) => Math.abs(d.m - m) < 3)).map((m) => ({ m, w: 1.8, y0: 2.2, spring: 4.6 }));
const BENCHES = [[-7.1, -14], [-7.1, 14], [7.1, 3], [7.1, 16]];
export function geometry(ctx) {
  const fine = ctx.lod <= 2, b = tex(ctx, BRICK);
  ctx.roughness(0.95);
  ctx.albedo(b); ctx.color(b ? "oklch(0.86 0.04 40)" : "oklch(0.5 0.09 35)");
  archWall(ctx, "z", W, -L, L, H, T, [...SIDE_E, ...winsFor(SIDE_E)], fine);
  archWall(ctx, "z", -W, -L, L, H, T, [...SIDE_W, ...winsFor(SIDE_W)], fine);
  for (const s of [-1, 1]) {
    archWall(ctx, "x", s * L, -W - T / 2, W + T / 2, H, T, GATE, fine);
    // gable
    const z0 = s * L - T / 2, z1 = s * L + T / 2;
    ctx.quad(-W - T / 2, H, z1, W + T / 2, H, z1, 0, H + 3, z1, 0, H + 3, z1);
    ctx.quad(W + T / 2, H, z0, -W - T / 2, H, z0, 0, H + 3, z0, 0, H + 3, z0);
    if (fine) { // pilasters either side of the gate, a brick cornice
      ctx.color(b ? "oklch(0.78 0.04 40)" : "oklch(0.45 0.08 35)");
      for (const px of [-4.2, 4.2, -7.6, 7.6]) box(ctx, px - 0.45, 0, s * L - s * 0.1, px + 0.45, H + 0.3, s * L + s * 0.35);
      box(ctx, -W - 0.4, H - 0.4, s * L - 0.1 * s, W + 0.4, H, s * L + s * 0.35);
      ctx.color(b ? "oklch(0.86 0.04 40)" : "oklch(0.5 0.09 35)");
    }
  }
  if (fine) { // pilasters down the long walls
    ctx.color(b ? "oklch(0.78 0.04 40)" : "oklch(0.45 0.08 35)");
    for (const z of [-18, -14, -10, -6, -2, 2, 6, 12, 16]) for (const s of [-1, 1]) {
      const doors = s > 0 ? SIDE_E : SIDE_W; if (doors.some((d) => Math.abs(d.m - z) < 2)) continue;
      box(ctx, s * W + s * 0.15, 0, z - 0.4, s * W + s * 0.45, H, z + 0.4);
    }
  }
  // roof: corrugated sheet on both slopes, a third of it fallen in
  ctx.albedo(tex(ctx, STEEL)); ctx.metalness(0.3); ctx.color(b ? "oklch(0.62 0.03 230)" : "oklch(0.36 0.02 240)");
  for (let z = -L - 0.6; z < L + 0.6; z += 2.4) {
    const z1 = Math.min(z + 2.4, L + 0.6), hole = z > -6 && z < 4.5;
    for (const s of [-1, 1]) {
      if (hole && s < 0) continue;
      if (hole && z > 0) continue;
      const xa = s * (W + 0.6), ya = H - 0.3;
      ctx.quad(xa, ya, z, 0, H + 3.05, z, 0, H + 3.05, z1, xa, ya, z1);
      ctx.quad(0, H + 2.95, z, xa, ya - 0.1, z, xa, ya - 0.1, z1, 0, H + 2.95, z1);
    }
  }
  // steel tie beams and a ridge skylight frame
  ctx.color("oklch(0.34 0.03 40)"); ctx.metalness(0.5);
  for (let z = -16; z <= 16; z += 4) box(ctx, -W, H - 0.35, z - 0.08, W, H - 0.1, z + 0.08);
  if (fine) for (let z = -16; z <= 16; z += 4) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x0 = s * i * 1.3, x1 = s * (i + 1) * 1.3; box(ctx, Math.min(x0, x1), H - 0.2 + (3 * (W - Math.abs(x1))) / W, z - 0.05, Math.max(x0, x1), H + (3 * (W - Math.abs(x0))) / W, z + 0.05); }
  // floor: concrete slab, two inspection pits with rails over them
  ctx.albedo(null); ctx.metalness(0); ctx.color("oklch(0.55 0.01 250)");
  box(ctx, -W, 0, -L, W, 0.04, L);
  for (const px of [-4.5, 4.5]) for (const [z0, z1] of [[-18, -7], [7, 18]]) {
    ctx.color("oklch(0.18 0.01 250)"); box(ctx, px - 0.6, 0.04, z0, px + 0.6, 0.06, z1);
    ctx.color("oklch(0.62 0.01 80)"); box(ctx, px - 0.9, 0.04, z0 - 0.3, px - 0.6, 0.12, z1 + 0.3); box(ctx, px + 0.6, 0.04, z0 - 0.3, px + 0.9, 0.12, z1 + 0.3);
    ctx.color("oklch(0.5 0.04 50)"); ctx.metalness(0.6);
    for (const rx of [-0.76, 0.76]) box(ctx, px + rx - 0.04, 0.12, z0 - 0.3, px + rx + 0.04, 0.26, z1 + 0.3);
    ctx.metalness(0);
    // the yellow-black edge paint
    if (fine) { ctx.color("oklch(0.8 0.15 90)"); box(ctx, px - 0.9, 0.12, z0 - 0.32, px + 0.9, 0.13, z0 - 0.2); box(ctx, px - 0.9, 0.12, z1 + 0.2, px + 0.9, 0.13, z1 + 0.32); }
  }
  // workbenches with vices and a lamp shade over each bench bay
  ctx.albedo(tex(ctx, WOOD, 1));
  for (const [bx, bz] of BENCHES) {
    ctx.color("oklch(0.45 0.04 55)"); box(ctx, bx - 0.4, 0.85, bz - 1.2, bx + 0.4, 0.95, bz + 1.2);
    ctx.color("oklch(0.3 0.02 240)"); ctx.albedo(null);
    for (const lz of [-1.1, 1.0]) box(ctx, bx - 0.35, 0, bz + lz - 0.05, bx + 0.35, 0.85, bz + lz + 0.05);
    box(ctx, bx - 0.35, 0.25, bz - 1.1, bx + 0.35, 0.3, bz + 1.1);
    if (fine) { ctx.color("oklch(0.4 0.1 145)"); box(ctx, bx - 0.15, 0.95, bz - 0.7, bx + 0.15, 1.15, bz - 0.4); }
    ctx.albedo(tex(ctx, WOOD, 1));
  }
  ctx.albedo(null);
  // hanging lamps (their light is the place's warm points)
  for (const [lx, lz] of [[0, -9], [0, 9], [-4, 16]]) {
    ctx.color("oklch(0.25 0.01 240)"); box(ctx, lx - 0.02, 4.4, lz - 0.02, lx + 0.02, H - 0.3, lz + 0.02);
    ctx.color("oklch(0.4 0.05 150)"); box(ctx, lx - 0.35, 4.2, lz - 0.35, lx + 0.35, 4.4, lz + 0.35);
    ctx.emissive(3, 1.8, 0.7); ctx.color("#ffc070"); box(ctx, lx - 0.15, 4.12, lz - 0.15, lx + 0.15, 4.2, lz + 0.15); ctx.emissive(null);
  }
  // a faded slogan board over the north gate
  if (fine) { ctx.color("oklch(0.5 0.12 28)"); box(ctx, -3.5, 7.3, -L - 0.32, 3.5, 8.1, -L - 0.26); ctx.color("oklch(0.85 0.03 90)"); for (let i = 0; i < 7; i++) box(ctx, -3.1 + i * 0.9, 7.5, -L - 0.34, -2.6 + i * 0.9, 7.9, -L - 0.32); }
}
export function collider(ctx) {
  return [
    ...archWallCollider("z", W, -L, L, H, T, SIDE_E),
    ...archWallCollider("z", -W, -L, L, H, T, SIDE_W),
    ...[-1, 1].flatMap((s) => archWallCollider("x", s * L, -W - T / 2, W + T / 2, H, T, GATE)),
    ...BENCHES.map(([bx, bz]) => cb(bx - 0.4, 0, bz - 1.2, bx + 0.4, 0.95, bz + 1.2)),
  ];
}
