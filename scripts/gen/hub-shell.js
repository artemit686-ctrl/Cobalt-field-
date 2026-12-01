// CONFLICT ZONE bunker shell dressing, drawn in ROOM coordinates (the row stands at the room origin, floor top y 0).
// Painted lower wall band with skirting and trim, concrete pilasters, panel joints, two pipe runs with brackets,
// collars and a valve, a three-wire cable bundle on clips, ceiling cables between the ribs, a junction box,
// the galvanised ventilation duct under the ceiling, two hanging bulbs on cords, and floor grime. No collider:
// the room's walls already stop a body.
import { box, cylY, xf, cylX, tube, hang, rbox, stain } from "./hub-lib.js";
const BW = -3.8, LW = -6.6, RW = 6.6, FW = 5.2, CEIL = 4.2; // inner faces
const MAP = [-1.3, 2.45]; // the map board's span on the back wall: nothing laid over it
const CONC = "cdn/texture-cracked-stained-concrete-floor.png";

export function geometry(ctx) {
  const lod = ctx.lod;
  ctx.roughness(0.85);
  // ── painted lower band, skirting and trim, all four walls ────────────────
  const backSpans = [[LW, MAP[0]], [MAP[1], RW]];
  const frontSpans = [[LW, -4.75], [-2.45, RW]]; // the blast door's opening stays bare
  const band = (spans, along) => {
    for (const [a, b] of spans) {
      ctx.color("oklch(0.3 0.03 165)"); along(a, b, 0.0, 0.92, 0.0, 0.022);
      ctx.color("oklch(0.2 0.02 165)"); along(a, b, 0.88, 0.95, 0.0, 0.038);
      ctx.color("oklch(0.14 0.01 80)"); along(a, b, 0.0, 0.12, 0.0, 0.034);
    }
  };
  band(backSpans, (a, b, y0, y1, d0, d1) => box(ctx, a, y0, BW + d0, b, y1, BW + d1));
  band(frontSpans, (a, b, y0, y1, d0, d1) => box(ctx, a, y0, FW - d1, b, y1, FW - d0));
  band([[BW, FW]], (a, b, y0, y1, d0, d1) => box(ctx, LW + d0, y0, a, LW + d1, y1, b));
  band([[BW, FW]], (a, b, y0, y1, d0, d1) => box(ctx, RW - d1, y0, a, RW - d0, y1, b));
  // panel joints in the concrete above the band
  ctx.color("oklch(0.17 0.008 80)");
  for (let x = -5.9; x < 6.5; x += 1.4) if (x < MAP[0] - 0.05 || x > MAP[1] + 0.05) box(ctx, x - 0.012, 0.95, BW, x + 0.012, 3.7, BW + 0.008);
  for (let z = -2.4; z < 5.1; z += 1.4) { box(ctx, LW, 0.95, z - 0.012, LW + 0.008, 3.7, z + 0.012); box(ctx, RW - 0.008, 0.95, z - 0.012, RW, 3.7, z + 0.012); }
  for (const [a, b] of backSpans) box(ctx, a, 2.35, BW, b, 2.37, BW + 0.008);
  // ── concrete pilasters under the ribs ───────────────────────────────────
  ctx.albedo(CONC); ctx.color("oklch(0.78 0.01 80)"); ctx.roughness(0.95);
  for (const x of [2.53, 5.0]) { rbox(ctx, x - 0.1, 0, BW, x + 0.1, CEIL, BW + 0.16, 0.02); }
  rbox(ctx, LW, 0, 1.3, LW + 0.16, CEIL, 1.5, 0.02);
  rbox(ctx, RW - 0.16, 0, -1.4, RW, CEIL, -1.2, 0.02);
  ctx.albedo(null);
  // ── pipes: a big one and a small one along the back wall, round the left corner ─
  ctx.smooth(); ctx.metalness(0.55); ctx.roughness(0.5);
  const seg = lod >= 3 ? 6 : 10;
  ctx.color("oklch(0.34 0.04 150)");
  tube(ctx, [[RW, 3.48, -3.56], [LW + 0.3, 3.48, -3.56], [LW + 0.3, 3.48, FW]], 0.06, seg);
  ctx.color("oklch(0.42 0.05 55)");
  tube(ctx, [[RW, 3.3, -3.64], [LW + 0.22, 3.3, -3.64], [LW + 0.22, 3.0, -3.64], [LW + 0.22, 0.0, -3.64]], 0.035, seg);
  ctx.flat();
  if (lod <= 2) {
    // brackets and collars every 1.2 m
    ctx.color("oklch(0.18 0.005 250)"); ctx.metalness(0.7);
    for (let x = -5.7; x < 6.5; x += 1.2) {
      box(ctx, x - 0.02, 3.4, BW, x + 0.02, 3.44, -3.5);
      box(ctx, x - 0.02, 3.25, BW, x + 0.02, 3.27, -3.6);
      cylX(ctx, 3.48, -3.56, 0.072, x - 0.03, x + 0.03, seg);
    }
    for (let z = -2.6; z < 5; z += 1.2) { box(ctx, LW, 3.4, z - 0.02, LW + 0.36, 3.44, z + 0.02); }
    // a red valve wheel on the big pipe
    ctx.color("oklch(0.38 0.13 28)"); ctx.metalness(0.4);
    cylY(ctx, -2.0, -3.56, 0.018, 3.54, 3.72, 6);
    tube(ctx, Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 6.2832; return [-2.0 + Math.cos(a) * 0.12, 3.72, -3.56 + Math.sin(a) * 0.12]; }), 0.012, 5);
    box(ctx, -2.12, 3.715, -3.565, -1.88, 3.725, -3.555); box(ctx, -2.005, 3.715, -3.68, -1.995, 3.725, -3.44);
    // pressure gauge on the small pipe
    ctx.color("oklch(0.2 0.005 250)"); cylY(ctx, 4.4, -3.64, 0.012, 3.33, 3.42, 6);
    const g = xf(ctx, 4.4, 3.48, -3.64, 0, 90); g.color("oklch(0.25 0.01 250)"); cylY(g, 0, 0, 0.055, -0.02, 0.02, 12);
    g.color("oklch(0.85 0.02 90)"); g.metalness(0.1); cylY(g, 0, 0, 0.045, 0.02, 0.022, 12);
    g.color("oklch(0.3 0.15 28)"); box(g, -0.003, 0.022, -0.035, 0.003, 0.025, 0.005);
  }
  // ── cable bundle on clips along the back wall and the left wall ──────────
  ctx.metalness(0); ctx.roughness(0.6); ctx.smooth();
  const cables = [[-3.75, 0.013, "oklch(0.14 0.005 250)"], [-3.725, 0.009, "oklch(0.2 0.01 250)"], [-3.7, 0.016, "oklch(0.17 0.02 60)"]];
  const clipsX = []; for (let x = RW - 0.1; x > LW + 0.3; x -= 1.0) clipsX.push(x);
  for (const [z, r, col] of cables) {
    ctx.color(col);
    for (let i = 0; i < clipsX.length - 1; i++) tube(ctx, hang([clipsX[i], 3.18, z], [clipsX[i + 1], 3.18, z], 0.05 + 0.02 * ((i * 7) % 3), lod >= 3 ? 3 : 7), r, lod >= 3 ? 4 : 6);
  }
  for (const [k, [dx, r, col]] of cables.entries()) {
    ctx.color(col); const x = LW + 0.1 + k * 0.025;
    for (let z = -3.7; z < FW - 0.9; z += 1.0) tube(ctx, hang([x, 3.18, z], [x, 3.18, z + 1.0], 0.06, lod >= 3 ? 3 : 7), r, lod >= 3 ? 4 : 6);
  }
  ctx.flat(); ctx.color("oklch(0.12 0.005 250)");
  for (const x of clipsX) box(ctx, x - 0.015, 3.15, BW, x + 0.015, 3.22, -3.68);
  // junction box and its conduit
  ctx.color("oklch(0.4 0.012 240)"); ctx.metalness(0.5); ctx.roughness(0.55);
  rbox(ctx, 4.25, 2.45, BW, 4.6, 2.85, -3.68, 0.012);
  ctx.color("oklch(0.75 0.15 90)"); ctx.metalness(0.1); box(ctx, 4.36, 2.6, -3.679, 4.49, 2.7, -3.676);
  ctx.color("oklch(0.15 0.01 80)"); box(ctx, 4.405, 2.62, -3.6755, 4.445, 2.68, -3.674);
  ctx.color("oklch(0.3 0.01 240)"); cylY(ctx, 4.42, -3.74, 0.016, 2.85, 3.18, 6);
  // ── ceiling cables slung rib to rib ─────────────────────────────────────
  if (lod <= 2) {
    ctx.smooth(); ctx.color("oklch(0.13 0.005 250)"); ctx.metalness(0);
    const ribs = [-5, -2.5, 0, 2.5, 5];
    for (const z of [-2.2, 0.9, 3.9]) for (let i = 0; i < ribs.length - 1; i++) if (!(z < 0 && ribs[i] === 2.5)) tube(ctx, hang([ribs[i], 3.7, z], [ribs[i + 1], 3.7, z + 0.1], 0.18 + 0.04 * i, 7), 0.011, 5);
    ctx.flat();
  }
  // ── the ventilation duct, galvanised, under the ceiling between two ribs ─
  {
    const x0 = 3.45, x1 = 4.05, y0 = 3.12, y1 = 3.58, zs = -3.25, ze = FW;
    ctx.color("oklch(0.5 0.008 240)"); ctx.metalness(0.75); ctx.roughness(0.42);
    box(ctx, x0, y0, zs, x1, y1, ze);
    box(ctx, x0 + 0.04, y1, zs, x1 - 0.04, CEIL, zs + 0.5); // the riser into the slab
    ctx.color("oklch(0.42 0.008 240)");
    for (let z = zs + 0.02; z < ze; z += 1.2) box(ctx, x0 - 0.02, y0 - 0.02, z, x1 + 0.02, y1 + 0.02, z + 0.04); // flanges
    if (lod <= 2) {
      ctx.color("oklch(0.25 0.005 240)");
      for (let z = zs + 0.6; z < ze; z += 1.5) { box(ctx, x0 - 0.03, y0 - 0.03, z, x0 - 0.01, CEIL, z + 0.035); box(ctx, x1 + 0.01, y0 - 0.03, z, x1 + 0.03, CEIL, z + 0.035); box(ctx, x0 - 0.03, y0 - 0.03, z, x1 + 0.03, y0 - 0.01, z + 0.035); } // hanger straps
      for (const gz of [-1.6, 1.4]) { // downward grilles
        ctx.color("oklch(0.12 0.005 240)"); box(ctx, x0 + 0.08, y0 - 0.012, gz, x1 - 0.08, y0, gz + 0.45);
        ctx.color("oklch(0.45 0.008 240)"); for (let s = 0; s < 6; s++) box(ctx, x0 + 0.08, y0 - 0.03, gz + 0.02 + s * 0.075, x1 - 0.08, y0 - 0.012, gz + 0.045 + s * 0.075);
      }
      ctx.color("oklch(0.7 0.13 85)"); ctx.metalness(0.1); box(ctx, x1 + 0.001, 3.28, -0.4, x1 + 0.004, 3.42, 0.4); // a painted band
      ctx.color("oklch(0.15 0.01 85)"); for (let k = 0; k < 5; k++) box(ctx, x1 + 0.004, 3.28, -0.36 + k * 0.16, x1 + 0.006, 3.42, -0.3 + k * 0.16);
    }
  }
  // ── two hanging bulbs: cord, socket, tin shade, glowing glass ─────────────
  for (const [bx, by, bz] of [[-4.6, 2.45, -3.25], [5.45, 2.62, -2.35]]) {
    ctx.flat(); ctx.color("oklch(0.12 0.005 250)"); ctx.metalness(0); ctx.roughness(0.6);
    cylY(ctx, bx, bz, 0.006, by + 0.12, CEIL, 5);
    ctx.color("oklch(0.18 0.005 250)"); ctx.metalness(0.6); cylY(ctx, bx, bz, 0.024, by + 0.02, by + 0.13, 8);
    ctx.color("oklch(0.3 0.03 150)"); ctx.roughness(0.5); // the shade: a shallow cone, both faces
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832;
      ctx.quad(bx + Math.cos(a) * 0.03, by + 0.11, bz + Math.sin(a) * 0.03, bx + Math.cos(b) * 0.03, by + 0.11, bz + Math.sin(b) * 0.03, bx + Math.cos(b) * 0.17, by - 0.02, bz + Math.sin(b) * 0.17, bx + Math.cos(a) * 0.17, by - 0.02, bz + Math.sin(a) * 0.17);
    }
    ctx.smooth(); ctx.color("oklch(0.95 0.05 85)"); ctx.emissive(2.4, 1.35, 0.5); ctx.metalness(0); ctx.roughness(0.2);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 10; i++) { // bulb
      const P = (ii, jj) => { const t = -Math.PI / 2 + (jj / 4) * Math.PI, p = (ii / 10) * 6.2832, r = 0.042 * (jj < 2 ? 1 : 0.8); return [bx + Math.cos(t) * Math.cos(p) * r, by - 0.02 + Math.sin(t) * 0.05, bz + Math.cos(t) * Math.sin(p) * r]; };
      const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); ctx.quad(...a, ...d, ...c, ...b);
    }
    ctx.emissive(null); ctx.flat();
  }
  // ── floor grime, oil and water stains; streaks on the walls ─────────────
  if (lod <= 2) {
    ctx.metalness(0); ctx.roughness(0.4);
    const S = [[-4.6, -2.75, 0.75, 0.22], [5.4, -0.6, 0.8, 0.3], [3.3, -1.75, 0.5, 0.18], [-5.2, 2.6, 0.9, 0.2], [0.5, -2.45, 0.65, 0.16], [-2.2, -2.55, 0.55, 0.2], [-3.6, 4.5, 1.0, 0.22], [4.9, 3.4, 0.8, 0.18], [1.6, 2.4, 0.45, 0.12], [-1.4, 3.2, 0.5, 0.12], [5.6, -3.2, 0.5, 0.2]];
    let lay = 0;
    for (const [x, z, r, a] of S) { stain(ctx, x, 0.003 + (lay++ % 3) * 0.004, z, r, "oklch(0.12 0.012 70)", a, 3); }
    ctx.color("oklch(0.08 0.01 60)", 0.35); stain(ctx, 5.2, 0.016, -0.3, 0.35, "oklch(0.06 0.01 60)", 0.45, 2); // an oil pool by the drums
    // rust streaks below the pipe brackets
    for (let x = -5.7; x < 6.5; x += 1.2) {
      if (x > MAP[0] - 0.1 && x < MAP[1] + 0.1) continue;
      const len = 0.6 + ((x * 13) % 1 + 1) % 1 * 0.9;
      ctx.color("oklch(0.32 0.06 45)", 0.28); ctx.quad(x - 0.04, 3.25 - len, BW + 0.003, x + 0.04, 3.25 - len, BW + 0.003, x + 0.025, 3.25, BW + 0.003, x - 0.025, 3.25, BW + 0.003);
    }
  }
  ctx.color(null);
}
export function collider() { return null; }
