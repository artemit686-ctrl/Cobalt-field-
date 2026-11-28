# Glock 17, 9x19: built in mm with the slide's rear-bottom at y=0,z=0 (Y forward, Z up), origin moved to the top of the
# grip on the magazine axis, scaled to metres, exported as body + mag (glTF: barrel -Z, top +Y).
import sys, os, json, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
from gunkit import *
import bpy
reset()
OUT = "/workspace/weapons/glock"; os.makedirs(OUT, exist_ok=True)

steel = material("steel_tenifer", (0.032, 0.034, 0.037), 0.85, 0.5, rimg=rough_map(0.5, 0.06, "ten_r"))
worn = material("steel_worn", (0.27, 0.28, 0.29), 1.0, 0.32)
poly = material("polymer", (0.028, 0.028, 0.03), 0.0, 0.6)
stip = material("polymer_stippled", (0.03, 0.03, 0.032), 0.0, 0.72, normal=stipple_normal(512, 4, 6), nstr=1.0)
polyw = material("polymer_edge", (0.06, 0.06, 0.065), 0.0, 0.5)
dark = material("bore_dark", (0.01, 0.01, 0.012), 0.6, 0.6)
white = material("paint_white", (0.85, 0.85, 0.82), 0.0, 0.5)
brass = material("brass", (0.62, 0.42, 0.16), 1.0, 0.3)
cup = material("copper_jacket", (0.6, 0.32, 0.18), 1.0, 0.3)
SW = [steel, worn]; PW = [poly, polyw]

# ---- slide ----
sec = [(-12.75, 0), (12.75, 0), (12.75, 21.5), (9.6, 28), (-9.6, 28), (-12.75, 21.5)]
slide = prism("slide", sec, 'y', 0, 186, SW)
side = [(-2, -1), (187, -1), (187, 22)] + arc(181, 22, 6.5, 0, 90, 5) + [(-2, 28.5)]
boolean(slide, prism("sp", side, 'x', -15, 15, None), 'INTERSECT')
cuts = [box("port", 3.5, 15, 64, 101, 12.5, 30, None),
        lathe("bore", [(5.6, 160), (5.6, 190)], 24, None, T(0, 0, 17)),
        lathe("guide", [(4.0, 170), (4.0, 190)], 16, None, T(0, 0, 5.5)),
        box("chan", -10.2, 10.2, -2, 188, -1, 4.5, None),
        box("cover", -6, 6, -1, 0.6, 5, 21, None)]                                # recess for the rear cover plate
for i in range(9):
    y = 9 + i * 2.6
    for sx in (1, -1):
        x0, x1 = (11.9, 14) if sx > 0 else (-14, -11.9)
        cuts.append(box("ser", x0, x1, y - 0.7, y + 0.7, 1.5, 22.5, None))
boolean(slide, cuts)
bevel(slide, 0.45, 2, 35, worn=1)
plate = box("plate", -5.6, 5.6, -0.6, 0.6, 5.4, 20.6, SW); bevel(plate, 0.3, 1, 35, worn=1)
# lettering on the left flat, engraved
try:
    tx = text_mesh("GLOCK 17", 5.0, 1.2)
    mn, mx = bounds(tx); c = (mn + mx) / 2
    tx.data.transform(T(-c[0], -c[1], -c[2]))
    Mtx = Matrix(((0, 0, -1, 0), (-1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    tx.data.transform(T(-12.75, 128, 10) @ Mtx)
    boolean(slide, tx)
except Exception as e:
    print("TEXT skipped", e)
# sights: rear block in its dovetail with a white U, front post with a white dot
rs = prism("rear", [(6, 27.5), (17, 27.5), (17, 30), (14.5, 34.5), (6, 34.5)], 'x', -6.8, 6.8, SW)
boolean(rs, prism("notch", [(-1.75, 31.4)] + arc(0, 31.4, 1.75, 180, 360, 7) + [(1.75, 36), (-1.75, 36)], 'y', 4, 19, None))
bevel(rs, 0.3, 1, 35, worn=1)
u = prism("u", [(-3.4, 32.6)] + arc(0, 31.0, 3.4, 180, 360, 8) + [(3.4, 33.2), (2.2, 33.2)] + arc(0, 31.0, 2.2, 0, -180, 8)[::-1][::-1][::-1] + [(-2.2, 33.2), (-3.4, 33.2)], 'y', 16.85, 17.25, [white]) if False else None
ul = box("ul", -3.6, -2.3, 16.9, 17.3, 29.4, 33.6, [white]); ur = box("ur", 2.3, 3.6, 16.9, 17.3, 29.4, 33.6, [white])
ub = box("ub", -3.6, 3.6, 16.9, 17.3, 28.6, 29.7, [white])
fs = prism("front", [(171, 27.3), (178, 27.3), (178, 30), (176.4, 34.4), (172.4, 34.4), (171, 33)], 'x', -1.7, 1.7, SW)
bevel(fs, 0.25, 1, 35, worn=1)
fdot = lathe("fdot", [(0, 172.0), (0.9, 172.0), (0.9, 172.6), (0, 172.6)], 12, [white], T(0, -0.05, 32.4) @ T(0, 0, 0))
fdot.data.transform(T(0, 0, 0))
ext = box("extr", 12.2, 13.25, 52, 64, 14.5, 19.5, SW); bevel(ext, 0.25, 1, 35, worn=1)
# barrel: hood in the port, hollow crowned bore, guide rod end
hood = box("hood", -6.2, 6.2, 63, 104, 10.5, 24.5, SW); bevel(hood, 0.6, 2, 35, worn=1)
barrel = lathe("barrel", [(0, 150), (4.5, 150), (4.5, 184.6), (5.2, 185.4), (6.0, 185.4), (6.6, 184.9), (6.6, 100), (0, 100)],
               28, [steel, worn, dark], T(0, 0, 17), mi=[2, 2, 1, 1, 1, 0, 0])
rod = lathe("rod", [(0, 160), (3.0, 160), (3.0, 184.2), (2.4, 184.8), (1.2, 184.8), (1.2, 184.0), (0, 184.0)], 16, [steel, worn, dark], T(0, 0, 5.5), mi=[0, 0, 1, 1, 2, 2])

# ---- frame (polymer): dust cover, rail, guard, stippled grip with finger grooves ----
up = [(-12, -1.5), (-8, 0), (182, 0), (182, -5)] + arc(176, -5, 6, 0, -90, 5) + [(24, -11), (-12, -9)]
frame = prism("frame", up, 'x', -11.6, 11.6, PW)
boolean(frame, [box("ls", -12.5, -11.0, 140, 183, -10, -3, None), box("rs", 11.0, 12.5, 140, 183, -10, -3, None)])
bevel(frame, 1.0, 2, 35); bevel(frame, 0.3, 1, 28, worn=1)
rail = box("rail", -9.6, 9.6, 104, 168, -17.5, -10.5, PW)
boolean(rail, [box("g", -11, -8.4, 102, 170, -15.6, -13.6, None), box("g2", 8.4, 11, 102, 170, -15.6, -13.6, None),
               box("x", -11, 11, 140, 144.5, -19, -14.2, None)])
bevel(rail, 0.4, 2, 35, worn=1)
guard = prism("guard", [(26, -40)] + arc(88, -32, 8, -90, 0, 5) + [(98, -24), (96, -10), (26, -10)], 'x', -5.0, 5.0, PW)
boolean(guard, prism("gin", rrect(33, -35, 88, -6, 6, 6), 'x', -7, 7, None))
boolean(guard, [box("gs", -6, 6, 96.5, 99, z - 0.45, z + 0.45, None) for z in (-30, -28, -26, -24, -22)])
bevel(guard, 1.2, 3, 30); bevel(guard, 0.25, 1, 25, worn=1)
trig = prism("trig", [(47, -9), (48.6, -16), (50.6, -23), (51.4, -28), (50.6, -31.4), (48.6, -31.8), (48.2, -28.8),
                      (47.4, -23), (45.6, -16), (44.2, -9)], 'x', -3.4, 3.4, PW)
boolean(trig, box("slot", -1.0, 1.0, 46, 53, -30, -14, None))
blade = prism("blade", [(47.4, -15), (48.8, -21), (49.4, -28.6), (48.0, -28.8), (47.2, -22), (46.0, -15)], 'x', -0.85, 0.85, PW)
bevel(trig, 0.9, 2, 30, worn=1)
GA = 18
A = Vector((16, -12)); dv = Vector((-math.sin(GA * D2R), -math.cos(GA * D2R))); nv = Vector((math.cos(GA * D2R), -math.sin(GA * D2R)))
tf, tb = A + 20 * nv, A - 22 * nv
bf, bb = tf + 86 * dv, tb + 82 * dv
gp = [(32, -9), (tf.x, tf.y), (bf.x - 0.6, bf.y), (bf.x - 3, bf.y - 2.5), (bb.x + 2, bb.y - 1.2), (bb.x, bb.y),
      (tb.x, tb.y), (tb.x - 4.6, tb.y + 0.6), (tb.x - 5.4, tb.y + 2.6), (tb.x - 3, tb.y + 4.6), (-6, -1)]
grip = prism("grip", gp, 'x', -14.6, 14.6, [stip, polyw])
gc = [lathe("fg", [(10, -20), (10, 20)], 20, None, T(0, *(tf + dv * t + nv * 7.6)), axis='x') for t in (24, 44, 64)]
MM = T(0, A.x, A.y) @ R('X', -GA)
gc.append(prism("well", rrect(-11.4, -16.6, 11.4, 16.6, 3, 4), 'z', -100, -55, None, MM))
gc.append(box("thumb", -16, -13.6, -6, 26, -40, -22, None))
boolean(grip, gc)
bevel(grip, 3.2, 4, 30); bevel(grip, 0.3, 1, 20, worn=1)
# levers and pins
stopl = prism("stop", [(36, -2.5), (60, -2.5), (62, -4.6), (60, -6.4), (41, -6.4), (38.5, -9), (36, -9)], 'x', -12.9, -11.5, SW)
boolean(stopl, [box("sg", -13.5, -12.3, y - 0.3, y + 0.3, -10, -2, None) for y in (37.2, 38.4)])
bevel(stopl, 0.3, 2, 35, worn=1)
take = []
for sx in (1, -1):
    t = box("take", 11.4 * sx if sx > 0 else -12.5, 12.5 if sx > 0 else -11.4, 89, 96, -7.5, -1.8, SW)
    boolean(t, box("tg", -13, 13, 92.2, 92.8, -8, -4.5, None)); bevel(t, 0.25, 1, 35, worn=1); take.append(t)
mrel = box("mrel", -14.6, -12.4, 26, 32.5, -18, -12.4, PW)
boolean(mrel, [box("mg", -15, -14.0, y - 0.3, y + 0.3, -19, -12, None) for y in (27.6, 29.2, 30.8)])
bevel(mrel, 0.4, 2, 35, worn=1)
pins = []
for (y, z, r) in ((22, -8.5, 1.5), (66, -6.5, 1.5), (4, -6.0, 1.4)):
    for sx in (1, -1):
        p = lathe("pin", [(0, 11.4), (r, 11.4), (r, 11.85), (r * 0.6, 12.05), (0, 12.05)], 14, SW, T(0, y, z), axis='x')
        if sx < 0: p.data.transform(S(-1, 1, 1)); p.data.flip_normals()
        pins.append(p)

# ---- magazine: 17 rounds double stack, witness holes, floorplate ----
mag = prism("magbody", rrect(-11.0, -16.0, 11.0, 16.0, 3.0, 4), 'z', -92, 0, [steel, worn])
lips = prism("lipsec", [(-11.2, -1), (11.2, -1), (11.2, -12), (6, -2), (6, 8), (-6, 8), (-6, -2), (-11.2, -12)], 'y', -17, 17, None)
boolean(mag, box("top", -4.6, 4.6, -12, 14, -4, 3, None))
mc = []
for k, n in enumerate((17, 15, 13, 11, 9, 7, 5)):
    mc.append(lathe("wh", [(1.1, -17.5), (1.1, -14.5)], 10, None, T(0 if k % 2 == 0 else 0, 0, -14 - k * 9.4) @ T(0, 0, 0), axis='y'))
boolean(mag, mc)
seam = [box("rib", sx * 10.85, sx * 11.35, -14.5, -13.5, -88, -6, [steel]) for sx in (1, -1)]
seam += [box("rib", sx * 10.85, sx * 11.35, 13.5, 14.5, -88, -6, [steel]) for sx in (1, -1)]
bevel(mag, 0.4, 2, 35, worn=1)
foll = box("foll", -5, 5, -12, 13, -2.0, -0.5, [dark])
case = lathe("case", [(0, -12), (4.6, -12), (4.95, -11.4), (4.95, 7.5), (0, 7.5)], 18, [brass])
bul = lathe("bul", [(4.5, 7.2), (4.5, 10), (3.8, 12.2), (2.4, 13.6), (0.9, 14.3), (0, 14.4)], 18, [cup])
r1 = join([case, bul], "r1"); r1.data.transform(T(1.8, -1.0, 4.6))
fp = prism("floor", rrect(-13.2, -19.5, 13.2, 18.5, 4, 4), 'z', -98, -91.5, PW)
boolean(fp, [box("fl", -14, 14, 17, 19.5, -95.5, -91, None)])
bevel(fp, 0.7, 2, 35, worn=1)
magj = join([mag] + seam + [foll, r1, fp], "G17_mag")
magj.data.transform(MM)

ORIGIN = Vector((0, A.x, A.y))
body = join([slide, plate, rs, ul, ur, ub, fs, fdot, ext, hood, barrel, rod, frame, rail, guard, trig, blade, grip, stopl, mrel]
            + take + pins, "G17_body")
F = S(0.001, 0.001, 0.001) @ T(*(-ORIGIN))
for o in (body, magj):
    box_uv(o); finish(o); o.data.transform(F)
def g(p):
    q = (Vector(p) - ORIGIN) * 0.001; return [round(q.x, 4), round(q.z, 4), round(-q.y, 4)]
mn, mx = bounds(magj); mc_ = (mn + mx) / 2; bmn, bmx = bounds(body)
info = {"id": "glock", "name": "Glock 17", "kind": "pistol",
        "rearSight": g((0, 11, 31.4)), "frontSight": g((0, 174.4, 34.4)), "muzzle": g((0, 185.6, 17)),
        "support": g((0, 30, -44)), "magOffset": [round(float(mc_[0]), 4), round(float(mc_[2]), 4), round(float(-mc_[1]), 4)],
        "length": round(float(bmx[1] - bmn[1]), 4), "tris": tris(body), "magTris": tris(magj)}
print("INFO", json.dumps(info, ensure_ascii=False))
json.dump(info, open(OUT + "/info.json", "w"), ensure_ascii=False)
export([body], OUT + "/glock-body.glb"); export([magj], OUT + "/glock-mag.glb")
if "--proof" in sys.argv:
    print("CENTER", (bmn + bmx) / 2); proof([body, magj], "/tmp/glock/proof", Vector(((bmn + bmx) / 2).tolist()), 0.4)
