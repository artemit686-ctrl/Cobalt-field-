// СТАРАЯ ЗОНА БЛОКАДЫ: the shared referee runs the raiders (mode royale, place.state.mode); the raid itself is the player's (scripts/lib/royale.js)
import { tick as refTick, cadence } from "../../scripts/referee.js";
import { blowTick } from "../../scripts/lib/blowout.js";
export { cadence };
// АДМИН: ВЫБРОС на любой карте (creator 2026-12-02): only when started from the panel
export function tick(ctx) { refTick(ctx); if (ctx.place.state.blow) try { blowTick(ctx, true); } catch (e) { ctx.log("blowout", e?.message); } }
