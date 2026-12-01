# МЕГАОРУЖИЕ: a studio shot of every gun in КОБРА and СТАЛЬНОЙ ФРОНТ (paint = scripts/lib/skins.js)
import bpy, json, sys, os, math
from mathutils import Vector
D = "/workspace/mega"; OUT = "/tmp/mega"
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
models = json.load(open(f"{D}/models.json")); slots = json.load(open(f"{D}/slots.json"))
only = argv[0].split(",") if argv else list(models)
import re
METAL = re.compile(r"^(M4_D|steel|steel_worn|steel_blued|steel_tenifer|Barrely-Dark|DarkPlastic(\.\d+)?|DarkerPlastic|case_steel|cut_steel|blued)$")
POLY = re.compile(r"^(polymer.*|plum_polymer|Wood|walnut.*|bakelite.*|paint_white|paint_red)$")
V = {"cobra": dict(tex=f"{D}/cobra.png", tint=(0.86, 0.80, 0.66), met=0.7, rough=0.32, poly=(0.02, 0.018, 0.014), rim=(1.0, 0.72, 0.25)),
     "steel": dict(tex=f"{D}/steel.png", tint=(0.74, 0.79, 0.9), met=0.85, rough=0.38, poly=(0.016, 0.022, 0.04), rim=(0.45, 0.62, 1.0))}
def mat(name, v, metal):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    if metal:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(v["tex"], check_existing=True)
        mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs[0].default_value = 1
        nt.links.new(t.outputs[0], mix.inputs[6]); mix.inputs[7].default_value = (*v["tint"], 1); nt.links.new(mix.outputs[2], b.inputs["Base Color"])
        b.inputs["Metallic"].default_value = v["met"]; b.inputs["Roughness"].default_value = v["rough"]
    else:
        b.inputs["Base Color"].default_value = (*v["poly"], 1); b.inputs["Roughness"].default_value = 0.5
    return m
for w in only:
  for vn, v in V.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.cycles.device = "CPU"
    sc.render.resolution_x, sc.render.resolution_y = 768, 384; sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
    bpy.ops.import_scene.gltf(filepath=f"{D}/{w}.glb")
    objs = [o for o in sc.objects if o.type == "MESH"]
    want = set(slots.get(w, []))
    for o in objs:
        for s in o.material_slots:
            if s.material and s.material.name.split(".0")[0] in want | {s.material.name}:
                n = s.material.name
                if n in want: s.material = mat(n + vn, v, bool(METAL.match(n)) or w == "m4" or not POLY.match(n))
    lo = Vector((1e9,) * 3); hi = Vector((-1e9,) * 3)
    for o in objs:
        for c in o.bound_box:
            p = o.matrix_world @ Vector(c); lo = Vector(map(min, lo, p)); hi = Vector(map(max, hi, p))
    ctr = (lo + hi) / 2; size = hi - lo; L = max(size)
    # the long axis lies horizontal: the camera looks across it from the side the gun's right face shows
    axis = 0 if size[0] > size[1] else 1   # the barrel lies in the ground plane; Z is up
    side = Vector((1, 0, 0)) if axis == 1 else Vector((0, -1, 0)); L = max(size[axis], size[2] * 2.2)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = "ORTHO"; cam.data.ortho_scale = L * 1.15
    cam.location = ctr + side * (L * 2) + Vector((0, 0, L * 0.25))
    cam.rotation_euler = (ctr - cam.location).to_track_quat("-Z", "Y").to_euler()
    def light(kind, loc, e, col, sz=1):
        l = bpy.data.objects.new(kind, bpy.data.lights.new(kind, "AREA")); l.data.energy = e; l.data.color = col; l.data.size = sz * L
        l.location = loc; l.rotation_euler = (ctr - loc).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(l)
    light("key", ctr + side * L * 1.6 + Vector((0, 0, L * 1.4)) + side.cross(Vector((0, 0, 1))) * L, 260 * L * L, (1, 0.96, 0.9), 0.8)
    light("fill", ctr + side * L * 1.6 - side.cross(Vector((0, 0, 1))) * L * 1.2, 70 * L * L, (0.8, 0.85, 1), 1.2)
    light("rim", ctr - side * L * 1.2 + Vector((0, 0, L * 0.9)), 320 * L * L, v["rim"], 0.6)
    light("top", ctr + Vector((0, 0, L * 1.6)), 90 * L * L, (1, 1, 1), 1.5)
    wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes["Background"].inputs[0].default_value = (0.012, 0.012, 0.014, 1); wd.node_tree.nodes["Background"].inputs[1].default_value = 0.15
    # a dark backdrop that falls off toward the edges
    bpy.ops.mesh.primitive_plane_add(size=L * 8, location=ctr - side * L * 0.8); bd = sc.objects[-1] if False else bpy.context.active_object
    bd.rotation_euler = side.to_track_quat("Z", "Y").to_euler()
    bm = bpy.data.materials.new("bd"); bm.use_nodes = True; bm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.008, 0.008, 0.01, 1); bm.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.9; bd.data.materials.append(bm)
    sc.render.filepath = f"{OUT}/{w}-{vn}.png"; bpy.ops.render.render(write_still=True)
