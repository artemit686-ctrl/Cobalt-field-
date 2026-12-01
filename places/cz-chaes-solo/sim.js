// CONFLICT ZONE raid zone: the shared referee runs the raiders (mode royale); the raid itself is the player's (scripts/lib/royale.js)
// ЧАЭС adds the ВЫБРОС (creator 2026-12-02): scheduled and voiced here, cover judged on each player's machine
import { tick as refTick, cadence } from "../../scripts/referee.js";
import { blowTick } from "../../scripts/lib/blowout.js";
export { cadence };
export function tick(ctx) { refTick(ctx); try { blowTick(ctx); } catch (e) { ctx.log("blowout", e?.message); } }
