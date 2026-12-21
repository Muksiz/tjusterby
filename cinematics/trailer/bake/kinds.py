# The map's land kinds (public/map/main/ground.png: the red channel is the kind's index in meta.json's ground.kinds,
# one pixel a map unit from ground.x0, z0) in a box, every `step` units, as one byte each, row by row (z), to stdout.
# usage: python3 -I kinds.py <ground.png> <x0> <z0> <step> <w> <h> <gx0> <gz0>
import sys
from PIL import Image

png, x0, z0, step, w, h, gx0, gz0 = sys.argv[1], *map(float, sys.argv[2:])
im = Image.open(png)
red = im.getchannel('R').load()
W, H = im.size
out = bytearray()
for j in range(int(h)):
    for i in range(int(w)):
        px = int(x0 + i * step - gx0)
        pz = int(z0 + j * step - gz0)
        out.append(red[px, pz] if 0 <= px < W and 0 <= pz < H else 0)
sys.stdout.buffer.write(bytes(out))
