// НУСА (CONFLICT ZONE raid, creator 2026-12-07): the shared referee runs the raiders; the map's own life rides beside it:
// crater drills and infected beasts (scripts/nusa/fauna.js), four roaming bosses (scripts/nusa/bosses.js),
// the advanced-only dungeon with the juggernaut (scripts/nusa/dungeon.js). Each module exports tick(ctx) and stays cheap.
import { tick as refTick, cadence } from "../../scripts/referee.js";
import { blowTick } from "../../scripts/lib/blowout.js";
import * as fauna from "../../scripts/nusa/fauna.js";
import * as bosses from "../../scripts/nusa/bosses.js";
import * as dungeon from "../../scripts/nusa/dungeon.js";
export { cadence };
export function tick(ctx) {
  refTick(ctx);
  if (ctx.place.state.blow) try { blowTick(ctx, true); } catch (e) { ctx.log("blowout", e?.message); }
  for (const [n, m] of [["fauna", fauna], ["bosses", bosses], ["dungeon", dungeon]]) try { m.tick?.(ctx); } catch (e) { ctx.log("nusa " + n, e?.message); }
}
