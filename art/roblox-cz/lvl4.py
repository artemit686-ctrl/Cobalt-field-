# art/roblox-cz/lvl4.py: CONFLICT ZONE ур.4 light kit on the blocky R6 fighter (helpers rebuild, creator 2026-12-05):
# a4h FAST high-cut charcoal helmet + smoked goggles + comms headset; a4v olive chest rig/plate carrier; a4b small olive assault pack.
# Roblox block style: bevelled blocks, no fingers, layered plate < pouches < straps; asymmetric radio/PTT/tourniquet/carabiner.
exec(open("/workspace/art/roblox-cz/head.py").read())
from mathutils import Euler
OUT = "/workspace/art/roblox-cz/lvl4/"
hz = 1.40; HR = 0.165
M.update(olive4=mat("olive4", (70,74,56)), oliveD4=mat("oliveD4", (48,52,38)), pouch4=mat("pouch4", (88,90,66)),
  web4=mat("web4", (17,18,18), rough=0.9), char4=mat("char4", (36,38,36), rough=0.6), rubber4=mat("rubber4", (24,25,25), rough=0.75),
  smoke4=mat("smoke4", (16,18,20), rough=0.04), cup4=mat("cup4", (20,20,21), rough=0.45), velcro4=mat("velcro4", (30,31,30), rough=1.0),
  wear4=mat("wear4", (98,98,78), rough=0.95), metal4=mat("metal4", (120,122,124), rough=0.35, metal=1.0), gun4=mat("gun4", (42,43,44), rough=0.4, metal=0.8),
  mag4=mat("mag4", (28,28,29), rough=0.5), red4=mat("red4", (150,28,22), rough=0.7), tan4=mat("tan4", (120,110,84), rough=0.9),
  plate4=mat("plate4", (50,54,40)), bag4=mat("bag4", (60,64,46)), bagD4=mat("bagD4", (42,46,33)))
GROUPS = {}; CUR = ["a4h"]
_finish = finish
def finish(*a, **k):
    ob = _finish(*a, **k); GROUPS.setdefault(CUR[0], []).append(ob); return ob
def B(name, mn, mx, m, bones, bevel=0.01, seg=2, seamless=()):
    mn = [min(a, b) for a, b in zip(mn, mx)]; mx2 = [max(a, b) for a, b in zip(mn, mx)]
    return box(name, mn, [max(a, b) for a, b in zip(mx, mn)], m, bones, bevel, seamless=seamless, seg=seg)
def O(name, c, s, m, bones, rot=(0, 0, 0), bevel=0.006, seg=1):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, affect="EDGES", profile=0.5, clamp_overlap=True)
    P = Matrix.Translation(Vector(c)) @ Euler([math.radians(r) for r in rot]).to_matrix().to_4x4()
    return finish(bm, name, m, bones, place=P)
def rod(name, a, b, r, m, bone, verts=8):
    a, b = Vector(a), Vector(b); return cyl(name, (a + b) / 2, b - a, r, (b - a).length, m, bone, verts)
def molle(name, x0, x1, y, z, m_web, m_tack, bones, face="-y", step=0.062):
    """one PALS row: black web strip with lighter bar-tack stitches"""
    if face == "-y":
        B(name, (x0, y - 0.007, z), (x1, y + 0.002, z + 0.022), m_web, bones, 0.003, 1)
        x = x0 + 0.02
        while x < x1 - 0.01: B(name + "_t", (x - 0.003, y - 0.009, z + 0.003), (x + 0.003, y - 0.004, z + 0.019), m_tack, bones, 0); x += step
    else:  # side faces: x is constant, x0..x1 are y
        sx = 1 if y > 0 else -1
        B(name, (y - 0.003*sx, x0, z), (y + 0.007*sx, x1, z + 0.022), m_web, bones, 0.003, 1)
        t = x0 + 0.02
        while t < x1 - 0.01: B(name + "_t", (y + 0.004*sx, t - 0.003, z + 0.003), (y + 0.009*sx, t + 0.003, z + 0.019), m_tack, bones, 0); t += step

# ================= a4h: FAST high-cut =================
CUR[0] = "a4h"; H = "Head"
B("a4_shell", (-0.19, -0.196, hz + 0.085), (0.19, 0.19, hz + 0.205), "char4", H, 0.075, 4, seamless=("z-",))
B("a4_rim", (-0.195, -0.201, hz + 0.08), (0.195, 0.195, hz + 0.098), "rubber4", H, 0.06, 3)
B("a4_brow", (-0.15, -0.199, hz + 0.07), (0.15, -0.12, hz + 0.1), "char4", H, 0.02, 2)
B("a4_nape", (-0.17, 0.05, hz - 0.04), (0.17, 0.192, hz + 0.1), "char4", H, 0.035, 3)
B("a4_naperim", (-0.174, 0.06, hz - 0.046), (0.174, 0.196, hz - 0.03), "rubber4", H, 0.012, 2)
# top velcro + IR tab, slightly off centre
B("a4_velcro", (-0.1, -0.105, hz + 0.198), (0.1, 0.095, hz + 0.212), "velcro4", H, 0.006, 1)
B("a4_ir", (0.028, 0.025, hz + 0.209), (0.07, 0.068, hz + 0.217), "tan4", H, 0.003, 1)
# front NVG shroud on the curve, two screws
O("a4_shroud", (0, -0.183, 1.574), (0.085, 0.02, 0.06), "gun4", H, (-40, 0, 0), 0.006, 2)
O("a4_shroudslot", (0, -0.194, 1.582), (0.03, 0.006, 0.03), "mag4", H, (-40, 0, 0), 0.002, 1)
for sx in (-1, 1): cyl("a4_screw", (sx * 0.03, -0.192, 1.566), (0, -0.766, 0.643), 0.006, 0.014, "metal4", H, 8)
# ARC side rails, grooves, bolts; ear cut-out between brow and nape
for sx in (-1, 1):
    B("a4_rail", (sx * 0.186, -0.14, hz + 0.088), (sx * 0.208, 0.1, hz + 0.12), "gun4", H, 0.005, 1)
    for i in range(6): B("a4_railslot", (sx * 0.207, -0.12 + i * 0.037, hz + 0.095), (sx * 0.211, -0.105 + i * 0.037, hz + 0.113), "mag4", H, 0)
    for yy in (-0.13, 0.09): cyl("a4_railbolt", (sx * 0.211, yy, hz + 0.104), X, 0.007, 0.008, "metal4", H, 8)
    # comms headset cup + rubber seal + headband stub
    B("a4_cupseal", (sx * 0.162, -0.065, hz - 0.05), (sx * 0.18, 0.065, hz + 0.086), "rubber4", H, 0.02, 2)
    O("a4_cup", (sx * 0.205, 0.0, hz + 0.018), (0.055, 0.115, 0.125), "cup4", H, (0, 0, 0), 0.035, 3)
    O("a4_cupcap", (sx * 0.234, 0.0, hz + 0.018), (0.012, 0.07, 0.075), "rubber4", H, (0, 0, 0), 0.008, 1)
    # goggle elastic band round the shell
    B("a4_band", (sx * 0.186, -0.12, hz + 0.122), (sx * 0.2, 0.115, hz + 0.15), "web4", H, 0.003, 1)
    O("a4_bandc", (sx * 0.172, 0.172, hz + 0.136), (0.075, 0.014, 0.028), "web4", H, (0, 0, -45 * sx), 0.003)
    O("a4_bandc", (sx * 0.172, -0.178, hz + 0.136), (0.075, 0.014, 0.028), "web4", H, (0, 0, 45 * sx), 0.003)
    B("a4_bandclip", (sx * 0.15, -0.226, hz + 0.118), (sx * 0.168, -0.2, hz + 0.154), "metal4", H, 0.004, 1)
    B("a4_bandadj", (sx * 0.199, 0.03, hz + 0.118), (sx * 0.205, 0.06, hz + 0.154), "metal4", H, 0.003, 1)
B("a4_bandback", (-0.115, 0.186, hz + 0.122), (0.115, 0.2, hz + 0.15), "web4", H, 0.003, 1)
# PTT volume knob on the right cup only, battery pouch on the back (left of centre)
cyl("a4_knob", (-0.215, -0.035, hz + 0.07), (0, 0, 1), 0.01, 0.025, "metal4", H, 10)
B("a4_batt", (-0.02, 0.186, hz + 0.09), (0.1, 0.232, hz + 0.16), "pouch4", H, 0.012, 2)
B("a4_battflap", (-0.024, 0.19, hz + 0.14), (0.104, 0.236, hz + 0.166), "oliveD4", H, 0.008, 1)
# goggles pushed up on the brow: rubber frame, two smoked lenses, vents
B("a4_gogframe", (-0.152, -0.238, hz + 0.088), (0.152, -0.19, hz + 0.172), "rubber4", H, 0.025, 3)
for ex in (-0.07, 0.07):
    B("a4_lens", (ex - 0.062, -0.247, hz + 0.1), (ex + 0.062, -0.23, hz + 0.162), "smoke4", H, 0.018, 2)
    for vx in (-0.03, 0.0, 0.03): B("a4_vent", (ex + vx - 0.009, -0.226, hz + 0.17), (ex + vx + 0.009, -0.206, hz + 0.175), "mag4", H, 0)
B("a4_nose", (-0.016, -0.244, hz + 0.086), (0.016, -0.22, hz + 0.118), "rubber4", H, 0.008, 1)
# boom mic on the left (+X)
rod("a4_boom", (0.215, -0.045, hz - 0.01), (0.15, -0.19, hz - 0.045), 0.007, "cup4", H)
rod("a4_boom2", (0.15, -0.19, hz - 0.045), (0.07, -0.205, hz - 0.058), 0.007, "cup4", H)
O("a4_mic", (0.058, -0.207, hz - 0.06), (0.04, 0.026, 0.026), "rubber4", H, (0, 0, 8), 0.011, 2)
O("a4_boomhinge", (0.222, -0.05, hz - 0.008), (0.02, 0.028, 0.028), "gun4", H, (0, 0, 0), 0.006)

# ================= a4v: olive chest rig / plate carrier =================
CUR[0] = "a4v"; S = spine
# layer 1: cummerbund + back panel + front plate (binding + face)
B("a4v_cumm", (-0.364, -0.19, 0.76), (0.364, 0.19, 0.95), "plate4", S, 0.02, 2)
B("a4v_back", (-0.245, 0.165, 0.82), (0.245, 0.207, 1.2), "plate4", S, 0.025, 2)
B("a4v_plate", (-0.262, -0.214, 0.8), (0.262, -0.165, 1.195), "web4", S, 0.028, 3)
B("a4v_plateface", (-0.25, -0.221, 0.812), (0.25, -0.2, 1.183), "plate4", S, 0.02, 2)
for sx in (-1, 1):
    for zz in (0.79, 0.84, 0.885): molle("a4v_smolle", -0.165, 0.16, sx * 0.364, zz, "web4", "oliveD4", S, face="x")
    B("a4v_cummtab", (sx * 0.24, -0.2, 0.77), (sx * 0.27, -0.186, 0.94), "velcro4", S, 0.004, 1)
for zz in (0.86, 0.93, 1.0, 1.07): molle("a4v_bmolle", -0.22, 0.22, 0.207, zz, "web4", "oliveD4", S, step=0.065) if False else None
for zz in (0.9, 0.97, 1.04): B("a4v_bmolle", (-0.22, 0.205, zz), (0.22, 0.213, zz + 0.022), "web4", S, 0.003, 1)
for zz in (1.128, 1.158): molle("a4v_molle", -0.235, 0.235, -0.221, zz, "web4", "oliveD4", S)
# edge wear on the plate's lower binding and corners
B("a4v_wear", (-0.21, -0.2155, 0.8), (0.04, -0.212, 0.806), "wear4", S, 0)
B("a4v_wear", (0.2, -0.2155, 1.188), (0.255, -0.212, 1.194), "wear4", S, 0)
B("a4v_wear", (-0.264, -0.2, 0.84), (-0.26, -0.18, 0.93), "wear4", S, 0)
# layer 2: pouches. three rifle mags (one bungee with a mag showing), a pistol mag, admin pouch
PO = [(-0.17, 0.092, 0.972, 0.068, "flap"), (-0.074, 0.092, 0.958, 0.066, "bungee"), (0.024, 0.09, 0.976, 0.07, "flap"), (0.112, 0.06, 0.928, 0.046, "flap")]
for i, (cx, w, top, d, st) in enumerate(PO):
    yf = -0.221 - d
    B("a4v_pouch", (cx - w/2, yf, 0.806), (cx + w/2, -0.215, top), "pouch4", S, 0.014, 2)
    for gx in (cx - w/2 + 0.012, cx + w/2 - 0.016): B("a4v_stitch", (gx, yf - 0.002, 0.82), (gx + 0.004, yf + 0.003, top - 0.045), "oliveD4", S, 0)
    B("a4v_stitch", (cx - w/2 + 0.012, yf - 0.002, 0.826), (cx + w/2 - 0.012, yf + 0.003, 0.83), "oliveD4", S, 0)
    if st == "flap":
        B("a4v_flap", (cx - w/2 - 0.004, yf - 0.008, top - 0.045), (cx + w/2 + 0.004, -0.217, top + 0.012), "oliveD4", S, 0.012, 2)
        B("a4v_flapvel", (cx - w/2 + 0.01, yf - 0.011, top - 0.044), (cx + w/2 - 0.01, yf - 0.007, top - 0.036), "velcro4", S, 0)
        B("a4v_tab", (cx - 0.011 + 0.006*i, yf - 0.016, top - 0.075), (cx + 0.011 + 0.006*i, yf - 0.008, top - 0.008), "web4", S, 0.003, 1)
    else:
        B("a4v_mag", (cx - 0.032, yf + 0.012, top - 0.02), (cx + 0.032, -0.226, top + 0.03), "mag4", S, 0.006, 1)
        B("a4v_magbase", (cx - 0.036, yf + 0.009, top + 0.026), (cx + 0.036, -0.223, top + 0.042), "mag4", S, 0.006, 1)
        B("a4v_cord", (cx - 0.007, yf - 0.004, top - 0.03), (cx + 0.007, -0.222, top + 0.047), "web4", S, 0.003, 1)
        B("a4v_cordtab", (cx - 0.014, yf - 0.012, top - 0.07), (cx + 0.014, yf - 0.002, top - 0.025), "web4", S, 0.004, 1)
        B("a4v_tie", (cx - w/2 - 0.003, yf - 0.003, top - 0.04), (cx + w/2 + 0.003, -0.216, top - 0.028), "web4", S, 0.003, 1)
B("a4v_admin", (-0.2, -0.25, 0.996), (0.085, -0.215, 1.118), "pouch4", S, 0.015, 2)
B("a4v_adminzip", (-0.188, -0.2525, 1.1), (0.072, -0.248, 1.107), "web4", S, 0)
B("a4v_adminpull", (0.058, -0.258, 1.08), (0.068, -0.25, 1.104), "metal4", S, 0.002, 1)
B("a4v_name", (-0.185, -0.254, 1.018), (-0.045, -0.247, 1.076), "velcro4", S, 0.004, 1)
B("a4v_nametape", (-0.176, -0.2565, 1.03), (-0.056, -0.253, 1.062), "tan4", S, 0.003, 1)
B("a4v_blood", (-0.03, -0.254, 1.03), (0.04, -0.247, 1.064), "velcro4", S, 0.003, 1)
for i in range(3): B("a4v_bloodmark", (-0.02 + i * 0.02, -0.2565, 1.04), (-0.008 + i * 0.02, -0.253, 1.054), "tan4", S, 0)
# carabiner off the plate's lower left
B("a4v_loop", (0.19, -0.228, 0.79), (0.215, -0.216, 0.815), "web4", S, 0.003, 1)
for (a, b) in (((0.188, 0.73), (0.194, 0.8)), ((0.212, 0.735), (0.218, 0.8)), ((0.188, 0.725), (0.218, 0.732)), ((0.188, 0.795), (0.218, 0.802))):
    B("a4v_carab", (a[0], -0.234, a[1]), (b[0], -0.228, b[1]), "metal4", S, 0.002, 1)
# layer 3: shoulder straps, buckles, PTT on the left, tourniquet on the right
for sx in (-1, 1):
    x0, x1 = sx * 0.13, sx * 0.21
    B("a4v_strap", (x0, -0.205, 1.222), (x1, 0.205, 1.262), "oliveD4", S, 0.012, 2)
    B("a4v_strapf", (x0, -0.232, 1.06), (x1, -0.2, 1.262), "oliveD4", S, 0.012, 2)
    B("a4v_strapb", (x0, 0.198, 1.12), (x1, 0.222, 1.262), "oliveD4", S, 0.01, 2)
    B("a4v_buckle", (sx * 0.135, -0.243, 1.165), (sx * 0.205, -0.229, 1.19), "metal4", S, 0.004, 1)
    B("a4v_buckleb", (sx * 0.152, -0.247, 1.169), (sx * 0.188, -0.24, 1.186), "mag4", S, 0, 1)
    for zz in (1.08, 1.12): B("a4v_strapst", (x0 + 0.01*sx, -0.2345, zz), (x1 - 0.01*sx, -0.23, zz + 0.004), "olive4", S, 0)
B("a4v_ptt", (0.145, -0.255, 1.02), (0.197, -0.226, 1.074), "mag4", S, 0.008, 2)
cyl("a4v_pttbtn", (0.171, -0.258, 1.047), Y, 0.014, 0.012, "gun4", "Spine", 12)
rod("a4v_cable", (0.395, -0.05, 0.905), (0.33, -0.205, 0.965), 0.006, "web4", "Spine01")
rod("a4v_cable2", (0.33, -0.205, 0.965), (0.19, -0.232, 1.025), 0.006, "web4", "Spine")
B("a4v_tq", (-0.205, -0.258, 1.07), (-0.135, -0.231, 1.2), "web4", S, 0.01, 2)
cyl("a4v_windlass", (-0.17, -0.264, 1.135), X, 0.009, 0.095, "mag4", "Spine", 10)
B("a4v_tqtag", (-0.214, -0.262, 1.168), (-0.192, -0.246, 1.202), "red4", S, 0.004, 1)
for zz in (1.088, 1.18): B("a4v_tqband", (-0.209, -0.261, zz), (-0.131, -0.228, zz + 0.012), "oliveD4", S, 0.003, 1)
# radio pouch on the left side, stubby antenna angled back under the arm
B("a4v_radio", (0.364, -0.055, 0.775), (0.43, 0.055, 0.93), "pouch4", S, 0.015, 2)
B("a4v_radioflap", (0.362, -0.06, 0.905), (0.436, 0.06, 0.948), "oliveD4", S, 0.01, 2)
B("a4v_radiocord", (0.428, -0.058, 0.84), (0.436, 0.058, 0.852), "web4", S, 0.003, 1)
B("a4v_radiotop", (0.385, 0.012, 0.94), (0.418, 0.05, 0.962), "mag4", S, 0.006, 1)
cyl("a4v_ant0", (0.4, 0.04, 0.965), Z, 0.012, 0.024, "gun4", "Spine01", 10)
rod("a4v_ant", (0.4, 0.042, 0.972), (0.4, 0.2, 0.985), 0.006, "mag4", "Spine01")

# ================= a4b: small assault pack, rigid on Spine =================
CUR[0] = "a4b"; P = "Spine"
B("a4b_body", (-0.18, 0.172, 0.88), (0.18, 0.322, 1.24), "bag4", P, 0.045, 3)
B("a4b_base", (-0.184, 0.168, 0.875), (0.184, 0.326, 0.92), "bagD4", P, 0.03, 2)
B("a4b_zipf", (-0.15, 0.32, 1.168), (0.15, 0.3265, 1.176), "web4", P, 0)
for sx in (-1, 1):
    B("a4b_zips", (sx * 0.178, 0.2, 1.168), (sx * 0.1845, 0.3, 1.176), "web4", P, 0)
for (zx, zl) in ((0.03, 0.03), (0.1, 0.022)):
    B("a4b_pull", (zx, 0.326, 1.14), (zx + 0.01, 0.33, 1.172), "metal4", P, 0.002, 1)
    B("a4b_pullcord", (zx + 0.002, 0.326, 1.14 - zl), (zx + 0.008, 0.332, 1.142), "web4", P, 0.002, 1)
# front stash pocket with its own zip, velcro field and two PALS rows
B("a4b_pocket", (-0.13, 0.31, 0.925), (0.13, 0.354, 1.13), "bagD4", P, 0.022, 2)
B("a4b_pocketzip", (-0.11, 0.352, 1.108), (0.11, 0.357, 1.114), "web4", P, 0)
B("a4b_pocketpull", (-0.105, 0.355, 1.085), (-0.095, 0.36, 1.112), "metal4", P, 0.002, 1)
B("a4b_velcro", (-0.075, 0.352, 1.03), (0.06, 0.358, 1.09), "velcro4", P, 0.003, 1)
for zz in (0.95, 0.985): B("a4b_molle", (-0.12, 0.353, zz), (0.12, 0.36, zz + 0.022), "web4", P, 0.003, 1)
B("a4b_wear", (-0.12, 0.324, 0.876), (0.05, 0.328, 0.882), "wear4", P, 0)
# compression straps with ladder locks (left low one with the long tail), a bottle sleeve on the left only
for sx in (-1, 1):
    for k, zz in enumerate((0.985, 1.12)):
        B("a4b_comp", (sx * 0.176, 0.2, zz), (sx * 0.188, 0.33, zz + 0.022), "web4", P, 0.003, 1)
        B("a4b_lock", (sx * 0.185, 0.29, zz - 0.005), (sx * 0.194, 0.316, zz + 0.027), "metal4", P, 0.003, 1)
    B("a4b_tail", (sx * 0.186, 0.31, 0.93 if sx > 0 else 0.96), (sx * 0.192, 0.33, 0.99), "web4", P, 0.002, 1)
B("a4b_sleeve", (0.176, 0.205, 0.89), (0.212, 0.3, 1.02), "bagD4", P, 0.012, 2)
B("a4b_sleevecord", (0.206, 0.2, 1.0), (0.215, 0.305, 1.01), "web4", P, 0.003, 1)
# grab handle
B("a4b_handle", (-0.05, 0.232, 1.266), (0.05, 0.254, 1.28), "web4", P, 0.006, 1)
for sx in (-1, 1): B("a4b_handleleg", (sx * 0.035, 0.232, 1.232), (sx * 0.052, 0.254, 1.278), "web4", P, 0.004, 1)
# shoulder straps over the shoulders to the front, outside the rig's straps
for sx in (-1, 1):
    x0, x1 = sx * 0.215, sx * 0.285
    B("a4b_strap", (x0, -0.2, 1.236), (x1, 0.24, 1.266), "bagD4", P, 0.012, 2)
    B("a4b_strapf", (x0, -0.244, 1.04), (x1, -0.17, 1.266), "bagD4", P, 0.014, 2)
    B("a4b_strapst", (x0 + 0.008*sx, -0.2465, 1.06), (x1 - 0.008*sx, -0.243, 1.064), "bag4", P, 0)
    B("a4b_web", (sx * 0.232, -0.24, 0.93), (sx * 0.268, -0.216, 1.05), "web4", P, 0.003, 1)
    B("a4b_ladder", (sx * 0.228, -0.246, 1.0), (sx * 0.272, -0.236, 1.024), "metal4", P, 0.003, 1)
    B("a4b_wrapf", (sx * 0.25, -0.21, 0.905), (sx * 0.374, -0.17, 0.93), "web4", P, 0.003, 1)
    B("a4b_wraps", (sx * 0.345, -0.2, 0.905), (sx * 0.374, 0.21, 0.93), "web4", P, 0.003, 1)
    B("a4b_wrapb", (sx * 0.17, 0.19, 0.905), (sx * 0.374, 0.23, 0.93), "web4", P, 0.003, 1)

# ---- export each group with the rig
TR = {}
for g, obs in GROUPS.items():
    bpy.ops.object.select_all(action="DESELECT"); arm.select_set(True)
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(filepath=OUT + f"cz-{g}.glb", use_selection=True, export_apply=True, export_animations=False)
    TR[g] = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs)
print("TRIS", TR)
# ---- КОБРА: kit body near-black, every trim/strap/pouch/flap/rim bright yellow; СТАЛЬНОЙ ФРОНТ: navy steel all over; lenses never
MAIN = ("olive4", "char4", "bag4", "plate4"); TRIM = ("oliveD4", "pouch4", "web4", "rubber4", "bagD4", "wear4"); GLASS = ("smoke4",)
def lum(m):
    c = m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value; return 0.3*c[0] + 0.59*c[1] + 0.11*c[2]
VCACHE = {}
def variant(m, v):
    k = (m.name, v)
    if k in VCACHE: return VCACHE[k]
    n = m.copy(); n.name = m.name + "_" + v; b = n.node_tree.nodes["Principled BSDF"]
    if v == "steel" and m.name not in GLASS:
        L = lum(m) ** (1/2.2); t = 0.35 + 0.9 * L
        b.inputs["Base Color"].default_value = ((14/255*t)**2.2*3, (22/255*t)**2.2*3, (48/255*t)**2.2*3, 1); b.inputs["Metallic"].default_value = 0.35; b.inputs["Roughness"].default_value = 0.45
    if v == "cobra" and m.name in MAIN:
        b.inputs["Base Color"].default_value = ((22/255)**2.2, (22/255)**2.2, (24/255)**2.2, 1); b.inputs["Roughness"].default_value = 0.4; b.inputs["Metallic"].default_value = 0.2
    if v == "cobra" and m.name in TRIM:
        y = ((250/255)**2.2, (196/255)**2.2, (12/255)**2.2, 1)
        b.inputs["Base Color"].default_value = y; b.inputs["Roughness"].default_value = 0.35
        b.inputs["Emission Color"].default_value = y; b.inputs["Emission Strength"].default_value = 0.35
    VCACHE[k] = n; return n
for g, obs in GROUPS.items():
    for v in ("cobra", "steel"):
        keep = {o.name: [s_.material for s_ in o.material_slots] for o in obs}
        for o in obs:
            for s_ in o.material_slots: s_.material = variant(s_.material, v)
        bpy.ops.object.select_all(action="DESELECT"); arm.select_set(True)
        for o in obs: o.select_set(True)
        bpy.ops.export_scene.gltf(filepath=OUT + f"cz-{g}-{v}.glb", use_selection=True, export_apply=True, export_animations=False)
        for o in obs:
            for s_, m_ in zip(o.material_slots, keep[o.name]): s_.material = m_
print("VARIANTS done")
