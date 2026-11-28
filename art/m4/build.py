# The creator's M4 (msg: "бери оттуда только винтовку"): the gun alone, hands dropped, turned to the game's frame:
# barrel -Z (glTF), top +Y, origin at the pistol grip like scripts/gen/rifle.js. Two files: body, magazine (same origin).
import bpy, mathutils, numpy as np, json
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/workspace/m4/m4src.glb")
sc = bpy.context.scene
objs = {o.name: o for o in sc.objects}
BODY = ["Main_M4_D_0", "Bolt_M4_D_0", "BoltCatch_M4_D_0", "Trigger_M4_D_0", "Safety_M4_D_0"]
MAG = ["Mag1_M4_D_0", "Bullet5_56x45mm_Bullet5_56x45mm_D_0"]
def pts(names):
    return np.array([list(objs[n].matrix_world @ v.co) for n in names for v in objs[n].data.vertices])
P = pts(["Main_M4_D_0"]); c = P.mean(0)
w, V = np.linalg.eigh(np.cov((P - c).T)); ax = V[:, 2]
magc = pts(["Mag1_M4_D_0"]).mean(0); trig = pts(["Trigger_M4_D_0"]).mean(0)
# muzzle end: the end away from the trigger side of the centroid... the stock sits behind the trigger, the barrel far ahead of it
proj = (P - c) @ ax
if (trig - c) @ ax > 0: ax = -ax; proj = -proj   # forward = away from the trigger's half... trigger is behind the middle
down = magc - c; down -= ax * (down @ ax); down /= np.linalg.norm(down)
right = np.cross(ax, -down)
# rotation: world -> gun frame (x right, y forward, z up)
R = np.array([right, ax, -down])
M = mathutils.Matrix.Identity(4)
for i in range(3):
    for j in range(3): M[i][j] = R[i][j]
origin = trig - ax * 0.035 - down * 0.0   # grip top, just behind the trigger
T = mathutils.Matrix.Translation(-mathutils.Vector(origin))
F = M @ T
keep = set(BODY + MAG)
for o in list(sc.objects):
    if o.type == "MESH" and o.name not in keep: bpy.data.objects.remove(o)
for n in keep:
    o = objs[n]; mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = F @ mw
bpy.ops.object.select_all(action="DESELECT")
for n in keep: objs[n].select_set(True); bpy.context.view_layer.objects.active = objs[n]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(sc.objects):
    if o.type != "MESH": bpy.data.objects.remove(o)
allp = np.array([list(v.co) for n in BODY for v in objs[n].data.vertices])
mn, mx = allp.min(0), allp.max(0)
# muzzle: the forward-most points' centre
front = allp[allp[:, 1] > mx[1] - 0.01]
info = {"min": mn.round(3).tolist(), "max": mx.round(3).tolist(), "muzzle_blender": front.mean(0).round(3).tolist(), "tris": sum(len(objs[n].data.polygons) for n in keep)}
print("INFO", json.dumps(info))
def export(names, path):
    bpy.ops.object.select_all(action="DESELECT")
    for n in names: objs[n].select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_apply=True)
export(BODY, "/workspace/m4/m4-body.glb"); export(MAG, "/workspace/m4/m4-mag.glb")
# proof: side and 3/4
sc.render.engine = "CYCLES"; sc.cycles.samples = 16; sc.render.resolution_x = 900; sc.render.resolution_y = 500
bpy.ops.object.light_add(type="SUN", rotation=(0.6, 0.3, 0.5)); bpy.context.object.data.energy = 4
w_ = bpy.data.worlds.new("w"); sc.world = w_; w_.color = (0.4, 0.4, 0.45)
bpy.ops.object.camera_add(location=(1.6, 0.25, 0.05)); cam = bpy.context.object; sc.camera = cam
cam.rotation_euler = (np.pi/2, 0, np.pi/2); cam.data.type = "ORTHO"; cam.data.ortho_scale = 1.1
cam.location = (1.6, 0.0 + (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2)
sc.render.filepath = "/tmp/m4/side.png"; bpy.ops.render.render(write_still=True)
