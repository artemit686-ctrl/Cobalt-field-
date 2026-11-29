# lane 3: sniper hold tuned from the eye (2.18:1); patches sniper.json with absolute values (safe to rerun)
import json
c = json.load(open("sniper.json")); P = c["poses"]
c["hip"] = [0.13, -0.22, 0.56]                       # gun raised toward the eye line so stock wrist and forend both read
c["shoulderOff"] = {"L": [0.03, 0.06, 0.05]}           # the support shoulder reaches forward so the left hand lands on the forend
P["foreL"] = {"c": [-0.004, 0.100, -0.115], "d": [0.9, 0, -0.4], "n": [0, 1, 0]}   # palm a hair under the forend: fingertips rest on it, never in it
K = [0.031, 0.123, 0.177]                            # the bolt knob: pinched from its right side, palm facing left, back of the hand off the scope
P["boltR"] = {"c": [K[0] + 0.03, K[1] - 0.04, K[2] + 0.03], "d": [-0.85, 0.3, -0.4], "n": [-0.1, 0.9, 0.35]}   # palm under and behind the knob, fingers curled up round it, clear of the scope
C = c["clips"]
for k in ("bolt", "reload"):                         # the bolting elbow stays low and out: the sleeve never climbs over the scope
    C[k]["poleR"] = [[t, [0.08, -0.12, 0.05] if 0 < t < C[k]["sec"] else [0, 0, 0]] for t, _ in C[k]["poleR"]]
c["shapes"]["pinch"] = {"f": [[65, 80, 55], [85, 90, 60], [88, 90, 60], [88, 88, 55]], "t": [40, 25, 15], "ts": 10}   # a closed hook on the knob, thumb behind it
C["reload"]["shL"] = [[0, [0, 0, 0]], [0.8, [0, 0, 0]], [1.0, [-0.02, 0.03, 0.06]], [2.4, [-0.02, 0.03, 0.06]], [2.7, [0, 0, 0]], [3.0, [0, 0, 0]]]   # a small lift: the upper arm's cut end never rises into frame
json.dump(c, open("sniper.json", "w"), indent=1)
print("sniper cfg ok")
