// Metro kit for the ЛОББИ station "Кобальтовая": a Soviet 81-717-style car, a whole track bed,
// tiled columns, slatted benches, fluorescent fixtures, a ticket kiosk and a litter urn.
// params.kind picks the piece. Each piece is one mesh: one object replaces a stack of boxes.
import { box, cylY } from "./shapes.js";

const TILE = "cdn/texture-abandoned-subway-wall-tiles-missing-tiles-black-mold-rust-water-streaks.png"; // abandoned look (creator 2026-12-01)
const CONC = "cdn/texture-wet-cracked-dark-concrete-floor-grime-oil-stains-debris.png";
const RUST = "cdn/texture-rusted-peeling-blue-paint-train-metal-grime-faded-graffiti.png";
const fine = (ctx, n = 2) => ctx.lod <= n;
const pic = (ctx, p, n = 2) => (ctx.lod <= n && ctx.quality !== "low" ? p : null);

// ── shared bits ────────────────────────────────────────────────────────────
// a cylinder along x (axle, buffer), centre (cy, cz)
function cylX(ctx, cy, cz, r, x0, x1, seg = 10) {
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * 6.2832, b = ((i + 1) / seg) * 6.2832;
    const ay = cy + Math.cos(a) * r, az = cz + Math.sin(a) * r, by = cy + Math.cos(b) * r, bz = cz + Math.sin(b) * r;
    ctx.quad(x0, ay, az, x0, by, bz, x1, by, bz, x1, ay, az);
    ctx.tri(x1, cy, cz, x1, ay, az, x1, by, bz); ctx.tri(x0, cy, cz, x0, by, bz, x0, ay, az);
  }
}
// a disc wheel facing ±z: tread + flange + hub
function wheel(ctx, x, y, z, r, seg) {
  const w = 0.12, fl = 0.04;
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * 6.2832, b = ((i + 1) / seg) * 6.2832;
    const c = (t, rr) => [x + Math.cos(t) * rr, y + Math.sin(t) * rr];
    const [ax, ay] = c(a, r), [bx, by] = c(b, r), [fax, fay] = c(a, r + fl), [fbx, fby] = c(b, r + fl);
    ctx.quad(ax, ay, z - w / 2, bx, by, z - w / 2, bx, by, z + w / 2, ax, ay, z + w / 2);
    ctx.quad(fax, fay, z - w / 2, fbx, fby, z - w / 2, bx, by, z - w / 2, ax, ay, z - w / 2); // flange ring, inner face
    ctx.quad(fax, fay, z - w / 2 - 0.02, fbx, fby, z - w / 2 - 0.02, fbx, fby, z - w / 2, fax, fay, z - w / 2);
    for (const s of [-1, 1]) ctx.tri(x, y, z + s * w / 2, ...(s > 0 ? [ax, ay, z + w / 2, bx, by, z + w / 2] : [bx, by, z - w / 2, ax, ay, z - w / 2]));
  }
}
// chamfered box: a box whose four vertical edges are cut by c
function cbox(ctx, x0, y0, z0, x1, y1, z1, c) {
  const P = [[x0 + c, z0], [x1 - c, z0], [x1, z0 + c], [x1, z1 - c], [x1 - c, z1], [x0 + c, z1], [x0, z1 - c], [x0, z0 + c]];
  for (let i = 0; i < 8; i++) {
    const [ax, az] = P[i], [bx, bz] = P[(i + 1) % 8];
    ctx.quad(ax, y0, az, ax, y1, az, bx, y1, bz, bx, y0, bz);
  }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  for (let i = 0; i < 8; i++) {
    const [ax, az] = P[i], [bx, bz] = P[(i + 1) % 8];
    ctx.tri(cx, y1, cz, bx, y1, bz, ax, y1, az); ctx.tri(cx, y0, cz, ax, y0, az, bx, y0, bz);
  }
}
// a frustum: square bottom half-size a at y0, b at y1 (a capital's flare, a plinth's slope)
function frust(ctx, cx, cz, a, b, y0, y1) {
  const s = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = s[i], [bx, bz] = s[(i + 1) % 4];
    ctx.quad(cx + ax * a, y0, cz + az * a, cx + ax * b, y1, cz + az * b, cx + bx * b, y1, cz + bz * b, cx + bx * a, y0, cz + bz * a);
  }
}

// ── the car ────────────────────────────────────────────────────────────────
// local: length along x (17 m), centre at origin, rail top at y = -0.09, floor at 0.85 (platform height)
const HL = 8.5, HW = 1.5, SK = 0.55, FL = 0.85, EAVE = 2.55, RY = 0.9;
const BLUE = "oklch(0.36 0.06 240)", BLUE_D = "oklch(0.28 0.05 240)", CREAM = "oklch(0.52 0.03 75)"; // faded, rusting: abandoned since the evacuation
const ROOF = "oklch(0.3 0.03 45)", RUBBER = "oklch(0.13 0.005 250)", STEEL_D = "oklch(0.2 0.01 250)";
function profile(seg) { // half-section from the skirt up over the roof to the other skirt: [y, z]
  const p = [[SK, HW - 0.12], [FL - 0.1, HW], [EAVE, HW]];
  for (let i = 1; i < seg; i++) { const t = (i / seg) * Math.PI; p.push([EAVE + Math.sin(t) * RY, Math.cos(t) * HW]); }
  p.push([EAVE, -HW], [FL - 0.1, -HW], [SK, -HW + 0.12]);
  return p;
}
function car(ctx, cab) {
  const f1 = fine(ctx, 1), f2 = fine(ctx, 2), f3 = fine(ctx, 3);
  const prof = profile(f2 ? 12 : f3 ? 6 : 3);
  // the shell: lower band blue, roof grey
  ctx.metalness(0.25); ctx.roughness(0.8); ctx.albedo(pic(ctx, RUST));
  if (f2) ctx.smooth();
  for (let i = 0; i < prof.length - 1; i++) {
    const [ay, az] = prof[i], [by, bz] = prof[i + 1];
    ctx.color(ay >= EAVE - 0.01 && by >= EAVE - 0.01 ? ROOF : BLUE);
    ctx.quad(-HL, ay, az, -HL, by, bz, HL, by, bz, HL, ay, az);
  }
  ctx.flat(); ctx.albedo(null);
  // the belly
  ctx.color(STEEL_D); ctx.metalness(0.3); ctx.roughness(0.8);
  ctx.quad(-HL, SK, -HW + 0.12, -HL, SK, HW - 0.12, HL, SK, HW - 0.12, HL, SK, -HW + 0.12);
  // the two ends: a fan from the section's middle
  for (const e of [-1, 1]) {
    const x = e * HL, isCab = cab === e;
    ctx.color(isCab ? BLUE : BLUE_D); ctx.metalness(0.45); ctx.roughness(0.45);
    for (let i = 0; i < prof.length - 1; i++) {
      const [ay, az] = prof[i], [by, bz] = prof[i + 1];
      if (e > 0) ctx.tri(x, 1.9, 0, x, by, bz, x, ay, az); else ctx.tri(x, 1.9, 0, x, ay, az, x, by, bz);
    }
    ctx.quad(x, SK, -HW + 0.12, x, SK, HW - 0.12, x, 1.9, 0, x, 1.9, 0);
    if (isCab) cabFace(ctx, x, e, f1, f2);
    else if (f3) { // gangway: a rubber diaphragm and an end door
      ctx.color(RUBBER); ctx.roughness(0.95); ctx.metalness(0);
      box(ctx, Math.min(x, x + e * 0.3), FL, -0.75, Math.max(x, x + e * 0.3), 2.85, 0.75);
      if (f2) for (let k = 1; k < 3; k++) { const xx = x + e * 0.1 * k; box(ctx, Math.min(xx, xx + e * 0.03), FL - 0.05, -0.8, Math.max(xx, xx + e * 0.03), 2.9, 0.8); }
    }
  }
  // the sides: doors, windows, the cream stripe, the number
  const DOORS = [-6.3, -2.1, 2.1, 6.3], DW = 0.66;
  for (const s of [-1, 1]) {
    const z = s * (HW + 0.004), z2 = s * (HW + 0.012);
    const face = (x0, y0, x1, y1, zz) => s > 0 ? ctx.quad(x0, y0, zz, x1, y0, zz, x1, y1, zz, x0, y1, zz) : ctx.quad(x0, y0, zz, x0, y1, zz, x1, y1, zz, x1, y0, zz);
    // cream stripe under the windows, broken by the doors
    ctx.color(CREAM); ctx.metalness(0.2); ctx.roughness(0.5);
    let x = -HL + 0.1;
    for (const d of [...DOORS, HL + 10]) { const e = Math.min(d - DW - 0.06, HL - 0.1); if (e > x) face(x, 1.32, e, 1.44, z); x = d + DW + 0.06; }
    // windows: lit interior behind dark glass, black rubber frames
    for (let w = 0; w <= DOORS.length; w++) {
      const xa = w === 0 ? -HL + (cab === -1 ? 1.9 : 0.5) : DOORS[w - 1] + DW + 0.35;
      const xb = w === DOORS.length ? HL - (cab === 1 ? 1.9 : 0.5) : DOORS[w] - DW - 0.35;
      if (xb - xa < 0.5) continue;
      ctx.color(RUBBER); ctx.roughness(0.9); ctx.metalness(0);
      face(xa - 0.05, 1.6, xb + 0.05, 2.42, z);
      const n = Math.max(1, Math.round((xb - xa) / 1.1));
      for (let k = 0; k < n; k++) {
        const a = xa + ((xb - xa) * k) / n + 0.04, b = xa + ((xb - xa) * (k + 1)) / n - 0.04;
        ctx.color("oklch(0.75 0.03 220)"); ctx.emissive("oklch(0.16 0.02 85)"); ctx.roughness(0.08); ctx.metalness(0.2);
        face(a, 1.66, b, 2.36, z2);
        ctx.emissive(null);
        if (f2 && k % 2 === 0) { ctx.color(RUBBER); face(a, 2.12, b, 2.16, s * (HW + 0.018)); } // the drop-light's frame
      }
    }
    // doors: two leaves, rubber seams, each with a window
    for (const d of DOORS) {
      ctx.color(RUBBER); ctx.roughness(0.9); ctx.metalness(0);
      face(d - DW - 0.05, FL - 0.02, d + DW + 0.05, 2.52, z);
      for (const l of [-1, 1]) {
        const a = l < 0 ? d - DW : d + 0.015, b = l < 0 ? d - 0.015 : d + DW;
        ctx.color(BLUE); ctx.metalness(0.45); ctx.roughness(0.4);
        face(a, FL, b, 2.48, z2);
        ctx.color("oklch(0.75 0.03 220)"); ctx.emissive("oklch(0.16 0.02 85)"); ctx.roughness(0.08);
        face(a + 0.1, 1.62, b - 0.1, 2.32, s * (HW + 0.02));
        ctx.emissive(null);
        if (f2) { ctx.color(CREAM); ctx.roughness(0.5); face(a, 1.32, b, 1.44, s * (HW + 0.018)); }
      }
      if (f2) { ctx.color("oklch(0.85 0.01 250)"); ctx.metalness(0.8); ctx.roughness(0.3); face(d - DW - 0.1, 2.55, d + DW + 0.1, 2.6, s * (HW + 0.03)); } // the door's drip rail
    }
    if (f2) { // the car number plate, the rain gutter along the eave, the bottom sill
      ctx.color(CREAM); ctx.roughness(0.5); ctx.metalness(0.1);
      face(cab ? -cab * 4.5 - 0.35 : -0.35, 2.6, cab ? -cab * 4.5 + 0.35 : 0.35, 2.75, z2);
      ctx.color(ROOF); ctx.metalness(0.6); ctx.roughness(0.4);
      box(ctx, -HL, EAVE + 0.02, s > 0 ? HW - 0.02 : -HW - 0.06, HL, EAVE + 0.08, s > 0 ? HW + 0.06 : -HW + 0.02);
      ctx.color(BLUE_D);
      box(ctx, -HL, FL - 0.14, s > 0 ? HW - 0.02 : -HW - 0.04, HL, FL - 0.08, s > 0 ? HW + 0.04 : -HW + 0.02);
    }
  }
  // the roof: a walkway of vents down the spine
  if (f3) {
    ctx.color("oklch(0.5 0.015 250)"); ctx.metalness(0.6); ctx.roughness(0.5);
    for (let k = -3; k <= 3; k++) { const vx = k * 2.2; box(ctx, vx - 0.55, EAVE + RY - 0.04, -0.35, vx + 0.55, EAVE + RY + 0.1, 0.35); if (f1) box(ctx, vx - 0.45, EAVE + RY + 0.1, -0.25, vx + 0.45, EAVE + RY + 0.14, 0.25); }
  }
  // the underframe: equipment boxes between the bogies, then two bogies
  ctx.color(STEEL_D); ctx.metalness(0.35); ctx.roughness(0.85);
  if (f3) for (const [x0, x1, z0, z1] of [[-4.8, -2.6, -1.25, -0.2], [-2.2, 1.4, 0.2, 1.25], [1.8, 4.8, -1.25, -0.3], [-4.6, -3.2, 0.3, 1.2], [2.4, 4.6, 0.4, 1.25]]) {
    box(ctx, x0, 0.12, z0, x1, SK, z1);
    if (f1) { ctx.color("oklch(0.28 0.01 250)"); box(ctx, x0 + 0.08, 0.2, z0 < 0 ? z0 - 0.02 : z1, x1 - 0.08, 0.24, z0 < 0 ? z0 : z1 + 0.02); ctx.color(STEEL_D); } // a hinge strip
  }
  for (const bx of [-(HL - 2.3), HL - 2.3]) bogie(ctx, bx, f1, f2, f3);
}
function cabFace(ctx, x, e, f1, f2) {
  const o = (d) => x + e * d; // a little proud of the end
  const fq = (y0, z0, y1, z1, d) => e > 0 ? ctx.quad(o(d), y0, z0, o(d), y0, z1, o(d), y1, z1, o(d), y1, z0) : ctx.quad(o(d), y0, z0, o(d), y1, z0, o(d), y1, z1, o(d), y0, z1);
  // the black windscreen band, two panes and a pillar
  ctx.color(RUBBER); ctx.roughness(0.9); ctx.metalness(0);
  fq(1.65, -1.35, 2.75, 1.35, 0.005);
  ctx.color("oklch(0.25 0.03 230)"); ctx.roughness(0.05); ctx.metalness(0.5); ctx.emissive("oklch(0.2 0.02 230)");
  fq(1.72, -1.28, 2.68, -0.08, 0.012); fq(1.72, 0.08, 2.68, 1.28, 0.012);
  ctx.emissive(null);
  // the route board over the screen
  ctx.color("oklch(0.15 0.01 250)"); ctx.roughness(0.6); fq(2.82, -0.45, 3.05, 0.45, 0.01);
  ctx.color("oklch(0.85 0.12 85)"); ctx.emissive("oklch(0.8 0.14 80)"); fq(2.86, -0.38, 3.01, 0.38, 0.016); ctx.emissive(null);
  // a cream band, then headlamps low, tail lamps high
  ctx.color(CREAM); ctx.roughness(0.5); ctx.metalness(0.2); fq(1.32, -HW + 0.05, 1.44, HW - 0.05, 0.008);
  for (const s of [-1, 1]) {
    ctx.color("oklch(0.3 0.01 250)"); ctx.metalness(0.7); fq(0.98, s * 0.95 - 0.2, 1.24, s * 0.95 + 0.2, 0.01);
    ctx.color("#fff4d6"); ctx.emissive("#ffe9b8"); fq(1.02, s * 0.95 - 0.15, 1.2, s * 0.95 + 0.15, 0.02);
    ctx.color("#ff3020"); ctx.emissive("#ff2010"); fq(0.98, s * 0.55 - 0.07, 1.12, s * 0.55 + 0.07, 0.02);
    ctx.emissive(null);
  }
  // the coupler and two buffers' anticlimber
  ctx.color(STEEL_D); ctx.metalness(0.6); ctx.roughness(0.6);
  box(ctx, Math.min(x, o(0.12)), 0.6, -1.3, Math.max(x, o(0.12)), 0.78, 1.3);
  if (f2) { box(ctx, Math.min(x, o(0.55)), 0.4, -0.14, Math.max(x, o(0.55)), 0.62, 0.14); box(ctx, Math.min(o(0.5), o(0.7)), 0.33, -0.22, Math.max(o(0.5), o(0.7)), 0.7, 0.22); }
  if (f1) { ctx.color("oklch(0.85 0.01 250)"); ctx.metalness(0.8); ctx.roughness(0.3); for (const s of [-1, 1]) box(ctx, Math.min(x, o(0.06)), 0.9, s * 1.25 - 0.02, Math.max(x, o(0.06)), 2.6, s * 1.25 + 0.02); } // grab handles
}
function bogie(ctx, bx, f1, f2, f3) {
  const R = 0.4, Y = 0.31, A = 1.1, G = 0.76;
  ctx.color("oklch(0.18 0.01 60)"); ctx.metalness(0.6); ctx.roughness(0.7);
  // side frames, the bolster, springs
  for (const s of [-1, 1]) {
    const z = s * (G + 0.18);
    box(ctx, bx - A - 0.55, Y - 0.05, z - 0.07, bx + A + 0.55, Y + 0.2, z + 0.07);
    if (f3) box(ctx, bx - 0.5, Y + 0.05, z - 0.09, bx + 0.5, Y + 0.32, z + 0.09);
    if (f2) for (const ax of [-A, A]) { box(ctx, bx + ax - 0.17, Y - 0.12, z - 0.1, bx + ax + 0.17, Y + 0.12, z + 0.1); } // axle boxes
    if (f1) { ctx.color("oklch(0.55 0.15 35)"); for (const kx of [-0.3, 0.3]) cylY(ctx, bx + kx, z, 0.08, Y + 0.2, SK - 0.02, 8); ctx.color("oklch(0.18 0.01 60)"); } // red coil springs
  }
  box(ctx, bx - 0.35, Y + 0.08, -G - 0.1, bx + 0.35, Y + 0.24, G + 0.1);
  if (!f3) return;
  ctx.color("oklch(0.32 0.02 60)"); ctx.metalness(0.85); ctx.roughness(0.35);
  for (const ax of [-A, A]) {
    for (const s of [-1, 1]) wheel(ctx, bx + ax, Y, s * G, R, f1 ? 16 : f2 ? 10 : 6);
    if (f2) { ctx.color("oklch(0.25 0.01 60)"); const seg = 8; for (let i = 0; i < seg; i++) { const a = (i / seg) * 6.2832, b = ((i + 1) / seg) * 6.2832; ctx.quad(bx + ax + Math.cos(a) * 0.07, Y + Math.sin(a) * 0.07, -G, bx + ax + Math.cos(a) * 0.07, Y + Math.sin(a) * 0.07, G, bx + ax + Math.cos(b) * 0.07, Y + Math.sin(b) * 0.07, G, bx + ax + Math.cos(b) * 0.07, Y + Math.sin(b) * 0.07, -G); } ctx.color("oklch(0.32 0.02 60)"); }
  }
  if (f1) { ctx.color("oklch(0.15 0.01 60)"); for (const s of [-1, 1]) box(ctx, bx - 0.18, Y - 0.06, s * (G + 0.32) - 0.05, bx + 0.18, Y + 0.08, s * (G + 0.32) + 0.05); } // the collector shoe toward the third rail
}

// ── the track bed: trough, sleepers, two rails, the covered third rail ─────
function track(ctx, len, side) {
  const H = len / 2, f1 = fine(ctx, 1), f2 = fine(ctx, 2), f3 = fine(ctx, 3);
  ctx.albedo(pic(ctx, CONC)); ctx.color("oklch(0.32 0.01 60)"); ctx.roughness(0.95); ctx.metalness(0);
  box(ctx, -H, 0, -2.6, H, 0.3, 2.6);
  ctx.albedo(null);
  if (f3) { ctx.color("oklch(0.12 0.005 60)"); box(ctx, -H, 0.3, -0.25, H, 0.302, 0.25); } // the drain channel, wet black
  // sleepers
  if (f3) {
    ctx.color("oklch(0.4 0.01 70)"); ctx.roughness(0.9);
    for (let x = -H + 0.7; x < H; x += f2 ? 0.7 : 1.4) box(ctx, x - 0.13, 0.3, -1.25, x + 0.13, 0.44, 1.25);
  }
  // rails: foot, web, head polished on top
  for (const s of [-1, 1]) {
    const z = s * 0.75;
    ctx.color("oklch(0.3 0.03 50)"); ctx.metalness(0.7); ctx.roughness(0.7);
    box(ctx, -H, 0.44, z - 0.075, H, 0.465, z + 0.075);
    box(ctx, -H, 0.465, z - 0.012, H, 0.525, z + 0.012);
    box(ctx, -H, 0.525, z - 0.036, H, 0.552, z + 0.036);
    ctx.color("oklch(0.78 0.01 250)"); ctx.metalness(0.95); ctx.roughness(0.18);
    ctx.quad(-H, 0.5605, z - 0.03, -H, 0.5605, z + 0.03, H, 0.5605, z + 0.03, H, 0.5605, z - 0.03);
    if (f1) { ctx.color("oklch(0.25 0.02 50)"); ctx.metalness(0.6); ctx.roughness(0.6); for (let x = -H + 0.7; x < H; x += 0.7) for (const q of [-1, 1]) box(ctx, x - 0.06, 0.44, z + q * 0.1 - 0.035, x + 0.06, 0.5, z + q * 0.1 + 0.035); } // clips
  }
  // the third rail on insulators, under a yellow-edged wooden cover, on the wall side
  const zr = side * 1.75;
  ctx.color("oklch(0.35 0.02 60)"); ctx.metalness(0.7); ctx.roughness(0.6);
  box(ctx, -H, 0.62, zr - 0.04, H, 0.72, zr + 0.04);
  ctx.color("oklch(0.3 0.03 60)"); ctx.metalness(0); ctx.roughness(0.9);
  box(ctx, -H, 0.8, zr - 0.15, H, 0.84, zr + 0.15);
  if (f2) { ctx.color("oklch(0.75 0.15 90)"); box(ctx, -H, 0.84, zr - 0.15, H, 0.846, zr - 0.11); box(ctx, -H, 0.84, zr + 0.11, H, 0.846, zr + 0.15); }
  if (f3) for (let x = -H + 2; x < H; x += 4) {
    ctx.color("oklch(0.25 0.01 60)"); ctx.metalness(0.6); box(ctx, x - 0.08, 0.3, zr - 0.2, x + 0.08, 0.84, zr - 0.15); // bracket
    ctx.color("oklch(0.7 0.02 80)"); ctx.metalness(0); ctx.roughness(0.4); cylY(ctx, x, zr, 0.07, 0.44, 0.62, f1 ? 10 : 6); // porcelain insulator
  }
  // cable trays on the trough wall
  if (f2) { ctx.color("oklch(0.15 0.005 250)"); ctx.roughness(0.8); for (const dy of [0.95, 1.08, 1.21]) cylX(ctx, dy, side * 2.5, 0.035, -H, H, 6); }
}

// ── a tiled column on a granite plinth with a steel capital ───────────────
function column(ctx, H = 5.65) {
  const d = H - 5.65;
  const f2 = fine(ctx, 2), f3 = fine(ctx, 3);
  ctx.color("oklch(0.3 0.015 30)"); ctx.metalness(0.15); ctx.roughness(0.3);
  cbox(ctx, -0.52, 0, -0.52, 0.52, 0.48, 0.52, 0.06);
  frust(ctx, 0, 0, 0.52, 0.44, 0.48, 0.6);
  if (f3) { ctx.color("oklch(0.22 0.01 30)"); cbox(ctx, -0.535, 0.02, -0.535, 0.535, 0.08, 0.535, 0.06); } // the scuffed toe
  ctx.albedo(pic(ctx, TILE)); ctx.color("oklch(0.5 0.025 190)"); ctx.metalness(0); ctx.roughness(0.45);
  cbox(ctx, -0.4, 0.6, -0.4, 0.4, 5.25 + d, 0.4, f2 ? 0.07 : 0);
  ctx.albedo(null);
  if (f2) { // two brass bands and a dado line
    ctx.color("oklch(0.36 0.05 65)"); ctx.metalness(0.6); ctx.roughness(0.7); // tarnished brass
    for (const y of [1.3, 4.75 + d, 4.95 + d]) cbox(ctx, -0.415, y, -0.415, 0.415, y + 0.06, 0.415, 0.075);
  }
  ctx.color("oklch(0.42 0.01 250)"); ctx.metalness(0.8); ctx.roughness(0.4);
  frust(ctx, 0, 0, 0.4, 0.5, 5.25 + d, 5.45 + d);
  box(ctx, -0.53, 5.45 + d, -0.53, 0.53, H, 0.53);
}

// ── a slatted bench with cast-iron ends; the sitter faces -z ──────────────
function bench(ctx) {
  const f2 = fine(ctx, 2);
  ctx.color("oklch(0.4 0.07 55)"); ctx.metalness(0); ctx.roughness(0.75);
  const n = f2 ? 5 : 2;
  for (let i = 0; i < n; i++) { const z0 = -0.24 + (i * 0.48) / n; box(ctx, -1.1, 0.4, z0, 1.1, 0.45, z0 + 0.48 / n - 0.02); }
  const m = f2 ? 3 : 1;
  for (let i = 0; i < m; i++) { const y0 = 0.52 + (i * 0.4) / m; box(ctx, -1.1, y0, 0.2, 1.1, y0 + 0.4 / m - 0.03, 0.25); }
  ctx.color("oklch(0.18 0.01 250)"); ctx.metalness(0.7); ctx.roughness(0.5);
  for (const x of [-0.95, 0.95]) {
    box(ctx, x - 0.04, 0, -0.22, x + 0.04, 0.06, 0.24); // the foot
    box(ctx, x - 0.035, 0.06, -0.18, x + 0.035, 0.4, -0.12);
    box(ctx, x - 0.035, 0.06, 0.18, x + 0.035, 0.95, 0.24);
    box(ctx, x - 0.035, 0.36, -0.22, x + 0.035, 0.4, 0.24);
    if (f2) { box(ctx, x - 0.04, 0.62, -0.25, x + 0.04, 0.66, 0.22); box(ctx, x - 0.035, 0.4, -0.22, x + 0.035, 0.62, -0.17); } // armrest
  }
  box(ctx, -0.95, 0.12, 0.2, 0.95, 0.16, 0.23); // the stretcher
}

// ── a fluorescent fixture hung from the vault ─────────────────────────────
function lamp(ctx) {
  ctx.color("oklch(0.55 0.01 250)"); ctx.metalness(0.8); ctx.roughness(0.4);
  box(ctx, -1.55, 0.06, -0.2, 1.55, 0.16, 0.2);
  for (const x of [-1.2, 1.2]) box(ctx, x - 0.012, 0.16, -0.012, x + 0.012, 0.5, 0.012);
  ctx.color("#d8cfb0"); ctx.emissive("oklch(0.78 0.07 95)"); ctx.roughness(0.6); ctx.metalness(0);
  box(ctx, -1.5, 0, -0.16, 1.5, 0.06, 0.16);
  ctx.emissive(null);
  if (fine(ctx, 2)) { ctx.color("oklch(0.5 0.01 250)"); for (let x = -1.25; x <= 1.26; x += 0.5) box(ctx, x - 0.01, -0.005, -0.17, x + 0.01, 0.01, 0.17); } // the louvre
}

// ── the ticket kiosk: window faces -z ─────────────────────────────────────
function kiosk(ctx) {
  const f2 = fine(ctx, 2);
  const G = "oklch(0.34 0.05 160)";
  ctx.color("oklch(0.25 0.02 160)"); ctx.roughness(0.6);
  box(ctx, -1.2, 0, -0.8, 1.2, 0.12, 0.8);
  ctx.color(G); ctx.roughness(0.55); ctx.metalness(0.3);
  box(ctx, -1.2, 0.12, -0.8, 1.2, 0.95, 0.8); // the lower body
  box(ctx, -1.2, 0.95, 0.7, 1.2, 2.45, 0.8); box(ctx, -1.2, 0.95, -0.8, -1.05, 2.45, 0.8); box(ctx, 1.05, 0.95, -0.8, 1.2, 2.45, 0.8);
  box(ctx, -1.05, 1.95, -0.8, 1.05, 2.45, -0.7);
  // the lit inside seen through the glass
  ctx.color("oklch(0.85 0.06 80)"); ctx.emissive("oklch(0.75 0.12 75)"); ctx.metalness(0);
  ctx.quad(-1.05, 0.95, 0.69, 1.05, 0.95, 0.69, 1.05, 1.95, 0.69, -1.05, 1.95, 0.69);
  ctx.emissive(null);
  ctx.color("oklch(0.2 0.02 70)"); box(ctx, -1.05, 0.95, -0.7, 1.05, 0.98, 0.7); // the till's desk
  ctx.color("oklch(0.75 0.03 210)", 0.35); ctx.roughness(0.05); ctx.metalness(0.3);
  ctx.quad(-1.05, 0.98, -0.76, -1.05, 1.95, -0.76, 1.05, 1.95, -0.76, 1.05, 0.98, -0.76);
  ctx.color(null);
  ctx.color("oklch(0.6 0.02 250)"); ctx.metalness(0.8); ctx.roughness(0.3);
  box(ctx, -1.3, 0.92, -0.95, 1.3, 0.97, -0.75); // the counter
  if (f2) { ctx.color("oklch(0.2 0.01 250)"); box(ctx, -0.3, 0.97, -0.77, 0.3, 1.12, -0.74); } // the coin slot
  // roof with an overhang and a glowing «КАССА» band
  ctx.color("oklch(0.25 0.03 160)"); ctx.metalness(0.4);
  box(ctx, -1.35, 2.45, -0.95, 1.35, 2.6, 0.95);
  ctx.color("oklch(0.55 0.14 250)"); ctx.emissive("oklch(0.45 0.14 255)");
  box(ctx, -1.0, 2.62, -0.86, 1.0, 2.95, -0.8);
  ctx.emissive(null);
}

// ── a concrete litter urn with a steel liner ──────────────────────────────
function urn(ctx) {
  ctx.color("oklch(0.5 0.01 80)"); ctx.roughness(0.9); ctx.metalness(0); ctx.smooth();
  const seg = fine(ctx, 2) ? 16 : 8, prof = [[0, 0.18], [0.08, 0.2], [0.55, 0.26], [0.7, 0.28], [0.75, 0.24]];
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = (i / seg) * 6.2832, b = ((i + 1) / seg) * 6.2832, [y0, r0] = prof[j], [y1, r1] = prof[j + 1];
    ctx.quad(Math.cos(a) * r0, y0, Math.sin(a) * r0, Math.cos(a) * r1, y1, Math.sin(a) * r1, Math.cos(b) * r1, y1, Math.sin(b) * r1, Math.cos(b) * r0, y0, Math.sin(b) * r0);
  }
  ctx.flat(); ctx.color("oklch(0.3 0.01 250)"); ctx.metalness(0.8); ctx.roughness(0.4);
  cylY(ctx, 0, 0, 0.22, 0.45, 0.78, seg);
  ctx.color("oklch(0.08 0 0)"); cylY(ctx, 0, 0, 0.19, 0.5, 0.785, seg);
}

export function geometry(ctx) {
  const p = ctx.params ?? {};
  switch (p.kind) {
    case "car": return car(ctx, p.cab ?? 0);
    case "track": return track(ctx, p.length ?? 64, p.side ?? 1);
    case "column": return column(ctx, p.h ?? 5.65);
    case "bench": return bench(ctx);
    case "lamp": return lamp(ctx);
    case "kiosk": return kiosk(ctx);
    case "urn": return urn(ctx);
  }
}
export function collider(ctx) {
  const p = ctx.params ?? {};
  switch (p.kind) {
    case "car": return { kind: "box", width: HL * 2, height: EAVE + RY - SK, depth: HW * 2, center: [0, (EAVE + RY + SK) / 2, 0] };
    case "track": return { kind: "box", width: p.length ?? 64, height: 0.44, depth: 5.2, center: [0, 0.22, 0] };
    case "column": return { kind: "box", width: 1.05, height: p.h ?? 5.65, depth: 1.05, center: [0, (p.h ?? 5.65) / 2, 0] };
    case "bench": return [{ kind: "box", width: 2.2, height: 0.45, depth: 0.5, center: [0, 0.225, 0] }, { kind: "box", width: 2.2, height: 0.5, depth: 0.08, center: [0, 0.7, 0.22] }];
    case "lamp": return null;
    case "kiosk": return { kind: "box", width: 2.4, height: 2.6, depth: 1.6, center: [0, 1.3, 0] };
    case "urn": return { kind: "cylinder", radiusTop: 0.28, radiusBottom: 0.2, height: 0.78, center: [0, 0.39, 0] };
  }
  return null;
}
