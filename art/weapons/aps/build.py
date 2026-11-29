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
# АПС Стечкин (her build): long slide, exposed hammer, tangent rear sight, bakelite grips, 20-round mag. origin = grip top
box("frame", (0, 0.04, 0.0), (0.03, 0.17, 0.022), STEEL)
box("slide", (0, 0.055, 0.026), (0.03, 0.225, 0.032), STEEL, bev=0.003)
for i in range(9): box("serration", (0, -0.035 + i * 0.006, 0.026), (0.032, 0.0025, 0.026), STEEL2, bev=0)
cyl("barrel_tip", (0, 0.168, 0.026), 0.0065, 0.008, STEEL2, seg=16)
cyl("bore", (0, 0.172, 0.026), 0.0045, 0.004, mat("bore", (0, 0, 0), 0, 1), seg=12, bev=0)
box("front_sight", (0, 0.158, 0.045), (0.004, 0.008, 0.008), STEEL2, bev=0.0005)
box("rear_sight", (0, -0.045, 0.046), (0.022, 0.016, 0.01), STEEL2, bev=0.001)
box("hammer", (0, -0.062, 0.03), (0.01, 0.01, 0.018), STEEL2, rot=(-20, 0, 0))
box("selector", (0.0165, -0.03, 0.012), (0.003, 0.02, 0.01), STEEL2)
box("trigger", (0, 0.03, -0.022), (0.006, 0.005, 0.02), STEEL2, rot=(12, 0, 0))
box("guard", (0, 0.035, -0.036), (0.01, 0.06, 0.004), STEEL)
box("guard_front", (0, 0.064, -0.024), (0.01, 0.004, 0.026), STEEL)
box("grip", (0, -0.03, -0.065), (0.034, 0.045, 0.12), mat("bakelite", (0.12, 0.05, 0.03), 0, 0.5), rot=(-12, 0, 0), bev=0.005)
for i in range(7): box("grip_check", (0, -0.03, -0.025 - i * 0.012), (0.036, 0.036, 0.002), mat("bakelite_check", (0.09, 0.035, 0.02), 0, 0.6), rot=(-12, 0, 0), bev=0)
box("lanyard", (0, -0.05, -0.128), (0.012, 0.01, 0.01), STEEL2)
box("mag_body", (0, -0.026, -0.07), (0.022, 0.034, 0.13), STEEL2, grp="mag", rot=(-12, 0, 0), bev=0.002)
box("mag_base", (0, -0.04, -0.137), (0.028, 0.044, 0.008), STEEL, grp="mag", rot=(-12, 0, 0), bev=0.002)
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

tb = export(parts["body"], "/workspace/world/art/weapons/aps/aps.glb")
tm = export(parts["mag"], "/workspace/world/art/weapons/aps/aps_mag.glb")
print("TRIS", tb, tm)
