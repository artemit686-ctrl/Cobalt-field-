// Which map and mode this place plays: the map is the place's own name (an offline copy is "<map>-solo"),
// the mode is the referee's row place.state.mode.
import MAPS from "./data/maps.yml";
import MODES from "./data/modes.yml";
export { MAPS, MODES };
export const mapKey = (ctx) => String(ctx.place.mintedFrom ?? ctx.place.id ?? "main").replace(/-solo$/, "");
export const mapOf = (ctx) => MAPS[mapKey(ctx)] ?? MAPS.main;
export const modeOf = (ctx) => MODES[ctx.place.state?.mode] ?? MODES.tdm3;
export const isSolo = (ctx) => /-solo$/.test(String(ctx.place.mintedFrom ?? ctx.place.id ?? ""));
// a spot in a team's spawn: seat i of up to 20 laid in rows of 10, 2.2 m apart, rows going back from the fight
export function seat(map, team, i) {
  const sp = map.spawns[team] ?? map.spawns.blue, back = team === "blue" ? 1 : -1;
  return { x: sp.x + ((i % 10) - 4.5) * 2.2, z: sp.z + Math.floor(i / 10) * 2.6 * back };
}
