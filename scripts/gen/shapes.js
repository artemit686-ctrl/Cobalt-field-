// Shared emitters for the world's hard-surface pieces: axis boxes and z-axis cylinders.
export function box(ctx, x0, y0, z0, x1, y1, z1) {
  ctx.quad(x0, y1, z0, x0, y1, z1, x1, y1, z1, x1, y1, z0); // +y
  ctx.quad(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1); // -y
  ctx.quad(x1, y0, z0, x1, y1, z0, x1, y1, z1, x1, y0, z1); // +x
  ctx.quad(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0); // -x
  ctx.quad(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1); // +z
  ctx.quad(x0, y0, z0, x0, y1, z0, x1, y1, z0, x1, y0, z0); // -z
}
// cylinder along z, centre (cx, cy), radius r, from z0 to z1 (z0 < z1)
export function cylZ(ctx, cx, cy, r, z0, z1, seg = 10, caps = true) {
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2;
    const ax = cx + Math.cos(a) * r, ay = cy + Math.sin(a) * r, bx = cx + Math.cos(b) * r, by = cy + Math.sin(b) * r;
    ctx.quad(ax, ay, z0, bx, by, z0, bx, by, z1, ax, ay, z1);
    if (caps) { ctx.tri(cx, cy, z1, ax, ay, z1, bx, by, z1); ctx.tri(cx, cy, z0, bx, by, z0, ax, ay, z0); }
  }
}
// cylinder along y
export function cylY(ctx, cx, cz, r, y0, y1, seg = 10) {
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2;
    const ax = cx + Math.cos(a) * r, az = cz + Math.sin(a) * r, bx = cx + Math.cos(b) * r, bz = cz + Math.sin(b) * r;
    ctx.quad(ax, y0, az, ax, y1, az, bx, y1, bz, bx, y0, bz);
    ctx.tri(cx, y1, cz, bx, y1, bz, ax, y1, az);
  }
}
// squashed ellipsoid (a sandbag, a helmet)
export function blob(ctx, cx, cy, cz, rx, ry, rz, seg = 8, rings = 5, top = 1) {
  const P = (i, j) => { const th = (j / rings) * Math.PI * top - Math.PI / 2 * (top === 1 ? 1 : 0), ph = (i / seg) * Math.PI * 2; const t = top === 1 ? th : (j / rings) * Math.PI / 2; return [cx + Math.cos(t) * Math.cos(ph) * rx, cy + Math.sin(t) * ry, cz + Math.cos(t) * Math.sin(ph) * rz]; };
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
    ctx.quad(...a, ...d, ...c, ...b);
  }
}
