# proof renders for ур.4: body + a4h/a4v/a4b, four views, one variant per run
import bpy, sys, math
from mathutils import Vector, Matrix
D = "/workspace/art/roblox-cz/"; L4 = D + "lvl4/"
SK = (sys.argv[sys.argv.index("--")+1:] + [""])[0]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=D + "cz-body.glb")
for g in ("a4h", "a4v", "a4b"): bpy.ops.import_scene.gltf(filepath=L4 + (f"cz-{g}-{SK}.glb" if SK else f"cz-{g}.glb"))
bpy.ops.mesh.primitive_plane_add(size=60); fl = bpy.context.object
wm = bpy.data.materials.new("w"); wm.use_nodes = True; wm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (1,1,1,1); fl.data.materials.append(wm)
w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[1].default_value = 0.75
for loc, e in (((-3,-5,4),500),((3.5,-4,3),260),((0,4,4),250),((3,3,2),150)):
    bpy.ops.object.light_add(type="AREA", location=loc); l = bpy.context.object; l.data.energy = e; l.data.size = 4
    l.rotation_euler = (Vector((0,0,1)) - Vector(loc)).to_track_quat("-Z","Y").to_euler()
bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam
sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.view_settings.view_transform = "AgX"
sc.render.resolution_x, sc.render.resolution_y = 520, 700
VIEWS = [("front", (-1.7, -2.6, 1.45), (0, 0, 0.98), 50), ("back", (1.5, 2.8, 1.45), (0, 0, 0.98), 50),
  ("side", (2.0, 2.1, 2.3), (0.1, 0, 1.05), 45), ("helm", (-0.8, -1.0, 1.68), (0, 0, 1.42), 55)]
for n, loc, tg, lens in VIEWS:
    cam.location = loc; cam.rotation_euler = (Vector(tg) - Vector(loc)).to_track_quat("-Z","Y").to_euler(); cam.data.lens = lens
    sc.render.filepath = L4 + f"p_{SK or 'base'}_{n}.png"; bpy.ops.render.render(write_still=True)
