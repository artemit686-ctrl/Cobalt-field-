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
# АС «Вал» (her build): AK-pattern receiver, a fat integral suppressor over the whole barrel, skeleton folding stock, 20-round 9x39 mag
box("receiver", (0, 0.02, 0.025), (0.044, 0.25, 0.05), STEEL)
box("receiver_lower", (0, 0.03, -0.005), (0.04, 0.19, 0.016), STEEL)
box("front_trunnion", (0, 0.148, 0.028), (0.048, 0.026, 0.052), STEEL2)
box("dust_cover", (0, 0.01, 0.056), (0.042, 0.23, 0.014), STEEL, bev=0.004)
for i in range(6): box("cover_rib", (0, -0.06 + i * 0.012, 0.0635), (0.03, 0.0035, 0.0025), STEEL, bev=0.0008)
for side in (-1, 1):
    for y, z in ((0.142, 0.008), (0.155, 0.04), (-0.1, 0.01), (0.05, -0.006), (-0.02, -0.006)):
        cyl("rivet", (side * 0.0235, y, z), 0.0022, 0.003, STEEL2, axis="x", seg=10, bev=0.0004)
box("ejection_port", (0.0225, 0.055, 0.04), (0.002, 0.06, 0.016), mat("port", (0.005, 0.005, 0.005), 0.5, 0.6), bev=0)
cyl("charging_handle", (0.033, 0.1, 0.043), 0.0045, 0.02, STEEL2, axis="x", seg=12)
box("selector", (0.0245, 0.0, 0.03), (0.003, 0.1, 0.02), STEEL, rot=(-6, 0, 0))
box("side_rail", (-0.025, 0.02, 0.02), (0.006, 0.16, 0.026), STEEL, bev=0.001)
box("trigger", (0, 0.022, -0.02), (0.006, 0.006, 0.026), STEEL2, rot=(12, 0, 0))
box("guard_bottom", (0, 0.025, -0.045), (0.012, 0.085, 0.004), STEEL)
box("guard_front", (0, 0.066, -0.028), (0.012, 0.004, 0.034), STEEL)
box("grip", (0, -0.025, -0.06), (0.03, 0.036, 0.1), BLACK, rot=(-18, 0, 0), bev=0.006)
for i in range(6): box("grip_rib", (0, -0.006 - i * 0.0055, -0.03 - i * 0.015), (0.031, 0.004, 0.003), BLACK, rot=(-18, 0, 0), bev=0.001)
# the handguard: short black polymer, then the suppressor tube runs out past it, perforated jacket, end cap
box("handguard", (0, 0.2, 0.022), (0.05, 0.09, 0.05), BLACK, bev=0.008)
for i in range(5): box("hg_rib", (0, 0.165 + i * 0.017, -0.004), (0.046, 0.006, 0.004), BLACK, bev=0.0015)
cyl("suppressor", (0, 0.37, 0.03), 0.02, 0.32, STEEL, seg=28, bev=0.002)
for i in range(9):
    for a in range(8):
        ang = a * math.pi / 4
        cyl("vent", (math.cos(ang) * 0.0198, 0.27 + i * 0.022, 0.03 + math.sin(ang) * 0.0198), 0.0028, 0.004, mat("vent", (0.004, 0.004, 0.004), 0.3, 0.7), axis="x", seg=8, bev=0)
cyl("supp_cap", (0, 0.535, 0.03), 0.021, 0.014, STEEL2, seg=28, bev=0.002)
cyl("supp_bore", (0, 0.543, 0.03), 0.006, 0.004, mat("bore", (0.0, 0.0, 0.0), 0.0, 1.0), seg=12, bev=0)
cyl("supp_collar", (0, 0.248, 0.03), 0.0215, 0.012, STEEL2, seg=28, bev=0.002)
box("front_sight_block", (0, 0.5, 0.056), (0.016, 0.022, 0.02), STEEL2, bev=0.002)
box("front_sight_post", (0, 0.5, 0.072), (0.0025, 0.0025, 0.016), STEEL2, bev=0.0004)
for s in (-1, 1): box("sight_hood", (s * 0.009, 0.5, 0.07), (0.003, 0.012, 0.024), STEEL2, bev=0.0008)
box("rear_sight_base", (0, 0.16, 0.064), (0.028, 0.024, 0.016), STEEL2, bev=0.002)
box("rear_sight_leaf", (0, 0.185, 0.074), (0.02, 0.05, 0.004), STEEL, rot=(-2, 0, 0), bev=0.0008)
for s in (-1, 1): box("rear_notch_wall", (s * 0.006, 0.16, 0.083), (0.008, 0.004, 0.008), STEEL2, bev=0.0005)
# skeleton stock: steel tube frame folded out, the butt plate
box("stock_hinge", (0, -0.118, 0.022), (0.048, 0.014, 0.05), STEEL2)
cyl("stock_top", (0, -0.24, 0.045), 0.006, 0.24, STEEL, seg=12)
cyl("stock_bottom", (0, -0.24, -0.02), 0.006, 0.25, STEEL, seg=12, )
box("stock_brace", (0, -0.32, 0.012), (0.01, 0.01, 0.07), STEEL)
box("butt", (0, -0.37, 0.012), (0.034, 0.016, 0.12), STEEL2, bev=0.004)
box("butt_pad", (0, -0.382, 0.012), (0.036, 0.01, 0.124), BLACK, bev=0.004)
# the 20-round 9x39 magazine: straighter, deeper than the AK's, own file
def qb(a, c, b, n):
    return [((1-u)**2*a[0] + 2*(1-u)*u*c[0] + u*u*b[0], (1-u)**2*a[1] + 2*(1-u)*u*c[1] + u*u*b[1]) for u in [i/(n-1) for i in range(n)]]
front = qb((0.112, -0.004), (0.125, -0.07), (0.16, -0.15), 12); back = qb((0.058, -0.004), (0.068, -0.08), (0.098, -0.165), 12)
prof = front + back[::-1]
bm = bmesh.new(); vs = [bm.verts.new((-0.014, y, z)) for y, z in prof]; f = bm.faces.new(vs)
ext = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in ext["geom"] if isinstance(v, bmesh.types.BMVert)], vec=(0.028, 0, 0))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new("mag_body"); bm.to_mesh(me); o = bpy.data.objects.new("mag_body", me); bpy.context.collection.objects.link(o); fin(o, BLACK, "mag", bev=0.003)
for i in range(3): box("mag_rib", (0, 0.1 + i * 0.012, -0.05 - i * 0.03), (0.03, 0.05, 0.004), BLACK, grp="mag", rot=(-20, 0, 0), bev=0.0012)
box("mag_lips", (0, 0.085, 0.0), (0.02, 0.05, 0.008), STEEL2, grp="mag", bev=0.001)
box("mag_floor", (0, 0.13, -0.16), (0.032, 0.066, 0.008), BLACK, grp="mag", rot=(-22, 0, 0), bev=0.003)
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

tb = export(parts["body"], "/workspace/world/art/weapons/val/val.glb")
tm = export(parts["mag"], "/workspace/world/art/weapons/val/val_mag.glb")
print("TRIS", tb, tm)
