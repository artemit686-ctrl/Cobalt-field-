# ТЯЖЁЛЫЙ КОМПЛЕКТ ур.6, пересажен на бойца ЗОНЫ КОНФЛИКТА (creator 2026-12-01 «броня на мне сидит криво»).
# The old suit's pieces (art/armor6/build.py) keep their look; each is set on his bone as the template did,
# then pushed out of his body by a margin and SKINNED to his rig, so it bends with him. One suit .glb + helmet.
import bpy, math, os, sys
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
OUT = "/workspace/armor6fit"; os.makedirs(OUT, exist_ok=True)
STAGE = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "all"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/workspace/czsoldier/cz_soldier.glb")
for o in list(bpy.context.scene.objects):
    if o.name.startswith("Icosphere"): bpy.data.objects.remove(o)
rig = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
JK = bpy.data.objects["Human.male_casualsuit05"]; BODY = bpy.data.objects["Human"]
CHAR = [o for o in bpy.context.scene.objects if o.type == "MESH"]
for n in ("Spine2", "LeftArm", "LeftUpLeg", "Head"):
    b = rig.data.bones[n]; M = rig.matrix_world @ b.matrix_local
    print("FRAME", n, [round(x, 3) for x in M.translation], "X", [round(x, 2) for x in M.col[0][:3]], "Y", [round(x, 2) for x in M.col[1][:3]], "Z", [round(x, 2) for x in M.col[2][:3]])
# piece file, bone, offset (bone frame) from templates/player.js
PIECES = [("chest", "Spine2", (0, -.32, .03)), ("pad_L", "LeftArm", (0, -.075, 0)), ("pad_R", "RightArm", (0, -.075, 0)),
          ("fore_L", "LeftForeArm", (.0047, .0195, 0)), ("fore_R", "RightForeArm", (-.0047, .0195, 0)),
          ("thigh_L", "LeftUpLeg", (.0004, -.0665, .01)), ("thigh_R", "RightUpLeg", (-.0004, -.0665, .01)),
          ("shin_L", "LeftLeg", (0, -.155, .0427)), ("shin_R", "RightLeg", (0, -.155, .0427)), ("helmet", "Head", (0, -.13, .0692))]
SRC = "/workspace/armor6"
placed = {}
for name, bn, off in PIECES:
    f = f"{SRC}/a6_{name}.glb"
    if not os.path.exists(f): print("MISSING", f); continue
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f)
    new = [o for o in bpy.data.objects if o not in before and o.type == "MESH"]
    for o in [o for o in bpy.data.objects if o not in before and o.type != "MESH"]: bpy.data.objects.remove(o)
    for o in new: o.parent = None
    bpy.ops.object.select_all(action="DESELECT")
    for o in new: o.select_set(True)
    bpy.context.view_layer.objects.active = new[0]
    if len(new) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = "a6_" + name
    o.data.transform(o.matrix_world); o.matrix_world = Matrix()
    # blender coords b -> bone frame p = (b.x, b.z, -b.y); add offset; then bone rest matrix
    B = rig.matrix_world @ rig.data.bones[bn].matrix_local
    C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
    o.data.transform(B @ Matrix.Translation(off) @ C)
    placed[name] = (o, bn)
print("PLACED", list(placed))
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 10; sc.render.resolution_x = 520; sc.render.resolution_y = 800
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[1].default_value = .5
for loc, e in (((2, -3, 3), 500), ((-2, 3, 2.5), 400), ((-3, -1, 1), 150), ((3, 2, 1.5), 200)):
    bpy.ops.object.light_add(type="AREA", location=loc); L = bpy.context.object; L.data.energy = e; L.data.size = 2
    L.rotation_euler = (Vector((0, 0, 1.2)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
def cam(loc, tgt, lens):
    bpy.ops.object.camera_add(location=loc); c = bpy.context.object; c.data.lens = lens
    c.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.camera = c
def proofs(tag):
    for v, loc in (("front", (1.0, -3.0, 1.35)), ("back", (-1.0, 3.0, 1.35)), ("side", (3.1, -.3, 1.4))):
        cam(loc, (0, 0, 1.0), 42); sc.render.filepath = f"{OUT}/{tag}_{v}.png"; bpy.ops.render.render(write_still=True)
if STAGE == "place": proofs("place"); sys.exit(0)

# ---------- fit: centre each piece on his limb in the bone's cross-section, then push it out of him ----------
dg = bpy.context.evaluated_depsgraph_get()
SKIN = [o for o in CHAR if o.name not in ("glasses",)]
bvh_all = BVHTree.FromObject(JK, dg)
bvh_body = BVHTree.FromObject(BODY, dg)
def region_pts(names, th=.5):
    P = []
    for o in (JK, BODY):
        idx = {o.vertex_groups[n].index for n in names if n in o.vertex_groups}
        mw = o.matrix_world
        for v in o.data.vertices:
            if sum(g.weight for g in v.groups if g.group in idx) >= th: P.append(mw @ v.co)
    return np.array([p[:] for p in P])
REG = {"chest": ["Spine", "Spine1", "Spine2", "LeftShoulder", "RightShoulder"], "pad_L": ["LeftArm"], "pad_R": ["RightArm"],
       "fore_L": ["LeftForeArm"], "fore_R": ["RightForeArm"], "thigh_L": ["LeftUpLeg"], "thigh_R": ["RightUpLeg"],
       "shin_L": ["LeftLeg"], "shin_R": ["RightLeg"], "helmet": ["Head"]}
for name, (o, bn) in placed.items():
    B = rig.matrix_world @ rig.data.bones[bn].matrix_local; Bi = B.inverted()
    R = region_pts(REG[name]); Rl = np.array([(Bi @ Vector(p))[:] for p in R])
    V = np.array([(Bi @ v.co)[:] for v in o.data.vertices])
    rc = (Rl.min(0) + Rl.max(0)) / 2; pc = (V.min(0) + V.max(0)) / 2
    d = Vector((rc[0] - pc[0], 0, rc[2] - pc[2]))       # lateral and front/back: centre on his limb
    if name == "chest": d.y = (Rl[:, 1].max() + .03) - V[:, 1].max()   # the collar sits at his neck, not on his belly
    if name == "helmet": d = Vector((rc[0] - pc[0], rc[1] - pc[1] + .03, rc[2] - pc[2] - .01))
    o.data.transform(B @ Matrix.Translation(d) @ Bi)
    print("FIT", name, "shift cm", [round(x * 100, 1) for x in d])
MARGIN = .018
for name, (o, bn) in placed.items():
    n = 0
    for v in o.data.vertices:
        for bvh in (bvh_all, bvh_body):
            p, nrm, _, dist = bvh.find_nearest(v.co)
            if p is None or dist > .25: continue
            s = (v.co - p).dot(nrm)
            if s < MARGIN: v.co = p + nrm * MARGIN + (v.co - p - nrm * s) * 0; n += 1
    print("PUSH", name, n, "of", len(o.data.vertices))
if STAGE == "fit": proofs("fit"); sys.exit(0)

# ---------- skin, join, export ----------
def act(o):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
def skin_from(o, src):
    md = o.modifiers.new("dt", "DATA_TRANSFER"); md.object = src; md.use_vert_data = True; md.data_types_verts = {"VGROUP_WEIGHTS"}
    md.vert_mapping = "POLYINTERP_NEAREST"; md.layers_vgroup_select_src = "ALL"; md.layers_vgroup_select_dst = "NAME"
    act(o); bpy.ops.object.datalayout_transfer(modifier="dt"); bpy.ops.object.modifier_apply(modifier="dt")
def bind(o):
    o.parent = rig; o.matrix_parent_inverse = rig.matrix_world.inverted()
    md = o.modifiers.new("skin", "ARMATURE"); md.object = rig
suit = [o for nm, (o, bn) in placed.items() if nm != "helmet"]
for o in suit:
    o.vertex_groups.clear(); skin_from(o, JK)
    keep = set(REG[[k for k, (x, b) in placed.items() if x is o][0]])
    bn = [b for k, (x, b) in placed.items() if x is o][0]
    if bn == "Spine2":   # the chest plate rides his trunk alone: an arm reaching for a gun never drags it (creator 2026-12-01)
        trunk = ("Hips", "Spine", "Spine1", "Spine2", "Neck")
        idx = {g.index: g.name for g in o.vertex_groups}
        for v in o.data.vertices:
            ws = {idx[g.group]: g.weight for g in v.groups}; t = sum(w for n, w in ws.items() if n in trunk)
            for n, w in ws.items():
                if n not in trunk: o.vertex_groups[n].remove([v.index])
                elif t > 0: o.vertex_groups[n].add([v.index], w / t, "REPLACE")
            if t == 0: (o.vertex_groups.get("Spine2") or o.vertex_groups.new(name="Spine2")).add([v.index], 1.0, "REPLACE")
helm = placed["helmet"][0]; helm.vertex_groups.clear(); helm.vertex_groups.new(name="Head").add(list(range(len(helm.data.vertices))), 1.0, "REPLACE")
act(suit[0])
for x in suit: x.select_set(True)
bpy.ops.object.join(); S = bpy.context.view_layer.objects.active; S.name = "a6_suit"
for o in (S, helm): bind(o)
def export(o, path):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    o.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format="GLB", export_skins=True, export_animations=False,
                              export_apply=False, export_yup=True, export_image_format="JPEG", export_jpeg_quality=85, export_morph=False)
export(S, OUT + "/a6_suit.glb"); export(helm, OUT + "/a6_helmet.glb")
proofs("final")
pb = rig.pose.bones
for b, e in (("Spine1", (math.radians(25), 0, 0)), ("LeftArm", (0, 0, math.radians(-55))), ("RightArm", (math.radians(-60), 0, math.radians(40))), ("RightUpLeg", (math.radians(-50), 0, 0)), ("RightLeg", (math.radians(70), 0, 0))):
    pb[b].rotation_mode = "XYZ"; pb[b].rotation_euler = e
bpy.context.view_layer.update(); cam((2.2, -2.4, 1.4), (0, 0, 1.0), 40); sc.render.filepath = OUT + "/final_bend.png"; bpy.ops.render.render(write_still=True)
print("DONE", sum(len(p.vertices) - 2 for p in S.data.polygons), "tris suit")
