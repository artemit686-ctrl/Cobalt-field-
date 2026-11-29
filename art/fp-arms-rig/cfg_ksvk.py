# КСВК config: the shared rifle() template (make_cfgs.py, read-only here) with poses measured on the KSVK body.
# Coordinates: the gun glb's own frame in glTF axes (x right, y up, z back), origin = grip top line.
import os, json
D = os.path.dirname(os.path.abspath(__file__))
src = open(f"{D}/make_cfgs.py").read()
src = src.split("RIFLES = {")[0]          # templates only: SHAPES, OLD, rifle(), IDLE, INSPECT, common(); no dumps
g = {"__file__": f"{D}/make_cfgs.py"}; exec(src, g)
A = dict(sec=3.8, rack="over",
         body="909c85dadbfcb63e2e2b23cdf7aa73ef82b15ad9c0e314d177165e2f4a3632ec", mag="1a9723b73daa2b1e2859c3f2bb0ce72e754f928201045b04004f597327e6fc67",
         hip=[0.24, -0.08, 0.78],
         poses={"gripR": {"c": [0.02, -0.09, -0.015], "d": [0, -0.34, -0.94], "n": [-1, 0, 0]},
                "foreL": {"c": [0.0, -0.059, -0.24], "d": [0.5, 0.0, -0.86], "n": [0, 1, 0]},   # flat palm under the fore-end, fingers forward-right up its side, wrist straight
                "magL": g["common"]([0.0, -0.13, 0.165]),
                "slapL": {"c": [0.0, -0.19, 0.165], "d": [0.3, 0, -1], "n": [0, 1, 0]},
                "rackL": {"c": [0.099, 0.028, 0.30], "d": [0, 0.25, -0.97], "n": [-1, 0, 0]},
                "vestL": {"c": [-0.12, -0.2, 0.25], "d": [0.2, -1, 0], "n": [0.3, 0, 1]}})
cfg = g["rifle"]("ksvk", A["sec"], A, rack=A["rack"])

# inspect: a tamer turn that keeps both hands inside arm's reach (the template's 58° roll pulled the arms through the gun)
_Z = [0, 0, 0, 0, 0, 0]
cfg["clips"]["inspect"]["gun"] = [[0, _Z], [0.12, [0.004, -0.005, 0.004, -2, -2, 3]], [0.45, [-0.04, 0.03, 0.02, 30, 6, 22]], [1.1, [-0.045, 0.035, 0.02, 34, 5, 25]],
    [1.25, [-0.04, 0.035, 0.02, 28, 8, 12]], [1.55, [-0.025, 0.04, 0.015, -14, 12, -40]], [2.0, [-0.026, 0.042, 0.015, -16, 11, -44]], [2.5, [-0.025, 0.04, 0.015, -15, 11, -42]],
    [2.85, [0.004, -0.006, 0.004, 2, -2, -3]], [3.2, _Z]]

R = cfg["clips"]["reload"]; R["Rf"] = [[0, "grip"], [R["sec"], "grip"]]     # the left hand works the bullpup's release; the right keeps its grip
_L = [k for k in R["L"] if k[0] < 0.2] + [[0.24, {"p": "magL", "o": [-0.08, -0.12, -0.2]}]] + [k for k in R["L"] if 0.3 < k[0] <= 2.56]
_L += [[2.64, {"p": "rackL", "o": [0.05, -0.15, 0.0]}], [2.7291, {"p": "rackL", "o": [0.05, -0.04, -0.01]}], [2.8673, {"p": "rackL"}], [3.0055, {"p": "rackL", "o": [0.02, 0, 0.05]}],
       [3.1091, {"p": "rackL", "o": [0.05, -0.02, 0.06]}], [3.25, {"p": "rackL", "o": [0.06, -0.16, -0.1]}], [3.36, {"p": "foreL", "o": [0.08, -0.1, 0.12]}], [3.5, {"p": "foreL", "o": [0.0, -0.03, 0.02]}],
       [3.6618, _Z], [3.8, _Z]]
R["L"] = _L
R["poleL"] = [k for k in R["poleL"] if k[0] < 2.5] + [[2.75, [-0.05, -0.25, 0.05]], [3.15, [-0.05, -0.25, 0.05]], [3.8, [0, 0, 0]]]   # elbow dropped while the hand works behind the grip

# inspect: softer roll for the big scope, and the mag check reaches BELOW the trigger guard, not through it
I = cfg["clips"]["inspect"]
I["gun"] = [[t, [v[0], v[1], v[2], v[3], v[4], v[5] * 0.7]] for t, v in I["gun"]]
I["L"] = [[0, [0, 0, 0, 0, 0, 0]], [1.3, [0, -0.005, 0, 0, 0, 0]], [1.9, [0, 0, 0, 0, 0, 0]], [1.98, [0, -0.07, 0.03, 0, 0, 0]], [2.06, {"p": "magL", "o": [-0.02, -0.12, -0.05]}]] + [k for k in I["L"] if k[0] >= 2.15 and k[0] <= 2.54] + \
    [[2.64, {"p": "magL", "o": [-0.02, -0.12, -0.05]}], [2.76, [0, -0.07, 0.03, 0, 0, 0]], [2.95, [0, 0, 0, 0, 0, 0]], [3.2, [0, 0, 0, 0, 0, 0]]]
cfg["shoulders"] = [0.06, 0.36, -0.30, -30]
cfg["hip"] = [0.10, -0.12, 0.55]; cfg["shoulderOff"] = {"R": [0.05, -0.18, 0.02]}   # M4 stance: the right hand low-right in frame on the grip, the eye close behind it
cfg["gunTris"] = 9000  # tablet budget for the housing (build.py decimates past it)
json.dump(cfg, open(f"{D}/ksvk.json", "w"), indent=1); print("ksvk ok")
