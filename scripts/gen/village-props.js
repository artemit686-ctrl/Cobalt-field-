// The village's small things, one script by params.kind: palisade (perimeter), fence (picket, low cover),
// hay (square bales two high, cover), haystack, well, tractor, birch, plot (vegetable rows, walk-through), crate.
import { box, cylY, cylZ, blob } from "./shapes.js";
import { tex, cylX } from "./village-kit.js";
const K = {
  palisade(ctx, p) {
    const L = p.len ?? 100, h = p.h ?? 3.4;
    tex(ctx, "plank", 3); ctx.color("oklch(0.7 0.03 55)"); box(ctx, -L / 2, -1.5, -0.1, L / 2, h, 0.1);
    if (ctx.lod > 2) return;
    tex(ctx, "burnt", 1); ctx.color("oklch(0.5 0.02 50)");
    for (let x = -L / 2; x <= L / 2 + 0.01; x += 4) cylY(ctx, x, 0.2, 0.16, -1.5, h + 0.25, 6);
    box(ctx, -L / 2, h - 0.5, 0.1, L / 2, h - 0.35, 0.22); box(ctx, -L / 2, 0.6, 0.1, L / 2, 0.75, 0.22);
    box(ctx, -L / 2, h - 0.5, -0.22, L / 2, h - 0.35, -0.1); box(ctx, -L / 2, 0.6, -0.22, L / 2, 0.75, -0.1);
  },
  fence(ctx, p) {
    const L = p.len ?? 6, h = 1.15;
    tex(ctx, "plank", 2); ctx.color("oklch(0.72 0.03 60)");
    for (let x = -L / 2; x <= L / 2 + 0.01; x += 2) box(ctx, x - 0.06, 0, -0.06, x + 0.06, h + 0.1, 0.06);
    box(ctx, -L / 2, 0.3, 0.06, L / 2, 0.38, 0.12); box(ctx, -L / 2, 0.85, 0.06, L / 2, 0.93, 0.12);
    if (ctx.lod > 2) { box(ctx, -L / 2, 0.1, 0.12, L / 2, h, 0.15); return; }
    for (let x = -L / 2 + 0.08; x < L / 2 - 0.05; x += 0.16) {
      const lean = Math.sin(x * 3.1 + L) * 0.08, tall = h - Math.abs(Math.sin(x * 7.7)) * 0.12 * (Math.sin(x * 0.7) > 0.6 ? 6 : 1);
      ctx.color(`oklch(${0.7 + Math.sin(x * 5.3) * 0.06} 0.03 60)`);
      box(ctx, x, 0.08, 0.12, x + 0.09, tall, 0.15);
      ctx.tri(x, tall, 0.15, x + 0.09, tall, 0.15, x + 0.045 + lean * 0.2, tall + 0.08, 0.15);
    }
  },
  hay(ctx, p) {
    const L = p.len ?? 4, rows = p.rows ?? 2;
    tex(ctx, "hay", 2);
    for (let r = 0; r < rows; r++) for (let x = -L / 2 + (r % 2) * 0.5; x < L / 2 - 0.3; x += 1.0) {
      const xe = Math.min(x + 0.96, L / 2); ctx.color(`oklch(${0.86 + Math.sin(x * 4 + r) * 0.05} 0.07 ${82 + r * 4})`);
      box(ctx, x, r * 0.5, -0.3, xe, r * 0.5 + 0.48, 0.3);
      if (ctx.lod <= 1) { ctx.color("oklch(0.6 0.05 60)"); box(ctx, x + 0.25, r * 0.5 - 0.005, -0.31, x + 0.29, r * 0.5 + 0.485, 0.31); box(ctx, xe - 0.29, r * 0.5 - 0.005, -0.31, xe - 0.25, r * 0.5 + 0.485, 0.31); }
    }
  },
  haystack(ctx, p) {
    const r = p.r ?? 2, h = p.h ?? 3.6; tex(ctx, "hay", 3); ctx.color("oklch(0.82 0.07 80)"); ctx.smooth();
    blob(ctx, 0, h * 0.35, 0, r, h * 0.62, r, ctx.lod <= 2 ? 12 : 7, ctx.lod <= 2 ? 7 : 4);
    tex(ctx, null); ctx.color("oklch(0.4 0.02 60)"); cylY(ctx, 0, 0, 0.05, h * 0.9, h + 0.6, 5);
  },
  well(ctx) {
    tex(ctx, "log", 2); ctx.color("oklch(0.85 0.03 65)");
    for (let y = 0.12; y < 0.95; y += 0.22) { cylX(ctx, y, -0.65, 0.12, -0.8, 0.8, 6); cylX(ctx, y, 0.65, 0.12, -0.8, 0.8, 6); cylZ(ctx, -0.65, y + 0.11, 0.12, -0.8, 0.8, 6); cylZ(ctx, 0.65, y + 0.11, 0.12, -0.8, 0.8, 6); }
    tex(ctx, null); ctx.color("oklch(0.12 0.01 240)"); box(ctx, -0.5, 0.6, -0.5, 0.5, 0.62, 0.5);
    tex(ctx, "plank", 2); ctx.color("oklch(0.7 0.03 60)");
    box(ctx, -0.85, 0, -0.08, -0.72, 2.3, 0.08); box(ctx, 0.72, 0, -0.08, 0.85, 2.3, 0.08);
    cylX(ctx, 1.55, 0, 0.1, -0.72, 0.72, 8); box(ctx, 0.85, 1.5, -0.03, 0.95, 1.6, 0.03); box(ctx, 0.92, 1.2, -0.03, 0.98, 1.6, 0.03);
    tex(ctx, "tin", 2); ctx.color("oklch(0.75 0.05 45)");
    ctx.quad(-1.0, 2.2, -1.0, -1.0, 2.75, 0, 1.0, 2.75, 0, 1.0, 2.2, -1.0); ctx.quad(-1.0, 2.2, -1.0, 1.0, 2.2, -1.0, 1.0, 2.75, 0, -1.0, 2.75, 0);
    ctx.quad(-1.0, 2.2, 1.0, 1.0, 2.2, 1.0, 1.0, 2.75, 0, -1.0, 2.75, 0); ctx.quad(-1.0, 2.2, 1.0, -1.0, 2.75, 0, 1.0, 2.75, 0, 1.0, 2.2, 1.0);
  },
  tractor(ctx) { // an old wheeled tractor, nose −z, gone to rust
    tex(ctx, "rust", 2); ctx.color("oklch(0.75 0.08 40)"); ctx.metalness(0.4); ctx.roughness(0.8);
    box(ctx, -0.45, 0.7, -2.0, 0.45, 1.45, 0.3); box(ctx, -0.5, 0.55, 0.2, 0.5, 1.2, 1.3); // hood, engine block, gearbox
    box(ctx, -1.05, 1.15, 0.6, 1.05, 1.25, 1.6); // fenders
    ctx.color("oklch(0.6 0.06 35)"); box(ctx, -0.5, 0.15, -2.15, 0.5, 1.4, -1.95);
    if (ctx.lod <= 2) {
      for (let y = 0.8; y < 1.35; y += 0.1) box(ctx, -0.46, y, -2.16, 0.46, y + 0.04, -2.12); // grille
      tex(ctx, null); ctx.color("oklch(0.3 0.02 50)"); cylY(ctx, 0.25, -1.3, 0.06, 1.45, 2.4, 6); // exhaust
      ctx.color("oklch(0.35 0.03 50)"); for (const x of [-0.95, 0.95]) for (const z of [0.6, 1.6]) box(ctx, x - 0.04, 1.25, z - 0.04, x + 0.04, 2.6, z + 0.04);
      tex(ctx, "rust", 2); ctx.color("oklch(0.7 0.07 40)"); box(ctx, -1.05, 2.6, 0.5, 1.05, 2.68, 1.7); // cab roof
      ctx.color("oklch(0.4 0.03 50)"); box(ctx, -0.3, 1.25, 1.0, 0.3, 1.6, 1.4); // seat
    }
    tex(ctx, null); ctx.color("oklch(0.2 0.01 60)"); ctx.metalness(0);
    for (const s of [-1, 1]) { cylX(ctx, 0.78, 1.1, 0.78, s * 0.75, s * 1.15, ctx.lod <= 2 ? 14 : 8); cylX(ctx, 0.42, -1.55, 0.42, s * 0.55, s * 0.78, ctx.lod <= 2 ? 12 : 7); }
    if (ctx.lod <= 2) { ctx.color("oklch(0.55 0.08 40)"); for (const s of [-1, 1]) { cylX(ctx, 0.78, 1.1, 0.4, s * 0.74, s * 1.16, 10); cylX(ctx, 0.42, -1.55, 0.2, s * 0.54, s * 0.79, 8); } }
  },
  birch(ctx, p) {
    const h = p.h ?? 9; tex(ctx, "birch", 2); ctx.color("oklch(0.95 0.01 90)");
    for (let i = 0; i < 4; i++) { const y0 = (i / 4) * h * 0.75, y1 = ((i + 1) / 4) * h * 0.75, lean = Math.sin(i * 1.3) * 0.15; cylY(ctx, lean, 0, 0.2 - i * 0.04, y0, y1 + 0.05, 7); }
    tex(ctx, null); ctx.smooth();
    const crowns = ctx.lod <= 2 ? 7 : 3;
    for (let i = 0; i < crowns; i++) {
      const a = i * 2.4, rr = i === 0 ? 0 : 1.1 + (i % 3) * 0.3, y = h * (0.55 + (i % 4) * 0.1);
      ctx.color(`oklch(${0.72 + (i % 3) * 0.05} ${0.13 + (i % 2) * 0.03} ${78 + (i % 4) * 6})`);
      blob(ctx, Math.cos(a) * rr, y, Math.sin(a) * rr, 1.5 - (i % 3) * 0.2, 1.3, 1.5, 7, 5);
    }
  },
  plot(ctx, p) {
    const L = p.len ?? 8, W = p.w ?? 5; tex(ctx, null);
    for (let z = -W / 2 + 0.4; z < W / 2; z += 0.8) {
      ctx.color("oklch(0.36 0.03 55)"); ctx.quad(-L / 2, 0.02, z - 0.35, -L / 2, 0.22, z, L / 2, 0.22, z, L / 2, 0.02, z - 0.35); ctx.quad(-L / 2, 0.22, z, -L / 2, 0.02, z + 0.35, L / 2, 0.02, z + 0.35, L / 2, 0.22, z);
      if (ctx.lod <= 2) for (let x = -L / 2 + 0.4; x < L / 2; x += 0.7) { if (Math.sin(x * 9 + z * 5) > 0.3) continue; ctx.color(`oklch(${0.5 + Math.sin(x + z) * 0.08} 0.1 ${110 + Math.sin(x * 3) * 20})`); blob(ctx, x, 0.28, z, 0.2, 0.14, 0.2, 5, 3); }
    }
  },
  crate(ctx, p) {
    const s = p.s ?? 1, hs = s / 2; tex(ctx, "plank", 2); ctx.color("oklch(0.78 0.05 65)"); box(ctx, -hs, 0, -hs, hs, s, hs);
    if (ctx.lod > 2) return; ctx.color("oklch(0.6 0.05 60)"); const e = 0.08, o = 0.02;
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(ctx, x * hs - e, 0, z * hs - e, x * hs + e, s, z * hs + e);
    for (const y of [0, s - e * 1.5]) { box(ctx, -hs - o, y, -hs - o, hs + o, y + e * 1.5, -hs + e); box(ctx, -hs - o, y, hs - e, hs + o, y + e * 1.5, hs + o); }
  },
};
export function geometry(ctx) { ctx.roughness(0.95); K[ctx.params?.kind ?? "crate"](ctx, ctx.params ?? {}); }
export function collider(ctx) {
  const p = ctx.params ?? {}, k = p.kind ?? "crate";
  if (k === "palisade") return { kind: "box", width: p.len ?? 100, height: (p.h ?? 3.4) + 1.5, depth: 0.4, center: [0, ((p.h ?? 3.4) - 1.5) / 2, 0] };
  if (k === "fence") return { kind: "box", width: p.len ?? 6, height: 1.15, depth: 0.3, center: [0, 0.575, 0.06] };
  if (k === "hay") return { kind: "box", width: p.len ?? 4, height: (p.rows ?? 2) * 0.5, depth: 0.6, center: [0, (p.rows ?? 2) * 0.25, 0] };
  if (k === "haystack") return { kind: "cylinder", radiusTop: (p.r ?? 2) * 0.55, radiusBottom: (p.r ?? 2) * 0.95, height: (p.h ?? 3.6) * 0.9, center: [0, (p.h ?? 3.6) * 0.45, 0] };
  if (k === "well") return { kind: "box", width: 1.9, height: 1.0, depth: 1.9, center: [0, 0.5, 0] };
  if (k === "tractor") return { kind: "box", width: 2.3, height: 1.6, depth: 4.2, center: [0, 0.8, -0.2] };
  if (k === "birch") return { kind: "cylinder", radiusTop: 0.15, radiusBottom: 0.22, height: 6, center: [0, 3, 0] };
  if (k === "plot") return null;
  return { kind: "box", width: p.s ?? 1, height: p.s ?? 1, depth: p.s ?? 1, center: [0, (p.s ?? 1) / 2, 0] };
}
