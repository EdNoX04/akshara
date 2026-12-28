"""A tile of washed plaster, for the ochre walls on the inner pages (public/textures/plaster.webp)."""
import numpy as np, pathlib, subprocess, sys, struct, zlib
rng = np.random.default_rng(7); N = 768
def cloud(p, sx=1.0, sy=1.0):
    # noise shaped in the frequency domain repeats without a seam
    f = np.fft.fft2(rng.standard_normal((N, N)))
    y = np.fft.fftfreq(N)[:, None] * N * sy; x = np.fft.fftfreq(N)[None, :] * N * sx
    r = np.sqrt(x*x + y*y); r[0, 0] = 1
    a = np.fft.ifft2(f / r**p).real; a -= a.mean(); return a / a.std()
v = 0.66*cloud(1.75) + 0.14*cloud(1.3, 1.5, 0.8) + 0.24*cloud(0.35)
v = np.clip(128 + 14*v, 60, 200).astype(np.uint8)
raw = b"".join(b"\0" + v[i].tobytes() for i in range(N))
def chunk(t, d): return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))
png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", N, N, 8, 0, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
pathlib.Path(sys.argv[1]).write_bytes(png)
