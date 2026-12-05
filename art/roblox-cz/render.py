import bpy, sys, math
from mathutils import Vector, Matrix
D = "/workspace/art/roblox-cz/"
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
SETS = [["body","gog"], ["body","a4h","a4v","a4b"], ["body","a5h","a5v","a5b"], ["body","a6h","a6","bag"]]
VIEW, SK = (sys.argv[sys.argv.index("--")+1:] + [""])[:2]
for i, st in enumerate(SETS):
    for g in st:
        before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=D + (f"cz-{g}-{SK}.glb" if SK and g not in ("body","gog") else f"cz-{g}.glb"))
        for o in set(bpy.data.objects) - before:
            if o.parent is None: o.matrix_world = Matrix.Translation(((i - 1.5) * 2.3, 0, 0)) @ Matrix.Rotation(math.pi if VIEW == "back" else 0, 4, "Z") @ o.matrix_world
bpy.ops.mesh.primitive_plane_add(size=60); fl = bpy.context.object
wm = bpy.data.materials.new("w"); wm.use_nodes = True; wm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (1,1,1,1); fl.data.materials.append(wm)
w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[1].default_value = 0.75
for loc, e in (((-3,-5,4),500),((3.5,-4,3),260),((0,4,4),250)):
    bpy.ops.object.light_add(type="AREA", location=loc); l = bpy.context.object; l.data.energy = e; l.data.size = 4
    l.rotation_euler = (Vector((0,0,1)) - Vector(loc)).to_track_quat("-Z","Y").to_euler()
bpy.ops.object.camera_add(location=(0,-10.5,0.95)); cam = bpy.context.object; cam.rotation_euler = (math.radians(90),0,0); cam.data.lens = 38; sc.camera = cam
sc.render.engine = "CYCLES"; sc.cycles.samples = 32; sc.view_settings.view_transform = "AgX"
sc.render.resolution_x, sc.render.resolution_y = 1800, 640; sc.render.filepath = D + f"sets_{VIEW}{SK}.png"
bpy.ops.render.render(write_still=True)
