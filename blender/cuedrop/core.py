"""
Cue Drop festival map for Blender 5.1: the shared core.

READ-ONLY for module authors. A module is a file `blender/cuedrop/<name>.py` with one entry point: `def build(ctx): ...`

Conventions (all modules must follow them, or the pieces will not fit together):
  * Units are metres. Z is up. The ground is at z = 0.
  * The layout square 0..100 of the app maps to 500 m x 500 m: `to_world(x, z)` gives Blender (X, Y).
    Layout x grows to the EAST (+X). Layout z grows to the SOUTH, so Blender Y = (50 - z) * S. North is +Y. The sea is east (+X).
  * The local FRONT of every thing is -Y (Blender's own convention). `rot_z = 0` looks south, `FACING[...]` gives the rest.
  * Geometry goes through `MeshBuilder` (few big meshes, not thousands of small objects). Materials are named by string
    and come from `materials.get(name)`; see materials.py for the library and the parametric names (`paint:#ff3d9a`, ...).
  * People are never modelled by a module. A module asks for them: `ctx.add_person(...)`, `ctx.crowd_area(...)`, `ctx.queue(...)`.
  * Lights: use `ctx.spot / ctx.point / ctx.area`, sparingly; prefer emissive materials for anything that only has to glow.
"""
import bpy
import hashlib
import json
import math
import os
import random
from contextlib import contextmanager

from mathutils import Matrix, Vector

S = 5.0            # metres per layout unit
HALF = 50.0 * S    # the festival perimeter is the square X, Y in [-HALF, HALF]
PI = math.pi

# rotation about Z that makes a local front (-Y) look the way the layout says
FACING = {'s': 0.0, 'n': PI, 'e': PI / 2, 'w': -PI / 2, 'sw': -0.61}


def to_world(x, z):
    """Layout (x, z) in 0..100 (may lie outside) to Blender (X, Y) in metres."""
    return ((x - 50.0) * S, (50.0 - z) * S)


def yaw_to_centre(X, Y):
    """rot_z that turns the local front (-Y) towards the middle of the ground."""
    return 0.0 if math.hypot(X, Y) < 5.0 else math.atan2(-X, Y)


def rot2(x, y, a):
    c, s = math.cos(a), math.sin(a)
    return (x * c - y * s, x * s + y * c)


def front_dir(yaw):
    """World XY direction the local front (-Y) points to after rot_z = yaw."""
    return (math.sin(yaw), -math.cos(yaw))


def right_dir(yaw):
    """World XY direction of the local +X after rot_z = yaw (the thing's LEFT when you face its front)."""
    return (math.cos(yaw), math.sin(yaw))


def local_to_world(X0, Y0, yaw, lx, ly):
    """A point given in a thing's local frame (front = -ly) to world XY."""
    dx, dy = rot2(lx, ly, yaw)
    return (X0 + dx, Y0 + dy)


def yaw_towards(X0, Y0, X1, Y1):
    """rot_z that makes a front at (X0, Y0) look at (X1, Y1)."""
    return math.atan2(X1 - X0, -(Y1 - Y0))


def _seg_dist(X, Y, a, b):
    ax, ay = a
    bx, by = b
    dx, dy = bx - ax, by - ay
    ln = dx * dx + dy * dy
    t = 0.0 if ln < 1e-9 else max(0.0, min(1.0, ((X - ax) * dx + (Y - ay) * dy) / ln))
    return math.hypot(X - (ax + t * dx), Y - (ay + t * dy))


def seed_of(text):
    return int(hashlib.md5(str(text).encode('utf8')).hexdigest()[:8], 16)


def hex_rgb(h):
    """'#rrggbb' (sRGB) to linear RGB floats."""
    h = h.lstrip('#')
    if len(h) == 3:
        h = ''.join(c * 2 for c in h)
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


# ----------------------------------------------------------------------------------------------------------------------
# MeshBuilder
# ----------------------------------------------------------------------------------------------------------------------
class MeshBuilder:
    """
    Collects primitives into ONE mesh object. All positions are metres in the builder's current frame (world by default;
    `with mb.at(x, y, z, rot_z):` moves the frame, and frames nest). `mat` is always a material NAME (see materials.py).
    Call `mb.build(collection)` once at the end; it returns the object (or None when nothing was added).
    """

    def __init__(self, name):
        self.name = name
        self.v = []
        self.f = []
        self.fm = []
        self.fs = []
        self.mats = []
        self._m = [Matrix.Identity(4)]

    # -- frames ---------------------------------------------------------------------------------------------------------
    @contextmanager
    def at(self, x=0.0, y=0.0, z=0.0, rot_z=0.0, scale=1.0, matrix=None):
        M = matrix if matrix is not None else Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot_z, 4, 'Z') @ Matrix.Scale(scale, 4)
        self._m.append(self._m[-1] @ M)
        try:
            yield self
        finally:
            self._m.pop()

    def _mi(self, mat):
        if mat not in self.mats:
            self.mats.append(mat)
        return self.mats.index(mat)

    def add(self, verts, faces, mat, smooth=False):
        """Raw geometry: `verts` are 3-tuples in the current frame, `faces` index into them."""
        M = self._m[-1]
        base = len(self.v)
        for p in verts:
            w = M @ Vector(p)
            self.v.append((w.x, w.y, w.z))
        mi = self._mi(mat)
        for face in faces:
            self.f.append(tuple(base + i for i in face))
            self.fm.append(mi)
            self.fs.append(smooth)

    # -- boxes ----------------------------------------------------------------------------------------------------------
    def box(self, center, size, mat, rot_z=0.0):
        """A box by its centre and full size (sx, sy, sz)."""
        cx, cy, cz = center
        hx, hy, hz = size[0] / 2, size[1] / 2, size[2] / 2
        pts = []
        for dz in (-hz, hz):
            for dx, dy in ((-hx, -hy), (hx, -hy), (hx, hy), (-hx, hy)):
                rx, ry = rot2(dx, dy, rot_z)
                pts.append((cx + rx, cy + ry, cz + dz))
        self.add(pts, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat)

    def box_base(self, base, size, mat, rot_z=0.0):
        """A box standing on `base` = (x, y, z of its bottom centre), with size (sx, sy, height)."""
        self.box((base[0], base[1], base[2] + size[2] / 2), size, mat, rot_z)

    # -- round things ---------------------------------------------------------------------------------------------------
    def cyl(self, base, radius, height, mat, segs=16, r_top=None, smooth=True, caps=True):
        """A vertical cylinder (or cone / frustum with `r_top`) standing on `base`."""
        rt = radius if r_top is None else r_top
        self.tube(base, (base[0], base[1], base[2] + height), radius, mat, segs=segs, smooth=smooth, caps=caps, r_end=rt)

    def tube(self, p0, p1, radius, mat, segs=8, smooth=True, caps=False, r_end=None):
        """A round bar from p0 to p1 in any direction (poles, beams, pipes, truss members)."""
        a, b = Vector(p0), Vector(p1)
        d = b - a
        if d.length < 1e-6:
            return
        d.normalize()
        ref = Vector((0, 0, 1)) if abs(d.z) < 0.95 else Vector((1, 0, 0))
        u = d.cross(ref).normalized()
        w = d.cross(u).normalized()
        r1 = radius if r_end is None else r_end
        pts = []
        for i in range(segs):
            t = 2 * PI * i / segs
            o = u * math.cos(t) + w * math.sin(t)
            pts.append(tuple(a + o * radius))
        for i in range(segs):
            t = 2 * PI * i / segs
            o = u * math.cos(t) + w * math.sin(t)
            pts.append(tuple(b + o * r1))
        faces = [(i, (i + 1) % segs, segs + (i + 1) % segs, segs + i) for i in range(segs)]
        self.add(pts, faces, mat, smooth)
        if caps:
            if radius > 1e-6:
                self.add(pts[:segs], [tuple(reversed(range(segs)))], mat)
            if r1 > 1e-6:
                self.add(pts[segs:], [tuple(range(segs))], mat)

    def polyline(self, pts, radius, mat, segs=6):
        """A chain of tubes through `pts` (cables, rails, garlands)."""
        for a, b in zip(pts[:-1], pts[1:]):
            self.tube(a, b, radius, mat, segs=segs)

    def sphere(self, center, radius, mat, segs=12, rings=8, scale=(1.0, 1.0, 1.0), smooth=True, cut_below=None):
        """An ellipsoid. `cut_below` (a fraction -1..1 of the radius along z) leaves only the part above it (a dome)."""
        cx, cy, cz = center
        lat0 = -PI / 2 if cut_below is None else math.asin(max(-1.0, min(1.0, cut_below)))
        pts, faces = [], []
        for j in range(rings + 1):
            lat = lat0 + (PI / 2 - lat0) * j / rings
            for i in range(segs):
                lon = 2 * PI * i / segs
                pts.append((cx + radius * scale[0] * math.cos(lat) * math.cos(lon), cy + radius * scale[1] * math.cos(lat) * math.sin(lon), cz + radius * scale[2] * math.sin(lat)))
        for j in range(rings):
            for i in range(segs):
                a = j * segs + i
                b = j * segs + (i + 1) % segs
                faces.append((a, b, b + segs, a + segs))
        self.add(pts, faces, mat, smooth)

    def lathe(self, profile, base, mat, segs=16, smooth=True):
        """Spins a profile [(radius, z), ...] (bottom to top) around the vertical axis through `base`."""
        bx, by, bz = base
        pts, faces = [], []
        for r, z in profile:
            for i in range(segs):
                t = 2 * PI * i / segs
                pts.append((bx + r * math.cos(t), by + r * math.sin(t), bz + z))
        for j in range(len(profile) - 1):
            for i in range(segs):
                a = j * segs + i
                b = j * segs + (i + 1) % segs
                faces.append((a, b, b + segs, a + segs))
        self.add(pts, faces, mat, smooth)

    def torus(self, center, R, r, mat, segs=24, rsegs=8, arc=2 * PI, axis='Z', start=0.0):
        """A ring (or an arch with `arc` < 2 pi). `axis` is the axis the ring turns around: 'Z' lies flat, 'Y' stands facing -Y, 'X' stands facing X."""
        closed = arc >= 2 * PI - 1e-6
        n = segs if closed else segs + 1
        pts, faces = [], []
        for i in range(n):
            t = start + arc * i / segs
            for j in range(rsegs):
                p = 2 * PI * j / rsegs
                rad = R + r * math.cos(p)
                a, b, h = rad * math.cos(t), rad * math.sin(t), r * math.sin(p)
                if axis == 'Z':
                    q = (a, b, h)
                elif axis == 'Y':
                    q = (a, h, b)
                else:
                    q = (h, a, b)
                pts.append((center[0] + q[0], center[1] + q[1], center[2] + q[2]))
        for i in range(segs):
            i1 = (i + 1) % n
            if not closed and i + 1 >= n:
                break
            for j in range(rsegs):
                a = i * rsegs + j
                b = i * rsegs + (j + 1) % rsegs
                c = i1 * rsegs + (j + 1) % rsegs
                d = i1 * rsegs + j
                faces.append((a, b, c, d) if axis == 'Y' else (a, d, c, b))
        self.add(pts, faces, mat, True)

    # -- flat and extruded things ---------------------------------------------------------------------------------------
    def quad(self, a, b, c, d, mat):
        self.add([a, b, c, d], [(0, 1, 2, 3)], mat)

    def poly(self, pts, mat):
        """One flat polygon through 3D points (counter-clockwise seen from its front)."""
        self.add(list(pts), [tuple(range(len(pts)))], mat)

    def prism(self, pts_xy, z0, z1, mat, caps=True):
        """Extrudes a simple polygon given as [(x, y), ...] (counter-clockwise seen from above) from z0 up to z1."""
        n = len(pts_xy)
        pts = [(x, y, z0) for x, y in pts_xy] + [(x, y, z1) for x, y in pts_xy]
        faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        if caps:
            faces.append(tuple(reversed(range(n))))
            faces.append(tuple(range(n, 2 * n)))
        self.add(pts, faces, mat)

    def plane(self, center, size, mat, rot_z=0.0):
        """A horizontal rectangle facing up."""
        cx, cy, cz = center
        hx, hy = size[0] / 2, size[1] / 2
        pts = []
        for dx, dy in ((-hx, -hy), (hx, -hy), (hx, hy), (-hx, hy)):
            rx, ry = rot2(dx, dy, rot_z)
            pts.append((cx + rx, cy + ry, cz))
        self.add(pts, [(0, 1, 2, 3)], mat)

    def disc(self, center, radius, mat, segs=32):
        cx, cy, cz = center
        self.add([(cx + radius * math.cos(2 * PI * i / segs), cy + radius * math.sin(2 * PI * i / segs), cz) for i in range(segs)], [tuple(range(segs))], mat)

    def ribbon(self, path_xy, width, z, mat, thickness=0.0, closed=False):
        """A strip of constant width along a polyline [(x, y), ...] (paths, roads, kerbs, painted lines), lying at height z."""
        n = len(path_xy)
        if n < 2:
            return
        left, right = [], []
        for i in range(n):
            if closed:
                p0, p1 = path_xy[(i - 1) % n], path_xy[(i + 1) % n]
            else:
                p0, p1 = path_xy[max(0, i - 1)], path_xy[min(n - 1, i + 1)]
            dx, dy = p1[0] - p0[0], p1[1] - p0[1]
            ln = math.hypot(dx, dy) or 1.0
            nx, ny = -dy / ln, dx / ln
            x, y = path_xy[i]
            left.append((x + nx * width / 2, y + ny * width / 2))
            right.append((x - nx * width / 2, y - ny * width / 2))
        m = n if closed else n - 1
        top = z + thickness
        pts = [(x, y, top) for x, y in left] + [(x, y, top) for x, y in right]
        faces = [((i + 1) % n + n, (i + 1) % n, i, i + n) for i in range(m)]
        self.add(pts, faces, mat)
        if thickness > 0:
            pb = [(x, y, z) for x, y in left] + [(x, y, z) for x, y in right]
            self.add(pts + pb, [(i, (i + 1) % n, 2 * n + (i + 1) % n, 2 * n + i) for i in range(m)] + [(n + (i + 1) % n, n + i, 3 * n + i, 3 * n + (i + 1) % n) for i in range(m)], mat)

    def loft(self, rings, mat, smooth=True, cap_start=False, cap_end=False):
        """Skins a list of rings (each a list of the same number of 3D points, going the same way round)."""
        n = len(rings[0])
        pts = [p for ring in rings for p in ring]
        faces = []
        for j in range(len(rings) - 1):
            for i in range(n):
                a = j * n + i
                b = j * n + (i + 1) % n
                faces.append((a, b, b + n, a + n))
        self.add(pts, faces, mat, smooth)
        if cap_start:
            self.add(rings[0], [tuple(reversed(range(n)))], mat, smooth)
        if cap_end:
            self.add(rings[-1], [tuple(range(n))], mat, smooth)

    # -- structure ------------------------------------------------------------------------------------------------------
    def truss(self, p0, p1, size, mat, chord=0.025, lace=0.012, bay=None):
        """A square box truss from p0 to p1 (stage roofs, towers, gates): four chords and zig-zag lacing. `size` is the side."""
        a, b = Vector(p0), Vector(p1)
        d = b - a
        L = d.length
        if L < 1e-6:
            return
        d.normalize()
        ref = Vector((0, 0, 1)) if abs(d.z) < 0.95 else Vector((1, 0, 0))
        u = d.cross(ref).normalized()
        w = d.cross(u).normalized()
        h = size / 2
        corners = [u * h + w * h, -u * h + w * h, -u * h - w * h, u * h - w * h]
        for c in corners:
            self.tube(tuple(a + c), tuple(b + c), chord, mat, segs=6)
        n = max(1, round(L / (bay or size)))
        step = L / n
        for i in range(n):
            s0 = a + d * (i * step)
            s1 = a + d * ((i + 1) * step)
            for k in range(4):
                c0, c1 = corners[k], corners[(k + 1) % 4]
                if (i + k) % 2 == 0:
                    self.tube(tuple(s0 + c0), tuple(s1 + c1), lace, mat, segs=4)
                else:
                    self.tube(tuple(s0 + c1), tuple(s1 + c0), lace, mat, segs=4)

    # -- output ---------------------------------------------------------------------------------------------------------
    def build(self, collection):
        if not self.f:
            return None
        from . import materials
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        for m in self.mats:
            me.materials.append(materials.get(m))
        me.polygons.foreach_set('material_index', self.fm)
        me.polygons.foreach_set('use_smooth', self.fs)
        me.update()
        ob = bpy.data.objects.new(self.name, me)
        collection.objects.link(ob)
        return ob


# ----------------------------------------------------------------------------------------------------------------------
# Ctx
# ----------------------------------------------------------------------------------------------------------------------
PEOPLE_KINDS = ('cheer', 'dance', 'stand', 'walk', 'sit', 'queue', 'staff', 'security', 'medic', 'bartender', 'performer')

# footprints blocked before any module runs (metres); None = the item's own radius `r` (layout units) times S
PREBLOCK_POINT = {'bar': 9.0, 'stand': 8.0, 'magazin': 9.0, 'punct_info': 4.0, 'bloc_sanitar': 9.0, 'central': 14.0}
PREBLOCK_AREA = ('tent', 'booth', 'amusement', 'hype', 'court', 'hospital', 'vip', 'shop')
PREBLOCK_DOT = {'dome': None, 'vip': None, 'ferris': 16.0, 'tower': 7.0, 'medical': 6.0, 'topup': 3.5, 'atm': 2.5, 'roundabout': 5.5}
_CELL = 8.0

# sign fonts (macOS system fonts; they have the Romanian letters). Unknown names fall back to Blender's built-in font.
FONT_DIR = '/System/Library/Fonts/Supplemental'
FONTS = {'bold': 'Arial Bold.ttf', 'regular': 'Arial.ttf', 'black': 'Arial Black.ttf', 'narrow': 'Arial Narrow Bold.ttf',
         'condensed': 'DIN Condensed Bold.ttf', 'impact': 'Impact.ttf', 'chalk': 'Chalkduster.ttf'}
_fonts = {}


def font(name):
    if name not in _fonts:
        f = None
        path = os.path.join(FONT_DIR, FONTS.get(name, ''))
        if name in FONTS and os.path.exists(path):
            try:
                f = bpy.data.fonts.load(path, check_existing=True)
            except Exception:
                f = None
        _fonts[name] = f
    return _fonts[name]


class Ctx:
    """What every module's `build(ctx)` receives."""

    def __init__(self, layout, time='night', options=None):
        self.layout = layout
        self.time = time                      # 'night' (the hero look) or 'day' (to check shapes)
        self.night = time == 'night'
        self.options = options or {}
        self.points = layout['points']        # [{key, kind, name, x, z, facing?, size?, rect?}]
        self.decor = layout['decor']          # [{id, kind, label, x, z, w?, h?, path?, r?, rows?}]
        self.people = []                      # people requests, turned into figures by the people module
        self.blocks = []                      # footprints nobody may walk through: ('c', X, Y, r) or ('r', X0, Y0, X1, Y1)
        self.lights = []
        self.cameras = {}
        self._grid = {}
        self._grid_n = 0
        self.root = bpy.data.collections.new('CueDrop')
        bpy.context.scene.collection.children.link(self.root)
        self._cols = {}

    # -- layout ---------------------------------------------------------------------------------------------------------
    def of_kind(self, kind):
        """Work points of one kind ('scena', 'poarta', 'bar', 'magazin', 'punct_info', 'bloc_sanitar', 'sector', 'central', 'stand')."""
        return [p for p in self.points if p['kind'] == kind]

    def point(self, key):
        return next(p for p in self.points if p['key'] == key)

    def decor_of(self, *kinds):
        return [d for d in self.decor if d['kind'] in kinds]

    def decor_id(self, id_):
        return next(d for d in self.decor if d['id'] == id_)

    def world(self, p):
        """Blender (X, Y) of a point or a decor item (any dict with x and z)."""
        return to_world(p['x'], p['z'])

    def yaw(self, p):
        """rot_z of a work point: its `facing` when the layout gives one, else towards the middle of the ground."""
        if p.get('facing'):
            return FACING[p['facing']]
        X, Y = self.world(p)
        return yaw_to_centre(X, Y)

    def rect_world(self, d):
        """An area decor item (x, z, w, h) as Blender (X0, Y0, X1, Y1) with X0 < X1 and Y0 < Y1."""
        X0, Y1 = to_world(d['x'] - d['w'] / 2, d['z'] - d['h'] / 2)
        X1, Y0 = to_world(d['x'] + d['w'] / 2, d['z'] + d['h'] / 2)
        return (X0, Y0, X1, Y1)

    def path_world(self, d):
        return [to_world(x, z) for x, z in d['path']]

    # -- scene ----------------------------------------------------------------------------------------------------------
    def col(self, name):
        """A named collection under 'CueDrop' (one per module is a good habit)."""
        if name not in self._cols:
            c = bpy.data.collections.new(name)
            self.root.children.link(c)
            self._cols[name] = c
        return self._cols[name]

    def rng(self, seed):
        """A seeded random source: the same seed text gives the same map on every run."""
        return random.Random(seed_of(seed))

    def builder(self, name):
        return MeshBuilder(name)

    # -- footprints -----------------------------------------------------------------------------------------------------
    def block_circle(self, X, Y, r):
        self.blocks.append(('c', X, Y, r))

    def block_rect(self, X0, Y0, X1, Y1):
        self.blocks.append(('r', min(X0, X1), min(Y0, Y1), max(X0, X1), max(Y0, Y1)))

    def block_box(self, X, Y, sx, sy, rot_z=0.0):
        """Blocks a rotated rectangle (approximated by circles along it)."""
        n = max(1, int(max(sx, sy) / max(0.5, min(sx, sy))))
        r = min(sx, sy) / 2 * 1.15
        long_x = sx >= sy
        for i in range(n):
            t = (i + 0.5) / n - 0.5
            lx, ly = (t * sx, 0.0) if long_x else (0.0, t * sy)
            wx, wy = local_to_world(X, Y, rot_z, lx, ly)
            self.blocks.append(('c', wx, wy, r))

    def preblock(self):
        """
        Blocks the footprint of every venue of the layout up front (the harness calls this before any module), so crowds
        and walkers keep clear of bars, stands, domes, courts... whatever the build order. Stages are NOT blocked here:
        a stage module blocks its own structures before it asks for its crowd.
        """
        for p in self.points:
            r = PREBLOCK_POINT.get(p['kind'])
            if r:
                X, Y = self.world(p)
                self.block_circle(X, Y, r)
        for d in self.decor:
            k = d['kind']
            if k in PREBLOCK_AREA and 'w' in d:
                self.block_rect(*self.rect_world(d))
            elif k in PREBLOCK_DOT and 'w' not in d:
                X, Y = self.world(d)
                r = PREBLOCK_DOT[k]
                self.block_circle(X, Y, d.get('r', 2) * S if r is None else r)

    def _index_blocks(self):
        for b in self.blocks[self._grid_n:]:
            if b[0] == 'c':
                x0, y0, x1, y1 = b[1] - b[3], b[2] - b[3], b[1] + b[3], b[2] + b[3]
            else:
                x0, y0, x1, y1 = b[1], b[2], b[3], b[4]
            for i in range(int(math.floor((x0 - 3.0) / _CELL)), int(math.floor((x1 + 3.0) / _CELL)) + 1):
                for j in range(int(math.floor((y0 - 3.0) / _CELL)), int(math.floor((y1 + 3.0) / _CELL)) + 1):
                    self._grid.setdefault((i, j), []).append(b)
        self._grid_n = len(self.blocks)

    def is_blocked(self, X, Y, margin=0.3):
        """True when (X, Y) lies inside a blocked footprint (or within `margin` metres of one; margin at most 3)."""
        if self._grid_n != len(self.blocks):
            self._index_blocks()
        for b in self._grid.get((int(math.floor(X / _CELL)), int(math.floor(Y / _CELL))), ()):
            if b[0] == 'c':
                if (X - b[1]) ** 2 + (Y - b[2]) ** 2 < (b[3] + margin) ** 2:
                    return True
            elif b[1] - margin < X < b[3] + margin and b[2] - margin < Y < b[4] + margin:
                return True
        return False

    def inside_ground(self, X, Y, margin=2.0):
        """True when (X, Y) lies inside the festival fence."""
        return abs(X) < HALF - margin and abs(Y) < HALF - margin

    def alley_clearance(self, X, Y):
        """Metres from (X, Y) to the edge of the nearest alley or roundabout paving (negative: on the paving)."""
        best = 1e9
        for d in self.decor:
            if d['kind'] == 'alley':
                pts = self.path_world(d)
                half = d.get('r', 2) * S / 2
                for a, b in zip(pts[:-1], pts[1:]):
                    best = min(best, _seg_dist(X, Y, a, b) - half)
            elif d['kind'] == 'roundabout':
                cx, cy = self.world(d)
                best = min(best, math.hypot(X - cx, Y - cy) - d.get('r', 3) * S)
        return best

    # -- people ---------------------------------------------------------------------------------------------------------
    def add_person(self, kind, X, Y, yaw=0.0, z=0.0, scale=1.0, tag=None):
        """
        Asks for one person. `kind` is one of PEOPLE_KINDS: 'cheer' / 'dance' (a stage crowd), 'stand', 'walk', 'sit',
        'queue', 'staff', 'security', 'medic', 'bartender', 'performer'.
        `yaw` is the rot_z of the person's front (-Y). `z` is the world height of the floor under the feet; for 'sit'
        it is the world height of the SEAT top instead (a bench on the ground: 0.45), and the floor is 0.45 below it.
        """
        self.people.append({'kind': kind, 'x': X, 'y': Y, 'z': z, 'yaw': yaw, 'scale': scale, 'tag': tag})

    def queue(self, X, Y, yaw, n, spacing=0.75, kind='queue', wobble=0.18, seed='q'):
        """A line of `n` people starting at (X, Y) and growing BACKWARDS from there; everybody looks along `yaw`."""
        rnd = self.rng(f'{seed}:{X:.1f}:{Y:.1f}')
        fx, fy = front_dir(yaw)
        rx, ry = right_dir(yaw)
        for i in range(n):
            side = (rnd.random() - 0.5) * 2 * wobble
            px = X - fx * spacing * i + rx * side
            py = Y - fy * spacing * i + ry * side
            self.add_person(kind, px, py, yaw + (rnd.random() - 0.5) * 0.5, scale=0.94 + rnd.random() * 0.12)

    def crowd_area(self, X, Y, yaw, width, depth, count, kind='cheer', seed='crowd', z=0.0, taper=0.35, mix=None, ignore_blocks=False):
        """
        A crowd that looks along `yaw`, standing in a rectangle `width` wide and `depth` deep whose FRONT edge middle is
        (X, Y): the first row stands there, the rest stand behind it. Dense at the front, thinning to the back and the
        sides, never inside a blocked footprint (every venue of the layout is blocked from the start, see `preblock`;
        pass ignore_blocks=True for people INSIDE your own venue). `mix` = {kind: share} gives several kinds
        (default: all `kind`). Returns how many people were placed.
        """
        rnd = self.rng(f'{seed}:{X:.1f}:{Y:.1f}')
        kinds, weights = (list(mix.keys()), list(mix.values())) if mix else ([kind], [1.0])
        bx, by = -math.sin(yaw), math.cos(yaw)       # backwards
        rx, ry = right_dir(yaw)
        placed, tries = 0, 0
        cell = max(0.55, math.sqrt(width * depth * 0.62 / max(1, count)))
        taken = set()
        while placed < count and tries < count * 30:
            tries += 1
            d = depth * (rnd.random() ** 1.55)                    # more people near the front
            half = width / 2 * (1.0 - taper * 0.5 + taper * (d / depth))
            s = (rnd.random() * 2 - 1) * half * (0.35 + 0.65 * rnd.random() ** 0.5)
            key = (round(s / cell), round(d / cell))
            if key in taken:
                continue
            px = X + bx * d + rx * s
            py = Y + by * d + ry * s
            if not ignore_blocks and self.is_blocked(px, py, 0.25):
                continue
            taken.add(key)
            k = rnd.choices(kinds, weights)[0]
            self.add_person(k, px, py, yaw + (rnd.random() - 0.5) * 0.6, z=z, scale=0.92 + rnd.random() * 0.16)
            placed += 1
        return placed

    # -- instances ------------------------------------------------------------------------------------------------------
    def scatter(self, name, proto, placements, collection):
        """
        Draws the object `proto` (built at the origin, front -Y, standing on z = 0) once per placement, cheaply: every
        copy is an instance and gets its own value of `Object Info > Random` in shaders (use it for colour variety).
        `placements` = [(X, Y, z, rot_z, scale), ...]. Returns the instancer object. A proto can be scattered only once.
        """
        if not placements:
            return None
        v, f = [], []
        for (X, Y, z, yaw, sc) in placements:
            h = sc / 2
            base = len(v)
            for dx, dy in ((-h, -h), (h, -h), (h, h), (-h, h)):
                rx, ry = rot2(dx, dy, yaw)
                v.append((X + rx, Y + ry, z))
            f.append((base, base + 1, base + 2, base + 3))
        me = bpy.data.meshes.new(name)
        me.from_pydata(v, [], f)
        me.update()
        inst = bpy.data.objects.new(name, me)
        collection.objects.link(inst)
        inst.instance_type = 'FACES'
        inst.use_instance_faces_scale = True
        inst.instance_faces_scale = 1.0
        inst.show_instancer_for_render = False
        inst.show_instancer_for_viewport = False
        if proto.name not in collection.objects:
            for c in list(proto.users_collection):
                c.objects.unlink(proto)
            collection.objects.link(proto)
        proto.parent = inst
        proto.location = (0.0, 0.0, 0.0)
        proto.rotation_euler = (0.0, 0.0, 0.0)
        return inst

    # -- lights ---------------------------------------------------------------------------------------------------------
    def _light(self, name, kind, loc, power, color, col):
        ld = bpy.data.lights.new(name, kind)
        ld.energy = power
        ld.color = color[:3]
        ob = bpy.data.objects.new(name, ld)
        ob.location = loc
        self.col(col).objects.link(ob)
        self.lights.append(ob)
        return ob

    @staticmethod
    def _aim(ob, target):
        d = Vector(target) - Vector(ob.location)
        if d.length > 1e-6:
            ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()

    def spot(self, name, loc, target, power, color=(1, 1, 1), angle_deg=25.0, blend=0.25, radius=0.15, col='Lights'):
        """A spot light at `loc` aimed at `target`. `power` in watts (stage beams 3000 to 30000, a lamp 200 to 1500)."""
        ob = self._light(name, 'SPOT', loc, power, color, col)
        ob.data.spot_size = math.radians(angle_deg)
        ob.data.spot_blend = blend
        ob.data.shadow_soft_size = radius
        self._aim(ob, target)
        return ob

    def point_light(self, name, loc, power, color=(1, 1, 1), radius=0.15, col='Lights'):
        ob = self._light(name, 'POINT', loc, power, color, col)
        ob.data.shadow_soft_size = radius
        return ob

    def area(self, name, loc, target, power, color=(1, 1, 1), size=(1.0, 1.0), col='Lights'):
        ob = self._light(name, 'AREA', loc, power, color, col)
        ob.data.shape = 'RECTANGLE'
        ob.data.size, ob.data.size_y = size
        self._aim(ob, target)
        return ob

    # -- text -----------------------------------------------------------------------------------------------------------
    def text(self, body, loc, size, mat, rot_z=0.0, upright=True, extrude=0.03, align='CENTER', col='Signs', font_name='bold'):
        """
        A sign: real 3D letters, `size` metres high. Upright text stands on `loc` (its baseline middle) and its face
        looks along the local front (-Y) turned by rot_z; flat text (upright=False) lies on the ground, readable from
        the south when rot_z = 0. Fonts: 'bold', 'regular', 'black', 'narrow', 'condensed', 'impact', 'chalk'.
        Romanian letters work. Keep to a few hundred signs in the whole map.
        """
        from . import materials
        cu = bpy.data.curves.new(f'T_{body[:20]}', 'FONT')
        f = font(font_name)
        if f is not None:
            cu.font = f
        cu.body = body
        cu.size = size
        cu.extrude = extrude
        cu.align_x = align
        cu.materials.append(materials.get(mat))
        ob = bpy.data.objects.new(f'T_{body[:20]}', cu)
        ob.location = loc
        ob.rotation_euler = (PI / 2 if upright else 0.0, 0.0, rot_z)
        self.col(col).objects.link(ob)
        return ob

    # -- cameras --------------------------------------------------------------------------------------------------------
    def camera(self, name, loc, target, lens=35.0, dof=None):
        """A named camera (`--cam name` renders through it). `dof` = f-stop, focused on the target."""
        cd = bpy.data.cameras.new(f'CAM_{name}')
        cd.lens = lens
        cd.clip_start = 0.2
        cd.clip_end = 5000.0
        ob = bpy.data.objects.new(f'CAM_{name}', cd)
        ob.location = loc
        self._aim(ob, target)
        if dof:
            cd.dof.use_dof = True
            cd.dof.aperture_fstop = dof
            cd.dof.focus_distance = (Vector(target) - Vector(loc)).length
        self.col('Cameras').objects.link(ob)
        self.cameras[name] = ob
        return ob


def load_layout(path=None):
    path = path or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'layout.json')
    with open(path, encoding='utf8') as fh:
        return json.load(fh)
