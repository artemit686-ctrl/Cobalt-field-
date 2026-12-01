// CONFLICT ZONE bunker, the rest of the kit in room coordinates (row at the room origin): the wall rack of rifles and
// ammo cans over the weapon case (back wall, right of the map), the steel blast door with its wheel (front wall, left
// half), the cot by the left wall, the sandbag wall front-right, jerrycans by the drums.
import { box, cylY, cylZ, xf, cylX, tube, rbox, rifle, ammoCan, jerrycan, bag, blob, GUNMETAL, OLIVE } from "./hub-lib.js";
const BW = -3.8, FW = 5.2;
const STEEL = "oklch(0.3 0.008 240)", STEEL_D = "oklch(0.2 0.006 240)";

function rack(ctx) {
  const x0 = 2.55, x1 = 4.15;
  ctx.color("oklch(0.3 0.04 60)"); ctx.metalness(0); ctx.roughness(0.85); ctx.albedo("cdn/texture-weathered-wood-planks.png");
  for (let i = 0; i < 5; i++) box(ctx, x0, 0.6 + i * 0.3, BW, x1, 0.88 + i * 0.3, BW + 0.025); // plank backing
  ctx.albedo(null);
  ctx.color(STEEL_D); ctx.metalness(0.6); ctx.roughness(0.5);
  box(ctx, x0 - 0.04, 0.55, BW, x0, 2.15, BW + 0.08); box(ctx, x1, 0.55, BW, x1 + 0.04, 2.15, BW + 0.08);
  // butt tray and the notched barrel rail
  box(ctx, x0, 0.58, BW, x1, 0.62, BW + 0.3); box(ctx, x0, 0.62, BW + 0.27, x1, 0.68, BW + 0.3);
  box(ctx, x0, 1.42, BW + 0.025, x1, 1.47, BW + 0.24);
  ctx.color("oklch(0.18 0.005 240)");
  for (let i = 0; i < 6; i++) { const x = x0 + 0.17 + i * 0.255; box(ctx, x - 0.035, 1.47, BW + 0.13, x - 0.03, 1.5, BW + 0.24); box(ctx, x + 0.03, 1.47, BW + 0.13, x + 0.035, 1.5, BW + 0.24); }
  // the rifles: butt down, mag toward the room; one slot empty, one rifle leaning
  for (let i = 0; i < 6; i++) { if (i === 4) continue; const x = x0 + 0.17 + i * 0.255; rifle(xf(ctx, x, 0.62 + 0.48, BW + 0.12, -90, 0, 90)); }
  rifle(xf(ctx, x0 + 0.17 + 4 * 0.255, 0.62 + 0.47, BW + 0.13, -90, 0, 84));
  // top shelf of ammo cans and a mag crate
  ctx.color(STEEL_D); box(ctx, x0, 1.84, BW, x1, 1.88, BW + 0.3);
  for (const [x, yaw] of [[2.75, 0], [3.06, 3], [3.37, -4]]) ammoCan(ctx, x, 1.88, BW + 0.16, yaw);
  ammoCan(ctx, 2.92, 2.07, BW + 0.16, 8);
  ctx.color(OLIVE); ctx.metalness(0.1); ctx.roughness(0.8); rbox(ctx, 3.6, 1.88, BW + 0.04, 4.08, 2.08, BW + 0.29, 0.01);
  ctx.color("oklch(0.7 0.1 85)"); box(ctx, 3.7, 1.95, BW + 0.29, 3.98, 2.0, BW + 0.292);
  ctx.color("oklch(0.75 0.12 90)"); box(ctx, x0 + 0.3, 2.16, BW, x1 - 0.3, 2.26, BW + 0.004); // stencil band
}

function door(ctx) {
  const cx = -3.6, w = 1.5, h = 2.25, z = FW;
  // the cast frame, bolted into the wall
  ctx.color(STEEL); ctx.metalness(0.7); ctx.roughness(0.55);
  box(ctx, cx - w / 2 - 0.18, 0, z - 0.1, cx - w / 2, h + 0.18, z); box(ctx, cx + w / 2, 0, z - 0.1, cx + w / 2 + 0.18, h + 0.18, z);
  box(ctx, cx - w / 2, h, z - 0.1, cx + w / 2, h + 0.18, z); box(ctx, cx - w / 2, 0, z - 0.06, cx + w / 2, 0.04, z);
  // hazard stripes on the frame
  if (ctx.lod <= 3) for (let i = 0; i < 9; i++) { ctx.color(i % 2 ? "oklch(0.18 0.01 90)" : "oklch(0.68 0.13 85)"); const y = 0.1 + i * 0.25; box(ctx, cx - w / 2 - 0.17, y, z - 0.102, cx - w / 2 - 0.01, y + 0.24, z - 0.1); box(ctx, cx + w / 2 + 0.01, y, z - 0.102, cx + w / 2 + 0.17, y + 0.24, z - 0.1); }
  // the leaf: a thick plate with raised rim, stiffeners and rivets
  ctx.color("oklch(0.33 0.025 160)"); ctx.metalness(0.6); ctx.roughness(0.6);
  rbox(ctx, cx - w / 2 + 0.02, 0.05, z - 0.2, cx + w / 2 - 0.02, h - 0.02, z - 0.1, 0.02);
  ctx.color("oklch(0.29 0.025 160)");
  box(ctx, cx - w / 2 + 0.08, 0.1, z - 0.23, cx + w / 2 - 0.08, 0.16, z - 0.2); box(ctx, cx - w / 2 + 0.08, h - 0.13, z - 0.23, cx + w / 2 - 0.08, h - 0.07, z - 0.2);
  box(ctx, cx - w / 2 + 0.08, 0.1, z - 0.23, cx - w / 2 + 0.14, h - 0.07, z - 0.2); box(ctx, cx + w / 2 - 0.14, 0.1, z - 0.23, cx + w / 2 - 0.08, h - 0.07, z - 0.2);
  box(ctx, cx - w / 2 + 0.14, 0.62, z - 0.22, cx + w / 2 - 0.14, 0.67, z - 0.2); box(ctx, cx - w / 2 + 0.14, 1.72, z - 0.22, cx + w / 2 - 0.14, 1.77, z - 0.2);
  ctx.color(STEEL_D);
  if (ctx.lod <= 2) for (const y of [0.13, h - 0.1]) for (let x = cx - w / 2 + 0.17; x < cx + w / 2 - 0.15; x += 0.12) cylZ(ctx, x, y, 0.012, z - 0.245, z - 0.23, 6);
  // hinges on the left, dogs on the right
  for (const y of [0.4, 1.15, 1.9]) { ctx.color(STEEL_D); cylY(ctx, cx - w / 2 - 0.02, z - 0.14, 0.05, y - 0.15, y + 0.15, 10); box(ctx, cx - w / 2 - 0.02, y - 0.1, z - 0.18, cx - w / 2 + 0.25, y + 0.1, z - 0.2); }
  for (const y of [0.5, 1.15, 1.8]) { ctx.color("oklch(0.45 0.01 240)"); box(ctx, cx + w / 2 - 0.3, y - 0.035, z - 0.26, cx + w / 2 + 0.05, y + 0.035, z - 0.2); }
  // the wheel: rim, 4 spokes, hub, at chest height
  const wy = 1.2, wz = z - 0.33, r = 0.3;
  ctx.color("oklch(0.45 0.13 30)"); ctx.metalness(0.5); ctx.roughness(0.45); ctx.smooth();
  const rim = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * 6.2832; rim.push([cx + Math.cos(a) * r, wy + Math.sin(a) * r, wz]); } tube(ctx, rim, 0.022, 8);
  ctx.flat(); for (const a of [0.4, 2.0]) { const s = xf(ctx, cx, wy, wz, 0, 0, a * 57.3); box(s, -r, -0.014, -0.014, r, 0.014, 0.014); }
  ctx.color(STEEL); ctx.metalness(0.7); cylZ(ctx, cx, wy, 0.07, wz - 0.03, z - 0.2, 12); cylZ(ctx, cx, wy, 0.03, wz - 0.05, wz - 0.03, 8);
  // the stencilled number and a peephole
  ctx.color("oklch(0.75 0.12 90)"); ctx.metalness(0.1);
  box(ctx, cx - 0.3, 1.88, z - 0.204, cx + 0.3, 1.96, z - 0.2); box(ctx, cx - 0.3, 0.32, z - 0.204, cx + 0.3, 0.36, z - 0.2);
  ctx.color("oklch(0.12 0.01 240)"); cylZ(ctx, cx, 1.6, 0.05, z - 0.215, z - 0.2, 10);
}

function cot(ctx) {
  const x0 = -6.5, x1 = -5.78, z0 = 1.55, z1 = 3.55, y = 0.42;
  ctx.color("oklch(0.3 0.03 130)"); ctx.metalness(0.5); ctx.roughness(0.55); ctx.smooth();
  for (const x of [x0, x1]) cylZ(ctx, x, y, 0.018, z0, z1, 8);
  for (const z of [z0, z1]) cylX(ctx, y, z, 0.018, x0, x1, 8);
  for (const z of [z0 + 0.1, (z0 + z1) / 2, z1 - 0.1]) { tube(ctx, [[x0, y, z - 0.12], [x1, 0, z + 0.12]], 0.014, 6); tube(ctx, [[x1, y, z - 0.12], [x0, 0, z + 0.12]], 0.014, 6); }
  ctx.flat();
  ctx.color("oklch(0.42 0.05 115)"); ctx.metalness(0); ctx.roughness(1); // canvas, sagging
  for (let i = 0; i < 8; i++) { const za = z0 + (i / 8) * (z1 - z0), zb = z0 + ((i + 1) / 8) * (z1 - z0), s = (t) => 0.03 * Math.sin(Math.PI * t); ctx.quad(x0, y - s(i / 8), za, x0, y - s((i + 1) / 8), zb, x1, y - s((i + 1) / 8), zb, x1, y - s(i / 8), za); ctx.quad(x0, y - 0.004 - s(i / 8), za, x1, y - 0.004 - s(i / 8), za, x1, y - 0.004 - s((i + 1) / 8), zb, x0, y - 0.004 - s((i + 1) / 8), zb); }
  // a rumpled grey wool blanket, a pillow
  ctx.color("oklch(0.36 0.01 250)"); blob(ctx, (x0 + x1) / 2, y + 0.02, 2.75, 0.38, 0.07, 0.75, 9, 5);
  ctx.color("oklch(0.3 0.012 250)"); blob(ctx, (x0 + x1) / 2 + 0.05, y + 0.06, 2.4, 0.3, 0.06, 0.3, 8, 4);
  ctx.color("oklch(0.62 0.02 90)"); blob(ctx, (x0 + x1) / 2, y + 0.05, z0 + 0.22, 0.27, 0.06, 0.15, 8, 4);
  // footlocker and boots
  ctx.color("oklch(0.3 0.035 135)"); ctx.metalness(0.3); ctx.roughness(0.6);
  rbox(ctx, -6.5, 0, 3.7, -5.85, 0.36, 4.15, 0.015); ctx.color(GUNMETAL); box(ctx, -6.51, 0.3, 3.69, -5.84, 0.32, 4.16); box(ctx, -6.2, 0.2, 3.69, -6.15, 0.28, 3.7);
  ctx.color("oklch(0.15 0.01 60)"); ctx.metalness(0.1); ctx.roughness(0.7);
  for (const dx of [0, 0.13]) { const b = xf(ctx, -5.6 + dx, 0, 2.1, 10); rbox(b, -0.05, 0, -0.14, 0.05, 0.08, 0.13, 0.02); rbox(b, -0.05, 0.08, 0.02, 0.05, 0.28, 0.13, 0.02); }
}

function sandbags(ctx) {
  // a waist-high bag wall across the front-right corner, two staggered courses + top
  const run = [[3.7, 4.95, 0], [4.3, 4.95, 0], [4.9, 4.95, 0], [5.5, 4.95, 0], [6.1, 4.9, 0], [6.35, 4.35, 90], [6.35, 3.8, 90]];
  for (let c = 0; c < 3; c++) run.forEach(([x, z, yaw], i) => { if (c === 2 && i < 1) return; const off = c % 2 ? 0.28 : 0; const xx = yaw ? x : x + off, zz = yaw ? z - off : z; if (yaw && c % 2 && i === run.length - 1) return; bag(ctx, xx, 0.1 + c * 0.18, zz, yaw + (ctx.random() - 0.5) * 8); });
  bag(ctx, 3.3, 0.1, 4.6, 70); // a loose one
}

function cans(ctx) {
  jerrycan(ctx, 6.3, 0, 0.45, 90); jerrycan(ctx, 6.3, 0, 0.8, 85, "oklch(0.38 0.11 30)"); jerrycan(ctx, 5.85, 0, 0.62, 30);
  for (const [x, y, z, yaw] of [[5.5, 0, 3.95, 5], [5.82, 0, 3.98, -3], [5.66, 0.195, 3.96, 2]]) ammoCan(ctx, x, y, z, yaw);
}

export function geometry(ctx) { rack(ctx); door(ctx); cot(ctx); sandbags(ctx); cans(ctx); ctx.color(null); }
export function collider() {
  return [
    { kind: "box", width: 0.8, height: 0.45, depth: 2.1, center: [-6.14, 0.22, 2.55] },
    { kind: "box", width: 3.0, height: 0.6, depth: 0.4, center: [4.9, 0.3, 4.95] },
    { kind: "box", width: 1.6, height: 2.3, depth: 0.3, center: [-3.6, 1.15, 5.05] },
  ];
}
