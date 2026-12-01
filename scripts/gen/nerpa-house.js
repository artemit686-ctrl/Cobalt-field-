// ПОСЁЛОК НЕРПА, the wooden slope (СЛОБОДА) and shore sheds. params.kind:
// izba   : Pomor log house 7×6, tall: floor 0.6, knee walls to an attic room (floor 3.45) up a stair in the сени; porch, stove,
//          carved наличники. params.paint (наличник colour), params.shutter, params.seed, params.keeper (lighthouse keeper's red roof)
// barrack: two-storey plank-clad house 12×8, floors 0.5 / 3.5, central stair hall, four rooms
// shed   : boat shed 10×7, floor 0.15, wide gate, loft (2.4) up a side stair, a boat on blocks inside
import { box, cylY, cylZ, h01, painter, wall, wbox, roof, stairs, windows, win } from "./nerpa-kit.js";

function logs(ctx, P, axis, c, a0, a1, y0, y1, out, t) { // log courses: a dark seam every 0.24 on the outside face
  if (!P.mid) return;
  P.col("oklch(0.24 0.02 55)", 0, 1);
  for (let y = y0 + 0.24; y < y1 - 0.05; y += 0.24) wbox(ctx, axis, c, a0, y - 0.015, out * t / 2, a1, y + 0.015, out * (t / 2 + 0.012));
}
function logEnds(ctx, P, x, z, y0, y1) { // round log ends sticking out of a corner ("в обло")
  if (!P.fine) return;
  P.mat("log");
  for (let y = y0 + 0.12, i = 0; y < y1; y += 0.24, i++) {
    if (i % 2) cylZ(ctx, x, y, 0.12, z - 0.28, z + 0.28, 6, true);
    else { box(ctx, x - 0.28, y - 0.1, z - 0.1, x + 0.28, y + 0.1, z + 0.1); }
  }
}
function izba(ctx, p, solid) {
  const P = painter(ctx, solid), sd = p.seed ?? 1;
  const F = 0.6, W = 3.3, AF = 3.45, K = 4.55, R = 7.2, t = 0.25;
  const paint = p.paint ?? ["oklch(0.55 0.09 240)", "oklch(0.88 0.02 95)", "oklch(0.5 0.1 150)", "oklch(0.52 0.12 30)"][Math.floor(h01(sd) * 4)];
  const shutter = p.shutter ?? (h01(sd * 3) > 0.5 ? "oklch(0.42 0.06 150)" : "oklch(0.45 0.05 50)");
  const W2 = (a0, a1, y0, y1) => win(a0, a1, y0, y1, { paint, shutter, broken: true });
  // footing: stone-and-concrete plinth run into the ground, plank floor on it
  P.mat("conc"); box(ctx, -3.62, -0.8, -3.12, 3.62, F - 0.03, 3.12);
  P.mat("plank"); box(ctx, -3.375, F - 0.03, -2.875, 3.375, F, 2.875);
  // log walls up to the knee of the attic; gables above
  const front = [{ a0: -2.9, a1: -1.8, y0: F, y1: F + 2.2 }, W2(0.2, 1.1, F + 0.9, F + 2.0), W2(2.0, 2.9, F + 0.9, F + 2.0)];
  const back = [W2(-0.3, 0.6, F + 0.9, F + 2.0), W2(-2.9, -2.3, F + 1.3, F + 1.8), W2(0.8, 1.7, AF + 0.15, AF + 0.95)];
  const east = [W2(-1.9, -1.0, F + 0.9, F + 2.0), W2(0.0, 0.9, F + 0.9, F + 2.0)];
  const west = [W2(0.5, 1.0, F + 1.3, F + 1.8)];
  const gE = [W2(-0.5, 0.5, AF + 0.5, AF + 1.6)], gW = [W2(-0.4, 0.4, AF + 0.6, AF + 1.5)];
  const gable = (a) => K + (R - 0.25 - K) * Math.max(0, 1 - Math.abs(a) / 3.125);
  P.mat("log");
  wall(ctx, "x", -3, -3.5, 3.5, F, K, front, t); wall(ctx, "x", 3, -3.5, 3.5, F, K, back.slice(0, 2), t);
  wall(ctx, "z", 3.5, -2.875, 2.875, F, R, [...east, ...gE], t, gable); wall(ctx, "z", -3.5, -2.875, 2.875, F, R, [...west, ...gW], t, gable);
  logs(ctx, P, "x", -3, -3.5, 3.5, F, K, -1, t); logs(ctx, P, "x", 3, -3.5, 3.5, F, K, 1, t);
  logs(ctx, P, "z", 3.5, -2.875, 2.875, F, K, 1, t); logs(ctx, P, "z", -3.5, -2.875, 2.875, F, K, -1, t);
  for (const x of [-3.5, 3.5]) for (const z of [-3, 3]) logEnds(ctx, P, x, z, F, K);
  if (P.mid) { P.mat("grey"); for (const x of [-3.5, 3.5]) wbox(ctx, "z", x, -2.9, K, Math.sign(x) * t / 2, 2.9, K + 0.12, Math.sign(x) * (t / 2 + 0.03)); } // gable boarding seam
  windows(ctx, P, "x", -3, -1, front, t, true, sd); windows(ctx, P, "x", 3, 1, back.slice(0, 2), t, true, sd + 9);
  windows(ctx, P, "z", 3.5, 1, [...east, ...gE], t, true, sd + 17); windows(ctx, P, "z", -3.5, -1, [...west, ...gW], t, true, sd + 23);
  // inside: partition with a doorway between сени and the room
  P.mat("plank"); wall(ctx, "z", -1.2, -2.875, 2.875, F, W, [{ a0: -2.6, a1: -1.5, y0: F, y1: F + 2.1 }], 0.1);
  // ceiling = attic floor, stairwell hole over the сени stair
  P.mat("plank"); box(ctx, -2.15, W, -2.875, 3.375, AF, 2.875); box(ctx, -3.375, W, -2.875, -2.15, AF, -1.0);
  P.mat("grey"); stairs(ctx, "z", -1.5, 1, -3.2, -2.2, F, AF, 0.25);
  P.col("oklch(0.3 0.03 50)"); box(ctx, -2.2, AF, -0.6, -2.12, AF + 0.9, 2.875); // attic guard rail by the stair hole
  // stove: whitewashed brick, its chimney through the roof
  P.mat("plaster"); box(ctx, 2.2, F, 1.6, 3.375, F + 2.0, 2.875);
  P.mat("brick"); box(ctx, 2.55, F + 2.0, 1.95, 3.1, AF, 2.5); box(ctx, 2.55, AF, 1.95, 3.1, R + 0.6, 2.5);
  if (!solid) { P.col("oklch(0.12 0.01 40)"); box(ctx, 2.5, F + 0.5, 1.58, 3.0, F + 0.95, 1.6); P.col("oklch(0.35 0.03 40)", 0.6, 0.6); box(ctx, 2.45, F + 0.95, 1.55, 3.05, F + 1.0, 1.62); }
  // furniture: table + bench by the windows, bed in the back corner (low cover)
  P.mat("plank"); box(ctx, 0.3, F + 0.72, -2.6, 1.9, F + 0.78, -1.8);
  if (!solid) { for (const x of [0.4, 1.8]) for (const z of [-2.55, -1.85]) box(ctx, x - 0.03, F, z - 0.03, x + 0.03, F + 0.72, z + 0.03); box(ctx, 2.9, F + 0.42, -2.7, 3.3, F + 0.47, 0.4); }
  P.col("oklch(0.42 0.05 30)"); box(ctx, -1.0, F, 1.9, 0.9, F + 0.5, 2.85);
  // roof: corrugated slate (keeper: red-painted iron), ridge along x, overhangs, ridge cap, fascia boards
  if (p.keeper) P.col("oklch(0.42 0.11 30)", 0.4, 0.6); else P.mat("slate");
  roof(ctx, "x", -4.0, 4.0, 0, 3.75, R - 3.75 * 0.77, R, 0.12);
  if (!solid) { P.col("oklch(0.38 0.01 90)", 0.3, 0.6); box(ctx, -4.0, R - 0.04, -0.14, 4.0, R + 0.16, 0.14); }
  if (P.fine) { P.mat("grey"); for (const s of [-1, 1]) wbox(ctx, "x", s * 3.9, -0.02, R - 3.75 * 0.77 - 0.25, -3.75, 0.02, R, 3.75); }
  // porch: deck, steps, posts, canopy, rail
  P.mat("grey"); box(ctx, -3.3, -0.5, -4.3, -1.4, F, -3.125);
  stairs(ctx, "z", -5.14, 1, -3.2, -1.5, 0, F, 0.28, -0.5);
  if (!solid) {
    for (const x of [-3.25, -1.45]) box(ctx, x - 0.06, F, -4.28, x + 0.06, F + 2.45, -4.16);
    P.mat("slate"); hex(ctx, (i, j, k) => [i ? -1.25 : -3.45, F + 2.45 + j * 0.08 + (1 - k) * 0.35, k ? -4.55 : -3.13]);
  }
  P.mat("grey"); box(ctx, -1.47, F, -4.3, -1.4, F + 0.9, -3.15);
  // the front door leaf, swung open inside against the wall
  if (!solid) { P.col("oklch(0.36 0.04 45)"); box(ctx, -2.92, F, -2.86, -2.86, F + 2.15, -1.8); }
}
import { hex } from "./nerpa-kit.js";

function barrack(ctx, p, solid) {
  const P = painter(ctx, solid), sd = p.seed ?? 3;
  const F = 0.5, F2 = 3.5, H = 6.3, t = 0.22, R = 8.3;
  const paint = p.paint ?? "oklch(0.52 0.06 145)";
  P.mat("conc"); box(ctx, -6.12, -0.8, -4.12, 6.12, F - 0.03, 4.12);
  P.mat("plank"); box(ctx, -5.9, F - 0.03, -3.9, 5.9, F, 3.9);
  const W = (a0, a1, y0) => win(a0, a1, y0, y0 + 1.3, { paint: "oklch(0.88 0.01 90)", frame: "oklch(0.9 0.01 90)", broken: true });
  const front = [{ a0: -0.6, a1: 0.6, y0: F, y1: F + 2.25 }], back = [], side = [];
  for (const b of [F, F2]) {
    for (const x of [-4.4, -2.6, 2.6, 4.4]) front.push(W(x - 0.5, x + 0.5, b + 0.8)), back.push(W(x - 0.5, x + 0.5, b + 0.8));
    side.push(W(-1.8, -0.8, b + 0.8), W(0.8, 1.8, b + 0.8));
    if (b === F2) front.push(W(-0.5, 0.5, b + 0.8));
  }
  back.push(W(-0.4, 0.4, F + 1.8));
  if (!solid) { // plank cladding painted green, peeling
    ctx.albedo(ctx.lod <= 1 && ctx.quality !== "low" ? "cdn/texture-weathered-wood-planks.png" : null); ctx.color(ctx.lod <= 1 ? "oklch(0.8 0.06 150)" : paint); ctx.roughness(0.92); ctx.metalness(0);
  }
  wall(ctx, "x", -4, -6, 6, F, H, front, t); wall(ctx, "x", 4, -6, 6, F, H, back, t);
  const gable = (a) => H + (R - 0.25 - H) * Math.max(0, 1 - Math.abs(a) / 4.1);
  wall(ctx, "z", -6, -3.89, 3.89, F, R, side, t, gable); wall(ctx, "z", 6, -3.89, 3.89, F, R, side, t, gable);
  windows(ctx, P, "x", -4, -1, front, t, false, sd); windows(ctx, P, "x", 4, 1, back, t, false, sd + 30);
  windows(ctx, P, "z", -6, -1, side, t, false, sd + 50); windows(ctx, P, "z", 6, 1, side, t, false, sd + 60);
  if (P.mid) { P.col("oklch(0.88 0.01 90)"); for (const x of [-6, 6]) for (const z of [-4, 4]) box(ctx, x - 0.15, F, z - 0.15, x + 0.15, H, z + 0.15); box(ctx, -6.1, F2 - 0.15, -4.14, 6.1, F2, -4.1); }
  // inside: partitions on both floors, second floor slab with the stair hole, the stair, rails
  P.mat("plank");
  for (const b of [F, F2]) for (const x of [-1.3, 1.3]) wall(ctx, "z", x, -3.89, 3.89, b, b === F ? F2 - 0.15 : H, [{ a0: -3.0, a1: -1.9, y0: b, y1: b + 2.1 }], 0.1);
  box(ctx, -5.89, F2 - 0.15, -3.89, -1.25, F2, 3.89); box(ctx, 0.05, F2 - 0.15, -3.89, 5.89, F2, 3.89);
  box(ctx, -1.25, F2 - 0.15, -3.89, 0.05, F2, -1.2); box(ctx, -1.25, F2 - 0.15, 3.42, 0.05, F2, 3.89);
  box(ctx, -5.89, H - 0.12, -3.89, 5.89, H, 3.89); // attic floor = ceiling
  P.mat("grey"); stairs(ctx, "z", -0.85, 1, -1.2, 0, F, F2, 0.27);
  P.col("oklch(0.3 0.03 40)"); box(ctx, 0.05, F2, -1.2, 0.11, F2 + 0.95, 3.0); box(ctx, -1.25, F2, -1.26, 0.05, F2 + 0.95, -1.2);
  // rooms: a wardrobe, beds, a table (cover)
  P.col("oklch(0.38 0.04 50)");
  box(ctx, -5.7, F, 2.6, -3.3, F + 0.55, 3.75); box(ctx, 3.3, F2, 2.6, 5.7, F2 + 0.55, 3.75); box(ctx, 3.0, F, -1.2, 4.6, F + 0.78, -0.4);
  // roof: rusty iron sheets, ridge along x
  P.mat("rust"); roof(ctx, "x", -6.5, 6.5, 0, 4.7, R - 4.7 * 0.5, R, 0.1);
  if (!solid) { P.col("oklch(0.3 0.02 50)", 0.5, 0.6); box(ctx, -6.5, R - 0.03, -0.12, 6.5, R + 0.12, 0.12); P.mat("brick"); box(ctx, 2.6, R - 1.6, 1.0, 3.2, R + 0.9, 1.6); }
  // porch: steps and a small gable hood over the door
  P.mat("conc"); stairs(ctx, "z", -5.0, 1, -1.0, 1.0, 0, F, 0.3, -0.5); box(ctx, -1.0, -0.5, -4.2, 1.0, F, -4.1);
  if (!solid) { P.mat("rust"); roof(ctx, "z", -4.1, -5.1, 0, 1.0, F + 2.55, F + 2.95, 0.06); P.col("oklch(0.32 0.03 45)"); box(ctx, -0.6, F, -3.92, 0.6, F + 2.25, -3.86); }
}
function shed(ctx, p, solid) {
  const P = painter(ctx, solid), F = 0.15, H = 4.2, R = 6.4, t = 0.12, L = 2.4;
  P.mat("grey"); box(ctx, -4.94, -0.4, -3.44, 4.94, F, 3.44);
  const front = [{ a0: -2.0, a1: 2.0, y0: F, y1: 3.0 }], east = [{ a0: 1.0, a1: 2.1, y0: F, y1: F + 2.15 }];
  wall(ctx, "x", -3.5, -5, 5, F, H, front, t); wall(ctx, "x", 3.5, -5, 5, F, H, [win(-1, 0, 2.7, 3.4)], t);
  const gable = (a) => H + (R - 0.2 - H) * Math.max(0, 1 - Math.abs(a) / 3.56);
  wall(ctx, "z", -5, -3.44, 3.44, F, R, [win(-0.4, 0.4, 4.3, 5.0)], t, gable); wall(ctx, "z", 5, -3.44, 3.44, F, R, east, t, gable);
  windows(ctx, P, "x", 3.5, 1, [win(-1, 0, 2.7, 3.4)], t, false, 5); windows(ctx, P, "z", -5, -1, [win(-0.4, 0.4, 4.3, 5.0)], t, false, 6);
  if (P.mid) { P.col("oklch(0.3 0.02 60)"); for (const x of [-4.2, -3, -1.0, 1.0, 3, 4.2]) for (const z of [-3.5, 3.5]) box(ctx, x - 0.05, F, z - 0.1, x + 0.05, H, z + 0.1); } // battens
  // gate leaves: one hanging open outward, the other half-shut
  if (!solid) { P.mat("plank"); box(ctx, -2.0, F + 0.05, -5.5, -1.9, 2.95, -3.56); }
  P.mat("plank"); box(ctx, 0.4, F + 0.05, -3.75, 2.0, 2.95, -3.62);
  // loft over the back, its stair along the front of it
  P.mat("plank"); box(ctx, -4.94, L - 0.15, 1.2, 4.94, L, 3.44);
  P.mat("grey"); stairs(ctx, "x", 4.7, -1, 0.2, 1.15, F, L, 0.27);
  P.col("oklch(0.32 0.03 45)"); box(ctx, -4.9, L, 1.2, 1.0, L + 0.95, 1.26); box(ctx, 2.0, L, 1.2, 4.9, L + 0.95, 1.26);
  // inside: a доры boat on blocks, workbench, barrels (cover)
  if (!solid) boatMesh(ctx, P, 0, F + 0.5, -1.4, 5.6, 1.7);
  P.col("oklch(0.3 0.01 60)"); box(ctx, -1.2, F, -2.0, -0.7, F + 0.5, -0.8); box(ctx, 0.9, F, -2.0, 1.4, F + 0.5, -0.8);
  if (solid) box(ctx, -2.8, F, -2.2, 2.8, F + 1.4, -0.6);
  P.col("oklch(0.4 0.04 50)"); box(ctx, -4.85, F, -2.8, -4.1, F + 0.9, 0.5);
  if (!solid) { P.col("oklch(0.3 0.05 45)", 0.5, 0.5); cylY(ctx, 4.3, -2.8, 0.3, F, F + 0.9, 10); cylY(ctx, 4.3, -2.1, 0.3, F, F + 0.9, 10); P.col("oklch(0.5 0.03 100)"); box(ctx, -4.6, L, 2.4, -1.5, L + 0.45, 3.3); }
  P.mat("rust"); roof(ctx, "x", -5.4, 5.4, 0, 4.0, R - 4.0 * 0.6, R, 0.08);
}
// a clinker-built boat hull along x: length L, beam B, keel at y, centre (x, z)
export function boatMesh(ctx, P, x, y, z, L, B, colour = "oklch(0.5 0.06 230)") {
  const N = 8, prof = (u) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.2)), 0.6);
  const H = B * 0.45;
  P.col(colour, 0, 0.85);
  for (let i = 0; i < N; i++) {
    const u0 = -1 + (2 * i) / N, u1 = -1 + (2 * (i + 1)) / N, w0 = prof(u0) * B / 2, w1 = prof(u1) * B / 2;
    const xa = x + u0 * L / 2, xb = x + u1 * L / 2, sh0 = Math.pow(Math.abs(u0), 3) * 0.3, sh1 = Math.pow(Math.abs(u1), 3) * 0.3;
    for (const s of [-1, 1]) {
      ctx.quad(xa, y + H + sh0, z + s * w0, xb, y + H + sh1, z + s * w1, xb, y + 0.15, z + s * w1 * 0.55, xa, y + 0.15, z + s * w0 * 0.55);
      ctx.quad(xa, y + 0.15, z + s * w0 * 0.55, xb, y + 0.15, z + s * w1 * 0.55, xb, y, z, xa, y, z);
    }
  }
  P.col("oklch(0.85 0.01 90)"); for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const u0 = -1 + (2 * i) / N, u1 = -1 + (2 * (i + 1)) / N; ctx.quad(x + u0 * L / 2, y + H + Math.pow(Math.abs(u0), 3) * 0.3 + 0.05, z + s * prof(u0) * B / 2, x + u1 * L / 2, y + H + Math.pow(Math.abs(u1), 3) * 0.3 + 0.05, z + s * prof(u1) * B / 2, x + u1 * L / 2, y + H + Math.pow(Math.abs(u1), 3) * 0.3 - 0.06, z + s * prof(u1) * B / 2, x + u0 * L / 2, y + H + Math.pow(Math.abs(u0), 3) * 0.3 - 0.06, z + s * prof(u0) * B / 2); }
  P.mat("grey"); for (const u of [-0.35, 0, 0.35]) box(ctx, x + u * L / 2 - 0.12, y + H * 0.55, z - prof(u) * B / 2 + 0.05, x + u * L / 2 + 0.12, y + H * 0.62, z + prof(u) * B / 2 - 0.05);
}

export function geometry(ctx) {
  const p = ctx.params ?? {};
  ctx.roughness(0.95);
  switch (p.kind) {
    case "izba": return izba(ctx, p, false);
    case "barrack": return barrack(ctx, p, false);
    case "shed": return shed(ctx, p, false);
  }
}
export function collider(ctx) {
  const p = ctx.params ?? {};
  switch (p.kind) {
    case "izba": return izba(ctx, p, true);
    case "barrack": return barrack(ctx, p, true);
    case "shed": return shed(ctx, p, true);
  }
  return null;
}
