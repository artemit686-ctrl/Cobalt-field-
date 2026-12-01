// ВЫХОДНЫЕ УДАЧИ: is it the weekend (by royale.yml weekend.tz), and how long until it starts or ends. A calendar is real time: Date.
import R from "./data/royale.yml";
const W = R.weekend ?? { mult: 2, tz: 3 };
export function weekend(nowMs = Date.now()) {
  const H = 3600000, D = 24 * H, off = (W.tz ?? 3) * H, t = nowMs + off;
  const day = new Date(t).getUTCDay(), dayStart = Math.floor(t / D) * D; // 0 Sun … 6 Sat
  if (day === 6 || day === 0) { const end = dayStart + (day === 6 ? 2 : 1) * D; return { on: true, mult: W.mult ?? 2, left: end - t }; }
  const start = dayStart + (6 - day) * D; return { on: false, mult: 1, left: start - t };
}
export const luck = () => weekend().mult;
export function span(ms) { const m = Math.max(0, Math.floor(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60; return d ? `${d}д ${h}ч ${mm}м` : `${h}ч ${mm}м`; }
