// ТУМАННАЯ ГАВАНЬ buildings: one scripted geometry per building, params.kind picks it, collider() re-emits every solid.
// block    : w × d, n storeys of h (3.2), straight switchback flights along the back wall (two bands), partition with door,
//            doors [{ s: f|b|l|r, a, w }], tex concrete|brick, tint, shell (unfinished: no glass, rebar, no partition),
//            roof extras (vents, AC, tank), drainpipes, belt courses. Floor k stands at y = k*h (ground 0.05).
// warehouse: w × d × h steel shed on a concrete plinth, roller doors at both ends, a mezzanine (y 3.6) on +x with stair,
//            pallet racks down the middle, roof trusses, clerestory glazing.
import { box, cylY, B, wall, dress, flightX, flightZ, railing, slab, painter, h01 } from "./gavan-lib.js";

function block(ctx, p, solid) {
  const P = painter(ctx, solid);
  const w = p.w ?? 12, d = p.d ?? 9, n = p.n ?? 1, h = p.h ?? 3.2, t = 0.3, shell = !!p.shell;
  const W2 = w / 2, D2 = d / 2, top = n * h + (p.flatRoof === false ? 0 : 0.9);
  const tint = p.tint ?? "oklch(0.78 0.02 80)", wtex = p.tex ?? "concrete";
  // plinth and ground floor
  P.tex("concrete"); P.col("oklch(0.55 0.01 70)");
  box(ctx, -W2 - 0.15, -0.6, -D2 - 0.15, W2 + 0.15, 0.05, D2 + 0.15);
  if (!solid) { P.tex("floor"); P.col("oklch(0.7 0.01 80)"); box(ctx, -W2 + t, 0.05, -D2 + t, W2 - t, 0.06, D2 - t); }
  // openings per side
  const steps = Math.round(h / 0.18), L = steps * 0.28, s = -W2 + t + 1.3;
  const bandA = [D2 - t - 1.15, D2 - t], bandB = [D2 - t - 2.3, D2 - t - 1.15];
  const sides = { f: { axis: "x", c: -D2 + t / 2, a0: -W2, a1: W2, out: -1 }, b: { axis: "x", c: D2 - t / 2, a0: -W2, a1: W2, out: 1 },
    l: { axis: "z", c: -W2 + t / 2, a0: -D2 + t, a1: D2 - t, out: -1 }, r: { axis: "z", c: W2 - t / 2, a0: -D2 + t, a1: D2 - t, out: 1 } };
  let seed = (p.seed ?? 1) * 31;
  for (const [key, S] of Object.entries(sides)) {
    const opens = [];
    for (const dr of p.doors ?? []) if (dr.s === key) opens.push({ a0: dr.a - (dr.w ?? 1.2) / 2, a1: dr.a + (dr.w ?? 1.2) / 2, y0: 0.05, y1: dr.h ?? 2.3, door: true, noLeaf: dr.w > 2 });
    const span = S.a1 - S.a0, cnt = Math.max(1, Math.floor((span - 1) / (p.pitch ?? 2.8)));
    for (let k = 0; k < n; k++) for (let i = 0; i < cnt; i++) {
      const cx = S.a0 + span * (i + 0.5) / cnt, ww = shell ? 1.8 : 1.3;
      const o = { a0: cx - ww / 2, a1: cx + ww / 2, y0: k * h + 0.95, y1: k * h + 2.3, win: true, open: shell };
      if (k === 0 && opens.some((q) => q.door && q.a1 > o.a0 - 0.3 && q.a0 < o.a1 + 0.3)) continue;
      if (p.blind?.includes(key)) continue;
      opens.push(o);
    }
    P.tex(wtex); P.col(tint);
    wall(ctx, S.axis, S.c, S.a0, S.a1, 0.05, top, opens, t);
    dress(ctx, P, S.axis, S.c, t, S.out, opens, seed += 7, shell ? 0 : (p.lit ?? 0.12));
    if (P.mid) { // belt courses at each slab, coping on the parapet
      P.tex("concrete"); P.col("oklch(0.6 0.01 70)");
      const o = S.out;
      for (let k = 1; k <= n; k++) { const y = k * h; S.axis === "x" ? B(ctx, S.a0 - 0.05, y - 0.25, S.c + o * t / 2, S.a1 + 0.05, y, S.c + o * (t / 2 + 0.08)) : B(ctx, S.c + o * t / 2, y - 0.25, S.a0 - 0.05, S.c + o * (t / 2 + 0.08), y, S.a1 + 0.05); }
      S.axis === "x" ? B(ctx, S.a0 - 0.08, top, S.c - t / 2 - 0.08, S.a1 + 0.08, top + 0.08, S.c + t / 2 + 0.08) : B(ctx, S.c - t / 2 - 0.08, top, S.a0 - 0.08, S.c + t / 2 + 0.08, top + 0.08, S.a1 + 0.08);
    }
  }
  // floors and stairs
  P.tex("floor"); P.col("oklch(0.66 0.01 70)");
  for (let k = 1; k <= n; k++) {
    const holes = [];
    if (k < n) { const bd = (k - 1) % 2 ? bandB : bandA; holes.push({ x0: s, x1: s + L, z0: bd[0], z1: bd[1] }); }
    slab(ctx, -W2 + t, W2 - t, -D2 + t, D2 - t, k * h, 0.22, holes);
    if (k < n) { P.tex(null); P.col("oklch(0.3 0.02 40)"); P.met(0.5, 0.6); railing(ctx, "x", bandB[1], s, s + L, k * h, 1.0, solid); railing(ctx, "x", bandB[0], s, s + L, k * h, 1.0, solid); P.met(0, 0.9); P.tex("floor"); P.col("oklch(0.66 0.01 70)"); }
  }
  for (let k = 0; k < n - 1; k++) {
    const odd = k % 2, bd = odd ? bandB : bandA, y0 = k === 0 ? 0.05 : k * h;
    P.tex("concrete"); P.col("oklch(0.58 0.01 70)");
    flightX(ctx, odd ? s + L : s, odd ? -1 : 1, y0, (k + 1) * h - y0, steps, bd[0], bd[1]);
  }
  // partition with a door (not in a shell)
  if (!shell && w >= 11) {
    const px = W2 - 4.6; P.tex(wtex === "brick" ? "concrete" : wtex); P.col("oklch(0.8 0.015 90)");
    for (let k = 0; k < n; k++) wall(ctx, "z", px, -D2 + t, D2 - t - 2.4, k * h + (k ? 0 : 0.05), (k + 1) * h - 0.22, [{ a0: -D2 + 1.2, a1: -D2 + 2.3, y0: k * h, y1: k * h + 2.2 }], 0.15);
  }
  // roof
  P.tex("concrete"); P.col("oklch(0.42 0.01 250)");
  if (!solid) box(ctx, -W2 + t, n * h, -D2 + t, W2 - t, n * h + 0.04, D2 - t);
  if (P.mid && !shell) {
    P.tex(null); P.col("oklch(0.5 0.01 240)"); P.met(0.6, 0.5);
    box(ctx, -W2 + 1.5, n * h, -D2 + 1.5, -W2 + 2.4, n * h + 1.0, -D2 + 2.2); // vent box
    box(ctx, W2 - 2.6, n * h, D2 - 2.2, W2 - 1.4, n * h + 0.7, D2 - 1.4);
    cylY(ctx, 0, 0, 0.18, n * h, n * h + 1.4, 8);
    P.col("oklch(0.75 0.01 240)"); box(ctx, W2 + 0.02, h * 0.9, -1.4, W2 + 0.45, h * 0.9 + 0.55, -0.6); // AC unit on the side
    P.col("oklch(0.35 0.01 240)"); // drainpipes at the front corners
    for (const x of [-W2 + 0.25, W2 - 0.25]) { cylY(ctx, x, -D2 - 0.08, 0.06, 0, top, 6); }
    P.met(0, 0.9);
  }
  if (shell && P.mid) { // rebar stubs on the unfinished top
    P.tex(null); P.col("oklch(0.35 0.05 40)"); P.met(0.6, 0.6);
    for (let i = 0; i < 14; i++) { const x = -W2 + 0.15 + (w - 0.3) * (i / 13); box(ctx, x - 0.015, top, -D2 + 0.1, x + 0.015, top + 0.6 + h01(i) * 0.6, -D2 + 0.13); box(ctx, x - 0.015, top, D2 - 0.13, x + 0.015, top + 0.4 + h01(i + 9) * 0.8, D2 - 0.1); }
    P.met(0, 0.9);
  }
  // interior: a desk and a locker per floor (cover)
  if (!shell && w >= 9) for (let k = 0; k < n; k++) {
    const y = k ? k * h : 0.05;
    P.tex("wood"); P.col("oklch(0.55 0.04 60)");
    box(ctx, W2 - 3.6, y + 0.72, -D2 + 1.0, W2 - 1.4, y + 0.77, -D2 + 1.8);
    if (!solid) for (const [x, z] of [[W2 - 3.5, -D2 + 1.05], [W2 - 1.5, -D2 + 1.05], [W2 - 3.5, -D2 + 1.7], [W2 - 1.5, -D2 + 1.7]]) box(ctx, x - 0.03, y, z - 0.03, x + 0.03, y + 0.72, z + 0.03);
    P.tex(null); P.col("oklch(0.45 0.03 150)"); P.met(0.5, 0.6); box(ctx, -W2 + t + 0.05, y, -D2 + 1.0, -W2 + t + 0.55, y + 1.9, -D2 + 2.6); P.met(0, 0.9);
    if (P.fine) { P.col("oklch(0.85 0.02 90)"); P.glow(h01(k + seed) > 0.5 ? "oklch(0.6 0.03 90)" : null); box(ctx, -1, (k + 1) * h - 0.3, -0.6, 1, (k + 1) * h - 0.22, -0.4); P.glow(null); }
  }
}

function warehouse(ctx, p, solid) {
  const P = painter(ctx, solid);
  const w = p.w ?? 20, d = p.d ?? 36, h = p.h ?? 8, t = 0.25, W2 = w / 2, D2 = d / 2, ridge = h + 2.6;
  P.tex("concrete"); P.col("oklch(0.55 0.01 70)");
  box(ctx, -W2 - 0.2, -0.6, -D2 - 0.2, W2 + 0.2, 0.08, D2 + 0.2);
  if (!solid) { P.tex("floor"); P.col("oklch(0.62 0.01 80)"); box(ctx, -W2 + t, 0.08, -D2 + t, W2 - t, 0.09, D2 - t); }
  const ends = { f: { c: -D2 + t / 2, door: 0, out: -1 }, b: { c: D2 - t / 2, door: -3, out: 1 } };
  for (const E of Object.values(ends)) {
    const opens = [{ a0: E.door - 2.6, a1: E.door + 2.6, y0: 0.08, y1: 5.2, door: true, noLeaf: true }, { a0: 5.5, a1: 6.7, y0: 0.08, y1: 2.3, door: true }];
    P.tex("concrete"); P.col("oklch(0.62 0.01 70)"); wall(ctx, "x", E.c, -W2, W2, 0.08, 1.4, opens, t);
    P.tex("corr"); P.col(p.tint ?? "oklch(0.72 0.03 230)"); wall(ctx, "x", E.c, -W2, W2, 1.4, h, opens, t);
    // gable
    if (!solid) { ctx.quad(-W2, h, E.c, 0, ridge, E.c, 0, ridge, E.c, W2, h, E.c); }
    for (let i = 0; i < 6; i++) { const a = -W2 + (i / 6) * w, b2 = -W2 + ((i + 1) / 6) * w, ya = h + (1 - Math.abs(a) / W2) * 2.6, yb = h + (1 - Math.abs(b2) / W2) * 2.6; ctx.quad(a, h, E.c - t / 2, b2, h, E.c - t / 2, b2, yb, E.c - t / 2, a, ya, E.c - t / 2); ctx.quad(a, h, E.c + t / 2, a, ya, E.c + t / 2, b2, yb, E.c + t / 2, b2, h, E.c + t / 2); }
    dress(ctx, P, "x", E.c, t, E.out, opens, 50);
    if (P.mid) { P.tex(null); P.col("oklch(0.42 0.06 60)"); P.met(0.5, 0.5); // roller shutter rolled up, yellow-black hazard posts
      cylY(ctx, E.door, E.c, 0.01, 0, 0.01, 3); box(ctx, E.door - 2.8, 5.2, E.c - 0.45, E.door + 2.8, 5.75, E.c + 0.45);
      P.col("oklch(0.75 0.15 85)"); for (const x of [E.door - 2.9, E.door + 2.9]) cylY(ctx, x, E.c + E.out * 0.5, 0.11, 0, 1.1, 8); P.met(0, 0.9); }
  }
  for (const sgn of [-1, 1]) { // long walls
    const c = sgn * (W2 - t / 2), opens = [];
    if (sgn < 0) for (const a of [-8, 8]) opens.push({ a0: a - 0.6, a1: a + 0.6, y0: 0.08, y1: 2.3, door: true });
    for (let i = 0; i < 6; i++) { const a = -D2 + t + (i + 0.5) * (d - 2 * t) / 6; opens.push({ a0: a - 1.8, a1: a + 1.8, y0: 5.6, y1: 6.8, win: true }); }
    P.tex("concrete"); P.col("oklch(0.62 0.01 70)"); wall(ctx, "z", c, -D2 + t, D2 - t, 0.08, 1.4, opens, t);
    P.tex("corr"); P.col(p.tint ?? "oklch(0.72 0.03 230)"); wall(ctx, "z", c, -D2 + t, D2 - t, 1.4, h, opens, t);
    dress(ctx, P, "z", c, t, sgn, opens, 70 + sgn * 10, 0);
  }
  // roof: two pitches of corrugated sheet with an overhang
  P.tex("corr"); P.col("oklch(0.5 0.02 40)");
  for (const sg of [-1, 1]) { const xe = sg * (W2 + 0.5), ye = h - 0.18;
    if (sg < 0) { ctx.quad(xe, ye, -D2 - 0.5, xe, ye, D2 + 0.5, 0, ridge, D2 + 0.5, 0, ridge, -D2 - 0.5); if (!solid) ctx.quad(xe, ye - 0.05, -D2 - 0.5, 0, ridge - 0.05, -D2 - 0.5, 0, ridge - 0.05, D2 + 0.5, xe, ye - 0.05, D2 + 0.5); }
    else { ctx.quad(xe, ye, -D2 - 0.5, 0, ridge, -D2 - 0.5, 0, ridge, D2 + 0.5, xe, ye, D2 + 0.5); if (!solid) ctx.quad(xe, ye - 0.05, -D2 - 0.5, xe, ye - 0.05, D2 + 0.5, 0, ridge - 0.05, D2 + 0.5, 0, ridge - 0.05, -D2 - 0.5); } }
  // steel frame: columns along the long walls, trusses (lod 2)
  P.tex(null); P.col("oklch(0.38 0.03 40)"); P.met(0.6, 0.6);
  for (let i = 0; i <= 6; i++) { const z = -D2 + t + i * (d - 2 * t) / 6;
    for (const sg of [-1, 1]) box(ctx, sg * (W2 - t) - 0.2 * (sg > 0 ? 1 : 0), 0.08, z - 0.15, sg * (W2 - t) + 0.2 * (sg < 0 ? 1 : 0), h, z + 0.15);
    if (P.mid) { box(ctx, -W2 + t, h - 0.3, z - 0.08, W2 - t, h - 0.1, z + 0.08); for (const sg of [-1, 1]) for (let j = 0; j < 5; j++) { const xa = sg * (W2 - t) * (1 - j / 5), xb = sg * (W2 - t) * (1 - (j + 1) / 5); ctx.quad(xa, h - 0.2 + (1 - Math.abs(xa) / W2) * 2.4, z - 0.06, xb, h - 0.2 + (1 - Math.abs(xb) / W2) * 2.4, z - 0.06, xb, h - 0.1 + (1 - Math.abs(xb) / W2) * 2.4 + 0.12, z + 0.06, xa, h - 0.1 + (1 - Math.abs(xa) / W2) * 2.4 + 0.12, z + 0.06); } }
  }
  // mezzanine on +x: x from mx to W2-t, z from -D2+3 to D2-3, deck at 3.6
  const mx = W2 - t - 6, my = 3.6, mz0 = -D2 + 3, mz1 = D2 - 3;
  P.tex("rust"); P.col("oklch(0.55 0.02 60)");
  box(ctx, mx, my - 0.2, mz0, W2 - t, my, mz1);
  P.tex(null); P.col("oklch(0.38 0.03 40)");
  for (let z = mz0 + 0.2; z < mz1; z += 6) box(ctx, mx, 0.08, z - 0.12, mx + 0.24, my - 0.2, z + 0.12);
  const sz0 = mz0 + 2, sz1 = sz0 + 1.2, st = 20, run = st * 0.28;
  P.col("oklch(0.35 0.03 40)"); P.met(0.6, 0.5);
  railing(ctx, "z", mx + 0.05, mz0, sz0, my, 1.05, solid); railing(ctx, "z", mx + 0.05, sz1, mz1, my, 1.05, solid);
  railing(ctx, "x", mz0 + 0.05, mx, W2 - t, my, 1.05, solid); railing(ctx, "x", mz1 - 0.05, mx, W2 - t, my, 1.05, solid);
  P.tex("rust"); P.col("oklch(0.5 0.02 60)"); flightX(ctx, mx - run, 1, 0.08, my - 0.08, st, sz0, sz1);
  P.tex(null); P.col("oklch(0.35 0.03 40)"); railing(ctx, "x", sz0 - 0.03, mx - run, mx, 1.1, 1.0, solid);
  // pallet racks down the -x half: two runs, solid as cover
  for (const rx of [-W2 + 3.2, -2.2]) {
    if (solid) { box(ctx, rx - 0.6, 0.08, -D2 + 6, rx + 0.6, 4.2, D2 - 7); continue; }
    P.tex(null); P.col("oklch(0.55 0.13 50)"); P.met(0.5, 0.5);
    for (let z = -D2 + 6; z <= D2 - 7 + 0.01; z += 2.75) for (const dx of [-0.55, 0.55]) box(ctx, rx + dx - 0.04, 0.08, z - 0.04, rx + dx + 0.04, 4.2, z + 0.04);
    P.col("oklch(0.4 0.1 250)"); for (const y of [1.4, 2.8, 4.1]) for (const dx of [-0.55, 0.55]) box(ctx, rx + dx - 0.03, y - 0.1, -D2 + 6, rx + dx + 0.03, y, D2 - 7);
    let k = 0;
    for (let z = -D2 + 6; z < D2 - 7; z += 2.75) for (const y of [0.08, 1.4, 2.8]) { k++; if (h01(k * 1.7) < 0.25) continue;
      P.tex("wood"); P.col("oklch(0.6 0.04 70)"); box(ctx, rx - 0.5, y, z + 0.2, rx + 0.5, y + 0.14, z + 2.5);
      P.tex(null); const hh = 0.6 + h01(k) * 0.55; P.col(h01(k * 3) > 0.5 ? "oklch(0.55 0.05 60)" : "oklch(0.8 0.01 240 / 1)"); box(ctx, rx - 0.45, y + 0.14, z + 0.3, rx + 0.45, y + 0.14 + hh, z + 2.4); }
    P.met(0, 0.9);
  }
  // hanging sodium lamps (emissive)
  if (P.mid) { P.col("oklch(0.85 0.1 70)"); P.glow("oklch(0.8 0.16 65)"); for (let z = -D2 + 6; z < D2; z += 8) for (const x of [-4, 4]) box(ctx, x - 0.25, h - 0.6, z - 0.25, x + 0.25, h - 0.5, z + 0.25); P.glow(null); }
}

export function geometry(ctx) {
  const p = ctx.params ?? {}; ctx.roughness(0.9);
  if (p.kind === "warehouse") return warehouse(ctx, p, false);
  return block(ctx, p, false);
}
export function collider(ctx) {
  const p = ctx.params ?? {};
  if (p.kind === "warehouse") return warehouse(ctx, p, true);
  return block(ctx, p, true);
}
