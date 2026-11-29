# lane 3: pistol hold tuned from the eye (2.18:1): gun raised and pushed out so the forearms rise in a V
import json
for w in ("pm", "glock"):
    c = json.load(open(f"{w}.json")); c["hip"] = [0.1, -0.02, 0.43]
    json.dump(c, open(f"{w}.json", "w"), indent=1)
print("ok")
# idle: the support hand stays put (its tiny nudge pushed the fingertips into the frame)
# inspect: both hands keep the grip; the gun rolls to show one flank, then the other, close to the body
Z = [0, 0, 0, 0, 0, 0]
for w in ("pm", "glock"):
    c = json.load(open(f"{w}.json")); cl = c["clips"]
    cl["idle"]["L"] = [[0, Z], [4, Z]]
    cl["inspect"] = {"sec": 2.8,
        "gun": [[0, Z], [0.15, [0, -0.004, 0, -2, 0, -3]], [0.6, [0, 0.01, 0, 18, 4, 38]], [1.15, [0, 0.012, 0, 20, 6, 40]],
                [1.35, [0, 0.008, 0, 14, 2, 22]], [1.8, [0, 0.01, 0, 8, -6, -32]], [2.25, [0, 0.011, 0, 9, -7, -34]], [2.6, [0, -0.003, 0, -1, 0, 2]], [2.8, Z]],
        "L": [[0, Z], [2.8, Z]], "Lf": [[0, "support"], [2.8, "support"]], "Rf": [[0, "grip"], [2.8, "grip"]]}
    json.dump(c, open(f"{w}.json", "w"), indent=1)
print("ok2")
# lane 3 pass 2: hands balled under the slide like the pistol reference; forearms rise in a V from the bottom
import math
def _pose(a, dy, c, sgn):
    a = math.radians(a)
    return {"c": c, "d": [sgn * math.sin(a) * 0.97, dy, -math.cos(a) * 0.97], "n": [-sgn * math.cos(a), 0, -math.sin(a)]}
for w in ("pm", "glock"):
    c = json.load(open(f"{w}.json"))
    c["hip"] = [0.05, -0.055, 0.42]
    c["shoulderOff"] = {"L": [0.04, 0, -0.06]}
    c["poses"]["gripR"] = _pose(45, -0.2, [0.012, -0.042, 0.024], 1)
    c["poses"]["supportL"] = _pose(40, -0.3, [-0.018, -0.048, 0.014], -1)
    json.dump(c, open(f"{w}.json", "w"), indent=1)
print("ok3")
