// Soviet freight rolling stock, length along local x (14 m), on two bogies, floor 1.35 m.
// params.kind: "box" (closed крытый вагон), "open" (the same with both sliding doors open, a plank step each side: walk in), "tank" (цистерна).
import { box, cylY } from "./shapes.js";
import { cylX, cb, tex, STEEL } from "./depo-lib.js";
const HL = 7, HW = 1.5, F = 1.35, TOP = 4.1, DOOR = 1.3;
function chassis(ctx, fine) {
  ctx.color("oklch(0.22 0.02 40)"); ctx.metalness(0.5);
  box(ctx, -HL, 1.0, -HW + 0.1, HL, F, HW - 0.1);
  for (const s of [-1, 1]) {
    const bx = s * (HL - 2.2);
    box(ctx, bx - 1.2, 0.55, -1.0, bx + 1.2, 0.95, 1.0);
    for (const wx of [-0.9, 0.9]) for (const wz of [-0.76, 0.76]) { const q = (k) => cylY; ctx.color("oklch(0.28 0.03 40)"); wheel(ctx, bx + wx, wz, fine); }
    ctx.color("oklch(0.3 0.02 40)"); box(ctx, s * HL, 0.95, -0.15, s * (HL + 0.5), 1.25, 0.15); // coupler
    if (fine) for (const bz of [-1.0, 1.0]) { cylX(ctx, 1.1, bz, 0.17, s * HL, s * (HL + 0.45), 8); }
  }
  ctx.metalness(0.3);
}
function wheel(ctx, x, z, fine) {
  const seg = fine ? 12 : 6, r = 0.47, cy = 0.47;
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * 6.2832, b = ((i + 1) / seg) * 6.2832;
    const ax = x + Math.cos(a) * r, ay = cy + Math.sin(a) * r, bx = x + Math.cos(b) * r, by = cy + Math.sin(b) * r;
    ctx.quad(ax, ay, z - 0.07, bx, by, z - 0.07, bx, by, z + 0.07, ax, ay, z + 0.07);
    ctx.tri(x, cy, z + 0.07, ax, ay, z + 0.07, bx, by, z + 0.07); ctx.tri(x, cy, z - 0.07, bx, by, z - 0.07, ax, ay, z - 0.07);
  }
}
function boxcar(ctx, open, fine) {
  const t = tex(ctx, STEEL);
  ctx.albedo(t); ctx.roughness(0.85);
  const body = t ? "oklch(0.72 0.09 40)" : "oklch(0.4 0.08 40)";
  ctx.color(body);
  // ends
  for (const s of [-1, 1]) box(ctx, s * HL - (s > 0 ? 0.08 : 0), F, -HW, s * HL + (s < 0 ? 0.08 : 0), TOP, HW);
  // long sides, with a door gap in the middle
  for (const s of [-1, 1]) {
    const z0 = s > 0 ? HW - 0.08 : -HW, z1 = s > 0 ? HW : -HW + 0.08;
    box(ctx, -HL, F, z0, -DOOR, TOP, z1); box(ctx, DOOR, F, z0, HL, TOP, z1);
    if (!open) box(ctx, -DOOR, F, z0, DOOR, TOP, z1);
    if (fine) { // ribs, door rails, the slid-open door leaf
      ctx.color(t ? "oklch(0.62 0.08 40)" : "oklch(0.34 0.07 40)");
      for (let x = -HL + 0.6; x < HL - 0.4; x += 1.25) if (Math.abs(x) > DOOR + 0.1 || !open) box(ctx, x, F, s * HW - 0.04, x + 0.1, TOP, s * (HW + 0.06));
      box(ctx, -HL + 0.2, TOP - 0.2, s * HW, HL - 0.2, TOP - 0.08, s * (HW + 0.1));
      if (open) box(ctx, DOOR + 0.1, F + 0.1, s * (HW + 0.1), DOOR + 2.7, TOP - 0.1, s * (HW + 0.18));
      ctx.color(t ? "oklch(0.95 0.01 90)" : "oklch(0.8 0.01 90)"); box(ctx, -5.6, 3.0, s * (HW + 0.065), -3.2, 3.5, s * (HW + 0.07)); // stencilled number plate
      ctx.color(body);
    }
  }
  // floor planks and a curved roof
  ctx.albedo(null); ctx.color("oklch(0.36 0.03 55)"); box(ctx, -HL + 0.08, F, -HW + 0.08, HL - 0.08, F + 0.06, HW - 0.08);
  ctx.albedo(t); ctx.color(t ? "oklch(0.6 0.02 240)" : "oklch(0.32 0.01 240)");
  const n = fine ? 6 : 2;
  for (let i = 0; i < n; i++) {
    const a0 = -HW + (2 * HW * i) / n, a1 = -HW + (2 * HW * (i + 1)) / n, y = (z) => TOP + 0.35 * (1 - (z / HW) ** 2);
    ctx.quad(-HL, y(a0), a0, -HL, y(a1), a1, HL, y(a1), a1, HL, y(a0), a0);
    ctx.quad(HL, y(a0) - 0.05, a0, HL, y(a1) - 0.05, a1, -HL, y(a1) - 0.05, a1, -HL, y(a0) - 0.05, a0);
  }
  ctx.color("oklch(0.96 0.005 240)"); if (fine) box(ctx, -HL + 0.3, TOP + 0.32, -0.9, HL - 0.5, TOP + 0.4, 0.8); // snow on the roof
  if (open) { ctx.albedo(null); ctx.color("oklch(0.4 0.04 55)"); for (const s of [-1, 1]) box(ctx, -1.0, 0.6, s * HW, 1.0, 0.7, s * (HW + 0.7)); } // plank steps
  ctx.albedo(null);
}
function tank(ctx, fine) {
  const t = tex(ctx, STEEL);
  ctx.albedo(t); ctx.color(t ? "oklch(0.5 0.01 240)" : "oklch(0.22 0.01 240)"); ctx.metalness(0.4); ctx.roughness(0.6);
  cylX(ctx, 2.75, 0, 1.4, -HL + 0.4, HL - 0.4, fine ? 18 : 8);
  for (const s of [-1, 1]) cylX(ctx, 2.75, 0, 1.25, s * (HL - 0.4), s * (HL - 0.05), fine ? 14 : 6);
  box(ctx, -HL + 1, 1.3, -0.9, HL - 1, 1.6, 0.9); // saddles band
  ctx.color("oklch(0.3 0.02 240)");
  cylY(ctx, 0, 0, 0.5, 4.1, 4.5, fine ? 12 : 6); // dome
  if (fine) {
    for (const x of [-4, -1.5, 1.5, 4]) box(ctx, x - 0.06, 1.35, -1.45, x + 0.06, 4.2, 1.45); // bands
    ctx.color("oklch(0.55 0.15 60)"); box(ctx, -HL + 0.6, 2.6, -1.42, HL - 0.6, 2.85, -1.38); box(ctx, -HL + 0.6, 2.6, 1.38, HL - 0.6, 2.85, 1.42); // a faded hazard stripe
    ctx.color("oklch(0.96 0.005 240)"); box(ctx, -HL + 0.8, 4.12, -0.6, HL - 0.8, 4.18, 0.6);
    ctx.color("oklch(0.25 0.02 40)"); box(ctx, -1, 4.15, -0.7, 1, 4.2, 0.7); // walkway
  }
  ctx.albedo(null);
}
export function geometry(ctx) {
  const k = ctx.params?.kind ?? "box", fine = ctx.lod <= 2;
  chassis(ctx, fine);
  if (k === "tank") tank(ctx, fine); else boxcar(ctx, k === "open", fine);
}
export function collider(ctx) {
  const k = ctx.params?.kind ?? "box";
  const under = cb(-HL, 0.5, -HW + 0.1, HL, F, HW - 0.1);
  if (k === "tank") return [under, cb(-HL + 0.4, F, -1.4, HL - 0.4, 4.2, 1.4)];
  if (k === "box") return [under, cb(-HL, F, -HW, HL, TOP + 0.35, HW)];
  return [under, cb(-HL, F - 0.05, -HW, HL, F + 0.06, HW), cb(-HL, TOP, -HW, HL, TOP + 0.35, HW),
    cb(-HL, F, -HW, -HL + 0.08, TOP, HW), cb(HL - 0.08, F, -HW, HL, TOP, HW),
    ...[-1, 1].flatMap((s) => { const z0 = s > 0 ? HW - 0.08 : -HW, z1 = s > 0 ? HW : -HW + 0.08; return [cb(-HL, F, z0, -DOOR, TOP, z1), cb(DOOR, F, z0, HL, TOP, z1), cb(-1, 0, s > 0 ? HW : -HW - 0.7, 1, 0.7, s > 0 ? HW + 0.7 : -HW)]; })];
}
