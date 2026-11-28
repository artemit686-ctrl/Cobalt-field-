// The squad rifle: a carbine with tan furniture, red-dot optic, curved mag. −Z forward, origin at the grip.
// params.hands: the first-person gloves and sleeves. Muzzle at [0, 0.04, -0.66].
import { box, cylZ } from "./shapes.js";
export function geometry(ctx) {
  const hands = ctx.params?.hands, fine = ctx.lod <= 2;
  const metal = "#2b2d2f", tan = "#8a7556", dark = "#1b1c1d";
  ctx.roughness(0.55); ctx.metalness(0.6);
  ctx.color(metal);
  box(ctx, -0.024, 0.0, -0.06, 0.024, 0.07, 0.2);          // upper/lower receiver
  box(ctx, -0.02, 0.07, -0.36, 0.02, 0.08, 0.16);          // top rail
  if (fine) for (let z = -0.34; z < 0.15; z += 0.03) box(ctx, -0.022, 0.08, z, 0.022, 0.086, z + 0.012); // rail teeth
  box(ctx, 0.024, 0.03, 0.02, 0.032, 0.05, 0.1);            // ejection port cover
  ctx.color(dark);
  cylZ(ctx, 0, 0.04, 0.011, -0.62, -0.36, 8);              // barrel
  cylZ(ctx, 0, 0.04, 0.017, -0.67, -0.6, 8);               // muzzle brake
  if (fine) box(ctx, -0.004, 0.08, -0.35, 0.004, 0.12, -0.33); // front sight post
  ctx.metalness(0.05); ctx.roughness(0.8); ctx.color(tan);
  box(ctx, -0.03, 0.005, -0.37, 0.03, 0.068, -0.06);       // handguard
  if (fine) for (let z = -0.34; z < -0.08; z += 0.05) { box(ctx, 0.03, 0.02, z, 0.034, 0.05, z + 0.03); box(ctx, -0.034, 0.02, z, -0.03, 0.05, z + 0.03); } // vents
  box(ctx, -0.016, -0.11, 0.06, 0.016, 0.0, 0.11);          // pistol grip
  box(ctx, -0.02, -0.03, 0.2, 0.02, 0.06, 0.42);            // stock
  box(ctx, -0.024, -0.05, 0.42, 0.024, 0.075, 0.45);        // butt pad
  ctx.color(metal); ctx.metalness(0.5);
  box(ctx, -0.016, -0.09, -0.04, 0.016, 0.0, 0.03);         // mag well + mag
  box(ctx, -0.015, -0.17, -0.06, 0.015, -0.09, 0.01);       // mag, curved forward
  box(ctx, -0.008, -0.04, 0.03, 0.008, -0.035, 0.09);       // trigger guard
  // red dot optic
  ctx.color(dark);
  box(ctx, -0.014, 0.086, -0.07, 0.014, 0.1, 0.03);
  cylZ(ctx, 0, 0.115, 0.022, -0.08, 0.04, 10, false);
  ctx.color("#3a6e66"); ctx.emissive("#ff2a1a"); 
  if (fine) box(ctx, -0.0015, 0.1135, -0.075, 0.0015, 0.1165, -0.072);
  ctx.emissive(null);
  if (hands) {
    ctx.metalness(0); ctx.roughness(0.9);
    ctx.color("#3d3b2e"); // gloves
    box(ctx, -0.045, -0.02, -0.29, 0.03, 0.035, -0.2);      // left hand on handguard
    box(ctx, -0.03, -0.1, 0.04, 0.03, -0.01, 0.12);          // right hand on grip
    ctx.color("#5b5a44"); // sleeves, olive drab
    box(ctx, -0.12, -0.12, -0.25, -0.03, -0.03, 0.05);       // left forearm, back toward the elbow
    box(ctx, -0.2, -0.22, 0.0, -0.07, -0.08, 0.35);
    box(ctx, 0.0, -0.17, 0.1, 0.08, -0.07, 0.4);             // right forearm
    box(ctx, 0.04, -0.28, 0.35, 0.16, -0.12, 0.6);
  }
}
