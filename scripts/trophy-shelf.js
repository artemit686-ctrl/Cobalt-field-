// ЗАЛ СЛАВЫ (creator's idea #18, 2026-11-30): a glass trophy cabinet on the west end wall of the station, beside the tir.
// One mesh: dark oak cabinet, glass doors and glass shelves, velvet back, LED strips, the brass plaque,
// three cups (gold top shelf, silver, bronze) on marble blocks and a framed medal on the lowest tier.
// update(): copies the week's top three (place.state.top, filled by places/lobby/sim.js) and the station's
// tir record (place.state.tirRec) into its own state and its label plate's, on change only, every 5 s.
import { box, cylZ } from "./gen/shapes.js";

// ── tuning ────────────────────────────────────────────────────────────────
const OAK_TEX = "cdn/texture-dark-polished-oak-wood-grain.png";
const OAK = "oklch(0.36 0.05 45)", OAK_D = "oklch(0.24 0.04 40)";
const VELVET = "oklch(0.24 0.09 20)", MEDAL_BG = "oklch(0.22 0.06 260)";
const BRASS = "oklch(0.74 0.11 82)", GLASS = "oklch(0.92 0.02 210)";
const MARBLE = "oklch(0.16 0.005 250)", LED = "oklch(0.97 0.07 80)";
const METAL = { gold: "oklch(0.8 0.14 85)", silver: "oklch(0.86 0.012 250)", bronze: "oklch(0.64 0.11 52)" };
// cabinet frame (local: front −Z, feet at the bottom centre)
const W = 0.75, D = 0.25, IN = 0.69, S0 = 0.42, TOP = 2.18, H = 2.4;
const SHELVES = [0.86, 1.3, 1.74]; // bronze, silver, gold
const CUPS = [{ y: 1.74, h: 0.3, m: "gold" }, { y: 1.3, h: 0.28, m: "silver" }, { y: 0.86, h: 0.26, m: "bronze" }];
const NAME_MAX = 16, EVERY = 5;

// ── geometry ──────────────────────────────────────────────────────────────
function lathe(ctx, cx, y0, cz, prof, seg) {
  for (let i = 0; i < prof.length - 1; i++) {
    const [r0, h0] = prof[i], [r1, h1] = prof[i + 1];
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * 6.2832, b = ((j + 1) / seg) * 6.2832;
      const P = (r, h, t) => [cx + Math.cos(t) * r, y0 + h, cz + Math.sin(t) * r];
      ctx.quad(...P(r0, h0, a), ...P(r1, h1, a), ...P(r1, h1, b), ...P(r0, h0, b));
    }
  }
}
// a cup's handle: a tube bowed out from the bowl on side s
function handle(ctx, cx, y0, cz, h, s, steps) {
  const ring = 6, tr = 0.022 * h, ccx = cx + s * 0.34 * h, ccy = y0 + 0.74 * h, rx = 0.17 * h, ry = 0.15 * h;
  const pt = (t) => { const th = -1.75 + t * 3.5; return [ccx + s * Math.cos(th) * rx, ccy + Math.sin(th) * ry, Math.cos(th), Math.sin(th)]; };
  let prev = null;
  for (let k = 0; k <= steps; k++) {
    const [px, py, nx, ny] = pt(k / steps), cur = [];
    for (let q = 0; q < ring; q++) { const u = (q / ring) * 6.2832; cur.push([px + s * nx * Math.cos(u) * tr, py + ny * Math.cos(u) * tr, cz + Math.sin(u) * tr]); }
    if (prev) for (let q = 0; q < ring; q++) { const a = prev[q], b = prev[(q + 1) % ring], c = cur[(q + 1) % ring], d = cur[q]; s > 0 ? ctx.quad(...a, ...b, ...c, ...d) : ctx.quad(...a, ...d, ...c, ...b); }
    prev = cur;
  }
}
const CUP = [[0, 0], [0.3, 0], [0.3, 0.04], [0.24, 0.07], [0.1, 0.1], [0.065, 0.17], [0.055, 0.3], [0.1, 0.35], [0.085, 0.39], [0.12, 0.43],
  [0.27, 0.58], [0.36, 0.78], [0.39, 0.95], [0.42, 1], [0.39, 1], [0.35, 0.82], [0.25, 0.62], [0, 0.55]];
function cup(ctx, x, y, z, h, metal, fine) {
  ctx.albedo(null); ctx.color(MARBLE); ctx.metalness(0); ctx.roughness(0.15); // black marble block
  const b = 0.24 * h, bh = 0.16 * h;
  box(ctx, x - b, y, z - b, x + b, y + bh * 0.8, z + b);
  box(ctx, x - b * 0.86, y + bh * 0.8, z - b * 0.86, x + b * 0.86, y + bh, z + b * 0.86);
  ctx.color(BRASS); ctx.metalness(1); ctx.roughness(0.3); // its little plate
  box(ctx, x - b * 0.6, y + bh * 0.2, z - b - 0.003, x + b * 0.6, y + bh * 0.6, z - b);
  ctx.color(METAL[metal]); ctx.metalness(1); ctx.roughness(0.25);
  ctx.smooth();
  lathe(ctx, x, y + bh, z, CUP.map(([r, t]) => [r * h, t * h]), fine ? 22 : 12);
  handle(ctx, x, y + bh, z, h, 1, fine ? 12 : 6); handle(ctx, x, y + bh, z, h, -1, fine ? 12 : 6);
  ctx.flat();
}
function medal(ctx, fine) {
  const z0 = D - 0.04, x = 0, y0 = S0 + 0.05, y1 = S0 + 0.39, fw = 0.19;
  ctx.color(OAK_D); ctx.metalness(0); ctx.roughness(0.45); // the frame on the velvet
  box(ctx, x - fw, y0, z0 - 0.035, x + fw, y0 + 0.03, z0); box(ctx, x - fw, y1 - 0.03, z0 - 0.035, x + fw, y1, z0);
  box(ctx, x - fw, y0, z0 - 0.035, x - fw + 0.03, y1, z0); box(ctx, x + fw - 0.03, y0, z0 - 0.035, x + fw, y1, z0);
  ctx.albedo(null); ctx.color(BRASS); ctx.metalness(1); ctx.roughness(0.3); // gilt inner lip
  box(ctx, x - fw + 0.03, y0 + 0.03, z0 - 0.02, x + fw - 0.03, y0 + 0.04, z0 - 0.012);
  box(ctx, x - fw + 0.03, y1 - 0.04, z0 - 0.02, x + fw - 0.03, y1 - 0.03, z0 - 0.012);
  ctx.color(MEDAL_BG); ctx.metalness(0); ctx.roughness(1);
  ctx.quad(x - fw + 0.03, y0 + 0.03, z0 - 0.01, x - fw + 0.03, y1 - 0.03, z0 - 0.01, x + fw - 0.03, y1 - 0.03, z0 - 0.01, x + fw - 0.03, y0 + 0.03, z0 - 0.01);
  const cy = y0 + 0.13, r = 0.07, zf = z0 - 0.03, top = y1 - 0.05;
  ctx.roughness(0.7); // the ribbon: two crossed bands, red over blue
  ctx.color("oklch(0.45 0.16 255)"); ctx.quad(x - 0.075, top, zf + 0.012, x - 0.01, cy + r * 0.6, zf + 0.012, x + 0.04, cy + r * 0.6, zf + 0.012, x - 0.015, top, zf + 0.012);
  ctx.color("oklch(0.5 0.19 25)"); ctx.quad(x + 0.015, top, zf + 0.009, x - 0.04, cy + r * 0.6, zf + 0.009, x + 0.01, cy + r * 0.6, zf + 0.009, x + 0.075, top, zf + 0.009);
  ctx.color(METAL.gold); ctx.metalness(1); ctx.roughness(0.25);
  cylZ(ctx, x, cy, r, zf, zf + 0.012, fine ? 24 : 12);
  cylZ(ctx, x, cy + r + 0.008, 0.012, zf + 0.002, zf + 0.01, 8);
  ctx.color("oklch(0.88 0.13 90)"); ctx.roughness(0.15); // a raised five-point star
  for (let i = 0; i < 5; i++) {
    const a = -1.5708 + i * 1.2566, b = a + 0.6283, c = a - 0.6283;
    ctx.tri(x, cy, zf - 0.004, x + Math.cos(c) * r * 0.32, cy - Math.sin(c) * r * 0.32, zf - 0.002, x + Math.cos(a) * r * 0.72, cy - Math.sin(a) * r * 0.72, zf - 0.001);
    ctx.tri(x, cy, zf - 0.004, x + Math.cos(a) * r * 0.72, cy - Math.sin(a) * r * 0.72, zf - 0.001, x + Math.cos(b) * r * 0.32, cy - Math.sin(b) * r * 0.32, zf - 0.002);
  }
}
export function geometry(ctx) {
  const fine = ctx.lod <= 2, oak = fine && ctx.quality !== "low" ? OAK_TEX : null;
  if (ctx.lod >= 4) { ctx.color(OAK_D); box(ctx, -W, 0, -D, W, H, D); return; }
  // plinth, lower cupboard, back
  ctx.albedo(oak); ctx.color(OAK_D); ctx.metalness(0); ctx.roughness(0.4);
  box(ctx, -W - 0.03, 0, -D - 0.03, W + 0.03, 0.08, D);
  ctx.color(OAK);
  box(ctx, -W, 0.08, -D, W, S0 - 0.02, D);
  box(ctx, -W - 0.015, S0 - 0.02, -D - 0.02, W + 0.015, S0, D); // the cupboard's top
  if (fine) for (const s of [-1, 1]) { // two raised door panels with a bevel step
    ctx.color(OAK_D); box(ctx, s > 0 ? 0.03 : -W + 0.05, 0.12, -D - 0.012, s > 0 ? W - 0.05 : -0.03, S0 - 0.07, -D);
    ctx.color(OAK); box(ctx, s > 0 ? 0.07 : -W + 0.09, 0.15, -D - 0.022, s > 0 ? W - 0.09 : -0.07, S0 - 0.1, -D - 0.012);
  }
  box(ctx, -W, S0, D - 0.02, W, TOP, D); // back board
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(ctx, sx > 0 ? W - 0.06 : -W, S0, sz > 0 ? D - 0.06 : -D, sx > 0 ? W : -W + 0.06, TOP, sz > 0 ? D - 0.02 : -D + 0.06); // corner posts
  // the crown: frieze, cornice with an ogee step
  box(ctx, -W, TOP, -D, W, H - 0.06, D);
  ctx.color(OAK_D);
  box(ctx, -W - 0.03, H - 0.06, -D - 0.035, W + 0.03, H - 0.03, D);
  box(ctx, -W - 0.05, H - 0.03, -D - 0.05, W + 0.05, H, D);
  box(ctx, -W - 0.015, TOP - 0.01, -D - 0.015, W + 0.015, TOP + 0.015, D);
  // door stiles and rails on the glass front, the centre mullion
  ctx.color(OAK);
  const zf0 = -D - 0.012, zf1 = -D + 0.008;
  box(ctx, -W, S0, zf0, -W + 0.07, TOP, zf1); box(ctx, W - 0.07, S0, zf0, W, TOP, zf1);
  box(ctx, -0.025, S0, zf0, 0.025, TOP, zf1);
  box(ctx, -W, S0, zf0, W, S0 + 0.05, zf1); box(ctx, -W, TOP - 0.05, zf0, W, TOP, zf1);
  ctx.albedo(null);
  // velvet back
  ctx.color(VELVET); ctx.roughness(1);
  ctx.quad(-IN, S0, D - 0.021, IN, S0, D - 0.021, IN, TOP, D - 0.021, -IN, TOP, D - 0.021);
  ctx.quad(-IN, S0 + 0.001, -D + 0.01, -IN, S0 + 0.001, D - 0.02, IN, S0 + 0.001, D - 0.02, IN, S0 + 0.001, -D + 0.01); // floor felt
  // shelves: an oak rail at the front, a brass name plate on it, a LED strip under its lip
  for (const s of SHELVES) {
    ctx.albedo(oak); ctx.color(OAK); ctx.roughness(0.4); ctx.metalness(0);
    box(ctx, -IN, s - 0.075, -D + 0.012, IN, s, -D + 0.045);
    box(ctx, -IN, s - 0.02, D - 0.06, IN, s, D - 0.02); // back cleat
    ctx.albedo(null);
    if (fine) { ctx.emissive(LED); ctx.color(LED); box(ctx, -IN + 0.02, s - 0.082, -D + 0.02, IN - 0.02, s - 0.075, -D + 0.035); ctx.emissive(null); }
  }
  ctx.emissive(LED); ctx.color(LED); box(ctx, -IN + 0.02, TOP - 0.012, -D + 0.03, IN - 0.02, TOP - 0.004, -D + 0.05); ctx.emissive(null);
  ctx.color(BRASS); ctx.metalness(1); ctx.roughness(0.3);
  for (const y of [S0, ...SHELVES]) box(ctx, -0.33, y - 0.072, -D - 0.018, 0.33, y - 0.006, y === S0 ? -D - 0.008 : -D + 0.012 - 0.001);
  box(ctx, -0.4, TOP + 0.025, -D - 0.008, 0.4, H - 0.075, -D); // the ЗАЛ СЛАВЫ plaque
  if (fine) { for (const y of [S0 + 0.04, H - 0.11]) for (const x of [-0.37, 0.37]) cylZ(ctx, x, y + 0.02, 0.008, -D - 0.012, -D - 0.006, 8); // plaque rivets
    for (const s of [-1, 1]) { box(ctx, s * 0.05 - 0.008, 1.12, -D - 0.035, s * 0.05 + 0.008, 1.32, -D - 0.025); box(ctx, s * 0.05 - 0.006, 1.12, -D - 0.025, s * 0.05 + 0.006, 1.13, -D - 0.012); box(ctx, s * 0.05 - 0.006, 1.31, -D - 0.025, s * 0.05 + 0.006, 1.32, -D - 0.012); } // door pulls
    for (const s of [-1, 1]) cylZ(ctx, s * 0.08, 0.27, 0.014, -D - 0.04, -D - 0.022, 10); } // cupboard knobs
  ctx.metalness(0);
  // trophies
  for (const c of CUPS) cup(ctx, 0, c.y, 0.02, c.h, c.m, fine);
  medal(ctx, fine);
  // glass last: doors, sides, shelves
  ctx.albedo(null); ctx.color(GLASS, 0.14); ctx.metalness(0); ctx.roughness(0.04);
  ctx.quad(-W + 0.07, S0 + 0.05, -D - 0.002, -W + 0.07, TOP - 0.05, -D - 0.002, W - 0.07, TOP - 0.05, -D - 0.002, W - 0.07, S0 + 0.05, -D - 0.002);
  for (const sx of [-1, 1]) ctx.quad(sx * (W - 0.03), S0, -D + 0.06, sx * (W - 0.03), S0, D - 0.06, sx * (W - 0.03), TOP, D - 0.06, sx * (W - 0.03), TOP, -D + 0.06);
  for (const s of SHELVES) box(ctx, -IN, s - 0.012, -D + 0.045, IN, s, D - 0.02);
  ctx.color(null);
}
export function collider() { return { kind: "box", width: 2 * W + 0.1, height: H, depth: 2 * D, center: [0, H / 2, 0] }; }

// ── the shelf's names ─────────────────────────────────────────────────────
const clip = (s) => { const t = String(s ?? "").replace(/[<>&{}]/g, "").trim(); return t.length > NAME_MAX ? t.slice(0, NAME_MAX - 1) + "…" : t; };
const kills = (n) => { const m = n % 10, c = n % 100; return n + (m === 1 && c !== 11 ? " ФРАГ" : m >= 2 && m <= 4 && (c < 12 || c > 14) ? " ФРАГА" : " ФРАГОВ"); };
function read(ctx) {
  const rows = ctx.place.state.top?.rows ?? [], rec = ctx.place.state.tirRec, out = {};
  for (let i = 0; i < 3; i++) {
    const r = rows[i];
    out["n" + (i + 1)] = r ? clip(r.name) || "БОЕЦ" : "— СВОБОДНО —";
    out["s" + (i + 1)] = r ? `${kills(r.kills ?? 0)} · ПОБЕД ${r.wins ?? 0}` : "СТАНЬ ЛУЧШИМ НЕДЕЛИ";
  }
  out.rn = rec?.n ? clip(rec.name) || "БОЕЦ" : "— СВОБОДНО —";
  out.rs = rec?.n ? `РЕКОРД ТИРА · ${rec.n} ПОПАДАНИЙ` : "РЕКОРД ТИРА · СТАНЬ ПЕРВЫМ";
  return out;
}
export const updateSchedule = { every: { seconds: EVERY } }; // one read every 5 s, nothing per tick
export function update(ctx) {
  const next = read(ctx), cur = ctx.self.state ?? {}; ctx.log("shelf tick", next.n1);
  if (Object.keys(next).some((k) => cur[k] !== next[k])) { // on change only
    ctx.self.state = { ...cur, ...next };
    const lab = ctx.place.objects["trophy-cabinet/labels"];
    if (lab) lab.state = next;
  }
}
