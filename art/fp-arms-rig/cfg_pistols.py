# lane 3: pistol hold tuned from the eye (2.18:1): gun raised and pushed out so the forearms rise in a V
import json
for w in ("pm", "glock"):
    c = json.load(open(f"{w}.json")); c["hip"] = [0.1, -0.02, 0.43]
    json.dump(c, open(f"{w}.json", "w"), indent=1)
print("ok")
