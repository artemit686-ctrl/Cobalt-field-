# art/icons3d/build.py: CONFLICT ZONE 3D inventory icons from the game's own models (creator 2026-12-05:
# «всем иконкам в конфликт зоне сделай 3д объемные…», «брони будут в А позе, без персонажа»).
# blender -b --factory-startup --python-exit-code 1 --python art/icons3d/build.py [-- only1 only2]
# src: /workspace/icons3d/src/<kind>-<id>.glb (spawn fetch), out: /workspace/icons3d/out/<kind>-<id>.png|.webp
import bpy, glob, os, sys, math, subprocess
from mathutils import Vector, Matrix
SRC, OUT = "/workspace/icons3d/src", "/workspace/icons3d/out"; os.makedirs(OUT, exist_ok=True)
ONLY = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
RES, FILL = 768, 0.85
# view direction (object → camera), world Z up. Guns: muzzle +Y → camera on +X puts it right. Gear front is -Y.
def vdir(kind):
    if kind == "gun": yaw, el = math.radians(-20), math.radians(14); return Vector((math.cos(yaw)*math.cos(el), math.sin(yaw)*math.cos(el), math.sin(el)))
    if kind == "helmet": return Vector((0.62, -1.0, 0.55)).normalized()
    if kind == "bag": return Vector((0.28, 1.0, 0.28)).normalized()
    return Vector((0.5, -1.0, 0.22)).normalized()   # armor: 3/4 front

def a_pose(arm, deg=55):
    mw = arm.matrix_world
    for name in ("LeftArm", "RightArm"):
        pb = arm.pose.bones.get(name)
        if not pb: continue
        h = mw @ pb.head; t = mw @ pb.tail
        side = 1 if h.x > 0 else -1   # which side of the body, not the bone's axis (block rig bones point along Z)
        R = Matrix.Translation(h) @ Matrix.Rotation(math.radians(deg * side), 4, "Y") @ Matrix.Translation(-h)
        pb.matrix = mw.inverted() @ R @ mw @ pb.matrix
        bpy.context.view_layer.update()

def render(path):
    kind, ident = os.path.basename(path)[:-4].split("-", 1)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    sc = bpy.context.scene
    for o in sc.objects:
        if o.type == "ARMATURE":
            o.data.pose_position = "POSE"
            if kind == "armor": a_pose(o)
    if kind == "bag":   # the harness's chest side wraps a body that isn't there: off for the icon, the pack and its shoulder straps stay
        for o in sc.objects:
            if o.type == "MESH" and max((o.matrix_world @ v.co).y for v in o.data.vertices) < 0.05: o.hide_render = True
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in sc.objects:
        if o.type != "MESH" or o.hide_render: continue
        e = o.evaluated_get(dg); m = o.matrix_world
        pts += [m @ v.co for v in e.data.vertices]
    d = vdir(kind); up0 = Vector((0, 0, 1))
    right = d.cross(up0).normalized() * -1   # camera right = forward × up, forward = -d
    right = (-d).cross(up0).normalized(); up = right.cross(-d).normalized()
    xs = [p.dot(right) for p in pts]; ys = [p.dot(up) for p in pts]; zs = [p.dot(d) for p in pts]
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    w, h = max(xs) - min(xs), max(ys) - min(ys)
    size = max(w, h) / FILL
    c = right * cx + up * cy + d * ((min(zs) + max(zs)) / 2)
    depth = max(zs) - min(zs)
    cam_d = cam = bpy.data.cameras.new("cam"); cam.type = "ORTHO"; cam.ortho_scale = size; cam.clip_end = 100
    co = bpy.data.objects.new("cam", cam); sc.collection.objects.link(co)
    co.location = c + d * (depth + size * 2)
    co.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler(); sc.camera = co
    L = size * 3
    def light(name, pos, color, energy, rad):
        ld = bpy.data.lights.new(name, "AREA"); ld.color = color; ld.energy = energy; ld.size = rad
        lo = bpy.data.objects.new(name, ld); sc.collection.objects.link(lo); lo.location = pos
        lo.rotation_euler = (c - pos).to_track_quat("-Z", "Y").to_euler()
    E = (size / 0.3) ** 2   # energy scales with the distance², sized off the object
    light("key", c + (-right * 1.0 + up * 1.1 + d * 0.9).normalized() * L, (1.0, 0.86, 0.68), 22 * E, size * 1.2)
    light("rim", c + (right * 0.9 + up * 0.5 - d * 1.0).normalized() * L, (0.62, 0.78, 1.0), 34 * E, size * 0.8)
    light("fill", c + (right * 1.0 - up * 0.2 + d * 0.8).normalized() * L, (0.9, 0.92, 1.0), 7 * E, size * 2.5)
    light("top", c + (up * 1.0 + d * 0.2).normalized() * L, (1.0, 0.97, 0.92), 6 * E, size * 2)
    wo = bpy.data.worlds.new("w"); sc.world = wo; wo.use_nodes = True
    wo.node_tree.nodes["Background"].inputs[0].default_value = (0.11, 0.105, 0.1, 1); wo.node_tree.nodes["Background"].inputs[1].default_value = 1.0
    sc.render.engine = "CYCLES"; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.cycles.device = "CPU"
    sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = RES
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"
    vs = sc.view_settings
    for vt, look in (("AgX", "AgX - Medium High Contrast"), ("Filmic", "Medium High Contrast")):
        try: vs.view_transform = vt; vs.look = look; break
        except Exception: pass
    vs.exposure = 0.3 if kind == "gun" else 0.1
    sc.render.filepath = f"{OUT}/raw-{kind}-{ident}.png"
    bpy.ops.render.render(write_still=True)
    print("ICON", kind, ident, round(w, 3), round(h, 3))

for f in sorted(glob.glob(f"{SRC}/*.glb")):
    if ONLY and os.path.basename(f)[:-4] not in ONLY: continue
    render(f)
subprocess.run(["python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "post.py")], check=True)
