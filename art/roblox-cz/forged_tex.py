# art/roblox-cz/forged_tex.py: seamless hand-forged steel for ур.7 (creator 2026-12-07 «текстуры брони потёртыми, будто броня выкованная»)
# hammer dimples (height → normal map), dark forge scale in the low spots, bright scratches, grime blotches. Greyscale albedo, tinted per slot in lvl7.py.
import numpy as np
from PIL import Image
N = 1024; rng = np.random.default_rng(7)
y, x = np.mgrid[0:N, 0:N].astype(np.float32)
H = np.zeros((N, N), np.float32)
for _ in range(520):                                     # hammer blows, wrapped so the tile is seamless
    cx, cy, r = rng.uniform(0, N), rng.uniform(0, N), rng.uniform(14, 46)
    dx = (x - cx + N/2) % N - N/2; dy = (y - cy + N/2) % N - N/2
    d2 = (dx*dx + dy*dy) / (r*r); H -= np.where(d2 < 1, (1 - d2) ** 2, 0) * rng.uniform(0.5, 1.0)
def lowfreq(k, amp):                                      # seamless value noise by summed waves
    o = np.zeros((N, N), np.float32)
    for _ in range(k):
        fx, fy = rng.integers(1, 6, 2); ph = rng.uniform(0, 6.28)
        o += np.sin(2*np.pi*(fx*x + fy*y)/N + ph)
    return o / k * amp
H += lowfreq(10, 0.6)
Hn = (H - H.min()) / (H.max() - H.min())
alb = 0.62 + 0.30 * Hn                                    # ridges between blows catch light, dimple bottoms hold scale
alb -= np.clip(0.42 - Hn, 0, 1) * 0.55                    # forge scale darkens the deep spots
alb += lowfreq(14, 0.09) - np.clip(lowfreq(8, 1.0), 0, 1) * 0.12   # grime blotches
img = Image.fromarray((np.clip(alb, 0, 1) * 255).astype(np.uint8))
from PIL import ImageDraw
dr = ImageDraw.Draw(img)
for _ in range(260):                                     # scratches: thin, bright, a few long gouges darker
    x0, y0 = rng.uniform(0, N, 2); a = rng.uniform(0, 6.28); L = rng.uniform(20, 160) * (3 if rng.random() < 0.06 else 1)
    col = int(rng.uniform(205, 250)) if rng.random() > 0.15 else int(rng.uniform(40, 80))
    for ox in (-N, 0, N):
        for oy in (-N, 0, N):
            dr.line([(x0+ox, y0+oy), (x0+ox+np.cos(a)*L, y0+oy+np.sin(a)*L)], fill=col, width=1 if rng.random() < .8 else 2)
img.convert("RGB").save("/workspace/art/roblox-spetsnaz/tex/forged7.png")
gy, gx = np.gradient(np.tile(Hn, (3, 3))[N:2*N, N:2*N] * 9.0)
nrm = np.dstack([-gx, gy, np.ones_like(gx)]); nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
Image.fromarray(((nrm * 0.5 + 0.5) * 255).astype(np.uint8)).save("/workspace/art/roblox-spetsnaz/tex/forged7_n.png")
print("ok")
