// The referee: teams, seats for bots, tickets, rounds to 3, the kill feed.
// phase: waiting (a press of FIRE starts) → live → ending (5 s) → live … → over (a press starts again).
import C from "./scripts/lib/data/combat.yml";
export const cadence = "200ms";
const other = (t) => (t === "blue" ? "red" : "blue");
function startRound(ctx, fresh) {
  const s = ctx.place.state;
  if (fresh) { s.wins = { blue: 0, red: 0 }; s.round = 0; }
  s.round = (s.round ?? 0) + 1; s.roundId = (s.roundId ?? 0) + 1;
  s.tickets = { blue: C.tickets, red: C.tickets };
  s.phase = "live"; s.winner = null; s.startedAt = ctx.now();
}
export function tick(ctx) {
  const s = ctx.place.state, now = ctx.now();
  s.phase ??= "waiting"; s.wins ??= { blue: 0, red: 0 }; s.tickets ??= { blue: C.tickets, red: C.tickets }; s.feed ??= [];
  // teams: the side with fewer people
  const humans = { blue: 0, red: 0 };
  for (const p of ctx.place.players) if (p.state.team && !p.state.observer) humans[p.state.team]++;
  for (const p of ctx.place.players) if (!p.state.team && !p.state.observer) { const t = humans.blue <= humans.red ? "blue" : "red"; p.state.team = t; humans[t]++; }
  const seats = { blue: Math.max(0, C.teamSize - humans.blue), red: Math.max(0, C.teamSize - humans.red) };
  if (!s.seats || s.seats.blue !== seats.blue || s.seats.red !== seats.red) s.seats = seats;
  // the stop button: anyone ends the running match, back to waiting
  if (s.phase === "live" || s.phase === "ending") {
    for (const c of ctx.changed("place.players.*.state.stopAt")) if (c.value && c.value > (s.startedAt ?? 0)) {
      s.phase = "waiting"; s.waitSince = now; s.winner = null; s.wins = { blue: 0, red: 0 }; s.round = 0;
      s.tickets = { blue: C.tickets, red: C.tickets };
      const who = ctx.place.players.find((p) => p.id === c.path.split(".")[2]);
      s.feed = [...s.feed.slice(-4), { at: now, k: who?.displayName ?? "—", kt: who?.state.team ?? "blue", v: "матч остановлен", vt: who?.state.team ?? "blue" }];
      return;
    }
  }
  // the first press
  if (s.phase === "waiting" || s.phase === "over") {
    for (const c of ctx.changed("place.players.*.state.ready")) if (c.value && c.value > (s.waitSince ?? -1)) { startRound(ctx, true); break; }
    return;
  }
  // deaths, from people and bots alike
  const deaths = [...ctx.changed("place.players.*.state.deaths"), ...ctx.changed("place.objects.*.state.deaths")];
  for (const c of deaths) {
    if (!(c.value > (c.prev ?? 0))) continue;
    const id = c.path.split(".")[2], v = ctx.place.players.find((p) => p.id === id) ?? ctx.place.objects[id];
    if (!v) continue;
    const vt = v.state.team, k = v.state.killedBy ?? v.state.lastBy;
    if (s.phase === "live" && vt) s.tickets = { ...s.tickets, [vt]: Math.max(0, s.tickets[vt] - 1) };
    s.feed = [...s.feed.slice(-4), { at: now, k: k?.name ?? "—", kt: k?.team ?? other(vt), v: v.displayName ?? v.state.name ?? "?", vt, head: !!k?.head }];
  }
  if (s.phase === "live") {
    const loser = s.tickets.blue <= 0 ? "blue" : s.tickets.red <= 0 ? "red" : null;
    if (loser) {
      const w = other(loser);
      s.winner = w; s.wins = { ...s.wins, [w]: s.wins[w] + 1 }; s.phase = "ending"; s.endAt = now + 5000;
      ctx.emit("slowMo", { scale: 0.4, duration: 1.2 }, { audience: "all" });
      ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-round-end-radio-sting.mp3", volume: 0.8 }, { audience: "all" });
    }
  } else if (s.phase === "ending" && now >= s.endAt) {
    if (s.wins[s.winner] >= C.roundsToWin) { s.phase = "over"; s.waitSince = now; }
    else startRound(ctx, false);
  }
}
