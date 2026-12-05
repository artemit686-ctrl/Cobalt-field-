# art/roblox-cz/lvl5.py: CONFLICT ZONE ур.5 (medium kit) for the blocky R6 fighter: a5h green ballistic helmet with flipped NVG,
# a5v grey heavy plate carrier, a5b medium frame pack. Same rig and skinning as build.py; exports base / КОБРА / СТАЛЬНОЙ.
exec(open("/workspace/art/roblox-cz/head.py").read())
OUT = "/workspace/art/roblox-cz/lvl5/"
M.update(
  l5green=mat("l5green", (58,74,48), rough=0.62), l5greenD=mat("l5greenD", (40,50,33), rough=0.8),
  l5grey=mat("l5grey", (88,90,92), rough=0.6), l5greyD=mat("l5greyD", (52,54,56), rough=0.82), l5greyM=mat("l5greyM", (68,70,72), rough=0.8),
  l5web=mat("l5web", (19,19,20), rough=0.85), l5hw=mat("l5hw", (16,16,17), rough=0.45), l5metal=mat("l5metal", (58,60,62), rough=0.35, metal=1.0),
  l5sand=mat("l5sand", (150,128,90), rough=0.85), l5sandD=mat("l5sandD", (112,94,64), rough=0.85), l5groove=mat("l5groove", (30,31,32), rough=0.9),
  l5velcro=mat("l5velcro", (46,48,44), rough=0.95), l5patch=mat("l5patch", (128,112,78), rough=0.8), l5orange=mat("l5orange", (190,82,24), rough=0.7),
  l5wear=mat("l5wear", (122,124,124), rough=0.5, metal=0.3), l5packc=mat("l5packc", (78,80,80), rough=0.8))
GROUPS = {}; CUR = ["a5h"]
_finish = finish
def finish(*a, **k):
    ob = _finish(*a, **k); GROUPS.setdefault(CUR[0], []).append(ob); return ob
P_ = {1: Vector((AX, 0, SZ)), -1: Vector((-AX, 0, SZ))}
def droop(ob, sx, deg=16):
    R = Matrix.Rotation(math.radians(deg * sx), 4, "Y"); P = P_[sx]
    for v in ob.data.vertices: v.co = P + (R @ (v.co - P))
def armbox(name, s, sx, a, b, grow, material, bone, bevel=0.03, seg=3):
    hw, hd = U * 0.39, TD; lo, hi = (min(a*sx, b*sx), max(a*sx, b*sx))
    ob = box(name, (lo, -hd - grow, SZ + 0.14 - 2*hw - grow), (hi, hd + grow, SZ + 0.14 + grow), material, bone, bevel, seg=seg); droop(ob, sx); return ob
def armpatch(name, sx, a, b, z0, z1, y0, y1, material, bone, bevel=0.004):
    lo, hi = (min(a*sx, b*sx), max(a*sx, b*sx)); ob = box(name, (lo, y0, z0), (hi, y1, z1), material, bone, bevel, seg=1); droop(ob, sx); return ob
def tube(name, pts, r, material, bone, verts=8):
    for i in range(len(pts) - 1):
        a, b = Vector(pts[i]), Vector(pts[i+1]); d = b - a
        cyl(name, (a + b) / 2, d, r, d.length + r * 1.2, material, bone, verts)
def bolt(name, c, axis, bone, r=0.007): cyl(name, c, axis, r, 0.008, "l5metal", bone, 8)
X0 = TW + 0.004
hz = 1.40
# ======================= a5h: green ballistic helmet =======================
CUR[0] = "a5h"
H = "Head"
box("a5h_crown", (-0.20, -0.195, hz + 0.065), (0.20, 0.205, hz + 0.20), "l5green", H, 0.066, seg=5)
for ex in (-1, 1):   # mid-cut side skirts, stepped behind the ear
    box("a5h_skirt", (min(ex*0.155, ex*0.203), -0.085, hz - 0.025), (max(ex*0.155, ex*0.203), 0.204, hz + 0.10), "l5green", H, 0.022)
    box("a5h_skirt_lo", (min(ex*0.155, ex*0.201), 0.02, hz - 0.075), (max(ex*0.155, ex*0.201), 0.203, hz - 0.01), "l5green", H, 0.02)
    box("a5h_edge", (min(ex*0.150, ex*0.204), -0.088, hz - 0.03), (max(ex*0.150, ex*0.204), 0.02, hz - 0.018), "l5greenD", H, 0.004)
box("a5h_back", (-0.201, 0.155, hz - 0.075), (0.201, 0.205, hz + 0.10), "l5green", H, 0.022)
box("a5h_backedge", (-0.203, 0.15, hz - 0.082), (0.203, 0.207, hz - 0.068), "l5greenD", H, 0.004)
# helmet cover: elastic bands round and over the crown, offset, not mirrored
box("a5h_band", (-0.203, -0.198, hz + 0.095), (0.203, 0.208, hz + 0.118), "l5greenD", H, 0.068, seamless=("z-", "z+"), seg=5)
box("a5h_bandtop", (0.048, -0.198, hz + 0.07), (0.07, 0.208, hz + 0.203), "l5greenD", H, 0.068, seamless=("x-", "x+"), seg=5)
box("a5h_bandtop", (-0.128, -0.198, hz + 0.07), (-0.108, 0.208, hz + 0.203), "l5greenD", H, 0.068, seamless=("x-", "x+"), seg=5)
box("a5h_coverseam", (-0.004, -0.15, hz + 0.199), (0.004, 0.16, hz + 0.203), "l5groove", H, 0.0)
box("a5h_velcro", (0.085, 0.204, hz + 0.0), (0.165, 0.211, hz + 0.055), "l5velcro", H, 0.003, seg=1)
box("a5h_ir", (0.11, 0.208, hz + 0.012), (0.14, 0.218, hz + 0.042), "l5hw", H, 0.004, seg=1)
box("a5h_patch", (0.199, 0.06, hz + 0.02), (0.207, 0.135, hz + 0.065), "l5patch", H, 0.003, seg=1)
# side rails with teeth and end bolts
for ex in (-1, 1):
    x0, x1 = (min(ex*0.198, ex*0.222), max(ex*0.198, ex*0.222))
    box("a5h_rail", (x0, -0.075, hz + 0.0), (x1, 0.13, hz + 0.042), "l5hw", H, 0.006, seg=2)
    for i in range(6):
        y = -0.055 + i * 0.03
        box("a5h_tooth", (x0 + (0.0 if ex > 0 else -0.004), y, hz + 0.042), (x1 + (0.004 if ex > 0 else 0.0), y + 0.016, hz + 0.05), "l5hw", H, 0.0)
    for y in (-0.062, 0.117): bolt("a5h_railbolt", (ex*0.224, y, hz + 0.021), X, H, 0.006)
# NVG shroud, mount arm, flipped-up twin tubes
box("a5h_shroud", (-0.045, -0.212, hz + 0.06), (0.045, -0.188, hz + 0.145), "l5hw", H, 0.01, seg=2)
for bx, bz in ((-0.03, hz + 0.075), (0.03, hz + 0.075), (0.0, hz + 0.13)): bolt("a5h_shbolt", (bx, -0.214, bz), Y, H, 0.006)
box("a5h_mount", (-0.028, -0.25, hz + 0.105), (0.028, -0.205, hz + 0.15), "l5hw", H, 0.008, seg=2)
cyl("a5h_pivot", (0, -0.243, hz + 0.145), X, 0.014, 0.075, "l5metal", H, 12)
box("a5h_bridge", (-0.082, -0.28, hz + 0.14), (0.082, -0.238, hz + 0.19), "l5hw", H, 0.012, seg=2)
ax_ = Vector((0, -0.38, 1)).normalized()
for tx in (-0.048, 0.048):
    c = Vector((tx, -0.272, hz + 0.235))
    cyl("a5h_tube", c, ax_, 0.029, 0.115, "l5hw", H, 16, 0.005)
    cyl("a5h_tring", c + ax_ * 0.045, ax_, 0.032, 0.014, "l5metal", H, 16)
    cyl("a5h_lens", c + ax_ * 0.0585, ax_, 0.023, 0.004, "nvglens", H, 16)
    cyl("a5h_eyecup", c - ax_ * 0.065, ax_, 0.032, 0.02, "l5web", H, 16, 0.004)
box("a5h_knob", (0.084, -0.268, hz + 0.15), (0.104, -0.248, hz + 0.18), "l5hw", H, 0.004, seg=1)
# battery counterweight on the back, strap over it, cable over the top to the shroud
box("a5h_batt", (-0.068, 0.198, hz + 0.025), (0.068, 0.262, hz + 0.125), "l5hw", H, 0.012, seg=2)
box("a5h_battlid", (-0.07, 0.2, hz + 0.095), (0.07, 0.265, hz + 0.105), "l5groove", H, 0.003, seg=1)
box("a5h_battstrap", (-0.022, 0.196, hz + 0.02), (0.012, 0.268, hz + 0.13), "l5greenD", H, 0.004, seg=1)
tube("a5h_cable", [(0.032, 0.24, hz + 0.12), (0.032, 0.205, hz + 0.18), (0.032, 0.17, hz + 0.203), (0.032, 0.05, hz + 0.209),
     (0.032, -0.08, hz + 0.209), (0.032, -0.15, hz + 0.203), (0.032, -0.19, hz + 0.183), (0.03, -0.202, hz + 0.14)], 0.007, "l5web", H)
# chin strap down from the ear covers, buckle on the right
for ex in (-1, 1):
    box("a5h_chin", (min(ex*0.158, ex*0.171), -0.055, hz - 0.155), (max(ex*0.158, ex*0.171), -0.028, hz - 0.02), "l5web", H, 0.003, seg=1)
box("a5h_chinlo", (-0.168, -0.056, hz - 0.168), (0.168, -0.027, hz - 0.148), "l5web", H, 0.004, seg=1)
box("a5h_buckle", (-0.18, -0.062, hz - 0.115), (-0.163, -0.02, hz - 0.08), "l5hw", H, 0.004, seg=1)
# ======================= a5v: grey heavy plate carrier =======================
CUR[0] = "a5v"
FY = -TD - 0.05; BY = TD + 0.05           # plate faces
# cummerbund under the plates' edges, wrapping the ribs
for ex in (-1, 1):
    lo, hi = sorted((ex*0.335, ex*0.366))
    box("a5v_cumside", (lo, -0.19, 0.79), (hi, 0.19, 0.955), "l5greyD", spine, 0.015)
    for zz in (0.825, 0.872, 0.919):
        box("a5v_cummolle", (min(ex*0.364, ex*0.37), -0.17, zz), (max(ex*0.364, ex*0.37), 0.17, zz + 0.016), "l5web", spine, 0.0)
    lo, hi = sorted((ex*0.25, ex*0.364))
    box("a5v_cumwing", (lo, -TD - 0.04, 0.79), (hi, -TD + 0.02, 0.955), "l5greyD", spine, 0.015)
    box("a5v_cumwingb", (lo, TD - 0.02, 0.79), (hi, TD + 0.04, 0.955), "l5greyD", spine, 0.015)
# front plate (shooter's cut), binding, wear on the top edges
box("a5v_front", (-0.29, FY, 0.795), (0.29, -TD + 0.012, 1.135), "l5grey", spine, 0.025)
box("a5v_frontcut", (-0.20, FY, 1.11), (0.20, -TD + 0.012, 1.215), "l5grey", spine, 0.025, seamless=("z-",))
box("a5v_frontbind", (-0.293, FY - 0.003, 0.79), (0.293, FY + 0.03, 0.81), "l5greyD", spine, 0.006, seg=1)
box("a5v_wear", (-0.17, FY - 0.002, 1.207), (0.12, FY + 0.012, 1.214), "l5wear", "Spine", 0.0)
box("a5v_wear2", (0.215, FY - 0.002, 1.125), (0.285, FY + 0.01, 1.131), "l5wear", "Spine", 0.0)
for bx in (-0.185, 0.185): bolt("a5v_cutbolt", (bx, FY - 0.003, 1.19), Y, "Spine")
for zz in (0.865, 0.915, 0.965):   # MOLLE webbing across the plate, under the pouches
    box("a5v_molle", (-0.282, FY - 0.006, zz), (0.282, FY + 0.003, zz + 0.017), "l5web", spine, 0.0)
# back plate, drag handle, MOLLE
box("a5v_back", (-0.285, TD - 0.012, 0.795), (0.285, BY, 1.15), "l5grey", spine, 0.025)
box("a5v_backcut", (-0.20, TD - 0.012, 1.13), (0.20, BY, 1.215), "l5grey", spine, 0.025, seamless=("z-",))
box("a5v_backbind", (-0.288, BY - 0.03, 0.79), (0.288, BY + 0.003, 0.81), "l5greyD", spine, 0.006, seg=1)
for zz in (0.86, 0.91, 0.96, 1.01, 1.06):
    box("a5v_bmolle", (-0.26, BY - 0.003, zz), (0.26, BY + 0.006, zz + 0.017), "l5web", spine, 0.0)
box("a5v_drag", (-0.06, BY - 0.004, 1.185), (0.06, BY + 0.03, 1.208), "l5web", "Spine", 0.006, seg=1)
for dx in (-0.06, 0.04): box("a5v_dragleg", (dx, BY - 0.004, 1.15), (dx + 0.02, BY + 0.028, 1.205), "l5web", "Spine", 0.004, seg=1)
box("a5v_nametape", (-0.09, BY, 1.10), (0.07, BY + 0.007, 1.135), "l5velcro", "Spine", 0.003, seg=1)
# shoulder straps over the jacket, front plate to back plate
for ex in (-1, 1):
    lo, hi = sorted((ex*0.10, ex*0.20))
    box("a5v_shstrap", (lo, FY + 0.005, 1.20), (hi, BY - 0.005, TORSO_TOP + 0.022), "l5greyD", "Spine", 0.012, seg=2)
    box("a5v_shstitch", (lo + 0.012, -0.12, TORSO_TOP + 0.02), (hi - 0.012, 0.12, TORSO_TOP + 0.025), "l5groove", "Spine", 0.0)
# thick padded collar round the neck (sits on the straps), stitched quilting lines
box("a5v_collarback", (-0.235, 0.168, 1.20), (0.235, 0.232, 1.335), "l5greyD", "Spine", 0.03)
for ex in (-1, 1):
    lo, hi = sorted((ex*0.168, ex*0.232))
    box("a5v_collarside", (lo, -0.14, 1.20), (hi, 0.2, 1.31), "l5greyD", "Spine", 0.028)
    box("a5v_collarstitch", (lo - 0.003, -0.12, 1.255), (hi + 0.003, 0.19, 1.26), "l5groove", "Spine", 0.0)
box("a5v_throat", (-0.16, -0.235, 1.19), (0.16, -0.168, 1.275), "l5greyD", "Spine", 0.028)
box("a5v_throatedge", (-0.162, -0.238, 1.262), (0.162, -0.17, 1.276), "l5greyM", "Spine", 0.006, seg=1)
box("a5v_collarstitchb", (-0.215, 0.229, 1.265), (0.215, 0.235, 1.27), "l5groove", "Spine", 0.0)
# four pouches in a row: three rifle-mag pouches and one wider general pouch, each with a flap, tab and stitching
def pouch(cx, w, z0, z1, d, tab=True, bungee=False):
    y0 = FY - d
    box("a5v_pouch", (cx - w/2, y0, z0), (cx + w/2, FY + 0.006, z1), "l5greyD", "Spine01", 0.012, seg=2)
    box("a5v_flap", (cx - w/2 - 0.004, y0 - 0.008, z1 - 0.048), (cx + w/2 + 0.004, FY + 0.004, z1 + 0.012), "l5greyM", "Spine01", 0.009, seg=2)
    box("a5v_stitch", (cx - w/2 + 0.012, y0 - 0.002, z0 + 0.024), (cx + w/2 - 0.012, y0 + 0.002, z0 + 0.028), "l5groove", "Spine01", 0.0)
    if tab: box("a5v_tab", (cx - 0.016, y0 - 0.014, z1 - 0.07), (cx + 0.016, y0 - 0.004, z1 - 0.032), "l5web", "Spine01", 0.003, seg=1)
    if bungee: box("a5v_bungee", (cx - 0.006, y0 - 0.012, z1 - 0.03), (cx + 0.006, y0 - 0.006, z1 + 0.025), "l5hw", "Spine01", 0.002, seg=1)
pouch(-0.198, 0.104, 0.835, 1.0, 0.072, bungee=True)
pouch(-0.087, 0.104, 0.835, 1.0, 0.072)
pouch(0.024, 0.104, 0.84, 0.993, 0.068, bungee=True)
pouch(0.162, 0.126, 0.858, 0.972, 0.058, tab=False)
box("a5v_zip", (0.104, FY - 0.061, 0.905), (0.22, FY - 0.056, 0.91), "l5groove", "Spine01", 0.0)
box("a5v_zippull", (0.2, FY - 0.068, 0.885), (0.21, FY - 0.058, 0.91), "l5hw", "Spine01", 0.002, seg=1)
# admin pouch on the chest, velcro name patch, tan unit patch
box("a5v_admin", (-0.09, FY - 0.04, 1.025), (0.09, FY + 0.006, 1.118), "l5greyD", "Spine", 0.012, seg=2)
box("a5v_adminvel", (-0.07, FY - 0.045, 1.06), (0.03, FY - 0.038, 1.103), "l5velcro", "Spine", 0.003, seg=1)
box("a5v_adminpatch", (0.04, FY - 0.047, 1.062), (0.075, FY - 0.038, 1.1), "l5patch", "Spine", 0.003, seg=1)
box("a5v_adminzip", (-0.08, FY - 0.043, 1.038), (0.08, FY - 0.039, 1.043), "l5groove", "Spine", 0.0)
# tourniquet upright on the right, orange tab
cyl("a5v_tq", (-0.236, FY - 0.022, 1.08), Z, 0.022, 0.1, "l5hw", "Spine", 12, 0.004)
box("a5v_tqband", (-0.26, FY - 0.047, 1.1), (-0.212, FY - 0.004, 1.115), "l5web", "Spine", 0.003, seg=1)
box("a5v_tqtab", (-0.248, FY - 0.05, 1.125), (-0.224, FY - 0.04, 1.148), "l5orange", "Spine", 0.003, seg=1)
# grenade pouch on the left cummerbund wing
box("a5v_nade", (0.293, FY - 0.055, 0.81), (0.356, FY + 0.012, 0.925), "l5greyD", "Spine01", 0.014, seg=2)
box("a5v_nadeflap", (0.29, FY - 0.062, 0.895), (0.359, FY + 0.01, 0.94), "l5greyM", "Spine01", 0.01, seg=2)
cyl("a5v_nadespoon", (0.3245, FY - 0.03, 0.952), Z, 0.022, 0.03, "l5metal", "Spine01", 12, 0.003)
# radio on the left side in its pouch, antenna up the back, cable round the front to the PTT on the strap
box("a5v_radiopouch", (0.356, 0.05, 0.80), (0.402, 0.212, 0.895), "l5greyD", "Spine01", 0.01, seg=2)
box("a5v_radio", (0.36, 0.06, 0.88), (0.398, 0.2, 0.958), "l5hw", "Spine01", 0.008, seg=2)
cyl("a5v_knob", (0.379, 0.08, 0.968), Z, 0.009, 0.022, "l5hw", "Spine01", 10)
cyl("a5v_antbase", (0.379, 0.185, 0.975), Z, 0.012, 0.04, "l5hw", "Spine", 10)
cyl("a5v_ant", (0.379, 0.185, 1.21), Z, 0.0055, 0.44, "l5hw", "Spine", 8)
cyl("a5v_anttip", (0.379, 0.185, 1.432), Z, 0.009, 0.012, "l5hw", "Spine", 8)
tube("a5v_ptt_cable", [(0.38, 0.065, 0.93), (0.372, -0.12, 0.935), (0.33, -0.205, 0.94), (0.27, -0.232, 0.97), (0.272, FY - 0.006, 1.06),
     (0.2, FY - 0.006, 1.145), (0.155, FY - 0.006, 1.162)], 0.006, "l5web", "Spine")
box("a5v_ptt", (0.125, FY - 0.03, 1.15), (0.178, FY + 0.004, 1.2), "l5hw", "Spine", 0.007, seg=2)
cyl("a5v_pttbtn", (0.1515, FY - 0.033, 1.175), Y, 0.012, 0.008, "l5greyM", "Spine", 10)
# carabiner on the right shoulder strap
for (a, b) in (((-0.16, -0.232, 1.142), (-0.155, -0.226, 1.19)), ((-0.135, -0.232, 1.142), (-0.13, -0.226, 1.19)),
               ((-0.16, -0.232, 1.142), (-0.13, -0.226, 1.147)), ((-0.16, -0.232, 1.185), (-0.13, -0.226, 1.19))):
    box("a5v_carab", a, b, "l5metal", "Spine", 0.0015, seg=1)
box("a5v_carabgate", (-0.137, -0.234, 1.15), (-0.133, -0.229, 1.18), "l5orange", "Spine", 0.0, seg=1)
# dump pouch rolled on the right hip
box("a5v_dump", (-0.398, -0.1, 0.665), (-0.347, 0.095, 0.79), "l5greyD", "Hips", 0.018, seg=2)
box("a5v_dumproll", (-0.404, -0.104, 0.73), (-0.345, 0.099, 0.775), "l5greyM", "Hips", 0.014, seg=2)
box("a5v_dumpbungee", (-0.407, -0.02, 0.66), (-0.396, -0.005, 0.795), "l5hw", "Hips", 0.003, seg=1)
box("a5v_dumpclip", (-0.402, 0.02, 0.785), (-0.346, 0.05, 0.82), "l5web", "Hips", 0.004, seg=1)
# shoulder pads: deltoid plates, inner layer, bicep strap, patches
for s, sx in (("Left", 1), ("Right", -1)):
    armbox(s + "_a5pad", s, sx, X0 - 0.01, X0 + 0.15, 0.032, "l5grey", s + "Arm", 0.03, 3)
    armbox(s + "_a5pad2", s, sx, X0 + 0.11, X0 + 0.20, 0.018, "l5greyD", s + "Arm", 0.02, 2)
    armbox(s + "_a5padstrap", s, sx, X0 + 0.205, X0 + 0.235, 0.006, "l5web", s + "Arm", 0.004, 1)
    armpatch(s + "_a5padedge", sx, X0 + 0.135, X0 + 0.142, SZ + 0.14 - 0.273 - 0.03, SZ + 0.175, -TD - 0.036, TD + 0.036, "l5greyM", s + "Arm", 0.0)
    if sx > 0:
        armpatch(s + "_a5flag", sx, X0 + 0.03, X0 + 0.11, SZ - 0.05, SZ + 0.02, -TD - 0.04, -TD - 0.03, "l5patch", s + "Arm")
    else:
        armpatch(s + "_a5vel", sx, X0 + 0.025, X0 + 0.12, SZ - 0.06, SZ + 0.03, -TD - 0.04, -TD - 0.03, "l5velcro", s + "Arm")
        armpatch(s + "_a5blood", sx, X0 + 0.04, X0 + 0.075, SZ - 0.045, SZ + 0.015, -TD - 0.044, -TD - 0.038, "l5patch", s + "Arm")
    bolt(s + "_a5padbolt", (sx * (X0 + 0.02), 0, SZ + 0.14 + 0.034), Z, s + "Arm")
# groin flap from the hips
box("a5v_groin", (-0.12, -TD - 0.052, 0.52), (0.12, -TD - 0.008, 0.80), "l5grey", "Hips", 0.024)
box("a5v_groinbind", (-0.124, -TD - 0.056, 0.512), (0.124, -TD - 0.005, 0.54), "l5greyD", "Hips", 0.008, seg=1)
box("a5v_groinstitch", (-0.095, -TD - 0.055, 0.555), (0.095, -TD - 0.05, 0.559), "l5groove", "Hips", 0.0)
box("a5v_groinvel", (-0.06, -TD - 0.058, 0.62), (0.05, -TD - 0.05, 0.69), "l5velcro", "Hips", 0.003, seg=1)
for gx in (-0.085, 0.085): bolt("a5v_groinsnap", (gx, -TD - 0.055, 0.765), Y, "Hips", 0.008)
# ======================= a5b: medium assault pack (rigid on Spine) =======================
CUR[0] = "a5b"
S = "Spine"; F = TD + 0.04
for px in (-1, 1):
    cyl("a5b_frame", (px*0.215, F + 0.016, 1.035), Z, 0.016, 0.73, "l5metal", S, 12)
    cyl("a5b_framecap", (px*0.215, F + 0.016, 1.405), Z, 0.019, 0.02, "l5hw", S, 12)
for zz in (0.70, 1.37): cyl("a5b_framebar", (0, F + 0.016, zz), X, 0.014, 0.43, "l5metal", S, 12)
box("a5b_body", (-0.195, F + 0.025, 0.74), (0.195, F + 0.235, 1.22), "l5packc", S, 0.04)
box("a5b_seam", (-0.197, F + 0.12, 0.76), (0.197, F + 0.125, 1.2), "l5groove", S, 0.0)
box("a5b_lid", (-0.205, F + 0.02, 1.17), (0.205, F + 0.252, 1.30), "l5greyD", S, 0.035)
box("a5b_lidbind", (-0.207, F + 0.25, 1.168), (0.207, F + 0.256, 1.185), "l5web", S, 0.003, seg=1)
for lx in (-0.11, 0.09):
    box("a5b_lidstrap", (lx - 0.017, F + 0.233, 0.95), (lx + 0.017, F + 0.258, 1.21), "l5web", S, 0.004, seg=1)
    box("a5b_buckle", (lx - 0.024, F + 0.24, 1.09), (lx + 0.024, F + 0.27, 1.135), "l5hw", S, 0.005, seg=1)
box("a5b_pocket", (-0.15, F + 0.228, 0.80), (0.15, F + 0.30, 1.12), "l5greyD", S, 0.025)
box("a5b_pzip", (-0.13, F + 0.299, 1.095), (0.13, F + 0.304, 1.1), "l5groove", S, 0.0)
box("a5b_ppull", (0.105, F + 0.3, 1.07), (0.118, F + 0.31, 1.1), "l5hw", S, 0.002, seg=1)
for zz in (0.86, 0.92): box("a5b_pmolle", (-0.14, F + 0.298, zz), (0.14, F + 0.306, zz + 0.017), "l5web", S, 0.0)
box("a5b_pvel", (-0.11, F + 0.299, 0.97), (-0.02, F + 0.306, 1.03), "l5velcro", S, 0.003, seg=1)
# side pockets: left tall bottle pocket with cap, right flat flapped pocket; compression straps
box("a5b_sideL", (0.188, F + 0.05, 0.775), (0.258, F + 0.2, 1.09), "l5greyD", S, 0.025)
cyl("a5b_bottle", (0.223, F + 0.125, 1.1), Z, 0.032, 0.04, "l5hw", S, 14, 0.006)
box("a5b_sideLstrap", (0.185, F + 0.045, 1.0), (0.262, F + 0.205, 1.025), "l5web", S, 0.004, seg=1)
box("a5b_sideR", (-0.25, F + 0.06, 0.80), (-0.188, F + 0.19, 1.0), "l5greyD", S, 0.02)
box("a5b_sideRflap", (-0.254, F + 0.055, 0.96), (-0.186, F + 0.195, 1.012), "l5greyM", S, 0.01, seg=2)
for zz in (0.90, 1.12):
    for px in (-1, 1):
        lo, hi = sorted((px*0.194, px*0.2))
        box("a5b_comp", (lo, F + 0.03, zz), (hi, F + 0.23, zz + 0.024), "l5web", S, 0.0)
# bedroll strapped on the lid
cyl("a5b_roll", (0, F + 0.13, 1.372), X, 0.074, 0.52, "l5sand", S, 24, 0.02)
cyl("a5b_rollend", (0, F + 0.13, 1.372), X, 0.045, 0.526, "l5sandD", S, 16)
for rx in (-0.17, 0.155):
    cyl("a5b_rollstrap", (rx, F + 0.13, 1.372), X, 0.079, 0.03, "l5web", S, 24)
    box("a5b_rollbuckle", (rx - 0.022, F + 0.11, 1.443), (rx + 0.022, F + 0.15, 1.462), "l5hw", S, 0.004, seg=1)
# shoulder straps outside the collar, over the shoulder and down the plate; sternum strap
for sx in (-1, 1):
    lo, hi = sorted((sx*0.225, sx*0.29))
    box("a5b_strapTop", (lo, -0.20, 1.235), (hi, F + 0.05, 1.29), "l5greyD", S, 0.012, seg=2)
    box("a5b_strapUp", (lo, -0.215, 1.12), (hi, -0.172, 1.29), "l5greyD", S, 0.012, seg=2)
    box("a5b_strapLo", (lo + 0.005, FY - 0.025, 0.98), (hi - 0.005, FY + 0.004, 1.14), "l5web", S, 0.006, seg=2)
    box("a5b_strapstitch", (lo + 0.01, -0.218, 1.15), (hi - 0.01, -0.214, 1.155), "l5groove", S, 0.0)
    tx = sx * 0.27
    box("a5b_ladder", (tx - 0.02, FY - 0.03, 0.965), (tx + 0.02, FY - 0.018, 0.99), "l5hw", S, 0.003, seg=1)
    box("a5b_tail", (tx - 0.011, FY - 0.022, 0.88), (tx + 0.011, FY - 0.015, 0.97), "l5web", S, 0.002, seg=1)
box("a5b_sternum", (-0.25, -0.236, 1.172), (0.25, -0.222, 1.19), "l5web", S, 0.003, seg=1)
box("a5b_sternbuckle", (-0.025, -0.244, 1.165), (0.025, -0.228, 1.197), "l5hw", S, 0.004, seg=1)
# ---- export each group with the rig, then КОБРА / СТАЛЬНОЙ
def export(g, suffix=""):
    bpy.ops.object.select_all(action="DESELECT"); arm.select_set(True)
    for o in GROUPS[g]: o.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(filepath=OUT + f"cz-{g}{suffix}.glb", use_selection=True, export_apply=True, export_animations=False)
TR = {}
for g, obs in GROUPS.items():
    export(g); TR[g] = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs)
print("TRIS", TR)
def lum(m):
    c = m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value; return 0.3*c[0] + 0.59*c[1] + 0.11*c[2]
GLASS = ("nvglens",)
BLACKEN = ("l5green", "l5grey", "l5packc")
YELLOW = ("l5greenD", "l5greyD", "l5greyM", "l5web", "l5sand", "l5sandD", "l5wear")
VC = {}
def variant(m, v):
    k = (m.name, v)
    if k in VC: return VC[k]
    n = m.copy(); n.name = m.name + "_" + v; b = n.node_tree.nodes["Principled BSDF"]
    if v == "steel" and m.name not in GLASS:
        L = lum(m) ** (1/2.2); t = 0.35 + 0.9 * L
        b.inputs["Base Color"].default_value = ((14/255*t)**2.2*3, (22/255*t)**2.2*3, (48/255*t)**2.2*3, 1); b.inputs["Metallic"].default_value = 0.35; b.inputs["Roughness"].default_value = 0.45
        b.inputs["Emission Strength"].default_value = 0.0
    if v == "cobra" and m.name in BLACKEN:
        b.inputs["Base Color"].default_value = ((22/255)**2.2, (22/255)**2.2, (24/255)**2.2, 1); b.inputs["Roughness"].default_value = 0.4; b.inputs["Metallic"].default_value = 0.2
    if v == "cobra" and m.name in YELLOW:
        y = ((250/255)**2.2, (196/255)**2.2, (12/255)**2.2, 1)
        b.inputs["Base Color"].default_value = y; b.inputs["Roughness"].default_value = 0.35; b.inputs["Metallic"].default_value = 0.0
        b.inputs["Emission Color"].default_value = y; b.inputs["Emission Strength"].default_value = 0.35
    VC[k] = n; return n
for g, obs in GROUPS.items():
    for v in ("cobra", "steel"):
        keep = {o.name: [s_.material for s_ in o.material_slots] for o in obs}
        for o in obs:
            for s_ in o.material_slots: s_.material = variant(s_.material, v)
        export(g, "-" + v)
        for o in obs:
            for s_, m_ in zip(o.material_slots, keep[o.name]): s_.material = m_
print("VARIANTS done")
