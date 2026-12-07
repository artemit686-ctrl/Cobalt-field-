// НУСА ПОДЗЕМЕЛЬЕ (creator 2026-12-07): the rail bore and its chambers, 200 m under the steppe.
// params.kind "leg": a straight bore along local −Z from z 0 to −len: rough rock arch, ballast bed, two rails on sleepers,
//   timber sets every 6 m, a caged lamp every 25 m (params.lampAt: first lamp offset), cable and an old pipe along the wall.
// params.kind "room": a chamber w×d×h centred on the origin, a bore-shaped mouth on each side named in params.open ("n,e,s,w"; n = −Z, e = +X).
// Floor y 0 = scripts/lib/data/nusa-dungeon.yml floorY. Every surface closed: no sky shows through.
const ROCK = "cdn/texture-terrain-rock-cliff-realistic-albedo.png", BALLAST = "cdn/texture-terrain-rail-ballast-gravel-realistic-albedo.png";
const WOOD = "cdn/texture-weathered-wood-planks.png", RUST = "cdn/texture-rusted-metal-sheet.png";
const W = 5, HW = 2.5, SPRING = 2.6, CROWN = 4.4;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1; };
export function box(ctx, x0, y0, z0, x1, y1, z1) {
  ctx.quad(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1); ctx.quad(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0);
  ctx.quad(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0); ctx.quad(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1);
  ctx.quad(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0); ctx.quad(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1);
}
// the bore's cross-section: wall, arch, wall (x, y) at u 0..1
function prof(u) {
  const a = 0.28, b = 0.72; // u in [0,a]: left wall, [a,b]: arch, [b,1]: right wall
  if (u <= a) return [-HW, (u / a) * SPRING];
  if (u >= b) return [HW, (1 - (u - b) / (1 - b)) * SPRING];
  const t = Math.PI * (1 - (u - a) / (b - a)); return [Math.cos(t) * HW, SPRING + Math.sin(t) * (CROWN - SPRING)];
}
function lamp(ctx, x, y, z, fine) { // a bulb in a steel cage hung from the crown
  ctx.albedo(null); ctx.color("oklch(0.22 0.01 250)"); box(ctx, x - 0.015, y, z - 0.015, x + 0.015, CROWN, z + 0.015);
  box(ctx, x - 0.12, y - 0.02, z - 0.12, x + 0.12, y + 0.04, z + 0.12);
  if (fine) for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(ctx, x + dx * 0.1 - 0.008, y - 0.3, z + dz * 0.1 - 0.008, x + dx * 0.1 + 0.008, y, z + dz * 0.1 + 0.008);
  ctx.emissive("oklch(0.9 0.13 75)"); ctx.color("oklch(0.95 0.08 80)"); box(ctx, x - 0.06, y - 0.26, z - 0.06, x + 0.06, y - 0.08, z + 0.06); ctx.emissive(null);
}
function track(ctx, z0, z1, lod) { // ballast, sleepers, rails from z0 down to z1 (z1 < z0)
  ctx.albedo(BALLAST); ctx.color("oklch(0.62 0.01 70)"); ctx.quad(-HW - 0.2, 0.02, z0, HW + 0.2, 0.02, z0, HW + 0.2, 0.02, z1, -HW - 0.2, 0.02, z1);
  ctx.quad(-1.15, 0.02, z0, 1.15, 0.02, z0, 1.15, 0.1, z1 + 0, -1.15, 0.1, z1); // the raised bed
  if (lod <= 2) { ctx.albedo(WOOD); ctx.color("oklch(0.5 0.03 60)"); const st = lod === 1 ? 0.75 : 1.5;
    for (let z = z0 - 0.4; z > z1 + 0.2; z -= st) box(ctx, -0.95, 0.08, z - 0.11, 0.95, 0.18, z + 0.11); }
  ctx.albedo(RUST); ctx.color("oklch(0.5 0.04 45)");
  for (const x of [-0.76, 0.76]) { box(ctx, x - 0.035, 0.18, z1, x + 0.035, 0.32, z0); if (lod <= 2) box(ctx, x - 0.07, 0.18, z1, x + 0.07, 0.21, z0); }
}
function leg(ctx, P, lod) {
  const len = P.len ?? 50, fine = lod <= 1, N = lod <= 2 ? 16 : lod <= 3 ? 9 : 5, step = lod <= 1 ? 2 : lod <= 2 ? 4 : lod <= 3 ? 10 : 25;
  const rings = Math.max(1, Math.round(len / step));
  // rock shell
  ctx.albedo(ROCK); ctx.color("oklch(0.5 0.012 60)"); if (lod <= 2) ctx.smooth();
  const pt = (i, k) => { const z = -len * i / rings, u = k / N, [x, y] = prof(u); const edge = i === 0 || i === rings;
    const n = edge ? 0 : (vnoise(z * 0.45 + (P.seed ?? 0), u * 9) * 0.32 + vnoise(z * 1.3, u * 23) * 0.12) * (lod <= 2 ? 1 : 0.3);
    const cx = 0, cy = 1.6, dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy) || 1, k0 = y < 0.3 ? 0.3 : 1; return [x + dx / l * n * k0, y + dy / l * n * k0 * (y < 0.3 ? 0 : 1), z]; };
  for (let i = 0; i < rings; i++) for (let k = 0; k < N; k++) { const a = pt(i, k), b = pt(i, k + 1), c = pt(i + 1, k + 1), d = pt(i + 1, k); ctx.quad(...a, ...b, ...c, ...d); }
  ctx.flat(); track(ctx, 0, -len, lod);
  if (lod <= 2) { // timber sets, cable, pipe
    ctx.albedo(WOOD); ctx.color("oklch(0.42 0.035 55)");
    for (let z = -3; z > -len + 1; z -= 6) { for (const s of [-1, 1]) box(ctx, s * 2.3 - 0.13, 0, z - 0.13, s * 2.3 + 0.13, 3.05, z + 0.13); box(ctx, -2.45, 3.05, z - 0.15, 2.45, 3.32, z + 0.15); }
    ctx.albedo(null); ctx.color("oklch(0.16 0.005 250)"); box(ctx, 1.55, 3.42, -len, 1.6, 3.47, 0);
    if (fine) { ctx.albedo(RUST); ctx.color("oklch(0.45 0.05 40)"); box(ctx, -2.32, 2.0, -len, -2.12, 2.2, 0);
      for (let z = -1.5; z > -len; z -= 6) box(ctx, -2.4, 1.92, z - 0.05, -2.05, 2.28, z + 0.05); }
  }
  for (let z = -(P.lampAt ?? 12.5); z > -len; z -= 25) lamp(ctx, 0, 3.75, z, fine);
  ctx.albedo(null);
}
function room(ctx, P, lod) {
  const w = P.w ?? W, d = P.d ?? W, h = P.h ?? CROWN, open = new Set(String(P.open ?? "").split(",").map((s) => s.trim()));
  const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;
  ctx.albedo(BALLAST); ctx.color("oklch(0.55 0.01 70)"); ctx.quad(x0, 0.02, z1, x1, 0.02, z1, x1, 0.02, z0, x0, 0.02, z0);
  ctx.albedo(ROCK); ctx.color("oklch(0.48 0.012 60)"); ctx.quad(x0, h, z0, x1, h, z0, x1, h, z1, x0, h, z1);
  // a side: from p to q along the floor; a bore mouth in its middle when open
  const side = (px, pz, qx, qz, isOpen) => { const L = Math.hypot(qx - px, qz - pz), ux = (qx - px) / L, uz = (qz - pz) / L, at = (s, y) => [px + ux * s, y, pz + uz * s];
    if (!isOpen) { ctx.quad(...at(0, 0), ...at(L, 0), ...at(L, h), ...at(0, h)); return; }
    const m = L / 2; ctx.quad(...at(0, 0), ...at(m - HW, 0), ...at(m - HW, h), ...at(0, h)); ctx.quad(...at(m + HW, 0), ...at(L, 0), ...at(L, h), ...at(m + HW, h));
    const K = lod <= 2 ? 10 : 4; for (let k = 0; k < K; k++) { const [ax, ay] = prof(0.28 + 0.44 * k / K), [bx, by] = prof(0.28 + 0.44 * (k + 1) / K); ctx.quad(...at(m + ax, ay), ...at(m + bx, by), ...at(m + bx, h), ...at(m + ax, h)); } };
  side(x0, z0, x1, z0, open.has("n")); side(x1, z0, x1, z1, open.has("e")); side(x1, z1, x0, z1, open.has("s")); side(x0, z1, x0, z0, open.has("w"));
  if (lod <= 2) { ctx.albedo(WOOD); ctx.color("oklch(0.42 0.035 55)"); for (const [x, z] of [[x0 + 0.2, z0 + 0.2], [x1 - 0.2, z0 + 0.2], [x1 - 0.2, z1 - 0.2], [x0 + 0.2, z1 - 0.2]]) box(ctx, x - 0.15, 0, z - 0.15, x + 0.15, h, z + 0.15); }
  // the rails cross the chamber along its open axis
  if (open.has("e") || open.has("w")) { ctx.flat(); const ax = (open.has("e") ? x1 : 0), bx = open.has("w") ? x0 : 0; ctx.albedo(RUST); ctx.color("oklch(0.5 0.04 45)");
    for (const z of [-0.76, 0.76]) box(ctx, Math.min(ax, bx, -0.8), 0.18, z - 0.035, Math.max(ax, bx, 0.8), 0.32, z + 0.035); }
  if (open.has("n") || open.has("s")) { ctx.albedo(RUST); ctx.color("oklch(0.5 0.04 45)"); const za = open.has("n") ? z0 : 0, zb = open.has("s") ? z1 : 0;
    for (const x of [-0.76, 0.76]) box(ctx, x - 0.035, 0.18, Math.min(za, zb, -0.8), x + 0.035, 0.32, Math.max(za, zb, 0.8)); }
  lamp(ctx, 0, Math.min(h, CROWN) - 0.65, 0, lod <= 1); ctx.albedo(null);
}
export function geometry(ctx) {
  const P = ctx.params ?? {}, lod = ctx.lod ?? 1;
  if (P.kind === "room") return room(ctx, P, lod);
  return leg(ctx, P, lod);
}
export function collider(ctx) {
  const P = ctx.params ?? {};
  if (P.kind === "room") {
    const w = P.w ?? W, d = P.d ?? W, h = P.h ?? CROWN, open = new Set(String(P.open ?? "").split(",").map((s) => s.trim())), T = 1, out = [];
    out.push({ kind: "box", width: w + 2, height: 1, depth: d + 2, center: [0, -0.5, 0] }, { kind: "box", width: w + 2, height: 1, depth: d + 2, center: [0, h + 0.5, 0] });
    const wall = (cx, cz, along, isOpen, horiz) => { // horiz: wall runs along x
      const L = horiz ? w : d, mk = (a, b, y0, y1) => { const len = b - a, c = (a + b) / 2; return horiz ? { kind: "box", width: len, height: y1 - y0, depth: T, center: [c, (y0 + y1) / 2, cz] } : { kind: "box", width: T, height: y1 - y0, depth: len, center: [cx, (y0 + y1) / 2, c] }; };
      if (!isOpen) { out.push(mk(-L / 2 - T, L / 2 + T, 0, h)); return; }
      out.push(mk(-L / 2 - T, -HW, 0, h), mk(HW, L / 2 + T, 0, h)); if (h > CROWN) out.push(mk(-HW, HW, CROWN, h)); };
    wall(0, -d / 2 - T / 2, 0, open.has("n"), true); wall(0, d / 2 + T / 2, 0, open.has("s"), true);
    wall(w / 2 + T / 2, 0, 0, open.has("e"), false); wall(-w / 2 - T / 2, 0, 0, open.has("w"), false);
    return out;
  }
  const len = P.len ?? 50;
  return [{ kind: "box", width: W + 2, height: 1, depth: len, center: [0, -0.5, -len / 2] },
    { kind: "box", width: 1, height: CROWN + 1, depth: len, center: [-HW - 0.5, CROWN / 2, -len / 2] },
    { kind: "box", width: 1, height: CROWN + 1, depth: len, center: [HW + 0.5, CROWN / 2, -len / 2] },
    { kind: "box", width: W + 2, height: 1, depth: len, center: [0, CROWN + 0.5, -len / 2] }];
}
