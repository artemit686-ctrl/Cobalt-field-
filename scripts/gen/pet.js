// КОМПАНЬОНЫ (creator 2026-12-01: «маленький щенок, маленький котёнок, тигр, лев, медведь»; «нормальные 3д модели»):
// one rigged quadruped, params.kind picks the beast. Every part is a smooth tube swept along its own path: torso with haunch, waist and ribcage,
// a neck rising into a skull and muzzle, legs with knee and hock, paws, ears by kind, a tail by kind, stripes and bellies painted per face.
// Front is −Z, feet on y 0, natural size (the owner's size slider scales the object). Bones: body, head, tail, fl/fr/bl/br.
const BLACK = "oklch(0.13 0.01 30)";
const K = {
  puppy:  { L: .34, R: .085, ry: .095, leg: .13, H: .088, snout: .065, sr: .042, ears: "flop",  tail: "up",   tl: .13, tr: .018,
            coat: "oklch(0.66 0.1 60)", acc: "oklch(0.94 0.02 85)", chest: true, paws: true, rise: 1.25, legR: 1.1 },
  kitten: { L: .26, R: .055, ry: .06, leg: .11, H: .062, snout: .022, sr: .028, ears: "point", tail: "lup",  tl: .2, eye: "oklch(0.7 0.15 140)", tr: .011,
            coat: "oklch(0.72 0.12 62)", acc: "oklch(0.95 0.02 85)", stripes: "oklch(0.52 0.12 48)", belly: true, paws: true, rise: 1.05, legR: .95 },
  tiger:  { L: 1.45, R: .3, ry: .33, leg: .52, H: .2, snout: .13, sr: .11, ears: "round", tail: "down", tl: 1.0, tr: .06,
            coat: "oklch(0.68 0.16 52)", acc: "oklch(0.95 0.02 85)", stripes: BLACK, belly: true, rise: .9, legR: 1 },
  lion:   { L: 1.5, R: .3, ry: .34, leg: .56, H: .21, snout: .15, sr: .115, ears: "round", tail: "tuft", tl: 1.0, tr: .05,
            coat: "oklch(0.73 0.1 76)", acc: "oklch(0.86 0.06 82)", mane: "oklch(0.42 0.09 50)", belly: true, rise: 1.0, legR: 1 },
  bear:   { L: 1.3, R: .4, ry: .42, leg: .42, H: .25, snout: .16, sr: .11, ears: "round", tail: "stub", tl: .1, tr: .07,
            coat: "oklch(0.36 0.06 50)", acc: "oklch(0.55 0.06 62)", hump: true, rise: .75, legR: 1.25 },
};
const spec = (ctx) => { const S = { ...(K[ctx.params?.kind] ?? K.puppy) }; S.by = S.leg + S.ry * 0.75; return S; };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// a tube through centres P with radii R ([rx, ry]); col(p) paints each face; caps close the ends
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
let SUB = 1; // sections between each given pair: curves stay round, paint lands in fine bands (set per lod in geometry)
function resample(P, R) {
  if (SUB <= 1 || P.length < 3) return [P, R];
  const oP = [], oR = [], g = (A, i) => A[Math.max(0, Math.min(A.length - 1, i))];
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < SUB; j++) { const t = j / SUB;
    oP.push([0, 1, 2].map((k) => cr(g(P, i - 1)[k], P[i][k], P[i + 1][k], g(P, i + 2)[k], t)));
    oR.push([0, 1].map((k) => Math.max(0.0005, cr(g(R, i - 1)[k], R[i][k], R[i + 1][k], g(R, i + 2)[k], t)))); }
  oP.push(P[P.length - 1]); oR.push(R[R.length - 1]); return [oP, oR];
}
function tube(ctx, P0, R0, n, col, capA = true, capB = true, bands = null) {
  const [P, R] = resample(P0, R0); const F = [];
  let side = null; // parallel-transported frame: no twist where a path turns vertical
  const rings = P.map((c, i) => {
    const t = norm(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]));
    if (!side) { const ref = Math.abs(t[1]) > 0.7 ? [0, 0, -1] : [0, 1, 0]; side = norm(cross(t, ref)); }
    else { const d = side[0] * t[0] + side[1] * t[1] + side[2] * t[2]; side = norm(sub(side, mul(t, d))); }
    const up = cross(side, t); F.push({ c, t, side, up, rx: R[i][0], ry: R[i][1] });
    return Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2; return add(c, add(mul(side, Math.cos(a) * R[i][0]), mul(up, Math.sin(a) * R[i][1]))); });
  });
  let last = null; const paint = (p) => { const c = col(p); if (c !== last) { ctx.color(c); last = c; } };
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % n], c = rings[i + 1][(k + 1) % n], d = rings[i + 1][k];
    paint(mul(add(add(a, b), add(c, d)), 0.25)); ctx.quad(...a, ...d, ...c, ...b);
  }
  const cap = (ring, c, end) => { paint(c); for (let k = 0; k < n; k++) { const p = ring[k], q = ring[(k + 1) % n]; end ? ctx.tri(...c, ...q, ...p) : ctx.tri(...c, ...p, ...q); } };
  if (capA) cap(rings[0], P[0], false);
  if (capB) cap(rings[rings.length - 1], P[P.length - 1], true);
  if (bands) for (const b of bands) band(ctx, F, b);
}
// a painted stroke lying 1.5 % proud of a tube: from angle a0 to a1 (90 = the tube's top) at fraction u along it, w wide at its belly,
// tapering to points at both ends and wavering a little along its length, the way a tiger's stripe does
function band(ctx, F, { u, a0, a1, w, col, seg = 10 }) {
  const f = u * (F.length - 1), i = Math.min(F.length - 2, Math.floor(f)), k = f - i, A = F[i], B = F[i + 1];
  const L = (p, q) => add(mul(p, 1 - k), mul(q, k));
  const c = L(A.c, B.c), t = norm(L(A.t, B.t)), side = norm(L(A.side, B.side)), up = norm(L(A.up, B.up)), rx = A.rx + (B.rx - A.rx) * k, ry = A.ry + (B.ry - A.ry) * k;
  ctx.color(col);
  const pt = (a, off) => { const r = a * Math.PI / 180; return add(add(c, mul(t, off)), add(mul(side, Math.cos(r) * rx * 1.015), mul(up, Math.sin(r) * ry * 1.015))); };
  for (let j = 0; j < seg; j++) {
    const s0 = j / seg, s1 = (j + 1) / seg, aa = a0 + (a1 - a0) * s0, ab = a0 + (a1 - a0) * s1;
    const h0 = w * Math.sin(Math.PI * s0) ** 0.7 / 2, h1 = w * Math.sin(Math.PI * s1) ** 0.7 / 2, d0 = w * 0.35 * Math.sin(s0 * 9 + u * 20), d1 = w * 0.35 * Math.sin(s1 * 9 + u * 20);
    const p = pt(aa, d0 - h0), q = pt(ab, d1 - h1), r = pt(ab, d1 + h1), o = pt(aa, d0 + h0);
    a1 > a0 ? ctx.quad(...p, ...o, ...r, ...q) : ctx.quad(...p, ...q, ...r, ...o);
  }
}
function ball(ctx, c, r, n, col) { // an ellipsoid as a tube pole to pole
  const P = [], R = [], m = Math.max(4, n >> 1);
  for (let j = 0; j <= m; j++) { const a = -Math.PI / 2 + j / m * Math.PI; P.push([c[0], c[1], c[2] + Math.sin(a) * r[2]]); const s = Math.max(0.001, Math.cos(a)); R.push([s * r[0], s * r[1]]); }
  tube(ctx, P, R, n, col, false, false);
}
function coat(S, part) {
  const sf = 6.5 / S.R;
  return (p) => {
    if (S.belly && (part === "torso" || part === "neck") && p[1] < S.by - S.ry * 0.4) return S.acc;
    if (S.chest && part !== "head" && part !== "tail" && (p[2] + S.L * 0.5) ** 2 / (S.L * 0.22) ** 2 + (p[1] - S.by + S.ry * 0.2) ** 2 / (S.ry * 0.75) ** 2 + p[0] ** 2 / (S.R * 0.7) ** 2 < 1) return S.acc;
    return S.coat;
  };
}
const legs = (S) => {
  const x = S.R * 0.5, zf = -S.L / 2 + S.R * 0.6, zb = S.L / 2 - S.R * 0.62, k = S.legR;
  return [
    ["fl", -x, zf, true], ["fr", x, zf, true], ["bl", -x, zb, false], ["br", x, zb, false],
  ].map(([b, lx, z, front]) => ({ b, front, top: [lx, S.by, z],
    P: front ? [[lx * 0.8, S.by + S.ry * 0.1, z], [lx * 1.02, S.leg * 0.55, z + S.L * 0.015], [lx, S.leg * 0.14, z], [lx, S.R * 0.16, z - S.L * 0.02]]
               : [[lx * 0.8, S.by + S.ry * 0.1, z], [lx * 1.02, S.leg * 0.66, z - S.L * 0.07], [lx, S.leg * 0.3, z + S.L * 0.045], [lx, S.R * 0.16, z + S.L * 0.02]],
    Rr: (front ? [.4, .27, .2, .19] : [.5, .33, .2, .19]).map((r) => [S.R * r * k, S.R * r * k * 1.1]) }));
};
const headC = (S) => [0, S.by + S.ry * S.rise, -S.L / 2 - S.H * 0.55];
export function skeleton(ctx) {
  const S = spec(ctx), out = { body: { pivot: [0, S.by, 0] }, head: { parent: "body", pivot: [0, S.by + S.ry * 0.5, -S.L / 2 + S.R * 0.2] }, tail: { parent: "body", pivot: [0, S.by + S.ry * 0.4, S.L / 2 - S.R * 0.1] } };
  for (const l of legs(S)) out[l.b] = { parent: "body", pivot: l.top };
  return out;
}
export function geometry(ctx) {
  const S = spec(ctx), lod = ctx.lod ?? 1, n = lod >= 4 ? 6 : lod >= 3 ? 10 : 14, R = S.R, ry = S.ry, H = S.H;
  SUB = lod >= 3 ? 1 : lod >= 2 ? 2 : 3;
  ctx.smooth(); ctx.roughness(0.92); ctx.metalness(0);
  // ── torso: rump, haunch, waist, ribcage, shoulders, neck root ──
  ctx.bone("body");
  const prof = [[0, .5, .5, .05], [.08, .8, .82, .02], [.22, 1, .98, 0], [.48, .86, .88, -.03], [.72, 1, 1.05, -.05], [.9, .96, S.hump ? 1.12 : 1, S.hump ? .1 : 0], [1, .6, .68, .2]];
  const tb = S.stripes ? Array.from({ length: 11 }, (_, i) => { const u = 0.12 + i * 0.075, j = Math.sin(i * 7.31) * 0.5 + 0.5;
    return [{ u, a0: 205 - j * 15, a1: 98 + j * 8, w: R * (0.11 + j * 0.06), col: S.stripes }, { u: u + 0.02, a0: -25 + j * 15, a1: 82 - j * 8, w: R * (0.11 + (1 - j) * 0.06), col: S.stripes }]; }).flat() : null;
  tube(ctx, prof.map(([u, , , dy]) => [0, S.by + dy * ry, S.L / 2 - u * S.L]), prof.map(([, sx, sy]) => [R * sx, ry * sy]), n, coat(S, "torso"), true, true, tb);
  // ── neck into the head ──
  const hc = headC(S);
  ctx.bone({ body: 0.5, head: 0.5 });
  tube(ctx, [[0, S.by + ry * 0.2, -S.L / 2 + R * 0.35], [0, S.by + ry * (0.35 + S.rise * 0.3), -S.L / 2 - H * 0.05], [0, hc[1] - H * 0.15, hc[2] + H * 0.45]],
    [[R * 0.62, ry * 0.66], [R * 0.56, ry * 0.58], [H * 0.72, H * 0.72]], n, coat(S, "neck"));
  // ── head: skull, brow, cheeks, muzzle, nose, eyes, ears ──
  ctx.bone("head");
  const hcol = coat(S, "head"), muz = (p) => p[2] < hc[2] - H * 0.75 && p[1] < hc[1] - H * 0.05 ? S.acc : hcol(p);
  tube(ctx, [add(hc, [0, 0.02 * H, H * 0.85]), add(hc, [0, 0.05 * H, H * 0.4]), hc, add(hc, [0, -0.04 * H, -H * 0.5]), add(hc, [0, -0.25 * H, -H * 0.82]), add(hc, [0, -0.3 * H, -H * 0.82 - S.snout * 0.6]), add(hc, [0, -0.32 * H, -H * 0.82 - S.snout])],
    [[H * 0.55, H * 0.5], [H * 0.92, H * 0.85], [H, H * 0.9], [H * 0.82, H * 0.74], [S.sr * 1.05, S.sr * 0.85], [S.sr * 0.92, S.sr * 0.72], [S.sr * 0.7, S.sr * 0.5]], n, muz, true, true,
    S.stripes ? [{ u: 0.12, a0: 60, a1: 120, w: H * 0.12, col: S.stripes }, { u: 0.2, a0: 70, a1: 110, w: H * 0.1, col: S.stripes }, { u: 0.28, a0: 78, a1: 102, w: H * 0.08, col: S.stripes },
      { u: 0.22, a0: 170, a1: 215, w: H * 0.1, col: S.stripes }, { u: 0.22, a0: 10, a1: -35, w: H * 0.1, col: S.stripes }, { u: 0.3, a0: 175, a1: 205, w: H * 0.08, col: S.stripes }, { u: 0.3, a0: 5, a1: -25, w: H * 0.08, col: S.stripes }] : null);
  const tip = add(hc, [0, -0.32 * H, -H * 0.82 - S.snout]);
  ball(ctx, add(tip, [0, -S.sr * 0.55, S.snout * 0.35]), [S.sr * 0.7, S.sr * 0.35, S.snout * 0.45], n, () => S.acc); // jaw
  ctx.roughness(0.35); ball(ctx, add(tip, [0, S.sr * 0.28, -S.sr * 0.08]), [S.sr * 0.42, S.sr * 0.3, S.sr * 0.25], Math.min(n, 8), () => BLACK);
  for (const sx of [-1, 1]) {
    const e = add(hc, [sx * H * 0.47, H * 0.18, -H * 0.84]);
    ball(ctx, e, [H * 0.15, H * 0.16, H * 0.1], Math.min(n, 8), () => S.eye ?? (S.stripes === BLACK ? "oklch(0.62 0.13 85)" : "oklch(0.2 0.03 50)"));
    ball(ctx, add(e, [sx * H * 0.01, 0, -H * 0.075]), [H * 0.07, H * 0.11, H * 0.04], 6, () => BLACK);
    if (lod < 4) ball(ctx, add(e, [sx * H * 0.03, H * 0.06, -H * 0.1]), [H * 0.03, H * 0.03, H * 0.02], 4, () => "oklch(0.98 0 0)");
  }
  ctx.roughness(0.92);
  for (const sx of [-1, 1]) {
    if (S.ears === "point") tube(ctx, [add(hc, [sx * H * 0.5, H * 0.62, H * 0.05]), add(hc, [sx * H * 0.55, H * 0.95, H * 0.08]), add(hc, [sx * H * 0.6, H * 1.25, H * 0.12])], [[H * 0.3, H * 0.12], [H * 0.18, H * 0.07], [0.001, 0.001]], Math.min(n, 8), (p) => p[1] > hc[1] + H * 1.15 ? S.stripes ?? S.coat : S.coat);
    else if (S.ears === "flop") tube(ctx, [add(hc, [sx * H * 0.75, H * 0.55, H * 0.15]), add(hc, [sx * H * 1.0, H * 0.25, H * 0.15]), add(hc, [sx * H * 1.05, -H * 0.2, H * 0.08]), add(hc, [sx * H * 0.98, -H * 0.42, H * 0.02])], [[H * 0.06, H * 0.22], [H * 0.07, H * 0.34], [H * 0.06, H * 0.3], [H * 0.03, H * 0.12]], Math.min(n, 8), () => "oklch(0.52 0.09 55)");
    else { const b = add(hc, [sx * H * 0.68, H * 0.72, H * 0.2]); tube(ctx, [b, add(b, [sx * H * 0.06, H * 0.2, 0]), add(b, [sx * H * 0.1, H * 0.32, 0])], [[H * 0.28, H * 0.12], [H * 0.26, H * 0.1], [H * 0.001, H * 0.001]], Math.min(n, 8), () => (S.stripes === BLACK ? BLACK : S.coat)); }
  }
  // ── lion's mane: a shaggy ruff of tufts round the skull and down the chest ──
  if (S.mane) {
    ball(ctx, add(hc, [0, -H * 0.15, H * 0.45]), [H * 1.6, H * 1.65, H * 1.15], n, () => S.mane);
    if (lod < 4) for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 16; i++) { // soft locks that sweep back, two rows, two shades
      const a = (i + ring * 0.5) / 16 * Math.PI * 2, j = Math.sin(i * 12.9898 + ring * 4.1) * 0.5 + 0.5, r0 = H * (1.25 + ring * 0.2), d = norm([Math.cos(a), Math.sin(a) * 1.05, 0.55 + ring * 0.35]);
      const b = add(hc, [Math.cos(a) * r0, Math.sin(a) * r0 * 1.05 - H * 0.15, H * (0.35 + ring * 0.35)]), L = H * (0.45 + j * 0.3);
      const shade = ring ? "oklch(0.36 0.08 45)" : S.mane;
      tube(ctx, [b, add(b, mul(d, L * 0.5)), add(add(b, mul(d, L)), [0, -L * 0.25, 0])], [[H * 0.28, H * 0.2], [H * 0.2, H * 0.15], [0.002, 0.002]], 6, () => shade, false, false);
    }
  }
  // ── legs with knee and hock, and padded paws ──
  for (const l of legs(S)) {
    ctx.bone(l.b);
    const lb = S.stripes ? [0.18, 0.32, 0.46, 0.6].map((u, i) => ({ u, a0: l.front ? -60 : 120, a1: l.front ? 60 + i * 10 : 240 - i * 10, w: R * 0.08, col: S.stripes })) : null;
    tube(ctx, l.P, l.Rr, n, coat(S, "leg"), true, true, lb);
    const f = l.P[3], rp = R * 0.24 * S.legR;
    ball(ctx, [f[0], rp * 0.62, f[2] - rp * 0.35], [rp * 1.15, rp * 0.62, rp * 1.45], n, () => (S.paws ? S.acc : S.coat));
  }
  // ── tail ──
  ctx.bone("tail");
  const t0 = [0, S.by + ry * 0.35, S.L / 2 - R * 0.1], L = S.tl, tc = coat(S, "tail");
  if (S.tail === "stub") ball(ctx, add(t0, [0, 0, R * 0.12]), [S.tr * 1.3, S.tr * 1.2, S.tr * 1.1], n, () => S.coat);
  else {
    const path = { up: [[0, 0, 0], [0, .45, .3], [0, .85, .38], [0, 1, .3]], lup: [[0, 0, 0], [0, .3, .25], [0, .65, .35], [0, .92, .28], [0, 1.02, .16]],
      down: [[0, 0, 0], [0, -.12, .28], [0, -.42, .48], [0, -.6, .62], [0, -.55, .82], [0, -.42, .9]], tuft: [[0, 0, 0], [0, -.12, .28], [0, -.42, .48], [0, -.6, .62], [0, -.56, .82], [0, -.46, .92]] }[S.tail];
    const P = path.map((q) => add(t0, mul(q, L))), Rr = path.map((_, i) => { const s = 1 - i / (path.length - 1) * 0.45; return [S.tr * s, S.tr * s]; });
    tube(ctx, P, Rr, Math.min(n, 9), tc, true, true, S.stripes ? [0.3, 0.45, 0.58, 0.7, 0.8, 0.9].map((u) => ({ u, a0: -175, a1: 175, w: S.tr * 0.9, col: S.stripes, seg: 12 })) : null);
    if (S.tail === "tuft") ball(ctx, P[P.length - 1], [S.tr * 1.6, S.tr * 1.6, S.tr * 2.2], Math.min(n, 9), () => S.mane);
    if (S.tail === "lup" && S.stripes) ball(ctx, P[P.length - 1], [S.tr * 0.7, S.tr * 0.7, S.tr * 0.7], 6, () => S.stripes);
  }
  ctx.bone(null);
}
