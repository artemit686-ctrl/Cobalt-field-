// ДЖАГГЕРНАУТ (НУСА подземелье): a 6.8 m heavy-armour devastator after the creator's reference sketch (2026-12-08, «он не будет кубическим»):
// rounded layered pauldrons, a domed bucket helm with a yellow visor slit, a boxed chest plate with vent slats, segmented thigh armour,
// a tall back pack with an ammo drum and a belt feeding the gun, a cloth cape behind, and a triple-barrel rotary gun held in both hands.
// Every plate is a rounded superellipsoid (no cube corners). Limbs stay straight blocks aimed from the shoulder (creator rule: no elbows/knees).
// Forward is −Z. Bones: hips → torso → head, armL, armR → gun; legL, legR (scripts/nusa/juggernaut.js plays them).
const PLATE = null /* the riveted plate picture read pitch black on him */, RUB = "cdn/texture-worn-black-rubber-tactical-fabric.png";
const STEEL = "oklch(0.6 0.014 240)", DARK = "oklch(0.34 0.012 60)", HAZ = "oklch(0.82 0.16 92)", CLOTH = "oklch(0.3 0.025 100)", GUNM = "oklch(0.26 0.01 250)";
export const H = { hip: 2.9, chest: 3.4, shoulder: 5.5, top: 6.8, gunX: 1.55, gunY: 2.95 };
const GX = H.gunX, GY = H.gunY;
const sp = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function qo(ctx, a, b, c, d, ctr) { // a quad wound to face away from ctr
  const n = crs(sub(c, a), sub(d, b)), m = [(a[0] + c[0]) / 2 - ctr[0], (a[1] + c[1]) / 2 - ctr[1], (a[2] + c[2]) / 2 - ctr[2]];
  if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0) ctx.quad(...a, ...b, ...c, ...d); else ctx.quad(...a, ...d, ...c, ...b);
}
let N = 14;
function rb(ctx, c, h, e = 0.4, B = null) { // a rounded plate: superellipsoid at c with half sizes h; e 0.25 slab … 1 egg; B = [X, Y, Z] axes
  const n = N, m = Math.max(4, n >> 1); e = e >= 0.55 ? e : e * 0.7; // plates keep a crisp chamfer, not a pillow
  const P = (i, j) => { const th = -Math.PI / 2 + Math.PI * j / m, ph = 2 * Math.PI * i / n, ct = Math.cos(th);
    let x = h[0] * sp(ct, e) * sp(Math.cos(ph), e), y = h[1] * sp(Math.sin(th), e), z = h[2] * sp(ct, e) * sp(Math.sin(ph), e);
    if (B) { const X = x, Y = y, Z = z; x = B[0][0] * X + B[1][0] * Y + B[2][0] * Z; y = B[0][1] * X + B[1][1] * Y + B[2][1] * Z; z = B[0][2] * X + B[1][2] * Y + B[2][2] * Z; }
    return [c[0] + x, c[1] + y, c[2] + z]; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) qo(ctx, P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), c);
}
function seg(ctx, a, b, t0, t1, hw, hd, e = 0.4) { // a rounded block along a→b from t0 to t1 of its length
  const u = nrm(sub(b, a)), s = nrm(crs(u, Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), t = crs(s, u);
  const p0 = mix(a, b, t0), p1 = mix(a, b, t1), L = Math.hypot(...sub(p1, p0));
  rb(ctx, mix(p0, p1, 0.5), [hw, L / 2, hd], e, [s, u, t]);
}
function cylZ(ctx, cx, cy, z0, z1, r, n) { const ctr = [cx, cy, (z0 + z1) / 2];
  for (let k = 0; k < n; k++) { const a0 = k / n * 6.283, a1 = (k + 1) / n * 6.283, A = [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r], C = [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r];
    qo(ctx, [A[0], A[1], z0], [C[0], C[1], z0], [C[0], C[1], z1], [A[0], A[1], z1], ctr);
    ctx.tri(cx, cy, z0, C[0], C[1], z0, A[0], A[1], z0); ctx.tri(cx, cy, z1, A[0], A[1], z1, C[0], C[1], z1); } }
export function skeleton() {
  return { hips: { pivot: [0, H.hip, 0] }, torso: { parent: "hips", pivot: [0, H.chest, 0] }, head: { parent: "torso", pivot: [0, 5.75, 0] },
    armL: { parent: "torso", pivot: [-2.3, H.shoulder, 0] }, armR: { parent: "torso", pivot: [2.35, H.shoulder, 0] }, gun: { parent: "armR", pivot: [GX, GY, 0] },
    legL: { parent: "hips", pivot: [-1.15, H.hip, 0] }, legR: { parent: "hips", pivot: [1.15, H.hip, 0] } };
}
const SH_R = [2.35, 5.15, 0.05], HAND_R = [GX + 0.05, GY - 0.6, 0.15], SH_L = [-2.25, 5.05, -0.35], HAND_L = [GX - 0.55, GY + 0.02, -2.3];
export function geometry(ctx) {
  const lod = ctx.lod ?? 1, fine = lod <= 1, mid = lod <= 2;
  N = lod <= 1 ? 16 : lod <= 2 ? 10 : 6;
  ctx.smooth(); ctx.metalness(0.65); ctx.roughness(0.55);
  if (lod >= 4) { // far: the silhouette alone
    ctx.color(STEEL); for (const [b, s] of [["legL", -1], ["legR", 1]]) { ctx.bone(b); rb(ctx, [s * 1.15, 1.45, -0.1], [0.75, 1.45, 0.8]); }
    ctx.bone("torso"); rb(ctx, [0, 4.6, 0.3], [1.9, 1.4, 1.5]); ctx.bone("head"); rb(ctx, [0, 6.2, -0.15], [0.72, 0.6, 0.72], 0.5);
    for (const [b, s] of [["armL", -1], ["armR", 1]]) { ctx.bone(b); rb(ctx, [s * 2.45, 5.4, 0], [1.05, 0.9, 1.05], 0.5); }
    ctx.bone("armR"); rb(ctx, [GX, GY, -2.0], [0.5, 0.5, 3.6], 0.5); return; }

  // ── legs: segmented thigh armour, knee cop, shin greave, a broad boot ──
  for (const [bone, s] of [["legL", -1], ["legR", 1]]) { ctx.bone(bone); const x = s * 1.15;
    ctx.albedo(RUB); ctx.color(DARK); ctx.metalness(0.1); ctx.roughness(0.9); rb(ctx, [x, 1.75, 0], [0.52, 1.15, 0.52], 0.6);
    ctx.albedo(PLATE); ctx.color(STEEL); ctx.metalness(0.65); ctx.roughness(0.55);
    for (let i = 0; i < 3; i++) rb(ctx, [x + s * 0.03, 2.62 - i * 0.36, -0.05 - i * 0.03], [0.8 - i * 0.04, 0.22, 0.74 - i * 0.03], 0.7); // thigh lames
    rb(ctx, [x, 1.5, -0.6], [0.46, 0.34, 0.26], 0.55); // knee cop
    rb(ctx, [x, 0.98, -0.12], [0.64, 0.5, 0.64], 0.65); // greave
    ctx.color(DARK); rb(ctx, [x, 0.3, -0.3], [0.8, 0.3, 1.02], 0.4); ctx.color(STEEL); rb(ctx, [x, 0.42, -1.02], [0.72, 0.24, 0.32], 0.5); // boot, toe cap
    if (mid) { ctx.albedo(null); ctx.color(HAZ); rb(ctx, [x + s * 0.8, 2.25, -0.05], [0.04, 0.12, 0.45], 0.4); } }

  // ── hips: belt, pouches, front faulds ──
  ctx.bone("hips"); ctx.albedo(RUB); ctx.color(DARK); ctx.metalness(0.15); ctx.roughness(0.85); rb(ctx, [0, 3.05, 0.05], [1.75, 0.34, 1.08], 0.45);
  if (mid) for (const x of [-1.55, -0.85, 0.85, 1.55]) rb(ctx, [x, 2.85, x < 0 ? -0.9 : 0.9], [0.3, 0.32, 0.22], 0.4); // pouches
  ctx.albedo(PLATE); ctx.color(STEEL); ctx.metalness(0.65); ctx.roughness(0.55);
  for (const x of [-0.95, 0, 0.95]) rb(ctx, [x, 2.45, -1.0], [0.48, 0.48, 0.13], 0.4); // faulds

  // ── torso: undersuit, the boxed chest plate, belly lames, gorget ──
  ctx.bone("torso"); ctx.albedo(RUB); ctx.color(DARK); ctx.metalness(0.1); ctx.roughness(0.9); rb(ctx, [0, 4.4, 0.05], [1.5, 1.15, 1.0], 0.55);
  ctx.albedo(PLATE); ctx.color(STEEL); ctx.metalness(0.65); ctx.roughness(0.55);
  rb(ctx, [0, 4.88, -0.35], [1.92, 0.8, 1.02], 0.5); // chest plate
  for (let i = 0; i < 3; i++) rb(ctx, [0, 3.88 - i * 0.26, -0.4 + i * 0.02], [1.62 - i * 0.08, 0.17, 0.95 - i * 0.04], 0.4); // belly lames
  rb(ctx, [-0.95, 5.05, -1.32], [0.75, 0.6, 0.12], 0.3); // the vent box on the left breast
  if (mid) { ctx.albedo(null); ctx.color(DARK); for (let i = 0; i < 4; i++) rb(ctx, [-0.95, 5.4 - i * 0.24, -1.45], [0.55, 0.05, 0.03], 0.3); } // its slats
  ctx.albedo(PLATE); ctx.color(STEEL); rb(ctx, [0, 5.8, 0.1], [0.95, 0.22, 0.85], 0.5); // gorget
  if (fine) { ctx.albedo(null); ctx.color("oklch(0.85 0.03 90)"); rb(ctx, [0.95, 5.0, -1.36], [0.42, 0.14, 0.02], 0.3); ctx.color(DARK); for (const x of [0.72, 0.95, 1.18]) rb(ctx, [x, 5.0, -1.38], [0.06, 0.09, 0.02], 0.3); } // stencil plate
  // the back pack: tall frame, ammo drum, exhausts
  ctx.albedo(PLATE); ctx.color(DARK); rb(ctx, [0, 5.0, 1.75], [1.55, 1.6, 0.72], 0.35);
  ctx.color(STEEL); rb(ctx, [0, 5.0, 2.45], [1.35, 1.4, 0.12], 0.35); rb(ctx, [1.0, 3.45, 1.55], [0.62, 0.5, 0.6], 0.6); // back plate, ammo drum
  if (mid) { ctx.color(DARK); for (const x of [-0.85, 0.85]) cylZ(ctx, x, 6.75, 1.4, 1.9, 0.2, N); ctx.albedo(null); ctx.color(HAZ); rb(ctx, [0, 6.35, 2.58], [1.1, 0.07, 0.03], 0.3); }
  // the cape: heavy cloth hanging off the left side of the pack
  ctx.albedo(RUB); ctx.color(CLOTH); ctx.metalness(0); ctx.roughness(0.95);
  { const C = 5, R = mid ? 10 : 5, pt = (c, r) => { const u = c / (C - 1), v = r / (R - 1); return [-2.05 + u * 1.75, 6.0 - v * 4.6, 2.2 + v * 0.55 + Math.sin(v * 5 + u * 2) * 0.18 * v]; };
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) { const a = pt(c, r), b = pt(c + 1, r), d = pt(c + 1, r + 1), e = pt(c, r + 1);
      ctx.quad(...a, ...b, ...d, ...e); ctx.quad(...a, ...e, ...d, ...b); } }
  ctx.metalness(0.65); ctx.roughness(0.55);

  // ── head: a domed bucket helm, brow band, a burning yellow slit ──
  ctx.bone("head"); ctx.albedo(PLATE); ctx.color(STEEL); rb(ctx, [0, 6.42, -0.15], [0.74, 0.62, 0.74], 0.75);
  ctx.color(DARK); rb(ctx, [0, 6.3, -0.18], [0.79, 0.17, 0.79], 0.35); rb(ctx, [0, 6.0, -0.66], [0.52, 0.24, 0.16], 0.4); // brow band, jaw guard
  ctx.albedo(null); ctx.color(HAZ); ctx.emissive("oklch(0.85 0.17 95)"); rb(ctx, [0, 6.32, -0.97], [0.5, 0.05, 0.03], 0.3); ctx.emissive(null);
  if (mid) { ctx.color(DARK); for (const x of [-0.24, 0, 0.24]) rb(ctx, [x, 6.0, -0.83], [0.05, 0.14, 0.02], 0.3); } // breath vents

  // ── pauldrons: three rounded lames each, a square shield slab on top ──
  for (const [bone, s] of [["armL", -1], ["armR", 1]]) { ctx.bone(bone); const x = s * 2.4;
    ctx.albedo(PLATE); ctx.color(STEEL);
    for (let i = 0; i < 3; i++) rb(ctx, [x + s * (0.05 + i * 0.1), 5.85 - i * 0.48, 0], [0.82 - i * 0.03, 0.4, 0.96 - i * 0.05], 0.78); // lames drooping over the arm
    rb(ctx, [x - s * 0.2, 6.28, -0.05], [0.6, 0.12, 0.8], 0.3);
    ctx.albedo(null); ctx.color(HAZ); rb(ctx, [x + s * 0.1, 5.47, 0], [0.84, 0.07, 0.97], 0.78); }

  // ── arms: straight plated blocks from shoulder to hands on the gun ──
  for (const [bone, A, Hd] of [["armR", SH_R, HAND_R], ["armL", SH_L, HAND_L]]) { ctx.bone(bone);
    ctx.albedo(RUB); ctx.color(DARK); ctx.metalness(0.1); ctx.roughness(0.9); seg(ctx, A, Hd, 0.05, 0.9, 0.4, 0.4, 0.6);
    ctx.albedo(PLATE); ctx.color(STEEL); ctx.metalness(0.65); ctx.roughness(0.55);
    seg(ctx, A, Hd, 0.25, 0.5, 0.56, 0.56, 0.7); seg(ctx, A, Hd, 0.52, 0.86, 0.6, 0.6, 0.6); // upper sleeve, gauntlet
    ctx.color(DARK); rb(ctx, Hd, [0.36, 0.34, 0.36], 0.5); } // fist

  // ── the gun: receiver, carry handle, shroud and the belt (on the right arm), barrels spin on bone "gun" ──
  ctx.bone("armR"); ctx.albedo(PLATE); ctx.color(GUNM); ctx.metalness(0.8); ctx.roughness(0.4);
  rb(ctx, [GX, GY, -0.5], [0.5, 0.55, 1.3], 0.3); // receiver
  rb(ctx, [GX, GY - 0.35, 0.2], [0.13, 0.32, 0.16], 0.4); // rear grip under the fist
  cylZ(ctx, GX, GY, -3.0, -1.75, 0.48, N); // shroud
  if (mid) { rb(ctx, [GX, GY + 0.75, -0.5], [0.08, 0.08, 0.6], 0.5); for (const z of [-1.0, 0.0]) rb(ctx, [GX, GY + 0.64, z], [0.07, 0.13, 0.07], 0.5); // carry handle
    ctx.albedo(null); ctx.color(HAZ); rb(ctx, [GX + 0.51, GY + 0.1, -0.6], [0.02, 0.12, 0.55], 0.3);
    ctx.color("oklch(0.55 0.08 70)"); const P0 = [1.45, 3.1, 1.2], P1 = [2.5, 2.2, 0.8], P2 = [GX + 0.45, GY - 0.1, 0.1], K = fine ? 14 : 8; // brass belt feed
    for (let i = 0; i < K; i++) { const t = i / (K - 1), q = mix(mix(P0, P1, t), mix(P1, P2, t), t); rb(ctx, q, [0.12, 0.1, 0.12], 0.6); } }
  ctx.bone("gun"); ctx.albedo(null); ctx.color(GUNM); ctx.metalness(0.85); ctx.roughness(0.35);
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + 0.5; cylZ(ctx, GX + Math.cos(a) * 0.24, GY + Math.sin(a) * 0.24, -5.6, -1.7, 0.13, mid ? 10 : 6); }
  for (const z of [-4.2, -5.4]) cylZ(ctx, GX, GY, z - 0.18, z, 0.42, N); // barrel clamps
}
export function collider() {
  return [{ kind: "box", width: 4.8, height: 6.8, depth: 3.6, center: [0, 3.4, 0.5] }];
}
