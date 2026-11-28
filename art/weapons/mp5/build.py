# ПП MP5 for Cobalt Field (her build). Shared helpers: art/weapons/lib_head.py (the AK's parts kit). Origin = grip top behind the trigger.
exec(open("/workspace/world/art/weapons/lib_head.py").read())
def qb(a, c, b, n):
    return [((1-u)**2*a[0] + 2*(1-u)*u*c[0] + u*u*b[0], (1-u)**2*a[1] + 2*(1-u)*u*c[1] + u*u*b[1]) for u in [i/(n-1) for i in range(n)]]
# receiver: a pressed tube, flats on the sides, welded seams, the cocking tube above
cyl("receiver_tube", (0, 0.06, 0.028), 0.024, 0.3, STEEL, seg=28)
box("receiver_flat", (0, 0.06, 0.012), (0.044, 0.29, 0.028), STEEL, bev=0.003)
for s in (-1, 1): box("seam", (s * 0.022, 0.06, 0.003), (0.0016, 0.29, 0.002), STEEL2, bev=0)
cyl("cocking_tube", (0, 0.26, 0.055), 0.011, 0.2, STEEL, seg=18)
cyl("cocking_handle", (-0.02, 0.28, 0.058), 0.004, 0.035, STEEL2, axis="x", seg=10)
box("cocking_slot", (-0.0105, 0.25, 0.055), (0.002, 0.07, 0.006), BLACK, bev=0)
box("ejection_port", (0.0235, 0.07, 0.034), (0.002, 0.055, 0.018), BLACK, bev=0)
box("magwell", (0, 0.115, -0.012), (0.032, 0.05, 0.04), STEEL, bev=0.003)
box("mag_catch", (0, 0.088, -0.02), (0.034, 0.006, 0.01), STEEL2)
# the drum rear sight, the hooded front sight
cyl("rear_drum", (0, -0.03, 0.068), 0.014, 0.024, STEEL2, axis="x", seg=16)
box("rear_base", (0, -0.03, 0.053), (0.03, 0.03, 0.012), STEEL, bev=0.002)
cyl("rear_aperture", (0, -0.03, 0.082), 0.0045, 0.006, BLACK, seg=12)
box("front_base", (0, 0.335, 0.058), (0.02, 0.02, 0.016), STEEL, bev=0.002)
tube("front_hood", (0, 0.335, 0.076), 0.012, 0.009, 0.014, STEEL2, seg=20)
box("front_post", (0, 0.335, 0.072), (0.002, 0.002, 0.014), STEEL2, bev=0.0003)
# barrel, 3-lug muzzle, slim ribbed handguard
cyl("barrel", (0, 0.32, 0.025), 0.009, 0.12, STEEL, seg=20)
for i in range(3): box("lug", (math.cos(i * 2.09) * 0.01, 0.37, 0.025 + math.sin(i * 2.09) * 0.01), (0.005, 0.016, 0.005), STEEL2)
tube("muzzle", (0, 0.385, 0.025), 0.0105, 0.0045, 0.02, STEEL2, seg=20)
box("handguard", (0, 0.24, 0.008), (0.05, 0.13, 0.05), BLACK, bev=0.012)
for i in range(7): box("hg_groove", (0, 0.185 + i * 0.018, -0.0175), (0.046, 0.004, 0.002), BLACK, bev=0.0005)
# the trigger group: polymer housing, guard, selector, the grip
box("trigger_housing", (0, 0.0, -0.01), (0.034, 0.11, 0.024), BLACK, bev=0.004)
box("guard", (0, 0.03, -0.04), (0.012, 0.07, 0.004), BLACK)
box("guard_front", (0, 0.064, -0.028), (0.012, 0.004, 0.028), BLACK)
box("trigger", (0, 0.025, -0.022), (0.005, 0.005, 0.022), STEEL2, rot=(10, 0, 0))
box("selector", (-0.019, -0.03, -0.005), (0.004, 0.02, 0.012), STEEL2)
box("grip", (0, -0.03, -0.06), (0.03, 0.036, 0.095), BLACK, rot=(-16, 0, 0), bev=0.006)
for i in range(7): box("grip_rib", (0, -0.012 - i * 0.004, -0.03 - i * 0.013), (0.031, 0.003, 0.002), BLACK, rot=(-16, 0, 0), bev=0.0008)
# the retractable stock, extended: two rails and the butt
box("stock_block", (0, -0.1, 0.03), (0.046, 0.03, 0.04), STEEL)
for s in (-1, 1): box("stock_rail", (s * 0.018, -0.2, 0.03), (0.007, 0.2, 0.012), STEEL, bev=0.001)
box("butt", (0, -0.305, 0.0), (0.044, 0.018, 0.11), STEEL, bev=0.005)
box("butt_pad", (0, -0.316, 0.0), (0.046, 0.008, 0.115), BLACK, bev=0.003)
# the magazine: curved 30-rounder, steel, ribbed
fr = qb((0.135, -0.01), (0.15, -0.09), (0.19, -0.18), 12); bk = qb((0.095, -0.01), (0.104, -0.09), (0.14, -0.185), 12)
bm = bmesh.new(); vs = [bm.verts.new((-0.011, y, z)) for y, z in fr + bk[::-1]]; f = bm.faces.new(vs)
ex = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in ex["geom"] if isinstance(v, bmesh.types.BMVert)], vec=(0.022, 0, 0))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new("mag"); bm.to_mesh(me); o = bpy.data.objects.new("mag", me); bpy.context.collection.objects.link(o); fin(o, STEEL, "mag", bev=0.002)
for i in range(3):
    u = 0.3 + i * 0.2; (fy, fz), (by, bz) = qb((0.135, -0.01), (0.15, -0.09), (0.19, -0.18), 101)[int(u * 100)], qb((0.095, -0.01), (0.104, -0.09), (0.14, -0.185), 101)[int(u * 100)]
    box("mag_rib", (0, (fy + by) / 2, (fz + bz) / 2), (0.024, math.hypot(fy - by, fz - bz) * 0.9, 0.003), STEEL2, grp="mag", rot=(math.degrees(math.atan2(fz - bz, fy - by)), 0, 0), bev=0.0008)
box("mag_floor", (0, 0.166, -0.188), (0.026, 0.05, 0.006), STEEL2, grp="mag", rot=(-22, 0, 0), bev=0.002)
tb = export(parts["body"], "/workspace/world/art/weapons/mp5/mp5.glb"); tm = export(parts["mag"], "/workspace/world/art/weapons/mp5/mp5_mag.glb")
g = lambda x, y, z: [x, z, -y]
json.dump({"id": "mp5", "name": "MP5", "kind": "smg", "rearSight": g(0, -0.03, 0.082), "frontSight": g(0, 0.335, 0.079), "muzzle": g(0, 0.4, 0.025), "tris": tb, "magTris": tm}, open("/workspace/world/art/weapons/mp5/info.json", "w"))
print("TRIS", tb, tm)
