// Round first-person hands for the carbine: every finger three tapered phalanges with knuckle joints and a
// leather tip, a padded back of the hand, a thumb that opposes, a wrist, a cuff and a round sleeve to the elbow.
// Gun space: −Z forward, origin at the grip. Low facet counts (7 sides): the viewmodel is always close.
import { blob } from "./shapes.js";
const S = 7;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// a tapered tube from a (radius ra) to b (radius rb); squash flattens it across `flat` (a palm, a sleeve)
export function tube(ctx, a, b, ra, rb, squash = 1, seg = S) {
  const d = nrm(sub(b, a)), ref = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = nrm(crs(d, ref)), v = crs(d, u);
  const ring = (c, r, t) => { const ang = (t / seg) * Math.PI * 2, cu = Math.cos(ang) * r, sv = Math.sin(ang) * r * squash; return [c[0] + u[0] * cu + v[0] * sv, c[1] + u[1] * cu + v[1] * sv, c[2] + u[2] * cu + v[2] * sv]; };
  for (let i = 0; i < seg; i++) {
    const p0 = ring(a, ra, i), p1 = ring(a, ra, i + 1), q0 = ring(b, rb, i), q1 = ring(b, rb, i + 1);
    ctx.quad(...p0, ...p1, ...q1, ...q0);
  }
}
export const ball = (ctx, p, r, sq = [1, 1, 1]) => blob(ctx, p[0], p[1], p[2], r * sq[0], r * sq[1], r * sq[2], S, 4);
// a finger along pts (4 points: knuckle, two joints, tip), radius r tapering 12% a phalanx
export function finger(ctx, pts, r, glove, tip) {
  for (let i = 0; i < pts.length - 1; i++) {
    const r0 = r * (1 - 0.12 * i), r1 = r * (1 - 0.12 * (i + 1));
    ctx.color(i === pts.length - 2 ? tip : glove);
    tube(ctx, pts[i], pts[i + 1], r0, r1);
    ctx.color(i === 0 ? glove : glove); ball(ctx, pts[i], r0 * 1.06);
  }
  ctx.color(tip); ball(ctx, pts[pts.length - 1], r * 0.64);
}
const C = { glove: "#7d6b4d", tip: "#5a4a35", pad: "#2f2a22", cuff: "#2a2921", sleeve: "#5f5d42", sleeve2: "#4c4a35" };
export function leftHand(ctx, fine) {
  ctx.metalness(0); ctx.roughness(0.88);
  // back of the hand along the left side of the handguard, palm curling under it
  ctx.color(C.glove); ball(ctx, [-0.05, 0.022, -0.27], 0.05, [0.4, 0.75, 1]);
  ball(ctx, [-0.028, -0.012, -0.27], 0.045, [0.65, 0.35, 1]);
  ctx.color(C.pad); if (fine) ball(ctx, [-0.064, 0.035, -0.282], 0.03, [0.25, 0.55, 1.1]);  // knuckle armour
  // four fingers from the knuckle row (left-top) over the top of the handguard and down the right side
  for (let i = 0; i < 4; i++) {
    const z = -0.31 + i * 0.022, k = i === 3 ? 0.82 : i === 0 ? 0.95 : 1, r = i === 3 ? 0.0078 : 0.0088;
    finger(ctx, [[-0.046, 0.058, z], [-0.012, 0.083 * (0.97 + 0.03 * k), z - 0.002], [0.026, 0.078, z - 0.003], [0.041, 0.044 + (1 - k) * 0.03, z - 0.004]], r, C.glove, C.tip);
  }
  // thumb: from the heel of the palm under the handguard, forward along its left lower edge
  finger(ctx, [[-0.036, -0.02, -0.235], [-0.03, -0.012, -0.275], [-0.036, 0.0, -0.31], [-0.04, 0.012, -0.335]], 0.0105, C.glove, C.tip);
  // wrist, cuff, forearm sleeve to the elbow
  ctx.color(C.glove); tube(ctx, [-0.05, 0.005, -0.235], [-0.07, -0.01, -0.19], 0.03, 0.028, 0.75);
  ctx.color(C.cuff); tube(ctx, [-0.072, -0.012, -0.2], [-0.08, -0.02, -0.17], 0.033, 0.034, 0.8);
  ctx.color(C.sleeve); tube(ctx, [-0.078, -0.018, -0.18], [-0.165, -0.13, 0.18], 0.036, 0.048, 0.85);
  ctx.color(C.sleeve2); ball(ctx, [-0.165, -0.13, 0.18], 0.048, [1, 0.85, 1]);
  tube(ctx, [-0.165, -0.13, 0.18], [-0.2, -0.26, 0.42], 0.05, 0.058, 0.9);
  // watch on the wrist
  ctx.color("#151515"); tube(ctx, [-0.074, -0.014, -0.19], [-0.076, -0.016, -0.178], 0.031, 0.031, 0.8);
  ctx.metalness(0.6); ctx.color("#222"); ball(ctx, [-0.105, -0.014, -0.184], 0.011, [0.45, 1, 1]);
  ctx.metalness(0); ctx.color("#2e3a2c"); ctx.emissive("#3f6a3f"); ball(ctx, [-0.109, -0.014, -0.184], 0.008, [0.3, 1, 1]); ctx.emissive(null);
}
export function rightHand(ctx, fine) {
  ctx.metalness(0); ctx.roughness(0.88);
  // back of the hand on the right of the grip, the palm wrapped behind it
  ctx.color(C.glove); ball(ctx, [0.03, -0.068, 0.118], 0.05, [0.38, 0.9, 0.75]);
  ball(ctx, [0.006, -0.07, 0.14], 0.042, [0.7, 0.95, 0.45]);
  ctx.color(C.pad); if (fine) ball(ctx, [0.046, -0.06, 0.112], 0.03, [0.22, 0.8, 0.6]);
  // middle, ring, little finger round the front of the grip to its left side
  const ys = [-0.054, -0.077, -0.099];
  ys.forEach((y, i) => {
    const r = i === 2 ? 0.0078 : 0.0088, rk = y * 0.25; // the grip rakes back as it goes down
    finger(ctx, [[0.032, y, 0.088 + rk], [0.016, y, 0.06 + rk], [-0.016, y, 0.062 + rk], [-0.026, y, 0.085 + rk]], r, C.glove, C.tip);
  });
  // index finger straight along the receiver, off the trigger
  finger(ctx, [[0.028, -0.034, 0.085], [0.024, -0.03, 0.05], [0.021, -0.028, 0.02], [0.02, -0.027, -0.004]], 0.0088, C.glove, C.tip);
  // thumb wrapped over to the left of the receiver
  finger(ctx, [[0.004, -0.045, 0.142], [-0.022, -0.026, 0.118], [-0.03, -0.01, 0.092], [-0.031, -0.003, 0.068]], 0.0105, C.glove, C.tip);
  // wrist, cuff, sleeve to the elbow
  ctx.color(C.glove); tube(ctx, [0.018, -0.09, 0.15], [0.026, -0.115, 0.185], 0.032, 0.03, 0.75);
  ctx.color(C.cuff); tube(ctx, [0.026, -0.112, 0.18], [0.032, -0.128, 0.215], 0.035, 0.036, 0.8);
  ctx.color(C.sleeve); tube(ctx, [0.03, -0.124, 0.205], [0.085, -0.22, 0.5], 0.038, 0.05, 0.85);
  ctx.color(C.sleeve2); ball(ctx, [0.085, -0.22, 0.5], 0.05, [1, 0.85, 1]);
  tube(ctx, [0.085, -0.22, 0.5], [0.13, -0.32, 0.68], 0.052, 0.06, 0.9);
}
