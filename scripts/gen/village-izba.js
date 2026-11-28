// A Russian izba: notched log walls on a low plank floor, a door front (−z, the street) and back,
// carved white window frames with peaked tops and open shutters, a gabled plank or tin roof, a whitewashed stove inside.
// params: w (x), d (z), h (eaves), roof "plank" | "tin", state "whole" | "burnt" | "collapsed", hue (shutter colour)
import { box, cylZ } from "./shapes.js";
import { tex, wall, wallBoxes, cylX } from "./village-kit.js";
const P = (ctx) => { const p = ctx.params ?? {}; return { w: p.w ?? 6, d: p.d ?? 5.4, h: p.h ?? 2.6, roof: p.roof ?? "plank", st: p.state ?? "whole", hue: p.hue ?? 230 }; };
const F = 0.18; // floor top
function layout(w, d) {
  const hw = w / 2, hd = d / 2;
  const door = { a0: -0.6, a1: 0.6, y0: F - 0.1, y1: F + 2.15 };
  const back = { a0: hw - 2.0, a1: hw - 0.9, y0: F - 0.1, y1: F + 2.1 };
  const win = (a) => ({ a0: a - 0.42, a1: a + 0.42, y0: F + 0.95, y1: F + 1.75, win: true });
  return {
    front: [door, win(-hw + 1.15), win(hw - 1.15)],
    backW: [back, win(-hw + 1.4)],
    side: [win(-hd * 0.35), win(hd * 0.4)],
    sideE: [win(0)],
  };
}
export function geometry(ctx) {
  const { w, d, h, roof, st, hue } = P(ctx), hw = w / 2, hd = d / 2, L = layout(w, d), fine = ctx.lod <= 2, logs = ctx.lod <= 2;
  const burnt = st === "burnt", coll = st === "collapsed";
  ctx.roughness(0.95);
  // footing of field stones and the floor
  tex(ctx, null); ctx.color("oklch(0.5 0.015 70)");
  box(ctx, -hw - 0.2, -0.4, -hd - 0.2, hw + 0.2, 0.06, hd + 0.2);
  tex(ctx, burnt ? "burnt" : "plank"); ctx.color(burnt ? "oklch(0.35 0.01 60)" : "oklch(0.92 0.03 70)");
  box(ctx, -hw + 0.1, 0.06, -hd + 0.1, hw - 0.1, F, hd - 0.1);
  // the four log walls
  tex(ctx, burnt ? "burnt" : "log");
  ctx.color(burnt ? "oklch(0.4 0.01 50)" : "oklch(0.95 0.03 70)");
  const jagB = burnt ? (a) => 0.6 + (Math.sin(a * 2.3 + 1) * 0.5 + 0.5) * 1.3 : null;
  const jagC = coll ? (a) => Math.max(0, (a - (hw - 3)) * 0.75) : null;
  const o = { logs, ext: logs ? 0.25 : 0 };
  wall(ctx, "x", -hd, -hw, hw, F, h, L.front, { ...o, jag: jagB });
  wall(ctx, "x", hd, -hw, hw, F, h, L.backW, { ...o, jag: jagB ?? jagC });
  wall(ctx, "z", -hw, -hd, hd, F, h, L.side, { ...o, jag: jagB });
  wall(ctx, "z", hw, -hd, hd, F, h, L.sideE, { ...o, jag: jagB ?? (coll ? (a) => Math.max(0, (a + 0.5) * 0.9) : null) });
  // carved window frames (nalichniki) with a peaked crown, sill and open shutters
  if (fine && !burnt) {
    tex(ctx, "trim"); 
    const frame = (axis, c, s, a, ww) => {
      const y0 = F + 0.95, y1 = F + 1.75, t = 0.05, out = s * 0.17;
      const B = (a0, y_0, a1, y_1, dd0, dd1) => axis === "x" ? box(ctx, a0, y_0, c + dd0, a1, y_1, c + dd1) : box(ctx, c + dd0, y_0, a0, c + dd1, y_1, a1);
      const d0 = s > 0 ? out : out - t, d1 = s > 0 ? out + t : out;
      ctx.color("oklch(0.96 0.01 90)");
      B(a - ww / 2 - 0.12, y0 - 0.12, a - ww / 2, y1 + 0.1, d0, d1); B(a + ww / 2, y0 - 0.12, a + ww / 2 + 0.12, y1 + 0.1, d0, d1);
      B(a - ww / 2 - 0.2, y0 - 0.2, a + ww / 2 + 0.2, y0 - 0.08, d0 - s * 0.05, d1); // sill
      B(a - ww / 2 - 0.18, y1 + 0.1, a + ww / 2 + 0.18, y1 + 0.24, d0, d1);
      // the crown: stepped peak like a kokoshnik
      for (let k = 0; k < 4; k++) { const hwk = ww / 2 + 0.1 - k * 0.14; B(a - hwk, y1 + 0.24 + k * 0.07, a + hwk, y1 + 0.31 + k * 0.07, d0, d1); }
      // shutters swung open against the logs
      ctx.color(`oklch(0.62 0.09 ${hue})`);
      B(a - ww / 2 - 0.12 - ww / 2, y0, a - ww / 2 - 0.13, y1, d0, d1); B(a + ww / 2 + 0.13, y0, a + ww / 2 + 0.12 + ww / 2, y1, d0, d1);
      // a dark pane with a cross bar, half its glass gone
      tex(ctx, null); ctx.color("oklch(0.18 0.01 240)");
      B(a - ww / 2, y0, a + ww / 2, y1, -0.02, 0.02); tex(ctx, "trim");
    };
    for (const op of L.front) if (op.win) frame("x", -hd, -1, (op.a0 + op.a1) / 2, op.a1 - op.a0);
    for (const op of L.backW) if (op.win) frame("x", hd, 1, (op.a0 + op.a1) / 2, op.a1 - op.a0);
    for (const op of L.side) if (op.win) frame("z", -hw, -1, (op.a0 + op.a1) / 2, op.a1 - op.a0);
    if (!coll) for (const op of L.sideE) if (op.win) frame("z", hw, 1, (op.a0 + op.a1) / 2, op.a1 - op.a0);
    // door casing
    ctx.color("oklch(0.9 0.02 80)");
    box(ctx, -0.72, F, -hd - 0.2, -0.6, F + 2.3, -hd - 0.12); box(ctx, 0.6, F, -hd - 0.2, 0.72, F + 2.3, -hd - 0.12); box(ctx, -0.8, F + 2.15, -hd - 0.2, 0.8, F + 2.32, -hd - 0.12);
  }
  // the stove: whitewashed brick block in the back corner, chimney through the roof
  tex(ctx, burnt ? null : "plaster", 1); ctx.color(burnt ? "oklch(0.55 0.01 60)" : "oklch(0.93 0.01 85)");
  const sx0 = -hw + 0.3, sx1 = -hw + 1.7, sz0 = hd - 1.9, sz1 = hd - 0.3;
  box(ctx, sx0, F, sz0, sx1, F + 1.6, sz1);
  if (fine) { tex(ctx, null); ctx.color("oklch(0.2 0.01 50)"); box(ctx, sx0 + 0.4, F + 0.6, sz0 - 0.01, sx1 - 0.4, F + 1.0, sz0 + 0.05); }
  tex(ctx, "brick", 1); ctx.color("oklch(0.8 0.05 40)");
  const rise = hw * 0.85;
  box(ctx, sx0 + 0.45, F + 1.6, sz0 + 0.5, sx0 + 1.0, burnt ? F + h + 1.6 : F + h + rise * 0.75 + 0.8, sz0 + 1.05);
  // the roof
  const ey = F + h, ov = 0.45;
  if (burnt) { // a few charred rafters left
    tex(ctx, "burnt"); ctx.color("oklch(0.3 0.01 50)");
    for (const z of [-hd + 0.3, 0.6]) { cylZ(ctx, 0, ey + rise - 0.6, 0.08, z, z + 0.15, 6); }
    cylZ(ctx, 0.8, ey + 0.4, 0.09, -hd, hd * 0.4, 6);
    return;
  }
  tex(ctx, roof === "tin" ? "tin" : "plank"); ctx.color(roof === "tin" ? "oklch(0.88 0.05 45)" : "oklch(0.82 0.02 70)");
  const slab = (x0, y0, x1, y1, z0, z1, th = 0.07) => { // a sloped sheet with thickness, both faces
    ctx.quad(x0, y0, z0, x0, y0, z1, x1, y1, z1, x1, y1, z0);
    ctx.quad(x0, y0 - th, z0, x1, y1 - th, z0, x1, y1 - th, z1, x0, y0 - th, z1);
    ctx.quad(x0, y0 - th, z0, x0, y0, z0, x1, y1, z0, x1, y1 - th, z0); ctx.quad(x0, y0 - th, z1, x1, y1 - th, z1, x1, y1, z1, x0, y0, z1);
  };
  const k = rise / hw;
  slab(-hw - ov, ey - ov * k, 0, ey + rise, -hd - ov, hd + ov);
  if (coll) slab(hw + ov + 0.3, 0.1, 0.4, ey + rise * 0.55, -hd - ov + 0.6, hd + ov - 0.4); // the east pitch fell in
  else slab(hw + ov, ey - ov * k, 0, ey + rise, -hd - ov, hd + ov);
  if (fine) { ctx.color("oklch(0.6 0.02 60)"); box(ctx, -0.12, ey + rise - 0.04, -hd - ov, 0.12, ey + rise + 0.1, hd + ov); }
  // gables: vertical boards with a small attic window
  tex(ctx, "plank"); ctx.color("oklch(0.78 0.03 65)");
  for (const z of [-hd + 0.02, hd - 0.02]) {
    ctx.tri(-hw, ey, z, coll ? 0 : hw, coll ? ey + rise : ey, z, 0, ey + rise, z); ctx.tri(-hw, ey, z, 0, ey + rise, z, coll ? 0 : hw, coll ? ey + rise : ey, z);
    if (fine) { tex(ctx, null); ctx.color("oklch(0.15 0.01 240)"); const s = z < 0 ? -0.03 : 0.03; box(ctx, -0.3, ey + 0.4, z + s - 0.01, 0.3, ey + 0.9, z + s + 0.01); tex(ctx, "plank"); ctx.color("oklch(0.78 0.03 65)"); }
  }
}
export function collider(ctx) {
  const { w, d, h, st } = P(ctx), hw = w / 2, hd = d / 2, L = layout(w, d);
  const doors = (ops) => ops.filter((o) => !o.win);
  const jag = st === "burnt" ? (a) => 0.6 + (Math.sin(a * 2.3 + 1) * 0.5 + 0.5) * 1.3 : null;
  return [
    { kind: "box", width: w, height: F + 0.4, depth: d, center: [0, (F - 0.4) / 2, 0] },
    ...wallBoxes("x", -hd, -hw - 0.13, hw + 0.13, F, h, doors(L.front), 0.3, jag),
    ...wallBoxes("x", hd, -hw - 0.13, hw + 0.13, F, h, doors(L.backW), 0.3, jag),
    ...wallBoxes("z", -hw, -hd, hd, F, h, [], 0.3, jag),
    ...wallBoxes("z", hw, -hd, hd, F, h, [], 0.3, jag),
    { kind: "box", width: 1.4, height: 1.6, depth: 1.6, center: [-hw + 1.0, F + 0.8, hd - 1.1] },
  ];
}
