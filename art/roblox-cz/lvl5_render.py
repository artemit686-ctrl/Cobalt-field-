import bpy, sys, math
from mathutils import Vector, Matrix
D = "/workspace/art/roblox-cz/"; L = D + "lvl5/"
args = sys.argv[sys.argv.index("--")+1:] + [""]; VIEW, SK = args[0], args[1]; BEND = VIEW == "bend"
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
ANG = {"front": 35, "back": 215, "side": 90, "helm": 35, "bend": 30}
def load(path, off, ang):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path)
    for o in set(bpy.data.objects) - before:
        if o.parent is None: o.matrix_world = Matrix.Translation(off) @ Matrix.Rotation(math.radians(ang), 4, "Z") @ o.matrix_world
        if o.type == "ARMATURE" and BEND: arms.append(o)
arms = []
ANG.update(helmb=215)
off = Vector((0, 0, 0)); a = ANG[VIEW]
load(D + "cz-body.glb", off, a)
for g in ("a5h", "a5v", "a5b"): load(L + (f"cz-{g}-{SK}.glb" if SK else f"cz-{g}.glb"), off, a)
bpy.context.view_layer.update()
for ar in arms:
    pb = ar.pose.bones
    for n, ax, d in (("LeftUpLeg", "X", 60), ("LeftLeg", "X", -60), ("RightForeArm", "Z", 60), ("LeftForeArm", "Z", -60), ("RightUpLeg", "X", -30), ("Spine", "X", 15)):
        if n in pb: pb[n].rotation_mode = "XYZ"; setattr(pb[n].rotation_euler, "xyz"["XYZ".index(ax)], math.radians(d))
bpy.ops.mesh.primitive_plane_add(size=60); fl = bpy.context.object
wm = bpy.data.materials.new("w"); wm.use_nodes = True; wm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (1,1,1,1); fl.data.materials.append(wm)
w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[1].default_value = 0.75
for loc, e in (((-3,-5,4),500),((3.5,-4,3),260),((0,4,4),250)):
    bpy.ops.object.light_add(type="AREA", location=loc); l = bpy.context.object; l.data.energy = e; l.data.size = 4
    l.rotation_euler = (Vector((0,0,1)) - Vector(loc)).to_track_quat("-Z","Y").to_euler()
if VIEW.startswith("helm"): loc, tgt, lens = (0, -1.6, 1.5), (0, 0, 1.36), 60
else: loc, tgt, lens = (0, -4.6, 1.1), (0, 0, 0.9), 50
bpy.ops.object.camera_add(location=loc); cam = bpy.context.object
cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); cam.data.lens = lens; sc.camera = cam
sc.render.engine = "CYCLES"; sc.cycles.samples = 16; sc.view_settings.view_transform = "AgX"
sc.render.resolution_x, sc.render.resolution_y = 900, 800; sc.render.filepath = L + f"proof_{VIEW}{SK}.png"
bpy.ops.render.render(write_still=True)
