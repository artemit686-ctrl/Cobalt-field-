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
import ROY from "./data/royale.yml";
import Z_SEVER from "./data/zones/sever.yml";
import Z_GAVAN from "./data/zones/gavan.yml";
import Z_NERPA from "./data/zones/nerpa.yml";
const ZR = { sever: Z_SEVER, gavan: Z_GAVAN, nerpa: Z_NERPA };
export function seat(map, team, i) {
  if (map.raid && team === "red") { const r = ZR[map.zone]?.raiders ?? ROY.map.raiders, p = r[i % r.length]; return { x: p.x, z: p.z }; } // CONFLICT ZONE: raiders at their posts
  const sp = map.spawns[team] ?? map.spawns.blue, back = team === "blue" ? 1 : -1;
  if (map.line) return { x: sp.x + ((i % 3) - 1) * 0.75, z: sp.z - back * Math.floor(i / 3) * 1.4 }; // a train: three abreast in the aisle, rows toward the middle cars
  return { x: sp.x + ((i % 10) - 4.5) * 2.2, z: sp.z + Math.floor(i / 10) * 2.6 * back };
}
