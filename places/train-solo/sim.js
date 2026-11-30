// ПОЕЗД: the shared referee plus the train's own clock (scripts/train-sim.js)
import { tick as refTick } from "../../scripts/referee.js";
import { trainTick } from "../../scripts/train-sim.js";
export const cadence = "200ms";
export function tick(ctx) { refTick(ctx); trainTick(ctx); }
