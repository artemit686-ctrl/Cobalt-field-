// A bot's kit, worn on the avatar's bones. params.part: "vest" (plate carrier on Spine02: plates, three mag
// pouches, admin pouch, radio with antenna, shoulder straps, hydration pack on the back, team patch) or
// "helmet" (high-cut shell on Head: ear protection cups, side rails, NVG shroud, team patch). params.team colours the patch.
// −Z is the soldier's front. Far away (lod ≥ 3) each part is one or two plain boxes.
import { box, cylZ, cylY, blob } from "./shapes.js";
export function geometry(ctx) {
  const p = ctx.params ?? {}, near = ctx.lod <= 2;
  const team = p.team === "red" ? "#9a3a2a" : "#3d5f8f";
  const kit = "#5e5a40", kitDark = "#4a4733", strap = "#3a3829", black = "#1c1c1b";
  ctx.metalness(0); ctx.roughness(0.92);
  if (p.part === "helmet") {
    ctx.color("#6a6347");
    if (!near) { box(ctx, -0.12, 0.02, -0.12, 0.12, 0.2, 0.13); return; }
    blob(ctx, 0, 0.04, 0.005, 0.13, 0.15, 0.14, 12, 6, 0.5);           // shell, cut high over the ears
    ctx.color(kitDark); box(ctx, -0.128, 0.04, -0.12, 0.128, 0.062, 0.13); // brim band
    // side rails and ear-pro cups
    for (const sx of [-1, 1]) {
      ctx.color(black); box(ctx, sx * 0.128, 0.065, -0.07, sx * 0.14, 0.085, 0.08);
      ctx.color("#2b2b28"); const x0 = sx > 0 ? 0.11 : -0.155, x1 = sx > 0 ? 0.155 : -0.11;
      box(ctx, x0, -0.07, -0.035, x1, 0.02, 0.045);
      ctx.color(kitDark); box(ctx, sx > 0 ? 0.105 : -0.12, 0.02, -0.01, sx > 0 ? 0.12 : -0.105, 0.07, 0.02); // headband arm
    }
    // NVG shroud on the front, cable to the back, counterweight pouch
    ctx.color(black); box(ctx, -0.03, 0.09, -0.15, 0.03, 0.14, -0.12);
    ctx.color("#2b2b28"); box(ctx, -0.02, 0.1, -0.165, 0.02, 0.13, -0.15);
    ctx.color(kitDark); box(ctx, -0.05, 0.06, 0.12, 0.05, 0.12, 0.16);
    ctx.color(team); box(ctx, -0.035, 0.15, 0.06, 0.035, 0.175, 0.11);    // team patch on the crown
    return;
  }
  // ---- vest ----
  ctx.color(kit);
  if (!near) { box(ctx, -0.21, -0.2, -0.16, 0.21, 0.24, 0.16); ctx.color(team); box(ctx, -0.06, 0.12, -0.165, 0.06, 0.18, -0.16); return; }
  box(ctx, -0.2, -0.18, -0.16, 0.2, 0.24, -0.1);     // front plate bag
  box(ctx, -0.2, -0.18, 0.1, 0.2, 0.24, 0.16);       // back plate bag
  box(ctx, -0.21, -0.18, -0.1, -0.17, 0.08, 0.1);    // cummerbund left
  box(ctx, 0.17, -0.18, -0.1, 0.21, 0.08, 0.1);      // cummerbund right
  ctx.color(strap);
  for (const sx of [-1, 1]) box(ctx, sx * 0.13 - 0.035, 0.24, -0.15, sx * 0.13 + 0.035, 0.28, 0.15); // shoulder straps
  box(ctx, -0.2, -0.185, -0.165, 0.2, -0.165, -0.1); // bottom binding
  // three rifle mags in a shingle on the front, flaps and bungee tabs
  for (let i = 0; i < 3; i++) {
    const x = -0.13 + i * 0.09;
    ctx.color(kitDark); box(ctx, x - 0.04, -0.17, -0.215, x + 0.04, 0.0, -0.16);
    ctx.color(strap); box(ctx, x - 0.041, -0.01, -0.22, x + 0.041, 0.02, -0.16);
    ctx.color(black); box(ctx, x - 0.01, 0.0, -0.223, x + 0.01, 0.03, -0.218);
  }
  // admin pouch with the team patch above the mags
  ctx.color(kitDark); box(ctx, -0.1, 0.03, -0.195, 0.1, 0.12, -0.16);
  ctx.color(team); box(ctx, -0.055, 0.135, -0.172, 0.055, 0.195, -0.16);
  // radio on the left side, antenna up past the shoulder; a tourniquet on the right
  ctx.color("#2b2b28"); box(ctx, -0.27, -0.12, -0.04, -0.21, 0.06, 0.06);
  ctx.color(black); cylY(ctx, -0.25, 0.04, 0.006, 0.06, 0.42, 5);
  ctx.color("#2b2b28"); box(ctx, 0.21, -0.08, -0.03, 0.25, 0.06, 0.03);
  ctx.color("#7a2a22"); box(ctx, 0.212, 0.0, -0.032, 0.252, 0.02, 0.032);
  // hydration pack on the back with its tube over the right shoulder
  ctx.color(kitDark); box(ctx, -0.14, -0.14, 0.16, 0.14, 0.2, 0.22);
  ctx.color(strap); box(ctx, -0.145, 0.05, 0.215, 0.145, 0.07, 0.225); box(ctx, -0.145, -0.07, 0.215, 0.145, -0.05, 0.225);
  ctx.color(black); cylZ(ctx, 0.13, 0.26, 0.009, -0.14, 0.16, 5);
}
