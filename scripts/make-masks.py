# Segments the raster logo into flat colour regions for tracing.
import sys
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
W, H = im.size
S = 3  # upscale for smoother tracing
big = im.resize((W*S, H*S), Image.LANCZOS)
px = big.load()
masks = {k: Image.new('L', big.size, 255) for k in ['peak', 'ribbon', 'base', 'sky', 'top']}
mp = {k: m.load() for k, m in masks.items()}
for y in range(H*S):
    for x in range(W*S):
        r, g, b = px[x, y]
        oy = y / S
        if r > 246 and g > 246 and b > 246:
            continue  # background (pure white)
        if oy < 540:  # symbol
            if r < 40 and b < 200 and g < 110:
                mp['base'][x, y] = 0
            elif r > 150 and g > 200:
                mp['ribbon'][x, y] = 0
            elif b > 200:
                mp['peak'][x, y] = 0
            else:
                mp['base'][x, y] = 0
        elif oy < 690:
            if b > 180 and r < 80 and g > 80:
                mp['sky'][x, y] = 0
            elif r < 80 and b < 170:
                mp['top'][x, y] = 0
        else:
            if r < 120 and g < 120:
                mp['top'][x, y] = 0
for k, m in masks.items():
    m = m.filter(ImageFilter.MedianFilter(5))
    m.save(f'{out}/{k}.png')
print('ok')
