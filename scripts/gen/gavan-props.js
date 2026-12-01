// ТУМАННАЯ ГАВАНЬ props, one scripted geometry each, params.kind picks:
// stack  : containers along x (L 12.19 | 6.06, W 2.44, H 2.59), cols one letter a tier from the ground (r b g o w y),
//          open: 1 = the bottom box is open at +x, doors swung back, floor 0.12 (walk in). shift: upper tier offset.
// lamp   : sodium street lamp (h, arms 1|2), heads emissive. fence: concrete ПО-2 panels (style "panel") or mesh, along x, len.
// bags   : sandbag wall along x (len, rows, wing). truck (КамАЗ with tarp), van (УАЗ-452), forklift, junk (pallets, drums,
//          cable reel; variant), flare (evac post: red flare head, striped board), booth (guard hut, 2.4 m, door at −z).
import { box, cylY, cylZ, cylX, B, qo, beam, painter, h01, blob, railing } from "./gavan-lib.js";
const PAL = { r: "oklch(0.42 0.1 30)", b: "oklch(0.42 0.07 245)", g: "oklch(0.43 0.06 155)", o: "oklch(0.55 0.11 55)", w: "oklch(0.7 0.01 240)", y: "oklch(0.62 0.1 85)" };

function container(ctx, P, x0, y0, L, col, open, solid, seed) {
  const W = 1.22, H = 2.59, x1 = x0 + L;
  if (solid && !open) { box(ctx, x0, y0, -W, x1, y0 + H, W); return; }
  P.tex("corr"); P.col(col); P.met(0.45, 0.6);
  if (!open) box(ctx, x0, y0, -W, x1, y0 + H, W);
  else {
    box(ctx, x0, y0, -W, x1, y0 + 0.12, W); box(ctx, x0, y0 + H - 0.08, -W, x1, y0 + H, W);
    box(ctx, x0, y0 + 0.12, -W, x1, y0 + H - 0.08, -W + 0.06); box(ctx, x0, y0 + 0.12, W - 0.06, x1, y0 + H - 0.08, W); box(ctx, x0, y0 + 0.12, -W, x0 + 0.06, y0 + H - 0.08, W);
    if (!solid) { P.tex("wood"); P.col("oklch(0.4 0.03 60)"); box(ctx, x0 + 0.06, y0 + 0.12, -W + 0.06, x1, y0 + 0.13, W - 0.06);
      P.tex("corr"); P.col(col); box(ctx, x1, y0 + 0.05, W, x1 + 0.05, y0 + H - 0.05, W + 1.2); box(ctx, x1, y0 + 0.05, -W - 1.2, x1 + 0.05, y0 + H - 0.05, -W); }
    else return;
  }
  if (solid) return;
  P.tex(null);
  P.col("oklch(0.25 0.02 40)"); // corner castings and rails
  for (const x of [x0, x1 - 0.16]) for (const z of [-W - 0.01, W - 0.15]) { box(ctx, x, y0, z, x + 0.17, y0 + 0.13, z + 0.16); box(ctx, x, y0 + H - 0.13, z, x + 0.17, y0 + H, z + 0.16); }
  if (P.mid) {
    P.col(col); for (const z of [-W - 0.03, W - 0.01]) { box(ctx, x0, y0 + H - 0.16, z, x1, y0 + H - 0.04, z + 0.04); box(ctx, x0, y0 + 0.04, z, x1, y0 + 0.16, z + 0.04); }
    if (!open) { P.col("oklch(0.3 0.02 40)"); for (const z of [-0.85, -0.35, 0.35, 0.85]) box(ctx, x1, y0 + 0.2, z - 0.025, x1 + 0.05, y0 + H - 0.2, z + 0.025); box(ctx, x1, y0 + 0.1, -0.01, x1 + 0.03, y0 + H - 0.1, 0.01); }
    P.col("oklch(0.85 0.01 90)"); box(ctx, x0 + 0.6, y0 + H - 0.6, -W - 0.035, x0 + 2.2 + h01(seed) * 1.2, y0 + H - 0.4, -W - 0.03); // painted code
    if (P.fine) { P.col("oklch(0.32 0.06 45)"); box(ctx, x0 + L * h01(seed + 1) * 0.7, y0 + 0.2, W + 0.001, x0 + L * h01(seed + 1) * 0.7 + 0.9, y0 + 1.5, W + 0.035); } // rust streak
  }
  P.met(0, 0.9);
}
function stack(ctx, p, solid) {
  const P = painter(ctx, solid), L = p.L ?? 12.19, cols = p.cols ?? "r";
  for (let i = 0; i < cols.length; i++) {
    const sh = i ? (h01(i + (p.seed ?? 0)) - 0.5) * (p.shift ?? 0.4) : 0;
    container(ctx, P, -L / 2 + sh, i * 2.6, L, PAL[cols[i]] ?? PAL.r, i === 0 && p.open, solid, (p.seed ?? 0) * 7 + i);
  }
}

function lamp(ctx, p, solid) {
  const P = painter(ctx, solid), H = p.h ?? 9;
  P.tex("concrete"); P.col("oklch(0.55 0.01 70)");
  if (solid) { box(ctx, -0.15, 0, -0.15, 0.15, H, 0.15); return; }
  for (let i = 0; i < 4; i++) { const a = i * 1.5708, b = a + 1.5708, r0 = 0.17, r1 = 0.09; qo(ctx, [Math.cos(a) * r0, 0, Math.sin(a) * r0], [Math.cos(b) * r0, 0, Math.sin(b) * r0], [Math.cos(b) * r1, H, Math.sin(b) * r1], [Math.cos(a) * r1, H, Math.sin(a) * r1], [Math.cos(a + 0.78), 0, Math.sin(a + 0.78)]); }
  P.tex(null); P.met(0.5, 0.6); P.col("oklch(0.3 0.01 240)");
  for (const s of (p.arms ?? 1) > 1 ? [-1, 1] : [1]) {
    beam(ctx, [0, H - 0.3, 0], [s * 1.4, H + 0.2, 0], 0.04);
    box(ctx, s * 1.4 - 0.32, H + 0.05, -0.15, s * 1.4 + 0.32, H + 0.28, 0.15);
    P.col("oklch(0.85 0.12 60)"); P.glow(p.off ? null : "oklch(0.78 0.17 58)"); box(ctx, s * 1.4 - 0.26, H, -0.11, s * 1.4 + 0.26, H + 0.05, 0.11); P.glow(null); P.col("oklch(0.3 0.01 240)");
  }
  P.col("oklch(0.4 0.01 240)"); box(ctx, -0.2, 1.2, 0.15, 0.2, 1.7, 0.3); P.met(0, 0.9);
}

function fence(ctx, p, solid) {
  const P = painter(ctx, solid), L = p.len ?? 16, H = p.h ?? 2.5;
  if (p.style === "mesh") {
    if (solid) { box(ctx, 0, 0, -0.04, L, H, 0.04); return; }
    P.tex(null); P.met(0.6, 0.5); P.col("oklch(0.45 0.01 240)");
    for (let x = 0; x <= L + 0.01; x += 3) cylY(ctx, x, 0, 0.05, 0, H + 0.4, 6);
    for (const y of [0.1, H * 0.5, H]) box(ctx, 0, y, -0.02, L, y + 0.04, 0.02);
    if (P.mid) { P.col("oklch(0.5 0.01 240 / 1)"); for (let x = 0.15; x < L; x += 0.15) box(ctx, x - 0.006, 0.1, -0.006, x + 0.006, H, 0.006); for (let y = 0.25; y < H; y += 0.3) box(ctx, 0, y - 0.006, -0.006, L, y + 0.006, 0.006); }
    P.col("oklch(0.35 0.01 240)"); for (let x = 0; x < L; x += 0.5) beam(ctx, [x, H + 0.25, -0.1], [x + 0.5, H + 0.35, 0.1], 0.01);
    P.met(0, 0.9); return;
  }
  P.tex("concrete"); P.col("oklch(0.6 0.01 80)");
  const gap = p.gap ?? -1;
  for (let i = 0, x = 0; x < L - 0.1; i++, x += 4) {
    if (i === gap) continue;
    box(ctx, x + 0.1, 0, -0.08, Math.min(L, x + 4) - 0.1, H, 0.08);
    if (!solid && P.mid) { P.col("oklch(0.55 0.01 80)"); for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const cx = x + 0.45 + c * 0.62, cy = 0.35 + r * 0.55; box(ctx, cx - 0.15, cy - 0.12, s > 0 ? 0.08 : -0.1, cx + 0.15, cy + 0.12, s > 0 ? 0.1 : -0.08); } P.col("oklch(0.6 0.01 80)"); }
    if (!solid && P.fine && h01(i + (p.seed ?? 0)) > 0.6) { P.tex(null); P.col("oklch(0.3 0.04 40)"); box(ctx, x + 1 + h01(i) * 2, 0.3, -0.105, x + 1.8 + h01(i) * 2, 1.4, -0.1); P.tex("concrete"); P.col("oklch(0.6 0.01 80)"); }
  }
  if (!solid) { P.col("oklch(0.5 0.01 80)"); for (let x = 0; x <= L + 0.01; x += 4) box(ctx, x - 0.15, 0, -0.15, x + 0.15, H + 0.15, 0.15); }
}

function bags(ctx, p, solid) {
  const P = painter(ctx, solid), L = p.len ?? 4, R = p.rows ?? 3, wing = p.wing ?? 0;
  if (solid) { box(ctx, 0, 0, -0.35, L, R * 0.26, 0.35); if (wing) box(ctx, -0.35, 0, -0.35, 0.35, R * 0.26, wing); return; }
  P.tex("bag"); P.col("oklch(0.55 0.04 80)");
  const seg = ctx.lod <= 1 ? 6 : 4, rings = ctx.lod <= 1 ? 3 : 2;
  const row = (ax, n, r, along) => { for (let i = 0; i < n; i++) { const t = (i + (r % 2) * 0.5 + 0.5) * 0.6, k = r * 31 + i; if (t > n * 0.6) continue;
    const c = along === "x" ? [t, r * 0.26 + 0.13, (h01(k) - 0.5) * 0.06] : [(h01(k) - 0.5) * 0.06, r * 0.26 + 0.13, t];
    blob(ctx, c[0], c[1] - 0.13, c[2], along === "x" ? 0.31 : 0.3, 0.14, along === "x" ? 0.3 : 0.31, seg, rings, 1); } };
  for (let r = 0; r < R; r++) { for (const dz of [-0.17, 0.17]) { const n = Math.floor(L / 0.6); for (let i = 0; i < n; i++) { const k = r * 97 + i + dz * 10; const x = (i + 0.5 + (r % 2) * 0.25) * 0.6; if (x > L) continue; blob(ctx, x, r * 0.26 + 0.005, dz, 0.3, 0.135, 0.17, seg, rings, 1); } }
    if (wing) { const n = Math.floor(wing / 0.6); for (let i = 0; i < n; i++) blob(ctx, 0, r * 0.26, 0.35 + (i + 0.5) * 0.6, 0.3, 0.135, 0.3, seg, rings, 1); } }
}

function wheel(ctx, P, x, z, r = 0.5, w = 0.32) { P.tex(null); P.col("oklch(0.14 0 0)"); cylX(ctx, r, z, r, x - w / 2, x + w / 2, 10); P.col("oklch(0.35 0.01 240)"); cylX(ctx, r, z, r * 0.45, x - w / 2 - 0.01, x + w / 2 + 0.01, 8); }
function truck(ctx, p, solid) { // КамАЗ, nose −z
  const P = painter(ctx, solid);
  if (solid) { box(ctx, -1.25, 0.4, -4.2, 1.25, 3.0, -1.8); box(ctx, -1.25, 0.5, -1.7, 1.25, 3.4, 4.2); return; }
  P.tex("rust"); P.met(0.4, 0.6); P.col(p.col ?? "oklch(0.55 0.09 50)");
  box(ctx, -1.25, 1.0, -4.2, 1.25, 2.9, -2.0); qo(ctx, [-1.2, 2.9, -4.2], [1.2, 2.9, -4.2], [1.2, 3.05, -3.0], [-1.2, 3.05, -3.0], [0, 1, -0.2]); box(ctx, -1.2, 2.9, -3.0, 1.2, 3.05, -2.0);
  P.tex(null); P.col("oklch(0.15 0.02 230)"); box(ctx, -1.15, 2.0, -4.23, 1.15, 2.75, -4.2); for (const s of [-1, 1]) box(ctx, s * 1.25 - 0.01, 2.0, -3.9, s * 1.25 + 0.01, 2.7, -2.9);
  P.col("oklch(0.25 0.01 240)"); box(ctx, -1.2, 0.5, -4.35, 1.2, 1.0, -4.1); P.glow("oklch(0.5 0.03 90)"); P.col("oklch(0.8 0.02 90)"); for (const s of [-0.95, 0.95]) box(ctx, s - 0.15, 0.7, -4.37, s + 0.15, 0.9, -4.35); P.glow(null);
  P.col("oklch(0.2 0.01 40)"); box(ctx, -0.5, 0.6, -4.2, 0.5, 1.0, 4.2);
  P.tex("wood"); P.col("oklch(0.4 0.03 60)"); box(ctx, -1.25, 1.0, -1.7, 1.25, 1.15, 4.2);
  P.tex(null); P.col(p.tarp ?? "oklch(0.42 0.04 120)"); box(ctx, -1.25, 1.15, -1.7, 1.25, 3.0, 4.2); qo(ctx, [-1.25, 3.0, -1.7], [0, 3.4, -1.7], [0, 3.4, 4.2], [-1.25, 3.0, 4.2], [-0.3, 1, 0]); qo(ctx, [1.25, 3.0, -1.7], [0, 3.4, -1.7], [0, 3.4, 4.2], [1.25, 3.0, 4.2], [0.3, 1, 0]);
  if (P.mid) { P.col("oklch(0.36 0.04 120)"); for (let z = -1.2; z < 4; z += 1.1) for (const s of [-1, 1]) box(ctx, s * 1.25 - 0.02, 1.15, z, s * 1.25 + 0.02, 3.0, z + 0.05); }
  for (const s of [-1, 1]) { wheel(ctx, P, s * 1.0, -3.3); wheel(ctx, P, s * 1.0, 1.8); wheel(ctx, P, s * 1.0, 3.1); }
  P.met(0, 0.9);
}
function van(ctx, p, solid) { // УАЗ-452
  const P = painter(ctx, solid);
  if (solid) { box(ctx, -0.98, 0.35, -2.2, 0.98, 2.1, 2.2); return; }
  P.tex("rust"); P.met(0.35, 0.6); P.col(p.col ?? "oklch(0.45 0.06 130)");
  box(ctx, -0.98, 0.55, -2.2, 0.98, 1.85, 2.2); qo(ctx, [-0.95, 1.85, -2.1], [0.95, 1.85, -2.1], [0.95, 2.1, -1.6], [-0.95, 2.1, -1.6], [0, 1, -0.5]); box(ctx, -0.95, 1.85, -1.6, 0.95, 2.1, 2.15);
  P.tex(null); P.col("oklch(0.15 0.02 230)"); box(ctx, -0.9, 1.25, -2.23, 0.9, 1.8, -2.2); for (const s of [-1, 1]) for (let z = -1.8; z < 1.8; z += 0.9) box(ctx, s * 0.98 - 0.01, 1.3, z, s * 0.98 + 0.01, 1.75, z + 0.65);
  P.col("oklch(0.3 0.01 240)"); box(ctx, -1.0, 0.45, -2.3, 1.0, 0.65, -2.15); box(ctx, -1.0, 0.45, 2.15, 1.0, 0.65, 2.3);
  P.col("oklch(0.6 0.2 25)"); box(ctx, -0.25, 1.2, 2.2, 0.25, 1.35, 2.22);
  for (const s of [-1, 1]) { wheel(ctx, P, s * 0.82, -1.25, 0.38, 0.24); wheel(ctx, P, s * 0.82, 1.25, 0.38, 0.24); }
  P.met(0, 0.9);
}
function forklift(ctx, p, solid) {
  const P = painter(ctx, solid);
  if (solid) { box(ctx, -0.6, 0, -1.6, 0.6, 2.2, 1.2); return; }
  P.tex("rust"); P.met(0.4, 0.6); P.col("oklch(0.65 0.14 80)"); box(ctx, -0.6, 0.3, -0.8, 0.6, 1.2, 1.2); P.col("oklch(0.3 0.01 240)"); box(ctx, -0.55, 0.3, 0.8, 0.55, 1.4, 1.25);
  P.tex(null); P.col("oklch(0.2 0.01 240)"); for (const x of [-0.55, 0.55]) { beam(ctx, [x, 1.2, -0.6], [x, 2.2, -0.6], 0.04); beam(ctx, [x, 1.2, 0.9], [x, 2.2, 0.9], 0.04); } box(ctx, -0.6, 2.15, -0.65, 0.6, 2.22, 0.95);
  for (const x of [-0.35, 0.35]) box(ctx, x - 0.05, 0, -0.85, x + 0.05, 2.6, -0.8); for (const x of [-0.3, 0.3]) box(ctx, x - 0.06, 0.1, -2.0, x + 0.06, 0.15, -0.85);
  P.col("oklch(0.15 0 0)"); box(ctx, -0.2, 1.3, 0.2, 0.2, 1.4, 0.5);
  for (const s of [-1, 1]) { wheel(ctx, P, s * 0.55, -0.5, 0.3, 0.22); wheel(ctx, P, s * 0.55, 0.85, 0.25, 0.18); }
  P.met(0, 0.9);
}
function junk(ctx, p, solid) {
  const P = painter(ctx, solid), v = p.variant ?? 0;
  if (solid) { if (v === 0) box(ctx, -0.6, 0, -0.5, 0.6, 1.2, 0.5); else if (v === 1) box(ctx, -0.9, 0, -0.6, 0.9, 1.0, 0.6); else cylY(ctx, 0, 0, 0.9, 0, 1.0, 8); return; }
  if (v === 0) { P.tex("wood"); P.col("oklch(0.5 0.03 70)"); for (let i = 0; i < 8; i++) { const y = i * 0.15, r = (h01(i) - 0.5) * 0.1; for (const z of [-0.45, -0.1, 0.25]) box(ctx, -0.6 + r, y + 0.1, z, 0.6 + r, y + 0.15, z + 0.2); for (const x of [-0.55, 0, 0.5]) box(ctx, x + r, y, -0.5, x + 0.1 + r, y + 0.1, 0.5); } }
  else if (v === 1) { P.tex("red"); for (let i = 0; i < 4; i++) { P.col(i % 2 ? "oklch(0.4 0.08 250)" : "oklch(0.42 0.1 30)"); const x = (i % 2 ? 0.45 : -0.45), z = i < 2 ? -0.3 : 0.3; cylY(ctx, x, z, 0.29, 0, 0.88, 12); P.col("oklch(0.3 0.03 40)"); for (const y of [0.3, 0.6]) cylY(ctx, x, z, 0.3, y, y + 0.03, 12); } }
  else { P.tex("wood"); P.col("oklch(0.45 0.03 60)"); cylX(ctx, 0.9, 0, 0.9, -0.6, -0.5, 14); cylX(ctx, 0.9, 0, 0.9, 0.5, 0.6, 14); P.tex(null); P.col("oklch(0.12 0 0)"); cylX(ctx, 0.9, 0, 0.6, -0.5, 0.5, 12); }
}
function flare(ctx, p, solid) { // evac post: pole, striped board, red flare
  const P = painter(ctx, solid);
  if (solid) { box(ctx, -0.12, 0, -0.12, 0.12, 4.5, 0.12); return; }
  P.tex(null); P.met(0.5, 0.6); P.col("oklch(0.85 0.01 90)");
  for (let i = 0; i < 9; i++) { P.col(i % 2 ? "oklch(0.55 0.2 28)" : "oklch(0.9 0.01 90)"); box(ctx, -0.08, i * 0.5, -0.08, 0.08, i * 0.5 + 0.5, 0.08); }
  P.col("oklch(0.9 0.01 90)"); box(ctx, -1.3, 2.4, -0.1, 1.3, 3.5, -0.06);
  P.col("oklch(0.55 0.2 28)"); for (let i = 0; i < 5; i++) qo(ctx, [-1.3 + i * 0.55, 2.4, -0.11], [-1.05 + i * 0.55, 2.4, -0.11], [-0.8 + i * 0.55, 2.65, -0.11], [-1.05 + i * 0.55, 2.65, -0.11], [0, 0, -1]);
  P.col("oklch(0.6 0.22 28)"); P.glow("oklch(0.65 0.25 28)"); cylY(ctx, 0, 0, 0.11, 4.5, 4.9, 8); P.glow(null);
  P.col("oklch(0.25 0.01 240)"); cylY(ctx, 0, 0, 0.14, 4.4, 4.5, 8);
  P.tex("concrete"); P.col("oklch(0.5 0.01 70)"); box(ctx, -0.4, 0, -0.4, 0.4, 0.3, 0.4); P.met(0, 0.9);
}
function booth(ctx, p, solid) { // будка охраны 2.4 × 2.4, door at −z
  const P = painter(ctx, solid), w = 1.2, h = 2.5;
  P.tex("corr"); P.col(p.col ?? "oklch(0.55 0.04 150)"); P.met(0.4, 0.6);
  box(ctx, -w, 0, w - 0.06, w, h, w); box(ctx, -w, 0, -w, -w + 0.06, h, w); box(ctx, w - 0.06, 0, -w, w, h, w);
  box(ctx, -w, 0, -w, -0.4, h, -w + 0.06); box(ctx, 0.45, 0, -w, w, h, -w + 0.06); box(ctx, -0.4, 2.1, -w, 0.45, h, -w + 0.06);
  box(ctx, -w - 0.15, h, -w - 0.3, w + 0.15, h + 0.1, w + 0.15);
  if (solid) return;
  P.tex("floor"); P.col("oklch(0.5 0.01 70)"); box(ctx, -w + 0.06, 0, -w + 0.06, w - 0.06, 0.05, w - 0.06);
  P.tex(null); P.col("oklch(0.15 0.02 230)"); P.glow(p.lit ? "oklch(0.55 0.1 70)" : null); for (const s of [-1, 1]) box(ctx, s * w - 0.01, 1.1, -0.7, s * w + 0.01, 1.9, 0.7); box(ctx, 0.6, 1.1, -w - 0.01, 1.0, 1.9, -w + 0.01); P.glow(null);
  P.tex("wood"); P.col("oklch(0.45 0.03 60)"); box(ctx, -w + 0.1, 0.8, w - 0.7, w - 0.1, 0.85, w - 0.1);
  P.met(0, 0.9);
}
function barrier(ctx, p, solid) { // шлагбаум + concrete blocks
  const P = painter(ctx, solid), L = p.len ?? 7;
  P.tex("concrete"); P.col("oklch(0.6 0.01 80)"); box(ctx, -0.4, 0, -0.4, 0.4, 1.1, 0.4);
  if (solid) return;
  P.tex(null); for (let i = 0; i < Math.round(L / 0.5); i++) { P.col(i % 2 ? "oklch(0.55 0.2 28)" : "oklch(0.92 0.01 90)"); box(ctx, 0.4 + i * 0.5, 1.0, -0.05, 0.9 + i * 0.5, 1.1, 0.05); }
}

const K = { stack, lamp, fence, bags, truck, van, forklift, junk, flare, booth, barrier };
export function geometry(ctx) { const p = ctx.params ?? {}; ctx.roughness(0.85); (K[p.kind] ?? stack)(ctx, p, false); }
export function collider(ctx) { const p = ctx.params ?? {}; (K[p.kind] ?? stack)(ctx, p, true); }
