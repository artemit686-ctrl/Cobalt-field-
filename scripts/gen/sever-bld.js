// СЕВЕР-9 buildings (CONFLICT ZONE raid): one script, params.kind picks the piece; every one a body walks into.
// block : a Soviet polar-station block, params { w, d, floors, tint, doors: [[side, offset]], roof: flat|gable,
//         room: bunks|mess|lab|office|store|pump, band (last floor glazed all round: a control tower cab), chimney }.
//         Painted metal siding over a concrete skirt, green-dado interiors, plank floors, a stair to floor 2 along the
//         back wall (+Z) of the left room, partitions with doorways, drifts and frost outside. Floor top y 0.15.
// hangar: a quonset hangar, 22 m span × 30 m, front (−Z) gate 10 × 6.4 m, back mezzanine on a stair.
// Every solid a body meets is emitted again in collider(); openings stay open in both.
import { box, cylZ, cylY } from "./shapes.js";
const SIDING = "cdn/texture-faded-red-painted-metal-siding.png", CONC = "cdn/texture-weathered-concrete-wall.png",
  PLANK = "cdn/texture-weathered-wood-planks.png", RUST = "cdn/texture-rusted-metal-sheet.png";
const h01 = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const FH = 3.3, T = 0.25, F0 = 0.15;
function hex(ctx, c) {
  const q = (a, b, d, e) => ctx.quad(...a, ...b, ...d, ...e);
  q(c(0, 1, 0), c(0, 1, 1), c(1, 1, 1), c(1, 1, 0)); q(c(0, 0, 0), c(1, 0, 0), c(1, 0, 1), c(0, 0, 1));
  q(c(1, 0, 0), c(1, 1, 0), c(1, 1, 1), c(1, 0, 1)); q(c(0, 0, 0), c(0, 0, 1), c(0, 1, 1), c(0, 1, 0));
  q(c(0, 0, 1), c(1, 0, 1), c(1, 1, 1), c(0, 1, 1)); q(c(0, 0, 0), c(0, 1, 0), c(1, 1, 0), c(1, 0, 0));
}
// a wall along axis ("x": runs x at z = c; "z": runs z at x = c) from a0..a1, y0..y1, holes {a0,a1,y0,y1}; inner = sign
// of the room side; dado(ctx) paints the inside lower band of each piece
function wall(ctx, axis, c, a0, a1, y0, y1, opens, t, inner, dado) {
  const e = [...new Set([a0, a1, ...opens.flatMap((o) => [o.a0, o.a1]).filter((v) => v > a0 && v < a1)])].sort((p, q) => p - q);
  for (let i = 0; i < e.length - 1; i++) {
    const s0 = e[i], s1 = e[i + 1]; if (s1 - s0 < 0.01) continue;
    const mid = (s0 + s1) / 2, holes = opens.filter((o) => o.a0 < mid && o.a1 > mid).sort((p, q) => p.y0 - q.y0);
    const seg = (ya, yb) => {
      if (yb - ya < 0.01) return;
      axis === "x" ? box(ctx, s0, ya, c - t / 2, s1, yb, c + t / 2) : box(ctx, c - t / 2, ya, s0, c + t / 2, yb, s1);
      if (dado && ya < y0 + 1.5) { const top = Math.min(yb, y0 + 1.45), d = c + inner * (t / 2 + 0.012); dado(axis, d, s0, s1, Math.max(ya, y0 + F0), top); }
    };
    let y = y0; for (const o of holes) { seg(y, Math.max(y, o.y0)); y = Math.max(y, o.y1); } seg(y, y1);
  }
}
function panel(ctx, axis, d, s0, s1, ya, yb, inner) { // a flat quad on a wall face, seen from the room side
  if (axis === "x") inner < 0 ? ctx.quad(s0, ya, d, s0, yb, d, s1, yb, d, s1, ya, d) : ctx.quad(s0, ya, d, s1, ya, d, s1, yb, d, s0, yb, d);
  else inner > 0 ? ctx.quad(d, ya, s0, d, yb, s0, d, yb, s1, d, ya, s1) : ctx.quad(d, ya, s0, d, ya, s1, d, yb, s1, d, yb, s0);
}
function block(ctx, p, solid) {
  const w = p.w ?? 12, d = p.d ?? 8, F = p.floors ?? 1, W = w / 2, D = d / 2, top = F * FH;
  const fine = !solid && ctx.lod <= 1, mid = !solid && ctx.lod <= 2, low = ctx.quality === "low";
  const tex = (t) => { if (!solid) ctx.albedo(t && ctx.lod <= 2 && !low ? t : null); };
  const col = (c) => { if (!solid) ctx.color(c); };
  const tint = p.tint ?? "oklch(0.86 0.06 40)";
  if (!solid && ctx.lod >= 4) { // far: the hull and its roof
    tex(null); col(tint); box(ctx, -W, 0, -D, W, top, D); col("oklch(0.93 0.01 240)"); box(ctx, -W - 0.2, top, -D - 0.2, W + 0.2, top + 0.4, D + 0.2); return;
  }
  // which openings sit on which wall: doors on floor 0, windows every ~3.2 m, the band floor glazed nearly whole
  const doors = (p.doors ?? [["f", 0]]).map(([side, at]) => ({ side, at }));
  const runs = { f: ["x", -D, -W, W, 1], b: ["x", D, -W, W, -1], l: ["z", -W, -D, D, 1], r: ["z", W, -D, D, -1] };
  const opensOf = (side, f) => {
    const [, , a0, a1] = runs[side], L = a1 - a0, o = [], y = f * FH;
    const ds = f === 0 ? doors.filter((q) => q.side === side) : [];
    for (const q of ds) o.push({ a0: q.at - 0.65, a1: q.at + 0.65, y0: y - 1, y1: y + F0 + 2.3, door: true });
    if (p.band && f === F - 1) { for (let a = a0 + 0.8; a < a1 - 0.8; a += 1.9) o.push({ a0: a, a1: Math.min(a + 1.7, a1 - 0.8), y0: y + 0.95, y1: y + 2.75, win: true, band: true }); return o; }
    const n = Math.max(1, Math.floor((L - 1.6) / 3.2));
    for (let i = 0; i < n; i++) { const c = a0 + (i + 0.5) * (L / n); if (ds.some((q) => Math.abs(q.at - c) < 1.6)) continue; o.push({ a0: c - 0.7, a1: c + 0.7, y0: y + 1.05, y1: y + 2.45, win: true }); }
    return o;
  };
  const dado = solid || !mid ? null : (axis, dd, s0, s1, ya, yb, inner) => {};
  // floor slabs, plinth skirt
  tex(CONC); col("oklch(0.72 0.01 240)");
  box(ctx, -W, 0, -D, W, F0, D);
  if (mid) { for (const side of ["f", "b", "l", "r"]) { const [ax, c, a0, a1, s] = runs[side], o = -s * (T / 2 + 0.06); wall(ctx, ax, c + o, a0 - 0.06 * (ax === "x" ? 1 : 0), a1 + 0.06 * (ax === "x" ? 1 : 0), -0.3, 0.55, opensOf(side, 0).filter((q) => q.door), 0.12, 0, null); } }
  // stair: along the back wall of the left room, rising toward +x
  const run = 4.86, sx = -W + T + 1.0, sz0 = D - T / 2 - 1.3, sz1 = D - T / 2;
  const hole = { x0: sx + 1.2, x1: sx + run + 0.05, z0: sz0 - 0.05, z1: sz1 };
  for (let f = 1; f < F; f++) { // the upper slab around the stair hole
    const y0 = f * FH - 0.22, y1 = f * FH;
    box(ctx, -W, y0, -D, W, y1, hole.z0); box(ctx, -W, y0, hole.z0, hole.x0, y1, D); box(ctx, hole.x1, y0, hole.z0, W, y1, D);
  }
  // outer walls, floor by floor
  for (let f = 0; f < F; f++) {
    const y0 = f * FH, y1 = (f + 1) * FH + (f === F - 1 && p.roof !== "gable" ? 0.7 : 0);
    for (const side of ["f", "b", "l", "r"]) {
      const [ax, c, a0, a1, s] = runs[side], ext = ax === "x" ? T / 2 : 0;
      tex(SIDING); col(tint);
      wall(ctx, ax, c, a0 - ext, a1 + ext, y0, y1, opensOf(side, f), T, s, mid ? (axis, dd, s0, s1, ya, yb) => { tex(null); col("oklch(0.5 0.05 165)"); panel(ctx, axis, dd, s0, s1, ya, yb, s); tex(SIDING); col(tint); } : null);
    }
  }
  // partitions: thirds on a long block, halves on a short one, a doorway in each near the front
  const parts = w >= 18 ? [-W / 3, W / 3] : w >= 10 ? [p.stairPart ?? 0.5] : [];
  for (let f = 0; f < F; f++) for (const px of parts) {
    if (px > hole.x0 - 0.3 && px < hole.x1 + 0.3 && f > 0) continue;
    tex(CONC); col("oklch(0.86 0.02 150)");
    wall(ctx, "z", px, -D + T / 2, D - T / 2, f * FH + F0, (f + 1) * FH - 0.22, [{ a0: -D + 1.0, a1: -D + 2.3, y0: f * FH, y1: f * FH + 2.4 }], 0.15, 1, null);
  }
  // roof
  tex(CONC); col("oklch(0.6 0.01 240)");
  box(ctx, -W, top - 0.22, -D, W, top, D);
  if (p.roof === "gable" && !solid) {
    const rh = Math.min(3, D * 0.55), e = 0.5; tex(RUST); col("oklch(0.75 0.03 60)");
    ctx.quad(-W - e, top, -D - e, -W - e, top + rh, 0, W + e, top + rh, 0, W + e, top, -D - e);
    ctx.quad(-W - e, top, D + e, W + e, top, D + e, W + e, top + rh, 0, -W - e, top + rh, 0);
    ctx.quad(-W - e, top - 0.05, -D - e, W + e, top - 0.05, -D - e, W + e, top + rh - 0.05, 0, -W - e, top + rh - 0.05, 0);
    ctx.quad(-W - e, top - 0.05, D + e, -W - e, top + rh - 0.05, 0, W + e, top + rh - 0.05, 0, W + e, top - 0.05, D + e);
    tex(SIDING); col(tint); for (const x of [-W, W]) { ctx.tri(x, top, -D, x, top + rh, 0, x, top, D); ctx.tri(x, top, D, x, top + rh, 0, x, top, -D); }
    tex(null); col("oklch(0.95 0.01 240)"); // snow lying on the pitch
    ctx.quad(-W - e, top + 0.06, -D - e + 0.3, -W - e, top + rh + 0.06, -0.2, W + e, top + rh + 0.06, -0.2, W + e, top + 0.06, -D - e + 0.3);
    ctx.quad(-W - e, top + 0.06, D + e - 0.3, W + e, top + 0.06, D + e - 0.3, W + e, top + rh + 0.06, 0.2, -W - e, top + rh + 0.06, 0.2);
  } else if (!solid) {
    tex(null); col("oklch(0.95 0.01 240)"); box(ctx, -W + T, top, -D + T, W - T, top + 0.18, D - T); // snow on the flat roof
    if (mid) { col("oklch(0.5 0.01 60)"); box(ctx, -W - 0.06, top + 0.7, -D - 0.06, W + 0.06, top + 0.8, D + 0.06); } // parapet cap
  }
  // stair: steps drawn, a ramp to stand on; a rail along the hole upstairs
  if (F > 1) {
    const n = 18, rise = (FH - F0) / n, tr = run / n;
    if (solid) {
      hex(ctx, (i, j, k) => [sx + i * run, j ? F0 + i * (FH - F0) + 0.02 : 0, k ? sz1 : sz0]);
      box(ctx, hole.x0, FH, hole.z0 - 0.05, hole.x1, FH + 1.0, hole.z0);
    } else {
      tex(CONC); col("oklch(0.68 0.01 240)");
      for (let i = 0; i < n; i++) box(ctx, sx + i * tr, i * rise, sz0, sx + (i + 1) * tr, F0 + (i + 1) * rise, sz1);
      tex(null); col("oklch(0.32 0.03 30)"); ctx.metalness(0.6);
      for (let x = hole.x0; x <= hole.x1; x += 0.9) box(ctx, x, FH, hole.z0 - 0.05, x + 0.04, FH + 1.0, hole.z0 - 0.01);
      box(ctx, hole.x0, FH + 0.95, hole.z0 - 0.06, hole.x1, FH + 1.0, hole.z0); ctx.metalness(null);
    }
  }
  room(ctx, p, W, D, F, solid, fine, hole);
  if (solid) return;
  // ---- exterior dressing ----
  for (let f = 0; f < F; f++) for (const side of ["f", "b", "l", "r"]) {
    const [ax, c, , , s] = runs[side], out = -s;
    for (const o of opensOf(side, f)) {
      const B = (a0, y0, a1, y1, d0, d1) => ax === "x" ? box(ctx, a0, y0, Math.min(c + d0, c + d1), a1, y1, Math.max(c + d0, c + d1)) : box(ctx, Math.min(c + d0, c + d1), y0, a0, Math.max(c + d0, c + d1), y1, a1);
      const k = (o.a0 * 13 + f * 7 + c * 3) | 0, fr = 0.07;
      tex(null); col("oklch(0.88 0.01 240)"); ctx.roughness(0.6);
      if (o.door) { // door frame, threshold step, awning with snow, the leaf hanging ajar
        const y1 = o.y1; B(o.a0 - fr, F0, o.a0, y1 + fr, -0.16, 0.16); B(o.a1, F0, o.a1 + fr, y1 + fr, -0.16, 0.16); B(o.a0 - fr, y1, o.a1 + fr, y1 + fr, -0.16, 0.16);
        tex(CONC); col("oklch(0.7 0.01 240)"); B(o.a0 - 0.4, 0, o.a1 + 0.4, F0, out * 0.13, out * 1.1);
        tex(RUST); col("oklch(0.8 0.04 50)"); B(o.a0 - 0.6, y1 + 0.35, o.a1 + 0.6, y1 + 0.42, out * 0.13, out * 1.3);
        tex(null); col("oklch(0.96 0.01 240)"); B(o.a0 - 0.6, y1 + 0.42, o.a1 + 0.6, y1 + 0.56, out * 0.13, out * 1.25);
        if (mid) { col("oklch(0.45 0.06 35)"); ctx.metalness(0.5); const hx = o.a1 - 0.02, L = 1.25, ang = 1.15 + h01(k) * 0.5; // a heavy insulated door, swung out
          const ex = hx - Math.cos(ang) * L, ez = out * Math.sin(ang) * L;
          if (ax === "x") hex(ctx, (i, j, kk) => [i ? ex : hx, j ? y1 - 0.05 : F0 + 0.03, c + out * 0.14 + (i ? ez : 0) + (kk ? 0.07 : 0)]);
          else hex(ctx, (i, j, kk) => [c + out * 0.14 + (i ? ez : 0) + (kk ? 0.07 : 0), j ? y1 - 0.05 : F0 + 0.03, i ? ex : hx]);
          ctx.metalness(null); }
        continue;
      }
      // window: frame, mullion, sill; glass left in some, boards nailed over others, frost on the pane, rust tears below
      B(o.a0, o.y0, o.a1, o.y0 + fr, -0.06, 0.06); B(o.a0, o.y1 - fr, o.a1, o.y1, -0.06, 0.06); B(o.a0, o.y0, o.a0 + fr, o.y1, -0.06, 0.06); B(o.a1 - fr, o.y0, o.a1, o.y1, -0.06, 0.06);
      if (!o.band) B((o.a0 + o.a1) / 2 - 0.03, o.y0, (o.a0 + o.a1) / 2 + 0.03, o.y1, -0.05, 0.05);
      col("oklch(0.55 0.01 240)"); B(o.a0 - 0.1, o.y0 - 0.07, o.a1 + 0.1, o.y0, 0, out * 0.24);
      col("oklch(0.97 0.01 240)"); B(o.a0 - 0.1, o.y0, o.a1 + 0.1, o.y0 + 0.07, out * 0.05, out * 0.24); // snow on the sill
      const r = h01(k * 3.7);
      if (r < 0.28 && mid && !o.band) { tex(PLANK); col("oklch(0.8 0.03 70)"); for (let b = 0; b < 3; b++) { const yy = o.y0 + 0.25 + b * 0.42; B(o.a0 - 0.12, yy, o.a1 + 0.12, yy + 0.18, out * 0.13, out * 0.16); } tex(null); }
      else if (r < 0.75 || o.band) { ctx.roughness(0.1); col(o.band ? "oklch(0.72 0.03 220 / 0.35)" : "oklch(0.86 0.02 230 / 0.55)"); const dd = c + out * 0.02;
        if (ax === "x") ctx.quad(o.a0 + fr, o.y0 + fr, dd, o.a1 - fr, o.y0 + fr, dd, o.a1 - fr, o.y1 - fr, dd, o.a0 + fr, o.y1 - fr, dd); else ctx.quad(dd, o.y0 + fr, o.a0 + fr, dd, o.y1 - fr, o.a0 + fr, dd, o.y1 - fr, o.a1 - fr, dd, o.y0 + fr, o.a1 - fr); }
      if (fine && h01(k * 5.1) > 0.4) { ctx.roughness(0.9); col("oklch(0.4 0.06 45 / 0.55)"); const dd = c + out * (T / 2 + 0.008), m = (o.a0 + o.a1) / 2, L = 0.6 + h01(k) * 0.9;
        if (ax === "x") (out < 0 ? ctx.quad(m - 0.25, o.y0 - 0.08, dd, m - 0.08, o.y0 - L, dd, m + 0.08, o.y0 - L, dd, m + 0.25, o.y0 - 0.08, dd) : ctx.quad(m - 0.25, o.y0 - 0.08, dd, m + 0.25, o.y0 - 0.08, dd, m + 0.08, o.y0 - L, dd, m - 0.08, o.y0 - L, dd));
        else (out > 0 ? ctx.quad(dd, o.y0 - 0.08, m - 0.25, dd, o.y0 - L, m - 0.08, dd, o.y0 - L, m + 0.08, dd, o.y0 - 0.08, m + 0.25) : ctx.quad(dd, o.y0 - 0.08, m - 0.25, dd, o.y0 - 0.08, m + 0.25, dd, o.y0 - L, m + 0.08, dd, o.y0 - L, m - 0.08)); }
      ctx.roughness(null);
    }
  }
  tex(null);
  if (mid) { // corner posts and floor bands in faded white, downpipes, frost on the lower siding
    col("oklch(0.86 0.01 240)");
    for (const [x, z] of [[-W, -D], [W, -D], [-W, D], [W, D]]) box(ctx, x - 0.18, 0.5, z - 0.18, x + 0.18, top + 0.75, z + 0.18);
    for (let f = 1; f <= F; f++) { const y = f * FH - 0.25; box(ctx, -W - 0.17, y, -D - 0.17, W + 0.17, y + 0.2, -D + 0.05); box(ctx, -W - 0.17, y, D - 0.05, W + 0.17, y + 0.2, D + 0.17); box(ctx, -W - 0.17, y, -D, -W + 0.05, y + 0.2, D); box(ctx, W - 0.05, y, -D, W + 0.17, y + 0.2, D); }
    col("oklch(0.4 0.02 40)"); ctx.metalness(0.6);
    for (const [x, z] of [[-W + 0.5, -D - 0.3], [W - 0.5, D + 0.3]]) { cylY(ctx, x, z, 0.08, 0.2, top + 0.5, 8); }
    ctx.metalness(null);
    col("oklch(0.97 0.01 230 / 0.45)"); // rime on the siding, thickest at the ground
    const o = T / 2 + 0.015;
    ctx.quad(-W, 0.5, -D - o, -W, 1.6, -D - o, W, 1.6, -D - o, W, 0.5, -D - o); ctx.quad(-W, 0.5, D + o, W, 0.5, D + o, W, 1.6, D + o, -W, 1.6, D + o);
  }
  // snow drifts against the walls, broken at doors
  col("oklch(0.96 0.01 240)"); ctx.smooth();
  for (const side of ["f", "b", "l", "r"]) {
    const [ax, c, a0, a1, s] = runs[side], out = -s, ds = doors.filter((q) => q.side === side);
    let a = a0; const cuts = [...ds.map((q) => [q.at - 1.3, q.at + 1.3]), [a1, a1]].sort((x, y) => x[0] - y[0]);
    for (const [c0, c1] of cuts) { const b = Math.min(c0, a1); if (b - a > 1) { const k = (a * 7 + c) | 0, hh = 0.5 + h01(k) * 0.6, reach = 1.4 + h01(k + 1) * 1.4;
      if (ax === "x") hex(ctx, (i, j, kk) => [i ? b - 0.3 : a + 0.3, j && !kk ? hh : 0.02 + (j ? 0.04 : 0), c + out * (T / 2 + (kk ? reach : 0))]);
      else hex(ctx, (i, j, kk) => [c + out * (T / 2 + (kk ? reach : 0)), j && !kk ? hh : 0.02 + (j ? 0.04 : 0), i ? b - 0.3 : a + 0.3]); }
      a = Math.max(a, c1); }
  }
  ctx.flat();
  if (p.chimney) { tex(CONC); col("oklch(0.6 0.02 40)"); box(ctx, W - 2, top, D - 2, W - 0.9, top + 3.2, D - 0.9); tex(null); col("oklch(0.2 0.01 40)"); box(ctx, W - 1.9, top + 3.2, D - 1.9, W - 1.0, top + 3.25, D - 1.0); }
  if (mid) { col("oklch(0.55 0.02 240)"); ctx.metalness(0.5); box(ctx, W - 3.2, top, -D + 1.2, W - 1.8, top + 0.9, -D + 2.4); cylY(ctx, -W + 2, D - 2, 0.25, top, top + 1.2, 8); // a vent hood, a flue
    if (p.band) { cylY(ctx, 0, 0, 0.06, top, top + 6, 6); box(ctx, -0.8, top + 4.5, -0.03, 0.8, top + 4.55, 0.03); box(ctx, -0.6, top + 5.4, -0.03, 0.6, top + 5.45, 0.03); }
    ctx.metalness(null); }
}
// what's inside: per params.room, ground floor (and floor 2 when there is one); colliders where a body would bump
function room(ctx, p, W, D, F, solid, fine, hole) {
  if (!solid && !fine) return;
  const col = (c) => { if (!solid) ctx.color(c); }, met = (v) => { if (!solid) ctx.metalness(v); };
  if (!solid) ctx.albedo(null);
  const kind = p.room ?? "office";
  for (let f = 0; f < F; f++) {
    const y = f * FH + F0, k = kind === "bunks" || f > 0 && kind !== "lab" ? "bunks" : kind;
    if (k === "bunks") { // iron double bunks along the back wall of each room, a locker row by the front
      col("oklch(0.4 0.03 160)"); met(0.5);
      for (let x = -W + 1.2; x < W - 1.5; x += 3.0) { if (f > 0 && x > hole.x0 - 1 && x < hole.x1) continue; if (f === 0 && x < hole.x1 && x > hole.x0 - 2.8 && F > 1) continue;
        const z0 = D - T - 2.0, z1 = D - T - 0.1;
        if (solid) { box(ctx, x, y, z0, x + 0.9, y + 1.7, z1); continue; }
        for (const [a, b] of [[x, z0], [x + 0.85, z0], [x, z1 - 0.05], [x + 0.85, z1 - 0.05]]) box(ctx, a, y, b, a + 0.05, y + 1.7, b + 0.05);
        for (const yy of [y + 0.4, y + 1.3]) { col("oklch(0.4 0.03 160)"); box(ctx, x, yy, z0, x + 0.9, yy + 0.05, z1); col("oklch(0.62 0.03 90)"); box(ctx, x + 0.04, yy + 0.05, z0 + 0.04, x + 0.86, yy + 0.17, z1 - 0.04); col("oklch(0.4 0.03 160)"); }
      }
      met(null);
    } else if (k === "mess") { // long tables and benches, a serving counter, a stove
      for (let x = -W + 2.5; x < W - 3; x += 3.5) for (const z of [-1.4, 1.4]) {
        col("oklch(0.55 0.05 60)"); box(ctx, x, y + 0.72, z - 0.4, x + 2.4, y + 0.77, z + 0.4);
        if (!solid) { col("oklch(0.3 0.01 240)"); box(ctx, x + 0.1, y, z - 0.3, x + 0.16, y + 0.72, z + 0.3); box(ctx, x + 2.24, y, z - 0.3, x + 2.3, y + 0.72, z + 0.3); col("oklch(0.5 0.05 60)"); box(ctx, x, y + 0.42, z - 0.75, x + 2.4, y + 0.46, z - 0.55); box(ctx, x, y + 0.42, z + 0.55, x + 2.4, y + 0.46, z + 0.75); }
        else box(ctx, x, y, z - 0.4, x + 2.4, y + 0.77, z + 0.4);
      }
      col("oklch(0.75 0.01 240)"); met(0.6); box(ctx, W - 2.6, y, -D + 1.2, W - 2.0, y + 1.0, D - 1.2); col("oklch(0.25 0.01 240)"); box(ctx, W - 1.6, y, D - 2.4, W - T - 0.1, y + 0.9, D - T - 0.1); met(null);
    } else if (k === "lab" || k === "office") { // desks with instrument racks, a map board
      for (let x = -W + 1.4; x < W - 2; x += 3.2) { if (f === 0 && F > 1 && x > hole.x0 - 2 && x < hole.x1) continue;
        col("oklch(0.5 0.04 70)"); box(ctx, x, y + 0.74, -D + T + 0.2, x + 1.6, y + 0.79, -D + T + 0.95);
        if (solid) box(ctx, x, y, -D + T + 0.2, x + 1.6, y + 0.79, -D + T + 0.95);
        else { col("oklch(0.35 0.02 240)"); met(0.5); box(ctx, x + 0.05, y, -D + T + 0.25, x + 0.45, y + 0.74, -D + T + 0.9); if (k === "lab") { col("oklch(0.42 0.02 200)"); box(ctx, x + 0.2, y + 0.79, -D + T + 0.3, x + 1.2, y + 1.3, -D + T + 0.75); col("oklch(0.2 0.02 160)"); box(ctx, x + 0.3, y + 0.95, -D + T + 0.29, x + 0.7, y + 1.2, -D + T + 0.3); } met(null); }
      }
    } else if (k === "store" || k === "pump") { // shelving racks or a pump on its plinth with its valves
      if (k === "pump") { col("oklch(0.45 0.08 145)"); met(0.6); box(ctx, -1.2, y, -0.6, 1.2, y + 1.1, 0.6); if (!solid) { cylZ(ctx, 0, y + 0.8, 0.35, -2.2, 2.2, 10); col("oklch(0.55 0.15 30)"); cylY(ctx, 1.6, 0, 0.2, y, y + 1.4, 8); } met(null); }
      for (let x = -W + 1.0; x < W - 1.5; x += 3.0) { if (f === 0 && F > 1 && x > hole.x0 - 2.4 && x < hole.x1) continue; if (k === "pump" && Math.abs(x + 0.5) < 2.6) continue;
        col("oklch(0.42 0.03 140)"); met(0.5); const z1 = D - T - 0.1, z0 = z1 - 0.6;
        if (solid) box(ctx, x, y, z0, x + 2, y + 2.0, z1);
        else { for (const a of [x, x + 1.95]) for (const b of [z0, z1 - 0.05]) box(ctx, a, y, b, a + 0.05, y + 2.0, b + 0.05); for (const yy of [0.3, 0.95, 1.6]) { box(ctx, x, y + yy, z0, x + 2, y + yy + 0.04, z1); col(h01(x * 3 + yy * 7) > 0.5 ? "oklch(0.55 0.06 70)" : "oklch(0.4 0.05 110)"); box(ctx, x + 0.2, y + yy + 0.04, z0 + 0.08, x + 0.2 + 0.5 + h01(x + yy) * 0.9, y + yy + 0.4, z1 - 0.1); col("oklch(0.42 0.03 140)"); } }
        met(null);
      }
    }
  }
  if (!solid) { ctx.albedo(null); ctx.color(null); }
}
// ---- hangar: a quonset shell, front gate, back mezzanine on a stair ----
const HR = 11, HL = 30, HSEG = 14;
function hangar(ctx, solid) {
  const low = ctx.quality === "low", mid = !solid && ctx.lod <= 2;
  const tex = (t) => { if (!solid) ctx.albedo(t && ctx.lod <= 2 && !low ? t : null); }, col = (c) => { if (!solid) ctx.color(c); };
  const Z0 = -HL / 2, Z1 = HL / 2, t = 0.2;
  tex(CONC); col("oklch(0.7 0.01 240)"); box(ctx, -HR, 0, Z0, HR, F0, Z1);
  // the shell: arched corrugated ribs
  tex(RUST); col("oklch(0.82 0.035 55)");
  for (let i = 0; i < HSEG; i++) {
    const a = Math.PI * i / HSEG, b = Math.PI * (i + 1) / HSEG;
    hex(ctx, (u, v, w) => { const ang = u ? b : a, r = HR + (v ? t : 0); return [Math.cos(ang) * r, Math.sin(ang) * r * 0.85, w ? Z1 : Z0]; });
  }
  // end walls as vertical strips under the arch; the front leaves the gate and a man-door open
  const strip = (z, gate) => { for (let x = -HR; x < HR - 0.01; x += 1.0) { const xm = x + 0.5, hh = Math.sqrt(Math.max(0, HR * HR - xm * xm)) * 0.85;
    if (gate && Math.abs(xm) < 5) { box(ctx, x, 6.4, z - t / 2, x + 1, hh, z + t / 2); continue; }
    if (gate && xm > 7 && xm < 8.2) { box(ctx, x, 2.45, z - t / 2, x + 1, hh, z + t / 2); continue; }
    box(ctx, x, 0, z - t / 2, x + 1, hh, z + t / 2); } };
  tex(SIDING); col("oklch(0.84 0.05 45)"); strip(Z0, true); strip(Z1, false);
  // mezzanine along the back on steel posts, a stair up its left end, a rail along its edge
  const my = 3.3, mz = Z1 - 5;
  tex(CONC); col("oklch(0.6 0.01 240)"); box(ctx, -8, my - 0.2, mz, 8, my, Z1 - t / 2);
  col("oklch(0.35 0.03 40)"); if (!solid) { ctx.metalness(0.6); for (const x of [-7.8, -2.6, 2.6, 7.6]) box(ctx, x, F0, mz, x + 0.2, my - 0.2, mz + 0.2); ctx.metalness(null); }
  box(ctx, -8, my, mz, 8, my + 1.0, mz + 0.06);
  const n = 18, run = 4.9;
  if (solid) hex(ctx, (i, j, k) => [-8 + i * 0.0 - 1.2 * k + 0, j ? F0 + i * (my - F0) + 0.02 : 0, mz - run + i * run]).valueOf;
  if (solid) hex(ctx, (i, j, k) => [k ? -8.0 : -9.3, j ? F0 + i * (my - F0) + 0.02 : 0, mz - run + i * run]);
  else { tex(CONC); col("oklch(0.6 0.01 240)"); for (let i = 0; i < n; i++) box(ctx, -9.3, i * (my - F0) / n, mz - run + i * run / n, -8.0, F0 + (i + 1) * (my - F0) / n, mz - run + (i + 1) * run / n); }
  if (solid) return;
  tex(null);
  // the gate leaves, slid half open, ribs inside, a work bench and drums, frost rime
  col("oklch(0.52 0.07 40)"); ctx.metalness(0.5); box(ctx, -8.8, F0, Z0 - 0.5, -3.6, 6.3, Z0 - 0.35); box(ctx, 5.0, F0, Z0 - 0.5, 9.4, 6.3, Z0 - 0.35);
  col("oklch(0.3 0.02 40)"); box(ctx, -9, 6.3, Z0 - 0.55, 9.6, 6.5, Z0 - 0.3);
  if (mid) { col("oklch(0.32 0.02 40)"); for (let z = Z0 + 3; z < Z1; z += 4) for (let i = 0; i < HSEG; i++) { const a = Math.PI * i / HSEG, b = Math.PI * (i + 1) / HSEG; hex(ctx, (u, v, w) => { const ang = u ? b : a, r = HR - (v ? 0.25 : 0.02); return [Math.cos(ang) * r, Math.sin(ang) * r * 0.85, z + (w ? 0.15 : 0)]; }); }
    col("oklch(0.45 0.04 60)"); box(ctx, 7, F0, -6, 8.8, F0 + 0.9, 2); col("oklch(0.5 0.12 35)"); for (const [x, z] of [[8, 4], [8.6, 5], [7.4, 5.2]]) cylY(ctx, x, z, 0.3, F0, F0 + 0.9, 10); }
  ctx.metalness(null);
  col("oklch(0.97 0.01 230)"); ctx.smooth(); for (let i = 0; i < HSEG / 2 - 1; i++) { const a = Math.PI * i / HSEG, b = Math.PI * (i + 1) / HSEG; for (const s of [1, -1]) hex(ctx, (u, v, w) => { const ang = u ? b : a, r = HR + 0.22 + (v ? 0.18 : 0); return [s * Math.cos(ang + (Math.PI / 2 - ang) * 0.0) * r, Math.sin(ang) * r * 0.85, w ? Z1 + 0.1 : Z0 - 0.1]; }); }
  ctx.flat();
}
export function geometry(ctx) {
  const p = ctx.params ?? {};
  if (p.kind === "hangar") return hangar(ctx, false);
  return block(ctx, p, false);
}
export function collider(ctx) {
  const p = ctx.params ?? {};
  if (p.kind === "hangar") { hangar(ctx, true); return; }
  block(ctx, p, true);
}
