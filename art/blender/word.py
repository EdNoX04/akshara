"""
Akshara · the word अक्षर (அக்ஷர in Tamil) as gold leaf laid over a relief.

The work it copies is Thanjavur gilding and South Indian temple jewellery: the
letter is built up on the wall, a border and a groove are pressed round it, the
face rises to a ridge, a row of grains (rava) runs along the edge, and gold
leaf goes over all of it.

A browser cannot trace light well enough to make that look like gold, so
Blender does it here, once for each of seven lamps along an arc above the word,
and once for the light of the room. The page adds the pictures together in
proportions it works out afresh for every pixel, from where the visitor's lamp
is. The highlights and the shadows on the wall are traced, and they still move.

  blender -b --factory-startup -P art/blender/word.py -- dv public/word
  blender -b --factory-startup -P art/blender/word.py -- ta public/word

Writes, in two sizes (-l and -s): <script>-gold-0..6, the gold by each lamp;
-gold-sky, by the room; -wall-0..2, the shadows, three lamps to a picture;
-tint, the gold's own colour; -mask, where the gold is. `--width 700 --spp 24`
is a quick look. Traced frames are kept in art/out/word.
"""

import argparse
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument("script", choices=["dv", "ta"])
ap.add_argument("out")
ap.add_argument("--width", type=int, default=1760)
ap.add_argument("--spp", type=int, default=96)
ap.add_argument("--quality", type=int, default=76)
ap.add_argument("--resume", action="store_true", help="keep the frames an interrupted run has finished")
ap.add_argument("--reuse", action="store_true", help="pack the frames that are already traced")
args = ap.parse_args(sys.argv[sys.argv.index("--") + 1:])

WORD = 2.3                     # the word's width in the page's units
MARGIN = 0.2                   # wall round it, for the shadows
DIST = 5.25                    # about where the page's camera stands
BOLD = {"dv": 0.0045, "ta": 0.0075}[args.script]
LAMPS = [-2.1, -1.35, -0.65, 0.0, 0.65, 1.35, 2.1]   # sideways, for 0.95 up and 0.95 out
work = os.path.join(HERE, "..", "out", "word", args.script)
os.makedirs(work, exist_ok=True)
os.makedirs(args.out, exist_ok=True)
rng = np.random.default_rng(4)

# ---------------------------------------------------------------- the outline


def flatten(glyphs):
    loops = []
    for g in glyphs:
        cur, p0 = [], None
        for s in g["segs"]:
            k, pts = s[0], [np.array(p, float) for p in s[1:]]
            t = np.linspace(0, 1, 17)[1:, None]
            if k == "M":
                cur, p0 = [pts[0]], pts[0]
            elif k == "L":
                cur.append(pts[0]); p0 = pts[0]
            elif k == "Q":
                cur += list((1 - t) ** 2 * p0 + 2 * t * (1 - t) * pts[0] + t * t * pts[1]); p0 = pts[1]
            elif k == "C":
                cur += list((1 - t) ** 3 * p0 + 3 * t * (1 - t) ** 2 * pts[0] + 3 * t * t * (1 - t) * pts[1] + t ** 3 * pts[2]); p0 = pts[2]
            elif k == "Z":
                loops.append(np.array(cur)); cur = []
    return loops


def fill(loops, lo, h, H, W):
    """Which cells lie inside, by the non-zero rule."""
    A = np.concatenate(loops)
    B = np.concatenate([np.roll(l, -1, 0) for l in loops])
    m = np.zeros((H, W), bool)
    xs = lo[0] + (np.arange(W) + 0.5) * h
    for r in range(H):
        y = lo[1] + (r + 0.5) * h
        c = (A[:, 1] <= y) != (B[:, 1] <= y)
        if c.any():
            a, b = A[c], B[c]
            x = a[:, 0] + (y - a[:, 1]) / (b[:, 1] - a[:, 1]) * (b[:, 0] - a[:, 0])
            o = np.argsort(x)
            cum = np.concatenate([[0], np.cumsum(np.where(b[:, 1] > a[:, 1], 1, -1)[o])])
            m[r] = cum[np.searchsorted(x[o], xs)] != 0
    return m


def reach(m, R):
    """How far each True cell is from the nearest False one, up to R cells."""
    H, W = m.shape
    g = np.zeros((H, W), np.float32)
    run = np.full(W, R * 2.0, np.float32)
    for r in range(H):
        run = np.where(m[r], run + 1, 0); g[r] = run
    run = np.full(W, R * 2.0, np.float32)
    for r in range(H - 1, -1, -1):
        run = np.where(m[r], run + 1, 0); g[r] = np.minimum(g[r], run)
    g = np.minimum(g, R * 2) ** 2
    best = g.copy()
    for d in range(1, R + 1):
        best[:, d:] = np.minimum(best[:, d:], g[:, :-d] + d * d)
        best[:, :-d] = np.minimum(best[:, :-d], g[:, d:] + d * d)
    return np.sqrt(best)


def blur(a, n):
    for _ in range(n):
        a = (np.roll(a, 1, 0) + 2 * a + np.roll(a, -1, 0)) / 4
        a = (np.roll(a, 1, 1) + 2 * a + np.roll(a, -1, 1)) / 4
    return a


def contour(f, level):
    """The closed lines along which f = level."""
    v = f - level
    s = v > 0
    code = s[:-1, :-1] * 1 + s[:-1, 1:] * 2 + s[1:, 1:] * 4 + s[1:, :-1] * 8
    hx = lambda r, c: (c + v[r, c] / (v[r, c] - v[r, c + 1]), r)
    vy = lambda r, c: (c, r + v[r, c] / (v[r, c] - v[r + 1, c]))
    T = {1: [(3, 0)], 2: [(0, 1)], 3: [(3, 1)], 4: [(1, 2)], 5: [(3, 2), (1, 0)], 6: [(0, 2)], 7: [(3, 2)], 8: [(2, 3)], 9: [(2, 0)], 10: [(0, 3), (2, 1)], 11: [(2, 1)], 12: [(1, 3)], 13: [(1, 0)], 14: [(0, 3)]}
    nxt, pos = {}, {}
    for r, c in zip(*np.nonzero((code > 0) & (code < 15))):
        E = {0: ("h", r, c), 1: ("v", r, c + 1), 2: ("h", r + 1, c), 3: ("v", r, c)}
        for a, b in T[int(code[r, c])]:
            nxt[E[a]] = E[b]
            for k in (E[a], E[b]):
                if k not in pos:
                    pos[k] = hx(k[1], k[2]) if k[0] == "h" else vy(k[1], k[2])
    out = []
    while nxt:
        k, l = next(iter(nxt)), []
        while k in nxt:
            l.append(pos[k]); k = nxt.pop(k)
        if len(l) > 40:
            out.append(np.array(l))
    return out


loops = flatten(json.load(open(os.path.join(HERE, "..", "glyphs", f"word-{args.script}.json")))["glyphs"])
P = np.concatenate(loops)
mid, span = (P.min(0) + P.max(0)) / 2, P.max(0) - P.min(0)
k = WORD / span[0]
loops = [(l - mid) * k for l in loops]
size = span * k + 2 * MARGIN
W, H = args.width, int(round(args.width * size[1] / size[0] / 2) * 2)
S = os.path.join(work, "")
LAYERS = [f"lamp-{i}" for i in range(len(LAMPS))] + ["sky"]


def trace():
    h = size[0] / (W * 1.05)
    gw, gh = int(size[0] / h), int(size[1] / h)
    lo = -size / 2
    # twice as fine first, so that slanted edges come out straight
    m = fill(loops, lo, h / 2, gh * 2, gw * 2)
    R = int(0.12 / (h / 2))
    d = (reach(m, R) - reach(~m, R)) * (h / 2) + BOLD
    d = d.reshape(gh, 2, gw, 2).mean((1, 3))

    # a flat border, a fine groove, then the face rising to its ridge
    e = np.clip(d / 0.010, 0, 1)
    z = np.where(d > 0, 0.034 * np.sqrt(np.clip(1 - (1 - e) ** 2, 0, 1)), 0)
    z = np.where(d > 0.012, 0.034 - 0.010 * np.clip((d - 0.012) / 0.0035, 0, 1), z)
    z = np.where(d > 0.0155, np.minimum(0.024 + (d - 0.0155) * 1.5, 0.031 + (d - 0.0155) * 1.1), z)
    z = blur(z, 2)

    def noise(cells):
        g = rng.random((int(cells * gh / gw) + 3, cells + 3)).astype(np.float32)
        yy, xx = np.linspace(0, g.shape[0] - 2.01, gh), np.linspace(0, g.shape[1] - 2.01, gw)
        i, j = yy.astype(int), xx.astype(int)
        f, q = (yy - i)[:, None], (xx - j)[None]
        f, q = f * f * (3 - 2 * f), q * q * (3 - 2 * q)
        return (g[i][:, j] * (1 - q) + g[i][:, j + 1] * q) * (1 - f) + (g[i + 1][:, j] * (1 - q) + g[i + 1][:, j + 1] * q) * f - 0.5
    # the hand wavers, and leaf shows every waver
    z += np.where(d > 0, 0.0085 * noise(38) + 0.0036 * noise(120), 0) * np.clip(d / 0.02, 0, 1)

    # rava: grains soldered along the edge
    off, rad, gap, grains = 0.0125, 0.0077, 0.0172, 0
    gold = d.copy()
    for l in contour(blur(d, 3), -off):
        q = np.concatenate([l, l[:1]])
        s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(q, axis=0).T))])
        n = max(3, int(round(s[-1] * h / gap)))
        for t in np.arange(n) * s[-1] / n:
            cx, cy, r = np.interp(t, s, q[:, 0]), np.interp(t, s, q[:, 1]), rad * (1 + rng.uniform(-0.05, 0.05)) / h
            box = np.s_[int(cy - r) - 1:int(cy + r) + 3, int(cx - r) - 1:int(cx + r) + 3]
            yy, xx = np.mgrid[box]
            dd = np.hypot(xx - cx, yy - cy) / r
            z[box] = np.maximum(z[box], np.where(dd < 1, rad * (0.5 + np.sqrt(np.clip(1 - dd ** 2, 0, 1))), 0))
            gold[box] = np.maximum(gold[box], (1 - dd) * r * h)
            grains += 1
    print(f"WORD {args.script}: {gw}x{gh} cells, {grains} grains", flush=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    co = np.empty((gh * gw, 3), np.float32)
    X, Y = np.meshgrid(lo[0] + (np.arange(gw) + 0.5) * h, lo[1] + (np.arange(gh) + 0.5) * h)
    co[:, 0], co[:, 1], co[:, 2] = X.ravel(), Y.ravel(), z.ravel()
    idx = np.arange(gh * gw, dtype=np.int32).reshape(gh, gw)
    q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new("relief")
    me.vertices.add(len(co)); me.vertices.foreach_set("co", co.ravel())
    me.loops.add(q.size); me.loops.foreach_set("vertex_index", q.ravel())
    me.polygons.add(len(q)); me.polygons.foreach_set("loop_start", np.arange(0, q.size, 4, dtype=np.int32))
    me.update(calc_edges=True); me.shade_smooth()
    me.attributes.new("gold", "FLOAT", "POINT").data.foreach_set("value", gold.ravel().astype(np.float32))
    relief = bpy.data.objects.new("relief", me); sc.collection.objects.link(relief)
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -0.0005)); plain = bpy.context.object

    mat = bpy.data.materials.new("leaf"); mat.use_nodes = True
    nt = mat.node_tree; N, L = nt.nodes, nt.links
    bs = N["Principled BSDF"]
    at = N.new("ShaderNodeAttribute"); at.attribute_name = "gold"
    tc = N.new("ShaderNodeTexCoord")

    def ramp(src, a, b, c, e):
        r = N.new("ShaderNodeMapRange")
        for i, v in enumerate((a, b, c, e)):
            r.inputs[i + 1].default_value = v
        L.new(src, r.inputs[0]); return r.outputs[0]

    def cloud(scale, detail=4, rough=0.55, dist=0.0):
        t = N.new("ShaderNodeTexNoise")
        for key, v in (("Scale", scale), ("Detail", detail), ("Roughness", rough), ("Distortion", dist)):
            t.inputs[key].default_value = v
        L.new(tc.outputs["Object"], t.inputs["Vector"]); return t.outputs[0]

    def mix(f, a, b, kind="RGBA"):
        x = N.new("ShaderNodeMix"); x.data_type = kind; L.new(f, x.inputs[0])
        for v, i in ((a, 6 if kind == "RGBA" else 2), (b, 7 if kind == "RGBA" else 3)):
            if isinstance(v, tuple): x.inputs[i].default_value = (*v, 1)
            elif isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: L.new(v, x.inputs[i])
        return x.outputs[2 if kind == "RGBA" else 0]

    on = ramp(at.outputs["Fac"], -0.0008, 0.0012, 0, 1)
    worn = ramp(cloud(34, 8, 0.72, 0.4), 0.625, 0.70, 0, 1)      # where the red clay under the leaf shows
    leaf = mix(worn, mix(ramp(cloud(9, 3), 0.3, 0.7, 0, 1), (1.0, 0.60, 0.19), (1.0, 0.70, 0.29)), (0.23, 0.050, 0.022))
    L.new(mix(on, (0.42, 0.224, 0.141), leaf), bs.inputs["Base Color"])
    mu = N.new("ShaderNodeMath"); mu.operation = "MULTIPLY"
    L.new(on, mu.inputs[0]); L.new(ramp(worn, 0, 1, 1, 0.15), mu.inputs[1]); L.new(mu.outputs[0], bs.inputs["Metallic"])
    L.new(mix(on, 1.0, ramp(cloud(22, 5), 0.3, 0.7, 0.17, 0.34), "FLOAT"), bs.inputs["Roughness"])
    L.new(mix(on, 0.0, 0.5, "FLOAT"), bs.inputs["Specular IOR Level"])
    bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 0.35; bp.inputs["Distance"].default_value = 0.004
    L.new(mix(on, 0.5, cloud(48, 6, 0.62, 1.2), "FLOAT"), bp.inputs["Height"]); L.new(bp.outputs[0], bs.inputs["Normal"])
    me.materials.append(mat)
    wall = bpy.data.materials.new("wall"); wall.use_nodes = True
    wb = wall.node_tree.nodes["Principled BSDF"]
    wb.inputs["Base Color"].default_value = (0.42, 0.224, 0.141, 1); wb.inputs["Roughness"].default_value = 1; wb.inputs["Specular IOR Level"].default_value = 0
    plain.data.materials.append(wall)

    # the room: bright above, dark below, with a tall window each side for the gold to find
    w = bpy.data.worlds.new("room"); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    wn, wl = w.node_tree.nodes, w.node_tree.links
    geo = wn.new("ShaderNodeTexCoord"); sep = wn.new("ShaderNodeSeparateXYZ"); wl.new(geo.outputs["Generated"], sep.inputs[0])
    cr = wn.new("ShaderNodeValToRGB"); wl.new(sep.outputs["Y"], cr.inputs[0])
    cr.color_ramp.elements[0].position = 0.0; cr.color_ramp.elements[0].color = (0.05, 0.022, 0.012, 1)
    cr.color_ramp.elements[1].position = 0.8; cr.color_ramp.elements[1].color = (1.0, 0.80, 0.58, 1)
    wl.new(cr.outputs[0], bg.inputs[0])

    def lamp(at_, wide, power, colour=(1, 0.86, 0.68), tall=None):
        l = bpy.data.lights.new("lamp", "AREA"); l.energy = power; l.color = colour
        l.shape = "ELLIPSE" if tall is None else "RECTANGLE"; l.size = wide; l.size_y = tall or wide
        o = bpy.data.objects.new("lamp", l); o.location = at_
        o.rotation_euler = (-Vector(at_)).to_track_quat("-Z", "Y").to_euler()
        sc.collection.objects.link(o); return o

    arc = []
    for x in LAMPS:
        v = Vector((x, 0.95, 0.95)).normalized() * 4.6
        arc.append(lamp(tuple(v), 1.5, 300))
    windows = [lamp((-4.6, 0.4, 2.2), 0.7, 46, (1, 0.82, 0.62), 4.0), lamp((4.4, 0.8, 1.9), 0.5, 40, (1, 0.74, 0.5), 4.0)]

    cam = bpy.data.cameras.new("cam"); eye = bpy.data.objects.new("cam", cam); sc.collection.objects.link(eye); sc.camera = eye
    eye.location = (0, 0, DIST); cam.sensor_fit = "HORIZONTAL"; cam.angle = 2 * math.atan(size[0] / 2 / DIST)
    r = sc.render
    r.engine = "CYCLES"; sc.cycles.use_denoising = True; r.use_persistent_data = False; sc.cycles.use_auto_tile = True; sc.cycles.tile_size = 1024; sc.cycles.denoising_use_gpu = True
    pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "METAL"; pr.get_devices()
    for v in pr.devices: v.use = v.type == "METAL"
    sc.cycles.device = "GPU"
    r.image_settings.file_format = "OPEN_EXR"; r.image_settings.color_depth = "16"; r.image_settings.color_mode = "RGB"

    def shoot(name, spp, scale=1.0, denoise=True):
        if args.resume and os.path.exists(S + name + ".exr"):
            return
        r.resolution_x, r.resolution_y = int(W * scale), int(H * scale)
        sc.cycles.samples = spp; sc.cycles.use_denoising = denoise
        r.filepath = S + name + ".exr"; bpy.ops.render.render(write_still=True)
        print("  traced", name, flush=True)

    def light(name):
        for i, o in enumerate(arc): o.hide_render = name != f"lamp-{i}"
        for o in windows: o.hide_render = name != "sky"
        bg.inputs[1].default_value = 0.55 if name == "sky" else 0.0

    for name in LAYERS:
        light(name); shoot(name, args.spp)
    relief.hide_render = True
    for name in LAYERS:
        light(name); shoot("plain-" + name, 48, 0.25)
    # where the gold is, seen from the same place
    relief.hide_render = False; plain.hide_render = True
    for o in arc + windows: o.hide_render = True
    bg.inputs[1].default_value = 0
    em = N.new("ShaderNodeEmission"); L.new(on, em.inputs[0]); L.new(em.outputs[0], N["Material Output"].inputs[0])
    shoot("mask", 32, denoise=False)


def read(name):
    im = bpy.data.images.load(S + name + ".exr"); im.colorspace_settings.name = "Non-Color"
    a = np.empty(im.size[0] * im.size[1] * im.channels, np.float32); im.pixels.foreach_get(a)
    a = a.reshape(im.size[1], im.size[0], im.channels)[:, :, :3]
    bpy.data.images.remove(im); return a


def grow(a, w, rounds=7):
    """Carry the values where w is 1 outwards into where it is 0, so nothing bleeds in at the edges."""
    pyr = [(a * w[..., None], w)]
    for _ in range(rounds):
        p, q = pyr[-1]
        p = np.pad(p, ((0, p.shape[0] % 2), (0, p.shape[1] % 2), (0, 0))); q = np.pad(q, ((0, q.shape[0] % 2), (0, q.shape[1] % 2)))
        pyr.append((p[::2, ::2] + p[1::2, ::2] + p[::2, 1::2] + p[1::2, 1::2], q[::2, ::2] + q[1::2, ::2] + q[::2, 1::2] + q[1::2, 1::2]))
    up = pyr[-1][0] / np.maximum(pyr[-1][1], 1e-6)[..., None]
    for p, q in reversed(pyr[:-1]):
        up = np.repeat(np.repeat(up, 2, 0), 2, 1)[:p.shape[0], :p.shape[1]]
        f = np.clip(q, 0, 1)[..., None]
        up = np.where(q[..., None] > 1e-4, p / np.maximum(q, 1e-4)[..., None], up) * f + up * (1 - f)
    return up


def shrink(a, n):
    h, w = a.shape[0] // n * n, a.shape[1] // n * n
    return a[:h, :w].reshape(h // n, n, w // n, n, -1).mean((1, 3))


def write(name, a, quality):
    """0..1 values straight to webp, no colour management in the way."""
    h, w = a.shape[:2]
    a = a.reshape(h, w, -1)
    px = np.ones((h, w, 4), np.float32); px[..., :3] = a if a.shape[2] == 3 else a[..., :1]
    im = bpy.data.images.new("x", w, h, float_buffer=False, alpha=False); im.colorspace_settings.name = "Non-Color"
    im.pixels.foreach_set(np.clip(px, 0, 1).ravel()); im.file_format = "WEBP"
    path = os.path.join(args.out, f"{args.script}-{name}.webp")
    im.save(filepath=path, quality=quality); bpy.data.images.remove(im)
    return os.path.getsize(path)


def pack():
    Y = np.array([0.2126, 0.7152, 0.0722], np.float32)
    mask = np.clip(read("mask")[..., 0], 0, 1)
    inside, outside = (mask > 0.97).astype(np.float32), (mask < 0.02).astype(np.float32)
    total, tint, gold, wall = 0, 0, {}, {}
    for name in LAYERS:
        a, b = read(name), read("plain-" + name)
        ref = float((b @ Y).mean())
        y = np.repeat(np.repeat(b @ Y, 4, 0), 4, 1); y = blur(np.pad(y, ((0, max(0, H - y.shape[0])), (0, max(0, W - y.shape[1]))), mode="edge")[:H, :W], 6)
        shade = grow((a @ Y / y)[..., None], outside)[..., 0]
        g = grow(a / ref, inside)
        gold[name], wall[name] = g @ Y, shade
        tint = tint + g
        print(f"  {name}: gold mean {gold[name][mask > .97].mean():.2f} p99 {np.percentile(gold[name][mask > .97], 99):.1f}, shadow down to {shade.min():.2f}")
    tint = tint / np.maximum(tint @ Y, 1e-4)[..., None]
    for size_, n in (("l", 1), ("s", 2)):
        total = 0
        for name in LAYERS:
            # the eye is finer in the dark: store the fourth root, over a range of 16
            v = np.clip(shrink(gold[name][..., None], n) / 16, 0, 1) ** 0.25
            total += write(f"gold-{name.replace('lamp-', '')}-{size_}", v, args.quality)
        order = LAYERS + ["sky"]
        for i in range(3):
            v = np.concatenate([shrink(wall[x][..., None], n * 2) for x in order[i * 3:i * 3 + 3]], -1)
            total += write(f"wall-{i}-{size_}", v / 1.25, 82)
        total += write(f"tint-{size_}", shrink(tint, n * 2) / 4, 82)
        total += write(f"mask-{size_}", shrink(mask[..., None], n), 88)
        print(f"PACKED {args.script}-{size_}: {W // n}x{H // n}, {total / 1024:.0f} KB; plane {size[0]:.4f} x {size[0] * H / W:.4f}", flush=True)


if not args.reuse:
    trace()
pack()
