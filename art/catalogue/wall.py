"""
The height of a hand-floated plaster wall, one tile that repeats without a seam
(public/textures/wall.webp). The first page lights it with the visitor's lamp.

  blender -b --factory-startup -P art/catalogue/wall.py -- public/textures/wall.webp
"""
import os
import sys

import bpy
import numpy as np

N = 768
rng = np.random.default_rng(11)


def cloud(p, sx=1.0, sy=1.0, lo=0.0, hi=1e9):
    f = np.fft.fft2(rng.standard_normal((N, N)))
    y = np.fft.fftfreq(N)[:, None] * N * sy
    x = np.fft.fftfreq(N)[None, :] * N * sx
    r = np.sqrt(x * x + y * y); r[0, 0] = 1
    a = np.fft.ifft2(f / r ** p * (r > lo) * (r < hi)).real
    a -= a.mean()
    return a / a.std()


v = 0.50 * cloud(1.9, lo=2) + 0.42 * cloud(1.55, 0.55, 1.9, lo=6) + 0.17 * cloud(0.9, lo=40, hi=170)
pits = cloud(1.0, lo=30, hi=120)
v -= 0.9 * np.clip(pits - 2.2, 0, 1)            # where a grain of sand has dropped out
v = np.clip(0.5 + v / v.std() * 0.15, 0, 1)
px = np.ones((N, N, 4), np.float32); px[..., :3] = v[..., None]
im = bpy.data.images.new("wall", N, N, alpha=False); im.colorspace_settings.name = "Non-Color"
im.pixels.foreach_set(px.ravel()); im.file_format = "WEBP"
out = os.path.abspath(sys.argv[sys.argv.index("--") + 1])
im.save(filepath=out, quality=90)
print("WALL", os.path.getsize(out) // 1024, "KB")
