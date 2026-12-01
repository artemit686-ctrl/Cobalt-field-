// ПОСЁЛОК НЕРПА, the square (ПЛОЩАДЬ). params.kind:
// sovet : two-storey сельсовет + school, 24×12, front (−Z) to the square; floors 0.6 / 4.0, flat roof 7.4; stair in the hall x 1.2..2.8 z −0.5..4.4
// shop  : brick магазин «ПРОДУКТЫ» 10×8, floor 0.5, counter, back storeroom (z 2..4), side door
// statue: the fisherman on his granite plinth
import { box, cylY, blob, painter, wall, wbox, roof, stairs, windows, win, h01 } from "./nerpa-kit.js";

function slabWithHole(ctx, x0, z0, x1, z1, y0, y1, hx0, hz0, hx1, hz1) {
  box(ctx, x0, y0, z0, hx0, y1, z1); box(ctx, hx1, y0, z0, x1, y1, z1);
  box(ctx, hx0, y0, z0, hx1, y1, hz0); box(ctx, hx0, y0, hz1, hx1, y1, z1);
}
function sovet(ctx, p, solid) {
  const P = painter(ctx, solid), F = 0.6, F2 = 4.0, H = 7.4, t = 0.35, X = 12, Z = 6, e = t / 2;
  P.mat("conc"); box(ctx, -X - 0.25, -0.9, -Z - 0.25, X + 0.25, F - 0.03, Z + 0.25);
  P.col("oklch(0.42 0.05 40)", 0, 0.6); box(ctx, -X + e, F - 0.03, -Z + e, X - e, F, Z - e);
  const W = (a, b) => win(a - 0.75, a + 0.75, b + 0.9, b + 2.6, { broken: true, frame: "oklch(0.82 0.01 90)" });
  const front = [{ a0: -1.1, a1: 1.1, y0: F, y1: F + 2.8 }], back = [{ a0: -1.6, a1: -0.5, y0: F, y1: F + 2.2 }], side = [];
  for (const b of [F, F2]) {
    for (const a of [-10, -7.4, -4.8, 4.8, 7.4, 10]) { front.push(W(a, b)); back.push(W(a, b)); }
    for (const a of [-3, 0, 3]) side.push(W(a, b));
  }
  front.push(W(0, F2));
  P.mat("plaster");
  wall(ctx, "x", -Z, -X - e, X + e, F, H, front, t); wall(ctx, "x", Z, -X - e, X + e, F, H, back, t);
  wall(ctx, "z", -X, -Z + e, Z - e, F, H, side, t); wall(ctx, "z", X, -Z + e, Z - e, F, H, side, t);
  windows(ctx, P, "x", -Z, -1, front, t, false, 1); windows(ctx, P, "x", Z, 1, back, t, false, 40);
  windows(ctx, P, "z", -X, -1, side, t, false, 70); windows(ctx, P, "z", X, 1, side, t, false, 90);
  if (P.mid) { // white pilasters, cornice band between floors, brick plinth band, crown cornice
    P.col("oklch(0.86 0.01 90)", 0, 0.85);
    for (const a of [-12, -6.1, -2.2, 2.2, 6.1, 12]) for (const z of [-Z - e, Z + e]) box(ctx, a - 0.3, F, z - 0.08, a + 0.3, H, z + 0.08);
    box(ctx, -X - e - 0.08, F2 - 0.15, -Z - e - 0.1, X + e + 0.08, F2 + 0.1, -Z - e); box(ctx, -X - e - 0.08, F2 - 0.15, Z + e, X + e + 0.08, F2 + 0.1, Z + e + 0.1);
    box(ctx, -X - e - 0.2, H - 0.3, -Z - e - 0.2, X + e + 0.2, H - 0.1, Z + e + 0.2);
    P.mat("brick"); box(ctx, -X - e - 0.04, 0, -Z - e - 0.04, X + e + 0.04, F + 0.2, -Z - e);
  }
  // partitions: hall x −3..3, wings split at ±7.4; doorways into the wings near the front, between wing rooms at the back
  P.col("oklch(0.8 0.04 95)", 0, 0.9);
  for (const b of [F, F2]) {
    const top = b === F ? F2 - 0.2 : H - 0.25;
    for (const x of [-3, 3]) wall(ctx, "z", x, -Z + e, Z - e, b, top, [{ a0: -3.6, a1: -2.4, y0: b, y1: b + 2.15 }], 0.15);
    for (const x of [-7.4, 7.4]) wall(ctx, "z", x, -Z + e, Z - e, b, top, [{ a0: 1.8, a1: 3.0, y0: b, y1: b + 2.15 }], 0.15);
  }
  P.mat("conc"); slabWithHole(ctx, -X + e, -Z + e, X - e, Z - e, F2 - 0.2, F2, 1.2, -0.5, 2.85, 4.42);
  P.col("oklch(0.42 0.05 40)", 0, 0.6); if (!solid) slabWithHole(ctx, -X + e, -Z + e, X - e, Z - e, F2, F2 + 0.01, 1.2, -0.5, 2.85, 4.42);
  P.mat("conc"); stairs(ctx, "z", -0.5, 1, 1.2, 2.8, F, F2, 0.27);
  P.col("oklch(0.3 0.02 250)", 0.5, 0.5); box(ctx, 1.12, F2, -0.55, 1.2, F2 + 1.0, 4.42); box(ctx, 1.12, F2, -0.6, 2.85, F2 + 1.0, -0.5); box(ctx, 2.85, F2, -0.5, 2.93, F2 + 1.0, 2.5);
  P.mat("conc"); box(ctx, -X - e, H - 0.25, -Z - e, X + e, H, Z + e);
  for (const [x0, z0, x1, z1] of [[-X - e, -Z - e, X + e, -Z + 0.05], [-X - e, Z - 0.05, X + e, Z + e], [-X - e, -Z, -X + 0.05, Z], [X - 0.05, -Z, X + e, Z]]) box(ctx, x0, H, z0, x1, H + 0.55, z1);
  // porch: steps, landing, canopy on two columns
  P.mat("conc"); box(ctx, -2.4, -0.5, -7.3, 2.4, F, -Z - e); stairs(ctx, "z", -8.2, 1, -2.4, 2.4, 0, F, 0.3, -0.5);
  if (!solid) { box(ctx, -2.6, F + 3.05, -7.6, 2.6, F + 3.3, -Z - e); P.col("oklch(0.86 0.01 90)"); cylY(ctx, -2.1, -7.2, 0.18, F, F + 3.05, 10); cylY(ctx, 2.1, -7.2, 0.18, F, F + 3.05, 10); }
  else { box(ctx, -2.3, F, -7.4, -1.9, F + 3, -7.0); box(ctx, 1.9, F, -7.4, 2.3, F + 3, -7.0); }
  if (!solid) { P.col("oklch(0.35 0.05 30)"); box(ctx, -1.08, F, -5.95, -0.95, F + 2.75, -4.9); box(ctx, 0.95, F, -5.95, 1.08, F + 2.75, -4.9); }
  // classroom (west wing front room): desks in rows, a blackboard; office (east): desks, a cabinet; upstairs: library shelves
  P.col("oklch(0.45 0.06 60)", 0, 0.8);
  for (const x of [-11.2, -9.6]) for (const z of [-3.6, -1.8, 0, 1.8]) box(ctx, x, F, z, x + 1.2, F + 0.75, z + 0.5);
  box(ctx, 4.0, F, 3.5, 6.2, F + 0.78, 4.4); box(ctx, 8.4, F, -5.6, 11.6, F + 1.9, -5.15);
  box(ctx, -11.75, F2, -5.6, -11.3, F2 + 2.0, -1.0); box(ctx, -6.9, F2, 4.9, -3.4, F2 + 2.0, 5.7); box(ctx, 7.9, F2, -2.0, 9.9, F2 + 0.78, -1.0);
  if (!solid) { P.col("oklch(0.25 0.04 150)", 0, 0.5); box(ctx, -11.8, F + 1.0, -2.2, -11.78, F + 2.2, 2.2); P.col("oklch(0.55 0.15 25)"); box(ctx, -0.6, F2 + 1.2, -5.82, 0.6, F2 + 2.6, -5.8); }
}
function shop(ctx, p, solid) {
  const P = painter(ctx, solid), F = 0.5, H = 4.0, t = 0.3, e = t / 2;
  P.mat("conc"); box(ctx, -5.2, -0.8, -4.2, 5.2, F - 0.02, 4.2);
  P.col("oklch(0.5 0.02 80)", 0, 0.8); box(ctx, -5 + e, F - 0.02, -4 + e, 5 - e, F, 4 - e);
  const front = [{ a0: -0.8, a1: 0.8, y0: F, y1: F + 2.3 }, win(-4.1, -1.4, F + 0.8, F + 2.5, { broken: true }), win(1.4, 4.1, F + 0.8, F + 2.5, { broken: true })];
  const east = [{ a0: 2.4, a1: 3.4, y0: F, y1: F + 2.15 }, win(-2.5, -1.1, F + 1.3, F + 2.3)], west = [win(-2, -0.8, F + 1.3, F + 2.3)];
  P.mat("brick"); wall(ctx, "x", -4, -5 - e, 5 + e, F, H, front, t); wall(ctx, "x", 4, -5 - e, 5 + e, F, H, [], t);
  wall(ctx, "z", 5, -4 + e, 4 - e, F, H, east, t); wall(ctx, "z", -5, -4 + e, 4 - e, F, H, west, t);
  windows(ctx, P, "x", -4, -1, front, t, false, 3); windows(ctx, P, "z", 5, 1, east, t, false, 4); windows(ctx, P, "z", -5, -1, west, t, false, 5);
  P.mat("conc"); box(ctx, -5.3, H - 0.2, -4.4, 5.3, H, 4.3); box(ctx, -5.3, H, -4.4, 5.3, H + 0.4, -4.15);
  box(ctx, -1.4, 0, -5.0, 1.4, F, -4.15);
  if (!solid) { P.col("oklch(0.88 0.02 90)"); box(ctx, -5.2, H - 0.6, -4.35, 5.2, H - 0.2, -4.18); P.mat("rust"); box(ctx, -2.2, H - 0.3, -5.6, 2.2, H - 0.22, -4.15); }
  P.col("oklch(0.7 0.03 90)", 0, 0.8); wall(ctx, "x", 2, -5 + e, 5 - e, F, H - 0.2, [{ a0: -3.6, a1: -2.6, y0: F, y1: F + 2.1 }], 0.12);
  P.col("oklch(0.48 0.05 50)", 0, 0.7); box(ctx, -4.2, F, 0.3, 3.0, F + 1.0, 0.9); box(ctx, -4.8, F, 1.4, 4.8, F + 1.9, 1.85);
  if (!solid) { P.col("oklch(0.55 0.02 220 / 0.5)", 0.2, 0.1); box(ctx, -4.2, F + 1.0, 0.35, 0.5, F + 1.35, 0.85); P.col("oklch(0.6 0.1 60)"); for (let i = 0; i < 10; i++) box(ctx, -4.6 + i * 0.9, F + 1.0, 1.45, -4.3 + i * 0.9, F + 1.25, 1.75); }
  P.col("oklch(0.3 0.02 60)"); box(ctx, 3.6, 0, 3.1, 4.6, F, 3.0 + 0.1);
  stairs(ctx, "x", 6.1, -1, 2.3, 3.5, 0, F, 0.3, 0);
}
function statue(ctx, p, solid) {
  const P = painter(ctx, solid);
  P.col("oklch(0.42 0.01 30)", 0, 0.6); box(ctx, -1.8, 0, -1.8, 1.8, 0.3, 1.8); box(ctx, -1.4, 0.3, -1.4, 1.4, 0.6, 1.4);
  P.col("oklch(0.32 0.02 20)", 0, 0.45); box(ctx, -0.95, 0.6, -0.95, 0.95, 2.8, 0.95); box(ctx, -1.1, 2.8, -1.1, 1.1, 3.0, 1.1);
  if (solid) return;
  if (P.mid) { P.col("oklch(0.62 0.08 85)", 0.8, 0.35); box(ctx, -0.7, 1.4, -0.97, 0.7, 2.0, -0.95); }
  const B = () => P.col("oklch(0.4 0.05 165)", 0.65, 0.5);
  B(); // the fisherman: boots, oilskin coat, raised arm with the net, sou'wester
  cylY(ctx, -0.22, 0, 0.17, 3.0, 3.9, 8); cylY(ctx, 0.22, 0.05, 0.17, 3.0, 3.9, 8);
  const coat = (y, r) => blob(ctx, 0, y, 0, r, 0.45, r * 0.8, 10, 5);
  coat(4.1, 0.52); coat(4.6, 0.5); blob(ctx, 0, 5.15, 0, 0.55, 0.42, 0.38, 10, 5);
  blob(ctx, 0, 5.72, -0.03, 0.17, 0.22, 0.18, 8, 5);
  P.col("oklch(0.35 0.05 165)", 0.65, 0.5); blob(ctx, 0, 5.9, 0.02, 0.33, 0.1, 0.36, 10, 4);
  B(); // arms: left down on the coat, right up shading the eyes toward the sea
  cylY(ctx, -0.55, 0, 0.12, 4.4, 5.25, 8);
  for (let i = 0; i < 6; i++) { const u = i / 6; blob(ctx, 0.5 + u * 0.15, 5.2 + u * 0.55, -0.1 - u * 0.25, 0.13, 0.13, 0.13, 6, 3); }
  P.col("oklch(0.33 0.04 160)", 0.6, 0.55); // the net over the left shoulder, hanging to the boots
  for (let i = 0; i < 5; i++) blob(ctx, -0.5 - i * 0.03, 4.9 - i * 0.35, 0.25, 0.22, 0.25, 0.12, 6, 3);
}
export function geometry(ctx) {
  const p = ctx.params ?? {};
  if (p.kind === "sovet") return sovet(ctx, p, false);
  if (p.kind === "shop") return shop(ctx, p, false);
  if (p.kind === "statue") return statue(ctx, p, false);
}
export function collider(ctx) {
  const p = ctx.params ?? {};
  if (p.kind === "sovet") return sovet(ctx, p, true);
  if (p.kind === "shop") return shop(ctx, p, true);
  if (p.kind === "statue") return statue(ctx, p, true);
  return null;
}
