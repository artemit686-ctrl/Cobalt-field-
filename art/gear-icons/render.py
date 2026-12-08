# ИКОНКИ СНАРЯЖЕНИЯ (creator 2026-12-08 «у всех видов брони, шлемов и рюкзаков свои иконки, а то остались с прошлых моделек»):
# each worn piece rendered alone from the model the fighter wears now, 3/4 front, transparent
import bpy, math, mathutils, os, sys
D = "/workspace/gearicons"; OUT = D + "/out"; os.makedirs(OUT, exist_ok=True)
names = sys.argv[sys.argv.index("--") + 1:]
for name in names:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f"{D}/{name}.glb")
    for a in [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]:
        if a.animation_data: a.animation_data.action = None
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    dg = bpy.context.evaluated_depsgraph_get(); pts = []
    for o in meshes: e = o.evaluated_get(dg); pts += [o.matrix_world @ v.co for v in e.data.vertices]
    lo = mathutils.Vector([min(p[i] for p in pts) for i in range(3)]); hi = mathutils.Vector([max(p[i] for p in pts) for i in range(3)])
    c = (lo + hi) / 2; size = max(hi - lo)
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 48; sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = 512
    sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True; sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0.5
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = "ORTHO"; cam.data.ortho_scale = size * 1.12
    back = name.endswith("b") or name == "bag"   # a pack reads from behind
    yaw = math.radians(155 if back else 25)
    d = mathutils.Vector((math.sin(yaw), -math.cos(yaw), 0.15)).normalized()
    cam.location = c + d * 6; cam.rotation_euler = (c - cam.location).to_track_quat("-Z", "Y").to_euler()
    for loc, en, s in (((3, -4, 4), 900, 4), ((-4, -1, 2), 350, 6), ((0, 5, 3), 600, 3), ((0, 4, -2), 250, 4)):
        L = bpy.data.objects.new("l", bpy.data.lights.new("l", "AREA")); L.data.energy = en; L.data.size = s; sc.collection.objects.link(L)
        v = mathutils.Vector(loc); 
        if back: v.y = -v.y
        L.location = c + v; L.rotation_euler = (c - L.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = f"{OUT}/{name}.png"; bpy.ops.render.render(write_still=True); print("ICON", name)
