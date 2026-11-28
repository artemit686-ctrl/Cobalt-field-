# ПМ (Пистолет Макарова), 9x18: built in mm in a frame with the slide's rear-bottom at y=0,z=0 (Y forward, Z up),
# then moved so the origin is the top of the grip on the magazine axis, scaled to metres, exported as body + mag.
import sys, os, json, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
from gunkit import *
import bpy
reset()
OUT = "/workspace/weapons/pm"; os.makedirs(OUT, exist_ok=True)

# ---- materials ----
blue = material("steel_blued", (0.028, 0.030, 0.038), 0.9, 0.42, rimg=rough_map(0.42, 0.07, "blued_r"))
worn = material("steel_worn", (0.30, 0.31, 0.33), 1.0, 0.3)
bak = material("bakelite_checkered", (0.12, 0.042, 0.018), 0.0, 0.42, normal=checker_normal(15, 512, 8), nstr=1.0)
bakw = material("bakelite_worn", (0.26, 0.10, 0.045), 0.0, 0.3)
baks = material("bakelite_smooth", (0.14, 0.048, 0.02), 0.0, 0.3)
dark = material("bore_dark", (0.01, 0.01, 0.012), 0.6, 0.6)
red = material("paint_red", (0.55, 0.02, 0.015), 0.0, 0.45)
brass = material("brass", (0.62, 0.42, 0.16), 1.0, 0.3)
tomb = material("tombac", (0.55, 0.28, 0.14), 1.0, 0.32)
SW = [blue, worn]

# ---- slide ----
sec = [(-11.5, 0), (11.5, 0)] + arc(4.5, 20, 7, 0, 90, 7) + arc(-4.5, 20, 7, 90, 180, 7)
slide = prism("slide", sec, 'y', -1, 159, SW)
side = [(-3, -1), (152, -1)] + arc(152, 5, 6, -90, 0, 5) + [(158, 34), (-3, 34)]
boolean(slide, prism("sideprof", side, 'x', -14, 14, None), 'INTERSECT')
cuts = [box("hslot", -4.2, 4.2, -1, 9, -1, 13, None),                          # hammer slot
        lathe("bore", [(6.6, 120), (6.6, 165)], 24, None, T(0, 0, 15)),        # muzzle opening
        box("port", 3.0, 14, 50, 76, 11, 24, None),                             # ejection port, right
        box("chan", -9.6, 9.6, -2, 150, -1, 3.5, None)]                         # rail channel underneath
for i in range(13):                                                              # rear serrations, both sides
    y = 6 + i * 2.05
    for sx in (1, -1):
        x0, x1 = (10.7, 13) if sx > 0 else (-13, -10.7)
        cuts.append(box("ser", x0, x1, y - 0.55, y + 0.55, 1.6, 19.5, None, T(0, y, 10) @ R('X', -8) @ T(0, -y, -10)))
boolean(slide, cuts)
bevel(slide, 0.35, 2, 35, worn=1)
# front sight, integral blade; rear sight in its dovetail
fs = prism("front", [(147.5, 25.5), (156, 25.5), (156, 26.4), (149.5, 30), (147.5, 30)], 'x', -1.4, 1.4, SW)
bevel(fs, 0.25, 1, 35, worn=1)
rs = prism("rear", [(7, 25.2), (15.5, 25.2), (15.5, 26.6), (12.5, 30), (7, 30)], 'x', -5.6, 5.6, SW)
boolean(rs, box("notch", -1.3, 1.3, 6, 16, 28.1, 31, None))
bevel(rs, 0.25, 1, 35, worn=1)
dove = box("dove", -6.6, 6.6, 6.6, 15.9, 25.0, 25.6, SW); bevel(dove, 0.2, 1, 35, worn=1)
# extractor (right, behind the port) with its pin
ext = prism("extr", rrect(41, 14, 50.5, 18.5, 1.2, 3), 'x', 11.2, 12.15, SW); bevel(ext, 0.2, 1, 35, worn=1)
expin = lathe("expin", [(0, 11.4), (0.9, 11.4), (0.9, 12.3), (0.6, 12.45), (0, 12.45)], 12, SW, T(0, 43.5, 16.2), axis='x')
# barrel with hollow bore and crowned muzzle
barrel = lathe("barrel", [(0, 124), (4.6, 124), (4.6, 157.4), (5.4, 158.2), (6.0, 158.2), (6.25, 157.9), (6.25, 40), (0, 40)],
               28, [blue, worn, dark], T(0, 0, 15), mi=[2, 2, 1, 1, 1, 0, 0])
chamber = box("hood", -5.5, 5.5, 46, 78, 9.5, 21.5, SW); bevel(chamber, 0.6, 2, 35, worn=1)
# safety lever (left, rear) in the fire position, its red dot exposed
saf_disc = lathe("safd", [(0, -11.2), (5, -11.2), (5, -12.9), (4.4, -13.5), (0, -13.5)], 24, SW, T(0, 17, 19.5), axis='x')
saf_arm = prism("safa", [(17, 23.4), (6, 22.2), (2.6, 21.2), (2.2, 19.6), (2.6, 16.2), (6, 15.6), (17, 15.8)], 'x', -13.3, -11.3, SW)
boolean(saf_arm, [box("sg", -14, -12.9, y - 0.35, y + 0.35, 15, 24, None) for y in (4.2, 5.9, 7.6, 9.3)])
bevel(saf_arm, 0.3, 2, 35, worn=1)
safpin = lathe("safp", [(0, -13.4), (1.6, -13.4), (1.6, -13.75), (1.2, -13.95), (0, -13.95)], 12, SW, T(0, 17, 19.5), axis='x')
dot = lathe("dot", [(0, -10.6), (1.1, -10.6), (1.1, -11.45), (0, -11.45)], 12, [red], T(0, 26, 21.6), axis='x')

# ---- hammer (ring spur) ----
ham = prism("ham", [(-4, -3), (3.5, -3), (4.5, 14), (-4, 14)], 'x', -3.4, 3.4, SW)
boolean(ham, prism("ring", circle(-2, 18, 6.6, 20), 'x', -3.4, 3.4, None), 'UNION')
hcut = [lathe("hole", [(2.7, -5), (2.7, 5)], 16, None, T(0, -2, 18.6), axis='x')]
for a in (95, 113, 131, 149, 167):
    hcut.append(box("hg", -4, 4, -0.35, 0.35, 6.0, 7.5, None, T(0, -2, 18) @ R('X', a - 90)))
boolean(ham, hcut); bevel(ham, 0.3, 2, 35, worn=1)

# ---- frame: upper receiver, grip core with steel front strap ----
up = [(-6, -1), (-3, 0), (128, 0), (128, -5)] + arc(122, -5, 6, 0, -90, 5) + [(-5, -11), (-6.5, -6)]
frame = prism("frame", up, 'x', -10.3, 10.3, SW)
boolean(frame, box("hs", -4.0, 4.0, -8, 7, -3, 1, None))
core = prism("core", [(41, -9), (39.2, -12.5), (38.4, -16), (15.6, -95), (-23, -95), (-15, -55), (-8, -30), (-5.4, -15), (-5, -9)],
             'x', -9.6, 9.6, SW)
bevel(core, 2.2, 3, 30); bevel(core, 0.3, 1, 25, worn=1)
bevel(frame, 0.9, 2, 35); bevel(frame, 0.3, 1, 28, worn=1)
guard = prism("guard", rrect(26, -38, 98.5, -6, 12, 7), 'x', -4.4, 4.4, SW)
boolean(guard, prism("gin", rrect(42, -33.5, 94.2, -2, 9, 7), 'x', -6, 6, None))
bevel(guard, 1.4, 3, 30); bevel(guard, 0.25, 1, 25, worn=1)
trig = prism("trig", [(51, -8), (52.6, -15), (54.2, -21), (55.2, -25), (54.6, -28.2), (52.8, -28.6), (52.4, -26.4),
                      (51.8, -22), (50.2, -16), (48.4, -8)], 'x', -2.9, 2.9, SW)
bevel(trig, 0.8, 2, 30, worn=1)
stop = prism("stop", [(27, -1.4), (52, -1.4), (54.5, -3.6), (52, -6.2), (33, -6.8), (27, -6.8)], 'x', -11.6, -10.1, SW)
boolean(stop, [box("stg", -12.5, -11.2, y - 0.3, y + 0.3, -8, 0, None) for y in (28.5, 30, 31.5, 33)])
bevel(stop, 0.3, 2, 35, worn=1)
pins = []
for (y, z, r) in ((47, -4, 1.6), (50, -12.5, 1.4), (95, -8, 1.5), (5, -6.5, 1.4)):
    for sx in (1, -1):
        base = 10.25 if abs(z) < 11 or y < 10 else 4.3
        if (y, z) == (47, -4) and sx < 0: base = 11.5
        pins.append(lathe("pin", [(0, 0), (r, 0), (r, 0.35), (r * 0.7, 0.55), (0, 0.55)], 14, SW, S(sx, 1, 1) @ T(base, y, z) if sx > 0 else T(-base, y, z) @ R('Z', 180), axis='x'))
heel = box("heel", -3.4, 3.4, -27.6, -23.0, -96, -86, SW, T(0, -25, -91) @ R('X', -12) @ T(0, 25, 91))
boolean(heel, [box("hg", -4, 4, -28, -26.8, z - 0.3, z + 0.3, None, T(0, -25, -91) @ R('X', -12) @ T(0, 25, 91)) for z in (-93.5, -91.8, -90.1, -88.4)])
bevel(heel, 0.35, 2, 35, worn=1)
stud = lathe("stud", [(0, -9.4), (1.6, -9.4), (1.6, -11.6), (0, -11.6)], 12, SW, T(0, -19.5, -89), axis='x')
loop = lathe("loop", [(3.2 + 0.85 * math.cos(t), -11.0 + 0.85 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 8, endpoint=False)],
             18, SW, T(0, -21.5, -91.5), axis='x', closed=True)

# ---- grip: one-piece bakelite wraparound, checkered, star medallions ----
gp = [(35.6, -11.5), (12.6, -93.5), (-24.6, -94.5), (-16.6, -55), (-9.6, -30), (-6.7, -15), (-6.6, -11.5)]
grip = prism("grip", gp, 'x', -14.6, 14.6, [bak, bakw])
cx, cz = 10.0, -32.0
meds = []
for sx in (1, -1):
    med = lathe("med", [(0, 14.2), (8.6, 14.2), (8.6, 14.95), (7.5, 14.95), (7.25, 14.65), (0, 14.65)], 36, [baks, bakw],
                T(0, cx, cz), axis='x', mi=[0, 1, 1, 0, 0, 0])
    st = prism("star", star(cx, cz, 6.3, 2.5, 75), 'x', 14.4, 15.15, [baks, bakw]); bevel(st, 0.15, 1, 35, worn=1)
    m = join([med, st])
    meds.append(m if sx > 0 else mirror_x(m, "medL"))
    if sx < 0: bpy.data.objects.remove(m)
screw = lathe("gscrew", [(0, 0), (3.3, 0), (3.3, 0.6), (2.7, 1.25), (0, 1.5)], 20, SW)
boolean(screw, box("slot", -0.4, 0.4, 0.8, 3, -4, 4, None))
screw.data.transform(T(0, -17.0, -60) @ R('X', -13) @ R('Z', 180))

# ---- magazine (8 rounds, single stack) ----
AX = Vector((0, 17, -10)); d = Vector((0, -math.sin(15 * D2R), -math.cos(15 * D2R)))
MM = T(*AX) @ R('X', -15)
mag = prism("magbody", rrect(-5.6, -16.5, 5.6, 16.5, 2.0, 4), 'z', -86, 4.5, SW)
mc = [box("lipcut", -4.1, 4.1, -14, 14.5, 1.0, 6, None),
      box("slot", -6.5, -4.8, -1.6, 1.6, -70, -10, None)]
mc += [lathe("wh", [(1.2, 4.6), (1.2, 6.5)], 12, None, T(0, -10.5, -14 - 9 * k), axis='x') for k in range(7)]
boolean(mag, mc)
ribs = [box("rib", sx * 5.5, sx * 6.05, y - 0.8, y + 0.8, -76, -4, SW) for sx in (1, -1) for y in (8.5, 12.5)]
for r_ in ribs: bevel(r_, 0.35, 2, 30)
foll = box("foll", -4.0, 4.0, -14, 14, -5, -3.5, [dark])
bevel(mag, 0.35, 2, 35, worn=1)
mag = join([mag] + ribs + [foll], "mag")
mag.data.transform(MM)
case = lathe("case", [(0, -12), (4.6, -12), (4.95, -11.4), (4.95, 6), (0, 6)], 20, [brass])
bul = lathe("bullet", [(4.55, 5.5), (4.55, 8.5), (3.9, 10.4), (2.6, 11.9), (1.0, 12.6), (0, 12.7)], 20, [tomb])
rnd = join([case, bul], "round"); rnd.data.transform(MM @ T(0, 1.5, 5.6))
fp = prism("floor", rrect(-7.0, -23.5, 7.0, 12.8, 3.0, 4), 'z', -100.2, -95.2, SW)
boolean(fp, box("fpgroove", -8, 8, -24, 13, -98.3, -97.8, None))
bevel(fp, 0.6, 2, 35, worn=1)
well = prism("well", rrect(-6.2, -17.2, 6.2, 17.2, 2.4, 4), 'z', -95, -60, None, MM)
boolean(grip, [well, prism("well2", rrect(-6.2, -17.2, 6.2, 17.2, 2.4, 4), 'z', -95, -60, None, MM)])
bevel(grip, 3.8, 4, 30); bevel(grip, 0.3, 1, 20, worn=1)
boolean(core, prism("well3", rrect(-6.2, -17.2, 6.2, 17.2, 2.4, 4), 'z', -100, -60, None, MM))

# ---- assemble, origin, metres ----
ORIGIN = Vector((0, 17, -10))   # top of the grip on the magazine axis, just behind the trigger
body_parts = [slide, fs, rs, dove, ext, expin, barrel, chamber, saf_disc, saf_arm, safpin, dot, ham, frame, core, guard,
              trig, stop, heel, stud, loop, grip, screw] + meds + pins
mag_parts = [mag, rnd, fp]
F = S(0.001, 0.001, 0.001) @ T(*(-ORIGIN))
body = join(body_parts, "PM_body"); magj = join(mag_parts, "PM_mag")
for o in (body, magj):
    box_uv(o); finish(o); o.data.transform(F)
def g(p):  # build-frame mm -> glTF metres (x, z, -y) about the origin
    q = (Vector(p) - ORIGIN) * 0.001; return [round(q.x, 4), round(q.z, 4), round(-q.y, 4)]
mn, mx = bounds(magj); mc_ = (mn + mx) / 2
bmn, bmx = bounds(body)
info = {"id": "pm", "name": "ПМ", "kind": "pistol",
        "rearSight": g((0, 7.5, 30)), "frontSight": g((0, 148.5, 30)), "muzzle": g((0, 158.3, 15)),
        "support": g((0, 31.5, -40)), "magOffset": [round(float(mc_[0]), 4), round(float(mc_[2]), 4), round(float(-mc_[1]), 4)],
        "length": round(float(bmx[1] - bmn[1]), 4), "tris": tris(body), "magTris": tris(magj)}
print("INFO", json.dumps(info, ensure_ascii=False))
json.dump(info, open(OUT + "/info.json", "w"), ensure_ascii=False)
export([body], OUT + "/pm-body.glb"); export([magj], OUT + "/pm-mag.glb")
if "--proof" in sys.argv:
    proof([body, magj], "/tmp/pm/proof", ((bmn + bmx) / 2), 0.36)
