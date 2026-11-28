# The creator's sniper rifle (msg: "второй файл 3д оружия для снайперской винтовки"): scaled to 1.2 m like a Mosin,
# barrel -Z (glTF), top +Y. Two files: the rifle, and the bolt (PullBack) alone so the right hand can work it.
import bpy, math, glob, mathutils
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/workspace/sniper/model-sniper-rifle-orange-scope-erq9uarh.glb")
sc = bpy.context.scene
S = 1.2 / 11.96
R = mathutils.Matrix.Rotation(math.radians(90), 4, "Z") @ mathutils.Matrix.Scale(S, 4)
meshes = [o for o in sc.objects if o.type == "MESH"]
for o in meshes:
    mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = R @ mw
for o in list(sc.objects):
    if o.type != "MESH": bpy.data.objects.remove(o)
bpy.ops.object.select_all(action="SELECT"); bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
# warmer, older: the toy-orange stock becomes oiled birch-brown, plastics go gun-metal
for m in bpy.data.materials:
    b = m.node_tree.nodes.get("Principled BSDF") if m.use_nodes else None
    if not b: continue
    n = m.name.lower()
    if "wood" in n: b.inputs["Base Color"].default_value = (0.23, 0.11, 0.045, 1); b.inputs["Roughness"].default_value = 0.55
    elif "gold" in n: pass
    elif "scope" in n: b.inputs["Base Color"].default_value = (0.05, 0.08, 0.1, 1); b.inputs["Roughness"].default_value = 0.1
    else: b.inputs["Base Color"].default_value = (0.045, 0.047, 0.05, 1); b.inputs["Metallic"].default_value = 0.8; b.inputs["Roughness"].default_value = 0.42
bolt = [o for o in sc.objects if o.name.startswith("PullBack")]
body = [o for o in sc.objects if o.type == "MESH" and o not in bolt]
def bb(objs):
    vs = [o.matrix_world @ v.co for o in objs for v in o.data.vertices]
    return [min(v[i] for v in vs) for i in range(3)], [max(v[i] for v in vs) for i in range(3)]
for name, objs in (("body", body), ("bolt", bolt)):
    mn, mx = bb(objs); print("BB", name, [round(x, 4) for x in mn], [round(x, 4) for x in mx])
def export(objs, path):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_apply=True)
export(body, "/workspace/sniper/sniper-body.glb"); export(bolt, "/workspace/sniper/sniper-bolt.glb")
