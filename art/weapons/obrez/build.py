# Обрез ТОЗ for Cobalt Field: sawn-off side-by-side 12 gauge, boxlock with engraved plates, two hammers, walnut, taped grip.
# Blender +Y forward, +Z up, origin = grip top. Groups: body (action + grip), brl (barrels + fore-end, hinge at PIVOT), mag (two shells).
import os
ROOT = os.environ.get("ROOT", "/workspace/world.wisp-abbc097e-2"); OUT = ROOT + "/art/weapons/obrez"
exec(open(ROOT + "/art/weapons/lib_head.py").read())
parts["brl"] = []
BLUED = mat("blued", (0.018, 0.022, 0.032), 0.92, 0.3)
CASE = mat("case_steel", (0.15, 0.145, 0.14), 0.95, 0.34)
ENGR = mat("engrave", (0.42, 0.41, 0.39), 1.0, 0.22)
CUT = mat("cut_steel", (0.55, 0.54, 0.52), 1.0, 0.18)
WAL = mat("walnut", (0.16, 0.065, 0.028), 0.0, 0.42)
DWAL = mat("walnut_dark", (0.075, 0.032, 0.016), 0.0, 0.46)
ENDG = mat("end_grain", (0.34, 0.21, 0.11), 0.0, 0.85)
TAPE = mat("tape", (0.03, 0.03, 0.032), 0.0, 0.92)
HOLE = mat("bore", (0.004, 0.004, 0.004), 0.0, 0.9)
RED = mat("shell_red", (0.42, 0.03, 0.025), 0.0, 0.45)
BRASS = mat("brass", (0.78, 0.52, 0.22), 1.0, 0.28)
BZ = 0.032; BX = 0.0115; PIVOT = (0, 0.112, 0.004)
def ring(name, c, ro, ri, l, m, grp, seg=28):
    o = tube(name, c, ro, ri, l, m, seg=seg); parts["body"].remove(o); parts[grp].append(o); return o
def mv(o, grp): parts["body"].remove(o); parts[grp].append(o); return o
def torus(name, c, R, r, m, grp="body", rot=(0, 90, 0), sc=(1, 1, 1), seg=32):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=8, location=c, rotation=[math.radians(a) for a in rot])
    o = bpy.context.object; o.name = name; o.scale = sc; bpy.ops.object.transform_apply(scale=True); return fin(o, m, grp, 0)
def sphere(name, c, r, m, grp="body", sc=(1, 1, 1), seg=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=c); o = bpy.context.object; o.name = name; o.scale = sc
    bpy.ops.object.transform_apply(scale=True); return fin(o, m, grp, 0)
def line(name, pts, m, grp="body", w=0.00035):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = w; cu.bevel_resolution = 1; cu.resolution_u = 2
    sp = cu.splines.new("POLY"); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); bpy.ops.object.select_all(action="DESELECT"); o.select_set(True)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target="MESH"); return fin(o, m, grp, 0)
def prism(name, pts, x0, th, m, grp="body", bev=0.0015, seg=2, axis="x"):
    bm = bmesh.new(); P = lambda u, v, w: (w, u, v) if axis == "x" else (u, v, w)
    a = [bm.verts.new(P(u, v, x0 - th / 2)) for u, v in pts]; b = [bm.verts.new(P(u, v, x0 + th / 2)) for u, v in pts]; n = len(pts)
    bm.faces.new(a[::-1]); bm.faces.new(b)
    for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    return fin(o, m, grp, bev, seg)
def screw(c, r, axis, m=CASE, grp="body", slot=0):
    cyl("screw", c, r, 0.0016, m, axis=axis, grp=grp, seg=12, bev=0.0003)
    d = {"x": (0.0012, 0, 0), "y": (0, 0.0012, 0), "z": (0, 0, 0.0012)}[axis]; s = {"x": (0.001, r * 1.7, 0.0006), "y": (r * 1.7, 0.001, 0.0006), "z": (r * 1.7, 0.0006, 0.001)}[axis]
    box("slot", tuple(a + b * (1 if sum(c) * 0 + 1 else 1) * (1 if (axis != "x" or c[0] > 0) else -1) for a, b in zip(c, d)), s, HOLE, grp=grp, rot=(slot if axis == "x" else 0, 0, slot if axis == "z" else 0), bev=0)
# ---------------- barrels (brl)
for s in (-1, 1):
    x = s * BX
    ring("chamber", (x, 0.095, BZ), 0.0128, 0.0102, 0.07, BLUED, "brl")
    mv(cyl("taper", (x, 0.14, BZ), 0.0128, 0.02, BLUED, seg=28, r2=0.0116), "brl")
    ring("barrel", (x, 0.2575, BZ), 0.0116, 0.0092, 0.215, BLUED, "brl")
    ring("sawn_face", (x, 0.3645, BZ), 0.0117, 0.0093, 0.002, CUT, "brl")
    for i in range(7):   # hacksaw scuffs round the cut
        a = i * 0.9 + s; box("saw_mark", (x + math.cos(a) * 0.0116, 0.3615, BZ + math.sin(a) * 0.0116), (0.0008, 0.004, 0.0008), CUT, grp="brl", bev=0)
    cyl("bore_dark", (x, 0.33, BZ), 0.0093, 0.002, HOLE, grp="brl", seg=20, bev=0)
    cyl("chamber_dark", (x, 0.126, BZ), 0.0103, 0.002, HOLE, grp="brl", seg=20, bev=0)
    ring("breech_ring", (x, 0.0615, BZ), 0.0129, 0.0102, 0.003, CASE, "brl")
box("rib_top", (0, 0.212, BZ + 0.0075), (0.0095, 0.3, 0.015), BLUED, grp="brl", bev=0.001)
box("rib_flat", (0, 0.212, BZ + 0.0148), (0.0075, 0.3, 0.0016), BLUED, grp="brl", bev=0.0004)
for i in range(70): box("rib_knurl", (0, 0.07 + i * 0.0042, BZ + 0.0158), (0.0072, 0.0012, 0.0006), BLUED, grp="brl", bev=0)
box("rib_bottom", (0, 0.24, BZ - 0.0078), (0.0095, 0.24, 0.0156), BLUED, grp="brl", bev=0.001)
sphere("bead", (0, 0.356, BZ + 0.0175), 0.0018, BRASS, grp="brl")
box("lumps", (0, 0.088, 0.011), (0.022, 0.052, 0.018), CASE, grp="brl", bev=0.002)
cyl("hook", PIVOT, 0.0065, 0.022, CASE, axis="x", grp="brl", seg=16)
box("bite", (0, 0.07, 0.003), (0.008, 0.008, 0.006), HOLE, grp="brl", bev=0)
box("extractor", (0, 0.062, BZ + 0.007), (0.012, 0.004, 0.01), CUT, grp="brl", bev=0.0008)
# fore-end: walnut splinter under the chambers, iron at its back, latch in front, checkering on the flanks
box("forend", (0, 0.193, 0.012), (0.04, 0.146, 0.022), WAL, grp="brl", bev=0.009)
box("forend_belly", (0, 0.195, 0.004), (0.032, 0.136, 0.012), WAL, grp="brl", bev=0.006)
for s in (-1, 1):
    box("forend_cheek", (s * 0.0205, 0.193, 0.023), (0.006, 0.142, 0.02), WAL, grp="brl", bev=0.003)
    for i in range(9):
        for a in (38, -38):
            box("check", (s * 0.0236, 0.152 + i * 0.009, 0.016), (0.0008, 0.0006, 0.026), DWAL, grp="brl", rot=(a, 0, 0), bev=0)
box("forend_iron", (0, 0.127, 0.004), (0.03, 0.026, 0.014), CASE, grp="brl", bev=0.003)
box("forend_latch", (0, 0.262, -0.0045), (0.009, 0.016, 0.004), CASE, grp="brl", bev=0.001)
screw((0, 0.14, -0.003), 0.0025, "z", grp="brl")
# ---------------- action (body)
box("action_bar", (0, 0.0765, 0.0025), (0.047, 0.083, 0.034), CASE, bev=0.004)
box("breech", (0, 0.0475, 0.03), (0.047, 0.025, 0.044), CASE, bev=0.003)
for s in (-1, 1):
    cyl("fence", (s * BX, 0.05, BZ), 0.0142, 0.022, CASE, seg=24)
    sphere("fence_ball", (s * BX, 0.04, BZ), 0.0142, CASE, sc=(1, 0.7, 1))
    box("plate", (s * 0.0236, 0.075, 0.0025), (0.0012, 0.07, 0.03), CASE, bev=0.0006)
    cyl("pin_end", (s * 0.0238, PIVOT[1], PIVOT[2]), 0.0042, 0.0018, CUT, axis="x", seg=14, bev=0.0003)
    for sy, sz in ((0.05, -0.008), (0.1, 0.013), (0.05, 0.013)): screw((s * 0.0242, sy, sz), 0.0019, "x", slot=30)
    # engraving: a rounded border and a running vine that throws off curls and leaves
    X = s * 0.0244
    rr = [(0.05 + 0.05 * (0.5 + 0.5 * math.copysign(min(1, abs(math.cos(t)) * 1.6), math.cos(t))), 0.0025 + 0.0115 * math.copysign(min(1, abs(math.sin(t)) * 1.6), math.sin(t))) for t in [i * math.pi / 24 for i in range(49)]]
    line("eng_border", [(X, y, z) for y, z in rr], ENGR)
    line("eng_vine", [(X, 0.054 + t * 0.0012, 0.002 + 0.0055 * math.sin(t * 0.42)) for t in range(37)], ENGR)
    for k, (cy, up, r0) in enumerate(((0.058, 1, 0.0042), (0.066, -1, 0.0036), (0.075, 1, 0.0048), (0.084, -1, 0.0034), (0.093, 1, 0.004))):
        cz = 0.002 + 0.0055 * math.sin((cy - 0.054) / 0.0012 * 0.42) + up * r0
        line("eng_curl", [(X, cy + (r0 * (1 - t / 22)) * math.sin(t * 0.45) * s, cz - up * (r0 * (1 - t / 22)) * math.cos(t * 0.45)) for t in range(18)], ENGR)
        for j in range(3): line("eng_leaf", [(X, cy + 0.002 + j * 0.0016 + q * 0.0009, cz - up * (0.0048 + q * 0.0012 - j * 0.0008)) for q in range(4)], ENGR, w=0.00028)
box("top_strap", (0, 0.0, 0.046), (0.016, 0.08, 0.006), CASE, rot=(-6, 0, 0), bev=0.002)
for i in range(4): line("eng_strap", [(-0.005 + 0.0002 * t * t, -0.02 + i * 0.012 + t * 0.0015, 0.0495 - i * 0.0013) for t in range(6)], ENGR)
screw((0, -0.03, 0.044), 0.0022, "z", slot=20)
box("rear_notch_l", (-0.0028, 0.04, 0.0575), (0.0035, 0.008, 0.0035), CASE, bev=0.0005)
box("rear_notch_r", (0.0028, 0.04, 0.0575), (0.0035, 0.008, 0.0035), CASE, bev=0.0005)
cyl("lever_pivot", (0, 0.03, 0.05), 0.0075, 0.006, CASE, axis="z", seg=18)
box("top_lever", (0.009, 0.012, 0.053), (0.009, 0.042, 0.004), BLUED, rot=(0, 0, 28), bev=0.0015)
box("lever_thumb", (0.019, -0.006, 0.0545), (0.013, 0.01, 0.005), BLUED, rot=(0, 0, 28), bev=0.002)
for i in range(5): box("lever_knurl", (0.016 + i * 0.0015, -0.006 - i * 0.0008, 0.0572), (0.0006, 0.009, 0.0006), BLUED, rot=(0, 0, 28), bev=0)
box("safety", (0, -0.026, 0.0505), (0.006, 0.01, 0.003), CUT, bev=0.001)
HAM = [(0.026, 0.03), (0.03, 0.04), (0.022, 0.056), (0.012, 0.066), (0.0, 0.0725), (-0.012, 0.0745), (-0.015, 0.0705), (-0.003, 0.0655), (0.007, 0.0575), (0.012, 0.045), (0.014, 0.03)]
for s in (-1, 1):   # two outside hammers, cocked, leaning back, knurled spurs
    cyl("hammer_screw", (s * 0.0245, 0.02, 0.034), 0.0042, 0.003, CUT, axis="x", seg=14, bev=0.0004)
    prism("hammer", HAM, s * 0.0185, 0.0055, BLUED, bev=0.0012)
    for i in range(5): box("spur_knurl", (s * 0.0185, -0.011 + i * 0.0026, 0.0735 - i * 0.0005), (0.0058, 0.0007, 0.0012), BLUED, bev=0)
box("trigger_plate", (0, 0.02, -0.0165), (0.017, 0.11, 0.006), CASE, bev=0.0015)
screw((0, 0.068, -0.0198), 0.002, "z", slot=-20); screw((0, -0.03, -0.0198), 0.002, "z", slot=40)
torus("guard", (0, 0.022, -0.03), 0.022, 0.0026, BLUED, sc=(1, 1.3, 0.62))
box("guard_tang", (0, -0.016, -0.022), (0.006, 0.03, 0.004), BLUED, rot=(-20, 0, 0), bev=0.001)
for y in (0.034, 0.016):
    prism("trigger", [(y + u, v) for u, v in ((0, -0.016), (0.0045, -0.016), (0.003, -0.029), (-0.002, -0.038), (-0.008, -0.042), (-0.006, -0.037), (-0.0025, -0.029), (-0.0015, -0.016))], 0, 0.0045, CUT, bev=0.0008)
# ---------------- the sawn stock: wrist into a pistol grip, cut end, wrapped in tape
GRIP = [(0.036, 0.043), (-0.02, 0.041), (-0.058, 0.034), (-0.068, 0.012), (-0.074, -0.012), (-0.083, -0.04), (-0.093, -0.07), (-0.1, -0.094), (-0.062, -0.104), (-0.054, -0.078), (-0.046, -0.054),
        (-0.036, -0.034), (-0.022, -0.02), (0.036, -0.014)]
prism("stock", GRIP, 0, 0.033, DWAL, bev=0.011, seg=3)
prism("sawn_end", [(-0.1, -0.094), (-0.062, -0.104), (-0.0625, -0.1065), (-0.1005, -0.0965)], 0, 0.029, ENDG, bev=0.001)
prism("sawn_back", [(-0.058, 0.034), (-0.068, 0.012), (-0.0705, 0.0128), (-0.0605, 0.035)], 0, 0.027, ENDG, bev=0.001)
for i in range(5): box("saw_kerf", (0, -0.096 + i * 0.008, -0.1063 + i * 0.0021), (0.03, 0.0005, 0.0007), DWAL, rot=(-15, 0, 0), bev=0)
for i in range(7):   # tape: overlapping turns round the grip, perpendicular to its rake
    t = 0.12 + i * 0.12; cy = -0.03 + (-0.078 + 0.03) * t; cz = -0.028 + (-0.098 + 0.028) * t; dep = 0.034 + 0.006 * t
    box("tape", (0, cy, cz), (0.0365, dep, 0.012), TAPE, rot=(-32 + (i % 3 - 1) * 4, 0, (i % 2) * 2 - 1), bev=0.004)
box("tape_flap", (0.0185, -0.077, -0.088), (0.0016, 0.018, 0.011), TAPE, rot=(-40, 10, 0), bev=0.0008)
CK = mat("check_dark", (0.045, 0.02, 0.011), 0, 0.72)
for s in (-1, 1):
    for i in range(10):
        for a in (40, -40): box("w_check", (s * 0.0166, -0.045 + i * 0.0055, 0.022), (0.0008, 0.0005, 0.02), CK, rot=(a, 0, 0), bev=0)
# ---------------- two red 12-gauge shells (mag): brass heads at the breech face, chambered
for s in (-1, 1):
    x = s * BX
    cyl("hull", (x, 0.1, BZ), 0.0098, 0.06, RED, grp="mag", seg=20)
    cyl("head", (x, 0.0705, BZ), 0.0101, 0.015, BRASS, grp="mag", seg=20)
    cyl("rim", (x, 0.0625, BZ), 0.0108, 0.0016, BRASS, grp="mag", seg=20)
    cyl("primer", (x, 0.0615, BZ), 0.0028, 0.0008, CUT, grp="mag", seg=12, bev=0.0002)
    cyl("crimp", (x, 0.1315, BZ), 0.0098, 0.003, RED, grp="mag", seg=20, r2=0.006)
    for i in range(6): box("crimp_fold", (x + 0.0045 * math.cos(i * 1.047), 0.1325, BZ + 0.0045 * math.sin(i * 1.047)), (0.0007, 0.0012, 0.004), mat("crimp", (0.25, 0.02, 0.02), 0, 0.6), grp="mag", rot=(0, i * 60, 0), bev=0)
if os.environ.get("PROOF"):
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.render.resolution_x, sc.render.resolution_y = 900, 560
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.5, 0.52, 1)
    for rot, e in (((0.9, 0.2, -0.6), 4), ((-1.0, 0.3, 2.4), 1.5)):
        L = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); L.data.energy = e; L.rotation_euler = rot; bpy.context.collection.objects.link(L)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); bpy.context.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 50
    os.makedirs("/tmp/obrez", exist_ok=True); tgt = Vector((0, 0.13, -0.01))
    for nm, p in (("side", (0.95, 0.13, 0.0)), ("left", (-0.95, 0.13, 0.0)), ("top", (0.001, 0.13, 0.95)), ("q", (0.5, -0.32, 0.32)), ("front", (0.18, 0.75, 0.12))):
        cam.location = p; cam.rotation_euler = (tgt - Vector(p)).to_track_quat("-Z", "Y").to_euler(); sc.render.filepath = f"/tmp/obrez/{nm}.png"; bpy.ops.render.render(write_still=True)
ta = export(parts["body"], OUT + "/obrez_action.glb"); A = bpy.context.object
tb = export(parts["brl"], OUT + "/obrez_barrels.glb"); B = bpy.context.object
tm = export(parts["mag"], OUT + "/obrez_mag.glb")
bpy.ops.object.select_all(action="DESELECT"); A.select_set(True); B.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT + "/obrez.glb", use_selection=True, export_format="GLB", export_yup=True, export_apply=True)
g = lambda x, y, z: [x, z, -y]
json.dump({"id": "obrez", "name": "Обрез", "kind": "shotgun", "rearSight": g(0, 0.04, 0.059), "frontSight": g(0, 0.356, BZ + 0.019), "muzzle": g(0, 0.37, BZ),
           "pivot": list(PIVOT), "tris": ta + tb, "magTris": tm}, open(OUT + "/info.json", "w"))
print("TRIS", ta, tb, tm)
