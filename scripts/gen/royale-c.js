// СТАРАЯ ЗОНА БЛОКАДЫ, town centre (lane mr-c): one script, params.kind picks the piece.
// block   : 3-storey хрущёвка, 24×10 m, front (−Z) faces the square; stairwell in the middle, two flats a floor (hall,
//           front room, back room), balconies on the front, broken glass; params.tint (panel paint), params.ruin
//           (front-right corner collapsed: floors 1-2 gone there, a fallen slab ramps from the yard room up to floor 1).
// pharmacy: two-storey АПТЕКА 12×8 m, shop counter, shelves, inside stair, storeroom upstairs.
// square, monument, fountain, bus, kiosk, bench, lamp: the square's streetscape.
// Every solid a body meets is emitted again in collider(): door holes stay open in both.
import { box, cylY } from "./shapes.js";
const TEX = "cdn/texture-weathered-concrete-wall.png";
const h01 = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// a hexahedron from a corner function c(i,j,k) (i→x, j→y, k→z), faces wound like shapes.box
function hex(ctx, c) {
  const q = (a, b, d, e) => ctx.quad(...a, ...b, ...d, ...e);
  q(c(0, 1, 0), c(0, 1, 1), c(1, 1, 1), c(1, 1, 0)); q(c(0, 0, 0), c(1, 0, 0), c(1, 0, 1), c(0, 0, 1));
  q(c(1, 0, 0), c(1, 1, 0), c(1, 1, 1), c(1, 0, 1)); q(c(0, 0, 0), c(0, 0, 1), c(0, 1, 1), c(0, 1, 0));
  q(c(0, 0, 1), c(1, 0, 1), c(1, 1, 1), c(0, 1, 1)); q(c(0, 0, 0), c(0, 1, 0), c(1, 1, 0), c(1, 0, 0));
}
// box with x mirrored by s (−1 = left flat)
const bx = (ctx, s, xa, y0, z0, xb, y1, z1) => box(ctx, Math.min(s * xa, s * xb), y0, z0, Math.max(s * xa, s * xb), y1, z1);
// a wall: axis "x" runs along x at z = c, "z" along z at x = c; opens {a0,a1,y0,y1}; topFn(a) jags the top
function wall(ctx, axis, c, a0, a1, y0, y1, opens, t, topFn) {
  const edges = new Set([a0, a1]);
  for (const o of opens) { for (const v of [o.a0, o.a1]) if (v > a0 && v < a1) edges.add(v); }
  if (topFn) for (let a = Math.ceil(a0 / 0.7) * 0.7; a < a1; a += 0.7) edges.add(+a.toFixed(3));
  const e = [...edges].sort((p, q) => p - q);
  for (let i = 0; i < e.length - 1; i++) {
    const s0 = e[i], s1 = e[i + 1]; if (s1 - s0 < 0.01) continue;
    const mid = (s0 + s1) / 2, top = topFn ? Math.min(y1, topFn(mid)) : y1;
    const holes = opens.filter((o) => o.a0 < mid && o.a1 > mid && o.y1 > y0 && o.y0 < top).sort((p, q) => p.y0 - q.y0);
    const seg = (ya, yb) => { if (yb - ya < 0.01) return; axis === "x" ? box(ctx, s0, ya, c - t / 2, s1, yb, c + t / 2) : box(ctx, c - t / 2, ya, s0, c + t / 2, yb, s1); };
    let y = y0;
    for (const o of holes) { seg(y, Math.max(y, o.y0)); y = Math.max(y, Math.min(top, o.y1)); }
    seg(y, top);
  }
}
// window dressing on an exterior wall: frame, a shard of glass left in some, soot above some (lod 1)
function dress(ctx, axis, c, out, opens, seed) {
  let k = seed;
  for (const o of opens) {
    if (!o.win) continue; k++;
    const f = 0.06, inset = out * 0.05;
    const B = (a0, y0, a1, y1, d0, d1) => axis === "x" ? box(ctx, a0, y0, Math.min(c + d0, c + d1), a1, y1, Math.max(c + d0, c + d1)) : box(ctx, Math.min(c + d0, c + d1), y0, a0, Math.max(c + d0, c + d1), y1, a1);
    ctx.albedo(null); ctx.color(h01(k) > 0.5 ? "oklch(0.36 0.03 50)" : "oklch(0.55 0.03 80)");
    B(o.a0, o.y0, o.a1, o.y0 + f, inset - 0.05, inset + 0.05); B(o.a0, o.y1 - f, o.a1, o.y1, inset - 0.05, inset + 0.05);
    B(o.a0, o.y0, o.a0 + f, o.y1, inset - 0.05, inset + 0.05); B(o.a1 - f, o.y0, o.a1, o.y1, inset - 0.05, inset + 0.05);
    if (o.a1 - o.a0 > 1.1) B((o.a0 + o.a1) / 2 - f / 2, o.y0, (o.a0 + o.a1) / 2 + f / 2, o.y1, inset - 0.04, inset + 0.04);
    // sill
    ctx.color("oklch(0.5 0.01 70)"); B(o.a0 - 0.08, o.y0 - 0.06, o.a1 + 0.08, o.y0, 0, out * 0.22);
    if (h01(k * 3.1) > 0.55) { // a glass shard hanging in the corner
      ctx.color("oklch(0.72 0.03 210 / 0.38)");
      const d = c + inset, a = o.a0 + f, y = o.y1 - f, w = (o.a1 - o.a0) * (0.3 + h01(k) * 0.4), hh = 0.4 + h01(k * 7) * 0.5;
      if (axis === "x") ctx.tri(a, y, d, a + w, y, d, a, y - hh, d); else ctx.tri(d, y, a, d, y, a + w, d, y - hh, a);
    }
    if (h01(k * 5.3) > 0.72) { // soot from a fire long out
      ctx.color("oklch(0.18 0.01 60 / 0.6)");
      const d = c + out * 0.165, y0 = o.y1, y1 = o.y1 + 1.0 + h01(k) * 0.8;
      if (axis === "x") { const s = Math.sign(out); s < 0 ? ctx.quad(o.a0, y0, d, o.a0 - 0.1, y1, d, o.a1 + 0.1, y1, d, o.a1, y0, d) : ctx.quad(o.a0, y0, d, o.a1, y0, d, o.a1 + 0.1, y1, d, o.a0 - 0.1, y1, d); }
      else { const s = Math.sign(out); s > 0 ? ctx.quad(d, y0, o.a0, d, y1, o.a0 - 0.1, d, y1, o.a1 + 0.1, d, y0, o.a1) : ctx.quad(d, y0, o.a0, d, y0, o.a1, d, y1, o.a1 + 0.1, d, y1, o.a0 - 0.1); }
    }
  }
}

// ───────────── хрущёвка ─────────────
function block(ctx, p, solid) {
  const ruin = !!p.ruin, fine = !solid && ctx.lod <= 1, mid = !solid && ctx.lod <= 2;
  const tint = p.tint ?? "oklch(0.8 0.03 140)";
  const paint = (c) => { if (!solid) ctx.color(c); };
  const tex = (on) => { if (!solid) ctx.albedo(on && ctx.lod <= 1 && ctx.quality !== "low" ? TEX : null); };
  const rj = (a) => (Math.sin(a * 2.7) * 0.5 + 0.5) * 1.1 + (Math.sin(a * 6.9) * 0.5 + 0.5) * 0.6;
  // ground slab + plinth
  tex(true); paint("oklch(0.62 0.01 70)");
  box(ctx, -12.1, -0.5, -5.1, 12.1, 0.03, 5.1);
  paint(tint);
  // exterior walls 0 → 9.6 (the parapet is the wall run on past the roof)
  const win = (cx, w, b) => ({ a0: cx - w / 2, a1: cx + w / 2, y0: b + 0.9, y1: b + 2.3, win: true });
  const front = [{ a0: -0.65, a1: 0.65, y0: -1, y1: 2.25 }], back = [], side = [];
  for (let f = 0; f < 3; f++) {
    const b = f * 3;
    if (f > 0) front.push({ a0: -0.6, a1: 0.6, y0: b + 1.0, y1: b + 2.1, win: true });
    if (f < 2) back.push({ a0: -0.6, a1: 0.6, y0: b + 2.4, y1: b + 3.4, win: true });
    for (const s of [-1, 1]) {
      front.push(win(s * 3, 1.2, b), win(s * 6.6, 1.4, b));
      if (f > 0) front.push({ a0: s * 9.9 - 0.45, a1: s * 9.9 + 0.45, y0: b, y1: b + 2.15, win: true });
      else front.push(win(s * 9.9, 1.4, b));
      back.push(win(s * 3, 1.2, b), win(s * 6.6, 1.4, b), win(s * 9.9, 1.4, b));
    }
    side.push(win(-2.5, 1.4, b), win(2.5, 1.4, b));
  }
  for (const o of front) if (o.y0 === -1) o.win = false;
  const frontTop = ruin ? (x) => x > 7.2 ? Math.max(2.75 + rj(x), 9.6 - (x - 7.2) * 4) : 9.6 : null;
  const sideTop = ruin ? (z) => z < 0.4 ? Math.max(2.75 + rj(z + 9), 9.6 - (0.4 - z) * 4) : 9.6 : null;
  wall(ctx, "x", -5, -12.15, 12.15, 0, 9.6, front, 0.3, frontTop);
  wall(ctx, "x", 5, -12.15, 12.15, 0, 9.6, back, 0.3, null);
  wall(ctx, "z", -12, -4.85, 4.85, 0, 9.6, side, 0.3, null);
  wall(ctx, "z", 12, -4.85, 4.85, 0, 9.6, side, 0.3, sideTop);
  if (fine) { dress(ctx, "x", -5, -1, front, 1); dress(ctx, "x", 5, 1, back, 40); dress(ctx, "z", -12, -1, side, 80); dress(ctx, "z", 12, 1, ruin ? side.filter((o) => o.a0 > 0) : side, 90); }
  // panel seams: cast bands at each slab, outside faces
  if (mid) {
    ctx.albedo(null); ctx.color("oklch(0.55 0.015 70)");
    for (const y of [0.45, 3, 6, 9.0]) {
      const xr = ruin && y > 2.5 ? 7.2 : 12.2;
      box(ctx, -12.2, y - 0.06, -5.2, xr, y + 0.06, -5.14);
      box(ctx, -12.2, y - 0.06, 5.14, -0.65, y + 0.06, 5.2); box(ctx, 0.65, y - 0.06, 5.14, 12.2, y + 0.06, 5.2);
      box(ctx, -12.2, y - 0.06, -5.2, -12.14, y + 0.06, 5.2);
      box(ctx, 12.14, y - 0.06, ruin && y > 2.5 ? 0.4 : -5.2, 12.2, y + 0.06, 5.2);
    }
    ctx.color("oklch(0.6 0.012 70)"); // parapet cap
    box(ctx, -12.2, 9.6, -5.2, ruin ? 7.2 : 12.2, 9.68, -4.8); box(ctx, -12.2, 9.6, 4.8, 12.2, 9.68, 5.2);
    box(ctx, -12.2, 9.6, -5.2, -11.8, 9.68, 5.2); if (!ruin) box(ctx, 11.8, 9.6, -5.2, 12.2, 9.68, 5.2);
  }
  tex(true);
  // interior walls, 0 → roof underside
  paint("oklch(0.78 0.02 85)");
  const dIn = [], dRm = [];
  for (let f = 0; f < 3; f++) { const b = f * 3, y0 = f ? b : -1; dIn.push({ a0: -4.2, a1: -3.1, y0, y1: b + 2.15 }); dRm.push({ a0: -3.5, a1: -2.5, y0, y1: b + 2.1 }, { a0: 2.5, a1: 3.5, y0, y1: b + 2.1 }); }
  for (const s of [-1, 1]) {
    wall(ctx, "z", s * 1.5, -4.85, 4.85, 0, 8.8, dIn, 0.15, null);
    wall(ctx, "z", s * 4.5, -4.85, 4.85, 0, 8.8, dRm, 0.15, null);
    const xa = s > 0 ? 4.575 : -11.85, xb = s > 0 ? 11.85 : -4.575;
    wall(ctx, "x", 0, xa, xb, 0, 8.8, [], 0.15, ruin && s > 0 ? (x) => x > 7.4 ? Math.max(3.1 + rj(x + 3), 8.8 - (x - 7.4) * 2.5) : 8.8 : null);
  }
  // floor slabs, landings, roof
  paint("oklch(0.6 0.015 60)");
  const slab = (y0, y1) => {
    box(ctx, -11.85, y0, -4.85, -1.5, y1, 4.85);
    if (ruin) { box(ctx, 1.5, y0, -4.85, 7.4, y1, 4.85); box(ctx, 7.4, y0, 0.3, 11.85, y1, 4.85); }
    else box(ctx, 1.5, y0, -4.85, 11.85, y1, 4.85);
  };
  for (const f of [1, 2]) { slab(f * 3 - 0.2, f * 3); box(ctx, -1.5, f * 3 - 0.2, -4.85, 1.5, f * 3, -2); }
  for (const f of [0, 1]) box(ctx, -1.5, f * 3 + 1.3, 0.4, 1.5, f * 3 + 1.5, 4.85);
  slab(8.8, 9.05); box(ctx, -1.5, 8.8, -4.85, 1.5, 9.05, 4.85);
  // stairs: two flights a storey, 8 risers of 0.1875 on 0.3 treads (32°)
  paint("oklch(0.66 0.012 70)");
  for (const f of [0, 1]) {
    const b = f * 3;
    for (let i = 0; i < 8; i++) {
      const tA = b + (i + 1) * 0.1875, zA = -2 + i * 0.3;
      box(ctx, 0.05, tA - 0.3, zA, 1.42, tA, zA + 0.3);
      const tB = b + 1.5 + (i + 1) * 0.1875, zB = 0.4 - (i + 1) * 0.3;
      box(ctx, -1.42, tB - 0.3, zB, -0.05, tB, zB + 0.3);
    }
  }
  paint("oklch(0.32 0.02 40)"); // top-floor guard rail where no flight climbs on
  box(ctx, 0.05, 6, -2.05, 1.42, 7.0, -1.95);
  if (fine) { // banisters along the flights
    ctx.albedo(null); ctx.color("oklch(0.3 0.02 40)"); ctx.metalness(0.5);
    for (const f of [0, 1]) { const b = f * 3; hex(ctx, (i, j, k) => [k ? 0.06 : -0.06, b + (i ? 1.5 : 0) + 0.9 + j * 0.06, -2 + i * 2.4 + (k ? 0 : 0)]); }
    ctx.metalness(0);
  }
  // balconies (front, floors 1-2): slab, rusty railing panels painted
  for (const f of [1, 2]) for (const s of [-1, 1]) {
    if (ruin && s > 0) continue;
    const b = f * 3; tex(true); paint("oklch(0.6 0.012 70)");
    bx(ctx, s, 8.4, b - 0.16, -6.35, 11.6, b, -5.15);
    tex(false); paint(h01(f * 7 + s) > 0.5 ? "oklch(0.58 0.07 75)" : "oklch(0.55 0.05 235)");
    bx(ctx, s, 8.4, b, -6.35, 11.6, b + 1.0, -6.25);
    bx(ctx, s, 8.4, b, -6.35, 8.5, b + 1.0, -5.15); bx(ctx, s, 11.5, b, -6.35, 11.6, b + 1.0, -5.15);
    if (fine) { ctx.color("oklch(0.38 0.06 45)"); bx(ctx, s, 8.38, b + 1.0, -6.38, 11.62, b + 1.06, -6.22); }
  }
  // entrance canopy and a step
  tex(true); paint("oklch(0.6 0.012 70)");
  box(ctx, -1.4, 2.5, -6.4, 1.4, 2.66, -5.15);
  if (!solid) { ctx.albedo(null); ctx.color("oklch(0.34 0.02 50)"); box(ctx, -0.12, 0, -6.3, 0.12, 2.5, -6.1); }
  // furniture, cheap: bed in the front room, table + wardrobe in the back, kitchen counter in the hall
  for (let f = 0; f < 3; f++) for (const s of [-1, 1]) {
    const b = f * 3, gone = ruin && s > 0 && f > 0;
    if (!solid) ctx.albedo(null);
    if (!gone) {
      paint("oklch(0.38 0.04 50)"); bx(ctx, s, 10.8, b, -4.6, 11.8, b + 0.45, -2.6);
      if (!solid) { ctx.color("oklch(0.5 0.03 90)"); bx(ctx, s, 10.85, b + 0.45, -4.55, 11.75, b + 0.58, -2.9); ctx.color("oklch(0.32 0.04 50)"); bx(ctx, s, 10.8, b, -2.65, 11.8, b + 1.0, -2.55); }
    }
    paint("oklch(0.4 0.05 55)");
    if (solid) bx(ctx, s, 5.5, b, 2.0, 6.7, b + 0.76, 3.0);
    else { bx(ctx, s, 5.45, b + 0.7, 1.95, 6.75, b + 0.76, 3.05); for (const [xx, zz] of [[5.5, 2.0], [6.62, 2.0], [5.5, 2.92], [6.62, 2.92]]) bx(ctx, s, xx, b, zz, xx + 0.08, b + 0.7, zz + 0.08); }
    paint("oklch(0.34 0.04 45)"); bx(ctx, s, 11.25, b, 0.5, 11.82, b + 1.9, 1.8);
    paint("oklch(0.62 0.02 100)"); bx(ctx, s, 1.6, b, 0.5, 2.2, b + 0.88, 3.0);
  }
  // the collapse: a floor slab fallen into the yard room, a ramp up to floor 1; rubble outside
  if (ruin) {
    tex(true); paint("oklch(0.6 0.015 60)");
    hex(ctx, (i, j, k) => [7.4 + i * 4.3, (i ? 0.35 : 3.0) - (j ? 0 : 0.22), -4.7 + k * 4.9]);
    paint("oklch(0.64 0.012 70)");
    for (let i = 0; i < (solid ? 7 : (ctx.lod <= 1 ? 18 : 8)); i++) {
      const x = 8 + h01(i) * 5.5, z = -8.2 + h01(i + 50) * 3.2, s = 0.25 + h01(i + 90) * 0.5;
      if (!solid) ctx.color(`oklch(${0.55 + h01(i + 7) * 0.2} 0.015 70)`);
      box(ctx, x - s, 0, z - s * 0.8, x + s, s * (0.5 + h01(i + 30)), z + s * 0.8);
    }
    if (fine) { ctx.albedo(null); ctx.color("#4a3a2c"); ctx.metalness(0.7); for (let i = 0; i < 8; i++) { const x = 7.6 + i * 0.5; box(ctx, x, 3.4 + h01(i) * 1.5, -5.03, x + 0.03, 5.2 + h01(i) * 1.6, -4.97); } ctx.metalness(0); }
  }
  // roof clutter
  if (mid) { ctx.albedo(null); ctx.color("oklch(0.5 0.012 70)"); box(ctx, -1.2, 9.05, -0.8, 1.2, 10.2, 0.8); box(ctx, -8, 9.05, 1, -7, 9.7, 2); box(ctx, 6, 9.05, 1.5, 7, 9.7, 2.5); }
}

// ───────────── АПТЕКА ─────────────
function pharmacy(ctx, p, solid) {
  const fine = !solid && ctx.lod <= 1;
  const paint = (c) => { if (!solid) ctx.color(c); };
  const tex = (on) => { if (!solid) ctx.albedo(on && ctx.lod <= 1 && ctx.quality !== "low" ? TEX : null); };
  tex(true); paint("oklch(0.6 0.01 70)"); box(ctx, -6.2, -0.5, -4.2, 6.2, 0.03, 4.2);
  paint(p.tint ?? "oklch(0.76 0.05 85)");
  const W = (cx, w, y0, y1) => ({ a0: cx - w / 2, a1: cx + w / 2, y0, y1, win: true });
  const front = [{ a0: -0.75, a1: 0.75, y0: -1, y1: 2.3 }, W(-3.2, 3.6, 0.7, 2.6), W(3.2, 3.6, 0.7, 2.6), W(-4, 1.4, 4.1, 5.5), W(0, 1.4, 4.1, 5.5), W(4, 1.4, 4.1, 5.5)];
  const back = [{ a0: 4, a1: 5, y0: -1, y1: 2.2 }, W(-2.2, 1.0, 1.5, 2.4), W(-3, 1.2, 4.1, 5.4), W(3.5, 1.2, 4.1, 5.4)];
  const side = [W(-1.5, 1.4, 4.1, 5.5), W(1.8, 1.4, 4.1, 5.5)];
  const sideL = [...side, W(-1.5, 1.2, 1.0, 2.2)];
  wall(ctx, "x", -4, -6.15, 6.15, 0, 7.0, front, 0.3, null);
  wall(ctx, "x", 4, -6.15, 6.15, 0, 7.0, back, 0.3, null);
  wall(ctx, "z", -6, -3.85, 3.85, 0, 7.0, sideL, 0.3, null);
  wall(ctx, "z", 6, -3.85, 3.85, 0, 7.0, side, 0.3, null);
  if (fine) { dress(ctx, "x", -4, -1, front, 200); dress(ctx, "x", 4, 1, back, 220); dress(ctx, "z", -6, -1, sideL, 240); dress(ctx, "z", 6, 1, side, 260); }
  if (!solid && ctx.lod <= 2) { // fascia band where the sign hangs, cornice
    ctx.albedo(null); ctx.color("oklch(0.42 0.05 160)"); box(ctx, -6.2, 2.75, -4.25, 6.2, 3.35, -4.15);
    ctx.color("oklch(0.6 0.012 70)"); box(ctx, -6.25, 6.9, -4.25, 6.25, 7.05, 4.25);
  }
  tex(true); paint("oklch(0.62 0.015 60)");
  box(ctx, -5.85, 3.0, -3.85, 5.85, 3.2, 2.5); box(ctx, 0.2, 3.0, 2.5, 5.85, 3.2, 3.85); box(ctx, -5.85, 3.0, 2.5, -4.7, 3.2, 3.85);
  box(ctx, -5.85, 6.4, -3.85, 5.85, 6.6, 3.85);
  paint("oklch(0.66 0.012 70)");
  for (let i = 0; i < 16; i++) { const t = (i + 1) * 0.2, x = -4.6 + i * 0.3; box(ctx, x, t - 0.3, 2.55, x + 0.3, t, 3.85); }
  paint("oklch(0.32 0.02 40)"); box(ctx, -4.8, 3.2, 2.4, 0.2, 4.2, 2.5); box(ctx, -4.8, 3.2, 2.5, -4.7, 4.2, 3.85);
  paint("oklch(0.78 0.02 90)"); // upstairs partition with its door
  wall(ctx, "z", 1.5, -3.85, 3.85, 3.2, 6.4, [{ a0: 0.4, a1: 1.4, y0: 3.0, y1: 5.3 }], 0.15, null);
  if (!solid) ctx.albedo(null);
  paint("oklch(0.5 0.03 60)"); box(ctx, 0.8, 0, 0.3, 5.85, 1.0, 0.9); // counter
  paint("oklch(0.62 0.02 150)"); box(ctx, -5.85, 0, -3.6, -5.45, 2.0, 0.6); box(ctx, 5.45, 0, 1.1, 5.85, 2.0, 3.0); // shelves
  paint("oklch(0.42 0.04 50)"); box(ctx, -3, 3.2, -3.6, -1.5, 3.95, -2.8); // desk upstairs
  if (fine) { // shelf boards with a few spilled boxes
    ctx.color("oklch(0.85 0.01 90)");
    for (let i = 0; i < 10; i++) { const y = 0.45 + (i % 3) * 0.55, z = -3.4 + h01(i) * 3.6; box(ctx, -5.45, y, z, -5.3, y + 0.14, z + 0.12); }
  }
}

// ───────────── the square's ground: paving quadrants, kerbs, weeds ─────────────
function square(ctx, solid) {
  const tex = (on) => { if (!solid) ctx.albedo(on && ctx.lod <= 1 && ctx.quality !== "low" ? TEX : null); };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    tex(true); if (!solid) ctx.color("oklch(0.6 0.01 80)");
    box(ctx, sx > 0 ? 4.3 : -22, -0.2, sz > 0 ? 4.3 : -22, sx > 0 ? 22 : -4.3, 0.05, sz > 0 ? 22 : -4.3);
    if (!solid) ctx.color("oklch(0.68 0.01 80)");
    box(ctx, sx > 0 ? 4.0 : -22, -0.1, sz > 0 ? 4.0 : -22, sx > 0 ? 4.3 : -4.0, 0.15, sz > 0 ? 22 : -4.0);
    box(ctx, sx > 0 ? 4.0 : -22, -0.1, sz > 0 ? 4.0 : -4.3, sx > 0 ? 22 : -4.0, 0.15, sz > 0 ? 4.3 : -4.0);
  }
  if (solid || ctx.lod > 1) return;
  ctx.albedo(null);
  // broken tiles (dark, sunk) and weeds through the cracks
  for (let i = 0; i < 160; i++) {
    const sx = h01(i) > 0.5 ? 1 : -1, sz = h01(i + 500) > 0.5 ? 1 : -1;
    const x = sx * (4.6 + h01(i + 1) * 17), z = sz * (4.6 + h01(i + 2) * 17);
    if (i < 60) { ctx.color(`oklch(${0.4 + h01(i + 3) * 0.12} 0.012 70)`); const s = 0.25 + h01(i + 4) * 0.35; box(ctx, x - s, 0.0, z - s, x + s, 0.052, z + s); continue; }
    ctx.color(h01(i + 5) > 0.5 ? "oklch(0.48 0.06 120)" : "oklch(0.55 0.05 95)");
    const hh = 0.2 + h01(i + 6) * 0.45, w = 0.18 + h01(i + 7) * 0.2;
    ctx.quad(x - w, 0.05, z, x + w, 0.05, z, x + w * 0.4, hh, z, x - w * 0.4, hh, z);
    ctx.quad(x, 0.05, z - w, x, 0.05, z + w, x, hh, z + w * 0.4, x, hh, z - w * 0.4);
  }
}

// ───────────── toppled monument ─────────────
function monument(ctx, solid) {
  const paint = (c) => { if (!solid) ctx.color(c); };
  if (!solid) ctx.albedo(ctx.lod <= 1 && ctx.quality !== "low" ? TEX : null);
  paint("oklch(0.42 0.03 25)");
  box(ctx, -2.4, 0, -2.4, 2.4, 0.3, 2.4); box(ctx, -1.9, 0.3, -1.9, 1.9, 0.6, 1.9);
  paint("oklch(0.36 0.03 20)"); box(ctx, -1.35, 0.6, -1.35, 1.35, 3.4, 1.35);
  paint("oklch(0.44 0.03 25)"); box(ctx, -1.6, 3.4, -1.6, 1.6, 3.7, 1.6);
  if (!solid) ctx.albedo(null);
  const B = "oklch(0.38 0.05 165)", D = "oklch(0.3 0.04 160)";
  // boots left standing, sheared at the ankle
  paint(B); box(ctx, -0.55, 3.7, -0.5, -0.1, 4.25, 0.25); box(ctx, 0.15, 3.7, -0.3, 0.6, 4.1, 0.45);
  if (solid) { box(ctx, 2.4, 0, -0.9, 8.4, 0.95, 0.9); return; }
  // the figure, face up on the paving, head toward +x, broken off at the shins
  ctx.smooth();
  const L = (x0, x1, z0, z1, y1) => hex(ctx, (i, j, k) => [i ? x1 : x0, j ? y1 - (i ? 0 : 0.08) : 0.02, k ? z1 : z0]);
  ctx.color(B); L(2.6, 4.7, -0.55, -0.08, 0.55); L(2.7, 4.7, 0.06, 0.52, 0.5); // legs
  ctx.color(D); hex(ctx, (i, j, k) => [i ? 6.4 : 4.3, j ? (i ? 0.95 : 0.8) : 0.02, (k ? 1 : -1) * (i ? 0.7 : 0.85)]); // coat
  ctx.color(B); hex(ctx, (i, j, k) => [i ? 6.9 : 6.3, j ? 0.85 : 0.1, (k ? 1 : -1) * 0.25]); // collar/neck
  // head: a squashed ball, bald dome, the cap fell away
  const hx = 7.3, hy = 0.42, r = 0.42;
  for (let a = 0; a < 8; a++) for (let b = 0; b < 6; b++) {
    const P = (u, v) => { const th = (v / 6) * Math.PI, ph = (u / 8) * Math.PI * 2; return [hx + Math.cos(th) * r * 1.1, hy + Math.sin(th) * Math.cos(ph) * r, Math.sin(th) * Math.sin(ph) * r * 0.95]; };
    ctx.quad(...P(a, b), ...P(a, b + 1), ...P(a + 1, b + 1), ...P(a + 1, b));
  }
  // the arm that pointed to the future, now pointing at the kiosk
  hex(ctx, (i, j, k) => { const t = i, x = 6.0 + t * 1.4, z = -0.75 - t * 1.6; return [x + (k ? 0.18 : -0.18), j ? 0.55 - t * 0.2 : 0.02, z + (k ? 0.1 : -0.1)]; });
  ctx.color(D); hex(ctx, (i, j, k) => [i ? 4.9 : 4.0, j ? 0.6 : 0.02, -1.4 + k * 0.5]); // a broken coat flap
  ctx.flat();
  // chunks and a crack of rebar
  for (let i = 0; i < 6; i++) { const x = 2.5 + h01(i) * 5, z = -2 + h01(i + 9) * 4, s = 0.12 + h01(i + 3) * 0.2; ctx.color(B); box(ctx, x - s, 0, z - s, x + s, s * 1.2, z + s); }
}

// ───────────── dry fountain ─────────────
function fountain(ctx, solid) {
  const paint = (c) => { if (!solid) ctx.color(c); };
  if (!solid) ctx.albedo(ctx.lod <= 1 && ctx.quality !== "low" ? TEX : null);
  const N = solid ? 12 : 20, R0 = 4.2, R1 = 3.85;
  paint("oklch(0.62 0.012 70)");
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2;
    const broken = !solid && (i === 3 || i === 4) ? 0.25 : 0;
    hex(ctx, (u, v, w) => { const ang = w ? b : a, rr = u ? R0 : R1; return [Math.cos(ang) * rr, v ? 0.62 - broken : 0, Math.sin(ang) * rr]; });
  }
  if (!solid) { // stained dry bottom: dead leaves and silt
    ctx.albedo(null); ctx.color("oklch(0.38 0.03 80)");
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2; ctx.tri(0, 0.07, 0, Math.cos(b) * R1, 0.07, Math.sin(b) * R1, Math.cos(a) * R1, 0.07, Math.sin(a) * R1); }
    ctx.albedo(ctx.lod <= 1 ? TEX : null);
  }
  paint("oklch(0.56 0.012 70)");
  cylY(ctx, 0, 0, 0.45, 0, 1.6, solid ? 8 : 12);
  // the bowl: a ring that flares
  const M = solid ? 8 : 16;
  for (let i = 0; i < M; i++) {
    const a = (i / M) * Math.PI * 2, b = ((i + 1) / M) * Math.PI * 2;
    hex(ctx, (u, v, w) => { const ang = w ? b : a, rr = u ? (v ? 1.5 : 1.1) : (v ? 1.35 : 0.4); return [Math.cos(ang) * rr, v ? 2.0 : 1.55, Math.sin(ang) * rr]; });
  }
  if (!solid) { cylY(ctx, 0, 0, 0.18, 2.0, 2.8, 8); ctx.color("oklch(0.4 0.05 160)"); cylY(ctx, 0, 0, 0.1, 2.8, 3.1, 6); }
}

// ───────────── burnt bus (ЛиАЗ), along z, nose to −z ─────────────
function bus(ctx) {
  const C = ["oklch(0.22 0.01 50)", "oklch(0.4 0.08 45)", "oklch(0.3 0.05 40)", "oklch(0.52 0.1 55)"];
  const pc = (i) => ctx.color(C[Math.floor(h01(i) * 4)]);
  ctx.albedo(null); ctx.roughness(0.95);
  // rims, tyres burnt off
  ctx.color("oklch(0.25 0.03 40)"); ctx.metalness(0.6);
  for (const z of [-3.4, 3.0]) for (const x of [-1.05, 1.05]) {
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, b = ((i + 1) / 10) * Math.PI * 2; hex(ctx, (u, v, w) => [x + (u ? 0.15 : -0.15), 0.42 + Math.sin(w ? b : a) * (v ? 0.4 : 0.25), z + Math.cos(w ? b : a) * (v ? 0.4 : 0.25)]); }
  }
  ctx.metalness(0.3);
  pc(1); box(ctx, -1.25, 0.55, -5.25, 1.25, 0.75, 5.25); // floor pan
  for (let i = 0; i < 8; i++) { const z0 = -5.25 + i * 1.3125; pc(i + 10); box(ctx, -1.25, 0.6, z0, -1.18, 1.35, z0 + 1.3125); pc(i + 20); box(ctx, 1.18, 0.6, z0, 1.25, 1.35, z0 + 1.3125); }
  pc(3); box(ctx, -1.25, 0.6, -5.25, 1.25, 1.2, -5.15); pc(4); box(ctx, -1.25, 0.6, 5.15, 1.25, 1.35, 5.25);
  // window pillars, glass gone
  for (let i = 0; i <= 8; i++) { const z = -5.2 + i * 1.3; pc(i + 30); box(ctx, -1.25, 1.35, z - 0.06, -1.15, 2.45, z + 0.06); pc(i + 40); box(ctx, 1.15, 1.35, z - 0.06, 1.25, 2.45, z + 0.06); }
  pc(5); box(ctx, -1.25, 1.2, -5.25, -0.9, 2.45, -5.15); box(ctx, 0.9, 1.2, -5.25, 1.25, 2.45, -5.15); box(ctx, -1.25, 2.3, -5.25, 1.25, 2.45, -5.15);
  // roof: a sagging skin with a burnt-through hole aft of the middle
  for (let i = 0; i < 8; i++) {
    if (i === 4 || i === 5) continue;
    const z0 = -5.25 + i * 1.3125, sag = i === 3 || i === 6 ? 0.25 : 0;
    pc(i + 50); hex(ctx, (u, v, w) => [u ? 1.25 : -1.25, (v ? 2.6 : 2.45) - (sag && (u ? 0 : 1) ? sag : 0), z0 + w * 1.3125]);
  }
  // seat frames
  ctx.color("oklch(0.2 0.01 40)"); ctx.metalness(0.6);
  for (let i = 0; i < 7; i++) { const z = -3.6 + i * 1.15; for (const x of [-0.75, 0.75]) { box(ctx, x - 0.4, 1.1, z, x + 0.4, 1.15, z + 0.4); box(ctx, x - 0.4, 1.15, z + 0.35, x + 0.4, 1.7, z + 0.4); box(ctx, x - 0.03, 0.75, z + 0.18, x + 0.03, 1.1, z + 0.22); } }
  ctx.metalness(0);
  ctx.color("oklch(0.75 0.01 80)"); box(ctx, -1.1, 0.75, -2, 0.9, 0.78, 2.5); // ash on the floor
}

// ───────────── kiosk «ПЕЧАТЬ»: serving hatch front, door at the back ─────────────
function kiosk(ctx, p, solid) {
  const paint = (c) => { if (!solid) ctx.color(c); };
  if (!solid) ctx.albedo(null);
  paint("oklch(0.58 0.01 70)"); box(ctx, -1.35, -0.1, -1.1, 1.35, 0.12, 1.1);
  paint(p.tint ?? "oklch(0.5 0.06 240)");
  const front = [{ a0: -1.0, a1: 1.0, y0: 1.0, y1: 1.95 }], back = [{ a0: -0.45, a1: 0.45, y0: -1, y1: 2.05 }];
  wall(ctx, "x", -1, -1.3, 1.3, 0, 2.5, front, 0.08, null);
  wall(ctx, "x", 1, -1.3, 1.3, 0, 2.5, back, 0.08, null);
  wall(ctx, "z", -1.26, -0.96, 0.96, 0, 2.5, [], 0.08, null);
  wall(ctx, "z", 1.26, -0.96, 0.96, 0, 2.5, [], 0.08, null);
  paint("oklch(0.35 0.05 40)"); box(ctx, -1.5, 2.5, -1.6, 1.5, 2.62, 1.2); // roof with an awning lip
  paint("oklch(0.45 0.03 60)"); box(ctx, -1.0, 0.95, -1.3, 1.0, 1.0, -1.0); // counter shelf
  if (!solid) { ctx.color("oklch(0.4 0.08 40)"); for (let i = 0; i < 5; i++) { const x = -1.2 + h01(i + 70) * 2.2, y = 0.2 + h01(i + 71) * 0.6; box(ctx, x, y, -1.05, x + 0.25, y + 0.3, -1.03); } }
}
function bench(ctx) {
  ctx.albedo(null); ctx.color("oklch(0.55 0.01 70)");
  box(ctx, -0.9, 0, -0.2, -0.75, 0.42, 0.25); box(ctx, 0.75, 0, -0.2, 0.9, 0.42, 0.25);
  box(ctx, -0.9, 0.42, 0.15, -0.75, 0.95, 0.25); box(ctx, 0.75, 0.42, 0.15, 0.9, 0.95, 0.25);
  for (let i = 0; i < 3; i++) { if (h01(i + 3) > 0.8) continue; ctx.color(h01(i) > 0.5 ? "oklch(0.38 0.05 60)" : "oklch(0.45 0.06 140)"); box(ctx, -1.0, 0.42, -0.22 + i * 0.13, 1.0, 0.46, -0.12 + i * 0.13); }
  for (let i = 0; i < 2; i++) { ctx.color("oklch(0.4 0.05 60)"); box(ctx, -1.0, 0.6 + i * 0.2, 0.25, 1.0, 0.72 + i * 0.2, 0.29); }
}
function lamp(ctx) {
  ctx.albedo(null); ctx.color("oklch(0.58 0.01 70)");
  box(ctx, -0.25, 0, -0.25, 0.25, 0.4, 0.25);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, b = ((i + 1) / 8) * Math.PI * 2; hex(ctx, (u, v, w) => { const r = (u ? 1 : 0) * (v ? 0.08 : 0.15) + 0.0001; const ang = w ? b : a; return [Math.cos(ang) * r, v ? 7 : 0.4, Math.sin(ang) * r]; }); }
  ctx.color("oklch(0.32 0.03 45)"); ctx.metalness(0.5);
  hex(ctx, (i, j, k) => [(k ? 0.04 : -0.04), 6.6 + j * 0.08 + i * 0.35, -i * 1.4]);
  box(ctx, -0.18, 6.75, -1.7, 0.18, 6.95, -1.1);
  ctx.color("oklch(0.6 0.02 90)"); ctx.metalness(0); box(ctx, -0.13, 6.68, -1.62, 0.13, 6.75, -1.18);
}

export function geometry(ctx) {
  const p = ctx.params ?? {};
  ctx.roughness(0.95);
  switch (p.kind) {
    case "block": return block(ctx, p, false);
    case "pharmacy": return pharmacy(ctx, p, false);
    case "square": return square(ctx, false);
    case "monument": return monument(ctx, false);
    case "fountain": return fountain(ctx, false);
    case "bus": return bus(ctx);
    case "kiosk": return kiosk(ctx, p, false);
    case "bench": return bench(ctx);
    case "lamp": return lamp(ctx);
  }
}
export function collider(ctx) {
  const p = ctx.params ?? {};
  switch (p.kind) {
    case "block": return block(ctx, p, true);
    case "pharmacy": return pharmacy(ctx, p, true);
    case "square": return square(ctx, true);
    case "monument": return monument(ctx, true);
    case "fountain": return fountain(ctx, true);
    case "kiosk": return kiosk(ctx, p, true);
    case "bus": return [{ kind: "box", width: 2.5, height: 2.6, depth: 10.5, center: [0, 1.3, 0] }];
    case "bench": return [{ kind: "box", width: 2.0, height: 0.46, depth: 0.5, center: [0, 0.23, 0.02] }];
    case "lamp": return [{ kind: "cylinder", radiusTop: 0.15, radiusBottom: 0.15, height: 7, center: [0, 3.5, 0] }];
  }
  return null;
}
