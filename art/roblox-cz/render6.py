import bpy, sys, math
from mathutils import Vector, Matrix
D = "/workspace/art/roblox-cz/"; L6 = D + "lvl6/"
args = sys.argv[sys.argv.index("--")+1:]; SK = args[0] if args[0] != "base" else ""; SHOTS = args[1].split(",")
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
for f in [D + "cz-body.glb"] + [L6 + (f"cz-{g}-{SK}.glb" if SK else f"cz-{g}.glb") for g in ("a6h", "a6", "bag")]:
    bpy.ops.import_scene.gltf(filepath=f)
bpy.ops.mesh.primitive_plane_add(size=60); fl = bpy.context.object
wm = bpy.data.materials.new("w"); wm.use_nodes = True; wm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.9,0.9,0.9,1); fl.data.materials.append(wm)
w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[1].default_value = 0.7
for loc, e in (((-3,-5,4),500),((3.5,-4,3),260),((0,4,4),330),((-4,2,2),150)):
    bpy.ops.object.light_add(type="AREA", location=loc); l = bpy.context.object; l.data.energy = e; l.data.size = 4
    l.rotation_euler = (Vector((0,0,1)) - Vector(loc)).to_track_quat("-Z","Y").to_euler()
bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam
sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.view_settings.view_transform = "AgX"
sc.render.resolution_x, sc.render.resolution_y = 600, 760
ARMS = [o for o in bpy.data.objects if o.type == "ARMATURE"]
def pose():
    for a in ARMS:
        inv = a.matrix_world.inverted().to_3x3()
        for bn, ax, deg in (("LeftUpLeg", (1,0,0), -55), ("LeftLeg", (1,0,0), 75), ("RightUpLeg", (1,0,0), 15), ("RightLeg", (1,0,0), 55),
                            ("LeftArm", (0,1,0), 55), ("LeftForeArm", (0,0,1), -65), ("RightArm", (0,1,0), -40), ("RightForeArm", (0,0,1), 70)):
            pb = a.pose.bones.get(bn)
            if not pb: continue
            axis = (inv @ Vector(ax)).normalized(); h = pb.head.copy()
            pb.matrix = Matrix.Translation(h) @ Matrix.Rotation(math.radians(deg), 4, axis) @ Matrix.Translation(-h) @ pb.matrix
            bpy.context.view_layer.update()
CAM = {"front": ((1.9, -3.1, 1.45), (0, 0, 0.92), 42), "back": ((-1.5, 3.3, 1.5), (0, 0, 0.98), 42), "side": ((3.6, -0.15, 1.15), (0, 0, 0.95), 42),
       "helm": ((0.5, -0.85, 1.52), (0, -0.02, 1.40), 50), "bent": ((2.3, -2.6, 1.2), (0, 0, 0.85), 42)}
for s in SHOTS:
    if s == "bent": pose()
    p, t, lens = CAM[s]; cam.location = p; cam.data.lens = lens
    cam.rotation_euler = (Vector(t) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = f"/tmp/p6/{s}_{SK or 'base'}.png"; bpy.ops.render.render(write_still=True)
