# art/roblox-cz/lvl6.py: CONFLICT ZONE ур.6 — heavy assault juggernaut (creator 2026-12-05 «выглядит как скафандр астронавта», «6 уровня броня полностью закрывает тело»)
# Segmented hard plates over a dark padded underlayer, Altyn/Maska helmet with a flat slit visor, and the big raid frame pack. Blocky R6 rig, no fingers.
exec(open("/workspace/art/roblox-cz/head.py").read())
import os
from mathutils import Euler
OUT = "/workspace/art/roblox-cz/lvl6/"; os.makedirs(OUT, exist_ok=True)
M.update(a6s=mat("a6s", (96,92,70), rough=0.55, metal=0.25), a6d=mat("a6d", (62,60,46), rough=0.6, metal=0.2), a6w=mat("a6w", (150,144,116), rough=0.45, metal=0.4),
  a6pad=mat("a6pad", (40,40,36), rough=0.9), a6web=mat("a6web", (20,20,19), rough=0.85), a6gun=mat("a6gun", (52,54,56), rough=0.35, metal=1.0),
  a6pch=mat("a6pch", (60,62,46), rough=0.9), a6pchF=mat("a6pchF", (74,74,56), rough=0.9), a6red=mat("a6red", (168,30,26), rough=0.7),
  a6patch=mat("a6patch", (28,30,26), rough=0.95), a6slit=mat("a6slit", (6,7,8), rough=0.08), a6radio=mat("a6radio", (34,36,34), rough=0.5),
  a6tan=mat("a6tan", (120,104,74), rough=0.8),
  b6c=mat("b6c", (88,78,56), rough=0.9), b6D=mat("b6D", (62,54,40), rough=0.9), b6frame=mat("b6frame", (70,70,64), rough=0.4, metal=0.8),
  b6roll=mat("b6roll", (60,74,48), rough=0.85), b6rollD=mat("b6rollD", (40,50,32), rough=0.9), b6wood=mat("b6wood", (96,68,42), rough=0.7))
GROUPS = {}; CUR = ["a6h"]
_finish = finish
def finish(*a, **k):
    ob = _finish(*a, **k); GROUPS.setdefault(CUR[0], []).append(ob); return ob
P_ = {1: Vector((AX, 0, SZ)), -1: Vector((-AX, 0, SZ))}
def droop(ob, sx, deg=16):
    R = Matrix.Rotation(math.radians(deg * sx), 4, "Y"); P = P_[sx]
    for v in ob.data.vertices: v.co = P + (R @ (v.co - P))
def armbox(name, s, sx, a, b, grow, material, bone, bevel=0.03, seg=1, top=0.0, front=0.0):
    hw, hd = U * 0.39, TD; lo, hi = (min(a*sx, b*sx), max(a*sx, b*sx))
    ob = box(name, (lo, -hd - grow - front, SZ + 0.14 - 2*hw - grow), (hi, hd + grow, SZ + 0.14 + grow + top), material, bone, bevel, seg=seg); droop(ob, sx); return ob
def armcyl(name, sx, x, y, z, axis, r, h, material, bone, verts=6):
    ob = cyl(name, (x*sx, y, z), axis, r, h, material, bone, verts); droop(ob, sx); return ob
X0, X1, X2, X3 = TW + 0.004, AX + 0.31, AX + 0.50, AX + 0.62
hz = 1.40; HR = 0.165; ATOP = SZ + 0.14
def rbox(name, c, s, rot, material, bones, bevel=0.01, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, affect="EDGES", profile=0.5, clamp_overlap=True)
    return finish(bm, name, material, bones, place=Matrix.Translation(Vector(c)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4())
def hull(name, pts, material, bones, bevel=0.0, seg=2):
    bm = bmesh.new()
    for p in pts: bm.verts.new(Vector(p))
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
    r = bmesh.ops.convex_hull(bm, input=bm.verts[:])
    junk = [g for g in r["geom_interior"] + r["geom_unused"] if isinstance(g, bmesh.types.BMVert)]
    if junk: bmesh.ops.delete(bm, geom=junk, context="VERTS")
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(1), verts=bm.verts[:], edges=bm.edges[:])
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, affect="EDGES", profile=0.5, clamp_overlap=True)
    return finish(bm, name, material, bones)
def plate(name, x0, x1, z0, z1, y0, y1, material, bones, cut=(0, 0, 0, 0), bevel=0.012, seg=1, ytop=0.0):
    """flat plate in XZ, corners chamfered (bl, br, tr, tl); ytop leans the top edge forward (−) or back (+)"""
    bl, br, tr, tl = cut
    poly = [(x0+bl, z0), (x1-br, z0), (x1, z0+br), (x1, z1-tr), (x1-tr, z1), (x0+tl, z1), (x0, z1-tl), (x0, z0+bl)]
    pts = [(x, y + ytop * (z - z0) / (z1 - z0), z) for x, z in poly for y in (y0, y1)]
    return hull(name, pts, material, bones, bevel, seg)
def ring(z, r, n=8, sy=1.0, yo=0.0):
    return [(r * math.cos((i + 0.5) * 2 * math.pi / n), yo + r * sy * math.sin((i + 0.5) * 2 * math.pi / n), z) for i in range(n)]
def bolt(c, axis, bone, r=0.009, h=0.012): return cyl("bolt", c, axis, r, h, "a6gun", bone, 6)
def wear(mn, mx, bone): return box("wear", mn, mx, "a6w", bone, 0)
def torus(name, c, R, r, axis, material, bone, sy=1.0, n=12, m=5):
    bm = bmesh.new(); rings = []
    for i in range(n):
        a = 2 * math.pi * i / n
        rings.append([bm.verts.new(Vector(((R + r*math.cos(2*math.pi*j/m)) * math.cos(a), (R + r*math.cos(2*math.pi*j/m)) * math.sin(a) * sy, r * math.sin(2*math.pi*j/m)))) for j in range(m)])
    for i in range(n):
        for j in range(m): bm.faces.new([rings[i][j], rings[(i+1)%n][j], rings[(i+1)%n][(j+1)%m], rings[i][(j+1)%m]])
    q = Z.rotation_difference(Vector(axis).normalized())
    return finish(bm, name, material, bone, place=Matrix.Translation(Vector(c)) @ q.to_matrix().to_4x4())

# ================= a6h: АЛТЫН / МАСКА =================
CUR[0] = "a6h"; H = "Head"
hull("a6h_dome", ring(1.345, 0.216) + ring(1.50, 0.216) + ring(1.585, 0.172, sy=1.04) + ring(1.628, 0.095, sy=1.1), "a6s", H, 0.012, 2)
hull("a6h_brim", ring(1.325, 0.226) + ring(1.37, 0.226), "a6d", H, 0.006, 1)
hull("a6h_seam", ring(1.497, 0.219) + ring(1.505, 0.219), "a6d", H, 0.0)
rbox("a6h_ridge", (0, 0.0, 1.632), (0.05, 0.27, 0.018), (0, 0, 0), "a6d", H, 0.006)
for sx in (-1, 1):
    rbox("a6h_ear", (sx * 0.224, -0.015, 1.385), (0.03, 0.2, 0.15), (0, 0, 0), "a6d", H, 0.018)
    rbox("a6h_earrim", (sx * 0.236, -0.015, 1.385), (0.008, 0.16, 0.11), (0, 0, 0), "a6s", H, 0.004, 1)
    for by, bz in ((-0.09, 1.44), (-0.09, 1.33), (0.06, 1.44), (0.06, 1.33)): bolt((sx * 0.242, by, bz), X, H, 0.008)
    rbox("a6h_rail", (sx * 0.212, -0.02, 1.478), (0.026, 0.2, 0.028), (0, 0, 0), "a6gun", H, 0.004, 1)
    for k in range(4): box("a6h_notch", (sx * 0.212 - 0.015, -0.1 + k * 0.05, 1.49), (sx * 0.212 + 0.015, -0.085 + k * 0.05, 1.497), "a6web", H, 0)
    cyl("a6h_hinge", (sx * 0.245, -0.135, 1.42), X, 0.024, 0.03, "a6gun", H, 10, 0.004, 1)
    rbox("a6h_arm", (sx * 0.222, -0.19, 1.42), (0.022, 0.1, 0.05), (0, 0, 0), "a6d", H, 0.006)
    # visor side posts beside the slit
    box("a6h_post", (min(sx*0.158, sx*0.21), -0.247, 1.37), (max(sx*0.158, sx*0.21), -0.207, 1.418), "a6s", H, 0.006, seg=1)
# the flat visor: upper band, lip, slit, lower plate with breathing slots and a pressed rib
box("a6h_vis_up", (-0.21, -0.247, 1.415), (0.21, -0.205, 1.495), "a6s", H, 0.018)
box("a6h_lip", (-0.195, -0.266, 1.408), (0.195, -0.225, 1.432), "a6d", H, 0.008)
box("a6h_slit", (-0.16, -0.232, 1.37), (0.16, -0.21, 1.41), "a6slit", H, 0.004, seg=1)
box("a6h_vis_lo", (-0.21, -0.247, 1.262), (0.21, -0.205, 1.372), "a6s", H, 0.018)
box("a6h_rib", (-0.013, -0.257, 1.27), (0.013, -0.24, 1.366), "a6d", H, 0.005)
for sx in (-1, 1):
    for i, vz in enumerate((1.29, 1.312, 1.334)):
        box("a6h_vent", (min(sx*0.045, sx*(0.11 - i*0.012)), -0.252, vz), (max(sx*0.045, sx*(0.11 - i*0.012)), -0.244, vz + 0.009), "a6slit", H, 0)
    for bz in (1.282, 1.478): bolt((sx * 0.185, -0.251, bz), (0, -1, 0), H, 0.008, 0.01)
wear((-0.17, -0.249, 1.486), (0.12, -0.243, 1.491), H); wear((-0.19, -0.249, 1.266), (-0.05, -0.243, 1.271), H)
wear((0.06, -0.249, 1.266), (0.18, -0.243, 1.271), H); wear((-0.19, -0.27, 1.428), (0.15, -0.264, 1.432), H)
wear((0.2, -0.249, 1.30), (0.205, -0.243, 1.47), H)
# top-front mount (shroud) and an IR strobe at the back
rbox("a6h_shroud", (0, -0.185, 1.545), (0.075, 0.035, 0.055), (12, 0, 0), "a6gun", H, 0.008)
bolt((0, -0.205, 1.545), (0, -1, 0), H, 0.01)
cyl("a6h_strobe", (0.05, 0.09, 1.63), Z, 0.022, 0.03, "a6web", H, 8, 0.004, 1)
# back counterweight pouch with velcro
rbox("a6h_cw", (0, 0.213, 1.445), (0.15, 0.046, 0.10), (-8, 0, 0), "a6pch", H, 0.014)
rbox("a6h_cwflap", (0, 0.22, 1.488), (0.156, 0.05, 0.03), (-8, 0, 0), "a6pchF", H, 0.008)
rbox("a6h_cwvel", (0, 0.238, 1.44), (0.08, 0.006, 0.045), (-8, 0, 0), "a6patch", H, 0)
# plated neck curtain at the back, meets the collar
plate("a6h_neck1", -0.17, 0.17, 1.28, 1.345, 0.19, 0.222, "a6d", H, (0.02, 0.02, 0, 0), 0.008, ytop=-0.012)
plate("a6h_neck2", -0.155, 0.155, 1.225, 1.295, 0.212, 0.244, "a6s", H, (0.025, 0.025, 0, 0), 0.008, ytop=-0.012)
for sx in (-1, 1): bolt((sx * 0.12, 0.247, 1.27), Y, H, 0.007, 0.01)
wear((-0.13, 0.243, 1.227), (0.13, 0.248, 1.232), H)

# ================= a6: ТЯЖЁЛЫЙ ШТУРМОВИК, сегментные плиты =================
CUR[0] = "a6"; HB = "Hips"
# padded dark underlayer (shows only in the gaps between plates)
box("a6_under", (-TW - 0.008, -TD - 0.008, 0.66), (TW + 0.008, TD + 0.008, TORSO_TOP - 0.005), "a6pad", spine, 0.03)
# front plate (cut top corners), abdomen plate under it, back plates
plate("a6_front", -0.30, 0.30, 0.81, 1.195, -0.252, -0.18, "a6s", spine, (0, 0, 0.07, 0.07), 0.014)
plate("a6_abdo", -0.27, 0.27, 0.69, 0.84, -0.232, -0.178, "a6d", spine, (0.03, 0.03, 0, 0), 0.012)
plate("a6_back", -0.30, 0.30, 0.80, 1.195, 0.178, 0.232, "a6s", spine, (0, 0, 0.06, 0.06), 0.014)
plate("a6_back2", -0.27, 0.27, 0.68, 0.82, 0.176, 0.222, "a6d", spine, (0.03, 0.03, 0, 0), 0.012)
for sx in (-1, 1):
    for bz in (0.83, 1.10): bolt((sx * 0.275, -0.256, bz), (0, -1, 0), spine)
    bolt((sx * 0.24, -0.236, 0.71), (0, -1, 0), spine, 0.007)
    for bz in (0.83, 1.12): bolt((sx * 0.272, 0.236, bz), Y, spine)
    # side plates under the cummerbund + the cummerbund itself
    box("a6_side", (min(sx*0.345, sx*0.362), -0.15, 0.76), (max(sx*0.345, sx*0.362), 0.15, 1.06), "a6d", spine, 0.01)
    box("a6_cumm", (min(sx*0.33, sx*0.372), -0.24, 0.80), (max(sx*0.33, sx*0.372), 0.225, 0.99), "a6web", spine, 0.012)
    for zz in (0.84, 0.89, 0.94): box("a6_molle", (min(sx*0.37, sx*0.376), -0.18, zz), (max(sx*0.37, sx*0.376), 0.17, zz + 0.022), "a6pad", spine, 0)
    # shoulder straps with armoured shoulder pads
    box("a6_shstrap", (min(sx*0.13, sx*0.27), -0.235, 1.18), (max(sx*0.13, sx*0.27), 0.228, 1.262), "a6web", "Spine", 0.014)
    box("a6_shpad", (min(sx*0.14, sx*0.26), -0.12, 1.25), (max(sx*0.14, sx*0.26), 0.12, 1.278), "a6d", "Spine", 0.01)
    # collar sides
    box("a6_collar", (min(sx*0.15, sx*0.215), -0.245, 1.17), (max(sx*0.15, sx*0.215), 0.12, 1.265), "a6d", "Spine", 0.014)
wear((-0.23, -0.255, 1.188), (0.23, -0.249, 1.194), spine); wear((-0.29, -0.256, 0.815), (-0.1, -0.25, 0.821), spine)
wear((-0.23, 0.229, 1.188), (0.23, 0.235, 1.194), spine)
# throat guard rising in front of the chin, back collar
plate("a6_throat", -0.165, 0.165, 1.16, 1.292, -0.272, -0.232, "a6s", "Spine", (0.03, 0.03, 0.04, 0.04), 0.012, ytop=-0.02)
box("a6_throatrim", (-0.12, -0.296, 1.272), (0.12, -0.27, 1.29), "a6w", "Spine", 0.004, seg=1)
for sx in (-1, 1): bolt((sx * 0.12, -0.285, 1.2), (0, -1, 0.15), "Spine", 0.008)
plate("a6_bcollar", -0.2, 0.2, 1.17, 1.262, 0.168, 0.215, "a6d", "Spine", (0, 0, 0.03, 0.03), 0.012)
# --- pouches: 3 double mags (varied), admin panel, radio left, medical right, grenade low left
for px, h, d in ((-0.115, 0.168, 0.078), (0.0, 0.182, 0.084), (0.115, 0.16, 0.074)):
    t = 0.835 + h
    box("a6_mag", (px - 0.052, -0.252 - d, 0.835), (px + 0.052, -0.248, t), "a6pch", "Spine01", 0.012)
    box("a6_magsplit", (px - 0.003, -0.256 - d, 0.845), (px + 0.003, -0.25 - d, t - 0.05), "a6web", "Spine01", 0)
    box("a6_magflap", (px - 0.055, -0.259 - d, t - 0.048), (px + 0.055, -0.246, t + 0.008), "a6pchF", "Spine01", 0.008)
    for tx in (-0.026, 0.026): box("a6_magtab", (px + tx - 0.009, -0.266 - d, t - 0.07), (px + tx + 0.009, -0.257 - d, t - 0.025), "a6web", "Spine01", 0.003, seg=1)
    box("a6_magsew", (px - 0.048, -0.257 - d, 0.86), (px + 0.048, -0.253 - d, 0.864), "a6patch", "Spine01", 0)
box("a6_admin", (-0.155, -0.284, 1.03), (0.125, -0.246, 1.165), "a6pch", "Spine", 0.012)
box("a6_adminzip", (-0.15, -0.288, 1.148), (0.12, -0.282, 1.154), "a6web", "Spine", 0)
box("a6_velcro", (-0.13, -0.29, 1.05), (-0.015, -0.283, 1.125), "a6patch", "Spine", 0.003, seg=1)
box("a6_flag", (0.015, -0.29, 1.08), (0.095, -0.283, 1.125), "a6tan", "Spine", 0.003, seg=1)
for px in (0.06, 0.08, 0.10): cyl("a6_pen", (px, -0.29, 1.052), Z, 0.006, 0.05, "a6web", "Spine", 6)
# radio on the left, antenna up behind the visor line
box("a6_radio", (0.185, -0.318, 0.86), (0.29, -0.25, 1.045), "a6radio", "Spine01", 0.012)
box("a6_radiostrap", (0.18, -0.323, 0.93), (0.295, -0.248, 0.96), "a6web", "Spine01", 0.004, seg=1)
box("a6_radiokey", (0.205, -0.322, 0.975), (0.27, -0.316, 1.025), "a6patch", "Spine01", 0)
cyl("a6_knob", (0.21, -0.285, 1.06), Z, 0.014, 0.03, "a6web", "Spine", 8)
cyl("a6_antbase", (0.26, -0.285, 1.06), Z, 0.011, 0.04, "a6gun", "Spine", 8)
cyl("a6_antenna", (0.268, -0.282, 1.25), (0.04, 0.02, 1), 0.006, 0.36, "a6web", "Spine", 6)
# medical pouch with a red cross on the right
box("a6_med", (-0.30, -0.322, 0.84), (-0.183, -0.248, 0.995), "a6pch", "Spine01", 0.016)
box("a6_medflap", (-0.303, -0.328, 0.955), (-0.18, -0.246, 1.005), "a6pchF", "Spine01", 0.008)
box("a6_medpatch", (-0.275, -0.328, 0.865), (-0.208, -0.322, 0.935), "a6patch", "Spine01", 0.002, seg=1)
box("a6_crossv", (-0.2485, -0.332, 0.872), (-0.2345, -0.326, 0.928), "a6red", "Spine01", 0)
box("a6_crossh", (-0.27, -0.332, 0.893), (-0.213, -0.326, 0.907), "a6red", "Spine01", 0)
# grenade pouch low left on the abdomen plate, tourniquet on the right strap
cyl("a6_gren", (0.2, -0.272, 0.765), Z, 0.04, 0.1, "a6pch", "Spine02", 12, 0.008, 1)
cyl("a6_grenlid", (0.2, -0.272, 0.818), Z, 0.043, 0.022, "a6pchF", "Spine02", 12, 0.006, 1)
cyl("a6_tq", (-0.2, -0.248, 1.12), Z, 0.025, 0.11, "a6web", "Spine", 10, 0.006, 1)
box("a6_tqtab", (-0.21, -0.276, 1.13), (-0.19, -0.268, 1.17), "a6red", "Spine", 0)
# plated belt, groin plates, butt plate, carabiner
box("a6_belt", (-0.37, -0.222, 0.60), (0.37, 0.222, 0.715), "a6d", HB, 0.016)
for bx in (-0.25, -0.12, 0.12, 0.25): box("a6_beltgroove", (bx - 0.003, -0.226, 0.61), (bx + 0.003, -0.22, 0.705), "a6web", HB, 0)
box("a6_buckle", (-0.05, -0.236, 0.625), (0.05, -0.218, 0.69), "a6gun", HB, 0.006, seg=1)
plate("a6_groin1", -0.135, 0.135, 0.52, 0.665, -0.256, -0.218, "a6s", HB, (0.02, 0.02, 0, 0), 0.012)
plate("a6_groin2", -0.115, 0.115, 0.40, 0.55, -0.244, -0.21, "a6d", HB, (0.04, 0.04, 0, 0), 0.01)
for sx in (-1, 1): bolt((sx * 0.105, -0.26, 0.64), (0, -1, 0), HB, 0.008)
wear((-0.07, -0.248, 0.404), (0.07, -0.242, 0.41), HB)
plate("a6_butt", -0.30, 0.30, 0.55, 0.69, 0.214, 0.248, "a6d", HB, (0.03, 0.03, 0, 0), 0.01)
torus("a6_carab", (-0.3, -0.232, 0.585), 0.022, 0.0045, (0, 1, 0), "a6gun", HB, 1.0, 10, 4)
for s, sx in (("Left", 1), ("Right", -1)):
    # side tassets over the hips
    plate("a6_tasset", -0.13, 0.13, 0.50, 0.69, 0, 0, "a6s", HB, (0.02, 0.02, 0, 0), 0.01) if False else None
    box(s+"_tasset", (min(sx*0.335, sx*0.372), -0.15, 0.51), (max(sx*0.335, sx*0.372), 0.15, 0.70), "a6s", HB, 0.012)
    bolt((sx * 0.376, -0.1, 0.67), X, HB, 0.008); bolt((sx * 0.376, 0.1, 0.67), X, HB, 0.008)
    wear((min(sx*0.368, sx*0.374), -0.13, 0.514), (max(sx*0.368, sx*0.374), 0.13, 0.52), HB)
    # ---- arms: underlayer, stacked pauldrons, upper-arm plate, elbow cop, vambrace
    armbox(s+"_upad", s, sx, X0, X1, 0.006, "a6pad", s+"Arm", 0.02)
    armbox(s+"_fpad", s, sx, X1 - 0.01, X2, 0.006, "a6pad", s+"ForeArm", 0.02)
    armbox(s+"_paul1", s, sx, X0 - 0.045, X0 + 0.20, 0.058, "a6s", s+"Arm", 0.04, 3, top=0.02)
    armbox(s+"_paul2", s, sx, X0 + 0.13, X0 + 0.275, 0.04, "a6d", s+"Arm", 0.03)
    armbox(s+"_paulrim", s, sx, X0 + 0.19, X0 + 0.205, 0.062, "a6w", s+"Arm", 0.006, 1, top=0.02)
    for bx in (X0 + 0.02, X0 + 0.16): armcyl(s+"_pbolt", sx, bx, 0.0, ATOP + 0.08, Z, 0.01, 0.012, "a6gun", s+"Arm")
    armbox(s+"_uplate", s, sx, X0 + 0.26, X1 + 0.005, 0.022, "a6s", s+"Arm", 0.02)
    armbox(s+"_elbow", s, sx, X1 - 0.04, X1 + 0.07, 0.036, "a6d", s+"ForeArm", 0.03)
    armcyl(s+"_ebolt", sx, X1 + 0.015, 0.0, ATOP + 0.042, Z, 0.012, 0.012, "a6gun", s+"ForeArm")
    armbox(s+"_vamb", s, sx, X1 + 0.065, X2 + 0.008, 0.024, "a6s", s+"ForeArm", 0.02, front=0.01)
    armbox(s+"_vambstrap", s, sx, X1 + 0.12, X1 + 0.145, 0.03, "a6web", s+"ForeArm", 0.005, 1)
    armbox(s+"_vambwear", s, sx, X2 - 0.004, X2 + 0.004, 0.027, "a6w", s+"ForeArm", 0.004, 1)
    # ---- legs: underlayer, layered thigh plates, outer plate, straps, knee cop, greaves
    xi, xo = 0.002 * sx, 0.356 * sx
    lo, hi = min(xi, xo), max(xi, xo); cx = 0.175 * sx
    box(s+"_thpad", (lo, -TD - 0.008, 0.33), (hi, TD + 0.008, 0.62), "a6pad", s+"UpLeg", 0.02, seamless=("z-",))
    box(s+"_shpad", (lo, -TD - 0.008, 0.11), (hi, TD + 0.008, 0.345), "a6pad", s+"Leg", 0.02, seamless=("z-", "z+"))
    plate(s+"_thigh1", cx - 0.15, cx + 0.15, 0.47, 0.605, -0.232, -0.178, "a6s", s+"UpLeg", (0, 0, 0.035, 0.035), 0.012)
    plate(s+"_thigh2", cx - 0.14, cx + 0.14, 0.355, 0.49, -0.244, -0.19, "a6d", s+"UpLeg", (0.02, 0.02, 0, 0), 0.012)
    box(s+"_thside", (min(sx*0.34, sx*0.37), -0.16, 0.36), (max(sx*0.34, sx*0.37), 0.14, 0.53), "a6s", s+"UpLeg", 0.01)
    for zz in (0.43, 0.545):
        box(s+"_thstrap", (lo - 0.002, -0.25, zz), (max(hi, sx*0.375) if sx > 0 else hi + 0.002, 0.19, zz + 0.026), "a6web", s+"UpLeg", 0.005, seg=1) if sx > 0 else \
        box(s+"_thstrap", (-0.375, -0.25, zz), (0.0, 0.19, zz + 0.026), "a6web", s+"UpLeg", 0.005, seg=1)
        box(s+"_thbuckle", (min(sx*0.372, sx*0.384), -0.04, zz - 0.006), (max(sx*0.372, sx*0.384), 0.02, zz + 0.032), "a6gun", s+"UpLeg", 0.003, seg=1)
    bolt((cx - 0.11, -0.236, 0.585), (0, -1, 0), s+"UpLeg", 0.008); bolt((cx + 0.11, -0.236, 0.585), (0, -1, 0), s+"UpLeg", 0.008)
    plate(s+"_knee", cx - 0.135, cx + 0.135, 0.265, 0.43, -0.275, -0.18, "a6s", s+"Leg", (0.04, 0.04, 0.04, 0.04), 0.016)
    plate(s+"_kneeboss", cx - 0.06, cx + 0.06, 0.31, 0.39, -0.287, -0.26, "a6d", s+"Leg", (0.02, 0.02, 0.02, 0.02), 0.008)
    bolt((cx, -0.29, 0.35), (0, -1, 0), s+"Leg", 0.011)
    box(s+"_kneewing", (min(sx*0.34, sx*0.372), -0.17, 0.27), (max(sx*0.34, sx*0.372), 0.06, 0.40), "a6d", s+"Leg", 0.01)
    plate(s+"_greave", cx - 0.145, cx + 0.145, 0.105, 0.285, -0.236, -0.176, "a6s", s+"Leg", (0.03, 0.03, 0, 0), 0.012)
    box(s+"_greaverib", (cx - 0.014, -0.246, 0.12), (cx + 0.014, -0.232, 0.275), "a6d", s+"Leg", 0.005)
    box(s+"_greaveside", (min(sx*0.34, sx*0.368), -0.16, 0.11), (max(sx*0.34, sx*0.368), 0.15, 0.28), "a6d", s+"Leg", 0.01)
    box(s+"_greavestrap", (lo - 0.002, -0.244, 0.175), (hi + 0.014 if sx > 0 else hi + 0.002, 0.188, 0.198), "a6web", s+"Leg", 0.004, seg=1) if sx > 0 else \
        box(s+"_greavestrap", (-0.37, -0.244, 0.175), (0.0, 0.188, 0.198), "a6web", s+"Leg", 0.004, seg=1)
    wear((cx - 0.12, -0.238, 0.108), (cx + 0.12, -0.232, 0.114), s+"Leg"); wear((cx - 0.1, -0.278, 0.42), (cx + 0.1, -0.272, 0.426), s+"Leg")

# ================= bag: БОЛЬШОЙ КАРКАСНЫЙ РЮКЗАК (ур.1–3, 6) — rigid on Spine =================
CUR[0] = "bag"; S = "Spine"
box("bag_backpad", (-0.17, TD - 0.012, 0.76), (0.17, 0.218, 1.20), "a6pad", S, 0.025)
for zz in (0.86, 0.98, 1.10): box("bag_padgroove", (-0.165, 0.216, zz), (0.165, 0.222, zz + 0.008), "a6web", S, 0)
for px in (-1, 1):
    cyl("bag_rail", (px * 0.205, 0.226, 1.22), Z, 0.016, 1.16, "b6frame", S, 10)
    cyl("bag_railcap", (px * 0.205, 0.226, 1.805), Z, 0.02, 0.02, "a6web", S, 10)
for zz in (0.685, 1.775): cyl("bag_cross", (0, 0.226, zz), X, 0.014, 0.42, "b6frame", S, 10)
box("bag_shelf", (-0.225, 0.21, 0.64), (0.225, 0.565, 0.668), "b6frame", S, 0.008, seg=1)
for px in (-1, 1): rbox("bag_strut", (px * 0.215, 0.40, 0.675), (0.02, 0.33, 0.012), (0, 0, 0), "b6frame", S, 0.004, 1)
box("bag_body", (-0.21, 0.238, 0.662), (0.21, 0.53, 1.47), "b6c", S, 0.06, seg=3)
box("bag_bulge", (-0.19, 0.48, 0.74), (0.19, 0.562, 1.42), "b6c", S, 0.05, seg=3)
box("bag_seam", (-0.212, 0.36, 0.69), (0.212, 0.366, 1.44), "b6D", S, 0)
box("bag_lid", (-0.228, 0.245, 1.43), (0.228, 0.572, 1.60), "b6D", S, 0.05, seg=3)
box("bag_lidzip", (-0.17, 0.57, 1.535), (0.17, 0.578, 1.542), "a6web", S, 0)
box("bag_lidpatch", (-0.06, 0.57, 1.47), (0.06, 0.578, 1.52), "a6patch", S, 0.002, seg=1)
for px in (-0.13, 0.13):
    box("bag_lidstrap", (px - 0.02, 0.558, 1.17), (px + 0.02, 0.578, 1.585), "a6web", S, 0.004, seg=1)
    box("bag_lidbuckle", (px - 0.027, 0.574, 1.24), (px + 0.027, 0.588, 1.295), "a6gun", S, 0.004, seg=1)
# the big rear pocket with flap, velcro, MOLLE, a carabiner
box("bag_pocket", (-0.165, 0.552, 0.77), (0.165, 0.646, 1.155), "b6D", S, 0.035, seg=3)
box("bag_pflap", (-0.17, 0.548, 1.095), (0.17, 0.655, 1.17), "b6c", S, 0.02)
box("bag_pvel", (-0.075, 0.644, 0.95), (0.075, 0.652, 1.04), "a6patch", S, 0.002, seg=1)
for zz in (0.81, 0.85, 0.89): box("bag_molle", (-0.15, 0.643, zz), (0.15, 0.652, zz + 0.016), "a6web", S, 0)
box("bag_ptab", (-0.012, 0.65, 1.04), (0.012, 0.662, 1.105), "a6web", S, 0.003, seg=1)
torus("bag_carab", (0.13, 0.662, 0.80), 0.026, 0.005, (0, 1, 0), "a6gun", S, 1.0, 10, 4)
# side pockets: left tall bottle pocket + small upper, right short pocket carrying an entrenching spade
box("bag_sideL", (0.205, 0.28, 0.72), (0.305, 0.48, 1.12), "b6D", S, 0.03)
box("bag_sideLflap", (0.2, 0.275, 1.08), (0.31, 0.485, 1.14), "b6c", S, 0.015)
box("bag_sideL2", (0.205, 0.31, 1.17), (0.285, 0.46, 1.38), "b6D", S, 0.025)
box("bag_sideR", (-0.298, 0.29, 0.72), (-0.205, 0.47, 1.0), "b6D", S, 0.03)
box("bag_sideRflap", (-0.302, 0.285, 0.965), (-0.2, 0.475, 1.02), "b6c", S, 0.015)
rbox("bag_spade", (-0.255, 0.38, 1.10), (0.014, 0.15, 0.20), (0, 0, 0), "b6frame", S, 0.012)
cyl("bag_spadeh", (-0.255, 0.38, 1.34), Z, 0.017, 0.30, "b6wood", S, 8)
box("bag_spadestrap", (-0.27, 0.30, 1.30), (-0.205, 0.46, 1.325), "a6web", S, 0.003, seg=1)
for px in (-1, 1):
    box("bag_sidestrap", (min(px*0.205, px*0.222), 0.26, 1.24), (max(px*0.205, px*0.222), 0.52, 1.27), "a6web", S, 0.003, seg=1)
    box("bag_sidebuckle", (min(px*0.215, px*0.228), 0.36, 1.232), (max(px*0.215, px*0.228), 0.41, 1.278), "a6gun", S, 0.003, seg=1)
# bedroll on top with straps and rolled ends
cyl("bag_roll", (0, 0.405, 1.69), X, 0.10, 0.52, "b6roll", S, 20, 0.02)
for px in (-0.262, 0.262): cyl("bag_rollend", (px, 0.405, 1.69), X, 0.072, 0.006, "b6rollD", S, 16)
for px in (-0.17, 0.17):
    cyl("bag_rollstrap", (px, 0.405, 1.69), X, 0.106, 0.03, "a6web", S, 20)
    box("bag_rollbuckle", (px - 0.02, 0.495, 1.735), (px + 0.02, 0.515, 1.77), "a6gun", S, 0.003, seg=1)
# hip belt, shoulder straps, sternum, load lifters
for sx in (-1, 1):
    box("bag_hipwing", (min(sx*0.20, sx*0.365), -0.10, 0.635), (max(sx*0.20, sx*0.365), 0.26, 0.74), "a6pad", S, 0.025)
    box("bag_hipweb", (min(sx*0.0, sx*0.36), -0.197, 0.665), (max(sx*0.0, sx*0.36), -0.08, 0.705), "a6web", S, 0.004, seg=1)
    box("bag_shtop", (min(sx*0.10, sx*0.20), -0.205, 1.214), (max(sx*0.10, sx*0.20), 0.24, 1.27), "b6D", S, 0.02)
    box("bag_shfront", (min(sx*0.10, sx*0.20), -0.205, 0.88), (max(sx*0.10, sx*0.20), -0.168, 1.25), "b6D", S, 0.018)
    box("bag_shweb", (min(sx*0.13, sx*0.17), -0.198, 0.74), (max(sx*0.13, sx*0.17), -0.172, 0.89), "a6web", S, 0.003, seg=1)
    box("bag_shladder", (min(sx*0.125, sx*0.175), -0.21, 0.875), (max(sx*0.125, sx*0.175), -0.195, 0.9), "a6gun", S, 0.003, seg=1)
    dy, dz = 0.235 - 0.2, 1.47 - 1.26
    rbox("bag_lifter", (sx * 0.175, 0.218, 1.365), (0.03, 0.008, math.hypot(dy, dz)), (-math.degrees(math.atan2(dy, dz)), 0, 0), "a6web", S, 0)
box("bag_sternum", (-0.13, -0.214, 1.07), (0.13, -0.2, 1.095), "a6web", S, 0.003, seg=1)
box("bag_sternbuckle", (-0.025, -0.222, 1.062), (0.025, -0.206, 1.103), "a6gun", S, 0.004, seg=1)
box("bag_hipbuckle", (-0.04, -0.212, 0.655), (0.04, -0.192, 0.715), "a6gun", S, 0.005, seg=1)

# ---- export each group with the rig
TR = {}
for g, obs in GROUPS.items():
    bpy.ops.object.select_all(action="DESELECT"); arm.select_set(True)
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(filepath=OUT + f"cz-{g}.glb", use_selection=True, export_apply=True, export_animations=False)
    TR[g] = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs)
print("TRIS", TR)
# ---- ВИДЫ: КОБРА = black plates, every trim/strap/pouch/flap/lid/rim bright yellow; СТАЛЬНОЙ = dark navy steel all over; the slit never recoloured
COBRA_BLACK = ("a6s", "a6d", "a6pad", "a6radio", "b6c", "b6frame", "b6roll", "b6rollD", "b6wood", "a6tan")
COBRA_YELLOW = ("a6w", "a6web", "a6pch", "a6pchF", "b6D")
KEEP = ("a6slit",)
def lum(m):
    c = m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value; return 0.3*c[0] + 0.59*c[1] + 0.11*c[2]
VCACHE = {}
def variant(m, v):
    k = (m.name, v)
    if k in VCACHE: return VCACHE[k]
    n = m.copy(); n.name = m.name + "_" + v; b = n.node_tree.nodes["Principled BSDF"]
    if v == "steel" and m.name not in KEEP:
        L = lum(m) ** (1/2.2); t = 0.35 + 0.9 * L
        b.inputs["Base Color"].default_value = ((14/255*t)**2.2*3, (22/255*t)**2.2*3, (48/255*t)**2.2*3, 1); b.inputs["Metallic"].default_value = 0.35; b.inputs["Roughness"].default_value = 0.45
    if v == "cobra" and m.name in COBRA_BLACK:
        b.inputs["Base Color"].default_value = ((22/255)**2.2, (22/255)**2.2, (24/255)**2.2, 1); b.inputs["Roughness"].default_value = 0.4; b.inputs["Metallic"].default_value = 0.2
    if v == "cobra" and m.name in COBRA_YELLOW:
        y = ((250/255)**2.2, (196/255)**2.2, (12/255)**2.2, 1)
        b.inputs["Base Color"].default_value = y; b.inputs["Roughness"].default_value = 0.35; b.inputs["Metallic"].default_value = 0.0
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
