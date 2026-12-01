// ТУМАННАЯ ГАВАНЬ big pieces, one scripted geometry each, params.kind picks:
// crane (ship-to-shore gantry, local +z to the sea, rails at z 0 and 18), tower (tower crane at the БАШНЯ КРАНА exit),
// quay (wall face at local z 0..0.9 over x0..x1, coping top 0.25), pier (deck x ±4.5, z 0..30, top 0.25),
// boat (patrol boat at the waterline, bow +z, deck 1.6), train (cars along +z from z 0, string of L B G T F), tracks (xs, z0..z1).
import { box, cylY, cylZ, cylX, B, qo, beam, lattice, painter, h01, railing } from "./gavan-lib.js";
const ORANGE = "oklch(0.6 0.14 48)", GREY = "oklch(0.55 0.01 240)", DARK = "oklch(0.25 0.01 240)";

function crane(ctx, p, solid) {
  const P = painter(ctx, solid), LX = 9, Z1 = 18, TOP = 28;
  P.tex("rust"); P.col(ORANGE); P.met(0.5, 0.6);
  for (const x of [-LX, LX]) for (const z of [0, Z1]) {
    box(ctx, x - 0.65, 1.6, z - 0.65, x + 0.65, TOP, z + 0.65);
    P.col(DARK); box(ctx, x - 2.4, 0.15, z - 0.75, x + 2.4, 1.6, z + 0.75); P.col(ORANGE); // bogie
    if (P.mid) { P.tex(null); P.col("oklch(0.2 0 0)"); for (const dx of [-1.6, -0.55, 0.55, 1.6]) cylZ(ctx, x + dx, 0.45, 0.42, z - 0.8, z + 0.8, 10); P.tex("rust"); P.col(ORANGE);
      P.col("oklch(0.8 0.15 90)"); for (let i = 0; i < 4; i++) box(ctx, x - 0.67, 2 + i * 1.2, z - 0.67, x + 0.67, 2.6 + i * 1.2, z + 0.67); P.col(ORANGE); } // hazard bands
  }
  if (solid) return;
  // portal beams, upper sill, side braces
  for (const z of [0, Z1]) box(ctx, -LX - 0.7, TOP, z - 0.8, LX + 0.7, TOP + 2, z + 0.8);
  for (const x of [-LX, LX]) { box(ctx, x - 0.7, TOP, -0.8, x + 0.7, TOP + 2, Z1 + 0.8); box(ctx, x - 0.4, 12, 0, x + 0.4, 12.8, Z1);
    beam(ctx, [x, 12.8, 0.5], [x, TOP, Z1 - 0.5], 0.25); beam(ctx, [x, 12.8, Z1 - 0.5], [x, TOP, 0.5], 0.25); }
  // boom: two box girders from backreach to tip
  const BY = TOP + 4, zb0 = -16, zb1 = 58;
  for (const x of [-2.6, 2.6]) box(ctx, x - 0.6, BY, zb0, x + 0.6, BY + 2.2, zb1);
  for (const x of [-LX, LX]) { beam(ctx, [x, TOP + 2, 0], [x * 0.35, BY, -4], 0.35); beam(ctx, [x, TOP + 2, Z1], [x * 0.35, BY, Z1 + 4], 0.35); }
  if (P.mid) for (let z = zb0 + 2; z < zb1; z += 4) box(ctx, -2.6, BY + 1.9, z - 0.15, 2.6, BY + 2.2, z + 0.15);
  // A-frame and stays
  const AY = BY + 16, AZ = 6;
  for (const x of [-2.6, 2.6]) { beam(ctx, [x, BY + 2.2, 0], [x * 0.5, AY, AZ], 0.4); beam(ctx, [x, BY + 2.2, 12], [x * 0.5, AY, AZ], 0.4);
    P.tex(null); P.col(DARK); beam(ctx, [x * 0.5, AY, AZ], [x, BY + 2.2, zb1 - 1], 0.08); beam(ctx, [x * 0.5, AY, AZ], [x, BY + 2.2, 36], 0.08); beam(ctx, [x * 0.5, AY, AZ], [x, BY + 2.2, zb0 + 1], 0.08); P.tex("rust"); P.col(ORANGE); }
  box(ctx, -1.8, AY - 0.6, AZ - 0.6, 1.8, AY + 0.6, AZ + 0.6);
  P.glow("oklch(0.6 0.25 25)"); P.col("oklch(0.6 0.2 25)"); box(ctx, -0.2, AY + 0.6, AZ - 0.2, 0.2, AY + 1, AZ + 0.2); P.glow(null);
  // machinery house on the backreach
  P.tex("corr"); P.col("oklch(0.78 0.01 240)"); box(ctx, -5, BY + 2.2, -15, 5, BY + 6, -5);
  P.tex(null); P.col(DARK); if (P.mid) for (let z = -14; z < -5; z += 2.2) box(ctx, 5, BY + 4, z, 5.05, BY + 4.8, z + 1.2);
  P.tex("concrete"); P.col("oklch(0.45 0.01 70)"); box(ctx, -3, BY - 2.5, -15.5, 3, BY, -12); // counterweight
  // trolley, cab, hoist cables, spreader over the water
  P.tex("rust"); P.col(GREY); box(ctx, -3.4, BY - 1.2, 30, 3.4, BY, 35);
  P.col("oklch(0.85 0.01 240)"); box(ctx, 1.2, BY - 4, 30.5, 3.6, BY - 1.2, 33.5);
  P.tex(null); P.col("oklch(0.3 0.03 220)"); P.glow(P.fine ? "oklch(0.45 0.06 70)" : null); box(ctx, 1.15, BY - 3.4, 30.4, 3.65, BY - 1.9, 33.6); P.glow(null);
  P.col(DARK); for (const [x, z] of [[-1.5, 31.5], [1.5, 31.5], [-1.5, 33.5], [1.5, 33.5]]) beam(ctx, [x, BY - 1.2, z], [x * 1.2, 14, z], 0.04);
  P.col("oklch(0.7 0.13 85)"); box(ctx, -3, 13.2, 31, 3, 14, 34); P.met(0, 0.9);
  // stair tower on the land-side leg
  if (P.mid) { P.col("oklch(0.4 0.02 60)"); for (let y = 2; y < TOP; y += 2.6) beam(ctx, [LX + 0.8, y, -0.6], [LX + 0.8, y + 2.6, 0.6 + ((y / 2.6) % 2 ? -1.2 : 0)], 0.06); }
}

function tower(ctx, p, solid) {
  const P = painter(ctx, solid), H = p.h ?? 30, J = p.jib ?? 30;
  P.tex("concrete"); P.col("oklch(0.55 0.01 70)"); box(ctx, -3, 0, -3, 3, 1.2, 3);
  for (const [x, z] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) box(ctx, x - 0.6, 1.2, z - 0.6, x + 0.6, 2.2, z + 0.6);
  P.tex("rust"); P.col("oklch(0.72 0.15 85)"); P.met(0.5, 0.6);
  if (solid) { box(ctx, -1, 1.2, -1, 1, H, 1); return; }
  lattice(ctx, [0, 1.2, 0], [0, H, 0], 0.9, 0.09, 2.4, P.mid);
  // slewing ring, cab, A-top
  P.col(DARK); box(ctx, -1.3, H, -1.3, 1.3, H + 0.8, 1.3);
  P.col("oklch(0.8 0.01 240)"); box(ctx, 1.0, H - 0.4, -2.4, 2.8, H + 1.8, -0.9);
  P.tex(null); P.col("oklch(0.3 0.03 220)"); P.glow("oklch(0.5 0.05 70)"); box(ctx, 2.8, H + 0.4, -2.3, 2.85, H + 1.5, -1); P.glow(null); P.tex("rust");
  P.col("oklch(0.72 0.15 85)");
  const JY = H + 0.8;
  for (const z of [-0.6, 0.6]) beam(ctx, [0, JY, z], [J, JY, z * 0.5], 0.07);
  beam(ctx, [0, JY + 1.6, 0], [J, JY + 0.6, 0], 0.07);
  if (P.mid) for (let x = 0; x < J; x += 2) { const t = x / J; for (const z of [-0.6, 0.6]) beam(ctx, [x, JY, z * (1 - t * 0.5)], [x + 1, JY + 1.6 - t, 0], 0.04); }
  for (const z of [-0.6, 0.6]) beam(ctx, [0, JY, z], [-11, JY, z], 0.09);
  P.tex("concrete"); P.col("oklch(0.5 0.01 70)"); box(ctx, -10.5, JY - 2, -0.8, -8, JY, 0.8); P.tex("rust");
  P.col("oklch(0.72 0.15 85)"); beam(ctx, [0, JY, 0], [0, JY + 6, 0], 0.18);
  P.tex(null); P.col(DARK); beam(ctx, [0, JY + 6, 0], [J * 0.7, JY + 1.2, 0], 0.03); beam(ctx, [0, JY + 6, 0], [-10, JY, 0], 0.03);
  beam(ctx, [J * 0.6, JY, 0], [J * 0.6, 14, 0], 0.025); box(ctx, J * 0.6 - 0.3, 13, -0.3, J * 0.6 + 0.3, 14, 0.3);
  P.glow("oklch(0.6 0.25 25)"); P.col("oklch(0.6 0.2 25)"); box(ctx, -0.15, JY + 6, -0.15, 0.15, JY + 6.4, 0.15); box(ctx, J - 0.3, JY + 0.8, -0.15, J, JY + 1.1, 0.15); P.glow(null);
  if (P.mid) { P.col("oklch(0.4 0.02 60)"); for (let y = 1.4; y < H; y += 0.4) box(ctx, 0.95, y, -0.3, 1.0, y + 0.04, 0.3); }
  P.met(0, 0.9);
}

function quay(ctx, p, solid) {
  const P = painter(ctx, solid), x0 = p.x0 ?? -150, x1 = p.x1 ?? 150;
  P.tex("concrete"); P.col("oklch(0.6 0.01 80)");
  box(ctx, x0, -7.5, 0, x1, 0.25, 0.9); box(ctx, x0, 0, -0.6, x1, 0.25, 0);
  if (solid) return;
  P.tex(null);
  P.col("oklch(0.25 0.03 150)"); box(ctx, x0, -2.4, 0.91, x1, -1.3, 0.93); // weed band at the tide line
  P.col("oklch(0.4 0.01 70)"); for (let x = x0 + 10; x < x1; x += 10) box(ctx, x - 0.04, -7.5, 0.9, x + 0.04, 0.25, 0.92);
  for (let x = x0 + 4; x < x1; x += 8) { P.col("oklch(0.16 0 0)"); cylZ(ctx, x, -0.7, 0.55, 0.9, 1.3, 10); P.col("oklch(0.09 0 0)"); cylZ(ctx, x, -0.7, 0.28, 1.29, 1.32, 8); }
  P.met(0.5, 0.6); P.col("oklch(0.3 0.02 40)");
  for (let x = x0 + 8; x < x1; x += 16) { cylY(ctx, x, -0.3, 0.22, 0.25, 0.85, 10); cylY(ctx, x, -0.3, 0.3, 0.85, 0.95, 10); }
  for (let x = x0 + 24; x < x1; x += 48) { for (const dx of [-0.25, 0.25]) box(ctx, x + dx - 0.03, -5, 0.92, x + dx + 0.03, 0.9, 0.98); for (let y = -5; y < 0.2; y += 0.3) box(ctx, x - 0.25, y, 0.92, x + 0.25, y + 0.03, 0.97); }
  P.col("oklch(0.35 0.01 240)"); for (const z of [-2, -20]) box(ctx, x0, 0, z - 0.06, x1, 0.06, z + 0.06); // crane rails
  P.col("oklch(0.8 0.14 90)"); for (let x = x0 + 2; x < x1; x += 4) box(ctx, x, 0.251, -0.55, x + 2, 0.255, -0.05); // yellow kerb paint
  P.met(0, 0.9);
}

function pier(ctx, p, solid) {
  const P = painter(ctx, solid), L = p.len ?? 30, W = 4.5;
  P.tex("concrete"); P.col("oklch(0.58 0.01 80)"); box(ctx, -W, -0.4, 0, W, 0.25, L);
  if (solid) { for (const x of [-W, W - 0.3]) box(ctx, x, 0.25, 0, x + 0.3, 0.45, L); return; }
  P.tex("wood"); P.col("oklch(0.45 0.03 60)"); for (const x of [-W, W - 0.3]) box(ctx, x, 0.25, 0, x + 0.3, 0.45, L);
  P.tex("concrete"); P.col("oklch(0.5 0.01 80)");
  for (let z = 2; z < L; z += 5) { for (const x of [-3.6, 0, 3.6]) cylY(ctx, x, z, 0.32, -7.5, -0.4, 8); box(ctx, -W, -1.2, z - 0.35, W, -0.4, z + 0.35); }
  P.tex(null); P.col("oklch(0.25 0.03 150)"); for (let z = 2; z < L; z += 5) for (const x of [-3.6, 0, 3.6]) cylY(ctx, x, z, 0.34, -2.3, -1.3, 8);
  P.col("oklch(0.16 0 0)"); for (let z = 3; z < L; z += 4) cylX(ctx, -0.5, z, 0.5, W, W + 0.4, 10);
  P.met(0.5, 0.6); P.col("oklch(0.3 0.02 40)"); for (let z = 4; z < L; z += 8) for (const x of [-3.7, 3.7]) { cylY(ctx, x, z, 0.2, 0.25, 0.8, 8); cylY(ctx, x, z, 0.28, 0.8, 0.9, 8); }
  P.col("oklch(0.85 0.01 90)"); for (let z = 1; z < L; z += 3) box(ctx, -0.1, 0.251, z, 0.1, 0.255, z + 1.5);
  P.col("oklch(0.4 0.02 60)"); railing(ctx, "x", L - 0.1, -W, W, 0.25, 1.05); P.met(0, 0.9);
}

function boat(ctx, p, solid) {
  const P = painter(ctx, solid);
  // stations along z: [z, deck half-width, bottom half-width, keel y, deck y]
  const S = [[-11, 2.4, 1.8, -1.1, 1.6], [-6, 2.6, 1.9, -1.25, 1.6], [0, 2.6, 1.9, -1.25, 1.6], [5, 2.4, 1.4, -1.1, 1.7], [8, 1.8, 0.8, -0.7, 1.9], [10, 1.0, 0.35, -0.1, 2.1], [11.2, 0.1, 0.05, 0.6, 2.2]];
  if (solid) { box(ctx, -2.5, -1.2, -11, 2.5, 1.6, 9); box(ctx, -1.8, 1.6, -4, 1.8, 5.6, 3.5); return; }
  P.tex("rust"); P.met(0.4, 0.55);
  for (let i = 0; i < S.length - 1; i++) {
    const [z0, w0, b0, k0, d0] = S[i], [z1, w1, b1, k1, d1] = S[i + 1];
    for (const sg of [-1, 1]) {
      // topside (grey) and boot (dark red) below the waterline 0 local = y 0 world -1.5
      const mid0 = 0.15, mid1 = 0.15;
      const wl0 = b0 + (w0 - b0) * (mid0 - k0) / (d0 - k0), wl1 = b1 + (w1 - b1) * (mid1 - k1) / (d1 - k1);
      P.col("oklch(0.5 0.012 240)"); qo(ctx, [sg * wl0, mid0, z0], [sg * wl1, mid1, z1], [sg * w1, d1, z1], [sg * w0, d0, z0], [sg, 0, 0]);
      P.col("oklch(0.3 0.08 25)"); qo(ctx, [sg * b0, k0, z0], [sg * b1, k1, z1], [sg * wl1, mid1, z1], [sg * wl0, mid0, z0], [sg, -0.3, 0]);
      P.col("oklch(0.25 0.05 25)"); qo(ctx, [0, k0 - 0.3, z0], [0, k1 - 0.3, z1], [sg * b1, k1, z1], [sg * b0, k0, z0], [sg * 0.3, -1, 0]);
      P.col("oklch(0.5 0.012 240)"); qo(ctx, [sg * w0, d0, z0], [sg * w1, d1, z1], [sg * w1, d1 + 0.7, z1], [sg * w0, d0 + 0.7, z0], [sg, 0, 0]); // bulwark
      P.col("oklch(0.45 0.01 240)"); qo(ctx, [sg * w0, d0 + 0.7, z0], [sg * w1, d1 + 0.7, z1], [sg * w1, d1, z1], [sg * w0, d0, z0], [-sg, 0, 0]);
    }
    P.tex("floor"); P.col("oklch(0.42 0.015 150)"); qo(ctx, [-w0, d0, z0], [w0, d0, z0], [w1, d1, z1], [-w1, d1, z1], [0, 1, 0]); P.tex("rust");
  }
  P.col("oklch(0.5 0.012 240)"); qo(ctx, [-2.4, 1.6, -11], [2.4, 1.6, -11], [1.8, -1.1, -11], [-1.8, -1.1, -11], [0, 0, -1]);
  // superstructure
  P.col("oklch(0.62 0.01 240)"); box(ctx, -1.8, 1.6, -4, 1.8, 4, 3);
  P.col("oklch(0.66 0.01 240)"); box(ctx, -1.6, 4, -0.5, 1.6, 5.6, 3.3);
  P.tex(null); P.col("oklch(0.15 0.02 230)"); P.glow(P.mid ? "oklch(0.35 0.06 200)" : null);
  for (const sg of [-1, 1]) box(ctx, sg * 1.62 - 0.02, 4.6, 0, sg * 1.62 + 0.02, 5.3, 2.9);
  box(ctx, -1.4, 4.6, 3.3, 1.4, 5.3, 3.34); P.glow(null);
  P.col("oklch(0.12 0.01 240)"); for (const sg of [-1, 1]) for (let z = -3.2; z < 2.6; z += 1.4) box(ctx, sg * 1.81 - 0.01, 2.8, z, sg * 1.81 + 0.01, 3.4, z + 0.6);
  box(ctx, 1.81, 1.6, -3.5, 1.84, 3.4, -2.6); // door
  // mast, radar, lights, gun mount, rafts, rings
  P.met(0.5, 0.5); P.col("oklch(0.6 0.01 240)"); beam(ctx, [0, 5.6, 1], [0, 10, 0.4], 0.09); box(ctx, -1.2, 8, 0.5, 1.2, 8.1, 0.75);
  P.col("oklch(0.85 0.01 240)"); box(ctx, -0.9, 9, 0.6, 0.9, 9.15, 0.9);
  P.glow("oklch(0.6 0.25 25)"); P.col("oklch(0.6 0.2 25)"); box(ctx, -1.72, 4.1, 2.6, -1.62, 4.3, 2.9);
  P.glow("oklch(0.65 0.2 145)"); P.col("oklch(0.6 0.2 145)"); box(ctx, 1.62, 4.1, 2.6, 1.72, 4.3, 2.9);
  P.glow("oklch(0.85 0.03 90)"); P.col("white"); box(ctx, -0.06, 10, 0.3, 0.06, 10.2, 0.5); P.glow(null);
  P.col("oklch(0.45 0.02 130)"); cylY(ctx, 0, 6.8, 0.6, 1.9, 2.4, 10); box(ctx, -0.5, 2.4, 6.3, 0.5, 3.1, 7.4); beam(ctx, [0, 2.8, 7.2], [0, 3.0, 9.2], 0.07);
  P.col("oklch(0.85 0.01 90)"); for (const sg of [-1, 1]) cylZ(ctx, sg * 1.4, 2.1, 0.32, -9, -7.6, 10);
  P.col("oklch(0.65 0.18 45)"); for (const sg of [-1, 1]) cylX(ctx, 3.0, -2, 0.33, sg > 0 ? 1.81 : -1.86, sg > 0 ? 1.86 : -1.81, 10);
  if (P.mid) { P.col("oklch(0.4 0.01 240)"); for (let z = -10; z < 3; z += 3.2) for (const sg of [-1, 1]) box(ctx, sg * 2.3 - 0.03, 2.3, z, sg * 2.3 + 0.03, 3.0, z + 0.06);
    P.col("oklch(0.9 0.01 90)"); for (const sg of [-1, 1]) for (let i = 0; i < 3; i++) box(ctx, sg * 2.63 - 0.01, 1.0, 6 - i * 0.7, sg * 2.63 + 0.01, 1.4, 6.4 - i * 0.7); }
  P.met(0, 0.9);
}

// railway car parts
function bogie(ctx, P, z) { P.tex(null); P.col("oklch(0.18 0.01 40)"); box(ctx, -1.3, 0.35, z - 1.3, 1.3, 0.9, z + 1.3); for (const dz of [-0.9, 0.9]) for (const sx of [-0.76, 0.76]) cylX(ctx, 0.5, z + dz, 0.48, sx - 0.08, sx + 0.08, 10); }
function frame(ctx, P, z0, z1) { P.tex("rust"); P.col("oklch(0.2 0.01 40)"); box(ctx, -1.45, 0.9, z0, 1.45, 1.35, z1); P.col("oklch(0.25 0.01 40)"); for (const z of [z0 - 0.45, z1]) for (const sx of [-0.85, 0.85]) cylZ(ctx, sx, 1.1, 0.18, z, z + 0.45, 8); }
function car(ctx, P, kind, z0, solid, i) {
  const len = { L: 17, B: 14.7, G: 13.9, T: 12, F: 13.5 }[kind] ?? 14, z1 = z0 + len;
  if (solid) {
    if (kind === "B") { box(ctx, -1.5, 0.9, z0, 1.5, 1.35, z1); box(ctx, 1.4, 1.35, z0, 1.5, 4.3, z1); box(ctx, -1.5, 1.35, z0, -1.4, 4.3, z0 + len / 2 - 1.1); box(ctx, -1.5, 1.35, z0 + len / 2 + 1.1, -1.4, 4.3, z1); box(ctx, -1.5, 3.5, z0, -1.4, 4.3, z1); for (const z of [z0, z1 - 0.1]) box(ctx, -1.5, 1.35, z, 1.5, 4.3, z + 0.1); box(ctx, -1.5, 4.3, z0, 1.5, 4.5, z1); }
    else if (kind === "G") { box(ctx, -1.5, 0.9, z0, 1.5, 3.4, z1); }
    else if (kind === "T") { box(ctx, -1.5, 0.9, z0, 1.5, 4.3, z1); }
    else if (kind === "F") { box(ctx, -1.45, 0.9, z0, 1.45, 1.35, z1); box(ctx, -1.22, 1.35, z0 + 0.6, 1.22, 3.94, z0 + 6.7); }
    else { box(ctx, -1.5, 0.9, z0, 1.5, 3.6, z1); }
    return z1;
  }
  frame(ctx, P, z0, z1); bogie(ctx, P, z0 + 2.6); bogie(ctx, P, z1 - 2.6);
  if (kind === "L") { // ТЭМ2-style shunter: long hood, cab, short hood, walkways
    P.tex("rust"); P.col("oklch(0.42 0.08 150)"); box(ctx, -1.15, 1.35, z0 + 0.6, 1.15, 3.6, z0 + 10.5);
    box(ctx, -1.6, 1.35, z0 + 10.5, 1.6, 4.4, z0 + 13.8); box(ctx, -1.15, 1.35, z0 + 13.8, 1.15, 3.0, z1 - 0.6);
    P.col("oklch(0.35 0.07 150)"); box(ctx, -1.7, 4.4, z0 + 10.3, 1.7, 4.6, z0 + 14);
    P.col("oklch(0.75 0.15 85)"); box(ctx, -1.62, 2.2, z0 + 10.5, 1.62, 2.4, z0 + 13.8); box(ctx, -1.17, 2.2, z0 + 0.6, 1.17, 2.35, z0 + 10.5);
    P.col("oklch(0.55 0.16 30)"); for (const z of [z0 + 0.1, z1 - 0.1]) box(ctx, -1.45, 0.9, z - 0.05, 1.45, 1.35, z + 0.05);
    P.tex(null); P.col("oklch(0.15 0.02 230)"); P.glow(P.fine ? "oklch(0.35 0.05 70)" : null); for (const sx of [-1.61, 1.61]) box(ctx, sx - 0.02, 3.2, z0 + 11, sx + 0.02, 4.0, z0 + 13.3); box(ctx, -1.3, 3.2, z0 + 10.48, 1.3, 4.0, z0 + 10.52); P.glow(null);
    P.col("oklch(0.2 0.01 240)"); if (P.mid) for (let z = z0 + 1.2; z < z0 + 10; z += 1.1) for (const sx of [-1.16, 1.16]) box(ctx, sx - 0.02, 2.5, z, sx + 0.02, 3.4, z + 0.7);
    cylY(ctx, 0, z0 + 4, 0.25, 3.6, 4.1, 8); P.glow("oklch(0.9 0.05 90)"); P.col("white"); box(ctx, -0.25, 2.6, z0 + 0.55, 0.25, 2.9, z0 + 0.6); P.glow(null);
    P.col("oklch(0.75 0.13 85)"); railing(ctx, "z", 1.4, z0 + 0.6, z0 + 10.3, 1.35, 1.0); railing(ctx, "z", -1.4, z0 + 0.6, z0 + 10.3, 1.35, 1.0);
  } else if (kind === "B") { // крытый вагон, doors open on −x
    P.tex("red"); P.col("oklch(0.4 0.09 35)");
    const dz0 = z0 + len / 2 - 1.1, dz1 = z0 + len / 2 + 1.1;
    box(ctx, 1.4, 1.35, z0, 1.5, 4.3, z1); box(ctx, -1.5, 1.35, z0, -1.4, 4.3, dz0); box(ctx, -1.5, 1.35, dz1, -1.4, 4.3, z1); box(ctx, -1.5, 3.5, dz0, -1.4, 4.3, dz1);
    for (const z of [z0, z1 - 0.1]) box(ctx, -1.5, 1.35, z, 1.5, 4.3, z + 0.1);
    P.col("oklch(0.35 0.08 35)"); qo(ctx, [-1.55, 4.3, z0], [0, 4.7, z0], [0, 4.7, z1], [-1.55, 4.3, z1], [-0.3, 1, 0]); qo(ctx, [1.55, 4.3, z0], [0, 4.7, z0], [0, 4.7, z1], [1.55, 4.3, z1], [0.3, 1, 0]);
    P.tex("wood"); P.col("oklch(0.45 0.03 60)"); box(ctx, -1.4, 1.35, z0 + 0.1, 1.4, 1.38, z1 - 0.1);
    P.tex("red"); P.col("oklch(0.37 0.09 35)"); box(ctx, -1.62, 1.35, dz1, -1.52, 3.55, dz1 + 2.2); // the door slid back
    if (P.mid) { P.tex(null); P.col("oklch(0.3 0.06 35)"); for (let z = z0 + 0.8; z < z1; z += 1.3) for (const sx of [-1.53, 1.53]) if (sx > 0 || z < dz0 || z > dz1 + 2.3) box(ctx, sx - 0.03, 1.35, z, sx + 0.03, 4.3, z + 0.1);
      P.col("oklch(0.85 0.01 90)"); box(ctx, 1.51, 3.6, z0 + 1.2, 1.53, 4.0, z0 + 4); }
  } else if (kind === "G") { // полувагон with coal
    P.tex("rust"); P.col(i % 2 ? "oklch(0.35 0.05 150)" : "oklch(0.38 0.06 40)");
    box(ctx, -1.5, 1.35, z0, 1.5, 3.4, z0 + 0.1); box(ctx, -1.5, 1.35, z1 - 0.1, 1.5, 3.4, z1); box(ctx, -1.5, 1.35, z0, -1.4, 3.4, z1); box(ctx, 1.4, 1.35, z0, 1.5, 3.4, z1);
    if (P.mid) { P.tex(null); P.col("oklch(0.28 0.03 40)"); for (let z = z0 + 0.6; z < z1; z += 1.1) for (const sx of [-1.53, 1.53]) box(ctx, sx - 0.03, 1.35, z, sx + 0.03, 3.4, z + 0.12); }
    P.tex(null); P.col("oklch(0.14 0.005 60)"); box(ctx, -1.4, 1.35, z0 + 0.1, 1.4, 2.9, z1 - 0.1);
    for (let k = 0; k < 4; k++) qo(ctx, [-1.4, 2.9, z0 + 0.3 + k * 3.3], [1.4, 2.9, z0 + 0.3 + k * 3.3], [0.7, 3.3, z0 + 1.9 + k * 3.3], [-0.7, 3.3, z0 + 1.9 + k * 3.3], [0, 1, -0.5]), qo(ctx, [-0.7, 3.3, z0 + 1.9 + k * 3.3], [0.7, 3.3, z0 + 1.9 + k * 3.3], [1.4, 2.9, z0 + 3.4 + k * 3.3], [-1.4, 2.9, z0 + 3.4 + k * 3.3], [0, 1, 0.5]);
  } else if (kind === "T") { // цистерна
    P.tex("rust"); P.col("oklch(0.17 0.005 240)"); cylZ(ctx, 0, 2.8, 1.45, z0 + 0.4, z1 - 0.4, 14);
    cylY(ctx, 0, z0 + len / 2, 0.45, 4.1, 4.6, 10); P.col("oklch(0.3 0.01 240)"); box(ctx, -0.6, 4.2, z0 + 1, 0.6, 4.25, z1 - 1);
    P.tex(null); P.col("oklch(0.85 0.12 90)"); box(ctx, -1.48, 2.4, z0 + 4, 1.48, 2.6, z1 - 4);
  } else { // платформа with a 20' container
    P.tex("wood"); P.col("oklch(0.42 0.03 60)"); box(ctx, -1.45, 1.35, z0, 1.45, 1.4, z1);
    P.tex("corr"); P.col("oklch(0.45 0.08 250)"); box(ctx, -1.22, 1.4, z0 + 0.6, 1.22, 3.99, z0 + 6.7);
    P.tex("wood"); P.col("oklch(0.4 0.03 60)"); for (let z = z0 + 7.5; z < z1 - 1; z += 1.4) box(ctx, -1.2, 1.4, z, 1.2, 1.9, z + 1.2);
  }
  return z1;
}
function train(ctx, p, solid) {
  const P = painter(ctx, solid); let z = 0, i = 0;
  for (const k of (p.cars ?? "LBGTBGF")) { z = car(ctx, P, k, z, solid, i++) + 1.2; }
}

function tracks(ctx, p, solid) {
  const P = painter(ctx, solid), xs = p.xs ?? [0], z0 = p.z0 ?? -100, z1 = p.z1 ?? 100;
  if (solid) { for (const x of p.stops ?? []) box(ctx, x - 1.6, 0, z1 - 1.5, x + 1.6, 1.2, z1); return; }
  P.tex("concrete"); P.col("oklch(0.5 0.01 70)");
  const step = ctx.lod <= 1 ? 0.8 : 2.4;
  for (const x of xs) for (let z = z0; z < z1; z += step) box(ctx, x - 1.35, 0, z, x + 1.35, 0.14, z + 0.26);
  P.tex(null); P.met(0.7, 0.4); P.col("oklch(0.42 0.03 50)");
  for (const x of xs) for (const sx of [-0.76, 0.76]) { box(ctx, x + sx - 0.04, 0.14, z0, x + sx + 0.04, 0.3, z1); }
  P.met(0, 0.9);
  for (const x of p.stops ?? []) { P.tex("wood"); P.col("oklch(0.4 0.03 60)"); box(ctx, x - 1.6, 0, z1 - 1.5, x + 1.6, 1.2, z1); P.tex(null); P.col("oklch(0.6 0.18 30)"); box(ctx, x - 1.2, 0.6, z1 - 1.56, x + 1.2, 1.0, z1 - 1.5); }
}

const K = { crane, tower, quay, pier, boat, train, tracks };
export function geometry(ctx) { const p = ctx.params ?? {}; ctx.roughness(0.85); (K[p.kind] ?? crane)(ctx, p, false); }
export function collider(ctx) { const p = ctx.params ?? {}; (K[p.kind] ?? crane)(ctx, p, true); }
