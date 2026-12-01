# АК-74М for Cobalt Field, modelled from parts (her build). Blender: +Y forward (glTF -Z), +Z up, +X right; origin = grip top behind the trigger.
import bpy, bmesh, math, json
from mathutils import Vector, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name, col, metal, rough):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rough; return m
STEEL = mat("steel", (0.035, 0.035, 0.038), 0.9, 0.42)
STEEL2 = mat("steel_worn", (0.08, 0.078, 0.075), 0.95, 0.32)
PLUM = mat("plum_polymer", (0.11, 0.035, 0.03), 0.0, 0.58)
BLACK = mat("polymer_black", (0.018, 0.018, 0.02), 0.0, 0.62)
parts = {"body": [], "mag": []}
def fin(o, m, grp="body", bev=0.0015, seg=2):
    o.data.materials.append(m)
    if bev:
        md = o.modifiers.new("b", "BEVEL"); md.width = bev; md.segments = seg; md.limit_method = "ANGLE"
    parts[grp].append(o); return o
def box(name, c, s, m, grp="body", rot=(0, 0, 0), bev=0.0015):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=[math.radians(a) for a in rot]); o = bpy.context.object; o.name = name; o.scale = s
    bpy.ops.object.transform_apply(scale=True); return fin(o, m, grp, bev)
def cyl(name, c, r, l, m, axis="y", grp="body", seg=20, bev=0.0008, r2=None):
    rot = {"y": (math.radians(90), 0, 0), "x": (0, math.radians(90), 0), "z": (0, 0, 0)}[axis]
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=l, location=c, rotation=rot)
    else: bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r2, depth=l, location=c, rotation=rot)
    o = bpy.context.object; o.name = name; return fin(o, m, grp, bev)
def tube(name, c, ro, ri, l, m, axis="y", seg=20):
    o = cyl(name, c, ro, l, m, axis, seg=seg); h = cyl(name + "_h", c, ri, l * 1.1, m, axis, seg=seg, bev=0)
    md = o.modifiers.new("hole", "BOOLEAN"); md.object = h; md.operation = "DIFFERENCE"; bpy.context.view_layer.objects.active = o
    o.modifiers.move(len(o.modifiers) - 1, 0); bpy.ops.object.modifier_apply(modifier="hole"); parts["body"].remove(h); bpy.data.objects.remove(h); return o
# MK14 EBR (creator 2026-12-01: «чёрная правильно ... один в один», ref /cdn/value.0baa9428036c2a0f6e203472707a1312a287ab9d3a92b19d66cbde4a74cbb11e.png)
# M14 action in a black aluminium chassis, long quad rail, short scope, folded bipod, telescoping stock with cheek riser. origin = grip top, same frame as the СВД
ALU = mat("alu_black", (0.03, 0.03, 0.032), 0.75, 0.48)
RUB = mat("rubber", (0.012, 0.012, 0.012), 0.0, 0.92)
GLASS = mat("glass", (0.02, 0.05, 0.06), 0.3, 0.05)
# receiver / action
box("receiver", (0, 0.06, 0.03), (0.04, 0.28, 0.046), STEEL, bev=0.004)
box("bolt", (0.004, 0.02, 0.058), (0.03, 0.09, 0.016), STEEL2, bev=0.003)
box("op_rod", (0.026, 0.12, 0.04), (0.008, 0.2, 0.012), STEEL2, bev=0.002)
box("charge_knob", (0.036, 0.05, 0.047), (0.016, 0.014, 0.014), STEEL2, bev=0.003)
box("rear_sight", (0, -0.065, 0.065), (0.022, 0.018, 0.022), STEEL, bev=0.002)
# chassis around the action
box("chassis", (0, 0.07, 0.0), (0.054, 0.32, 0.05), ALU, bev=0.005)
for i in range(4): box("chassis_pocket", (0.028, -0.02 + i * 0.06, 0.0), (0.002, 0.04, 0.026), BLACK, bev=0)
for i in range(3): cyl("chassis_screw", (0.029, 0.0 + i * 0.09, 0.016), 0.004, 0.004, STEEL2, axis="x", seg=10)
box("rail_top_rx", (0, 0.06, 0.058), (0.022, 0.26, 0.012), ALU, bev=0.001)
for i in range(18): box("rail_tooth", (0, -0.06 + i * 0.0145, 0.066), (0.024, 0.007, 0.005), ALU, bev=0)
# trigger group, pistol grip
tube("trigger_guard", (0, 0.008, -0.035), 0.03, 0.025, 0.01, ALU, axis="x", seg=24)
box("trigger", (0, 0.012, -0.03), (0.006, 0.006, 0.028), STEEL2, rot=(14, 0, 0))
box("grip", (0, -0.052, -0.07), (0.033, 0.046, 0.11), RUB, rot=(-18, 0, 0), bev=0.014)
box("grip_back", (0, -0.073, -0.06), (0.03, 0.016, 0.08), RUB, rot=(-18, 0, 0), bev=0.007)
for i in range(5): box("grip_tex", (0.0165, -0.05 - i * 0.004, -0.04 - i * 0.012), (0.002, 0.02, 0.006), BLACK, rot=(-20, 0, 0), bev=0)
# quad rail handguard
box("handguard", (0, 0.42, 0.028), (0.058, 0.42, 0.058), ALU, bev=0.004)
for side in (-1, 1):
    for i in range(10): cyl("hg_slot", (side * 0.0295, 0.25 + i * 0.036, 0.042), 0.0055, 0.002, BLACK, axis="x", seg=14, bev=0); box("hg_slot_b", (side * 0.0295, 0.25 + i * 0.036, 0.042), (0.002, 0.012, 0.011), BLACK, bev=0)
    for i in range(8): box("hg_slot2", (side * 0.0295, 0.26 + i * 0.04, 0.015), (0.002, 0.026, 0.007), BLACK, bev=0)
    box("side_rail", (side * 0.033, 0.48, 0.028), (0.008, 0.28, 0.018), ALU, bev=0.001)
    for i in range(18): box("side_tooth", (side * 0.038, 0.35 + i * 0.0145, 0.028), (0.004, 0.007, 0.02), ALU, bev=0)
box("hg_top_rail", (0, 0.42, 0.063), (0.022, 0.42, 0.012), ALU, bev=0.001)
for i in range(28): box("hg_tooth", (0, 0.22 + i * 0.0145, 0.071), (0.024, 0.007, 0.005), ALU, bev=0)
box("hg_bottom_rail", (0, 0.5, -0.006), (0.022, 0.24, 0.012), ALU, bev=0.001)
box("rail_cover", (0, 0.34, -0.006), (0.024, 0.12, 0.012), RUB, bev=0.003)
# barrel, gas, front sight, muzzle
cyl("barrel", (0, 0.72, 0.035), 0.0095, 0.26, STEEL, seg=20)
cyl("gas_cyl", (0, 0.68, 0.012), 0.0065, 0.14, STEEL2, seg=14)
box("gas_lock", (0, 0.745, 0.024), (0.022, 0.018, 0.034), STEEL, bev=0.003)
box("front_sight_base", (0, 0.755, 0.054), (0.012, 0.016, 0.012), STEEL, bev=0.002)
box("front_sight_ear_l", (-0.007, 0.755, 0.068), (0.003, 0.012, 0.02), STEEL, bev=0.001)
box("front_sight_ear_r", (0.007, 0.755, 0.075), (0.003, 0.012, 0.034), STEEL, bev=0.001)
box("front_sight_post", (0, 0.755, 0.08), (0.003, 0.004, 0.03), STEEL, bev=0)
tube("muzzle", (0, 0.87, 0.035), 0.0135, 0.0065, 0.07, STEEL)
for i in range(4): box("muzzle_slot", (0, 0.85 + i * 0.012, 0.047), (0.018, 0.004, 0.006), BLACK, bev=0)
cyl("muzzle_ring", (0, 0.832, 0.035), 0.0145, 0.008, STEEL2, seg=20)
# folded bipod under the rail's front
box("bipod_clamp", (0, 0.57, -0.02), (0.03, 0.04, 0.02), ALU, bev=0.003)
for side in (-1, 1):
    cyl("bipod_leg", (side * 0.012, 0.62, -0.036), 0.0065, 0.13, ALU, seg=12)
    cyl("bipod_leg_in", (side * 0.012, 0.7, -0.036), 0.0048, 0.06, STEEL2, seg=12)
    cyl("bipod_foot", (side * 0.012, 0.735, -0.036), 0.009, 0.014, RUB, seg=12)
# short scope on rings
cyl("scope_tube", (0, 0.03, 0.098), 0.014, 0.16, BLACK, seg=28, bev=0.001)
cyl("scope_bell", (0, 0.125, 0.098), 0.014, 0.03, BLACK, seg=28, r2=0.019)
cyl("scope_obj", (0, 0.15, 0.098), 0.019, 0.022, BLACK, seg=28)
cyl("scope_lens_f", (0, 0.162, 0.098), 0.016, 0.002, GLASS, seg=28, bev=0)
cyl("scope_eye", (0, -0.065, 0.098), 0.014, 0.035, BLACK, seg=28, r2=0.022)
cyl("scope_ocular", (0, -0.1, 0.098), 0.024, 0.04, RUB, seg=28)
for i in range(8): cyl("ocular_grip", (0, -0.116 + i * 0.0045, 0.098), 0.0252, 0.0022, BLACK, seg=28, bev=0)
cyl("scope_lens_r", (0, -0.121, 0.098), 0.02, 0.002, GLASS, seg=28, bev=0)
cyl("turret_top", (0, 0.03, 0.122), 0.012, 0.02, BLACK, axis="z", seg=20)
for i in range(4): cyl("turret_knurl", (0, 0.03, 0.116 + i * 0.004), 0.0128, 0.002, STEEL2, axis="z", seg=20, bev=0)
cyl("turret_side", (0.024, 0.03, 0.098), 0.011, 0.02, BLACK, axis="x", seg=20)
cyl("turret_left", (-0.02, 0.03, 0.098), 0.009, 0.012, BLACK, axis="x", seg=16)
for y in (-0.02, 0.08):
    box("ring", (0, y, 0.098), (0.034, 0.014, 0.034), ALU, bev=0.003)
    box("ring_base", (0, y, 0.077), (0.026, 0.02, 0.024), ALU, bev=0.002)
    box("ring_bolt", (-0.02, y, 0.079), (0.008, 0.01, 0.01), STEEL2, bev=0.001)
# telescoping stock: buffer tube, adjustable body, cheek riser, butt pad
cyl("buffer_tube", (0, -0.17, 0.03), 0.016, 0.2, ALU, seg=20)
box("stock_collar", (0, -0.085, 0.022), (0.05, 0.03, 0.06), ALU, bev=0.005)
box("stock_top", (0, -0.27, 0.035), (0.04, 0.15, 0.026), ALU, bev=0.006)
box("stock_bottom", (0, -0.285, -0.075), (0.034, 0.1, 0.022), ALU, rot=(-8, 0, 0), bev=0.006)
box("stock_strut", (0, -0.215, -0.02), (0.03, 0.022, 0.1), ALU, rot=(-25, 0, 0), bev=0.005)
box("stock_rear", (0, -0.325, -0.02), (0.044, 0.02, 0.15), ALU, bev=0.006)
box("stock_lever", (0, -0.2, -0.0), (0.02, 0.04, 0.012), STEEL2, bev=0.002)
for side in (-1, 1): box("riser_post", (side * 0.009, -0.27, 0.054), (0.006, 0.02, 0.016), STEEL2, bev=0.001)
box("cheek_riser", (0, -0.27, 0.068), (0.036, 0.15, 0.016), RUB, bev=0.006)
box("cheek_nose", (0, -0.19, 0.066), (0.032, 0.022, 0.012), RUB, rot=(20, 0, 0), bev=0.005)
box("butt_pad", (0, -0.345, -0.02), (0.048, 0.026, 0.165), RUB, bev=0.011)
for i in range(5): box("pad_rib", (0, -0.359, -0.08 + i * 0.03), (0.046, 0.004, 0.006), BLACK, bev=0)
box("sling_qd", (0.024, -0.2, 0.0), (0.006, 0.014, 0.014), STEEL2, bev=0.002)
# 20-round 7.62 box magazine, a slight curve
box("mag_upper", (0, 0.1, -0.05), (0.028, 0.072, 0.07), STEEL2, grp="mag", rot=(-6, 0, 0), bev=0.003)
box("mag_lower", (0, 0.11, -0.115), (0.028, 0.074, 0.075), STEEL2, grp="mag", rot=(-14, 0, 0), bev=0.003)
for side in (-1, 1):
    box("mag_rib", (side * 0.0145, 0.1, -0.055), (0.002, 0.05, 0.05), STEEL, grp="mag", rot=(-6, 0, 0), bev=0.001)
    box("mag_rib2", (side * 0.0145, 0.112, -0.115), (0.002, 0.05, 0.05), STEEL, grp="mag", rot=(-14, 0, 0), bev=0.001)
box("mag_floor", (0, 0.12, -0.155), (0.032, 0.08, 0.01), STEEL, grp="mag", rot=(-14, 0, 0), bev=0.003)
def export(names, path):
    bpy.ops.object.select_all(action="DESELECT")
    for o in names: o.select_set(True)
    bpy.context.view_layer.objects.active = names[0]
    for o in names:
        bpy.context.view_layer.objects.active = o
        for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.ops.object.select_all(action="DESELECT")
    for o in names: o.select_set(True)
    bpy.context.view_layer.objects.active = names[0]; bpy.ops.object.join(); j = bpy.context.object
    bpy.context.scene.cursor.location = (0, 0, 0); bpy.ops.object.origin_set(type="ORIGIN_CURSOR")   # the origin stays the grip, not the first part
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35)) if hasattr(bpy.ops.object, "shade_smooth_by_angle") else bpy.ops.object.shade_smooth()
    tris = sum(len(p.vertices) - 2 for p in j.data.polygons)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format="GLB", export_yup=True, export_apply=True)
    return tris

tb = export(parts["body"], "/workspace/world/art/weapons/mk14/mk14.glb")
tm = export(parts["mag"], "/workspace/world/art/weapons/mk14/mk14_mag.glb")
print("TRIS", tb, tm)

# proof
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/workspace/world/art/weapons/mk14/mk14.glb"); bpy.ops.import_scene.gltf(filepath="/workspace/world/art/weapons/mk14/mk14_mag.glb")
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.render.resolution_x = 1600; sc.render.resolution_y = 700
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.32, 0.32, 0.33, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.9
for loc, e in [((0.6, 1.2, 1.5), 300), ((0.4, -1.2, 0.8), 150), ((-1.5, 0.3, 0.5), 120)]:
    bpy.ops.object.light_add(type="AREA", location=loc); L = bpy.context.object; L.data.energy = e; L.data.size = 1.5
    L.rotation_euler = (Vector((0, 0.25, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
bpy.ops.object.camera_add(location=(1.9, 0.27, 0.03)); cam = bpy.context.object; sc.camera = cam
cam.rotation_euler = (Vector((0, 0.27, 0.0)) - cam.location).to_track_quat("-Z", "Y").to_euler(); cam.data.lens = 50
import sys
sc.render.filepath = "/tmp/mk14_proof.png"; bpy.ops.render.render(write_still=True)
cam.location = (-1.9, 0.27, 0.03); cam.rotation_euler = (Vector((0, 0.27, 0.0)) - cam.location).to_track_quat("-Z", "Y").to_euler()
sc.render.filepath = "/tmp/mk14_proof_l.png"; bpy.ops.render.render(write_still=True)
