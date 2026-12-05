// touch surface per player: the main menu shows no stick, play shows the soldier's
// creator 2026-12-01 «убери джойстик из главного меню режима, он мешает»: the CONFLICT ZONE bunker is a menu too
export default (ctx) => {
  if (ctx.player.state?.poseMode) return "pose"; // РЕЖИМ ПОЗЫ: no stick, no chips, a finger on the screen orbits the camera
  const pl = String(ctx.player.place?.id ?? ctx.player.place ?? "");
  if (pl.startsWith("royale-hub")) return "menu";
  return ctx.player.state?.menu === false ? "default" : "menu";
};
