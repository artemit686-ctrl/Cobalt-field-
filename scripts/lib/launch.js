// ЗАПУСК (creator 2026-12-02): a 5-hour countdown from 00:00 UTC (03:00 his time); every mode is locked till it ends. The creator himself is never locked.
export const LAUNCH = { start: Date.UTC(2026, 11, 2, 0, 0, 0), hours: 5, dev: "pa_9de45b835f50d39793df38dc9b01b2e4" };
LAUNCH.end = LAUNCH.start + LAUNCH.hours * 3600000;
export const launchLeft = (t = Date.now()) => Math.max(0, Math.min(LAUNCH.end - t, LAUNCH.hours * 3600000)); // a real clock players read
export const modesLocked = (player, t = Date.now()) => t < LAUNCH.end && player?.userId !== LAUNCH.dev;
export const hms = (ms) => { const s = Math.ceil(ms / 1000), p = (n) => String(n).padStart(2, "0"); return `${p(Math.floor(s / 3600))}:${p(Math.floor(s % 3600 / 60))}:${p(s % 60)}`; };
