# art/roblox-cz/canvas_tex.py: seamless worn canvas (ripstop weave, dirt, fraying) and scuffed leather for the ур.7 pack (creator 2026-12-07 «рюкзаку тоже текстуры»)
import numpy as np
from PIL import Image
N = 512; rng = np.random.default_rng(11)
y, x = np.mgrid[0:N, 0:N].astype(np.float32)
def low(k, amp):
    o = np.zeros((N, N), np.float32)
    for _ in range(k):
        fx, fy = rng.integers(1, 6, 2); o += np.sin(2*np.pi*(fx*x + fy*y)/N + rng.uniform(0, 6.28))
    return o / k * amp
weave = 0.5 + 0.25*np.sin(2*np.pi*x/4) * np.sign(np.sin(2*np.pi*y/8)) + 0.25*np.sin(2*np.pi*y/4) * np.sign(np.cos(2*np.pi*x/8))
grid = ((x % 32 < 1.5) | (y % 32 < 1.5)).astype(np.float32)          # ripstop grid
c = 0.72 + 0.12*weave + 0.08*grid + low(12, 0.10) - np.clip(low(8, 1.0), 0, 1)*0.22   # dirt stains
c += (rng.random((N, N)) - 0.5) * 0.08
Image.fromarray((np.clip(c, 0, 1)*255).astype(np.uint8)).convert("RGB").save("/workspace/art/roblox-spetsnaz/tex/canvas7.png")
l = 0.70 + low(16, 0.12) + (rng.random((N, N)) - 0.5) * 0.06
from PIL import ImageDraw
im = Image.fromarray((np.clip(l, 0, 1)*255).astype(np.uint8)); dr = ImageDraw.Draw(im)
for _ in range(120):
    x0, y0 = rng.uniform(0, N, 2); a = rng.uniform(0, 6.28); L = rng.uniform(8, 50); v = int(rng.uniform(190, 235))
    for ox in (-N, 0, N):
        for oy in (-N, 0, N): dr.line([(x0+ox, y0+oy), (x0+ox+np.cos(a)*L, y0+oy+np.sin(a)*L)], fill=v, width=1)
im.convert("RGB").save("/workspace/art/roblox-spetsnaz/tex/leather7.png")
print("ok")
