// The ruined brick church: a roofless nave (x ±4.5, z −6..9) with tall arched windows, breaches east and west,
// a broken bell tower at the north end (z −10.4..−6) whose belfry is shot open; a few charred beams across the nave.
import { box, cylZ } from "./shapes.js";
import { tex, wall, wallBoxes, cylX } from "./village-kit.js";
const NAVE = { hw: 4.5, z0: -6, z1: 9, h: 7 }, TW = { hw: 2.2, z0: -10.4, z1: -6, h: 17 };
const winsZ = (y0 = 2.4, y1 = 5.2) => [-3, 0, 3, 6].map((a) => ({ a0: a - 0.6, a1: a + 0.6, y0, y1, win: true }));
const OPS = {
  east: [{ a0: 0.8, a1: 3.6, y0: -1, y1: 3.4 }, ...winsZ().filter((o) => o.a0 > 4 || o.a1 < 0.5)],
  west: [{ a0: 4.6, a1: 6.4, y0: -1, y1: 2.8 }, ...winsZ().filter((o) => o.a1 < 4.4 || o.a0 > 6.6)],
  south: [{ a0: -1.2, a1: 1.2, y0: 2.6, y1: 5.4, win: true }],
  towerN: [{ a0: -0.8, a1: 0.8, y0: -1, y1: 2.8 }, { a0: -0.6, a1: 0.6, y0: 11, y1: 14, win: true }],
  towerS: [{ a0: -1.0, a1: 1.0, y0: -1, y1: 3.2 }],
  towerEW: [{ a0: -8.8, a1: -7.6, y0: 11, y1: 14, win: true }],
};
const jagE = (a) => (Math.sin(a * 0.9) * 0.5 + 0.5) * 2.8 + (a > 5 ? 1.5 : 0);
const jagW = (a) => (Math.sin(a * 1.3 + 2) * 0.5 + 0.5) * 2.2 + (a < -2 ? 2.4 : 0);
const jagS = (a) => 1.2 + Math.abs(Math.sin(a * 1.7)) * 1.6;
const jagT = (a) => (Math.sin(a * 4.1) * 0.5 + 0.5) * 2.6;
export function geometry(ctx) {
  const fine = ctx.lod <= 2, t = 0.6, { hw, z0, z1, h } = NAVE;
  ctx.roughness(0.95);
  tex(ctx, null); ctx.color("oklch(0.55 0.015 60)");
  box(ctx, -hw - 0.4, -0.5, TW.z0 - 0.4, hw + 0.4, 0.15, z1 + 0.4); // stone plinth and floor
  tex(ctx, "brick"); ctx.color("oklch(0.86 0.06 38)");
  const o = { t };
  wall(ctx, "z", hw, z0, z1, 0.15, h, OPS.east, { ...o, jag: jagE });
  wall(ctx, "z", -hw, z0, z1, 0.15, h, OPS.west, { ...o, jag: jagW });
  wall(ctx, "x", z1, -hw - t / 2, hw + t / 2, 0.15, h, OPS.south, { ...o, jag: jagS });
  // nave north wall on both sides of the tower
  wall(ctx, "x", z0, -hw - t / 2, -TW.hw, 0.15, h - 1, [], o); wall(ctx, "x", z0, TW.hw, hw + t / 2, 0.15, h - 1.8, [], { ...o, jag: (a) => (a - 2) * 0.6 });
  // the bell tower
  const th = TW.h;
  wall(ctx, "x", TW.z0, -TW.hw - t / 2, TW.hw + t / 2, 0.15, th, OPS.towerN, { ...o, jag: jagT });
  wall(ctx, "x", TW.z1, -TW.hw - t / 2, TW.hw + t / 2, 0.15, th - 1.5, OPS.towerS, { ...o, jag: jagT });
  wall(ctx, "z", -TW.hw, TW.z0, TW.z1, 0.15, th - 0.8, OPS.towerEW, { ...o, jag: jagT });
  wall(ctx, "z", TW.hw, TW.z0, TW.z1, 0.15, th - 3.2, OPS.towerEW, { ...o, jag: (a) => jagT(a) + 1 });
  if (fine) {
    // whitewash bands and cornices, the old paint flaking
    tex(ctx, "plaster", 1); ctx.color("oklch(0.9 0.015 80)");
    for (const y of [0.15, 6.0, 10.6, 14.4]) {
      const isT = y > 7;
      const x0 = isT ? -TW.hw : -hw, x1 = isT ? TW.hw : hw, za = isT ? TW.z0 : z0, zb = isT ? TW.z1 : z1, e = t / 2 + 0.08;
      box(ctx, x0 - e, y, za - e, x0 - e + 0.1, y + 0.35, zb + e); box(ctx, x1 + e - 0.1, y, za - e, x1 + e, y + 0.35, zb + e);
      box(ctx, x0 - e, y, za - e, x1 + e, y + 0.35, za - e + 0.1); if (!isT) box(ctx, x0 - e, y, zb + e - 0.1, x1 + e, y + 0.35, zb + e);
    }
    // arch heads over the windows: stepped brick crowns
    tex(ctx, "brick", 1); ctx.color("oklch(0.75 0.06 35)");
    for (const op of [...OPS.east, ...OPS.west]) if (op.win) for (const s of [1, -1]) {
      const x = s * hw; if ((s > 0 && !OPS.east.includes(op)) || (s < 0 && !OPS.west.includes(op))) continue;
      for (let k = 0; k < 3; k++) box(ctx, x - t / 2 - 0.05, op.y1 + k * 0.18, op.a0 + k * 0.2, x + t / 2 + 0.05, op.y1 + 0.18 + k * 0.18, op.a1 - k * 0.2);
    }
    // charred roof beams left across the nave, one fallen
    tex(ctx, "burnt"); ctx.color("oklch(0.3 0.01 50)");
    cylX(ctx, 6.4, 1.5, 0.15, -hw, hw, 6); cylX(ctx, 5.6, 7.5, 0.15, -hw, hw * 0.3, 6);
    ctx.quad(-3, 0.2, -1, -2.6, 0.2, -1.2, 3.6, 4.8, 3.2, 3.2, 4.8, 3.4);
    // rubble heaps of brick along the breached walls
    tex(ctx, "brick", 1); ctx.color("oklch(0.7 0.06 35)");
    for (let i = 0; i < 9; i++) { const zz = -4 + i * 1.6, s = i % 2 ? 1 : -1, r = 0.3 + (i % 3) * 0.15; box(ctx, s * (hw - 1.1) - r, 0.15, zz - r, s * (hw - 1.1) + r, 0.15 + r * 0.9, zz + r * 1.2); }
    // the bell, cracked, lying in the tower's ground floor
    tex(ctx, null); ctx.color("oklch(0.45 0.05 150)"); ctx.metalness(0.6);
    for (let k = 0; k < 4; k++) { const r0 = 0.55 - k * 0.1; cylZ(ctx, 0.6, 0.15 + r0, r0, -8.9 + k * 0.22, -8.68 + k * 0.22, 10); }
    ctx.metalness(0);
  }
}
export function collider(ctx) {
  const { hw, z0, z1, h } = NAVE, t = 0.6, doors = (ops) => ops.filter((x) => !x.win);
  return [
    { kind: "box", width: hw * 2 + 0.8, height: 0.65, depth: z1 - TW.z0 + 0.8, center: [0, -0.175, (z1 + TW.z0) / 2] },
    ...wallBoxes("z", hw, z0, z1, 0.15, h, doors(OPS.east), t, jagE),
    ...wallBoxes("z", -hw, z0, z1, 0.15, h, doors(OPS.west), t, jagW),
    ...wallBoxes("x", z1, -hw - t / 2, hw + t / 2, 0.15, h, [], t, jagS),
    ...wallBoxes("x", z0, -hw - t / 2, -TW.hw, 0.15, h - 1, [], t),
    ...wallBoxes("x", z0, TW.hw, hw + t / 2, 0.15, h - 1.8, [], t),
    ...wallBoxes("x", TW.z0, -TW.hw - t / 2, TW.hw + t / 2, 0.15, TW.h - 2, doors(OPS.towerN), t),
    ...wallBoxes("x", TW.z1, -TW.hw - t / 2, TW.hw + t / 2, 0.15, TW.h - 3, doors(OPS.towerS), t),
    ...wallBoxes("z", -TW.hw, TW.z0, TW.z1, 0.15, TW.h - 2, [], t),
    ...wallBoxes("z", TW.hw, TW.z0, TW.z1, 0.15, TW.h - 4, [], t),
  ];
}
