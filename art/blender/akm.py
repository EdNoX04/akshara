"""
The .akm model file the site loads (read by components/journey/engine/assets.ts).

gzip( uint32 header length | JSON header | parts ). Each part's numbers are laid
out so that gzip finds the pattern: one component at a time, each value as the
difference from the one before, low bytes first and then high bytes.
Rewrite old files in place: blender -b --python art/blender/akm.py -- public/models/*.akm
"""
import gzip, json, sys
import numpy as np


def planes(a, size):
    """Split little-endian integers into byte planes."""
    b = np.frombuffer(a.astype({2: "<u2", 4: "<u4"}[size]).tobytes(), np.uint8).reshape(-1, size)
    return b.T.tobytes()


def delta(a):
    return np.diff(a.astype(np.int64), prepend=0)


def pack(head, parts):
    """parts: (pos uint16 n×3, normal int8 n×3, baked uint8 n×2, index uint32)"""
    blobs = []
    for pos, nor, bak, idx in parts:
        for c in range(3):
            blobs.append(planes(delta(pos[:, c]) & 0xFFFF, 2))
        for c in range(3):
            blobs.append((delta(nor[:, c]) & 0xFF).astype(np.uint8).tobytes())
        for c in range(2):
            blobs.append((delta(bak[:, c]) & 0xFF).astype(np.uint8).tobytes())
        d = delta(idx)
        blobs.append(planes(((d << 1) ^ (d >> 63)) & 0xFFFFFFFF, 4))
    h = json.dumps(dict(v=2, parts=head), separators=(",", ":")).encode()
    return gzip.compress(len(h).to_bytes(4, "little") + h + b"".join(blobs), 9, mtime=0)


if __name__ == "__main__" and "--" in sys.argv:
    for path in sys.argv[sys.argv.index("--") + 1:]:
        raw = gzip.open(path).read()
        n = int.from_bytes(raw[:4], "little")
        h = json.loads(raw[4:4 + n])
        if h.get("v") == 2:
            continue
        o, parts = 4 + n, []
        for p in h["parts"]:
            v, k = p["verts"], p["index"]
            pos = np.frombuffer(raw, "<u2", v * 4, o).reshape(-1, 4)[:, :3]; o += v * 8
            nor = np.frombuffer(raw, np.int8, v * 4, o).reshape(-1, 4)[:, :3]; o += v * 4
            bak = np.frombuffer(raw, np.uint8, v * 4, o).reshape(-1, 4)[:, :2]; o += v * 4
            idx = np.frombuffer(raw, "<u4", k, o); o += k * 4
            parts.append((pos, nor, bak, idx))
        out = pack(h["parts"], parts)
        open(path, "wb").write(out)
        print(f"{path}: {len(out) // 1024} KB")
