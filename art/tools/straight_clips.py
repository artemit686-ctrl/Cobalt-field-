# АНИМАЦИИ БЕЗ ЛОКТЕЙ И КОЛЕН (creator 2026-12-05 «возьми все анимации, и убери в них изгибы локтей и колен»):
# for every frame of a clip .glb, the upper arm / thigh turns to point where the clip put the wrist / ankle, the forearm / shin goes
# straight (its rest turn), and the hand / foot keeps the world turn the clip gave it, so a gun in the hand still points where it did.
# Pure byte edit of the rotation samplers; everything else in the file stays.
import json, struct, sys, re
import numpy as np
def qmul(a, b):
    x1,y1,z1,w1 = a; x2,y2,z2,w2 = b
    return np.array([w1*x2+x1*w2+y1*z2-z1*y2, w1*y2-x1*z2+y1*w2+z1*x2, w1*z2+x1*y2-y1*x2+z1*w2, w1*w2-x1*x2-y1*y2-z1*z2])
def qinv(q): return np.array([-q[0], -q[1], -q[2], q[3]]) / max(1e-12, np.dot(q, q))
def qrot(q, v): return qmul(qmul(q, np.array([*v, 0.0])), qinv(q))[:3]
def qnorm(q): n = np.linalg.norm(q); return q / n if n > 1e-12 else np.array([0, 0, 0, 1.0])
def from_to(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = np.cross(a, b); d = np.dot(a, b)
    if d < -0.9999:
        ax = np.cross(a, [1, 0, 0]);
        if np.linalg.norm(ax) < 1e-6: ax = np.cross(a, [0, 1, 0])
        ax /= np.linalg.norm(ax); return np.array([*ax, 0.0])
    return qnorm(np.array([*c, 1 + d]))
def slerp(a, b, t):
    if np.dot(a, b) < 0: b = -b
    d = np.dot(a, b)
    if d > 0.9995: return qnorm(a + (b - a) * t)
    th = np.arccos(d); return (np.sin((1 - t) * th) * a + np.sin(t * th) * b) / np.sin(th)
def process(src, dst):
    b = open(src, "rb").read(); jl = struct.unpack_from("<I", b, 12)[0]; J = json.loads(b[20:20+jl]); off = 20 + jl
    bl = struct.unpack_from("<I", b, off)[0]; BIN = bytearray(b[off+8:off+8+bl])
    N = J["nodes"]; par = {}
    for i, n in enumerate(N):
        for c in n.get("children", []): par[c] = i
    nm = {re.sub(r"^mixamorig:?", "", n.get("name", "")): i for i, n in enumerate(N)}
    def acc_rw(ai):
        A = J["accessors"][ai]; bv = J["bufferViews"][A["bufferView"]]; ct = A["componentType"]
        k = {"SCALAR": 1, "VEC3": 3, "VEC4": 4}[A["type"]]; f, sz = {5126: ("f", 4), 5122: ("h", 2), 5120: ("b", 1), 5123: ("H", 2), 5121: ("B", 1)}[ct]
        st = bv.get("byteStride", k * sz); base = bv.get("byteOffset", 0) + A.get("byteOffset", 0)
        sc = {5126: 1, 5122: 32767, 5120: 127, 5123: 65535, 5121: 255}[ct]
        def get():
            return np.array([[struct.unpack_from("<" + f, BIN, base + i * st + c * sz)[0] / sc for c in range(k)] for i in range(A["count"])])
        def put(arr):
            for i in range(A["count"]):
                for c in range(k):
                    v = float(arr[i][c]) * sc
                    if f != "f": v = int(round(max(-sc, min(sc, v))))
                    struct.pack_into("<" + f, BIN, base + i * st + c * sz, v)
        return get, put
    for anim in J.get("animations", []):
        ch = {}
        for c in anim["channels"]:
            s = anim["samplers"][c["sampler"]]; ch[(c["target"]["node"], c["target"]["path"])] = s
        cache = {}
        def track(n, path):
            s = ch.get((n, path))
            if s is None: return None
            if id(s) not in cache: cache[id(s)] = (acc_rw(s["input"])[0]()[:, 0], acc_rw(s["output"])[0](), s.get("interpolation", "LINEAR"))
            return cache[id(s)]
        def sample(n, path, t):
            tr = track(n, path); rest = N[n].get(path, [0, 0, 0, 1] if path == "rotation" else [0, 0, 0] if path == "translation" else [1, 1, 1])
            if tr is None: return np.array(rest, float)
            T, V, interp = tr
            if t <= T[0]: v = V[0]
            elif t >= T[-1]: v = V[-1]
            else:
                i = int(np.searchsorted(T, t) - 1); u = (t - T[i]) / max(1e-9, T[i+1] - T[i])
                if interp == "STEP": v = V[i]
                elif path == "rotation": v = slerp(qnorm(V[i]), qnorm(V[i+1]), u)
                else: v = V[i] + (V[i+1] - V[i]) * u
            return qnorm(np.array(v)) if path == "rotation" else np.array(v)
        over = {}  # (node) -> function t -> local rotation override
        def local_rot(n, t): return over[n](t) if n in over else sample(n, "rotation", t)
        def world(n, t):
            chain = []
            k = n
            while k is not None: chain.append(k); k = par.get(k)
            q = np.array([0, 0, 0, 1.0]); p = np.zeros(3)
            for k in reversed(chain):
                p = p + qrot(q, sample(k, "translation", t)); q = qnorm(qmul(q, local_rot(k, t)))
            return p, q
        edits = []
        for side in ("Left", "Right"):
            for up, mid, end in (("Arm", "ForeArm", "Hand"), ("UpLeg", "Leg", "Foot")):
                U, L, E = nm.get(side + up), nm.get(side + mid), nm.get(side + end)
                if None in (U, L, E): continue
                if (L, "rotation") not in ch: continue
                def newU(t, U=U, L=L, E=E):
                    pU, qU = world(U, t); pL, _ = world(L, t); pE, _ = world(E, t)
                    pP, qP = world(par[U], t) if U in par else (np.zeros(3), np.array([0, 0, 0, 1.0]))
                    dq = from_to(pL - pU, pE - pU)
                    return qnorm(qmul(qinv(qP), qmul(dq, qU)))
                restL = qnorm(np.array(N[L].get("rotation", [0, 0, 0, 1]), float))
                origE = {}
                def newE(t, E=E, L=L, U=U):
                    return origE_f(t, E, L, U)
                edits.append((U, L, E, newU, restL))
        if not edits: continue
        # first remember each end bone's original world turn, then install the overrides
        origWorldE = {}
        for U, L, E, newU, restL in edits:
            tr = track(E, "rotation")
            if tr is not None: origWorldE[E] = {float(t): world(E, float(t))[1] for t in tr[0]}
        newvals = {}
        for U, L, E, newU, restL in edits:
            trU = track(U, "rotation")
            TU = trU[0] if trU is not None else track(L, "rotation")[0]
            newvals[U] = (TU, np.array([newU(float(t)) for t in TU]))
        for U, L, E, newU, restL in edits:
            TU, VU = newvals[U]
            def f(t, TU=TU, VU=VU):
                if t <= TU[0]: return VU[0]
                if t >= TU[-1]: return VU[-1]
                i = int(np.searchsorted(TU, t) - 1); u = (t - TU[i]) / max(1e-9, TU[i+1] - TU[i]); return slerp(VU[i], VU[i+1], u)
            over[U] = f; over[L] = (lambda t, r=restL: r)
        for U, L, E, newU, restL in edits:
            if (U, "rotation") in ch: acc_rw(ch[(U, "rotation")]["output"])[1](newvals[U][1])
            TL = track(L, "rotation")[0]; acc_rw(ch[(L, "rotation")]["output"])[1](np.array([restL] * len(TL)))
            if E in origWorldE:
                TE = track(E, "rotation")[0]; out = []
                for t in TE:
                    _, qL = world(L, float(t)); out.append(qnorm(qmul(qinv(qL), origWorldE[E][float(t)])))
                acc_rw(ch[(E, "rotation")]["output"])[1](np.array(out))
    open(dst, "wb").write(bytearray(b[:off+8]) + BIN + b[off+8+bl:])
if __name__ == "__main__":
    for s, d in zip(sys.argv[1::2], sys.argv[2::2]): process(s, d); print("ok", s)
