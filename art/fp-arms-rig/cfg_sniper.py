# lane 3: sniper hold tuned from the eye (2.18:1): gun raised toward the eye line so both hands (stock wrist, forend) read
import json
c = json.load(open("sniper.json"))
c["hip"] = [0.13, -0.2, 0.58]
json.dump(c, open("sniper.json", "w"), indent=1)
print("sniper cfg ok")
