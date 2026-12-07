// ДЖАГГЕРНАУТ (НУСА подземелье, creator 2026-12-07 «огромный джагернаут, 120к здоровья»): a 6.8 m walking heavy-armour suit.
// Riveted gunmetal plates over a dark rubberised undersuit, a sunken helmet whose visor slit glows red-orange,
// pauldrons with hazard bands, the left arm a plated ram-fist, the right ending in a six-barrel rotary cannon (bone "gun" spins it).
// Legs and arms swing at the hip and shoulder as straight blocks. Forward is −Z. Bones: hips → torso → head, armL, armR → gun; legL, legR.
const PLATE = "cdn/texture-riveted-dark-steel-armor-plate.png", RUB = "cdn/texture-worn-black-rubber-tactical-fabric.png";
const GUN = "oklch(0.34 0.012 245)", DARK = "oklch(0.2 0.008 60)", HAZ = "oklch(0.78 0.15 88)", RUST = "oklch(0.36 0.06 45)";
export const H = { hip: 2.9, chest: 3.4, shoulder: 5.5, top: 6.8, gunY: 2.75 };
const B = (ctx, x0, y0, z0, x1, y1, z1, bev = 0) => { // a box; bev > 0 chamfers its 4 vertical edges
  const q = (...p) => ctx.quad(...p);
  if (!bev) { q(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1); q(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0); q(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0);
    q(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1); q(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0); q(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1); return; }
  const b = bev, P = [[x0 + b, z0], [x1 - b, z0], [x1, z0 + b], [x1, z1 - b], [x1 - b, z1], [x0 + b, z1], [x0, z1 - b], [x0, z0 + b]];
  for (let i = 0; i < 8; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % 8]; q(bx, y0, bz, ax, y0, az, ax, y1, az, bx, y1, bz); }
  for (let i = 1; i < 7; i++) { ctx.tri(P[0][0], y1, P[0][1], P[i + 1][0], y1, P[i + 1][1], P[i][0], y1, P[i][1]); ctx.tri(P[0][0], y0, P[0][1], P[i][0], y0, P[i][1], P[i + 1][0], y0, P[i + 1][1]); }
};
const cylZ = (ctx, cx, cy, z0, z1, r, n) => { for (let k = 0; k < n; k++) { const a0 = k / n * 6.283, a1 = (k + 1) / n * 6.283;
  ctx.quad(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, z1, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, z1, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, z0, cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, z0);
  ctx.tri(cx, cy, z0, cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, z0, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, z0); } };
const rivets = (ctx, xs, ys, z, s = 0.05) => { for (const x of xs) for (const y of ys) B(ctx, x - s, y - s, z - s * 1.2, x + s, y + s, z); };
export function skeleton() {
  return { hips: { pivot: [0, H.hip, 0] }, torso: { parent: "hips", pivot: [0, H.chest, 0] }, head: { parent: "torso", pivot: [0, 5.6, 0.1] },
    armL: { parent: "torso", pivot: [-2.35, H.shoulder, 0] }, armR: { parent: "torso", pivot: [2.35, H.shoulder, 0] }, gun: { parent: "armR", pivot: [2.45, H.gunY, 0] },
    legL: { parent: "hips", pivot: [-1.15, H.hip, 0] }, legR: { parent: "hips", pivot: [1.15, H.hip, 0] } };
}
export function geometry(ctx) {
  const lod = ctx.lod ?? 1, fine = lod <= 1, mid = lod <= 2, n = lod <= 2 ? 12 : 6;
  ctx.flat(); ctx.metalness(0.7); ctx.roughness(0.5);
  if (lod >= 4) { // far: the silhouette alone
    ctx.color(GUN); ctx.bone("legL"); B(ctx, -1.8, 0, -0.9, -0.5, H.hip, 0.9); ctx.bone("legR"); B(ctx, 0.5, 0, -0.9, 1.8, H.hip, 0.9);
    ctx.bone("torso"); B(ctx, -1.9, 2.6, -1.2, 1.9, 6, 1.2); ctx.bone("head"); B(ctx, -0.7, 5.6, -0.9, 0.7, 6.8, 0.6);
    ctx.bone("armL"); B(ctx, -3.1, 1.6, -0.9, -1.8, 6.1, 0.8); ctx.bone("armR"); B(ctx, 1.8, 2.3, -0.9, 3.1, 6.1, 0.8); ctx.bone("gun"); B(ctx, 2.1, 2.4, -3.6, 2.8, 3.1, 0.3); return; }
  // ── legs: straight pillars, a knee plate, a wide armoured boot ──
  for (const [bone, s] of [["legL", -1], ["legR", 1]]) { ctx.bone(bone); const x = s * 1.15;
    ctx.albedo(RUB); ctx.color(DARK); B(ctx, x - 0.55, 0.6, -0.5, x + 0.55, H.hip, 0.5, 0.15);
    ctx.albedo(PLATE); ctx.color(GUN); B(ctx, x - 0.72, 1.55, -0.72, x + 0.72, 2.75, 0.55, 0.2); // thigh plate
    B(ctx, x - 0.62, 0.55, -0.68, x + 0.62, 1.5, 0.5, 0.18); // shin plate
    B(ctx, x - 0.5, 1.3, -0.86, x + 0.5, 1.85, -0.6, 0.1); // knee cop
    ctx.color(DARK); B(ctx, x - 0.8, 0, -1.25, x + 0.8, 0.6, 0.75, 0.22); ctx.color(GUN); B(ctx, x - 0.75, 0.25, -1.4, x + 0.75, 0.62, -0.9, 0.12); // boot, toe cap
    if (fine) { ctx.albedo(null); ctx.color(RUST); rivets(ctx, [x - 0.5, x + 0.5], [1.75, 2.5], -0.72); rivets(ctx, [x - 0.4, x + 0.4], [0.75, 1.3], -0.68); } }
  // ── hips: a plated skirt ──
  ctx.bone("hips"); ctx.albedo(PLATE); ctx.color(GUN); B(ctx, -1.65, 2.55, -0.95, 1.65, 3.45, 0.9, 0.25);
  if (mid) { ctx.color(DARK); for (const x of [-1.1, 0, 1.1]) B(ctx, x - 0.48, 2.1, -1.05, x + 0.48, 2.75, -0.9); }
  // ── torso: a barrel chest of overlapping plates, a back reactor pack ──
  ctx.bone("torso"); ctx.albedo(RUB); ctx.color(DARK); B(ctx, -1.5, 3.3, -0.9, 1.5, 5.4, 1.0, 0.3);
  ctx.albedo(PLATE); ctx.color(GUN);
  B(ctx, -1.95, 4.15, -1.3, 1.95, 5.75, 1.05, 0.45); // upper chest
  B(ctx, -1.6, 3.4, -1.15, 1.6, 4.25, 0.95, 0.35); // belly plate
  B(ctx, -1.3, 4.3, 1.0, 1.3, 5.9, 2.0, 0.3); // the back pack
  if (mid) { ctx.color(DARK); for (const x of [-0.8, 0.8]) cylZ(ctx, x, 5.95, 1.2, 1.7, 0.22, n); // exhaust stacks seen from behind (tilted up by the box below)
    for (const x of [-0.8, 0.8]) B(ctx, x - 0.2, 5.9, 1.25, x + 0.2, 6.6, 1.65);
    ctx.color(GUN); for (let i = 0; i < 3; i++) B(ctx, -1.7 + i * 0.05, 3.45 + i * 0.28, -1.32 - i * 0.02, 1.7 - i * 0.05, 3.62 + i * 0.28, -1.12); } // stepped belly lames
  if (fine) { ctx.albedo(null); ctx.color(RUST); rivets(ctx, [-1.7, -0.9, 0, 0.9, 1.7], [4.35, 5.55], -1.3, 0.06); ctx.color("oklch(0.85 0.03 90)"); // the stencil number
    B(ctx, 0.55, 4.7, -1.33, 1.45, 5.0, -1.3); ctx.color(DARK); for (const x of [0.65, 0.95, 1.25]) B(ctx, x, 4.75, -1.34, x + 0.12, 4.95, -1.32); }
  // ── head: a sunken bucket helm, the burning slit ──
  ctx.bone("head"); ctx.albedo(PLATE); ctx.color(GUN); B(ctx, -0.7, 5.55, -0.95, 0.7, 6.75, 0.55, 0.28);
  ctx.color(DARK); B(ctx, -0.78, 5.5, -0.7, 0.78, 5.95, 0.6, 0.2); // gorget
  ctx.albedo(null); ctx.color("#ff7a2e"); ctx.emissive("oklch(0.72 0.22 40)"); B(ctx, -0.5, 6.12, -0.98, 0.5, 6.24, -0.9); if (mid) B(ctx, -0.05, 5.75, -0.98, 0.05, 6.12, -0.9); ctx.emissive(null);
  if (mid) { ctx.color(GUN); B(ctx, -0.1, 6.24, -1.02, 0.1, 6.8, 0.4); } // crest ridge
  // ── pauldrons: two slabs with hazard bands ──
  for (const [bone, s] of [["armL", -1], ["armR", 1]]) { ctx.bone(bone); const x = s * 2.4;
    ctx.albedo(PLATE); ctx.color(GUN); B(ctx, x - 1.0, 5.1, -1.15, x + 1.0, 6.25, 1.05, 0.35);
    ctx.albedo(null); ctx.color(HAZ); B(ctx, x - 1.03, 5.15, -0.5, x + 1.03, 5.4, 0.4); if (mid) { ctx.color(DARK); for (let z = -0.45; z < 0.4; z += 0.3) B(ctx, x - 1.04, 5.15, z, x + 1.04, 5.4, z + 0.13); } }
  // ── left arm: a straight plated ram down to a huge fist ──
  ctx.bone("armL"); ctx.albedo(RUB); ctx.color(DARK); B(ctx, -2.85, 2.6, -0.45, -1.95, 5.3, 0.45, 0.15);
  ctx.albedo(PLATE); ctx.color(GUN); B(ctx, -3.0, 3.6, -0.62, -1.8, 5.1, 0.6, 0.2); B(ctx, -3.05, 2.2, -0.7, -1.75, 3.55, 0.65, 0.22);
  ctx.color(DARK); B(ctx, -3.15, 1.2, -0.85, -1.65, 2.25, 0.75, 0.25); // the fist
  if (mid) { ctx.color(GUN); for (let i = 0; i < 4; i++) B(ctx, -3.2, 1.35 + i * 0.22, -0.95, -1.6, 1.48 + i * 0.22, -0.82); } // knuckle bars
  // ── right arm: plated, its forearm the cannon cradle ──
  ctx.bone("armR"); ctx.albedo(RUB); ctx.color(DARK); B(ctx, 1.95, 3.3, -0.45, 2.85, 5.3, 0.45, 0.15);
  ctx.albedo(PLATE); ctx.color(GUN); B(ctx, 1.8, 3.6, -0.62, 3.0, 5.1, 0.6, 0.2); B(ctx, 1.85, 2.2, -1.0, 3.05, 3.4, 1.1, 0.22); // the drum housing
  if (mid) { ctx.color(DARK); B(ctx, 3.0, 2.35, -0.6, 3.35, 3.2, 0.9, 0.1); ctx.albedo(null); ctx.color(HAZ); B(ctx, 3.08, 2.5, 0.95, 3.12, 3.1, 1.08); } // ammo feed
  // ── the rotary cannon: six barrels round the axis at (2.45, gunY), spun by bone "gun" ──
  ctx.bone("gun"); ctx.albedo(null); ctx.color("oklch(0.25 0.01 250)"); ctx.metalness(0.85); ctx.roughness(0.35);
  const gx = 2.45, gy = H.gunY, nb = 6, bn = lod <= 2 ? 8 : 4;
  cylZ(ctx, gx, gy, -1.6, -1.0, 0.48, n); // the breech collar
  for (let i = 0; i < nb; i++) { const a = i / nb * 6.283; cylZ(ctx, gx + Math.cos(a) * 0.27, gy + Math.sin(a) * 0.27, -4.3, -1.5, 0.085, bn); }
  for (const z of [-2.6, -4.0]) cylZ(ctx, gx, gy, z - 0.14, z, 0.4, n); // barrel clamps
  if (mid) { ctx.color("#1b1b1b"); cylZ(ctx, gx, gy, -4.31, -4.3, 0.12, 6); }
}
export function collider() {
  return [{ kind: "box", width: 4.2, height: 6.6, depth: 2.6, center: [0, 3.3, 0.1] }];
}
