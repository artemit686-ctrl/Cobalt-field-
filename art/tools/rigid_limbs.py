# ЦЕЛЬНЫЕ РУКИ И НОГИ (creator 2026-12-05 «локтей и колен нету»): rewrites a skinned R6 .glb so every vertex that rode a forearm, hand,
# finger, shin, foot or toe bone rides the upper arm / thigh instead. The bones stay (clips and attachments keep their names);
# the limb is one rigid block from shoulder to fist, hip to sole, whatever the elbow and knee bones do. Pure byte edit: nothing else moves.
import json, struct, sys, re
def remap_glb(src, dst):
    b = open(src, "rb").read()
    assert b[:4] == b"glTF"
    jl = struct.unpack_from("<I", b, 12)[0]; J = json.loads(b[20:20+jl]); off = 20 + jl
    bl = struct.unpack_from("<I", b, off)[0]; BIN = bytearray(b[off+8:off+8+bl])
    nodes = J.get("nodes", []); parent = {}
    for i, n in enumerate(nodes):
        for c in n.get("children", []): parent[c] = i
    name = lambda i: re.sub(r"^mixamorig:?", "", nodes[i].get("name", ""))
    def root_of(i):
        k = i
        while k is not None:
            nm = name(k); m = re.match(r"^(Left|Right)(ForeArm|Hand|Leg|Foot|ToeBase|Toe)", nm)
            if m and not nm.endswith("UpLeg"):
                side, part = m.groups(); want = side + ("Arm" if part in ("ForeArm", "Hand") else "UpLeg")
                k2 = k
                while k2 is not None and name(k2) != want: k2 = parent.get(k2)
                return k2
            k = parent.get(k)
        return None
    changed = 0
    for skin in J.get("skins", []):
        joints = skin["joints"]; idx = {n: j for j, n in enumerate(joints)}
        jm = {}
        for j, n in enumerate(joints):
            r = root_of(n)
            if r is not None and r in idx and idx[r] != j: jm[j] = idx[r]
        if not jm: continue
        for mi, mesh in enumerate(J.get("meshes", [])):
            for prim in mesh["primitives"]:
                a = prim["attributes"].get("JOINTS_0")
                if a is None: continue
                acc = J["accessors"][a]; bv = J["bufferViews"][acc["bufferView"]]
                ct = acc["componentType"]; fmt, sz = {5121: ("B", 1), 5123: ("H", 2)}[ct]
                stride = bv.get("byteStride", 4 * sz); base = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
                for v in range(acc["count"]):
                    for c in range(4):
                        p = base + v * stride + c * sz; j = struct.unpack_from("<" + fmt, BIN, p)[0]
                        if j in jm: struct.pack_into("<" + fmt, BIN, p, jm[j]); changed += 1
    out = bytearray(b[:off+8]) + BIN + b[off+8+bl:]
    open(dst, "wb").write(out)
    return changed
if __name__ == "__main__":
    for s, d in zip(sys.argv[1::2], sys.argv[2::2]): print(s, "->", d, remap_glb(s, d), "joint slots moved")
