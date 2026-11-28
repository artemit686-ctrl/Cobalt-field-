# Savi's fox body: the creator's fox file -> one textured mesh, 1.7 m, light enough for a tablet
import bpy, bmesh
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/workspace/fox/model-humanoid-anime-fox-spirit-lm8yq9ec.glb")
mat = bpy.data.materials[0]
m = next(n for n in mat.node_tree.nodes if n.type == "MATH"); print("MATH", m.operation, [i.default_value for i in m.inputs])
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
for o in meshes:
    o.select_set(True)
    # bake the material's Y flip into the base-colour UVs, drop the rest
    uv = o.data.uv_layers["UVMap"]
    def pp(y):
        t = y % 2.0
        return t if t <= 1.0 else 2.0 - t
    for d in uv.data: d.uv = (d.uv[0], pp(d.uv[1]))  # the material's PINGPONG(y, 1) baked in
    for name in [u.name for u in o.data.uv_layers if u.name != "UVMap"]: o.data.uv_layers.remove(o.data.uv_layers[name])
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.join()
body = bpy.context.view_layer.objects.active
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
body.rotation_mode = "XYZ"; body.rotation_euler = (0, 0, 1.5708)  # the source faces +X: turn its face to +Y = glTF -Z, the engine's front with no forward given
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=0.0005); bpy.ops.object.mode_set(mode="OBJECT")
dec = body.modifiers.new("dec", "DECIMATE"); dec.ratio = 12000 / 495244; dec.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier="dec")
# 1.7 m tall, feet at 0, centred
zs = [v.co.z for v in body.data.vertices]; s = 1.7 / (max(zs) - min(zs))
body.scale = (s, s, s); bpy.ops.object.transform_apply(scale=True)
xs=[v.co.x for v in body.data.vertices]; ys=[v.co.y for v in body.data.vertices]; zs=[v.co.z for v in body.data.vertices]
body.location = (-(min(xs)+max(xs))/2, -(min(ys)+max(ys))/2, -min(zs)); bpy.ops.object.transform_apply(location=True)
bpy.ops.object.shade_smooth()
# one clean material: base colour + normal, 2048
img = bpy.data.images["Image_0"]; img.scale(1024, 1024)
nimg = bpy.data.images["Image_2"]; nimg.scale(512, 512)
nt = mat.node_tree
for n in list(nt.nodes): nt.nodes.remove(n)
out = nt.nodes.new("ShaderNodeOutputMaterial"); b = nt.nodes.new("ShaderNodeBsdfPrincipled")
t = nt.nodes.new("ShaderNodeTexImage"); t.image = img
tn = nt.nodes.new("ShaderNodeTexImage"); tn.image = nimg; tn.image.colorspace_settings.name = "Non-Color"
nm = nt.nodes.new("ShaderNodeNormalMap")
nt.links.new(t.outputs["Color"], b.inputs["Base Color"]); nt.links.new(tn.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
nt.links.new(b.outputs["BSDF"], out.inputs["Surface"]); b.inputs["Roughness"].default_value = 0.6
mat.name = "fox"
print("TRIS", sum(len(p.vertices)-2 for p in body.data.polygons), "H", max(v.co.z for v in body.data.vertices))
# proof: front and back
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 16; sc.render.resolution_x = 656; sc.render.resolution_y = 900
w = bpy.data.worlds.new("w"); w.color = (0.6,0.6,0.6); sc.world = w
for name, y in (("front", -4), ("back", 4)):
    cam = bpy.data.objects.new(name, bpy.data.cameras.new(name)); sc.collection.objects.link(cam)
    cam.location = (0, y, 0.9); cam.rotation_euler = (1.5708, 0, 0 if y < 0 else 3.1416)
    l = bpy.data.objects.new("L"+name, bpy.data.lights.new("L"+name, "SUN")); sc.collection.objects.link(l); l.rotation_euler = (1.2, 0, 0 if y < 0 else 3.14); l.data.energy = 3
    sc.camera = cam; sc.render.filepath = f"/tmp/fox/{name}.png"; bpy.ops.render.render(write_still=True)
for o in list(sc.objects):
    if o.type != "MESH": bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath="/workspace/fox/fox-body.glb", export_apply=True, export_image_format="JPEG")
