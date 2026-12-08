# ИКОНКИ БРОНИ И ШЛЕМА ДЖАГГЕРНАУТА (creator 2026-12-08 «у брони и шлема должны быть свои иконки и названия»): 3D renders of the real models, armour alone, transparent
import bpy, math, mathutils, os
J = "/workspace/jug"; OUT = J + "/icons"; os.makedirs(OUT, exist_ok=True)
for name, f, h in (("suit", "wear_suit.glb", 0), ("helm", "wear_helm.glb", 1)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f"{J}/{f}")
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    dg = bpy.context.evaluated_depsgraph_get(); pts = []
    for o in meshes:
        e = o.evaluated_get(dg); pts += [o.matrix_world @ v.co for v in e.data.vertices]
    lo = mathutils.Vector([min(p[i] for p in pts) for i in range(3)]); hi = mathutils.Vector([max(p[i] for p in pts) for i in range(3)])
    c = (lo + hi) / 2; size = max(hi - lo)
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 48; sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = 512
    sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True; sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0.35
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = "ORTHO"; cam.data.ortho_scale = size * 1.08
    d = mathutils.Vector((math.sin(math.radians(25)), -math.cos(math.radians(25)), 0.12 if h else 0.05)).normalized()
    cam.location = c + d * 6; cam.rotation_euler = (c - cam.location).to_track_quat("-Z", "Y").to_euler()
    for loc, en, s in (((3, -4, 4), 900, 4), ((-4, -1, 2), 300, 6), ((0, 5, 3), 600, 3)):
        L = bpy.data.objects.new("l", bpy.data.lights.new("l", "AREA")); L.data.energy = en; L.data.size = s; sc.collection.objects.link(L)
        L.location = c + mathutils.Vector(loc); L.rotation_euler = (c - L.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = f"{OUT}/{name}.png"; bpy.ops.render.render(write_still=True); print("ICON", name)
