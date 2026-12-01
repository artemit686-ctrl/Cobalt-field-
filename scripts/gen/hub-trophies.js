// CONFLICT ZONE: the trophy cabinet ("КОЛЛЕКЦИЯ"). Local frame: front −z, 2.0 wide (x), 2.1 tall, 0.5 deep, feet at
// the bottom centre. Dark wood frame and crown, velvet back, two glass doors, four glass shelves each lit by a warm
// strip under its front lip, and the raid trophies on them.
import { box, cylY, cylZ, xf, cylX, rbox, blob, rifle, ammoCan } from "./hub-lib.js";
const W = 1.0, D = 0.25, H = 2.1, SH = [0.5, 0.88, 1.26, 1.64];
const WOODD = "oklch(0.22 0.04 40)", BRASS = "oklch(0.7 0.11 85)", GOLD = "oklch(0.78 0.14 88)", SILVER = "oklch(0.78 0.01 250)";

function cup(c, x, y, z, s, col) {
  c.color(col); c.metalness(0.9); c.roughness(0.25); c.smooth();
  cylY(c, x, z, 0.05 * s, y, y + 0.03 * s, 10); cylY(c, x, z, 0.012 * s, y + 0.03 * s, y + 0.09 * s, 8);
  const prof = [[0.015, 0.09], [0.05, 0.12], [0.065, 0.17], [0.07, 0.22]];
  for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < 12; k++) {
    const a = (k / 12) * 6.2832, b = ((k + 1) / 12) * 6.2832, [r0, h0] = prof[i], [r1, h1] = prof[i + 1];
    const P = (r, h, t) => [x + Math.cos(t) * r * s, y + h * s, z + Math.sin(t) * r * s];
    c.quad(...P(r0, h0, a), ...P(r1, h1, a), ...P(r1, h1, b), ...P(r0, h0, b));
    c.quad(...P(r0 - 0.004, h0, b), ...P(r1 - 0.004, h1, b), ...P(r1 - 0.004, h1, a), ...P(r0 - 0.004, h0, a));
  }
  c.flat(); for (const sx of [-1, 1]) { const h = xf(c, x + sx * 0.08 * s, y + 0.17 * s, z, 0); box(h, -0.012 * s, -0.04 * s, -0.005, 0.012 * s, 0.04 * s, 0.005); }
}
function medal(c, x, y, z, col, ribbon) {
  c.color(ribbon); c.metalness(0); c.roughness(0.9); box(c, x - 0.02, y + 0.05, z, x + 0.02, y + 0.13, z + 0.005);
  c.color(col); c.metalness(0.9); c.roughness(0.25); cylZ(c, x, y + 0.03, 0.03, z - 0.006, z + 0.002, 12);
}

export function geometry(ctx) {
  // carcass: plinth, sides, crown, velvet back
  ctx.color(WOODD); ctx.metalness(0); ctx.roughness(0.6); ctx.albedo("cdn/texture-dark-walnut-wood.png");
  box(ctx, -W, 0, -D, W, 0.12, D); box(ctx, -W + 0.02, 0.12, -D + 0.02, W - 0.02, 0.14, D);
  box(ctx, -W, 0.12, -D, -W + 0.06, H - 0.16, D); box(ctx, W - 0.06, 0.12, -D, W, H - 0.16, D);
  rbox(ctx, -W - 0.03, H - 0.16, -D - 0.03, W + 0.03, H - 0.02, D, 0.01); box(ctx, -W - 0.05, H - 0.02, -D - 0.05, W + 0.05, H, D);
  box(ctx, -0.02, 0.14, -D, 0.02, H - 0.16, -D + 0.04); // centre mullion
  for (const x of [-W + 0.06, -0.02, 0.02, W - 0.06]) { const sx = x < 0 ? 1 : -1; box(ctx, Math.min(x, x + sx * 0.04), 0.14, -D, Math.max(x, x + sx * 0.04), 0.2, -D + 0.03); box(ctx, Math.min(x, x + sx * 0.04), H - 0.22, -D, Math.max(x, x + sx * 0.04), H - 0.16, -D + 0.03); }
  box(ctx, -W + 0.06, 0.14, -D, W - 0.06, 0.2, -D + 0.03); box(ctx, -W + 0.06, H - 0.22, -D, W - 0.06, H - 0.16, -D + 0.03);
  ctx.albedo(null);
  ctx.color("oklch(0.22 0.07 25)"); ctx.roughness(1); box(ctx, -W + 0.06, 0.14, D - 0.02, W - 0.06, H - 0.16, D - 0.01);
  // brass hardware: knobs, hinges, the nameplate backing on the crown
  ctx.color(BRASS); ctx.metalness(0.9); ctx.roughness(0.3);
  for (const x of [-0.07, 0.07]) cylZ(ctx, x, 1.05, 0.014, -D - 0.03, -D, 8);
  for (const y of [0.35, 1.7]) for (const x of [-W + 0.055, W - 0.075]) box(ctx, x, y, -D - 0.005, x + 0.02, y + 0.07, -D + 0.01);
  rbox(ctx, -0.38, H - 0.145, -D - 0.045, 0.38, H - 0.035, -D - 0.03, 0.006);
  // shelves: glass slabs on brass pins, each with a warm strip under its front lip
  for (const y of SH) {
    ctx.color("oklch(0.85 0.02 200)", 0.35); ctx.metalness(0.1); ctx.roughness(0.05);
    box(ctx, -W + 0.06, y, -D + 0.04, W - 0.06, y + 0.012, D - 0.02); ctx.color(null);
    ctx.color("oklch(0.85 0.08 75)"); ctx.emissive(1.0, 0.62, 0.28); ctx.metalness(0); ctx.roughness(0.4);
    box(ctx, -W + 0.08, y - 0.012, -D + 0.05, W - 0.08, y, -D + 0.065); ctx.emissive(null);
  }
  // trophies — bottom deck (y .14): a stripped helmet, an ammo can
  ctx.color("oklch(0.32 0.04 130)"); ctx.metalness(0.2); ctx.roughness(0.7); blob(ctx, -0.55, 0.14, 0.02, 0.16, 0.16, 0.18, 10, 5);
  ctx.color("oklch(0.15 0.01 250)"); box(ctx, -0.72, 0.15, -0.02, -0.38, 0.18, 0.06);
  ammoCan(ctx, 0.45, 0.14, 0.05, 15);
  // shelf 1: three cups, gold, silver, bronze
  cup(ctx, -0.55, SH[0] + 0.012, 0.04, 1.0, SILVER); cup(ctx, 0, SH[0] + 0.012, 0.04, 1.25, GOLD); cup(ctx, 0.55, SH[0] + 0.012, 0.04, 0.9, "oklch(0.58 0.1 55)");
  // shelf 2: a cased rifle on pegs, the cartridge of a long shot
  ctx.color(WOODD); ctx.metalness(0); for (const x of [-0.3, 0.25]) box(ctx, x, SH[1] + 0.012, 0.1, x + 0.03, SH[1] + 0.09, 0.14);
  rifle(xf(ctx, -0.05, SH[1] + 0.13, 0.11, 0, 0, 0));
  ctx.color(GOLD); ctx.metalness(0.9); ctx.roughness(0.25); cylY(ctx, 0.75, -0.05, 0.012, SH[1] + 0.012, SH[1] + 0.1, 8); cylY(ctx, 0.75, -0.05, 0.007, SH[1] + 0.1, SH[1] + 0.13, 6);
  ctx.color(WOODD); box(ctx, 0.68, SH[1] + 0.012, -0.12, 0.82, SH[1] + 0.03, 0.02);
  // shelf 3: medals on a velvet board, dog tags, a gold bar pair
  ctx.color("oklch(0.16 0.03 260)"); ctx.metalness(0); ctx.roughness(1);
  const bd = xf(ctx, -0.45, SH[2] + 0.012, 0.12, 0, -12); box(bd, -0.35, 0, -0.02, 0.35, 0.3, 0);
  [[GOLD, "oklch(0.45 0.15 28)"], [SILVER, "oklch(0.4 0.12 250)"], [GOLD, "oklch(0.5 0.12 145)"], ["oklch(0.58 0.1 55)", "oklch(0.45 0.15 28)"]].forEach(([c, r], i) => medal(bd, -0.24 + i * 0.16, 0.08, -0.025, c, r));
  ctx.color(SILVER); ctx.metalness(0.85); ctx.roughness(0.35);
  for (const [x, yaw] of [[0.2, 15], [0.3, -20]]) { const t = xf(ctx, x, SH[2] + 0.012, -0.05, yaw); rbox(t, -0.025, 0, -0.04, 0.025, 0.004, 0.04, 0.008); }
  ctx.color(GOLD); ctx.metalness(1); ctx.roughness(0.2);
  rbox(ctx, 0.5, SH[2] + 0.012, -0.06, 0.74, SH[2] + 0.06, 0.04, 0.01); rbox(ctx, 0.55, SH[2] + 0.06, -0.04, 0.72, SH[2] + 0.105, 0.03, 0.01);
  // shelf 4: a combat knife on a stand, a grenade, a skull-faced balaclava mask, a big star
  ctx.color(WOODD); ctx.metalness(0); box(ctx, -0.75, SH[3] + 0.012, -0.02, -0.35, SH[3] + 0.04, 0.08);
  ctx.color(SILVER); ctx.metalness(0.95); ctx.roughness(0.15); const kn = xf(ctx, -0.55, SH[3] + 0.07, 0.03, 0, 0, 0); box(kn, -0.02, -0.012, -0.002, 0.2, 0.018, 0.002); kn.tri(0.2, -0.012, 0, 0.2, 0.018, 0, 0.26, 0.012, 0);
  ctx.color("oklch(0.12 0.01 60)"); ctx.metalness(0.1); ctx.roughness(0.6); box(kn, -0.16, -0.012, -0.012, -0.02, 0.016, 0.012); ctx.color(BRASS); box(kn, -0.025, -0.03, -0.015, -0.015, 0.03, 0.015);
  ctx.color("oklch(0.3 0.05 130)"); ctx.metalness(0.3); ctx.roughness(0.6); blob(ctx, -0.05, SH[3] + 0.012, 0, 0.045, 0.07, 0.045, 8, 5);
  ctx.color(GUNMETAL()); cylY(ctx, -0.05, 0, 0.012, SH[3] + 0.14, SH[3] + 0.17, 6); box(ctx, -0.04, SH[3] + 0.06, -0.04, -0.03, SH[3] + 0.16, -0.03);
  ctx.color(GOLD); ctx.metalness(0.9); ctx.roughness(0.25);
  const st = xf(ctx, 0.5, SH[3] + 0.2, 0.08, 0, 0, 0); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.2832 + Math.PI / 2, b = a + Math.PI / 5, e = a - Math.PI / 5; st.tri(0, 0, -0.01, Math.cos(e) * 0.06, Math.sin(e) * 0.06, -0.01, Math.cos(a) * 0.16, Math.sin(a) * 0.16, -0.01); st.tri(0, 0, -0.01, Math.cos(a) * 0.16, Math.sin(a) * 0.16, -0.01, Math.cos(b) * 0.06, Math.sin(b) * 0.06, -0.01); }
  ctx.color(WOODD); ctx.metalness(0); box(ctx, 0.47, SH[3] + 0.012, 0.06, 0.53, SH[3] + 0.05, 0.1);
  // the glass fronts last
  ctx.color("oklch(0.8 0.02 210)", 0.14); ctx.metalness(0.2); ctx.roughness(0.03);
  box(ctx, -W + 0.06, 0.2, -D + 0.01, -0.02, H - 0.22, -D + 0.016); box(ctx, 0.02, 0.2, -D + 0.01, W - 0.06, H - 0.22, -D + 0.016);
  box(ctx, -W + 0.004, 0.14, -D + 0.04, -W + 0.01, H - 0.2, D - 0.04); ctx.color(null);
}
function GUNMETAL() { return "oklch(0.2 0.006 250)"; }
export function collider() { return [{ kind: "box", width: 2.0, height: 2.1, depth: 0.5, center: [0, 1.05, 0] }]; }
