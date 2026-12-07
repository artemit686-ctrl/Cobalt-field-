// НУСА foliage cards: a twig spray on a see-through card, foot at the bottom centre. ?kind=needle | small
export const meta = { filter: "linear" };
export function texture(ctx) {
  const S = 128, g = ctx.canvas(S, S), R = () => ctx.random(), kind = ctx.params.kind ?? "needle";
  g.clearRect(0, 0, S, S);
  const twig = (x0, y0, a, len, depth) => {
    const x1 = x0 + Math.cos(a) * len, y1 = y0 - Math.sin(a) * len;
    g.strokeStyle = kind === "needle" ? "#3b2a1c" : "#4a3a2a"; g.lineWidth = Math.max(1, depth * 1.2);
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    const n = Math.floor(len / (kind === "needle" ? 2.2 : 7));
    for (let i = 1; i <= n; i++) {
      const t = i / n, px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t;
      if (kind === "needle") {
        for (const s of [-1, 1]) { const b = a + s * (0.9 + R() * 0.3), l = 7 + R() * 5 * (1 - t * 0.5);
          const v = 60 + R() * 50 | 0; g.strokeStyle = `rgb(${v * 0.45 | 0},${v + 20},${v * 0.55 | 0})`; g.lineWidth = 1.4;
          g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * l, py - Math.sin(b) * l); g.stroke(); }
      } else {
        for (const s of [-1, 1]) { if (R() < 0.25) continue; const b = a + s * (0.7 + R() * 0.5), l = 6 + R() * 4;
          const cx = px + Math.cos(b) * l, cy = py - Math.sin(b) * l, v = 0.75 + R() * 0.5;
          g.fillStyle = `rgb(${120 * v | 0},${150 * v | 0},${60 * v | 0})`;
          g.beginPath(); g.ellipse(cx, cy, 4.2, 2.6, -b, 0, 6.283); g.fill(); }
      }
    }
    if (depth > 1) for (let k = 0; k < 3; k++) { const t = 0.3 + k * 0.22; twig(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, a + (k % 2 ? 0.6 : -0.6) + (R() - 0.5) * 0.3, len * 0.45, depth - 1); }
  };
  twig(S / 2, S - 2, Math.PI / 2 + (R() - 0.5) * 0.1, S * 0.9, 2);
}
