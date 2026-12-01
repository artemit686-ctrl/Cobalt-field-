// CONFLICT ZONE bunker, back-left: the armourer's workbench (steel frame, worn plank top, pegboard of tools, vise,
// a stripped AK on an oil cloth, toolbox and ammo can underneath, a field radio with a dim green dial and headset)
// and two steel lockers beside the safe. Room coordinates: the row stands at the room origin.
import { box, cylY, cylZ, xf, cylX, tube, rbox, RIFLE, ammoCan, jerrycan, GUNMETAL } from "./hub-lib.js";
const BW = -3.8;
const B = { x0: -5.45, x1: -3.75, z0: BW + 0.02, z1: -3.08, top: 0.92 };
const L = { x0: -2.78, x1: -1.96, z0: BW + 0.02, z1: -3.33, h: 1.9 };

function bench(ctx) {
  const { x0, x1, z0, z1, top } = B;
  // frame: angle-iron legs, rails, lower shelf
  ctx.color("oklch(0.24 0.012 150)"); ctx.metalness(0.6); ctx.roughness(0.55);
  for (const x of [x0 + 0.03, x1 - 0.03]) for (const z of [z0 + 0.03, z1 - 0.03]) { box(ctx, x - 0.025, 0, z - 0.025, x + 0.025, top - 0.06, z - 0.02); box(ctx, x - 0.025, 0, z - 0.025, x - 0.02, top - 0.06, z + 0.025); box(ctx, x - 0.035, 0, z - 0.035, x + 0.035, 0.012, z + 0.035); }
  box(ctx, x0, top - 0.14, z1 - 0.06, x1, top - 0.06, z1 - 0.04); // apron
  box(ctx, x0 + 0.02, 0.18, z0 + 0.02, x1 - 0.02, 0.21, z1 - 0.02); // lower shelf
  // the top: thick planks, worn, scored
  ctx.albedo("cdn/texture-weathered-wood-planks.png"); ctx.color("oklch(0.62 0.05 55)"); ctx.metalness(0); ctx.roughness(0.85);
  for (let i = 0; i < 4; i++) { const za = z0 + i * ((z1 - z0) / 4), zb = za + (z1 - z0) / 4 - 0.006; rbox(ctx, x0 - 0.03, top - 0.06, za, x1 + 0.03, top - (i % 2) * 0.003, zb, 0.008); }
  ctx.albedo(null);
  // vise at the front-left corner
  ctx.color("oklch(0.32 0.08 250)"); ctx.metalness(0.6); ctx.roughness(0.4);
  rbox(ctx, x0 + 0.05, top, z1 - 0.16, x0 + 0.21, top + 0.07, z1 - 0.02, 0.01);
  rbox(ctx, x0 + 0.06, top + 0.07, z1 - 0.15, x0 + 0.2, top + 0.15, z1 - 0.1, 0.008);
  rbox(ctx, x0 + 0.06, top + 0.07, z1 - 0.06, x0 + 0.2, top + 0.15, z1 - 0.01, 0.008);
  ctx.color(GUNMETAL); cylZ(ctx, x0 + 0.13, top + 0.1, 0.01, z1 - 0.01, z1 + 0.1, 6); cylX(ctx, top + 0.1, z1 + 0.1, 0.006, x0 + 0.06, x0 + 0.2, 6);
  // the stripped rifle on an oil cloth
  ctx.color("oklch(0.3 0.04 120)"); ctx.metalness(0); ctx.roughness(0.95);
  const cl = xf(ctx, -4.85, top, -3.42, 4); box(cl, -0.5, 0, -0.24, 0.5, 0.004, 0.24);
  ctx.color("oklch(0.18 0.02 70)", 0.5); const sp = xf(ctx, -4.7, top + 0.0045, -3.38, 0); box(sp, -0.12, 0, -0.08, 0.1, 0.001, 0.07); ctx.color(null);
  const lay = [["stock", -5.05, -3.27, 2], ["receiver", -4.85, -3.47, -3], ["cover", -4.7, -3.3, 6], ["mag", -4.47, -3.58, 18], ["barrel", -4.95, -3.6, -1], ["bolt", -4.52, -3.29, 30]];
  for (const [k, x, z, yaw] of lay) RIFLE[k](xf(ctx, x, top + 0.029, z, yaw, -90));
  // a cleaning rod, an oil can and a rag
  ctx.color("oklch(0.6 0.01 250)"); ctx.metalness(0.8); ctx.roughness(0.3); const rod = xf(ctx, -4.85, top + 0.012, -3.2, 3); cylX(rod, 0, 0, 0.004, -0.36, 0.36, 5);
  ctx.color("oklch(0.45 0.12 30)"); ctx.metalness(0.5); cylY(ctx, -4.25, -3.2, 0.045, top, top + 0.11, 10); ctx.color("oklch(0.3 0.06 30)"); cylY(ctx, -4.25, -3.2, 0.02, top + 0.11, top + 0.14, 8);
  const sp2 = xf(ctx, -4.25, top + 0.13, -3.2, 0, 0, -55); cylY(sp2, 0, 0, 0.005, 0, 0.16, 5);
  ctx.color("oklch(0.62 0.03 80)"); ctx.metalness(0); ctx.roughness(1); const rag = xf(ctx, -4.35, top, -3.62, 25); box(rag, -0.1, 0, -0.06, 0.1, 0.012, 0.07); box(rag, -0.06, 0.012, -0.04, 0.05, 0.022, 0.03);
  // loose cartridges
  ctx.color("oklch(0.68 0.11 80)"); ctx.metalness(0.8); ctx.roughness(0.3);
  for (let i = 0; i < 7; i++) { const c = xf(ctx, -4.6 + i * 0.022, top + 0.006, -3.16 + (i % 3) * 0.012, 70 + i * 9); cylX(c, 0, 0, 0.0055, -0.019, 0.019, 6); }
  // pegboard and tools
  ctx.color("oklch(0.36 0.04 60)"); ctx.metalness(0); ctx.roughness(0.9);
  rbox(ctx, x0 + 0.05, 1.02, BW, x1 - 0.05, 1.46, BW + 0.025, 0.006);
  if (ctx.lod <= 2) { ctx.color("oklch(0.16 0.02 60)"); for (let x = x0 + 0.12; x < x1 - 0.08; x += 0.08) for (let y = 1.07; y < 1.44; y += 0.08) box(ctx, x - 0.006, y - 0.006, BW + 0.025, x + 0.006, y + 0.006, BW + 0.0265); }
  const T = (x) => xf(ctx, x, 1.4, BW + 0.04, 0);
  ctx.color("oklch(0.55 0.01 250)"); ctx.metalness(0.8); ctx.roughness(0.35);
  { const w = T(-5.2); box(w, -0.012, -0.28, -0.006, 0.012, 0, 0.006); box(w, -0.035, -0.04, -0.006, 0.035, 0.0, 0.006); box(w, -0.03, -0.31, -0.006, 0.03, -0.27, 0.006); }
  { const w = T(-5.08); box(w, -0.01, -0.22, -0.005, 0.01, 0, 0.005); box(w, -0.03, -0.03, -0.005, 0.03, 0.0, 0.005); }
  { const h = T(-4.92); ctx.color("oklch(0.4 0.07 50)"); ctx.metalness(0); box(h, -0.012, -0.3, -0.012, 0.012, -0.02, 0.012); ctx.color(GUNMETAL); ctx.metalness(0.7); rbox(h, -0.06, -0.02, -0.016, 0.06, 0.025, 0.016, 0.005); }
  { const p = T(-4.74); ctx.color("oklch(0.4 0.15 28)"); ctx.metalness(0.1); box(p, -0.03, -0.22, -0.008, -0.012, -0.08, 0.008); box(p, 0.012, -0.22, -0.008, 0.03, -0.08, 0.008); ctx.color("oklch(0.55 0.01 250)"); ctx.metalness(0.8); box(p, -0.014, -0.08, -0.007, 0.014, 0.0, 0.007); }
  for (const [x, col] of [[-4.6, "oklch(0.55 0.15 85)"], [-4.52, "oklch(0.45 0.13 28)"], [-4.44, "oklch(0.4 0.1 250)"]]) { const s = T(x); ctx.color(col); ctx.metalness(0.1); cylY(s, 0, 0, 0.014, -0.11, 0, 8); ctx.color("oklch(0.6 0.01 250)"); ctx.metalness(0.8); cylY(s, 0, 0, 0.0035, -0.24, -0.11, 5); }
  { const s = T(-4.3); ctx.color("oklch(0.25 0.03 130)"); ctx.metalness(0.3); box(s, -0.08, -0.16, -0.01, 0.08, -0.02, 0.02); } // a mag pouch
  // under the bench: toolbox and an ammo can
  ctx.color("oklch(0.42 0.14 28)"); ctx.metalness(0.5); ctx.roughness(0.45);
  rbox(ctx, -5.3, 0.21, -3.62, -4.78, 0.43, -3.34, 0.012); ctx.color(GUNMETAL); box(ctx, -5.12, 0.43, -3.49, -4.96, 0.46, -3.47); box(ctx, -5.31, 0.36, -3.623, -4.77, 0.37, -3.337);
  ammoCan(ctx, -4.3, 0.21, -3.45, 8);
}

function radio(ctx) {
  const x0 = -4.33, x1 = -3.84, z0 = -3.74, z1 = -3.43, y0 = B.top, y1 = B.top + 0.27;
  ctx.color("oklch(0.32 0.04 130)"); ctx.metalness(0.4); ctx.roughness(0.6);
  rbox(ctx, x0, y0, z0, x1, y1, z1, 0.012);
  ctx.color("oklch(0.16 0.01 130)"); box(ctx, x0 + 0.02, y0 + 0.02, z1, x1 - 0.02, y1 - 0.02, z1 + 0.006); // face plate
  ctx.color("oklch(0.24 0.03 130)"); box(ctx, x0 - 0.01, y1 - 0.02, z0 + 0.02, x0, y1 - 0.005, z1 - 0.02); box(ctx, x1, y1 - 0.02, z0 + 0.02, x1 + 0.01, y1 - 0.005, z1 - 0.02);
  // the dial: a dim green glass window with a needle and scale ticks
  ctx.color("oklch(0.45 0.14 150)"); ctx.emissive(0.06, 0.32, 0.12); ctx.metalness(0); ctx.roughness(0.25);
  box(ctx, x0 + 0.04, y0 + 0.15, z1 + 0.006, x0 + 0.29, y0 + 0.23, z1 + 0.009);
  ctx.emissive(null); ctx.color("oklch(0.12 0.02 150)");
  for (let i = 0; i < 12; i++) box(ctx, x0 + 0.055 + i * 0.019, y0 + 0.2, z1 + 0.009, x0 + 0.058 + i * 0.019, y0 + 0.22, z1 + 0.0095);
  ctx.color("oklch(0.6 0.15 30)"); box(ctx, x0 + 0.16, y0 + 0.155, z1 + 0.009, x0 + 0.164, y0 + 0.225, z1 + 0.0098);
  // a tiny red power lamp
  ctx.color("oklch(0.6 0.2 28)"); ctx.emissive(0.5, 0.05, 0.03); box(ctx, x1 - 0.06, y0 + 0.2, z1 + 0.006, x1 - 0.04, y0 + 0.22, z1 + 0.011); ctx.emissive(null);
  // knobs, switches, jacks
  ctx.color("oklch(0.15 0.005 250)"); ctx.metalness(0.3); ctx.roughness(0.5); ctx.smooth();
  for (const [kx, ky, r] of [[0.07, 0.07, 0.025], [0.15, 0.07, 0.02], [0.23, 0.07, 0.02], [0.38, 0.12, 0.03]]) cylZ(ctx, x0 + kx, y0 + ky, r, z1 + 0.006, z1 + 0.03, 10);
  ctx.flat(); ctx.color("oklch(0.6 0.01 250)"); ctx.metalness(0.8);
  for (const kx of [0.33, 0.36, 0.42]) box(ctx, x0 + kx, y0 + 0.2, z1 + 0.006, x0 + kx + 0.008, y0 + 0.22, z1 + 0.03);
  // whip antenna, the handset on its hook, the coiled cord
  cylY(ctx, x1 - 0.05, z0 + 0.05, 0.012, y1, y1 + 0.04, 6); const ant = xf(ctx, x1 - 0.05, y1 + 0.04, z0 + 0.05, 0, 0, -8); cylY(ant, 0, 0, 0.0035, 0, 0.75, 4);
  ctx.color("oklch(0.16 0.01 130)"); ctx.metalness(0.2);
  const hs = xf(ctx, x0 - 0.09, B.top, -3.52, 75, 0, 90); rbox(hs, 0.0, -0.025, -0.02, 0.2, 0.025, 0.02, 0.008); rbox(hs, -0.02, -0.035, -0.03, 0.05, 0.035, 0.03, 0.01); rbox(hs, 0.17, -0.035, -0.03, 0.23, 0.035, 0.03, 0.01);
  ctx.color("oklch(0.1 0.005 250)"); ctx.smooth();
  const coil = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * 6.2832 * 9; coil.push([x0 - 0.02 + Math.cos(a) * 0.012 - t * 0.06, B.top + 0.03 + Math.sin(a) * 0.012, -3.5 + t * 0.03]); }
  tube(ctx, coil, 0.003, 4); ctx.flat();
}

function lockers(ctx) {
  const { x0, x1, z0, z1, h } = L, w = (x1 - x0) / 2;
  for (let k = 0; k < 2; k++) {
    const a = x0 + k * w, b = a + w - 0.005;
    ctx.color(k ? "oklch(0.36 0.025 220)" : "oklch(0.34 0.03 160)"); ctx.metalness(0.55); ctx.roughness(0.5);
    rbox(ctx, a, 0.06, z0, b, h, z1, 0.01);
    ctx.color("oklch(0.14 0.005 250)"); box(ctx, a + 0.01, 0, z0 + 0.03, b - 0.01, 0.06, z1 - 0.03); // plinth
    // the door: inset panel, louvres, handle, number plate, padlock
    ctx.color(k ? "oklch(0.39 0.025 220)" : "oklch(0.37 0.03 160)");
    box(ctx, a + 0.03, 0.1, z1, b - 0.03, h - 0.04, z1 + 0.012);
    ctx.color("oklch(0.12 0.005 250)");
    for (const yb of [h - 0.32, 0.22]) for (let i = 0; i < 6; i++) box(ctx, a + 0.09, yb + i * 0.028, z1 + 0.012, b - 0.09, yb + i * 0.028 + 0.012, z1 + 0.018);
    ctx.color("oklch(0.55 0.01 250)"); ctx.metalness(0.85); ctx.roughness(0.3);
    box(ctx, b - 0.08, 0.9, z1 + 0.012, b - 0.06, 1.12, z1 + 0.035);
    ctx.color("oklch(0.62 0.1 85)"); box(ctx, b - 0.095, 0.84, z1 + 0.03, b - 0.055, 0.88, z1 + 0.045); // brass padlock
    ctx.color("oklch(0.82 0.02 90)"); ctx.metalness(0); box(ctx, a + 0.1, h - 0.5, z1 + 0.012, b - 0.1, h - 0.42, z1 + 0.014);
    ctx.color("oklch(0.15 0.01 90)"); box(ctx, a + 0.14, h - 0.475, z1 + 0.014, a + 0.2, h - 0.445, z1 + 0.015);
  }
  ctx.color("oklch(0.88 0.03 95)"); ctx.metalness(0); ctx.roughness(1); // a taped note
  const n = xf(ctx, x0 + 0.2, 1.3, z1 + 0.0125, 0, 0, 4); box(n, -0.07, -0.1, 0, 0.07, 0.1, 0.002);
  ctx.color("oklch(0.35 0.01 90)"); for (let i = 0; i < 6; i++) box(n, -0.05, 0.06 - i * 0.025, 0.002, 0.03 + (i % 3) * 0.01, 0.065 - i * 0.025, 0.0025);
  // on top: a helmet and a cardboard box
  ctx.color("oklch(0.34 0.04 130)"); ctx.metalness(0.2); ctx.roughness(0.7); ctx.smooth();
  for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) {
    const P = (ii, jj) => { const t = (jj / 4) * Math.PI / 2, p = (ii / 12) * 6.2832; return [x0 + 0.2 + Math.cos(t) * Math.cos(p) * 0.15, h + Math.sin(t) * 0.14, -3.56 + Math.cos(t) * Math.sin(p) * 0.17]; };
    const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); ctx.quad(...a, ...d, ...c, ...b);
  }
  ctx.flat(); ctx.color("oklch(0.5 0.07 70)"); ctx.metalness(0); ctx.roughness(0.95);
  const bx = xf(ctx, x0 + 0.6, h, -3.55, -9); rbox(bx, -0.17, 0, -0.14, 0.17, 0.2, 0.14, 0.006); ctx.color("oklch(0.42 0.06 70)"); box(bx, -0.172, 0.17, -0.02, 0.172, 0.2, 0.02);
}

export function geometry(ctx) {
  bench(ctx); radio(ctx); lockers(ctx);
  jerrycan(ctx, -2.35, 0, -3.05, 12);
  ctx.color(null);
}
export function collider() {
  return [
    { kind: "box", width: B.x1 - B.x0 + 0.06, height: B.top, depth: B.z1 - B.z0, center: [(B.x0 + B.x1) / 2, B.top / 2, (B.z0 + B.z1) / 2] },
    { kind: "box", width: L.x1 - L.x0, height: L.h, depth: L.z1 - L.z0, center: [(L.x0 + L.x1) / 2, L.h / 2, (L.z0 + L.z1) / 2] },
  ];
}
