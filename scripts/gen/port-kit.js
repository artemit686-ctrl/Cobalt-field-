// ПОРТ kit: one script by params.kind for the night container port.
// warehouse (corrugated shed, roll-up doors), crane (rail gantry with a hanging box), lamp (sodium mast, origin at the head),
// hanglamp, forklift, truck (tractor + chassis + box), cargo (wrapped pallets), quay (west edge wall, bollards, fenders),
// opencont (a container with both ends swung open, walk through), markings (painted lines on the yard).
import { box, cylY, cylZ } from "./shapes.js";
const STEEL = "cdn/texture-scratched-rusty-painted-steel-grey.png";
const CONCRETE = "cdn/texture-weathered-concrete-wall.png";
const CORR = "cdn/texture-corrugated-galvanized-steel-sheet-weathered.png";
const tex = (ctx, t, near = 2) => ctx.albedo(ctx.lod <= near && ctx.quality !== "low" && ctx.device?.quality !== "low" ? t : null);
const P = (ctx) => ctx.params ?? {};
// a box between two points on the xz plane (a strut), square section s, from y0 to y1 at both ends
function strut(ctx, ax, ay, az, bx, by, bz, s) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1;
  const ux = dx / L, uy = dy / L, uz = dz / L;
  let px = -uz, py = 0, pz = ux; const pl = Math.hypot(px, pz); if (pl < 1e-3) { px = 1; pz = 0; } else { px /= pl; pz /= pl; }
  const qx = uy * pz - uz * py, qy = uz * px - ux * pz, qz = ux * py - uy * px;
  const h = s / 2, c = [];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) c.push([px * a * h + qx * b * h, py * a * h + qy * b * h, pz * a * h + qz * b * h]);
  for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4];
    ctx.quad(ax + p[0], ay + p[1], az + p[2], bx + p[0], by + p[1], bz + p[2], bx + q[0], by + q[1], bz + q[2], ax + q[0], ay + q[1], az + q[2]); }
}
// a wall along x (axis "x", at z = c) or along z, from a0 to a1, height h, openings [{a0,a1,y0,y1}]
function wall(ctx, axis, c, a0, a1, h, opens, t = 0.2) {
  const e = new Set([a0, a1]); for (const o of opens) { e.add(Math.max(a0, o.a0)); e.add(Math.min(a1, o.a1)); }
  const s = [...e].sort((p, q) => p - q);
  for (let i = 0; i < s.length - 1; i++) {
    const s0 = s[i], s1 = s[i + 1]; if (s1 - s0 < 0.01) continue; const m = (s0 + s1) / 2;
    const holes = opens.filter((o) => o.a0 < m && o.a1 > m).sort((p, q) => p.y0 - q.y0); let y = 0;
    const seg = (y0, y1) => { if (y1 - y0 < 0.01) return; axis === "x" ? box(ctx, s0, y0, c - t / 2, s1, y1, c + t / 2) : box(ctx, c - t / 2, y0, s0, c + t / 2, y1, s1); };
    for (const o of holes) { seg(y, o.y0); y = o.y1; } seg(y, h);
  }
}
// a roll-up door in a wall: the drum and the half-raised shutter slats over an opening (centre a, width w, top yt, shutter down to ys)
function rollup(ctx, axis, c, a, w, yt, ys, out) {
  ctx.color("oklch(0.62 0.02 250)"); const o = out * 0.25;
  const B = (a0, y0, a1, y1, d0, d1) => axis === "x" ? box(ctx, a0, y0, c + d0, a1, y1, c + d1) : box(ctx, c + d0, y0, a0, c + d1, y1, a1);
  for (let y = ys; y < yt - 0.01; y += 0.22) B(a - w / 2, y, a + w / 2, Math.min(yt, y + 0.19), -0.06 + o, 0.06 + o);
  ctx.color("oklch(0.5 0.02 250)"); B(a - w / 2 - 0.1, yt, a + w / 2 + 0.1, yt + 0.55, -0.3 + o, 0.3 + o);
  ctx.color("oklch(0.85 0.16 90)"); B(a - w / 2 - 0.16, 0, a - w / 2, yt, -0.16 + o, 0.16 + o); B(a + w / 2, 0, a + w / 2 + 0.16, yt, -0.16 + o, 0.16 + o);
}
function warehouse(ctx, p) {
  const w = p.w ?? 20, d = p.d ?? 16, h = p.h ?? 7.5, rise = p.rise ?? 1.6, hw = w / 2, hd = d / 2;
  ctx.roughness(0.9);
  tex(ctx, CONCRETE, 1); ctx.color("oklch(0.7 0.01 80)");
  box(ctx, -hw - 0.2, -0.6, -hd - 0.2, hw + 0.2, 0.05, hd + 0.2); // slab
  ctx.color("oklch(0.85 0.01 80)"); box(ctx, -hw - 0.2, 0, -hd - 0.25, hw + 0.2, 0.9, -hd - 0.05); box(ctx, -hw - 0.2, 0, hd + 0.05, hw + 0.2, 0.9, hd + 0.25); // plinth
  box(ctx, -hw - 0.25, 0, -hd, -hw - 0.05, 0.9, hd); box(ctx, hw + 0.05, 0, -hd, hw + 0.25, 0.9, hd);
  tex(ctx, CORR, 2); ctx.metalness(0.4); ctx.roughness(0.55);
  const doors = p.doors ?? { n: [[-3, 6, 4.6, 3.2]], e: [[0, 5, 4.4, 3.0]], s: [[3, 6, 4.6, 3.4]], w: [[3, 4, 4.2, 2.9]] };
  const band = (a0, a1) => { const o = []; for (let a = a0 + 2; a < a1 - 2; a += 4) o.push({ a0: a - 0.9, a1: a + 0.9, y0: 5.4, y1: 6.3 }); return o; };
  const opens = (list, a0, a1, extra = []) => [...list.map(([a, ww, yt]) => ({ a0: a - ww / 2, a1: a + ww / 2, y0: -1, y1: yt })), ...extra,
    ...band(a0, a1).filter((b) => !list.some(([a, ww]) => b.a1 > a - ww / 2 - 0.3 && b.a0 < a + ww / 2 + 0.3))];
  const pd = p.pdoor ?? { w: -5 };
  ctx.color(p.tint ?? "oklch(0.78 0.06 230)");
  wall(ctx, "x", -hd, -hw, hw, h, opens(doors.n, -hw, hw));
  wall(ctx, "x", hd, -hw, hw, h, opens(doors.s, -hw, hw));
  wall(ctx, "z", hw, -hd, hd, h, opens(doors.e, -hd, hd));
  wall(ctx, "z", -hw, -hd, hd, h, opens(doors.w, -hd, hd, [{ a0: pd.w - 0.6, a1: pd.w + 0.6, y0: -1, y1: 2.3 }]));
  // gables
  for (const x of [-hw, hw]) for (const [s, t] of [[-0.1, 0.1]]) {
    ctx.tri(x + s, h, -hd, x + s, h + rise, 0, x + s, h, hd); ctx.tri(x + t, h, hd, x + t, h + rise, 0, x + t, h, -hd); }
  // roof: two slopes, ridge along x, with a translucent strip ridge vent
  ctx.color("oklch(0.6 0.02 240)");
  for (const sz of [-1, 1]) for (const dy of [0, 0.08]) {
    const y0 = h + dy, y1 = h + rise + dy, z0 = sz * (hd + 0.4), z1 = 0;
    if (sz < 0) ctx.quad(-hw - 0.3, y0, z0, -hw - 0.3, y1, z1, hw + 0.3, y1, z1, hw + 0.3, y0, z0); else ctx.quad(-hw - 0.3, y0, z0, hw + 0.3, y0, z0, hw + 0.3, y1, z1, -hw - 0.3, y1, z1);
  }
  ctx.albedo(null);
  // trusses and columns inside
  ctx.color("oklch(0.45 0.03 40)"); ctx.metalness(0.6);
  for (let x = -hw + 4; x < hw - 1; x += 4) {
    box(ctx, x - 0.12, h - 0.3, -hd, x + 0.12, h - 0.05, hd);
    if (ctx.lod <= 2) for (let z = -hd + 2; z < hd - 1; z += 2) strut(ctx, x, h - 0.2, z, x, h + rise * (1 - Math.abs(z + 1) / hd) - 0.1, z + 1, 0.08);
  }
  for (const [x, z] of p.cols ?? [[-6, -4.5], [6, -4.5], [-6, 4.5], [6, 4.5]]) { box(ctx, x - 0.17, 0, z - 0.17, x + 0.17, h, z + 0.17); ctx.color("oklch(0.85 0.16 90)"); box(ctx, x - 0.2, 0, z - 0.2, x + 0.2, 1.2, z + 0.2); ctx.color("oklch(0.45 0.03 40)"); }
  // the roll-ups
  for (const [a, ww, yt, ys] of doors.n) rollup(ctx, "x", -hd, a, ww, yt, ys, -1);
  for (const [a, ww, yt, ys] of doors.s) rollup(ctx, "x", hd, a, ww, yt, ys, 1);
  for (const [a, ww, yt, ys] of doors.e) rollup(ctx, "z", hw, a, ww, yt, ys, 1);
  for (const [a, ww, yt, ys] of doors.w) rollup(ctx, "z", -hw, a, ww, yt, ys, -1);
  // a lit sign over the north door and small door lamps
  ctx.color("oklch(0.3 0.02 250)"); box(ctx, -7, h - 1.6, -hd - 0.35, 1, h - 0.6, -hd - 0.15);
  ctx.emissive(2.2, 1.1, 0.35); ctx.color("#ffb35c");
  for (const [x, y, z] of [[pd.w > -99 ? -hw - 0.35 : 0, 2.7, pd.w], [-hw - 0.35, 2.7, pd.w]]) box(ctx, x - 0.08, y, z - 0.15, x + 0.08, y + 0.18, z + 0.15);
  ctx.emissive(null);
}
function crane(ctx, p) {
  const sx = (p.span ?? 38) / 2, sz = (p.gauge ?? 28) / 2, H = p.h ?? 21, tx = p.trolley ?? -4, hang = p.hang ?? 8;
  tex(ctx, STEEL, 2); ctx.metalness(0.55); ctx.roughness(0.6);
  const Y = "oklch(0.9 0.15 85)";
  ctx.color(Y);
  for (const x of [-sx, sx]) {
    for (const z of [-sz, sz]) {
      box(ctx, x - 0.5, 0.9, z - 0.5, x + 0.5, H, z + 0.5); // leg
      ctx.color("oklch(0.55 0.02 250)"); box(ctx, x - 0.45, 0, z - 1.6, x + 0.45, 0.9, z + 1.6); // bogie
      if (ctx.lod <= 2) for (const zz of [z - 1.1, z + 1.1]) { ctx.color("oklch(0.3 0.01 250)"); cylZ(ctx, 0, 0, 0.01, 0, 0); box(ctx, x - 0.5, 0.05, zz - 0.35, x + 0.5, 0.6, zz + 0.35); }
      ctx.color(Y);
    }
    box(ctx, x - 0.6, H, -sz - 0.6, x + 0.6, H + 1.4, sz + 0.6); // portal beam along z
    for (const z of [-sz, sz]) strut(ctx, x, H - 5, z, x, H, z + (z < 0 ? 5 : -5), 0.35); // knee braces
    // ladder cage on one leg
  }
  // two girders along x, trussed
  for (const z of [-sz, sz]) {
    box(ctx, -sx - 1.5, H + 1.4, z - 0.6, sx + 1.5, H + 1.9, z + 0.6);
    box(ctx, -sx - 1.5, H + 3.4, z - 0.5, sx + 1.5, H + 3.8, z + 0.5);
    if (ctx.lod <= 3) for (let x = -sx - 1; x < sx + 1; x += 2.5) { strut(ctx, x, H + 1.9, z, x + 1.25, H + 3.4, z, 0.16); strut(ctx, x + 1.25, H + 3.4, z, x + 2.5, H + 1.9, z, 0.16); }
  }
  // machinery house, trolley, cab
  ctx.color("oklch(0.88 0.02 250)"); box(ctx, sx - 4, H + 3.8, -3, sx + 1, H + 6, 3);
  ctx.color(Y); box(ctx, tx - 1.6, H + 3.8, -sz - 0.8, tx + 1.6, H + 4.8, sz + 0.8);
  ctx.color("oklch(0.85 0.02 250)"); box(ctx, tx - 1.2, H - 1.2, sz - 2.6, tx + 1.2, H + 1.4, sz - 0.7);
  ctx.albedo(null); ctx.emissive(1.4, 1.2, 0.8); ctx.color("#ffd9a0"); box(ctx, tx - 1.0, H - 0.6, sz - 2.65, tx + 1.0, H + 0.8, sz - 2.6); ctx.emissive(null);
  // cables and spreader with a hanging box over the yard
  ctx.color("oklch(0.25 0.01 250)");
  for (const dx of [-1.2, 1.2]) for (const dz of [-0.9, 0.9]) box(ctx, tx + dx - 0.03, hang + 3.0, dz - 0.03, tx + dx + 0.03, H + 3.8, dz + 0.03);
  tex(ctx, STEEL, 2); ctx.color(Y); box(ctx, tx - 3.1, hang + 2.6, -1.3, tx + 3.1, hang + 3.0, 1.3);
  ctx.color(p.box ?? "oklch(0.8 0.14 30)"); box(ctx, tx - 3, hang, -1.2, tx + 3, hang + 2.6, 1.2);
  if (ctx.lod <= 2) { ctx.color("oklch(0.6 0.02 60)"); for (let x = tx - 2.7; x < tx + 2.8; x += 0.3) { box(ctx, x, hang + 0.1, -1.24, x + 0.12, hang + 2.5, -1.2); box(ctx, x, hang + 0.1, 1.2, x + 0.12, hang + 2.5, 1.24); } }
  ctx.albedo(null);
  // red aircraft beacons on the corners of the beam
  ctx.emissive(4, 0.3, 0.2); ctx.color("#ff3020");
  for (const x of [-sx, sx]) for (const z of [-sz, sz]) box(ctx, x - 0.15, H + 3.8, z - 0.15, x + 0.15, H + 4.1, z + 0.15);
  ctx.emissive(null);
}
function lamp(ctx, p) { // origin at the head: the pole hangs below to the ground (h)
  const h = p.h ?? 11, arm = 1.4;
  tex(ctx, STEEL, 1); ctx.metalness(0.6); ctx.roughness(0.5); ctx.color("oklch(0.7 0.01 250)");
  if (ctx.lod <= 2) ctx.smooth();
  cylY(ctx, 0, arm, 0.16, -h, -0.2, ctx.lod <= 2 ? 10 : 6);
  ctx.flat(); ctx.color("oklch(0.55 0.01 250)"); box(ctx, -0.35, -h, arm - 0.35, 0.35, -h + 0.25, arm + 0.35);
  ctx.color("oklch(0.7 0.01 250)"); box(ctx, -0.06, -0.3, 0, 0.06, -0.16, arm);
  ctx.albedo(null); ctx.color("oklch(0.35 0.01 250)"); box(ctx, -0.32, -0.2, -0.45, 0.32, 0.1, 0.4);
  ctx.emissive(5, 2.3, 0.6); ctx.color("#ffa44a"); box(ctx, -0.26, -0.24, -0.38, 0.26, -0.2, 0.32); ctx.emissive(null);
}
function hanglamp(ctx) {
  ctx.color("oklch(0.25 0.01 250)"); box(ctx, -0.02, 0, -0.02, 0.02, 1.2, 0.02);
  ctx.color("oklch(0.45 0.02 250)"); ctx.metalness(0.5); cylY(ctx, 0, 0, 0.45, -0.1, 0.05, 12); cylY(ctx, 0, 0, 0.18, 0.05, 0.3, 8);
  ctx.emissive(4, 3, 1.8); ctx.color("#ffe0b0"); cylY(ctx, 0, 0, 0.3, -0.14, -0.1, 12); ctx.emissive(null);
}
function forklift(ctx, p) {
  tex(ctx, STEEL, 1); ctx.metalness(0.35); ctx.roughness(0.6); ctx.color(p.tint ?? "oklch(0.88 0.16 80)");
  box(ctx, -0.6, 0.25, -0.3, 0.6, 1.1, 1.3); box(ctx, -0.6, 0.25, 0.8, 0.6, 1.35, 1.35); // body, counterweight
  ctx.albedo(null); ctx.color("oklch(0.25 0.01 250)"); box(ctx, -0.35, 1.1, 0.1, 0.35, 1.45, 0.6); // seat
  for (const [x, z] of [[-0.55, -0.25], [0.55, -0.25], [-0.55, 1.2], [0.55, 1.2]]) box(ctx, x - 0.04, 1.1, z - 0.04, x + 0.04, 2.2, z + 0.04);
  box(ctx, -0.6, 2.15, -0.3, 0.6, 2.22, 1.25);
  for (const [x, z, r] of [[-0.62, -0.05, 0.32], [0.62, -0.05, 0.32], [-0.62, 1.05, 0.26], [0.62, 1.05, 0.26]]) { const s = x < 0 ? -1 : 1; box(ctx, x - 0.12, 0, z - r, x + 0.12, r * 2, z + r); }
  ctx.color("oklch(0.35 0.02 250)"); for (const x of [-0.4, 0.4]) box(ctx, x - 0.06, 0.05, -0.5, x + 0.06, 3.0, -0.38); // mast
  box(ctx, -0.45, p.lift ?? 0.1, -0.6, 0.45, (p.lift ?? 0.1) + 0.7, -0.52);
  for (const x of [-0.3, 0.3]) box(ctx, x - 0.06, p.lift ?? 0.1, -1.7, x + 0.06, (p.lift ?? 0.1) + 0.05, -0.55); // forks
  ctx.emissive(3, 2.4, 1.2); ctx.color("#ffe7b0"); box(ctx, -0.5, 1.9, -0.32, -0.36, 2.0, -0.28); ctx.emissive(null);
}
function truck(ctx, p) {
  tex(ctx, STEEL, 1); ctx.metalness(0.4); ctx.roughness(0.55);
  ctx.color(p.tint ?? "oklch(0.8 0.12 25)"); // cab at -z
  box(ctx, -1.25, 1.0, -5.0, 1.25, 3.1, -3.1); box(ctx, -1.25, 0.9, -5.15, 1.25, 1.6, -4.9);
  ctx.albedo(null); ctx.color("oklch(0.18 0.02 240)"); box(ctx, -1.15, 2.0, -5.06, 1.15, 2.9, -5.0); // windscreen
  ctx.color("oklch(0.3 0.01 250)"); box(ctx, -1.2, 0.5, -5.0, 1.2, 1.0, 5.0); // chassis
  for (const z of [-4.0, -1.6, -0.6, 3.4, 4.4]) for (const s of [-1, 1]) box(ctx, s * 1.25 - 0.18, 0, z - 0.5, s * 1.25 + 0.18, 1.0, z + 0.5);
  ctx.emissive(3, 2.6, 1.6); ctx.color("#fff0c8"); for (const s of [-0.9, 0.9]) box(ctx, s - 0.2, 1.1, -5.2, s + 0.2, 1.3, -5.14);
  ctx.emissive(2, 0.15, 0.1); ctx.color("#ff2010"); for (const s of [-1.0, 1.0]) box(ctx, s - 0.15, 0.6, 5.0, s + 0.15, 0.75, 5.06); ctx.emissive(null);
  if (p.load !== false) { tex(ctx, STEEL, 2); ctx.color(p.box ?? "oklch(0.82 0.1 250)"); box(ctx, -1.2, 1.0, -2.6, 1.2, 3.6, 4.9);
    if (ctx.lod <= 2) { ctx.color("oklch(0.6 0.02 60)"); for (let z = -2.4; z < 4.8; z += 0.3) { box(ctx, -1.24, 1.1, z, -1.2, 3.5, z + 0.12); box(ctx, 1.2, 1.1, z, 1.24, 3.5, z + 0.12); } } }
}
function cargo(ctx, p) {
  const n = p.n ?? 3, layout = [[0, 0], [1.4, 0], [0, 1.4], [1.4, 1.4]].slice(0, n);
  ctx.roughness(0.85);
  for (let i = 0; i < n; i++) { const [x, z] = layout[i], hh = 0.6 + ((i * 37) % 5) * 0.18;
    ctx.color("oklch(0.55 0.05 70)"); box(ctx, x - 0.6, 0, z - 0.6, x + 0.6, 0.14, z + 0.6);
    ctx.color(i % 2 ? "oklch(0.62 0.04 220)" : "oklch(0.7 0.06 75)"); box(ctx, x - 0.55, 0.14, z - 0.55, x + 0.55, 0.14 + hh, z + 0.55);
    if (ctx.lod <= 1) { ctx.color("oklch(0.75 0.15 30)"); box(ctx, x - 0.56, 0.14 + hh * 0.5, z - 0.56, x + 0.56, 0.2 + hh * 0.5, z + 0.56); } }
}
function quay(ctx, p) { // the west edge along z, length L; the water side is -x
  const L = p.len ?? 156, hl = L / 2, sp = p.spacing ?? 10;
  tex(ctx, CONCRETE, 2); ctx.roughness(0.9); ctx.color("oklch(0.8 0.01 80)");
  box(ctx, -0.6, -4.5, -hl, 0.6, 1.0, hl); // quay wall / parapet
  ctx.albedo(null);
  for (let z = -hl; z < hl; z += 2) { ctx.color(Math.round((z + hl) / 2) % 2 ? "oklch(0.75 0.16 90)" : "oklch(0.2 0.01 90)"); box(ctx, 0.6, 0.02, z, 0.62, 0.95, z + 2); box(ctx, -0.62, 1.0, z, 0.62, 1.04, z + 2); }
  ctx.color("oklch(0.2 0.01 250)");
  for (let z = -hl + 5; z < hl; z += sp * 0.75) box(ctx, -1.0, -3.4, z - 0.6, -0.6, -0.2, z + 0.6); // rubber fenders on the face
  ctx.color("oklch(0.4 0.03 40)"); ctx.metalness(0.6); ctx.roughness(0.5);
  if (ctx.lod <= 3) ctx.smooth();
  for (let z = -hl + 4; z < hl - 2; z += sp) { cylY(ctx, 1.5, z, 0.32, 0, 0.6, 10); cylY(ctx, 1.5, z, 0.45, 0.6, 0.72, 10); }
  ctx.flat();
}
function opencont(ctx, p) { // along x, both ends open and the leaves swung back against the sides
  const w = p.w ?? 6, h = p.h ?? 2.6, d = p.d ?? 2.4, hw = w / 2, hd = d / 2, t = 0.06;
  tex(ctx, STEEL, 2); ctx.metalness(0.45); ctx.roughness(0.75); ctx.color(p.tint ?? "oklch(0.85 0.1 150)");
  box(ctx, -hw, 0, -hd, hw, 0.15, hd); box(ctx, -hw, h - t, -hd, hw, h, hd);
  box(ctx, -hw, 0.15, -hd, hw, h - t, -hd + t); box(ctx, -hw, 0.15, hd - t, hw, h - t, hd);
  if (ctx.lod <= 2) { ctx.color("oklch(0.6 0.02 60)"); for (let x = -hw + 0.35; x < hw - 0.3; x += 0.28) { box(ctx, x, 0.15, -hd - 0.04, x + 0.12, h - 0.1, -hd); box(ctx, x, 0.15, hd, x + 0.12, h - 0.1, hd + 0.04); } }
  ctx.color("oklch(0.75 0.03 60)");
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(ctx, sx * hw - 0.08, 0, sz * hd - 0.08, sx * hw + 0.08, h, sz * hd + 0.08);
  ctx.color(p.tint ?? "oklch(0.85 0.1 150)");
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * hw; box(ctx, x - (sx < 0 ? hd : 0) + (sx < 0 ? 0 : 0.1), 0.2, sz * (hd + 0.12) - 0.03, x + (sx > 0 ? hd : 0) - (sx > 0 ? 0 : 0.1), h - 0.15, sz * (hd + 0.12) + 0.03); }
  ctx.albedo(null);
}
export function collider_opencont(ctx) { const p = P(ctx), w = p.w ?? 6, h = p.h ?? 2.6, d = p.d ?? 2.4;
  return [{ kind: "box", width: w, height: 0.15, depth: d, center: [0, 0.075, 0] }, { kind: "box", width: w, height: 0.1, depth: d, center: [0, h - 0.05, 0] },
    { kind: "box", width: w + 0.2, height: h, depth: 0.3, center: [0, h / 2, -d / 2 - 0.05] }, { kind: "box", width: w + 0.2, height: h, depth: 0.3, center: [0, h / 2, d / 2 + 0.05] }]; }
function markings(ctx, p) { // flat paint on a flat yard, world-aligned: placed at the origin
  ctx.roughness(0.55); const Y0 = 0.025;
  const strip = (x0, z0, x1, z1, wdt) => { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), nx = -dz / L * wdt / 2, nz = dx / L * wdt / 2;
    ctx.quad(x0 - nx, Y0, z0 - nz, x0 + nx, Y0, z0 + nz, x1 + nx, Y0, z1 + nz, x1 - nx, Y0, z1 - nz); };
  const worn = (k) => ((Math.sin(k * 12.9898) * 43758.5453) % 1 + 1) % 1;
  ctx.color("oklch(0.82 0.01 90)");
  for (let z = -56; z < 56; z += 6) if (worn(z) > 0.15) strip(0, z, 0, z + 3, 0.15); // centre dashes
  for (const x of [-7, 7]) for (let z = -72; z < 72; z += 8) if (worn(z + x) > 0.1) strip(x, z, x, z + 7.6, 0.12); // road edges, broken by wear
  ctx.color("oklch(0.78 0.14 88)");
  for (const z of [-20, 36]) for (let x = -50; x < 50; x += 5) if (Math.abs(x) > 8 && worn(x * z) > 0.12) strip(x, z - 3, x + 4.5, z - 3, 0.14), strip(x, z + 3, x + 4.5, z + 3, 0.14); // cross lanes
  for (let x = -5; x <= 5; x += 1.2) { strip(x, -21.5, x, -18.5, 0.5); strip(x, 34.5, x, 37.5, 0.5); } // zebras
  ctx.color("oklch(0.8 0.01 90)");
  for (let x = 10; x <= 41; x += 6.2) for (const z of [2.6, 29.4]) strip(x, z, x, z + (z < 10 ? -3 : 3), 0.12); // yard bay ticks
  for (let z = -60; z < 66; z += 4) strip(-53.5, z, -53.5, z + 2.4, 0.2); // quay safety line
  ctx.color("oklch(0.78 0.14 88)"); for (let z = -60; z < 66; z += 4) strip(-53.1, z + 2, -53.1, z + 4, 0.2);
}
export function geometry(ctx) {
  const p = P(ctx);
  const f = ({ warehouse, crane, lamp, hanglamp, forklift, truck, cargo, quay, opencont, markings })[p.kind] ?? forklift;
  f(ctx, p);
}
export function collider(ctx) {
  const p = P(ctx);
  if (p.kind === "markings" || p.kind === "hanglamp") return null;
  if (p.kind === "opencont") return collider_opencont(ctx);
  if (p.kind === "lamp") { const h = p.h ?? 11; return { kind: "box", width: 0.5, height: h, depth: 0.5, center: [0, -h / 2, 1.4] }; }
  if (p.kind === "forklift") return { kind: "box", width: 1.4, height: 2.2, depth: 3.1, center: [0, 1.1, 0.2] };
  if (p.kind === "truck") return { kind: "box", width: 2.6, height: p.load === false ? 3.1 : 3.6, depth: 10.3, center: [0, (p.load === false ? 3.1 : 3.6) / 2, 0] };
  if (p.kind === "cargo") { const n = p.n ?? 3; return { kind: "box", width: n > 1 ? 2.6 : 1.2, height: 1.4, depth: n > 2 ? 2.6 : 1.2, center: [n > 1 ? 0.7 : 0, 0.7, n > 2 ? 0.7 : 0] }; }
  if (p.kind === "crane") { const sx = (p.span ?? 38) / 2, sz = (p.gauge ?? 28) / 2, H = p.h ?? 21, o = [];
    for (const x of [-sx, sx]) for (const z of [-sz, sz]) { o.push({ kind: "box", width: 1, height: H, depth: 1, center: [x, H / 2, z] }); o.push({ kind: "box", width: 0.9, height: 0.9, depth: 3.2, center: [x, 0.45, z] }); }
    return o; }
  if (p.kind === "quay") { const L = p.len ?? 156; return { kind: "box", width: 1.2, height: 5.5, depth: L, center: [0, -1.75, 0] }; }
  if (p.kind === "warehouse") { warehouse(ctx, p); return; } // its drawn faces are its shell: doors stay open
  return { kind: "box", width: 1.4, height: 2.2, depth: 3.1, center: [0, 1.1, 0.2] };
}
