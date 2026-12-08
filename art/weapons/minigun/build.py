# Миниган (M134-style, hand-carried) for Cobalt Field, CONFLICT ZONE only (creator 2026-12-08 «миниган, можно выбить с шансом 5% с джаггернаута»).
# Blender: +Y = muzzle (glTF -Z), +Z up, +X right; origin = grip top behind the trigger (pkm's frame).
# Body: drum receiver + motor pod, six-barrel cluster with three clamps and a rotor head, carry handle, front grip,
# pistol grip with trigger, battery box, rear cap. Mag group: big ammo box on the left + flexible feed chute into the receiver.
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "lib"))
exec(open(os.path.join(HERE, "..", "lib", "hero.py")).read())
BZ = 0.045                      # bore axis height above the grip top
OLIVE = mat("steel_green", (0.075, 0.088, 0.05), 0.35, 0.62)
# receiver drum + rear cap
lathe("receiver", [(0, -0.2), (0.05, -0.2), (0.058, -0.19), (0.058, 0.06), (0.05, 0.075), (0, 0.075)], STEEL, 32, (0, 0, BZ), 'y', 0.0012, 2, closed=True)
for y in (-0.15, -0.08, -0.01, 0.045): torus("rec_band", (0, y, BZ), 0.0585, 0.0022, DARK, 'y', 32, 6)
lathe("rear_cap", [(0, -0.25), (0.03, -0.25), (0.046, -0.235), (0.05, -0.2), (0, -0.2)], DARK, 28, (0, 0, BZ), 'y', 0.001, 2, closed=True)
for a in range(0, 360, 45): screw((0.04 * math.cos(a * D2R), -0.2505, BZ + 0.04 * math.sin(a * D2R)), 0, 0.0025) if False else None
cyl("cap_bolt", (0, -0.252, BZ), 0.012, 0.006, EDGE, 'y', 16)
# motor pod on the right flank
cyl("motor", (0.068, -0.08, BZ + 0.012), 0.026, 0.15, OLIVE, 'y', 24, 0.0015)
for y in (-0.13, -0.1, -0.07, -0.04): torus("motor_fin", (0.068, y, BZ + 0.012), 0.027, 0.0018, DARK, 'y', 24, 6)
box("motor_strap", (0.04, -0.08, BZ + 0.012), (0.02, 0.05, 0.03), DARK, bev=0.001)
rod("motor_wire", (0.068, -0.155, BZ + 0.012), (0.04, -0.2, -0.04), 0.004, POLY, 10)
# battery box under the receiver, behind the grip
box("battery", (0, -0.14, -0.035), (0.07, 0.11, 0.07), POLY, bev=0.004)
for x in (-1, 1): box("bat_latch", (x * 0.036, -0.14, -0.03), (0.004, 0.03, 0.02), DARK, bev=0.0008)
box("bat_led", (0.0, -0.196, -0.02), (0.012, 0.002, 0.006), mat("led", (0.9, 0.12, 0.05), 0, 0.3), bev=0)
# rotor head + six barrels + clamps
lathe("rotor", [(0, 0.075), (0.052, 0.075), (0.056, 0.085), (0.056, 0.12), (0.044, 0.13), (0, 0.13)], DARK, 30, (0, 0, BZ), 'y', 0.0008, 2, closed=True)
for k in range(6):
    a = k * 60 * D2R; cx, cz = 0.03 * math.cos(a), BZ + 0.03 * math.sin(a)
    lathe("barrel", [(0, 0.13), (0.0095, 0.13), (0.0085, 0.66), (0.0105, 0.665), (0.0105, 0.69), (0, 0.69)], STEEL, 16, (cx, 0, cz), 'y', 0.0003)
    cyl("bore", (cx, 0.6905, cz), 0.0045, 0.001, HOLE, 'y', 12, 0)
    for y in (0.2, 0.34, 0.5): pin((cx, y, cz + 0.0), 0, 0.0)  if False else None
for y, r in ((0.26, 0.046), (0.45, 0.045), (0.64, 0.044)):
    lathe("clamp", [(0.012, y - 0.012), (r, y - 0.012), (r, y + 0.012), (0.012, y + 0.012)], DARK, 30, (0, 0, BZ), 'y', 0.0008, 1, closed=True)
lathe("spindle", [(0, 0.13), (0.01, 0.13), (0.01, 0.65), (0, 0.65)], DARK, 14, (0, 0, BZ), 'y')
# carry handle on top
side("handle", strip([(-0.14, BZ + 0.055), (-0.13, BZ + 0.11), (-0.1, BZ + 0.125), (0.02, BZ + 0.125), (0.05, BZ + 0.11), (0.06, BZ + 0.055)], 0.014), 0.022, DARK, bev=0.002)
box("handle_grip", (0, -0.04, BZ + 0.125), (0.03, 0.1, 0.018), POLY, bev=0.004)
# front vertical grip under the rotor
box("fg_clamp", (0, 0.1, BZ - 0.06), (0.03, 0.05, 0.016), DARK, bev=0.001)
lathe("fore_grip", [(0, BZ - 0.068), (0.017, BZ - 0.068), (0.016, BZ - 0.17), (0.019, BZ - 0.18), (0, BZ - 0.18)], POLY, 18, (0, 0.1, 0), 'z', 0.0015)
for k in range(5): torus("fg_rib", (0, 0.1, BZ - 0.085 - k * 0.018), 0.0168, 0.0016, POLY, 'z', 18, 6)
# trigger + pistol grip
side("trig_housing", rr(-0.07, -0.028, 0.05, -0.008, 0.003), 0.03, STEEL, bev=0.001)
side("trigger_guard", strip([(0.046, -0.026), (0.044, -0.044), (0.034, -0.056), (0.0, -0.056), (-0.014, -0.048), (-0.018, -0.028)], 0.0034), 0.014, STEEL, bev=0.0006)
side("trigger", [(0.022, -0.026), (0.028, -0.026), (0.027, -0.036), (0.022, -0.045), (0.016, -0.048), (0.014, -0.045), (0.019, -0.038)], 0.0058, EDGE, bev=0.0006)
grip = [(0.004, -0.028), (-0.034, -0.028), (-0.044, -0.054), (-0.06, -0.12), (-0.064, -0.134), (-0.058, -0.14), (-0.032, -0.14), (-0.026, -0.13), (-0.02, -0.1), (-0.012, -0.07), (-0.004, -0.044)]
side("grip", grip, 0.034, POLY, bev=0.005, seg=3, angle=20)
box("feed_port", (-0.058, -0.03, BZ - 0.01), (0.008, 0.06, 0.03), DARK, bev=0.001)
torus("sling_f", (0, 0.2, BZ - 0.052), 0.008, 0.0016, DARK, 'x', 14, 6); torus("sling_r", (0, -0.24, BZ - 0.03), 0.008, 0.0016, DARK, 'x', 14, 6)
# MAG: ammo box on the left + feed chute (segmented, curving up into the feed port)
group("mag")
box("ammo_box", (-0.13, -0.05, -0.06), (0.09, 0.2, 0.14), OLIVE, bev=0.004)
box("box_lid", (-0.13, -0.05, 0.016), (0.094, 0.204, 0.012), DARK, bev=0.002)
box("box_handle", (-0.13, -0.05, 0.03), (0.012, 0.08, 0.014), DARK, bev=0.002)
for y in (-0.12, 0.02): box("box_latch", (-0.176, y, 0.0), (0.004, 0.02, 0.03), DARK, bev=0.0008)
P = [(-0.11, -0.04, 0.02), (-0.1, -0.035, 0.06), (-0.085, -0.032, 0.075), (-0.068, -0.03, 0.06), (-0.062, -0.03, BZ - 0.01)]
for i in range(len(P) - 1): rod("chute", P[i], P[i + 1], 0.013, DARK, 10)
for p in P[1:-1]: torus("chute_ring", p, 0.0145, 0.002, STEEL, 'y', 14, 6)
info = finish_gun("minigun", "/workspace/wpn/out", {"id": "minigun", "name": "МИНИГАН", "kind": "lmg"}, (0, 0.2, 0.0), 1.15, close=((0.3, 0.35, 0.18), (0.0, 0.1, 0.03)))
g = lambda x, y, z: [x, z, -y]
info.update({"rearSight": g(0, -0.02, BZ + 0.14), "frontSight": g(0, 0.6, BZ + 0.06), "muzzle": g(0, 0.69, BZ), "support": g(0, 0.1, BZ - 0.12), "length": 0.94})
json.dump(info, open(os.path.join(HERE, "info.json"), "w"), ensure_ascii=False)
