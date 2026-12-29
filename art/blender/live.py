"""
Akshara · the live 3D pieces, built in Blender and exported for the website.

The page draws these in real time (three.js), so they can turn, swing and
answer the pointer. Blender does what a browser cannot: it models them, and it
bakes each vertex's ambient shadow (Cycles AO) and its edge wear into the mesh.

  lotus     the heart of the lotus: pod, seeds and stamens (the petals open in
            the page's own shader, so each can answer the pointer)
  cakra     Viṣṇu's wheel: twelve spokes, beaded rims, a crown of flames
  trisula   Śiva's trident with its red cloth and nāga; the ḍamaru and its two
            strikers are separate parts, so it can be played
  phone     a plain phone body; the page puts the app's own screen on it
  dipa      an oil lamp of fired clay, with its oil and its wick

Run (Blender 5.x), all of them or one:
  blender -b -P art/blender/live.py -- --out public/models
  blender -b -P art/blender/live.py -- --only cakra --out public/models --preview art/out/live

Output: one gzipped .akm file per model. Layout: uint32 header length, a JSON
header, then per part: positions (uint16 x3, quantised to the part's bounds,
+pad), normals (int8 x3 +pad), AO and wear (uint8 x2 +pad), indices (uint32).
"""

import argparse
import gzip
import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.geometry import delaunay_2d_cdt

TAU = 2 * math.pi
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import akm  # noqa: E402  (the file format, beside this script)

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--only", default="", help="comma-separated models")
ap.add_argument("--out", default="public/models")
ap.add_argument("--preview", default="", help="also render a quick look of each model here")
ap.add_argument("--ao", type=int, default=64, help="AO samples")
args = ap.parse_args(argv)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------------------------------------------------------------- geometry helpers


def link(obj, coll=None):
    (coll or scene.collection).objects.link(obj)
    return obj


def finish_mesh(bm, name, smooth=True, sharp_angle=None):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        if sharp_angle is not None:
            me.set_sharp_from_angle(angle=sharp_angle)
    me.update()
    return bpy.data.objects.new(name, me)


def add_tube(bm, points, radii, sides=16, flat=1.0, up=Vector((0, 1, 0)), closed=False, cap=True):
    """Sweep a circle (squashed by `flat` along the second frame axis) along a path."""
    n = len(points)
    tans = []
    for i in range(n):
        if closed:
            t = points[(i + 1) % n] - points[i - 1]
        elif i == 0:
            t = points[1] - points[0]
        elif i == n - 1:
            t = points[-1] - points[-2]
        else:
            t = points[i + 1] - points[i - 1]
        tans.append(t.normalized())
    nrm = up.cross(tans[0])
    if nrm.length < 1e-6:
        nrm = Vector((1, 0, 0)).cross(tans[0])
    nrm.normalize()
    rings = []
    for i in range(n):
        if i > 0:
            axis = tans[i - 1].cross(tans[i])
            if axis.length > 1e-9:
                nrm = Matrix.Rotation(tans[i - 1].angle(tans[i]), 3, axis.normalized()) @ nrm
        b = tans[i].cross(nrm).normalized()
        r = radii[i]
        ring = []
        for k in range(sides):
            a = TAU * k / sides
            ring.append(bm.verts.new(points[i] + nrm * (math.cos(a) * r) + b * (math.sin(a) * r * flat)))
        rings.append(ring)
    last = n if closed else n - 1
    for i in range(last):
        A, B = rings[i], rings[(i + 1) % n]
        for k in range(sides):
            bm.faces.new((A[k], A[(k + 1) % sides], B[(k + 1) % sides], B[k]))
    if cap and not closed:
        for ring, p in ((rings[0], points[0]), (rings[-1], points[-1])):
            c = bm.verts.new(p)
            for k in range(sides):
                bm.faces.new((ring[k], ring[(k + 1) % sides], c))


def add_lathe(bm, profile, segments=96, matrix=Matrix()):
    """Revolve (r, z) points about Z. r = 0 points become poles."""
    rings = []
    for r, z in profile:
        if r < 1e-6:
            rings.append([bm.verts.new(matrix @ Vector((0, 0, z)))])
        else:
            rings.append([bm.verts.new(matrix @ Vector((r * math.cos(TAU * k / segments), r * math.sin(TAU * k / segments), z))) for k in range(segments)])
    for A, B in zip(rings, rings[1:]):
        if len(A) == 1 and len(B) == 1:
            continue
        if len(A) == 1:
            for k in range(segments):
                bm.faces.new((A[0], B[k], B[(k + 1) % segments]))
        elif len(B) == 1:
            for k in range(segments):
                bm.faces.new((A[k], A[(k + 1) % segments], B[0]))
        else:
            for k in range(segments):
                bm.faces.new((A[k], A[(k + 1) % segments], B[(k + 1) % segments], B[k]))


def add_sphere(bm, center, radius, scale=(1, 1, 1), segs=(20, 12)):
    m = Matrix.Translation(center) @ Matrix.Diagonal((*scale, 1.0))
    bmesh.ops.create_uvsphere(bm, u_segments=segs[0], v_segments=segs[1], radius=radius, matrix=m)


def petal_grid(bm, base, axis, inner, across, length, width, cup, bend, rib=0.006, nu=12, nv=22, tip_curl=0.0):
    """A lotus petal: broad, cupped, pointed, with a faint midrib."""
    grid = []
    for j in range(nv + 1):
        v = j / nv
        w = width * (0.3 * (1 - v) + 0.86 * math.sin(math.pi * v ** 0.72)) * (1 - v) ** 0.24
        row = []
        for i in range(nu + 1):
            u = -1 + 2 * i / nu
            x = u * w
            y = v * length
            z = cup * x * x + bend * v * v * length - rib * math.exp(-(u * 3.2) ** 2) * math.sin(math.pi * v)
            z += tip_curl * max(0.0, v - 0.7) ** 2 * length
            row.append(bm.verts.new(base + across * x + axis * y + inner * z))
        grid.append(row)
    for j in range(nv):
        for i in range(nu):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))


def petal_ring(bm, n, tilt, length, width, cup, bend, r0, z0, off=0.0, center=Vector((0, 0, 0)), tip_curl=0.0):
    up = Vector((0, 0, 1))
    for i in range(n):
        th = TAU * i / n + off
        rad = Vector((math.cos(th), math.sin(th), 0))
        tang = Vector((-math.sin(th), math.cos(th), 0))
        axis = up * math.cos(tilt) + rad * math.sin(tilt)
        inner = -rad * math.cos(tilt) + up * math.sin(tilt)
        petal_grid(bm, center + rad * r0 + up * z0, axis, inner, tang, length, width, cup, bend, tip_curl=tip_curl)


def with_mods(obj, sub=2, solid=0.0):
    if sub:
        m = obj.modifiers.new("Subdivision", "SUBSURF")
        m.levels = 1
        m.render_levels = sub
    if solid:
        m = obj.modifiers.new("Solidify", "SOLIDIFY")
        m.thickness = solid
        m.offset = 0
    return obj


# ---------------------------------------------------------------- parts and export

# A part is one mesh with one material, plus the point it turns about.
MODELS = {}


def part(model, obj, material, pivot=(0, 0, 0)):
    if obj.name not in scene.collection.objects:
        link(obj)
    MODELS.setdefault(model, []).append((obj, material, Vector(pivot)))
    return obj


def evaluated(obj):
    """The object with its modifiers applied, as a plain mesh in world space."""
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(obj.evaluated_get(dg), depsgraph=dg)
    me.transform(obj.matrix_world)
    return me


def wear(me):
    """How convex each vertex is: 0.5 flat, higher on edges, lower in hollows."""
    n = len(me.vertices)
    co = np.empty(n * 3, np.float32)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    no = np.empty(n * 3, np.float32)
    me.vertex_normals.foreach_get("vector", no)
    no = no.reshape(-1, 3)
    e = np.empty(len(me.edges) * 2, np.int32)
    me.edges.foreach_get("vertices", e)
    e = e.reshape(-1, 2)
    d = co[e[:, 1]] - co[e[:, 0]]
    ln = np.maximum(np.linalg.norm(d, axis=1), 1e-9)
    acc = np.zeros(n)
    cnt = np.zeros(n)
    np.add.at(acc, e[:, 0], -np.einsum("ij,ij->i", d, no[e[:, 0]]) / ln)
    np.add.at(acc, e[:, 1], np.einsum("ij,ij->i", d, no[e[:, 1]]) / ln)
    np.add.at(cnt, e[:, 0], 1)
    np.add.at(cnt, e[:, 1], 1)
    c = acc / np.maximum(cnt, 1)
    for _ in range(2):  # a little smoothing
        s = np.zeros(n)
        np.add.at(s, e[:, 0], c[e[:, 1]])
        np.add.at(s, e[:, 1], c[e[:, 0]])
        c = 0.5 * c + 0.5 * s / np.maximum(cnt, 1)
    return np.clip(0.5 + c * 1.4, 0, 1)


def bake(objs, distance):
    """Ambient shadow per vertex, with every part of the model in place."""
    if scene.world is None:
        scene.world = bpy.data.worlds.new("World")
    scene.world.light_settings.distance = distance
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "METAL"
    scene.render.engine = "CYCLES"
    scene.cycles.device = "GPU"
    scene.cycles.samples = args.ao
    for ob in objs:
        me = ob.data
        attr = me.color_attributes.new("ao", "FLOAT_COLOR", "POINT")
        me.color_attributes.active_color = attr
        if not me.materials:
            m = bpy.data.materials.new("bake")
            m.use_nodes = True
            me.materials.append(m)
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")


def export(model, distance=0.25):
    baked = []
    for obj, material, pivot in MODELS[model]:
        me = evaluated(obj)
        nob = link(bpy.data.objects.new(obj.name + "_x", me))
        baked.append((nob, material, pivot, obj.name))
        obj.hide_render = True
    bpy.context.view_layer.update()
    bake([b[0] for b in baked], distance)

    head, blobs, total, tris = [], [], 0, 0
    for nob, material, pivot, name in baked:
        me = nob.data
        me.calc_loop_triangles()
        nv, nl, nt = len(me.vertices), len(me.loops), len(me.loop_triangles)
        co = np.empty(nv * 3, np.float32)
        me.vertices.foreach_get("co", co)
        co = co.reshape(-1, 3) - np.array(pivot, np.float32)
        lv = np.empty(nl, np.int32)
        me.loops.foreach_get("vertex_index", lv)
        no = np.empty(nl * 3, np.float32)
        me.corner_normals.foreach_get("vector", no)
        no = no.reshape(-1, 3)
        tl = np.empty(nt * 3, np.int32)
        me.loop_triangles.foreach_get("loops", tl)
        ao = np.empty(nv * 4, np.float32)
        me.color_attributes["ao"].data.foreach_get("color", ao)
        ao = np.clip(ao.reshape(-1, 4)[:, 0], 0, 1)
        we = wear(me)
        # Blender is z-up, the page is y-up
        P = np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1)
        N = np.stack([no[:, 0], no[:, 2], -no[:, 1]], 1)
        lo, hi = P.min(0), P.max(0)
        span = np.maximum(hi - lo, 1e-6)
        q = np.round((P - lo) / span * 65535).astype(np.uint16)
        n8 = np.round(np.clip(N, -1, 1) * 127).astype(np.int8)
        rows = np.concatenate([lv[:, None], n8.astype(np.int32)], 1)
        uniq, inv = np.unique(rows, axis=0, return_inverse=True)
        idx = inv.reshape(-1)[tl].astype(np.uint32)
        vi = uniq[:, 0]
        n = len(uniq)
        pos = np.zeros((n, 4), np.uint16)
        pos[:, :3] = q[vi]
        nor = np.zeros((n, 4), np.int8)
        nor[:, :3] = uniq[:, 1:4]
        extra = np.zeros((n, 4), np.uint8)
        extra[:, 0] = np.round(ao[vi] * 255)
        extra[:, 1] = np.round(we[vi] * 255)
        blobs.append((pos[:, :3], nor[:, :3], extra[:, :2], idx))
        pv = (pivot[0], pivot[2], -pivot[1])
        head.append(dict(name=name, mat=material, pivot=[round(float(x), 5) for x in pv], lo=[float(x) for x in lo], span=[float(x) for x in span], verts=n, index=len(idx)))
        total += n
        tris += nt
        scene.collection.objects.unlink(nob)
    os.makedirs(args.out, exist_ok=True)
    path = os.path.join(args.out, model + ".akm")
    with open(path, "wb") as f:
        f.write(akm.pack(head, blobs))
    print(f"EXPORT {model}: {total} verts, {tris} tris, {os.path.getsize(path) / 1024:.0f} KB", flush=True)


# ---------------------------------------------------------------- flat shapes


def raster(loops, h, sub=5):
    """Coverage of the outlines (non-zero winding) on a grid of step h."""
    allp = np.concatenate(loops)
    lo = allp.min(0) - 4 * h
    hi = allp.max(0) + 4 * h
    W, H = [int(math.ceil(v)) for v in (hi - lo) / h]
    cov = np.zeros((H, W))
    A = np.concatenate(loops)
    B = np.concatenate([np.roll(l, -1, 0) for l in loops])
    for r in range(H * sub):
        y = lo[1] + (r + 0.5) * h / sub
        m = (A[:, 1] <= y) != (B[:, 1] <= y)
        a, b = A[m], B[m]
        if not len(a):
            continue
        x = a[:, 0] + (y - a[:, 1]) / (b[:, 1] - a[:, 1]) * (b[:, 0] - a[:, 0])
        w = np.where(b[:, 1] > a[:, 1], 1, -1)
        o = np.argsort(x)
        x, w = x[o], np.cumsum(w[o])
        row = cov[r // sub]
        for i in range(len(x) - 1):
            if w[i] != 0 and x[i + 1] > x[i]:
                u, v = (x[i] - lo[0]) / h, (x[i + 1] - lo[0]) / h
                i0, i1 = int(u), int(v)
                if i0 == i1:
                    row[i0] += (v - u) / sub
                else:
                    row[i0] += (i0 + 1 - u) / sub
                    row[i0 + 1:i1] += 1 / sub
                    row[i1] += (v - i1) / sub
    return np.clip(cov, 0, 1), lo


def blur(a, times=1):
    for _ in range(times):
        a = (np.roll(a, 1, 0) + 2 * a + np.roll(a, -1, 0)) / 4
        a = (np.roll(a, 1, 1) + 2 * a + np.roll(a, -1, 1)) / 4
    return a


def contours(f, lo, h, level=0.5):
    """Marching squares: the closed outlines of f > level (cell centres on the grid)."""
    g = f - level
    H, W = g.shape
    pts, nxt = {}, {}

    def cross(kind, r, c):
        key = (kind, r, c)
        if key not in pts:
            a = g[r, c]
            b = g[r, c + 1] if kind == "h" else g[r + 1, c]
            t = a / (a - b)
            x, y = (c + t, r) if kind == "h" else (c, r + t)
            pts[key] = np.array([lo[0] + (x + 0.5) * h, lo[1] + (y + 0.5) * h])
        return key

    s = g > 0
    code = s[:-1, :-1] * 1 + s[:-1, 1:] * 2 + s[1:, 1:] * 4 + s[1:, :-1] * 8
    for r, c in zip(*np.nonzero((code > 0) & (code < 15))):
        k = int(code[r, c])
        b, t = ("h", r, c), ("h", r + 1, c)
        l, rr = ("v", r, c), ("v", r, c + 1)
        table = {1: [(b, l)], 2: [(rr, b)], 3: [(rr, l)], 4: [(t, rr)], 5: [(b, l), (t, rr)], 6: [(t, b)], 7: [(t, l)],
                 8: [(l, t)], 9: [(b, t)], 10: [(l, t), (rr, b)], 11: [(rr, t)], 12: [(l, rr)], 13: [(b, rr)], 14: [(l, b)]}
        for p, q in table[k]:
            nxt[cross(*p)] = cross(*q)
    loops = []
    while nxt:
        k0 = next(iter(nxt))
        loop, k = [], k0
        while k in nxt:
            loop.append(pts[k])
            k = nxt.pop(k)
        if len(loop) > 12:
            loops.append(np.array(loop))
    return loops


def resample(loop, step):
    d = np.linalg.norm(np.roll(loop, -1, 0) - loop, axis=1)
    s = np.concatenate([[0], np.cumsum(d)])
    n = max(12, int(round(s[-1] / step)))
    t = np.linspace(0, s[-1], n, endpoint=False)
    P = np.concatenate([loop, loop[:1]])
    return np.stack([np.interp(t, s, P[:, 0]), np.interp(t, s, P[:, 1])], 1)


def plate(name, raw, wall, height, offsets=((0.0028, 1), (0.0075, 1), (0.015, 1), (0.027, 2)), gs=0.0155, back=0.8, step=0.0085):
    """
    A flat outline cast as a solid: straight walls and a raised face, front and
    back. `height(d, u)` gives the face's rise from d, the distance to the edge,
    and u, the shape a film takes when stretched over the outline and inflated.
    """
    h = 0.0025
    cov, lo = raster(raw, h)
    f = blur(cov, 2)
    loops = [resample(l, step) for l in contours(f, lo, h)]
    inside = f > 0.5
    # inflate: solve lap(u) = -1 inside, u = 0 outside (over-relaxed, checkerboard)
    u = np.zeros_like(f)
    yy, xx = np.indices(f.shape)
    red = ((xx + yy) % 2 == 0) & inside
    black = ((xx + yy) % 2 == 1) & inside
    om = 1.93
    for _ in range(420):
        for mask in (red, black):
            nb = np.roll(u, 1, 0) + np.roll(u, -1, 0) + np.roll(u, 1, 1) + np.roll(u, -1, 1)
            u = np.where(mask, u + om * ((nb + h * h) / 4 - u), u)
    u = np.maximum(u, 0)

    def sample(a, P):
        gx = np.clip((P[:, 0] - lo[0]) / h - 0.5, 0, a.shape[1] - 1.001)
        gy = np.clip((P[:, 1] - lo[1]) / h - 0.5, 0, a.shape[0] - 1.001)
        i, j = gx.astype(int), gy.astype(int)
        fx, fy = gx - i, gy - j
        return (a[j, i] * (1 - fx) + a[j, i + 1] * fx) * (1 - fy) + (a[j + 1, i] * (1 - fx) + a[j + 1, i + 1] * fx) * fy

    bpts = np.concatenate(loops)
    edges, base = [], 0
    for l in loops:
        n = len(l)
        edges += [(base + i, base + (i + 1) % n) for i in range(n)]
        base += n
    ea = bpts[[e[0] for e in edges]]
    eb = bpts[[e[1] for e in edges]]

    def dist(P):
        out = np.empty(len(P))
        ab = eb - ea
        L2 = np.maximum((ab ** 2).sum(1), 1e-12)
        for k in range(0, len(P), 512):
            q = P[k:k + 512, None, :]
            t = np.clip(((q - ea) * ab).sum(2) / L2, 0, 1)
            out[k:k + 512] = np.sqrt((((ea + ab * t[..., None]) - q) ** 2).sum(2)).min(1)
        return out

    # points just inside the edge, where the face changes fastest, then a grid
    pts = []
    for l in loops:
        tan = np.roll(l, -1, 0) - np.roll(l, 1, 0)
        tan /= np.maximum(np.linalg.norm(tan, axis=1, keepdims=True), 1e-9)
        nrm = np.stack([-tan[:, 1], tan[:, 0]], 1)
        if sample(f, l + nrm * 0.006).mean() < 0.5:
            nrm = -nrm
        for off, skip in offsets:
            q = (l + nrm * off)[::skip]
            ok = (sample(f, q) > 0.5) & (dist(q) > off * 0.93)
            pts.append(q[ok])
    x0, y0 = bpts.min(0)
    x1, y1 = bpts.max(0)
    G = np.array([(x0 + (i + 0.5 * (j % 2)) * gs, y0 + j * gs * 0.866) for j in range(int((y1 - y0) / (gs * 0.866)) + 1) for i in range(int((x1 - x0) / gs) + 1)])
    G = G[sample(f, G) > 0.9]
    G = G[dist(G) > offsets[-1][0] + gs * 0.55]
    pts.append(G)
    inner = np.concatenate(pts)
    V2 = [Vector(p) for p in np.concatenate([bpts, inner])]
    vo, _, fo, _, _, _ = delaunay_2d_cdt(V2, edges, [], 0, 1e-6)
    vo = np.array([tuple(v) for v in vo])
    tri = np.array([t for t in fo if len(t) == 3])
    tri = tri[sample(f, vo[tri].mean(1)) > 0.5]
    dd = dist(vo)
    z = height(dd, np.maximum(sample(u, vo), 0))
    z[dd < 1e-5] = 0

    bm = bmesh.new()
    used = np.unique(tri)
    front = {i: bm.verts.new((vo[i, 0], -(wall + z[i]), vo[i, 1])) for i in used}
    rear = {i: bm.verts.new((vo[i, 0], wall + z[i] * back, vo[i, 1])) for i in used}
    for a, b, c in tri:
        bm.faces.new((front[a], front[b], front[c]))
        bm.faces.new((rear[a], rear[c], rear[b]))
    # walls: wherever the front has an open edge
    fr = {v: i for i, v in front.items()}
    for e in list(bm.edges):
        if len(e.link_faces) == 1 and e.verts[0] in fr and e.verts[1] in fr:
            i, j = fr[e.verts[0]], fr[e.verts[1]]
            bm.faces.new((front[i], front[j], rear[j], rear[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    return bm, bpts


# ---------------------------------------------------------------- the lotus heart


def lotus():
    bm = bmesh.new()
    pod = [(0.0, -0.2), (0.03, -0.2), (0.05, -0.12), (0.082, -0.05), (0.112, 0.02), (0.124, 0.07), (0.126, 0.092), (0.12, 0.103), (0.106, 0.106), (0.0, 0.1)]
    add_lathe(bm, pod, segments=72)
    part("lotus", with_mods(finish_mesh(bm, "pod"), sub=1), "pod")
    bm = bmesh.new()
    seeds = [Vector((0, 0, 0))] + [Vector((0.044 * math.cos(TAU * k / 6), 0.044 * math.sin(TAU * k / 6), 0)) for k in range(6)]
    seeds += [Vector((0.086 * math.cos(TAU * (k + 0.5) / 11), 0.086 * math.sin(TAU * (k + 0.5) / 11), 0)) for k in range(11)]
    for sd in seeds:
        add_sphere(bm, sd + Vector((0, 0, 0.105)), 0.0125, scale=(1, 1, 0.8), segs=(12, 8))
    part("lotus", finish_mesh(bm, "seeds"), "seed")
    bm = bmesh.new()
    rng = np.random.default_rng(7)
    for k in range(120):
        th = TAU * k / 120 + rng.uniform(-0.03, 0.03)
        lean, tall = rng.uniform(0.05, 0.13), rng.uniform(0.13, 0.2)
        rad = Vector((math.cos(th), math.sin(th), 0))
        pts = [rad * (0.105 + lean * t * t) + Vector((0, 0, -0.03 + tall * t)) for t in (0, 0.25, 0.5, 0.75, 1.0)]
        add_tube(bm, pts, [0.0026] * 5, sides=5)
        add_sphere(bm, pts[-1] + Vector((0, 0, 0.008)), 0.0062, scale=(0.8, 0.8, 2.1), segs=(8, 6))
    part("lotus", finish_mesh(bm, "stamens"), "stamen")


# ---------------------------------------------------------------- the wheel


def cakra():
    """Twelve spokes, beaded rims, engraved petals, a crown of flames; centre at the origin."""
    R = 0.42
    up = Vector((0, 1, 0))

    def circle(radius, n=192, y=0.0):
        return [Vector((radius * math.cos(TAU * k / n), y, radius * math.sin(TAU * k / n))) for k in range(n)]

    bm = bmesh.new()
    add_tube(bm, circle(R), [0.021] * 192, sides=16, up=up, closed=True)
    for y in (-0.02, 0.02):
        add_tube(bm, circle(R + 0.004, 192, y), [0.0075] * 192, sides=8, up=up, closed=True)
    add_tube(bm, circle(R - 0.082, 168), [0.0115] * 168, sides=12, up=up, closed=True)
    add_tube(bm, circle(R - 0.012, 168), [0.007] * 168, sides=8, up=up, closed=True)
    add_tube(bm, circle(0.118, 72), [0.0135] * 72, sides=12, up=up, closed=True)
    add_tube(bm, circle(0.094, 72), [0.006] * 72, sides=8, up=up, closed=True)
    # the plate between the two rims, with a ring of petals cut into it
    for k in range(60):
        a = TAU * k / 60
        d = Vector((math.cos(a), 0, math.sin(a)))
        t = Vector((-math.sin(a), 0, math.cos(a)))
        for sy in (-1, 1):
            petal_grid(bm, d * (R - 0.074) + Vector((0, sy * 0.004, 0)), d, Vector((0, sy, 0)), t, 0.052, 0.0215, 9.0, -0.02, rib=0.003, nu=4, nv=6)
    # spokes: turned bars with a bead, a waist and a bulb
    for k in range(12):
        a = TAU * k / 12
        d = Vector((math.cos(a), 0, math.sin(a)))
        n = 40
        pts = [d * (0.124 + (R - 0.206) * i / n) for i in range(n + 1)]

        def prof(t):
            r = 0.0095 + 0.004 * math.cos(TAU * t) ** 2
            r += 0.0105 * math.exp(-((t - 0.5) / 0.09) ** 2)
            r += 0.0055 * (math.exp(-((t - 0.3) / 0.022) ** 2) + math.exp(-((t - 0.7) / 0.022) ** 2))
            r += 0.006 * (math.exp(-(t / 0.05) ** 2) + math.exp(-((1 - t) / 0.05) ** 2))
            return r
        add_tube(bm, pts, [prof(i / n) for i in range(n + 1)], sides=12, up=up)
    # hub: a boss with a bindu at its centre, front and back
    for sy in (-1, 1):
        m = Matrix.Rotation(math.radians(90 * sy), 4, "X")
        add_lathe(bm, [(0.05, 0.0), (0.05, 0.02), (0.044, 0.03), (0.03, 0.036), (0.022, 0.034), (0.018, 0.042), (0.009, 0.05), (0.0, 0.052)], segments=40, matrix=m)
        for k in range(12):
            th = TAU * k / 12
            rad = Vector((math.cos(th), 0, math.sin(th)))
            petal_grid(bm, rad * 0.04 + Vector((0, sy * 0.014, 0)), rad, Vector((0, sy, 0)), Vector((-math.sin(th), 0, math.cos(th))), 0.062, 0.026, 8.0, 0.02, nu=6, nv=8)
    wheel = finish_mesh(bm, "wheel", sharp_angle=1.0)
    part("cakra", wheel, "gold")

    bm = bmesh.new()
    for k in range(72):
        a = TAU * k / 72
        add_sphere(bm, Vector((math.cos(a) * (R - 0.0), -0.024, math.sin(a) * (R - 0.0))), 0.0068, segs=(8, 6))
        add_sphere(bm, Vector((math.cos(a) * (R - 0.0), 0.024, math.sin(a) * (R - 0.0))), 0.0068, segs=(8, 6))
    part("cakra", finish_mesh(bm, "beads"), "gold")

    # flames: three tongues to a tuft, and four tall tufts at the quarters
    bm = bmesh.new()
    for k in range(36):
        quarter = k % 9 == 0
        a0 = TAU * k / 36
        tongues = ((0.0, 1.0, 1.0), (0.052, 0.62, 0.8), (-0.052, 0.62, 0.8))
        for off, ln, th in tongues:
            length = (0.175 if quarter else 0.105) * ln
            pts, prof2 = [], []
            for i in range(12):
                t = i / 11
                rr = R + 0.014 + length * t
                a = a0 + off * (1 + 0.5 * t) + 0.042 * math.sin(TAU * 0.75 * t) * (1 if quarter else 0.8) + 0.05 * t ** 3
                pts.append(Vector((rr * math.cos(a), 0, rr * math.sin(a))))
                prof2.append((0.024 if quarter else 0.019) * th * (1 - t) ** 0.8 * (0.75 + 0.5 * math.sin(math.pi * min(1, t * 1.5))))
            prof2[-1] = 0.0004
            add_tube(bm, pts, prof2, sides=8, flat=0.42, up=up)
    part("cakra", with_mods(finish_mesh(bm, "flames"), sub=1), "gold")


# ---------------------------------------------------------------- the trident


KNOT_Z = 0.56
DRUM = Vector((0.235, -0.06, 0.13))   # the ḍamaru's waist, hanging from the knot
HEAD_Z = 0.8                          # where the blades spring from the collar


def curve(points, per=14, closed=False, corners=()):
    """A Catmull-Rom curve through 2D points, breaking at the given corners."""
    P = [np.array(p, float) for p in points]
    n = len(P)
    out = []
    for i in range(n if closed else n - 1):
        p1, p2 = P[i], P[(i + 1) % n]
        p0 = P[i - 1] if (i > 0 or closed) else p1 * 2 - p2
        p3 = P[(i + 2) % n] if (i + 2 < n or closed) else p2 * 2 - p1
        if i in corners:
            p0 = p1 * 2 - p2 * 1.0
        if (i + 1) % n in corners:
            p3 = p2 * 2 - p1 * 1.0
        for k in range(per):
            t = k / per
            out.append(0.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    if not closed:
        out.append(P[-1])
    return out


def rope(bm, pts, r, strands=3, turns=9.0, sides=12, closed=False):
    """Twisted cord: a tube whose section is three strands, turning along its length."""
    n = len(pts)
    base = len(bm.verts)
    add_tube(bm, pts, [r] * n, sides=sides, closed=closed)
    bm.verts.ensure_lookup_table()
    for i in range(n):
        c = pts[i]
        for k in range(sides):
            v = bm.verts[base + i * sides + k]
            a = TAU * k / sides
            v.co = c + (v.co - c) * (1.0 + 0.26 * abs(math.cos(strands * 0.5 * (a + TAU * turns * i / n))) - 0.14)


def dense(pts, per):
    """More points along a polyline, evenly between the given ones."""
    return [pts[i].lerp(pts[i + 1], k / per) for i in range(len(pts) - 1) for k in range(per)] + [pts[-1]]


def volute(bm, c, r, turns, start, sgn, wire, y):
    """A curl in relief, thinning to its eye, as on the Chola blades."""
    pts, rad = [], []
    n = 40
    for i in range(n):
        t = i / (n - 1)
        a = start + sgn * TAU * turns * t
        rr = r * (1 - 0.86 * t)
        pts.append(Vector((c[0] + rr * math.cos(a), y, c[1] + rr * math.sin(a))))
        rad.append(wire * (1 - 0.45 * t))
    add_tube(bm, pts, rad, sides=8, up=Vector((0, 1, 0)))
    add_sphere(bm, pts[-1], wire * 1.25, segs=(10, 8))


def marigold(bm, c, r, rng):
    """A marigold head: ruffled petals packed over a ball."""
    q = Matrix.Rotation(rng.uniform(0, TAU), 3, Vector((rng.normal(), rng.normal(), rng.normal())).normalized())
    n = 46
    for i in range(n):
        z = 1 - 2 * (i + 0.5) / n
        a = i * 2.39996
        d = q @ Vector((math.sqrt(1 - z * z) * math.cos(a), math.sqrt(1 - z * z) * math.sin(a), z))
        t = d.orthogonal().normalized()
        s = d.cross(t)
        spin = rng.uniform(0, TAU)
        e1 = t * math.cos(spin) + s * math.sin(spin)
        e2 = d.cross(e1)
        w, h = r * rng.uniform(0.34, 0.44), r * rng.uniform(0.34, 0.46)
        ctr = c + d * r * 0.62
        ring = []
        for k in range(7):
            f = -1 + 2 * k / 6
            wob = 0.16 * (1 if k % 2 else -1)
            ring.append(bm.verts.new(ctr + e1 * (w * f) + d * (h * (1 - 0.45 * f * f + wob)) + e2 * (r * 0.1 * math.sin(f * 3 + i))))
        foot = [bm.verts.new(ctr + e1 * (w * f * 0.45) - d * r * 0.18) for f in (-1, 1)]
        for k in range(3):
            bm.faces.new((foot[0], ring[k + 1], ring[k]))
        bm.faces.new((foot[0], foot[1], ring[3]))
        for k in range(3, 6):
            bm.faces.new((foot[1], ring[k + 1], ring[k]))
    add_sphere(bm, c, r * 0.66, segs=(10, 7))


def trisula():
    """
    Modelled after real ones: the plate-like, waisted blade with pointed
    shoulders and the relief curls come from a Chola bronze trident (Tamil Nadu,
    c. 1050, Cleveland Museum of Art 1969.117, CC0); the flaring side blades,
    engraved borders, kumkum and marigolds from tridents standing in worship;
    the lacquer bands, hide and cotton lacing from an ordinary ḍamaru.
    """
    up = Vector((0, 1, 0))
    rng = np.random.default_rng(3)

    # --- the shaft, running far down out of sight, banded like a staff
    bm = bmesh.new()
    prof = [(0.0, -2.6), (0.0215, -2.6)]
    z = -2.42
    while z < 0.42:
        prof += [(0.0205, z - 0.03), (0.0245, z - 0.026), (0.0225, z - 0.02), (0.0275, z - 0.012), (0.031, z), (0.0275, z + 0.012), (0.0225, z + 0.02), (0.0245, z + 0.026), (0.0205, z + 0.03)]
        z += 0.3
    prof += [(0.0215, 0.5), (0.0215, 0.6), (0.0, 0.6)]
    add_lathe(bm, prof, segments=40)
    part("trisula", finish_mesh(bm, "shaft", sharp_angle=0.7), "steel")

    # --- the collar: turned rings, a fluted pot, a double lotus
    bm = bmesh.new()
    prof = [(0.02, 0.585), (0.036, 0.59), (0.04, 0.6), (0.036, 0.61), (0.028, 0.614), (0.044, 0.622), (0.05, 0.632), (0.044, 0.642), (0.03, 0.647)]
    prof += [(0.034, 0.652), (0.056, 0.672), (0.0615, 0.692), (0.056, 0.712), (0.036, 0.728), (0.031, 0.733)]
    prof += [(0.046, 0.738), (0.052, 0.746), (0.046, 0.754), (0.034, 0.759), (0.04, 0.79), (0.05, 0.806), (0.0, 0.81)]
    add_lathe(bm, prof, segments=72)
    for k in range(20):   # flutes on the pot
        a = TAU * k / 20
        pts = [Vector((math.cos(a) * rr, math.sin(a) * rr, zz)) for rr, zz in ((0.034, 0.653), (0.0555, 0.672), (0.062, 0.692), (0.0555, 0.712), (0.036, 0.727))]
        add_tube(bm, dense(pts, 3), [0.0046] * 13, sides=6)
    part("trisula", finish_mesh(bm, "collar", sharp_angle=0.7), "brass")
    bm = bmesh.new()
    petal_ring(bm, 12, math.radians(44), 0.085, 0.034, 8.0, 0.02, 0.034, 0.742, tip_curl=0.7)
    petal_ring(bm, 12, math.radians(28), 0.075, 0.03, 8.0, 0.02, 0.03, 0.752, off=TAU / 24, tip_curl=0.4)
    petal_ring(bm, 12, math.radians(138), 0.055, 0.027, 8.0, 0.02, 0.032, 0.737, off=TAU / 24, tip_curl=0.3)
    part("trisula", with_mods(finish_mesh(bm, "mount"), sub=0, solid=0.005), "brass")

    # --- the blades: bevelled edge, engraved border line, a gently crowned field
    def face(d, u):
        bev = 0.0125 * np.clip(d / 0.0165, 0, 1) ** 0.85
        groove = -0.0032 * np.exp(-((d - 0.0245) / 0.0026) ** 2)
        return bev + groove + 0.16 * np.sqrt(2 * u) * np.clip((d - 0.012) / 0.03, 0, 1)

    offs = ((0.0035, 1), (0.0085, 1), (0.013, 1), (0.0168, 1), (0.0205, 1), (0.0228, 1), (0.0246, 1), (0.0264, 1), (0.0292, 1), (0.035, 2))
    half = curve([(0.03, 0.0), (0.036, 0.07), (0.083, 0.185), (0.059, 0.275), (0.048, 0.44), (0.053, 0.62), (0.068, 0.765), (0.108, 0.9), (0.064, 1.02), (0.027, 1.13), (0.0, 1.235)], per=16, corners=(2, 7))
    centre = [np.array((x, zz)) for x, zz in half] + [np.array((-x, zz)) for x, zz in half[::-1][1:]]
    bm, _ = plate("blade", [np.array(centre) + (0, HEAD_Z - 0.01)], 0.0075, face, offsets=offs, gs=0.014, back=1.0, step=0.0065)
    part("trisula", finish_mesh(bm, "blade", sharp_angle=0.6), "steel")

    # each side blade is swept along a flame's line, broad in the belly, turning out at the tip
    line = curve([(0.012, 0.035), (0.13, -0.004), (0.262, 0.05), (0.348, 0.17), (0.37, 0.32), (0.345, 0.47), (0.325, 0.62), (0.348, 0.77), (0.425, 0.93)], per=14)
    n = len(line)
    L = np.concatenate([[0], np.cumsum([np.linalg.norm(line[i + 1] - line[i]) for i in range(n - 1)])])
    L /= L[-1]
    wid = np.interp(L, [0, 0.12, 0.3, 0.48, 0.62, 0.76, 0.9, 1.0], [0.05, 0.062, 0.098, 0.128, 0.112, 0.082, 0.045, 0.0])
    ker = np.ones(9) / 9
    wid[4:-4] = np.convolve(wid, ker, "valid")
    outer, inner = [], []
    for i in range(n):
        t = line[min(i + 1, n - 1)] - line[max(i - 1, 0)]
        t = t / np.linalg.norm(t)
        nn = np.array((t[1], -t[0]))
        outer.append(line[i] + nn * wid[i] * 0.54)
        inner.append(line[i] - nn * wid[i] * 0.46)
    # a barb on the outer edge, as on the tridents of Varanasi
    kb = int(np.argmin(np.abs(L - 0.42)))
    for i in range(n):
        g = i - kb
        if 0 <= g < 13:
            t = line[i + 1] - line[i - 1]
            t = t / np.linalg.norm(t)
            nn = np.array((t[1], -t[0]))
            outer[i] = outer[i] + nn * 0.034 * (1 - g / 13) ** 1.6 - t * 0.012 * (1 - g / 13)
    for sgn, nm in ((1, "side-r"), (-1, "side-l")):
        shape = np.array(outer + inner[::-1][1:]) * (sgn, 1) + (0, HEAD_Z - 0.005)
        bm, _ = plate(nm, [shape], 0.0075, face, offsets=offs, gs=0.014, back=1.0, step=0.0065)
        part("trisula", finish_mesh(bm, nm, sharp_angle=0.6), "steel")

    # --- raised work on the blades: a spine, curls at the root, small bosses
    bm = bmesh.new()
    for sy in (-1, 1):
        y0 = sy * 0.0235
        sp = [Vector((0, y0 * (1.0 if t < 0.8 else 1.0 - (t - 0.8) * 2.2), HEAD_Z + 0.03 + 1.06 * t)) for t in [i / 40 for i in range(41)]]
        add_tube(bm, sp, [0.0068 * (1 - t) ** 0.4 * (0.6 + 0.4 * math.sin(math.pi * min(1, t * 6))) + 0.0004 for t in [i / 40 for i in range(41)]], sides=8, up=up)
        for sgn in (-1, 1):
            yv = sy * 0.0215
            volute(bm, (sgn * 0.128, HEAD_Z + 0.004), 0.03, 1.55, math.radians(200 if sgn > 0 else -20), -sgn, 0.0052, yv)
            volute(bm, (sgn * 0.199, HEAD_Z + 0.034), 0.024, 1.5, math.radians(230 if sgn > 0 else -50), -sgn, 0.0046, yv)
            volute(bm, (sgn * 0.262, HEAD_Z + 0.082), 0.019, 1.4, math.radians(240 if sgn > 0 else -60), -sgn, 0.004, yv)
            for k in range(5):   # leaves breaking along the lower edge
                t = 0.12 + 0.055 * k
                i = int(t * n)
                tg = line[i + 1] - line[i - 1]
                tg = tg / np.linalg.norm(tg)
                o = outer[i]
                b = Vector((sgn * o[0], sy * 0.004, HEAD_Z - 0.005 + o[1]))
                ax = Vector((sgn * (tg[1] * 0.75 - tg[0] * 0.65), 0, -tg[0] * 0.75 - tg[1] * 0.65)).normalized()
                petal_grid(bm, b - ax * 0.008, ax, Vector((0, sy, 0)), ax.cross(Vector((0, sy, 0))), 0.034 - 0.003 * k, 0.017, 7.0, 0.05, nu=5, nv=8, tip_curl=1.6)
            i = int(0.56 * n)
            m = (outer[i] + inner[i]) / 2
            for j, (dx, dz) in enumerate(((0, 0),)):
                add_sphere(bm, Vector((sgn * (m[0] + dx), sy * 0.0205, HEAD_Z + m[1] + dz)), 0.0125, scale=(1, 0.35, 1), segs=(16, 8))
        for zz, r in ((0.19, 0.014), (0.9, 0.0135)):
            add_sphere(bm, Vector((0, sy * 0.022, HEAD_Z + zz)), r, scale=(1, 0.42, 1), segs=(20, 10))
            for k in range(8):
                a = TAU * k / 8
                add_sphere(bm, Vector((math.cos(a) * r * 1.9, sy * 0.0205, HEAD_Z + zz + math.sin(a) * r * 1.9)), 0.0034, segs=(8, 6))
    part("trisula", finish_mesh(bm, "relief"), "brass")

    # --- worship: three lines of ash, and kumkum
    bm = bmesh.new()
    for j in range(3):
        zz = HEAD_Z + 0.485 + 0.03 * j
        w = 0.037
        pts = [Vector((-w + 2 * w * i / 20, -0.0205 - 0.0055 * math.cos(math.pi * (i / 20 - 0.5)), zz + 0.0012 * math.sin(i * 1.7 + j))) for i in range(21)]
        add_tube(bm, pts, [0.0058 * math.sin(math.pi * (0.1 + 0.8 * i / 20)) ** 0.5 for i in range(21)], sides=8, flat=0.42, up=Vector((0, 0, 1)))
    part("trisula", finish_mesh(bm, "ash"), "ash")
    bm = bmesh.new()
    dots = [(0.0, HEAD_Z + 0.515, 0.0125, -0.0285), (0.0, HEAD_Z + 0.905, 0.0088, -0.0278), (0.0, HEAD_Z + 0.195, 0.009, -0.0278)]
    i = int(0.56 * n)
    m = (outer[i] + inner[i]) / 2
    dots += [(sg * m[0], HEAD_Z + m[1], 0.0085, -0.0245) for sg in (-1, 1)]
    for x, zz, r, y in dots:
        add_sphere(bm, Vector((x, y, zz)), r, scale=(1, 0.3, 1.04), segs=(20, 10))
    part("trisula", finish_mesh(bm, "tilak"), "kumkum")

    # --- marigolds: a garland looped over both blades and falling in front
    ora, yel, leaf = bmesh.new(), bmesh.new(), bmesh.new()
    path = []
    for sgn in (-1, 1):
        path.append([])
    span = 0.262
    N = 34
    loop = []
    for i in range(N + 1):
        t = -1 + 2 * i / N
        x = span * math.sin(t * math.pi / 2 * 0.98)
        drop = 0.56 * (math.cosh(1.55 * t) - math.cosh(1.55)) / (math.cosh(1.55) - 1)
        loop.append(Vector((x, -0.055 - 0.028 * (1 - t * t), HEAD_Z + 0.115 + drop)))
    seg = [0.0]
    for p, q in zip(loop, loop[1:]):
        seg.append(seg[-1] + (q - p).length)
    count = 29
    for k in range(count):
        s0 = seg[-1] * k / (count - 1)
        j = max(0, min(len(seg) - 2, next((i for i in range(len(seg) - 1) if seg[i + 1] >= s0), len(seg) - 2)))
        p = loop[j].lerp(loop[j + 1], (s0 - seg[j]) / max(1e-9, seg[j + 1] - seg[j]))
        p = p + Vector((rng.uniform(-0.004, 0.004), rng.uniform(-0.006, 0.004), rng.uniform(-0.003, 0.003)))
        marigold(yel if k % 4 == 2 else ora, p, rng.uniform(0.0285, 0.0325), rng)
    for sgn in (-1, 1):   # over the shoulder of each blade, and a tail behind
        e = loop[0] if sgn < 0 else loop[-1]
        for k in range(1, 4):
            marigold(ora, e + Vector((0, 0.036 * k - 0.002, 0.018 * math.sin(k * 1.05))), 0.029, rng)
    low = loop[N // 2]
    for k in range(3):   # a tassel at the lowest point
        marigold(yel if k == 1 else ora, low + Vector((0, 0.0, -0.05 * (k + 1))), 0.031 - 0.003 * k, rng)
    for k in range(9):
        a = TAU * k / 9
        ax = Vector((math.cos(a) * 0.5, math.sin(a) * 0.5, -1)).normalized()
        petal_grid(leaf, low + Vector((0, 0, -0.17)), ax, Vector((math.cos(a), math.sin(a), 0.4)).normalized(), Vector((-math.sin(a), math.cos(a), 0)), 0.075, 0.014, 4.0, 0.05, nu=4, nv=8)
    part("trisula", finish_mesh(ora, "marigold-o"), "marigold")
    part("trisula", finish_mesh(yel, "marigold-y"), "marigold2")
    part("trisula", finish_mesh(leaf, "mango-leaf"), "leaf")

    # --- the red cloth, knotted below the collar
    bm = bmesh.new()
    kz = KNOT_Z
    for dz, rr in ((0.0, 0.0125), (0.012, 0.0105)):
        band = [Vector((0.029 * math.cos(a), 0.029 * math.sin(a), kz + dz + 0.004 * math.sin(3 * a + dz * 90))) for a in [TAU * i / 40 for i in range(40)]]
        add_tube(bm, band, [rr] * 40, sides=10, flat=0.6, up=Vector((0, 0, 1)), closed=True)
    knot = Vector((-0.034, -0.02, kz + 0.002))
    add_sphere(bm, knot, 0.027, scale=(1.1, 0.85, 0.95), segs=(20, 12))
    part("trisula", finish_mesh(bm, "cloth-band"), "cloth")
    bm = bmesh.new()
    for k, (length, sway, lean) in enumerate(((0.78, 0.028, -0.15), (0.6, -0.024, -0.075))):
        n1, n2 = 64, 14
        grid = []
        for i in range(n1 + 1):
            t = i / n1
            c = knot + Vector((lean * t + sway * math.sin(math.pi * t * 2.2), -0.012 - 0.03 * math.sin(math.pi * t * 1.2) + 0.02 * k, -length * t))
            w = 0.03 + 0.085 * t ** 0.65
            row = []
            for j in range(n2 + 1):
                u = -1 + 2 * j / n2
                fold = 0.016 * math.sin(u * 7.5 + k * 2 + t * 2.4) * (0.35 + 0.65 * t) + 0.006 * math.sin(u * 15 + t * 9)
                row.append(bm.verts.new(c + Vector((u * w * (0.5 + 0.12 * math.sin(t * 5 + k)), fold - 0.012 * u * u, 0.012 * math.sin(u * 4 + t * 3) * t))))
            grid.append(row)
        for i in range(n1):
            for j in range(n2):
                bm.faces.new((grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]))
    part("trisula", with_mods(finish_mesh(bm, "cloth"), sub=0, solid=0.003), "cloth", pivot=(0, 0, kz))

    # --- the nāga: scaled body, a spread hood with its marks, eyes and tongue
    bm = bmesh.new()
    turns, z0, z1 = 3.1, -0.78, -0.27
    body = []
    for i in range(420):
        t = i / 419
        a = -math.pi / 2 + TAU * turns * t
        rr = 0.0445 + 0.002 * math.sin(a * 2)
        body.append((Vector((rr * math.cos(a), rr * math.sin(a), z0 + (z1 - z0) * t)), 0.004 + 0.0145 * min(1.0, t * 2.2) ** 0.8, 1.0, 0.0))
    last = body[-1][0]
    top = Vector((0.0, -0.118, z1 + 0.235))
    ctrl = [last, last + Vector((0.02, -0.03, 0.022)), Vector((0.012, -0.108, z1 + 0.06)), Vector((0.0, -0.106, z1 + 0.15)), top]
    for i in range(1, 121):
        t = i / 120
        b4 = [(1 - t) ** 4, 4 * t * (1 - t) ** 3, 6 * t * t * (1 - t) ** 2, 4 * t ** 3 * (1 - t), t ** 4]
        p = sum((c * w for c, w in zip(ctrl, b4)), Vector())
        d = t - 0.72
        spread = math.exp(-(d / (0.27 if d < 0 else 0.135)) ** 2)   # widens slowly, closes fast under the head
        body.append((p, 0.0185 - 0.004 * t, 1 + 4.6 * spread, spread))
    P = [b[0] for b in body]
    sides = 22
    rings = []
    for i, (p, r, wide, hood) in enumerate(body):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        if i < 420:   # the belly lies against the shaft
            out = Vector((p.x, p.y, 0)).normalized()
        else:
            k = min(1.0, (i - 419) / 45)
            out = (Vector((P[419].x, P[419].y, 0)).normalized().lerp(Vector((0, -1, 0)), k)).normalized()
        out = (out - t * out.dot(t)).normalized()
        across = t.cross(out).normalized()
        ring = []
        for k in range(sides):
            a = TAU * k / sides
            ca, sa = math.cos(a), math.sin(a)
            scale = 0.0011 * (math.cos(a * 11 + i * 0.52) * math.cos(a * 11 - i * 0.52))   # diamond scales
            belly = 0.0
            if i >= 420 and ca > 0.25:   # broad plates down the throat
                scale = 0.0009 * math.cos(i * 1.25) * (1 - hood) ** 2
            flat = 1.0 - 0.66 * hood
            cup = 0.013 * hood * (sa * sa if ca > 0 else 0.35 * sa * sa)   # full in the middle, falling away to thin edges
            ring.append(bm.verts.new(p + out * ((r * flat + scale) * ca - cup) + across * ((r * wide + scale) * sa)))
        rings.append(ring)
    for A, B in zip(rings, rings[1:]):
        for k in range(sides):
            bm.faces.new((A[k], A[(k + 1) % sides], B[(k + 1) % sides], B[k]))
    bm.faces.new(rings[0])
    # the head, forward from the crown of the hood
    hd = top + Vector((0, -0.018, 0.012))
    add_sphere(bm, hd, 0.0265, scale=(0.95, 1.5, 0.64), segs=(30, 18))
    add_sphere(bm, hd + Vector((0, -0.027, -0.004)), 0.0172, scale=(0.95, 1.2, 0.6), segs=(24, 14))
    for sx in (-1, 1):
        add_sphere(bm, hd + Vector((sx * 0.0162, -0.0135, 0.0092)), 0.0072, scale=(1, 1.3, 0.7), segs=(12, 8))
    part("trisula", finish_mesh(bm, "naga"), "brass")
    bm = bmesh.new()
    for sx in (-1, 1):
        add_sphere(bm, hd + Vector((sx * 0.02, -0.0185, 0.0068)), 0.0042, segs=(10, 8))
        tip = [hd + Vector((0, -0.046, -0.007)), hd + Vector((0, -0.062, -0.010)), hd + Vector((sx * 0.0035, -0.072, -0.009)), hd + Vector((sx * 0.0075, -0.079, -0.005))]
        add_tube(bm, dense(tip, 4), [0.0013 * (1 - i / 14) + 0.0002 for i in range(13)], sides=6)
    # the mark on the hood: a tilaka drawn in kumkum, as on nāga stones
    face = body[420 + int(120 * 0.70)]
    fp, fr = face[0], face[1] * (1.0 - 0.66 * face[3])
    for sx in (-1, 1):
        u = [fp + Vector((sx * x, -fr - 0.0012 - 5.2 * x * x, z)) for x, z in ((0.0, -0.030), (0.0125, -0.024), (0.0185, -0.008), (0.0175, 0.012), (0.0125, 0.026))]
        add_tube(bm, dense(u, 5), [0.0021] * (len(dense(u, 5))), sides=6)
    add_sphere(bm, fp + Vector((0, -fr - 0.0016, 0.004)), 0.0042, scale=(1, 0.5, 1.7), segs=(12, 8))
    part("trisula", finish_mesh(bm, "naga-eyes"), "kumkum")

    # --- the ḍamaru: lacquered wood, hide and cotton rope, about its waist at DRUM
    S = 2.05
    rot = Matrix.Translation(DRUM) @ Matrix.Rotation(math.radians(90), 4, "Y") @ Matrix.Diagonal((S, S, S, 1))
    piv = Vector((0.034, -0.02, KNOT_Z + 0.002))

    def rad(zz):
        return 0.0165 + 0.0335 * min(1.0, abs(zz) / 0.056) ** 1.25

    def shell_band(name, za, zb, material, lift=0.0):
        bm = bmesh.new()
        for sg in (-1, 1):
            zs = [za + (zb - za) * i / 8 for i in range(9)]
            add_lathe(bm, [(rad(zz) + lift, sg * zz) for zz in zs], segments=64, matrix=rot)
        part("trisula", finish_mesh(bm, name, sharp_angle=0.8), material, pivot=piv)

    shell_band("dr-green", 0.0, 0.0145, "lacquer-green")
    shell_band("dr-yellow", 0.0145, 0.0285, "lacquer-yellow", 0.0002)
    shell_band("dr-red", 0.0285, 0.0585, "lacquer-red")
    bm = bmesh.new()
    for sg in (-1, 1):
        for zz in (0.0185, 0.0242, 0.0288):
            add_lathe(bm, [(rad(zz - 0.0006), sg * (zz - 0.0007)), (rad(zz) + 0.0007, sg * zz), (rad(zz + 0.0006), sg * (zz + 0.0007))], segments=64, matrix=rot)
    part("trisula", finish_mesh(bm, "dr-lines"), "lacquer-black", pivot=piv)
    # hide: drawn over each end, its edge folded back and a little ragged
    bm = bmesh.new()
    for sg in (-1, 1):
        prof = [(0.0, 0.0628), (0.02, 0.0626), (0.036, 0.0622), (0.0455, 0.0616), (0.0505, 0.0602), (0.0532, 0.0575), (0.0538, 0.054), (0.0526, 0.0495)]
        base = len(bm.verts)
        add_lathe(bm, [(r, sg * zz) for r, zz in prof], segments=72, matrix=rot)
        bm.verts.ensure_lookup_table()
        inv = rot.inverted()
        for v in bm.verts[base:]:
            q = inv @ v.co
            r = math.hypot(q.x, q.y)
            a = math.atan2(q.y, q.x)
            if r > 0.049:
                k = 1 + 0.018 * math.sin(a * 13 + sg) + 0.012 * math.sin(a * 29)
                q.x *= k
                q.y *= k
                if abs(q.z) < 0.052:
                    q.z += -sg * (0.0022 * math.sin(a * 9 + 1) + 0.0016 * math.sin(a * 23))
                v.co = rot @ q
    part("trisula", with_mods(finish_mesh(bm, "dr-hide"), sub=0, solid=0.0014), "skin", pivot=piv)
    # rope: zigzag from rim to rim over a ring tied round the waist
    bm = bmesh.new()
    lace = []
    m = 9
    for k in range(m):
        a = TAU * k / m
        for frac, zz in ((0.0, 0.0535), (0.25, 0.006), (0.5, -0.0535), (0.75, -0.006)):
            aa = a + TAU / m * frac
            lace.append((aa, zz))
    pts = []
    for i, (a0, za) in enumerate(lace):
        a1, zb = lace[(i + 1) % len(lace)]
        if a1 < a0:
            a1 += TAU
        for s0 in range(9):
            t = s0 / 9
            zz, aa = za + (zb - za) * t, a0 + (a1 - a0) * t
            rr = (rad(zz) + 0.0029) if abs(zz) < 0.049 else 0.0562
            pts.append(rot @ Vector((rr * math.cos(aa), rr * math.sin(aa), zz)))
    rope(bm, pts, 0.0036, turns=170, sides=10, closed=True)
    for zz in (-0.0044, 0.0, 0.0044):
        w = [rot @ Vector((0.0212 * math.cos(a), 0.0212 * math.sin(a), zz + 0.0007 * math.sin(a * 2))) for a in [TAU * i / 72 for i in range(72)]]
        rope(bm, w, 0.0046, turns=20, sides=10, closed=True)
    bot = DRUM + Vector((0.0, 0.0, 0.0215 * S))
    hang = [piv.lerp(bot, t) + Vector((0.045 * math.sin(math.pi * t) * (1 - t), -0.012 * math.sin(math.pi * t), -0.01 * math.sin(math.pi * t))) for t in [i / 90 for i in range(91)]]
    rope(bm, hang, 0.0052, turns=30, sides=10)
    add_sphere(bm, bot + Vector((0, 0, 0.004)), 0.012, scale=(1, 1, 0.85), segs=(16, 10))
    part("trisula", finish_mesh(bm, "dr-rope"), "rope", pivot=piv)
    # two strikers: a cord from the waist, a red bead, a frayed end
    for name, sgn in (("striker-l", -1), ("striker-r", 1)):
        sp = DRUM + Vector((sgn * 0.005, -0.0225 * S, 0.0))
        bm = bmesh.new()
        string = [sp + Vector((sgn * 0.016 * math.sin(math.pi * t), -0.012 * math.sin(math.pi * t), -0.14 * t)) for t in [i / 50 for i in range(51)]]
        rope(bm, string, 0.0036, turns=17, sides=10)
        for k in range(7):
            a = TAU * k / 7
            e = string[-1] + Vector((0, 0, -0.03))
            add_tube(bm, [e, e + Vector((0.004 * math.cos(a), 0.004 * math.sin(a), -0.012)), e + Vector((0.009 * math.cos(a), 0.009 * math.sin(a), -0.024))], [0.0016, 0.0014, 0.0006], sides=5)
        add_sphere(bm, string[-1] + Vector((0, 0, -0.03)), 0.0055, segs=(10, 8))
        part("trisula", finish_mesh(bm, name), "rope", pivot=sp)
        bm = bmesh.new()
        add_sphere(bm, string[-1] + Vector((0, 0, -0.0135)), 0.0178, segs=(28, 18))
        part("trisula", finish_mesh(bm, name + "-bead"), "lacquer-red", pivot=sp)


# ---------------------------------------------------------------- the phone


def phone():
    """A plain phone, 1.5 units tall, centred, facing the camera."""
    W, H, D, CR = 0.719, 1.5, 0.0875, 0.128

    def rounded(w, h, r, n=14):
        out = []
        ex = 2.35  # a slightly squared corner
        for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
            for i in range(n + 1):
                a = math.radians(a0 + 90 * i / n)
                c, s = math.cos(a), math.sin(a)
                out.append((cx + r * math.copysign(abs(c) ** (2 / ex), c), cz + r * math.copysign(abs(s) ** (2 / ex), s)))
        return out

    def shell(name, rings, material, cap):
        bm = bmesh.new()
        vs = []
        for inset, y in rings:
            vs.append([bm.verts.new((x, y, z)) for x, z in rounded(W - 2 * inset, H - 2 * inset, CR - inset)])
        for A, B in zip(vs, vs[1:]):
            n = len(A)
            for i in range(n):
                bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
        for c in cap:
            bm.faces.new(vs[c])
        return part("phone", finish_mesh(bm, name, sharp_angle=0.9), material)

    h = D / 2
    shell("frame", [(0.013, -h - 0.0005), (0.006, -h), (0.0018, -h + 0.005), (0, -h + 0.014), (0, h - 0.014), (0.0018, h - 0.005), (0.006, h), (0.013, h + 0.0005)], "titanium", [])
    shell("glass", [(0.0125, -h + 0.001), (0.0135, -h - 0.0012), (0.018, -h - 0.002)], "glass", [2])
    shell("back", [(0.0125, h - 0.001), (0.0135, h + 0.0012), (0.018, h + 0.002)], "backglass", [2])
    bm = bmesh.new()
    for x, z, ln in ((W / 2, 0.29, 0.15), (-W / 2, 0.42, 0.045), (-W / 2, 0.29, 0.09), (-W / 2, 0.165, 0.09)):
        pts = [Vector((x, 0, z - ln / 2 + ln * i / 6)) for i in range(7)]
        add_tube(bm, pts, [0.0125] * 7, sides=14, flat=0.42 if True else 1, up=Vector((0, 1, 0)))
    part("phone", finish_mesh(bm, "buttons", sharp_angle=0.9), "titanium")


# ---------------------------------------------------------------- the clay lamp


def dipa():
    """An oil lamp of fired clay, thrown on a wheel and pinched to a lip on the right. One unit wide, standing on z = 0."""
    FOOT, RIM, WALL = 0.2, 0.37, 0.034

    def outline(th, k):
        """Radius at angle th; k says how far the pinched lip reaches at this height (0 at the foot, 1 at the rim)."""
        th = (th + math.pi) % TAU - math.pi
        lip = math.exp(-(abs(th) / 0.36) ** 2.0)
        nip = math.exp(-((abs(th) - 0.74) / 0.3) ** 2)
        return 1 + k * (0.68 * lip - 0.07 * nip)

    # crowd the rings towards the lip, where the clay bends most
    N = 120
    ths = []
    for i in range(N):
        a = -math.pi + TAU * i / N
        ths.append(a - 0.62 * math.sin(a))
    # up the outside, over the rim, down the inside: (radius on the plain side, height, lip)
    prof = [(0.0, 0.012), (0.1, 0.012), (0.165, 0.010), (FOOT - 0.014, 0.0), (FOOT, 0.004), (FOOT + 0.006, 0.016), (FOOT - 0.004, 0.03), (FOOT - 0.012, 0.042)]
    M = 26
    for i in range(1, M + 1):
        t = i / M
        r = FOOT - 0.012 + (RIM - FOOT + 0.012) * math.sin(t * math.pi / 2) ** 0.82
        z = 0.042 + 0.205 * t ** 1.25
        r += 0.0016 * math.sin(t * 34)                       # the potter's fingers
        for g in (0.60, 0.88):                               # two cut lines
            r -= 0.0085 * math.exp(-((t - g) / 0.016) ** 2)
        prof.append((r, z))
    prof += [(RIM + 0.004, 0.257), (RIM + 0.002, 0.266), (RIM - 0.008, 0.272), (RIM - WALL * 0.6, 0.272), (RIM - WALL, 0.265)]
    for i in range(1, 13):
        t = i / 12
        prof.append(((RIM - WALL) * math.cos(t * math.pi / 2) ** 0.7 if i < 12 else 0.0, 0.265 - 0.185 * math.sin(t * math.pi / 2)))

    def place(r, z, th):
        k = min(1.0, max(0.0, (z - 0.03) / 0.23)) ** 1.5
        R = r * outline(th, k)
        lip = math.exp(-(abs(th) / 0.42) ** 2)
        wob = 0.0022 * math.sin(3 * th + 1.0) + 0.0016 * math.sin(5 * th + 2.0)      # by hand, so never quite true
        return Vector((R * math.cos(th) * (1 + wob * 2), R * math.sin(th), z + k * (0.030 * lip * (R / 0.6) ** 2 + wob)))

    bm = bmesh.new()
    rings = []
    for r, z in prof:
        rings.append([bm.verts.new((0, 0, z))] if r < 1e-6 else [bm.verts.new(place(r, z, th)) for th in ths])
    for A, B in zip(rings, rings[1:]):
        for k in range(N):
            j = (k + 1) % N
            if len(A) == 1:
                bm.faces.new((A[0], B[k], B[j]))
            elif len(B) == 1:
                bm.faces.new((A[k], A[j], B[0]))
            else:
                bm.faces.new((A[k], A[j], B[j], B[k]))
    # pellets of clay pressed on between the two lines
    t = 0.745
    r0, z0 = FOOT - 0.012 + (RIM - FOOT + 0.012) * math.sin(t * math.pi / 2) ** 0.82, 0.042 + 0.205 * t ** 1.25
    n = 30
    for i in range(n):
        th = 0.52 + (TAU - 1.04) * i / (n - 1)
        c = place(r0 - 0.0045, z0, th)
        add_sphere(bm, c, 0.0135, scale=(1, 1, 1), segs=(12, 8))
    part("dipa", finish_mesh(bm, "clay"), "clay")

    # the oil, lying level a little below the rim
    bm = bmesh.new()
    lvl = 0.216
    edge = [bm.verts.new(place(RIM - WALL * 1.05, 0.232, th).xy.to_3d() * 0.985 + Vector((0, 0, lvl))) for th in ths]
    mid = [bm.verts.new(place(RIM - WALL * 1.05, 0.232, th).xy.to_3d() * 0.93 + Vector((0, 0, lvl - 0.004))) for th in ths]
    c = bm.verts.new((0.05, 0, lvl - 0.004))
    for k in range(N):
        j = (k + 1) % N
        bm.faces.new((edge[k], edge[j], mid[j], mid[k]))
        bm.faces.new((mid[k], mid[j], c))
    part("dipa", finish_mesh(bm, "oil"), "oil")

    # a wick of twisted cotton, soaked at one end and burnt at the other
    path = [Vector(p) for p in ((-0.2, 0.07, lvl - 0.006), (-0.04, 0.03, lvl), (0.16, -0.012, lvl + 0.004), (0.34, 0.004, 0.238), (0.47, 0.0, 0.274), (0.55, 0, 0.308), (0.585, 0, 0.345))]
    pts = [Vector(p) for p in curve(path, per=9)]
    bm = bmesh.new()
    rope(bm, pts, 0.0165, strands=3, turns=6.5, sides=9)
    part("dipa", finish_mesh(bm, "wick"), "wick")


# ---------------------------------------------------------------- run


LOOK = {
    "steel": ((0.62, 0.64, 0.68), 1.0, 0.24), "ash": ((0.85, 0.83, 0.8), 0.0, 0.9), "kumkum": ((0.62, 0.02, 0.02), 0.0, 0.6),
    "marigold": ((0.95, 0.28, 0.01), 0.0, 0.7), "marigold2": ((0.98, 0.6, 0.02), 0.0, 0.7), "leaf": ((0.06, 0.22, 0.03), 0.0, 0.5),
    "cloth": ((0.45, 0.01, 0.015), 0.0, 0.75), "lacquer-red": ((0.55, 0.015, 0.012), 0.0, 0.18), "lacquer-yellow": ((0.85, 0.5, 0.02), 0.0, 0.18),
    "lacquer-green": ((0.015, 0.12, 0.03), 0.0, 0.18), "lacquer-black": ((0.01, 0.01, 0.01), 0.0, 0.2), "skin": ((0.75, 0.68, 0.56), 0.0, 0.7),
    "rope": ((0.72, 0.67, 0.58), 0.0, 0.85), "clay": ((0.52, 0.2, 0.09), 0.0, 0.72), "oil": ((0.45, 0.2, 0.02), 0.0, 0.05), "wick": ((0.8, 0.7, 0.55), 0.0, 0.9), "titanium": ((0.7, 0.62, 0.52), 1.0, 0.3), "glass": ((0.01, 0.01, 0.01), 0.0, 0.1), "backglass": ((0.25, 0.03, 0.02), 0.2, 0.3),
}


def quick_look(model):
    """One lit frame, to check the shape by eye."""
    if not args.preview:
        return
    os.makedirs(args.preview, exist_ok=True)
    looks = {}

    def look(name):
        if name not in looks:
            col, metal, rough = LOOK.get(name, ((0.8, 0.52, 0.2), 1.0, 0.28))
            m = bpy.data.materials.new("look-" + name)
            m.use_nodes = True
            b = m.node_tree.nodes["Principled BSDF"]
            b.inputs["Base Color"].default_value = (*col, 1)
            b.inputs["Metallic"].default_value = metal
            b.inputs["Roughness"].default_value = rough
            looks[name] = m
        return looks[name]

    lo, hi = Vector((9, 9, 9)), Vector((-9, -9, -9))
    for obj, material, _ in MODELS[model]:
        obj.hide_render = False
        obj.data.materials.clear()
        obj.data.materials.append(look(material))
        for c in obj.bound_box:
            p = obj.matrix_world @ Vector(c)
            for i in range(3):
                lo[i], hi[i] = min(lo[i], p[i]), max(hi[i], p[i])
    if model == "trisula":
        lo.z = -0.6
    if model == "rod":
        hi.z = 0.6
    c = (lo + hi) / 2
    size = max(hi.x - lo.x, hi.z - lo.z)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    link(cam)
    cam.data.lens = 60
    cam.location = c + Vector((size * 0.35, -size * 2.0, size * 0.25))
    cam.rotation_euler = (c - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    ls = []
    for loc, e in (((-1.4, -2, 2.4), 220), ((1.8, 0.6, 1.6), 140)):
        l = bpy.data.lights.new("l", "AREA")
        l.size, l.energy = 1.4 * size, e * size * size
        o = bpy.data.objects.new("l", l)
        o.location = c + Vector(loc) * size
        o.rotation_euler = (c - o.location).to_track_quat("-Z", "Y").to_euler()
        ls.append(link(o))
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.5, 0.45, 0.4, 1)
    scene.render.film_transparent = True
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.render.resolution_x = scene.render.resolution_y = 800
    scene.render.filepath = os.path.abspath(os.path.join(args.preview, model + ".png"))
    bpy.ops.render.render(write_still=True)
    for o in ls + [cam]:
        bpy.data.objects.remove(o)
    for obj, _, _ in MODELS[model]:
        obj.hide_render = True


want = set(args.only.split(",")) if args.only else {"lotus", "cakra", "trisula", "phone", "dipa"}
for name, fn in (("lotus", lotus), ("cakra", cakra), ("trisula", trisula), ("phone", phone), ("dipa", dipa)):
    if name in want:
        before = set(MODELS)
        fn()
        bpy.context.view_layer.update()
        for model in [m for m in MODELS if m not in before]:
            others = [o for k, v in MODELS.items() if k != model for o, _, _ in v]
            for o in others:
                o.hide_render = True
            export(model, distance=0.3)
            quick_look(model)
print("DONE")
