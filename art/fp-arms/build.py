# The creator's FPS arms, split into a left and a right arm for the viewmodel: elbows bent so the forearm runs
# forward (the upper arm drops below the screen), fingers curled to hold a grip, each arm's origin at its wrist,
# fingers toward the engine's front (-Z). Static meshes: the game moves each arm whole.
import bpy, math
from mathutils import Vector, Quaternion, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/workspace/arms/arms.glb")
if "Icosphere" in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects["Icosphere"], do_unlink=True)
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
AW = arm.matrix_world.to_3x3().normalized()
def turn(name, world_axis, deg):
    pb = arm.pose.bones[name]; b = pb.bone
    ax = (b.matrix_local.to_3x3().inverted() @ (AW.inverted() @ Vector(world_axis))).normalized()
    pb.rotation_mode = "QUATERNION"; pb.rotation_quaternion = Quaternion(ax, math.radians(deg)) @ pb.rotation_quaternion
def find(prefix): return next(b.name for b in arm.data.bones if b.name.startswith(prefix + "_"))
SIDES = {  # elbow, wrist, hand, finger chains, thumb chain, curl sign (toward the palm, which faces the body)
  "L": dict(elbow="joint2", wrist="joint3", hand="joint4", fingers=[["joint5","joint18","joint19"],["joint6","joint7","joint8"],["joint10","joint11","joint12"],["joint14","joint15","joint16"]], thumb=["joint21","joint22"], sign=-1),
  "R": dict(elbow="joint25", wrist="joint26", hand="joint27", fingers=[["joint28","joint29","joint30"],["joint32","joint33","joint34"],["joint36","joint37","joint38"],["joint40","joint41","joint42"]], thumb=["joint44","joint45"], sign=1),
}
for k, S in SIDES.items():
    for chain in S["fingers"]:
        for j, n in enumerate(chain): turn(find(n), (0, 1, 0), S["sign"] * (45 if j == 0 else 60))
    for n in S["thumb"]: turn(find(n), (0, 0, 1), S["sign"] * 40)   # the thumb swings round toward the palm, wrapping the grip
bpy.context.view_layer.update()
def head(n): return arm.matrix_world @ arm.pose.bones[find(n)].head
dg = bpy.context.evaluated_depsgraph_get()
meshes = [o for o in bpy.data.objects if o.type == "MESH"]
out = {}
for m in meshes:
    # the upper arm stays out of the viewmodel: drop what rides the shoulder bone more than the forearm
    up = {g.index for g in m.vertex_groups if g.name.startswith(("joint_00", "joint24_"))}
    drop = {v.index for v in m.data.vertices if sum(g.weight for g in v.groups if g.group in up) > 0.5}
    ev = m.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev, depsgraph=dg)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in drop if i < len(bm.verts)], context="VERTS"); bm.to_mesh(me); bm.free()
    me.transform(m.matrix_world)
    cx = sum(v.co.x for v in me.vertices) / len(me.vertices)
    side = "L" if cx < 0 else "R"
    w = head(SIDES[side]["wrist"]); h = head(SIDES[side]["hand"])
    me.transform(Matrix.Translation(-w))
    d = (h - w).normalized()   # wrist → hand, turned onto Blender +Y (the engine's front)
    me.transform(d.rotation_difference(Vector((0, 1, 0))).to_matrix().to_4x4())
    o = bpy.data.objects.new("arm_" + side, me); out[side] = o
    print("ARM", side, "verts", len(me.vertices), "dir", tuple(round(c, 2) for c in d))
for o in list(bpy.data.objects):
    if not o.name.startswith("arm_"): bpy.data.objects.remove(o, do_unlink=True)
for side, o in out.items():
    bpy.context.scene.collection.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    zs = [v.co for v in o.data.vertices]
    print("BOUNDS", side, [round(min(p[i] for p in zs), 3) for i in range(3)], [round(max(p[i] for p in zs), 3) for i in range(3)])
    bpy.ops.export_scene.gltf(filepath=f"/workspace/arms/arm_{side}.glb", use_selection=True)
# proof
scene = bpy.context.scene; scene.render.engine = "CYCLES"; scene.cycles.samples = 8; scene.render.resolution_x = 700; scene.render.resolution_y = 500
for side, o in out.items(): o.location.x = -0.25 if side == "L" else 0.25
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); scene.collection.objects.link(cam); scene.camera = cam
cam.location = (0, -0.9, 0.35); cam.rotation_euler = (math.radians(70), 0, 0)
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); sun.rotation_euler = (0.6, 0.2, 0); scene.collection.objects.link(sun)
scene.render.filepath = "/tmp/arms_proof.png"; bpy.ops.render.render(write_still=True)
