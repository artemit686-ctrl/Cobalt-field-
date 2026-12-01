// КОМПАНЬОНЫ (creator 2026-12-01: «маленький щенок, маленький котёнок, тигр, лев, медведь»): one rigged quadruped, params.kind picks the beast.
// Front is −Z, feet on y 0, natural size (the owner's size slider scales the object). Bones: body, head, tail, fl/fr/bl/br legs.
import { blob, cylY } from "./shapes.js";
const K = {
  puppy:  { rx: .12, ry: .12, rz: .2,  leg: .15, lr: .035, head: .1,  snout: .07, ears: "flop", tail: "up",   fur: "oklch(0.68 0.09 65)",  belly: "oklch(0.93 0.02 85)" },
  kitten: { rx: .075, ry: .08, rz: .15, leg: .11, lr: .022, head: .075, snout: .03, ears: "point", tail: "long", fur: "oklch(0.62 0.02 250)", belly: "oklch(0.88 0.01 250)", stripes: "oklch(0.35 0.02 250)" },
  tiger:  { rx: .3,  ry: .32, rz: .75, leg: .5,  lr: .09, head: .24, snout: .12, ears: "round", tail: "long", fur: "oklch(0.68 0.16 55)",  belly: "oklch(0.94 0.02 85)", stripes: "oklch(0.18 0.01 50)" },
  lion:   { rx: .3,  ry: .32, rz: .75, leg: .52, lr: .09, head: .23, snout: .12, ears: "round", tail: "tuft", fur: "oklch(0.74 0.1 78)",  belly: "oklch(0.86 0.06 80)", mane: "oklch(0.45 0.09 55)" },
  bear:   { rx: .42, ry: .45, rz: .8,  leg: .42, lr: .13, head: .28, snout: .14, ears: "round", tail: "stub", fur: "oklch(0.36 0.05 50)",  belly: "oklch(0.42 0.05 55)" },
};
const P = (ctx) => K[ctx.params?.kind] ?? K.puppy;
export function skeleton(ctx) {
  const p = P(ctx), by = p.leg + p.ry * 0.8;
  return {
    body: { pivot: [0, by, 0] },
    head: { parent: "body", pivot: [0, by + p.ry * 0.5, -p.rz * 0.85] },
    tail: { parent: "body", pivot: [0, by + p.ry * 0.4, p.rz * 0.9] },
    fl: { parent: "body", pivot: [-p.rx * 0.6, p.leg + 0.02, -p.rz * 0.62] }, fr: { parent: "body", pivot: [p.rx * 0.6, p.leg + 0.02, -p.rz * 0.62] },
    bl: { parent: "body", pivot: [-p.rx * 0.6, p.leg + 0.02, p.rz * 0.62] },  br: { parent: "body", pivot: [p.rx * 0.6, p.leg + 0.02, p.rz * 0.62] },
  };
}
export function geometry(ctx) {
  const p = P(ctx), by = p.leg + p.ry * 0.8, seg = ctx.lod >= 4 ? 6 : 12, rings = ctx.lod >= 4 ? 4 : 8;
  ctx.roughness(0.95); ctx.metalness(0);
  // body: torso and a lighter belly
  ctx.bone("body"); ctx.color(p.fur); blob(ctx, 0, by, 0, p.rx, p.ry, p.rz, seg, rings);
  ctx.color(p.belly); blob(ctx, 0, by - p.ry * 0.35, -p.rz * 0.1, p.rx * 0.8, p.ry * 0.6, p.rz * 0.75, seg, rings);
  if (p.stripes && ctx.lod < 4) { ctx.color(p.stripes); for (let i = 0; i < 7; i++) { const z = -p.rz * 0.6 + i * p.rz * 0.2; blob(ctx, 0, by + p.ry * 0.25, z, p.rx * 1.03, p.ry * 0.8, p.rz * 0.035, seg, rings, 1); } }
  // legs with paws
  for (const [b, sx, sz] of [["fl", -1, -1], ["fr", 1, -1], ["bl", -1, 1], ["br", 1, 1]]) {
    ctx.bone(b); const x = sx * p.rx * 0.6, z = sz * p.rz * 0.62;
    ctx.color(p.fur); cylY(ctx, x, z, p.lr, p.lr * 0.6, p.leg + p.ry * 0.3, seg);
    ctx.color(p.stripes && ctx.params?.kind === "kitten" ? p.belly : p.fur); blob(ctx, x, p.lr * 0.6, z - p.lr * 0.4, p.lr * 1.2, p.lr * 0.7, p.lr * 1.5, seg, rings);
  }
  // head, snout, nose, eyes, ears, mane
  ctx.bone("head"); const hy = by + p.ry * 0.75, hz = -p.rz * 1.0, h = p.head;
  if (p.mane) { ctx.color(p.mane); blob(ctx, 0, hy - h * 0.1, hz + h * 0.35, h * 1.65, h * 1.65, h * 1.1, seg, rings); }
  ctx.color(p.fur); blob(ctx, 0, hy, hz, h, h * 0.95, h, seg, rings);
  ctx.color(p.belly); blob(ctx, 0, hy - h * 0.35, hz - h * 0.8, p.snout * 0.9, p.snout * 0.7, p.snout + h * 0.2, seg, rings);
  ctx.color("oklch(0.15 0.01 30)"); ctx.roughness(0.4);
  blob(ctx, 0, hy - h * 0.15, hz - h * 0.8 - p.snout - h * 0.15, h * 0.17, h * 0.13, h * 0.12, 6, 4);
  for (const sx of [-1, 1]) blob(ctx, sx * h * 0.42, hy + h * 0.2, hz - h * 0.82, h * 0.13, h * 0.15, h * 0.1, 6, 4);
  ctx.color("oklch(0.98 0 0)"); for (const sx of [-1, 1]) blob(ctx, sx * h * 0.38, hy + h * 0.26, hz - h * 0.9, h * 0.04, h * 0.04, h * 0.03, 4, 3);
  ctx.roughness(0.95); ctx.color(p.fur);
  for (const sx of [-1, 1]) {
    if (p.ears === "point") { const x = sx * h * 0.55, y = hy + h * 0.6; ctx.tri(x - sx * h * 0.25, y, hz, x + sx * h * 0.15, y + h * 0.65, hz + h * 0.05, x + sx * h * 0.3, y - h * 0.05, hz); ctx.tri(x + sx * h * 0.3, y - h * 0.05, hz, x + sx * h * 0.15, y + h * 0.65, hz + h * 0.05, x - sx * h * 0.25, y, hz); }
    else if (p.ears === "flop") { ctx.color(p.fur); blob(ctx, sx * h * 0.95, hy - h * 0.1, hz + h * 0.1, h * 0.18, h * 0.6, h * 0.35, 6, 4); }
    else blob(ctx, sx * h * 0.7, hy + h * 0.75, hz + h * 0.1, h * 0.28, h * 0.25, h * 0.12, 6, 4);
  }
  // tail
  ctx.bone("tail"); ctx.color(p.fur); const ty = by + p.ry * 0.4, tz = p.rz * 0.9;
  if (p.tail === "stub") blob(ctx, 0, ty, tz + p.rz * 0.1, p.rx * 0.2, p.rx * 0.2, p.rx * 0.2, 6, 4);
  else { const L = p.tail === "up" ? p.rz * 0.6 : p.rz * 1.2, up = p.tail === "up" ? 0.8 : 0.15;
    for (let i = 0; i < 6; i++) { const t = i / 5, r = p.lr * (0.7 - t * 0.35); blob(ctx, 0, ty + up * L * t - (p.tail === "up" ? 0 : L * 0.35 * t * t), tz + L * t * (1 - up * 0.6), r, r, r * 1.4, 6, 3); }
    if (p.tail === "tuft") { ctx.color(p.mane ?? p.fur); blob(ctx, 0, ty - L * 0.2, tz + L * 1.0, p.lr * 0.9, p.lr * 1.1, p.lr * 1.2, 6, 4); } }
  ctx.bone(null);
}
