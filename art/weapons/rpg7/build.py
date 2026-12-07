# РПГ-7 for Cobalt Field. Blender: +Y = muzzle (glTF -Z), +Z up, +X right; origin = top of the trigger grip.
# Body: steel launch tube with flared venturi at the back, wooden heat shields, two pistol grips, folding iron sights,
# ПГО-7 optic on its left rail, sling swivels. Mag group: the ПГ-7В warhead in the muzzle (green cone, booster, fins).
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "lib"))
exec(open(os.path.join(HERE, "..", "lib", "hero.py")).read())
TZ = 0.045; R0 = 0.02
OLIVE = mat("warhead_olive", (0.11, 0.13, 0.06), 0.3, 0.55)
# tube: front section, chamber bulge, rear venturi bell
lathe("tube", [(0, -0.62), (0.042, -0.62), (0.042, -0.6), (0.034, -0.56), (0.024, -0.46), (0.021, -0.34), (0.021, -0.1), (0.027, -0.08), (0.027, 0.12), (0.021, 0.14), (0.021, 0.36), (0, 0.36)], STEEL, 30, (0, 0, TZ), 'y', 0.0005)
lathe("bell_lip", [(0.036, -0.625), (0.044, -0.625), (0.044, -0.612), (0.036, -0.612)], EDGE, 30, (0, 0, TZ), 'y', 0, 1, closed=True)
lathe("muzzle_ring", [(0.019, 0.35), (0.025, 0.35), (0.025, 0.362), (0.019, 0.362)], DARK, 28, (0, 0, TZ), 'y', 0, 1, closed=True)
# wooden heat shields: two half-shells around the middle, with rivets and band clamps
for y0, y1 in ((-0.08, 0.12),):
    for s in (-1, 1):
        shell = [(s * 0.031 * math.cos(a), TZ + 0.031 * math.sin(a)) for a in np.linspace(-math.pi / 2 + 0.15, math.pi / 2 - 0.15, 12)]
        front("heat_shield", strip(shell, 0.008), y0, y1, WOOD, bev=0.002)
    for y in (y0 + 0.01, y1 - 0.01): tube("shield_band", (0, y, TZ), 0.037, 0.034, 0.008, DARK, 'y', 26)
for s in (-1, 1):
    for y in (-0.04, 0.02, 0.08): rivet((s * 0.036, y, TZ), s, 0.0022, DARK)
# grips: trigger grip under the chamber, front grip ahead
side("trig_frame", rr(-0.06, -0.002, 0.07, 0.024, 0.004), 0.026, STEEL, bev=0.001)
side("trigger_guard", strip([(0.05, -0.002), (0.048, -0.02), (0.038, -0.034), (0.0, -0.034), (-0.012, -0.024), (-0.014, -0.002)], 0.0034), 0.012, STEEL, bev=0.0006)
side("trigger", [(0.022, -0.002), (0.028, -0.002), (0.027, -0.014), (0.02, -0.026), (0.016, -0.023), (0.022, -0.012)], 0.006, DARK, bev=0.0006)
side("hammer", rr(-0.05, 0.016, -0.036, 0.03, 0.003), 0.01, DARK, bev=0.0008)
grip = [(0.004, -0.002), (-0.03, -0.002), (-0.04, -0.03), (-0.056, -0.1), (-0.058, -0.114), (-0.03, -0.116), (-0.024, -0.104), (-0.016, -0.07), (-0.006, -0.03)]
side("grip", grip, 0.03, WOOD, bev=0.005, seg=3, angle=20)
side("front_grip", [(0.2, 0.026), (0.23, 0.026), (0.226, -0.04), (0.218, -0.09), (0.2, -0.092), (0.194, -0.06)], 0.03, WOOD, bev=0.005, seg=3, angle=20)
side("fg_clamp", rr(0.188, 0.018, 0.24, 0.03, 0.003), 0.032, DARK, bev=0.0008)
for s in (-1, 1): screw((s * 0.0152, -0.03, -0.05), s, 0.0026); screw((s * 0.0152, 0.212, -0.04), s, 0.0026)
# iron sights: rear leaf over the trigger, front post ahead of the front grip
side("rs_base", rr(-0.02, TZ + 0.02, 0.01, TZ + 0.028, 0.002), 0.016, DARK, bev=0.0006)
side("rs_leaf", [(-0.01, TZ + 0.028), (0.0, TZ + 0.028), (0.0, TZ + 0.05), (-0.01, TZ + 0.05)], 0.014, DARK, bev=0.0004,
     cuts=[K_front([(-0.002, TZ + 0.042), (0.002, TZ + 0.042), (0.003, TZ + 0.052), (-0.003, TZ + 0.052)], -0.02, 0.01)])
side("fs_base", rr(0.27, TZ + 0.02, 0.29, TZ + 0.028, 0.002), 0.012, DARK, bev=0.0006)
lathe("fs_post", [(0, TZ + 0.048), (0.0012, TZ + 0.047), (0.002, TZ + 0.043), (0.002, TZ + 0.028), (0, TZ + 0.028)], DARK, 10, (0, 0.28, 0), 'z')
# ПГО-7 optic on a left bracket
box("scope_rail", (-0.03, -0.02, TZ + 0.006), (0.012, 0.07, 0.022), DARK, bev=0.0008)
lathe("scope_body", [(0, -0.09), (0.016, -0.09), (0.017, -0.084), (0.017, 0.05), (0.02, 0.06), (0.02, 0.08), (0, 0.08)], POLY, 22, (-0.052, 0, TZ + 0.03), 'y', 0.0005)
lathe("eyecup", [(0.012, -0.13), (0.02, -0.13), (0.02, -0.09), (0.012, -0.09)], mat("rubber", (0.015, 0.015, 0.015), 0, 0.9), 20, (-0.052, 0, TZ + 0.03), 'y', 0, 1, closed=True)
cyl("scope_lens", (-0.052, 0.081, TZ + 0.03), 0.017, 0.002, mat("lens", (0.05, 0.08, 0.12), 0.2, 0.08), 'y', 20, 0)
for k, z in enumerate((0.0, 0.03)): cyl("scope_knob", (-0.052 - 0.019, -0.02 + k * 0.04, TZ + 0.03 + z * 0), 0.007, 0.008, DARK, 'x', 14, 0.0004)
for y in (-0.3, 0.3): torus("sling_swivel", (0.024, y, TZ - 0.01), 0.008, 0.0016, DARK, 'x', 14, 6)
# MAG: ПГ-7В warhead seated in the muzzle
group("mag")
lathe("booster", [(0, 0.3), (0.019, 0.3), (0.019, 0.42), (0, 0.42)], OLIVE, 20, (0, 0, TZ), 'y', 0.0004)
lathe("warhead", [(0, 0.42), (0.03, 0.42), (0.042, 0.45), (0.0425, 0.53), (0.038, 0.56), (0.022, 0.64), (0.012, 0.7), (0.007, 0.73), (0, 0.735)], OLIVE, 30, (0, 0, TZ), 'y', 0.0006, 2)
lathe("fuze", [(0, 0.725), (0.009, 0.725), (0.009, 0.75), (0.006, 0.758), (0, 0.76)], BRASS, 16, (0, 0, TZ), 'y', 0.0003)
lathe("warhead_band", [(0.0428, 0.47), (0.0436, 0.47), (0.0436, 0.48), (0.0428, 0.48)], mat("stripe", (0.5, 0.4, 0.08), 0, 0.6), 30, (0, 0, TZ), 'y', 0, 1, closed=True)
info = finish_gun("rpg7", "/workspace/wpn/out", {"id": "rpg7", "name": "РПГ-7", "kind": "launcher"}, (0, 0.05, 0.0), 1.55,
                  close=((0.25, 0.2, 0.15), (-0.03, 0.0, 0.05)))
g = lambda x, y, z: [x, z, -y]
info.update({"rearSight": g(0, -0.005, TZ + 0.046), "frontSight": g(0, 0.28, TZ + 0.048), "muzzle": g(0, 0.76, TZ), "support": g(0, 0.21, -0.03), "length": 1.38})
json.dump(info, open(os.path.join(HERE, "info.json"), "w"), ensure_ascii=False)
