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
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT")
eb = arm.data.edit_bones
eb["mixamorig:Spine"].parent = eb["mixamorig:Hips"]
bpy.ops.object.mode_set(mode="OBJECT")
print("RENAMED", len(ren))
for ob in bpy.data.objects:
    if ob.type == "MESH" and len(ob.data.polygons) > 5000:
        d = ob.modifiers.new("lighten", "DECIMATE"); d.ratio = 0.5
        bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier="lighten")
        print("TRIS", ob.name, len(ob.data.polygons))
bpy.ops.export_scene.gltf(filepath="/workspace/omen/bot-body.glb", export_apply=False, export_animation_mode="ACTIONS")
