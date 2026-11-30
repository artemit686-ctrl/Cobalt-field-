# БОЕЦ ЗОНЫ КОНФЛИКТА (creator 2026-11-30): «мужик в штанах, в куртке и в перчатках, и в балаклаве, и в очках».
# mpfb male body on the mixamo rig, olive jacket + dark trousers + boots, black knit balaclava, black gloves,
# wrap ballistic glasses on the Head bone. Bones exported without the "mixamorig:" prefix (Spine2, Head, ...),
# the names the game's attachments and bone poses use.
import bpy, bmesh, math, os
import numpy as np
from PIL import Image
OUT = "/workspace/czsoldier"; os.makedirs(OUT, exist_ok=True)
D = "/home/workshop/.config/blender/5.3/extensions/.user/blender_org/mpfb/data"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.preferences.addon_enable(module="bl_ext.blender_org.mpfb")
from bl_ext.blender_org.mpfb.services import HumanService, TargetService
m = TargetService.get_default_macro_info_dict(); m.update({"gender": 1.0, "age": 0.5, "muscle": 0.7, "weight": 0.55, "height": 0.55})
body = HumanService.create_human(macro_detail_dict=m)
HumanService.add_builtin_rig(body, "mixamo")
rig = body.find_armature() or body.parent
HumanService.set_character_skin(f"{D}/skins/middleage_caucasian_male/middleage_caucasian_male.mhmat", body, skin_type="GAMEENGINE")
for n in ("male_casualsuit05", "shoes03"):
    HumanService.add_mhclo_asset(f"{D}/clothes/{n}/{n}.mhclo", body, asset_type="Clothes", subdiv_levels=0)
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
print("MESHES", [(o.name, [md.type for md in o.modifiers]) for o in meshes])

def act(o):
    for x in bpy.context.scene.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
# eye centres from the helper joint cubes, before anything is baked away
for o in meshes:                                   # shape keys baked first: the base coordinates are the body as shaped
    act(o)
    if o.data.shape_keys: bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
def gcenter(o, gname):
    g = o.vertex_groups.get(gname)
    if not g: return None
    pts = [o.matrix_world @ v.co for v in o.data.vertices if any(ge.group == g.index and ge.weight > .5 for ge in v.groups)]
    return sum(pts, pts[0] * 0) / len(pts) if pts else None
EL, ER = gcenter(body, "joint-l-eye"), gcenter(body, "joint-r-eye")
print("EYES", EL, ER)
for o in meshes:                                   # every non-armature modifier baked in (the helper masks)
    act(o)
    for md in list(o.modifiers):
        if md.type != "ARMATURE":
            try: bpy.ops.object.modifier_apply(modifier=md.name)
            except Exception as e: print("MODFAIL", o.name, md.name, e); o.modifiers.remove(md)
# rename bones (vertex groups follow)
for b in rig.data.bones:
    if b.name.startswith("mixamorig:"): nn = b.name[10:]; b.name = nn
for o in meshes:
    for g in o.vertex_groups:
        if g.name.startswith("mixamorig:"): g.name = g.name[10:]

# ---------- body: keep head, neck, hands; clothes cover the rest ----------
def wmap(o, names):
    idx = {o.vertex_groups[n].index for n in names if n in o.vertex_groups}
    W = np.zeros(len(o.data.vertices))
    for v in o.data.vertices:
        for ge in v.groups:
            if ge.group in idx: W[v.index] += ge.weight
    return W
hand_names = [g.name for g in body.vertex_groups if "Hand" in g.name]
WH = wmap(body, ["Head", "Neck"]); WD = wmap(body, hand_names); WX = wmap(body, ["HelperGeometry", "JointCubes"])
bm = bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table()
kill = [v for v in bm.verts if WX[v.index] > .5 or (WH[v.index] + WD[v.index]) < .3]
bmesh.ops.delete(bm, geom=kill, context="VERTS")
bm.to_mesh(body.data); bm.free()
WH = wmap(body, ["Head", "Neck"]); WD = wmap(body, hand_names)

def tex(name, arr):
    p = f"{OUT}/{name}.png"; Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8)).save(p); return bpy.data.images.load(p)
r = np.random.default_rng(3)
def noise(n, s):
    g = r.random((n // s, n // s)).astype(np.float32); return np.asarray(Image.fromarray(g, "F").resize((n, n), Image.BICUBIC))
N = 512; U, V = np.meshgrid(np.arange(N), np.arange(N))
knit = (.5 + .5 * np.sin(U * 2 * np.pi / 6)) * .25 + noise(N, 8) * .35 + noise(N, 64) * .4
bal = tex("balaclava", np.dstack([.075 + .05 * knit, .078 + .05 * knit, .082 + .05 * knit]))
lea = noise(N, 4) * .5 + noise(N, 32) * .5
glo = tex("gloves", np.dstack([.05 + .04 * lea] * 3))
def mat(name, img=None, col=(0, 0, 0, 1), rough=.8, metal=0.):
    mt = bpy.data.materials.new(name); mt.use_nodes = True; bs = mt.node_tree.nodes["Principled BSDF"]
    bs.inputs["Roughness"].default_value = rough; bs.inputs["Metallic"].default_value = metal
    if img:
        t = mt.node_tree.nodes.new("ShaderNodeTexImage"); t.image = img; mt.node_tree.links.new(t.outputs["Color"], bs.inputs["Base Color"])
    else: bs.inputs["Base Color"].default_value = col
    return mt
M_BAL, M_GLO = mat("balaclava", bal, rough=.95), mat("gloves", glo, rough=.5)
skin = body.data.materials[0] if body.data.materials else mat("skin", col=(.6, .45, .38, 1))
# opaque skin: its alpha input unlinked
if skin.use_nodes:
    bs = next((n for n in skin.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bs:
        for l in list(bs.inputs["Alpha"].links): skin.node_tree.links.remove(l)
        bs.inputs["Alpha"].default_value = 1
body.data.materials.clear(); body.data.materials.append(M_BAL); body.data.materials.append(M_GLO); body.data.materials.append(skin)
mw = body.matrix_world
for f in body.data.polygons:
    vs = list(f.vertices); h = sum(WH[i] for i in vs); d = sum(WD[i] for i in vs)
    c = mw @ f.center; idx = 1 if d > h else 0
    if idx == 0 and EL and ER:
        for E in (EL, ER):
            if abs(c.x - E.x) < .03 and abs(c.z - E.z) < .02 and c.y < E.y + .01: idx = 2   # eye slot of the balaclava
    f.material_index = idx

# ---------- clothes: olive jacket stays, jeans to dark charcoal trousers, red stripes to dark grey ----------
for o in meshes:
    if o == body: continue
    for mt in o.data.materials:
        if not (mt and mt.use_nodes): continue
        for nd in mt.node_tree.nodes:
            if nd.type == "TEX_IMAGE" and nd.image and "diffuse" in nd.image.name.lower():
                im = Image.open(bpy.path.abspath(nd.image.filepath)).convert("RGBA"); a = np.asarray(im).astype(np.float32) / 255
                rgb, al = a[..., :3], a[..., 3:]
                mx, mn = rgb.max(-1), rgb.min(-1); lum = rgb.mean(-1)
                blue = (rgb[..., 2] > rgb[..., 0] + .06) & (rgb[..., 2] > rgb[..., 1])
                red = (rgb[..., 0] > rgb[..., 1] + .12)
                out = rgb.copy()
                out[blue] = np.stack([lum[blue] * .42 + .03, lum[blue] * .42 + .035, lum[blue] * .4 + .03], -1)   # charcoal trousers
                out[red] = np.stack([lum[red] * .5, lum[red] * .5, lum[red] * .5], -1)
                g = ~(blue | red)
                out[g] = out[g] * np.array([.92, 1.0, .82]) * .9                                                     # jacket toward olive
                p = f"{OUT}/{o.name.replace(' ', '_')}_diffuse.png"
                Image.fromarray((np.clip(np.concatenate([out, al], -1), 0, 1) * 255).astype(np.uint8)).save(p)
                nd.image = bpy.data.images.load(p)
        bs = next((n for n in mt.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bs:
            for l in list(bs.inputs["Alpha"].links): mt.node_tree.links.remove(l)
            bs.inputs["Alpha"].default_value = 1

# ---------- glasses: a wrap ballistic lens + frame on the Head bone ----------
gl = bpy.data.meshes.new("glasses"); go = bpy.data.objects.new("glasses", gl); bpy.context.scene.collection.objects.link(go)
bm = bmesh.new()
ex = (EL + ER) / 2 if EL and ER else None
ey, ez = ex.y, ex.z
R = .105; cy = ey - .016 + R
def arcpts(rad, z, n=24, span=64):
    return [(math.sin(math.radians(a)) * rad, cy - math.cos(math.radians(a)) * rad, z) for a in np.linspace(-span, span, n)]
def strip(rad_o, rad_i, z0, z1, n, span, m_i):
    o0, o1, i0, i1 = arcpts(rad_o, z0, n, span), arcpts(rad_o, z1, n, span), arcpts(rad_i, z0, n, span), arcpts(rad_i, z1, n, span)
    V = [[bm.verts.new(p) for p in row] for row in (o0, o1, i1, i0)]
    for k in range(4):
        A, B = V[k], V[(k + 1) % 4]
        for j in range(n - 1):
            f = bm.faces.new((A[j], A[j + 1], B[j + 1], B[j])); f.material_index = m_i
    for j in (0, n - 1):
        f = bm.faces.new((V[0][j], V[1][j], V[2][j], V[3][j]) if j == 0 else (V[3][j], V[2][j], V[1][j], V[0][j])); f.material_index = m_i
strip(R, R - .003, ez - .021, ez + .019, 26, 62, 0)              # smoked wrap lens
strip(R + .003, R - .004, ez + .017, ez + .027, 26, 64, 1)       # brow bar
strip(R + .003, R - .004, ez - .006, ez + .012, 3, 3, 1)          # nose bridge block
for sx in (-1, 1):                                                # temples back over the ears
    a = math.radians(64); x0 = math.sin(a) * R * sx; y0 = cy - math.cos(a) * R
    bmesh.ops.create_cube(bm, size=1, matrix=__import__("mathutils").Matrix.LocRotScale((x0 * 1.02, y0 + .05, ez + .01), None, (.006, .11, .01)))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(gl); bm.free()
M_LENS = mat("lens", col=(.02, .025, .03, 1), rough=.06, metal=.4); M_FRAME = mat("frame", col=(.03, .03, .03, 1), rough=.45)
gl.materials.append(M_LENS); gl.materials.append(M_FRAME)
for p in gl.polygons:
    if p.material_index == 0 and False: pass
# cubes have material 0: set the temples (last 12 faces) to frame
for p in list(gl.polygons)[-12:]: p.material_index = 1
vg = go.vertex_groups.new(name="Head"); vg.add(list(range(len(gl.vertices))), 1.0, "REPLACE")
go.parent = rig; md = go.modifiers.new("skin", "ARMATURE"); md.object = rig

# ---------- export ----------
for o in bpy.context.scene.objects: o.select_set(o.type in ("MESH", "ARMATURE"))
bpy.context.view_layer.objects.active = rig
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.context.scene.objects if o.type == "MESH")
print("TRIS", tris, [o.name for o in bpy.context.scene.objects])
bpy.ops.export_scene.gltf(filepath=f"{OUT}/cz_soldier.glb", use_selection=True, export_format="GLB", export_skins=True, export_animations=False,
                          export_apply=False, export_yup=True, export_image_format="JPEG", export_jpeg_quality=88, export_morph=False)
# ---------- proof ----------
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 16; sc.render.resolution_x = 560; sc.render.resolution_y = 900
from mathutils import Vector
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[1].default_value = .35
for loc, e in (((2, -3, 3), 500), ((-2, 3, 2.5), 300), ((-3, -1, 1), 150)):
    bpy.ops.object.light_add(type="AREA", location=loc); L = bpy.context.object; L.data.energy = e; L.data.size = 2
    L.rotation_euler = (Vector((0, 0, 1)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
for tag, loc, tgt, lens in (("front", (0.9, -3.2, 1.2), (0, 0, .95), 45), ("back", (-0.9, 3.2, 1.2), (0, 0, .95), 45), ("face", (0.25, -0.9, 1.68), (0, 0, 1.64), 60)):
    bpy.ops.object.camera_add(location=loc); c = bpy.context.object; c.data.lens = lens
    c.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.camera = c
    sc.render.filepath = f"{OUT}/proof_{tag}.png"; bpy.ops.render.render(write_still=True)
