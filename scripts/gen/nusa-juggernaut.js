// ДЖАГГЕРНАУТ (НУСА подземелье), rebuilt 2026-12-08 after the creator's render reference («желательно один в один»):
// a heavy minigunner in human proportions, ~7 m tall: black boots, baggy grey trousers, coyote-tan knee pads and pouches,
// black thigh plates, a bulky black padded jacket under a dark plate carrier, huge padded shoulder pads with round grey patches,
// a grey neck gaiter and balaclava, black goggles, a grey ballistic helmet with a flipped-up quad NVG, a radio antenna,
// a six-barrel minigun at the right hip fed by a hose from a giant black hard case strapped (tan webbing) on a grey-green frame.
// Built in human metres (1.93 m) and scaled by S. Limbs straight blocks (creator rule). Forward is −Z.
// Bones: hips → torso → head, armL, armR → gun; legL, legR (scripts/nusa/juggernaut.js plays them).
const RUB = "cdn/texture-worn-black-rubber-tactical-fabric.png";
const BLACK = "oklch(0.22 0.006 250)", JACK = "oklch(0.25 0.006 250)", PANTS = "oklch(0.46 0.006 250)", TAN = "oklch(0.72 0.075 88)", TAN2 = "oklch(0.64 0.07 85)",
  CARR = "oklch(0.28 0.012 120)", HELM = "oklch(0.4 0.005 250)", MASK = "oklch(0.58 0.004 250)", FRAME = "oklch(0.52 0.025 150)", GUNM = "oklch(0.2 0.005 250)", SILV = "oklch(0.72 0.01 250)";
const S = 3.6;
const GXh = 0.21, GYh = 1.0; // the gun's axis in human metres
export const H = { hip: 0.92 * S, chest: 1.2 * S, shoulder: 1.47 * S, top: 1.95 * S, gunX: GXh * S, gunY: GYh * S, muzzleZ: -1.12 * S };
const sp = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sc = (v) => [v[0] * S, v[1] * S, v[2] * S];
function qo(ctx, a, b, c, d, ctr) {
  const n = crs(sub(c, a), sub(d, b)), m = [(a[0] + c[0]) / 2 - ctr[0], (a[1] + c[1]) / 2 - ctr[1], (a[2] + c[2]) / 2 - ctr[2]];
  if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0) ctx.quad(...a, ...b, ...c, ...d); else ctx.quad(...a, ...d, ...c, ...b);
}
let N = 14;
// a rounded solid in human metres: c centre, h half sizes, e 0.25 slab … 1 egg, B axes
function R(ctx, c0, h0, e = 0.5, B = null) {
  const c = sc(c0), h = sc(h0), big = Math.max(...h);
  const n = Math.max(6, Math.min(N, Math.round(6 + big * 6)) & ~1), m = Math.max(4, n >> 1);
  const P = (i, j) => { const th = -Math.PI / 2 + Math.PI * j / m, ph = 2 * Math.PI * i / n, ct = Math.cos(th);
    let x = h[0] * sp(ct, e) * sp(Math.cos(ph), e), y = h[1] * sp(Math.sin(th), e), z = h[2] * sp(ct, e) * sp(Math.sin(ph), e);
    if (B) { const X = x, Y = y, Z = z; x = B[0][0] * X + B[1][0] * Y + B[2][0] * Z; y = B[0][1] * X + B[1][1] * Y + B[2][1] * Z; z = B[0][2] * X + B[1][2] * Y + B[2][2] * Z; }
    return [c[0] + x, c[1] + y, c[2] + z]; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) qo(ctx, P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), c);
}
function seg(ctx, a, b, t0, t1, hw, hd, e = 0.5) { // a rounded block along a→b (human metres)
  const u = nrm(sub(b, a)), s = nrm(crs(u, Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), t = crs(s, u);
  const p0 = mix(a, b, t0), p1 = mix(a, b, t1), L = Math.hypot(...sub(p1, p0));
  R(ctx, mix(p0, p1, 0.5), [hw, L / 2, hd], e, [s, u, t]);
}
function cylZ(ctx, cx, cy, z0, z1, r, n) { cx *= S; cy *= S; z0 *= S; z1 *= S; r *= S; const ctr = [cx, cy, (z0 + z1) / 2];
  for (let k = 0; k < n; k++) { const a0 = k / n * 6.283, a1 = (k + 1) / n * 6.283, A = [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r], C = [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r];
    qo(ctx, [A[0], A[1], z0], [C[0], C[1], z0], [C[0], C[1], z1], [A[0], A[1], z1], ctr);
    ctx.tri(cx, cy, z0, C[0], C[1], z0, A[0], A[1], z0); ctx.tri(cx, cy, z1, A[0], A[1], z1, C[0], C[1], z1); } }
function tube(ctx, pts, r, K) { // beads along a quadratic curve
  for (let i = 0; i < K; i++) { const t = i / (K - 1), q = mix(mix(pts[0], pts[1], t), mix(pts[1], pts[2], t), t); R(ctx, q, [r, r, r], 0.9); } }
const cloth = (ctx, col, tex = null) => { ctx.albedo(tex); ctx.color(col); ctx.metalness(0); ctx.roughness(0.92); };
const hard = (ctx, col, met = 0.1, rough = 0.55) => { ctx.albedo(null); ctx.color(col); ctx.metalness(met); ctx.roughness(rough); };
export function skeleton() {
  return { hips: { pivot: [0, H.hip, 0] }, torso: { parent: "hips", pivot: [0, H.chest, 0] }, head: { parent: "torso", pivot: [0, 1.6 * S, 0] },
    armL: { parent: "torso", pivot: [-0.27 * S, H.shoulder, 0] }, armR: { parent: "torso", pivot: [0.27 * S, H.shoulder, 0] }, gun: { parent: "armR", pivot: [H.gunX, H.gunY, 0] },
    legL: { parent: "hips", pivot: [-0.13 * S, H.hip, 0] }, legR: { parent: "hips", pivot: [0.13 * S, H.hip, 0] } };
}
const SH_R = [0.28, 1.45, 0.0], HAND_R = [GXh, GYh - 0.035, 0.07], SH_L = [-0.28, 1.45, 0.0], HAND_L = [GXh - 0.085, GYh + 0.085, -0.36];
export function geometry(ctx) {
  const lod = ctx.lod ?? 1, fine = lod <= 1, mid = lod <= 2;
  N = lod <= 1 ? 16 : lod <= 2 ? 10 : 6;
  ctx.smooth();
  if (lod >= 4) { // far: the silhouette alone
    cloth(ctx, PANTS); for (const [b, s] of [["legL", -1], ["legR", 1]]) { ctx.bone(b); R(ctx, [s * 0.13, 0.47, 0], [0.1, 0.45, 0.11], 0.6); }
    cloth(ctx, BLACK); ctx.bone("torso"); R(ctx, [0, 1.25, 0], [0.26, 0.3, 0.17], 0.7); R(ctx, [0, 1.48, 0.33], [0.18, 0.46, 0.13], 0.3);
    ctx.bone("head"); R(ctx, [0, 1.76, 0], [0.11, 0.15, 0.12], 0.8);
    for (const [b, A, Hd] of [["armL", SH_L, HAND_L], ["armR", SH_R, HAND_R]]) { ctx.bone(b); seg(ctx, A, Hd, 0, 1, 0.07, 0.07, 0.7); }
    ctx.bone("armR"); R(ctx, [GXh, GYh, -0.5], [0.06, 0.06, 0.6], 0.6); return; }

  // ── legs: black boots, baggy grey trousers, tan knee pads on black straps, a black thigh plate ──
  for (const [bone, s] of [["legL", -1], ["legR", 1]]) { ctx.bone(bone); const x = s * 0.13;
    cloth(ctx, PANTS); R(ctx, [x, 0.72, 0.0], [0.1, 0.21, 0.105], 0.75); R(ctx, [x, 0.34, 0.005], [0.083, 0.2, 0.088], 0.75); // thigh, shin
    if (mid) for (const y of [0.62, 0.42]) R(ctx, [x + s * 0.004, y, 0.0], [0.092, 0.018, 0.095], 0.8); // folds
    cloth(ctx, BLACK, RUB); R(ctx, [x, 0.16, -0.005], [0.074, 0.075, 0.08], 0.6); R(ctx, [x, 0.07, -0.04], [0.074, 0.06, 0.145], 0.5); // boot shaft, foot
    hard(ctx, "oklch(0.16 0.004 250)", 0, 0.9); R(ctx, [x, 0.018, -0.04], [0.08, 0.02, 0.153], 0.35); // sole
    if (mid) { hard(ctx, "oklch(0.3 0.005 250)", 0, 0.8); for (let i = 0; i < 3; i++) R(ctx, [x, 0.12 + i * 0.035, -0.078], [0.035, 0.006, 0.006], 0.6); } // laces
    cloth(ctx, TAN); R(ctx, [x, 0.52, -0.088], [0.072, 0.075, 0.035], 0.5); // knee pad
    cloth(ctx, BLACK); for (const y of [0.58, 0.47]) R(ctx, [x, y, -0.01], [0.093, 0.011, 0.1], 0.6); // its straps
    hard(ctx, BLACK, 0.2, 0.6); R(ctx, [x + s * 0.01, 0.76, -0.098], [0.068, 0.11, 0.022], 0.4); // thigh plate
    if (mid) { R(ctx, [x + s * 0.01, 0.68, -0.115], [0.05, 0.006, 0.006], 0.6); }
    if (s < 0) { cloth(ctx, TAN2); for (let i = 0; i < 3; i++) R(ctx, [x - 0.105, 0.68, -0.05 + i * 0.05], [0.025, 0.07, 0.022], 0.5); // drop-leg mag triple
      cloth(ctx, TAN); for (let i = 0; i < 3; i++) R(ctx, [x - 0.128, 0.75, -0.05 + i * 0.05], [0.006, 0.03, 0.02], 0.5);
      cloth(ctx, BLACK); R(ctx, [x, 0.8, 0], [0.105, 0.012, 0.11], 0.6); R(ctx, [x, 0.6, 0], [0.105, 0.012, 0.11], 0.6); }
    else if (mid) { cloth(ctx, "oklch(0.45 0.16 25)"); R(ctx, [x + 0.1, 0.78, -0.04], [0.02, 0.055, 0.024], 0.6); cloth(ctx, BLACK); R(ctx, [x + 0.1, 0.72, -0.04], [0.022, 0.012, 0.026], 0.6); } }

  // ── hips: grey seat, black belt, tan pouches all round ──
  ctx.bone("hips"); cloth(ctx, PANTS); R(ctx, [0, 0.89, 0.005], [0.23, 0.1, 0.13], 0.7);
  cloth(ctx, BLACK, RUB); R(ctx, [0, 0.975, 0], [0.245, 0.035, 0.145], 0.55);
  hard(ctx, SILV, 0.8, 0.35); R(ctx, [0, 0.975, -0.146], [0.03, 0.022, 0.006], 0.4); // buckle
  cloth(ctx, TAN);
  for (const [px, pz, w, d] of [[-0.15, -0.125, 0.05, 0.03], [0.23, -0.04, 0.03, 0.06], [-0.24, -0.02, 0.03, 0.06], [-0.11, 0.14, 0.06, 0.03], [0.11, 0.14, 0.06, 0.03], [0.2, 0.1, 0.035, 0.04]]) {
    R(ctx, [px, 0.92, pz], [w, 0.065, d], 0.5); if (mid) { cloth(ctx, TAN2); R(ctx, [px, 0.97, pz + Math.sign(pz) * 0.004], [w * 1.04, 0.02, d * 1.04], 0.5); cloth(ctx, TAN); } }
  if (mid) { R(ctx, [0.19, 0.84, -0.09], [0.05, 0.07, 0.035], 0.5); R(ctx, [0.13, 0.85, -0.12], [0.03, 0.06, 0.025], 0.5); } // the big hanging pouches front right

  // ── torso: bulky padded jacket, dark plate carrier, tan chest pouches, grey gaiter ──
  ctx.bone("torso"); cloth(ctx, JACK, RUB); R(ctx, [0, 1.25, 0], [0.24, 0.27, 0.16], 0.78);
  R(ctx, [0, 1.48, 0.01], [0.22, 0.07, 0.15], 0.75); // padded traps
  cloth(ctx, CARR); R(ctx, [0, 1.29, -0.115], [0.2, 0.17, 0.055], 0.38); R(ctx, [0, 1.31, 0.115], [0.2, 0.18, 0.05], 0.38); // front, back plate bags
  cloth(ctx, CARR); R(ctx, [0, 1.14, 0], [0.235, 0.05, 0.155], 0.5); // cummerbund
  for (const s of [-1, 1]) R(ctx, [s * 0.1, 1.47, -0.03], [0.04, 0.03, 0.13], 0.5); // shoulder straps
  cloth(ctx, TAN);
  for (const x of [-0.105, -0.035, 0.035, 0.105]) { R(ctx, [x, 1.2, -0.175], [0.032, 0.06, 0.026], 0.45); if (mid) { cloth(ctx, TAN2); R(ctx, [x, 1.25, -0.2], [0.03, 0.016, 0.006], 0.5); cloth(ctx, TAN); } } // mag pouches
  R(ctx, [-0.09, 1.36, -0.172], [0.06, 0.038, 0.02], 0.45); R(ctx, [0.21, 1.14, -0.06], [0.03, 0.05, 0.05], 0.5); R(ctx, [-0.21, 1.14, -0.06], [0.03, 0.05, 0.05], 0.5); // admin, side pouches
  if (mid) { cloth(ctx, "oklch(0.35 0.004 250)"); R(ctx, [0.1, 1.38, -0.175], [0.035, 0.05, 0.02], 0.4); hard(ctx, BLACK); seg(ctx, [0.115, 1.42, -0.18], [0.12, 1.5, -0.17], 0, 1, 0.006, 0.006, 0.8); } // radio on the chest
  cloth(ctx, MASK); R(ctx, [0, 1.56, -0.005], [0.12, 0.055, 0.115], 0.85); // neck gaiter
  if (mid) { cloth(ctx, "oklch(0.52 0.004 250)"); R(ctx, [0, 1.535, -0.06], [0.1, 0.035, 0.07], 0.85); }

  // the pack: a giant black hard case on a grey-green frame, tan straps wrapped round
  hard(ctx, FRAME, 0.5, 0.5);
  for (const s of [-1, 1]) { seg(ctx, [s * 0.18, 0.96, 0.2], [s * 0.18, 1.98, 0.2], 0, 1, 0.014, 0.014, 0.6); seg(ctx, [s * 0.18, 1.5, 0.19], [s * 0.15, 1.46, 0.12], 0, 1, 0.014, 0.014, 0.6); }
  R(ctx, [0, 0.975, 0.33], [0.2, 0.012, 0.135], 0.35); R(ctx, [0, 1.06, 0.2], [0.19, 0.012, 0.015], 0.5); // bottom shelf, cross bar
  for (const s of [-1, 1]) seg(ctx, [s * 0.18, 0.98, 0.46], [s * 0.18, 1.12, 0.2], 0, 1, 0.012, 0.012, 0.6); // shelf braces
  hard(ctx, "oklch(0.2 0.004 250)", 0.05, 0.62); R(ctx, [0, 1.48, 0.33], [0.175, 0.47, 0.12], 0.22); // the case
  if (mid) { for (const y of [1.06, 1.3, 1.62, 1.9]) R(ctx, [0, y, 0.33], [0.181, 0.012, 0.126], 0.3); // ribs
    for (const y of [1.3, 1.62]) for (const s of [-1, 1]) R(ctx, [s * 0.18, y + 0.06, 0.33], [0.012, 0.035, 0.03], 0.4); } // latches
  if (fine) { hard(ctx, "oklch(0.75 0.005 250)", 0, 0.7); R(ctx, [0.07, 1.85, 0.452], [0.04, 0.012, 0.002], 0.3); }
  cloth(ctx, TAN);
  for (const s of [-1, 1]) R(ctx, [s * 0.09, 1.48, 0.455], [0.016, 0.47, 0.004], 0.3); // vertical straps on the back
  for (const y of [1.2, 1.74]) R(ctx, [0, y, 0.33], [0.182, 0.014, 0.127], 0.3); // wraps
  if (mid) { seg(ctx, [-0.17, 1.9, 0.456], [0.17, 1.14, 0.456], 0, 1, 0.014, 0.003, 0.3); seg(ctx, [0.17, 1.9, 0.456], [-0.05, 1.6, 0.456], 0, 1, 0.014, 0.003, 0.3); }
  // the feed hose from the case to the gun
  hard(ctx, "oklch(0.18 0.004 250)", 0.1, 0.7); tube(ctx, [[0.16, 1.04, 0.28], [0.32, 0.92, 0.2], [GXh + 0.01, GYh - 0.02, 0.1]], 0.022, mid ? 16 : 8);

  // ── head: grey balaclava, black goggles, grey helmet with a flipped-up quad NVG ──
  ctx.bone("head"); cloth(ctx, MASK); R(ctx, [0, 1.68, -0.012], [0.085, 0.1, 0.095], 0.82);
  hard(ctx, BLACK, 0.1, 0.5); R(ctx, [0, 1.718, -0.008], [0.093, 0.024, 0.1], 0.7); // goggle band
  hard(ctx, "oklch(0.12 0.01 250)", 0.6, 0.12); for (const s of [-1, 1]) R(ctx, [s * 0.038, 1.716, -0.097], [0.034, 0.026, 0.016], 0.6); // lenses
  hard(ctx, HELM, 0.15, 0.6); R(ctx, [0, 1.79, 0.0], [0.112, 0.08, 0.122], 0.66); R(ctx, [0, 1.765, 0.005], [0.116, 0.02, 0.126], 0.7); // shell, rim
  for (const s of [-1, 1]) { hard(ctx, BLACK, 0.3, 0.5); R(ctx, [s * 0.113, 1.775, 0.0], [0.012, 0.022, 0.07], 0.4); } // rails
  if (mid) { hard(ctx, "oklch(0.32 0.005 250)", 0.2, 0.5); R(ctx, [0, 1.835, 0.1], [0.04, 0.025, 0.02], 0.4); } // counterweight
  hard(ctx, BLACK, 0.4, 0.45); R(ctx, [0, 1.83, -0.11], [0.028, 0.026, 0.016], 0.4); seg(ctx, [0, 1.83, -0.11], [0, 1.88, -0.085], 0, 1, 0.012, 0.01, 0.5); // mount, arm
  R(ctx, [0, 1.895, -0.08], [0.06, 0.018, 0.022], 0.45); // NVG bridge
  for (const x of [-0.05, -0.018, 0.018, 0.05]) R(ctx, [x, 1.925, -0.075 + Math.abs(x) * 0.2], [0.014, 0.026, 0.014], 0.9); // four tubes pointing up
  if (mid) { hard(ctx, "oklch(0.3 0.05 150)", 0.3, 0.2); for (const x of [-0.05, -0.018, 0.018, 0.05]) R(ctx, [x, 1.952, -0.075 + Math.abs(x) * 0.2], [0.011, 0.003, 0.011], 0.9); }

  // ── arms: huge padded shoulder pads with a round grey patch, black sleeves, gauntlets, gloves ──
  for (const [bone, s, A, Hd] of [["armR", 1, SH_R, HAND_R], ["armL", -1, SH_L, HAND_L]]) { ctx.bone(bone);
    cloth(ctx, JACK, RUB); seg(ctx, A, Hd, 0.08, 0.92, 0.062, 0.062, 0.75); // sleeve
    cloth(ctx, BLACK, RUB); R(ctx, [s * 0.3, 1.46, 0], [0.085, 0.095, 0.105], 0.78); // pad
    cloth(ctx, "oklch(0.5 0.004 250)"); R(ctx, [s * 0.383, 1.45, -0.01], [0.006, 0.045, 0.045], 1); // patch
    if (mid) { cloth(ctx, "oklch(0.25 0.004 250)"); R(ctx, [s * 0.388, 1.452, -0.01], [0.003, 0.025, 0.012], 0.8); R(ctx, [s * 0.388, 1.465, -0.01], [0.003, 0.008, 0.024], 0.8); } // its mark
    hard(ctx, BLACK, 0.25, 0.55); seg(ctx, A, Hd, 0.32, 0.55, 0.07, 0.07, 0.55); seg(ctx, A, Hd, 0.6, 0.86, 0.072, 0.072, 0.5); // elbow cop, gauntlet
    if (mid) { cloth(ctx, TAN); seg(ctx, A, Hd, 0.56, 0.6, 0.074, 0.074, 0.7); }
    cloth(ctx, "oklch(0.17 0.004 250)", RUB); R(ctx, Hd, [0.045, 0.045, 0.05], 0.6); // glove
    if (mid) for (let i = 0; i < 4; i++) R(ctx, [Hd[0] - 0.03 + i * 0.02, Hd[1] + 0.03, Hd[2] - 0.02], [0.011, 0.02, 0.014], 0.8); } // knuckles
  ctx.bone("armL"); hard(ctx, BLACK, 0.2, 0.5); seg(ctx, [-0.2, 1.47, 0.12], [-0.23, 1.92, 0.16], 0, 1, 0.006, 0.006, 0.8); // antenna

  // ── the minigun on the right arm; barrels spin on bone "gun" ──
  ctx.bone("armR"); hard(ctx, GUNM, 0.75, 0.4);
  R(ctx, [GXh, GYh, -0.05], [0.058, 0.07, 0.16], 0.35); // receiver
  R(ctx, [GXh, GYh - 0.06, 0.07], [0.022, 0.05, 0.03], 0.5); // rear grip
  cylZ(ctx, GXh, GYh, -0.3, -0.19, 0.068, N); // motor housing
  R(ctx, [GXh, GYh + 0.085, -0.08], [0.012, 0.01, 0.09], 0.6); for (const z of [-0.15, 0.0]) R(ctx, [GXh, GYh + 0.075, z], [0.01, 0.018, 0.01], 0.6); // carry handle
  seg(ctx, [GXh - 0.04, GYh + 0.02, -0.36], [HAND_L[0], HAND_L[1], HAND_L[2]], 0, 1, 0.014, 0.014, 0.6); // front handle for the left fist
  if (mid) { hard(ctx, SILV, 0.85, 0.3); R(ctx, [GXh + 0.059, GYh + 0.01, -0.05], [0.003, 0.03, 0.08], 0.4); }
  ctx.bone("gun"); hard(ctx, GUNM, 0.85, 0.32);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; cylZ(ctx, GXh + Math.cos(a) * 0.036, GYh + Math.sin(a) * 0.036, -1.12, -0.28, 0.0125, mid ? 8 : 5); }
  cylZ(ctx, GXh, GYh, -1.0, -0.3, 0.012, 6); // spindle
  hard(ctx, SILV, 0.9, 0.25); cylZ(ctx, GXh, GYh, -0.78, -0.74, 0.058, N); cylZ(ctx, GXh, GYh, -1.12, -1.06, 0.056, N); // clamps
}
export function collider() {
  return [{ kind: "box", width: 2.8, height: 7.0, depth: 2.6, center: [0, 3.5, 0.45] }];
}
