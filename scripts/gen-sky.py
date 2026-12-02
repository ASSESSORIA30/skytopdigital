# Generates the daylight sky backdrop (procedural cumulus) used behind the liquid-glass UI.
# Usage: python3 scripts/gen-sky.py public/aero
import sys, numpy as np
from PIL import Image, ImageFilter
out = sys.argv[1]
W, H = 2560, 1600
rng = np.random.default_rng(39)

def smooth_noise(w, h, cell):
    g = rng.random((h // cell + 3, w // cell + 3)).astype(np.float32)
    im = Image.fromarray((g * 255).astype(np.uint8)).resize(((w // cell + 3) * cell, (h // cell + 3) * cell), Image.BICUBIC)
    im = im.filter(ImageFilter.GaussianBlur(cell * 0.35))
    a = np.asarray(im, dtype=np.float32)[:h, :w] / 255
    return a

def fbm(cell, octaves):
    v = np.zeros((H, W), np.float32); amp = 1.0; tot = 0
    for _ in range(octaves):
        v += amp * smooth_noise(W, H, max(4, cell)); tot += amp; amp *= 0.5; cell //= 2
    return v / tot

y = np.linspace(0, 1, H, dtype=np.float32)[:, None]
x = np.linspace(0, 1, W, dtype=np.float32)[None, :]
stops = [(0.0, (118, 188, 245)), (0.45, (170, 216, 252)), (0.75, (205, 233, 255)), (1.0, (226, 242, 255))]
sky = np.zeros((H, 1, 3), np.float32)
for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
    m = ((y >= p0) & (y <= p1))[..., 0]
    tt = ((y[m] - p0) / (p1 - p0))[..., None] if False else ((y - p0) / (p1 - p0))
    sky[m] = (np.array(c0) + (np.array(c1) - np.array(c0)) * tt[m][..., None])[:, None, :] if False else sky[m]
for i in range(H):
    yy = i / (H - 1)
    for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
        if p0 <= yy <= p1:
            k = (yy - p0) / (p1 - p0); sky[i, 0] = np.array(c0) + (np.array(c1) - np.array(c0)) * k; break
sky = np.broadcast_to(sky, (H, W, 3)).copy()
d = np.sqrt((x - 0.8) ** 2 + ((y - 0.1) * 1.7) ** 2)
sky += (np.exp(-d * 4.2) * 42)[..., None] * np.array([0.9, 0.95, 0.6])

n = fbm(420, 6)
band = np.clip((y - 0.42) / 0.35, 0, 1) ** 0.9 * 0.95 + 0.35 * np.exp(-((y - 0.24) / 0.07) ** 2) * (x > 0.0)
dens = np.clip((n - 0.5) * 3.2 + band - 0.55, 0, 1)
dens = np.asarray(Image.fromarray((dens * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6)), np.float32) / 255
# Self shadow: compare with density a little higher up (light comes from above).
shift = 26
above = np.vstack([np.zeros((shift, W), np.float32), dens[:-shift]])
shadow = np.clip((dens - above) * 1.8, 0, 1)
white = np.array([255, 255, 255], np.float32); under = np.array([196, 214, 236], np.float32)
cloud = white + (under - white) * shadow[..., None]
alpha = np.clip(dens * 1.35, 0, 1)[..., None]
img = np.clip(sky * (1 - alpha) + cloud * alpha, 0, 255).astype(np.uint8)
im = Image.fromarray(img).filter(ImageFilter.GaussianBlur(0.8))
im.save(f'{out}/sky.webp', quality=84, method=6)
im.resize((1280, 800), Image.LANCZOS).save(f'{out}/sky-1280.webp', quality=82, method=6)
im.crop((640, 0, 1920, 1600)).resize((800, 1000), Image.LANCZOS).save(f'{out}/sky-mobile.webp', quality=80, method=6)
print('ok')
