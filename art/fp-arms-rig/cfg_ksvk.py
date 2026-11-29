# КСВК config: the shared rifle() template (make_cfgs.py, read-only here) with poses measured on the KSVK body.
# Coordinates: the gun glb's own frame in glTF axes (x right, y up, z back), origin = grip top line.
import os, json
D = os.path.dirname(os.path.abspath(__file__))
src = open(f"{D}/make_cfgs.py").read()
src = src.split("RIFLES = {")[0]          # templates only: SHAPES, OLD, rifle(), IDLE, INSPECT, common(); no dumps
g = {"__file__": f"{D}/make_cfgs.py"}; exec(src, g)
A = dict(sec=3.8, rack="over",
         body="909c85dadbfcb63e2e2b23cdf7aa73ef82b15ad9c0e314d177165e2f4a3632ec", mag="1a9723b73daa2b1e2859c3f2bb0ce72e754f928201045b04004f597327e6fc67",
         hip=[0.14, -0.19, 0.6],
         poses={"gripR": {"c": [0.02, -0.095, 0.025], "d": [0, -0.34, -0.94], "n": [-1, 0, 0]},
                "foreL": {"c": [0.0, -0.035, -0.25], "d": [0.5, 0.0, -0.86], "n": [0, 1, 0]},   # flat palm under the fore-end, fingers forward-right up its side, wrist straight
                "magL": g["common"]([0.0, -0.13, 0.165]),
                "slapL": {"c": [0.0, -0.19, 0.165], "d": [0.3, 0, -1], "n": [0, 1, 0]},
                "rackL": {"c": [0.06, 0.07, 0.30], "d": [1, -0.6, 0], "n": [0, -1, 0]},
                "vestL": {"c": [-0.12, -0.2, 0.25], "d": [0.2, -1, 0], "n": [0.3, 0, 1]}})
cfg = g["rifle"]("ksvk", A["sec"], A, rack=A["rack"])
cfg["shoulders"] = [0.08, 0.36, -0.42, -30]
json.dump(cfg, open(f"{D}/ksvk.json", "w"), indent=1); print("ksvk ok")
