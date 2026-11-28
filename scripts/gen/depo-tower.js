// Signal tower (пост ЭЦ): brick ground floor with a door (−z), a glazed timber cabin above (floor 3.3),
// an outside steel stair up the +x side to a landing and the cabin door, a hipped roof. Local x,z −2.5..2.5.
import { box } from "./shapes.js";
import { archWall, archWallCollider, cb, tex, BRICK, WOOD, STEEL } from "./depo-lib.js";
const S = 2.5, F = 3.3, CH = 2.7, T = 0.25;
const STEPS = 16, RISE = F / STEPS, RUN = 0.3;
const stepBox = (i) => cb(2.6, 0, 3.6 - i * RUN - RUN, 3.6, (i + 1) * RISE, 3.6 - i * RUN);
export function geometry(ctx) {
  const fine = ctx.lod <= 2, b = tex(ctx, BRICK);
  ctx.roughness(0.95); ctx.albedo(b); ctx.color(b ? "oklch(0.84 0.04 40)" : "oklch(0.48 0.08 35)");
  const door = [{ m: 0, w: 1.2, spring: 2.2, arch: false }], win = [{ m: 0, w: 1.4, y0: 1.1, spring: 2.0 }];
  archWall(ctx, "x", -S, -S, S, F, T, door, fine);
  archWall(ctx, "x", S, -S, S, F, T, win, fine);
  archWall(ctx, "z", -S, -S + T / 2, S - T / 2, F, T, win, fine);
  archWall(ctx, "z", S, -S + T / 2, S - T / 2, F, T, [], fine);
  ctx.albedo(null); ctx.color("oklch(0.6 0.01 250)"); box(ctx, -S - 0.3, F - 0.05, -S - 0.3, S + 0.3, F + 0.15, S + 0.3); // floor slab
  // cabin: timber dado, posts, glazing
  ctx.albedo(tex(ctx, WOOD, 1)); ctx.color("oklch(0.62 0.05 150)");
  const y0 = F + 0.15, wy = y0 + 1.0, top = y0 + CH;
  for (const s of [-1, 1]) {
    box(ctx, -S, y0, s * S - T / 2, S, wy, s * S + T / 2);
    if (s > 0) box(ctx, s * S - T / 2, y0, -S, s * S + T / 2, wy, S); else box(ctx, s * S - T / 2, y0, -S, s * S + T / 2, wy, S);
    box(ctx, -S, top - 0.35, s * S - T / 2, S, top, s * S + T / 2); box(ctx, s * S - T / 2, top - 0.35, -S, s * S + T / 2, top, S);
  }
  for (const x of [-S, -0.8, 0.8, S]) for (const z of [-S, S]) { box(ctx, x - 0.08, wy, z - 0.1, x + 0.08, top, z + 0.1); box(ctx, z - 0.1, wy, x - 0.08, z + 0.1, top, x + 0.08); }
  ctx.albedo(null);
  ctx.color("oklch(0.5 0.03 230)"); ctx.metalness(0.8); ctx.roughness(0.15);
  for (const s of [-1, 1]) { box(ctx, -S, wy, s * S - 0.02, S, top - 0.35, s * S + 0.02); if (s < 0) box(ctx, s * S - 0.02, wy, -S, s * S + 0.02, top - 0.35, S); }
  box(ctx, S - 0.02, wy, -1.2, S + 0.02, top - 0.35, S); // the +x glazing, the door bay left open
  ctx.metalness(0.2); ctx.roughness(0.8);
  // hipped roof
  ctx.albedo(tex(ctx, STEEL)); ctx.color("oklch(0.45 0.03 240)");
  const R = S + 0.6, ry = top, ap = top + 1.3;
  ctx.tri(-R, ry, -R, 0, ap, 0, R, ry, -R); ctx.tri(R, ry, -R, 0, ap, 0, R, ry, R); ctx.tri(R, ry, R, 0, ap, 0, -R, ry, R); ctx.tri(-R, ry, R, 0, ap, 0, -R, ry, -R);
  ctx.quad(-R, ry, -R, R, ry, -R, R, ry, R, -R, ry, R);
  ctx.albedo(null);
  // signal desk inside, a warm lamp
  ctx.color("oklch(0.35 0.03 60)"); box(ctx, -2, y0, -2.2, 2, y0 + 0.9, -1.6);
  if (fine) { ctx.color("oklch(0.3 0.01 240)"); box(ctx, -1.8, y0 + 0.9, -2.2, 1.8, y0 + 1.4, -1.95); ctx.emissive(1.2, 0.2, 0.15); ctx.color("#ff4030"); for (let i = 0; i < 8; i++) box(ctx, -1.6 + i * 0.45, y0 + 1.15, -1.96, -1.5 + i * 0.45, y0 + 1.25, -1.94); ctx.emissive(null); }
  ctx.emissive(2.5, 1.6, 0.7); ctx.color("#ffc070"); box(ctx, -0.15, top - 0.5, -0.15, 0.15, top - 0.42, 0.15); ctx.emissive(null);
  // outside stair and landing, steel
  ctx.color("oklch(0.3 0.03 40)"); ctx.metalness(0.5);
  for (let i = 0; i < STEPS; i++) { const z1 = 3.6 - i * RUN; box(ctx, 2.65, (i + 1) * RISE - 0.06, z1 - RUN, 3.55, (i + 1) * RISE, z1); }
  box(ctx, 2.6, F - 0.06 + 0.15, -2.4, 3.6, F + 0.15, -1.2 + 0.0); // landing
  box(ctx, 3.55, 0, -2.4, 3.6, F + 1.15, 3.6 - 0.05 * 0); // outer stringer + rail panel
  ctx.metalness(0);
  // name board
  if (fine) { ctx.color("oklch(0.92 0.01 90)"); box(ctx, -1.6, F - 0.9, -S - 0.16, 1.6, F - 0.4, -S - 0.13); ctx.color("oklch(0.25 0.03 260)"); for (let i = 0; i < 6; i++) box(ctx, -1.35 + i * 0.47, F - 0.8, -S - 0.17, -1.05 + i * 0.47, F - 0.5, -S - 0.16); }
}
export function collider() {
  const door = [{ m: 0, w: 1.2, spring: 2.2, arch: false }];
  const y0 = F + 0.15;
  return [
    ...archWallCollider("x", -S, -S, S, F, T, door),
    cb(-S, 0, S - T / 2, S, F, S + T / 2), cb(-S - T / 2, 0, -S, -S + T / 2, F, S), cb(S - T / 2, 0, -S, S + T / 2, F, S),
    cb(-S - 0.3, F - 0.05, -S - 0.3, S + 0.3, F + 0.15, S + 0.3),
    cb(-S, y0, -S - T / 2, S, y0 + 1.0, -S + T / 2), cb(-S, y0, S - T / 2, S, y0 + 1.0, S + T / 2), cb(-S - T / 2, y0, -S, -S + T / 2, y0 + 1.0, S),
    cb(S - T / 2, y0, -1.2, S + T / 2, y0 + 1.0, S),
    cb(-2, y0, -2.2, 2, y0 + 0.9, -1.6),
    cb(-S - 0.6, y0 + CH, -S - 0.6, S + 0.6, y0 + CH + 0.3, S + 0.6),
    ...Array.from({ length: STEPS }, (_, i) => stepBox(i)),
    cb(2.6, F - 0.05, -2.4, 3.6, F + 0.15, -1.1), cb(3.55, 0, -2.4, 3.65, F + 1.15, 3.6),
  ];
}
