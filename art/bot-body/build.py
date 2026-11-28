# The creator's uploaded body for the bots: bones renamed to Mixamo names so every library clip plays,
# the stray icosphere dropped, the body lightened for six soldiers on a tablet.
import bpy, re
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/workspace/omen/game.glb")
ico = bpy.data.objects.get("Icosphere")
if ico: bpy.data.objects.remove(ico, do_unlink=True)
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
M = {"Pelvis":"Hips","Spine1":"Spine","Spine2":"Spine1","Spine3":"Spine1b","Spine4":"Spine2","Neck":"Neck","Head":"Head"}
for s, S in (("L","Left"),("R","Right")):
    M.update({f"{s}_Clavicle":f"{S}Shoulder", f"{s}_Shoulder":f"{S}Arm", f"{s}_Elbow":f"{S}ForeArm", f"{s}_Hand":f"{S}Hand",
              f"{s}_Hip":f"{S}UpLeg", f"{s}_Knee":f"{S}Leg", f"{s}_Foot":f"{S}Foot", f"{s}_Toe":f"{S}ToeBase"})
    for f in ("Thumb","Index","Middle","Ring","Pinky"):
        for k in (1,2,3): M[f"{s}_{f}{k}"] = f"{S}Hand{f}{k}"
ren = {}
for b in arm.data.bones:
    base = re.sub(r"_0\d*$|_\d+$", "", b.name)
    if base in M: ren[b.name] = "mixamorig:" + M[base]
for old, new in ren.items():
    arm.data.bones[old].name = new
for ob in bpy.data.objects:
    if ob.type == "MESH":
        for vg in ob.vertex_groups:
            pass  # vertex groups follow bone renames automatically
# bake the store's 0.01 scale and empties into the rig and skin: a scaled armature exports a body that folds
bpy.ops.object.select_all(action="DESELECT")
for ob in list(bpy.data.objects):
    if ob.type in ("ARMATURE", "MESH"):
        ob.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
for ob in list(bpy.data.objects):
    if ob.type in ("MESH",) and ob.parent is None:
        mw = ob.matrix_world.copy(); ob.parent = arm; ob.matrix_world = mw
bpy.ops.object.select_all(action="DESELECT")
arm.select_set(True)
for ob in arm.children: ob.select_set(True)
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
for ob in list(bpy.data.objects):
    if ob.type == "EMPTY": bpy.data.objects.remove(ob, do_unlink=True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT")
eb = arm.data.edit_bones
eb["mixamorig:Spine"].parent = eb["mixamorig:Hips"]
# each body bone points at its child, roll 0: the clip fitter reads limbs by their bones' direction
from mathutils import Vector
chain = {"mixamorig:Hips":"mixamorig:Spine","mixamorig:Spine":"mixamorig:Spine1","mixamorig:Spine1":"mixamorig:Spine1b","mixamorig:Spine1b":"mixamorig:Spine2","mixamorig:Spine2":"mixamorig:Neck","mixamorig:Neck":"mixamorig:Head"}
for S in ("Left","Right"):
    chain.update({f"mixamorig:{S}Shoulder":f"mixamorig:{S}Arm", f"mixamorig:{S}Arm":f"mixamorig:{S}ForeArm", f"mixamorig:{S}ForeArm":f"mixamorig:{S}Hand",
                  f"mixamorig:{S}Hand":f"mixamorig:{S}HandMiddle1", f"mixamorig:{S}UpLeg":f"mixamorig:{S}Leg", f"mixamorig:{S}Leg":f"mixamorig:{S}Foot", f"mixamorig:{S}Foot":f"mixamorig:{S}ToeBase"})
    for f in ("Thumb","Index","Middle","Ring","Pinky"):
        chain[f"mixamorig:{S}Hand{f}1"] = f"mixamorig:{S}Hand{f}2"; chain[f"mixamorig:{S}Hand{f}2"] = f"mixamorig:{S}Hand{f}3"
for b in eb: b.use_connect = False
for a, c in chain.items():
    if a in eb and c in eb and (eb[c].head - eb[a].head).length > 1e-4:
        eb[a].tail = eb[c].head.copy(); eb[a].roll = 0
hd = eb["mixamorig:Head"]; hd.tail = hd.head + Vector((0, 0, 0.2)); hd.roll = 0
for S in ("Left","Right"):
    t = eb.get(f"mixamorig:{S}ToeBase"); f = eb.get(f"mixamorig:{S}Foot")
    if t and f: t.tail = t.head + (t.head - f.head).normalized() * 0.08; t.roll = 0
    for fn in ("Thumb","Index","Middle","Ring","Pinky"):
        a3 = eb.get(f"mixamorig:{S}Hand{fn}3"); a2 = eb.get(f"mixamorig:{S}Hand{fn}2")
        if a3 and a2: a3.tail = a3.head + (a3.head - a2.head); a3.roll = 0
bpy.ops.object.mode_set(mode="OBJECT")
zs = [ (arm.matrix_world @ b.head_local).z for b in arm.data.bones ]
print("HEADZ", round(min(zs),3), round(max(zs),3), "HIPS", tuple(round(v,3) for v in arm.data.bones["mixamorig:Hips"].head_local), "LEG", tuple(round(v,3) for v in (arm.data.bones["mixamorig:LeftUpLeg"].tail_local - arm.data.bones["mixamorig:LeftUpLeg"].head_local)))
print("RENAMED", len(ren))
for ob in bpy.data.objects:
    if ob.type == "MESH" and len(ob.data.polygons) > 5000:
        d = ob.modifiers.new("lighten", "DECIMATE"); d.ratio = 0.5
        bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier="lighten")
        print("TRIS", ob.name, len(ob.data.polygons))
bpy.ops.export_scene.gltf(filepath="/workspace/omen/bot-body.glb", export_apply=False, export_animation_mode="ACTIONS")
