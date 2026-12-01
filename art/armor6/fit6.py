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
