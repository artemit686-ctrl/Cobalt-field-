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
# receiver: stamped sheet box, rivets, the trunnion lumps, dust cover with ribs
box("receiver", (0, 0.02, 0.025), (0.046, 0.27, 0.05), STEEL)
box("receiver_lower", (0, 0.03, -0.005), (0.04, 0.2, 0.016), STEEL)
box("front_trunnion", (0, 0.158, 0.028), (0.05, 0.028, 0.052), STEEL2)
box("rear_trunnion", (0, -0.112, 0.022), (0.05, 0.022, 0.05), STEEL2)
for side in (-1, 1):
    for y, z in ((0.152, 0.008), (0.165, 0.008), (0.152, 0.04), (0.165, 0.04), (-0.113, 0.01), (-0.105, 0.035), (0.05, -0.006), (-0.02, -0.006), (0.1, -0.006)):
        cyl("rivet", (side * 0.0245, y, z), 0.0022, 0.003, STEEL2, axis="x", seg=10, bev=0.0004)
box("dust_cover", (0, 0.015, 0.056), (0.044, 0.25, 0.014), STEEL, bev=0.004)
for i in range(7): box("cover_rib", (0, -0.07 + i * 0.012, 0.0635), (0.03, 0.0035, 0.0025), STEEL, bev=0.0008)
box("cover_latch", (0, -0.115, 0.058), (0.012, 0.012, 0.012), STEEL2)
# ejection port, charging handle, selector lever, side optics rail
box("ejection_port", (0.0235, 0.06, 0.04), (0.002, 0.07, 0.016), mat("port", (0.005, 0.005, 0.005), 0.5, 0.6), bev=0)
box("bolt_carrier", (0.0245, 0.055, 0.039), (0.002, 0.05, 0.01), STEEL2, bev=0.0005)
cyl("charging_handle", (0.034, 0.112, 0.043), 0.0045, 0.022, STEEL2, axis="x", seg=12)
box("charging_rod", (0.026, 0.12, 0.043), (0.006, 0.02, 0.008), STEEL2)
box("selector", (0.0255, 0.0, 0.03), (0.003, 0.11, 0.022), STEEL, rot=(-6, 0, 0))
box("selector_tab", (0.028, -0.06, 0.015), (0.008, 0.012, 0.01), STEEL)
for i in range(3): box("selector_notch", (0.026, 0.03 + i * 0.012, 0.012), (0.002, 0.004, 0.006), STEEL2, bev=0)
box("side_rail", (-0.026, 0.02, 0.02), (0.006, 0.17, 0.026), STEEL, bev=0.001)
for i in range(6): box("rail_slot", (-0.0295, -0.04 + i * 0.024, 0.02), (0.002, 0.006, 0.016), STEEL2, bev=0)
# trigger, its guard, pistol grip (plum, slanted, ribbed)
box("trigger", (0, 0.022, -0.02), (0.006, 0.006, 0.026), STEEL2, rot=(12, 0, 0))
box("guard_bottom", (0, 0.025, -0.045), (0.012, 0.085, 0.004), STEEL)
box("guard_front", (0, 0.066, -0.028), (0.012, 0.004, 0.034), STEEL)
box("mag_release", (0, 0.07, -0.032), (0.014, 0.012, 0.018), STEEL2)
box("grip", (0, -0.025, -0.06), (0.03, 0.036, 0.1), PLUM, rot=(-18, 0, 0), bev=0.006)
for i in range(6): box("grip_rib", (0, -0.006 - i * 0.0055, -0.03 - i * 0.015), (0.031, 0.004, 0.003), PLUM, rot=(-18, 0, 0), bev=0.001)
box("grip_cap", (0, -0.042, -0.11), (0.032, 0.04, 0.006), PLUM, rot=(-18, 0, 0), bev=0.003)
# barrel, handguards (plum, ribbed lower, vented upper), gas tube and block, front sight, the 74 brake
cyl("barrel", (0, 0.37, 0.03), 0.0095, 0.42, STEEL, seg=24)
box("lower_handguard", (0, 0.255, 0.02), (0.056, 0.16, 0.045), PLUM, bev=0.008)
for i in range(8): box("hg_rib", (0, 0.19 + i * 0.018, -0.0025), (0.05, 0.006, 0.004), PLUM, bev=0.0015)
box("hg_retainer", (0, 0.338, 0.022), (0.05, 0.01, 0.05), STEEL)
box("hg_ferrule", (0, 0.176, 0.022), (0.052, 0.008, 0.05), STEEL2)
box("upper_handguard", (0, 0.25, 0.068), (0.04, 0.14, 0.028), PLUM, bev=0.01)
for i in range(4): box("hg_vent", (0, 0.205 + i * 0.03, 0.0825), (0.022, 0.008, 0.002), BLACK, bev=0)
cyl("gas_tube", (0, 0.36, 0.063), 0.011, 0.06, STEEL, seg=18)
box("gas_block", (0, 0.4, 0.045), (0.028, 0.03, 0.044), STEEL2, bev=0.003)
box("bayonet_lug", (0, 0.405, 0.012), (0.012, 0.02, 0.012), STEEL2)
cyl("cleaning_rod", (0, 0.4, 0.008), 0.003, 0.3, STEEL2, seg=10)
box("front_sight_block", (0, 0.535, 0.045), (0.024, 0.024, 0.034), STEEL2, bev=0.003)
box("front_sight_post", (0, 0.535, 0.077), (0.0025, 0.0025, 0.022), STEEL2, bev=0.0004)
for s in (-1, 1): box("sight_hood", (s * 0.011, 0.535, 0.074), (0.003, 0.012, 0.03), STEEL2, bev=0.0008)
tube("muzzle_brake", (0, 0.6, 0.03), 0.0135, 0.0055, 0.08, STEEL, seg=24)
for s in (-1, 1): box("brake_port", (s * 0.012, 0.6, 0.03), (0.006, 0.012, 0.008), BLACK, bev=0)
box("brake_slot_top", (0, 0.585, 0.042), (0.008, 0.02, 0.004), BLACK, bev=0)
# rear sight: base, tangent leaf, notch
box("rear_sight_base", (0, 0.172, 0.064), (0.03, 0.026, 0.016), STEEL2, bev=0.002)
box("rear_sight_leaf", (0, 0.2, 0.074), (0.022, 0.06, 0.004), STEEL, rot=(-2, 0, 0), bev=0.0008)
box("rear_sight_slider", (0, 0.205, 0.078), (0.026, 0.01, 0.007), STEEL2, bev=0.001)
for s in (-1, 1): box("rear_notch_wall", (s * 0.006, 0.172, 0.083), (0.008, 0.004, 0.008), STEEL2, bev=0.0005)
# the folding skeleton stock (plum polymer): two struts, the butt, its rubber pad, the hinge
box("stock_hinge", (0, -0.128, 0.022), (0.05, 0.014, 0.05), STEEL2)
box("stock_top", (0, -0.26, 0.047), (0.03, 0.26, 0.012), PLUM, rot=(-2, 0, 0), bev=0.004)
box("stock_bottom", (0, -0.26, -0.03), (0.03, 0.27, 0.012), PLUM, rot=(14, 0, 0), bev=0.004)
box("butt", (0, -0.395, -0.005), (0.036, 0.022, 0.14), PLUM, bev=0.006)
box("butt_pad", (0, -0.41, -0.005), (0.038, 0.01, 0.145), BLACK, bev=0.004)
for i in range(5): box("pad_rib", (0, -0.416, -0.06 + i * 0.027), (0.036, 0.003, 0.004), BLACK, bev=0.0008)
cyl("sling_swivel", (0, -0.38, -0.075), 0.008, 0.004, STEEL2, axis="x", seg=12)
# the magazine: curved 30-rounder in plum polymer, one swept slab (front and back edges two arcs), ribs, steel lips, its own file, same origin
def qb(a, c, b, n):
    return [((1-u)**2*a[0] + 2*(1-u)*u*c[0] + u*u*b[0], (1-u)**2*a[1] + 2*(1-u)*u*c[1] + u*u*b[1]) for u in [i/(n-1) for i in range(n)]]
front = qb((0.118, -0.004), (0.15, -0.09), (0.232, -0.185), 14); back = qb((0.058, -0.004), (0.078, -0.1), (0.162, -0.205), 14)
prof = front + back[::-1]
bm = bmesh.new(); vs = [bm.verts.new((-0.013, y, z)) for y, z in prof]; f = bm.faces.new(vs)
ext = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in ext["geom"] if isinstance(v, bmesh.types.BMVert)], vec=(0.026, 0, 0))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new("mag_body"); bm.to_mesh(me); o = bpy.data.objects.new("mag_body", me); bpy.context.collection.objects.link(o); fin(o, PLUM, "mag", bev=0.003)
for i in range(4):
    u = 0.25 + i * 0.17; (fy, fz), (by, bz) = qb((0.118, -0.004), (0.15, -0.09), (0.232, -0.185), 101)[int(u*100)], qb((0.058, -0.004), (0.078, -0.1), (0.162, -0.205), 101)[int(u*100)]
    ang = math.degrees(math.atan2(fz - bz, fy - by))
    box("mag_rib", (0, (fy + by) / 2, (fz + bz) / 2), (0.028, math.hypot(fy - by, fz - bz) * 0.92, 0.004), PLUM, grp="mag", rot=(ang, 0, 0), bev=0.0012)
box("mag_lips", (0, 0.088, 0.0), (0.02, 0.055, 0.008), STEEL2, grp="mag", bev=0.001)
cyl("mag_round", (0, 0.09, 0.006), 0.0028, 0.04, mat("brass", (0.55, 0.38, 0.12), 1.0, 0.3), grp="mag", seg=12)
box("mag_floor", (0, 0.198, -0.198), (0.03, 0.078, 0.008), PLUM, grp="mag", rot=(-28, 0, 0), bev=0.003)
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
tb = export(parts["body"], "/workspace/world/art/weapons/ak74/ak74.glb")
tm = export(parts["mag"], "/workspace/world/art/weapons/ak74/ak74_mag.glb")
g = lambda x, y, z: [x, z, -y]   # Blender → glTF frame
json.dump({ "id": "ak74", "name": "АК-74М", "kind": "rifle", "rearSight": g(0, 0.172, 0.087), "frontSight": g(0, 0.535, 0.088), "muzzle": g(0, 0.64, 0.03), "support": g(0, 0.25, -0.01), "magOffset": g(0, 0.13, -0.1), "length": 1.05, "tris": tb, "magTris": tm }, open("/workspace/world/art/weapons/ak74/info.json", "w"), ensure_ascii=False)
print("TRIS", tb, tm)
