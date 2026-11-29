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
# pass 3: softer inspect turn (the left flank no longer swings the support hand into the eye); gloves kept 3 mm off the frame
for w in ("pm", "glock"):
    c = json.load(open(f"{w}.json")); cl = c["clips"]
    off = [-0.003, -0.002, 0, 0, 0, 0]
    cl["inspect"]["gun"] = [[0, Z], [0.15, [0, -0.004, 0, -2, 0, -3]], [0.6, [0, 0.01, 0, 14, 6, 30]], [1.15, [0, 0.012, 0, 16, 7, 32]],
        [1.4, [0, 0.008, 0, 10, 2, 14]], [1.85, [0, 0.008, 0, 6, -8, -18]], [2.25, [0, 0.009, 0, 7, -9, -20]], [2.6, [0, -0.003, 0, -1, 0, 2]], [2.8, Z]]
    cl["inspect"]["L"] = [[0, Z], [0.3, off], [2.5, off], [2.8, Z]]
    r = cl["reload"]
    for k in r["L"]:
        if isinstance(k[1], dict) and k[1].get("p") == "magL" and "o" not in k[1]: k[1]["o"] = [0, -0.004, 0]
    json.dump(c, open(f"{w}.json", "w"), indent=1)
print("ok4")
# pass 4: the left hand opens to a flat palm just before the mag seats (wrapped fingertips met the grip frame)
for w in ("pm", "glock"):
    c = json.load(open(f"{w}.json")); r = c["clips"]["reload"]
    r["Lf"] = [k for k in r["Lf"] if not (0.85 < k[0] < 1.2)] + [[0.88, "magg"], [0.96, "flat"], [1.15, "flat"]]
    r["Lf"].sort(key=lambda k: k[0])
    c["clips"]["inspect"]["L"] = [[0, Z], [0.3, [-0.004, -0.003, 0, 0, 0, 0]], [2.68, [-0.004, -0.003, 0, 0, 0, 0]], [2.8, Z]]
    json.dump(c, open(f"{w}.json", "w"), indent=1)
print("ok5")
for w in ("pm", "glock"):
    c = json.load(open(f"{w}.json"))
    c["clips"]["inspect"]["L"] = [[0, Z], [0.08, [-0.004, -0.003, 0, 0, 0, 0]], [2.68, [-0.004, -0.003, 0, 0, 0, 0]], [2.8, Z]]
    json.dump(c, open(f"{w}.json", "w"), indent=1)
print("ok6")
# pass 5 (glock): the thumb presses the release from beside the frame, not through it
c = json.load(open("glock.json")); c["shapes"]["thumbp"]["t"] = [22, 18, 5]; json.dump(c, open("glock.json", "w"), indent=1)
print("ok7")
# pass 6 (steer): gun lower and a touch out so the slide top reads above the balled hands; the left hand fetches the mag low but stays in frame
for w in ("pm", "glock"):
    c = json.load(open(f"{w}.json"))
    c["hip"] = [0.04, -0.085, 0.44]
    r = c["clips"]["reload"]
    for k in r["L"]:
        if isinstance(k[1], dict) and k[1].get("p") == "vestL":
            k[1]["o"] = [0.03, 0.09 if k[0] < 0.45 else 0.07, 0.02]
    json.dump(c, open(f"{w}.json", "w"), indent=1)
print("ok8")
# pass 7: hands sit lower on the grip so the slide top reads over the knuckles; the vest dip stays inside the frame's bottom-left
for w in ("pm", "glock"):
    c = json.load(open(f"{w}.json"))
    c["hip"] = [0.035, -0.07, 0.47]
    r = c["clips"]["reload"]
    for k in r["L"]:
        if isinstance(k[1], dict) and k[1].get("p") == "vestL":
            k[1]["o"] = [0.07, 0.15 if k[0] < 0.45 else 0.13, 0.08]
        if isinstance(k[1], dict) and k[1].get("p") == "magL" and k[0] == 0.75:
            k[1]["o"] = [-0.01, -0.07, 0.01]
    json.dump(c, open(f"{w}.json", "w"), indent=1)
print("ok9")
# pass 8 (steer): the fresh mag is fetched just under the grip, so the left hand never leaves the frame
for w in ("pm", "glock"):
    c = json.load(open(f"{w}.json")); r = c["clips"]["reload"]
    for k in r["L"]:
        if isinstance(k[1], dict) and k[1].get("p") == "vestL":
            k[1] = {"p": "magL", "o": [-0.07, -0.19, 0.04] if k[0] < 0.45 else [-0.065, -0.17, 0.035]}
    json.dump(c, open(f"{w}.json", "w"), indent=1)
print("ok10")
