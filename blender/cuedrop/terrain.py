"""
Cue Drop festival map: TERRAIN. The ground everywhere, the beach and the sea, the alleys and roundabouts, the perimeter
fence, and the life on the ground (trampled zones, tyre tracks, puddles, cable ramps, painted signs, grass tufts,
sandbags, pallets).

Everything flat lies on the base at z = 0. Layers above it (heights of their TOP surface):
  0.008-0.010  farm tracks outside the fence
  0.012-0.018  trampled dirt in front of the stages, worn paths, tyre ruts, the Food Corner gravel (blended into the grass)
  0.020        puddles
  0.060-0.080  alley paving (one height per alley, 2 mm apart, so crossings never flicker), kerbs 1.5 cm above it
  0.088-0.090  roundabout discs
"""
import math

import bpy

from . import materials
from .core import HALF, PI, S, font, front_dir, local_to_world, rot2, to_world
from .core import MeshBuilder
from .materials import NT

MOD = 'Terrain'


# ----------------------------------------------------------------------------------------------------------------------
# small helpers
# ----------------------------------------------------------------------------------------------------------------------
def _clamp(v, a, b):
    return a if v < a else b if v > b else v


def _smooth(t):
    t = _clamp(t, 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _norm(dx, dy):
    ln = math.hypot(dx, dy) or 1.0
    return dx / ln, dy / ln


def _seg_dist(X, Y, a, b):
    ax, ay = a
    bx, by = b
    dx, dy = bx - ax, by - ay
    ln = dx * dx + dy * dy
    t = 0.0 if ln < 1e-9 else _clamp(((X - ax) * dx + (Y - ay) * dy) / ln, 0.0, 1.0)
    return math.hypot(X - (ax + t * dx), Y - (ay + t * dy))


def fillet(pts, R, n=10):
    """Rounds the corners of a polyline with quadratic arcs of about radius R."""
    if len(pts) < 3:
        return list(pts)
    out = [pts[0]]
    for k in range(1, len(pts) - 1):
        A, B, C = pts[k - 1], pts[k], pts[k + 1]
        ux, uy = _norm(B[0] - A[0], B[1] - A[1])
        vx, vy = _norm(C[0] - B[0], C[1] - B[1])
        la = math.hypot(B[0] - A[0], B[1] - A[1])
        lc = math.hypot(C[0] - B[0], C[1] - B[1])
        turn = math.acos(_clamp(ux * vx + uy * vy, -1.0, 1.0))
        if turn < 0.03:
            out.append(B)
            continue
        t = min(R * math.tan(turn / 2), 0.45 * la, 0.45 * lc)
        T1 = (B[0] - ux * t, B[1] - uy * t)
        T2 = (B[0] + vx * t, B[1] + vy * t)
        for j in range(n + 1):
            s = j / n
            a, b, c = (1 - s) ** 2, 2 * s * (1 - s), s * s
            out.append((a * T1[0] + b * B[0] + c * T2[0], a * T1[1] + b * B[1] + c * T2[1]))
    out.append(pts[-1])
    return out


def resample(pts, step):
    """Points along a polyline every `step` metres (keeps the corners)."""
    out = [pts[0]]
    for a, b in zip(pts[:-1], pts[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        n = max(1, int(math.ceil(L / step)))
        for i in range(1, n + 1):
            t = i / n
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return out


def offset_path(pts, off):
    """The polyline moved sideways by `off` (positive = to the left of the direction of travel)."""
    n = len(pts)
    out = []
    for i in range(n):
        p0, p1 = pts[max(0, i - 1)], pts[min(n - 1, i + 1)]
        dx, dy = _norm(p1[0] - p0[0], p1[1] - p0[1])
        out.append((pts[i][0] - dy * off, pts[i][1] + dx * off))
    return out


def path_len(pts):
    return sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts[:-1], pts[1:]))


def point_at(pts, s):
    """Point and unit direction at arc length s along a polyline."""
    for a, b in zip(pts[:-1], pts[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if s <= L or b is pts[-1]:
            t = _clamp(s / L if L > 0 else 0.0, 0.0, 1.0)
            d = _norm(b[0] - a[0], b[1] - a[1])
            return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), d
        s -= L
    return pts[-1], _norm(pts[-1][0] - pts[-2][0], pts[-1][1] - pts[-2][1])


def yaw_reading(dx, dy):
    """rot_z for flat text / arrows whose 'up' points along (dx, dy) (so a walker going that way reads it)."""
    return math.atan2(-dx, dy)


# ----------------------------------------------------------------------------------------------------------------------
# a MeshBuilder that also carries a per-vertex weight ('tw') for the blended ground materials
# ----------------------------------------------------------------------------------------------------------------------
class WBuilder(MeshBuilder):
    def __init__(self, name):
        super().__init__(name)
        self.w = []

    def addw(self, verts, faces, mat, weights):
        self.add(verts, faces, mat)
        self.w.extend(weights)

    def build(self, collection):
        ob = super().build(collection)
        if ob is not None and len(self.w) == len(self.v):
            a = ob.data.attributes.new('tw', 'FLOAT', 'POINT')
            a.data.foreach_set('value', self.w)
        return ob

    def blob(self, cx, cy, z, hw, hd, yaw, mat, rng, core=0.5, wmax=1.0, rings=6, segs=48, wobble=1.0, square=3.0):
        """An irregular rounded patch, weight wmax in its core fading to 0 at its rim."""
        ph = [rng.random() * 2 * PI for _ in range(5)]
        amps = [0.07 * wobble, 0.05 * wobble, 0.035 * wobble, 0.02 * wobble, 0.012 * wobble]
        frq = [2, 3, 5, 8, 13]
        verts = [(cx, cy, z)]
        ws = [wmax]
        for k in range(1, rings + 1):
            f = k / rings
            wk = wmax * (1.0 - _smooth((f - core) / (1.0 - core))) if f > core else wmax
            for i in range(segs):
                t = 2 * PI * i / segs
                nn = 1.0 + sum(a * math.sin(q * t + p) for a, q, p in zip(amps, frq, ph))
                c, s = math.cos(t), math.sin(t)
                r = 1.0 / ((abs(c) ** square + abs(s) ** square) ** (1.0 / square))
                X, Y = local_to_world(cx, cy, yaw, hw * r * c * nn * f, hd * r * s * nn * f)
                verts.append((X, Y, z))
                ws.append(wk)
        faces = [(0, 1 + i, 1 + (i + 1) % segs) for i in range(segs)]
        for k in range(rings - 1):
            a0, b0 = 1 + k * segs, 1 + (k + 1) * segs
            for i in range(segs):
                j = (i + 1) % segs
                faces.append((a0 + i, b0 + i, b0 + j, a0 + j))
        self.addw(verts, faces, mat, ws)

    def strip(self, path, width, z, mat, wmax=1.0, taper=0.15, prof=(0.0, 0.75, 1.0, 0.75, 0.0)):
        """A weighted strip along a path (worn paths, ruts), fading out at its two ends."""
        n = len(path)
        if n < 2:
            return
        L = path_len(path)
        lanes = len(prof)
        offs = [(-0.5 + j / (lanes - 1)) * width for j in range(lanes)]
        verts, ws = [], []
        s = 0.0
        for i in range(n):
            if i:
                s += math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])
            p0, p1 = path[max(0, i - 1)], path[min(n - 1, i + 1)]
            dx, dy = _norm(p1[0] - p0[0], p1[1] - p0[1])
            end = min(s, L - s) / max(1e-6, taper * L) if taper > 0 else 1.0
            fe = _smooth(end)
            for j in range(lanes):
                verts.append((path[i][0] - dy * offs[j], path[i][1] + dx * offs[j], z))
                ws.append(wmax * prof[j] * fe)
        faces = []
        for i in range(n - 1):
            for j in range(lanes - 1):
                a = i * lanes + j
                faces.append((a, a + lanes, a + lanes + 1, a + 1))
        self.addw(verts, faces, mat, ws)


# ----------------------------------------------------------------------------------------------------------------------
# materials of this module
# ----------------------------------------------------------------------------------------------------------------------
class _FlatNT(NT):
    """Texture coordinates with z flattened, so a blended layer a centimetre above the ground matches it exactly."""

    def coords(self, scale=1.0, kind='Object', rot_z=0.0, loc=(0.0, 0.0, 0.0)):
        tc = self.t.nodes.new('ShaderNodeTexCoord')
        mp = self.t.nodes.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = (scale, scale, 0.0)
        mp.inputs['Rotation'].default_value = (0.0, 0.0, rot_z)
        mp.inputs['Location'].default_value = loc
        self.t.links.new(tc.outputs[kind], mp.inputs['Vector'])
        return mp.outputs['Vector']


def _shader_of(nt, fn):
    fn(nt)
    return nt.out.inputs['Surface'].links[0].from_node


def _mix_sh(nt, fac, a, b):
    mx = nt.new('ShaderNodeMixShader')
    nt.put(mx.inputs[0], fac)
    nt.t.links.new(a.outputs[0], mx.inputs[1])
    nt.t.links.new(b.outputs[0], mx.inputs[2])
    return mx


def _weight_fac(nt, lo, sharp, amt=1.1, big=0.0):
    P = nt.coords()
    w = nt.new('ShaderNodeAttribute', attribute_name='tw').outputs['Fac']
    n1 = nt.math('SUBTRACT', nt.noise(P, 0.22, detail=4, rough=0.6), 0.5)
    n2 = nt.math('SUBTRACT', nt.noise(P, 1.9, detail=3), 0.5)
    nn = nt.math('ADD', nt.math('MULTIPLY', n1, amt), nt.math('MULTIPLY', n2, 0.45))
    if big:
        n0 = nt.math('SUBTRACT', nt.noise(P, 0.045, detail=3, rough=0.5), 0.5)
        nn = nt.math('ADD', nn, nt.math('MULTIPLY', n0, big))
    v = nt.math('MULTIPLY', w, nt.math('ADD', nn, 1.3))
    return nt.math('MULTIPLY', nt.math('SUBTRACT', v, lo), sharp, clamp=True)


def _clear(nt):
    return nt.new('ShaderNodeBsdfTransparent', Color='#ffffff')


def _blend(other, lo=0.5, sharp=4.0, amt=1.1, big=0.0):
    """`other` where the vertex weight (plus noise) is high, see-through where it is low: patches stack like paint."""
    def fn(nt):
        nt.__class__ = _FlatNT
        b = _shader_of(nt, other)
        nt.surface(_mix_sh(nt, _weight_fac(nt, lo, sharp, amt, big), _clear(nt), b))
    return fn


def _rut(nt):
    P = nt.coords()
    mid = nt.noise(P, 0.9, detail=5, rough=0.6)
    col = nt.ramp(mid, [(0.25, '#2e241a'), (0.75, '#4d3d2b')])
    nt.pbr(col, rough=0.8, normal=nt.bump(nt.noise(P, 9.0, detail=3), 0.4, 0.02))


def _water_film(nt):
    P = nt.coords()
    nt.pbr('#0c0d0d', rough=0.025, normal=nt.bump(nt.noise(P, 3.0, detail=3), 0.08, 0.01), Specular_IOR_Level=0.6)


def _puddle(base_fn):
    def fn(nt):
        nt.__class__ = _FlatNT
        a = _clear(nt)
        mud = _shader_of(nt, lambda n: n.pbr(n.ramp(n.noise(n.coords(), 2.0, detail=4), [(0.3, '#2b2118'), (0.7, '#3d3022')]), rough=0.55))
        wat = _shader_of(nt, _water_film)
        m1 = _mix_sh(nt, _weight_fac(nt, 0.12, 5.0, 0.8), a, mud)
        nt.surface(_mix_sh(nt, _weight_fac(nt, 0.7, 9.0, 0.6), m1, wat))
    return fn


def _fence_mesh(nt):
    x, _, z = nt.xyz(nt.coords())
    u = nt.math('FRACT', nt.math('DIVIDE', x, 0.1))
    v = nt.math('FRACT', nt.math('DIVIDE', z, 0.25))
    wire = nt.math('MAXIMUM', nt.math('LESS_THAN', u, 0.07), nt.math('LESS_THAN', v, 0.03))
    tr = nt.new('ShaderNodeBsdfTransparent', Color='#ffffff')
    me = nt.new('ShaderNodeBsdfPrincipled', Base_Color='#a7adb2', Roughness=0.38, Metallic=0.9)
    nt.surface(_mix_sh(nt, wire, tr, me))


def _net(nt):
    x, _, z = nt.xyz(nt.coords())
    u = nt.math('FRACT', nt.math('DIVIDE', x, 0.1))
    v = nt.math('FRACT', nt.math('DIVIDE', z, 0.1))
    wire = nt.math('MAXIMUM', nt.math('LESS_THAN', u, 0.09), nt.math('LESS_THAN', v, 0.09))
    tr = nt.new('ShaderNodeBsdfTransparent', Color='#ffffff')
    me = nt.new('ShaderNodeBsdfPrincipled', Base_Color='#121212', Roughness=0.8)
    nt.surface(_mix_sh(nt, wire, tr, me))


def _foam(nt):
    P = nt.coords()
    n = nt.noise(P, 1.1, detail=6, rough=0.65, distortion=1.4)
    c = nt.voronoi(P, 3.5)
    fac = nt.ramp(nt.math('ADD', n, nt.math('MULTIPLY', c, 0.25)), [(0.5, 0.0), (0.66, 1.0)])
    tr = nt.new('ShaderNodeBsdfTransparent', Color='#ffffff')
    fo = nt.new('ShaderNodeBsdfPrincipled', Base_Color='#e4eef0', Roughness=0.6)
    nt.surface(_mix_sh(nt, fac, tr, fo))


def _rows(nt, axis, period, soil, crop, cover, rough=0.85, bump=0.4):
    P = nt.coords()
    rows = nt.wave(P, 0.314 / period, distortion=0.4, detail=1.0, direction=axis)
    patch = nt.noise(P, 0.02, detail=3)
    fine = nt.noise(P, 6.0, detail=3)
    c = nt.ramp(nt.math('ADD', rows, nt.math('MULTIPLY', nt.math('SUBTRACT', patch, 0.5), cover)), [(0.42, soil), (0.62, crop)])
    c = nt.mix(nt.math('MULTIPLY', fine, 0.3), c, '#2a2116')
    nt.pbr(c, rough=rough, normal=nt.bump(nt.math('ADD', rows, nt.math('MULTIPLY', fine, 0.3)), bump, 0.05))


def _tuft(nt):
    _, _, z = nt.xyz(nt.coords())
    c = nt.ramp(z, [(0.0, '#3d4a22'), (0.35, '#6b6e35'), (0.8, '#a8955c')])
    c = nt.mix(nt.math('MULTIPLY', nt.random(), 0.5), c, '#4f6a2a')
    nt.pbr(c, rough=0.75, Sheen_Weight=0.3)


def _register_materials():
    materials.register('terrain.blend_dirt', _blend(materials._m_dirt, lo=0.5, sharp=3.0, amt=1.3, big=0.5))
    materials.register('terrain.blend_trample', _blend(materials._m_dirt, lo=0.55, sharp=2.2, amt=1.5, big=1.3))
    materials.register('terrain.blend_rut', _blend(_rut, lo=0.45, sharp=2.6, amt=1.6, big=0.4))
    materials.register('terrain.blend_gravel', _blend(materials._m_gravel, lo=0.45, sharp=7.0, amt=0.6))
    materials.register('terrain.puddle_dirt', _puddle(materials._m_dirt))
    materials.register('terrain.puddle_grass', _puddle(lambda n: materials._grass(n, 1.0)))
    materials.register('terrain.fence_mesh', _fence_mesh)
    materials.register('terrain.net', _net)
    materials.register('terrain.foam', _foam)
    materials.register('terrain.tuft', _tuft)
    for ax in ('X', 'Y'):
        materials.register(f'terrain.ploughed_{ax}', lambda nt, a=ax: _rows(nt, a, 0.75, '#3a2c1e', '#5e4a33', 0.3, 0.95, 0.9))
        materials.register(f'terrain.crop_{ax}', lambda nt, a=ax: _rows(nt, a, 0.9, '#5a4630', '#3c5a22', 0.5))
        materials.register(f'terrain.stubble_{ax}', lambda nt, a=ax: _rows(nt, a, 0.6, '#9c8550', '#c4ad6e', 0.4, 0.9, 0.25))
        materials.register(f'terrain.sunflower_{ax}', lambda nt, a=ax: _rows(nt, a, 0.8, '#3e4a1f', '#5c7428', 0.6))


# ----------------------------------------------------------------------------------------------------------------------
# text baked into a mesh (for scattered protos: fence banners)
# ----------------------------------------------------------------------------------------------------------------------
_text_cache = {}


def text_geo(body, size, font_name='bold', extrude=0.004):
    """Verts (upright, facing -Y, baseline at z = 0, centred on x = 0) and faces of a text."""
    key = (body, size, font_name, extrude)
    if key in _text_cache:
        return _text_cache[key]
    cu = bpy.data.curves.new('tmp_txt', 'FONT')
    f = font(font_name)
    if f is not None:
        cu.font = f
    cu.body = body
    cu.size = size
    cu.extrude = extrude
    cu.align_x = 'CENTER'
    ob = bpy.data.objects.new('tmp_txt', cu)
    bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = ev.to_mesh()
    verts = [(v.co.x, -v.co.z, v.co.y) for v in me.vertices]
    faces = [tuple(p.vertices) for p in me.polygons]
    ev.to_mesh_clear()
    bpy.data.objects.remove(ob, do_unlink=True)
    bpy.data.curves.remove(cu)
    _text_cache[key] = (verts, faces)
    return verts, faces


def add_text(mb, body, x, y, z, size, mat, back=False, font_name='bold'):
    verts, faces = text_geo(body, size, font_name)
    if back:
        verts = [(-vx + x, -vy + y, vz + z) for vx, vy, vz in verts]
    else:
        verts = [(vx + x, vy + y, vz + z) for vx, vy, vz in verts]
    mb.add(verts, faces, mat)


# ----------------------------------------------------------------------------------------------------------------------
# geometry helpers
# ----------------------------------------------------------------------------------------------------------------------
def slab_x(mb, x0, x1, top0, top1, y0, y1, thick, mat):
    """A board running along X from x0 to x1, its top rising from top0 to top1, between y0 and y1."""
    pts = [(x0, y0, top0 - thick), (x1, y0, top1 - thick), (x1, y1, top1 - thick), (x0, y1, top0 - thick),
           (x0, y0, top0), (x1, y0, top1), (x1, y1, top1), (x0, y1, top0)]
    mb.add(pts, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat)


def slab_xz(mb, x0, z0, x1, z1, y0, y1, thick, mat):
    """A tilted board in the XZ plane from (x0, z0) to (x1, z1) (backrests, ramps), between y0 and y1."""
    dx, dz = x1 - x0, z1 - z0
    ln = math.hypot(dx, dz) or 1.0
    nx, nz = -dz / ln * thick, dx / ln * thick
    pts = [(x0, y0, z0), (x1, y0, z1), (x1, y1, z1), (x0, y1, z0),
           (x0 + nx, y0, z0 + nz), (x1 + nx, y0, z1 + nz), (x1 + nx, y1, z1 + nz), (x0 + nx, y1, z0 + nz)]
    mb.add(pts, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat)


def ring_prism(mb, cx, cy, r0, r1, z0, z1, mat, segs=48):
    """A flat annulus with thickness (kerbs, planter walls)."""
    mb.lathe([(r0, z0), (r1, z0), (r1, z1), (r0, z1), (r0, z0)], (cx, cy, 0.0), mat, segs=segs, smooth=False)


def circle_pts(cx, cy, r, segs):
    return [(cx + r * math.cos(2 * PI * i / segs), cy + r * math.sin(2 * PI * i / segs)) for i in range(segs)]


# ----------------------------------------------------------------------------------------------------------------------
# the beach profile
# ----------------------------------------------------------------------------------------------------------------------
PROF = [(0.0, 0.0), (3.0, -0.02), (6.0, -0.05), (9.0, -0.09), (12.0, -0.14), (14.5, -0.2), (16.5, -0.25), (18.5, -0.31),
        (20.5, -0.37), (23.0, -0.46), (27.0, -0.62), (35.0, -0.9), (50.0, -1.4)]
WET_FROM = 5          # PROF index where wet sand begins
SEA_Z = -0.35


def shore_shift(Y):
    """How far (m) the waterline moves seaward at Y: a few gentle bays and cusps."""
    return 2.2 * math.sin(Y / 41.0 + 0.7) + 1.1 * math.sin(Y / 13.7 + 2.1) + 0.45 * math.sin(Y / 4.3 + 0.3)


def _k(dx):
    return _clamp((dx - 8.0) / 8.0, 0.0, 1.0)


def col_dx(j, Y):
    dx = PROF[j][0]
    extra = shore_shift(Y) * _k(dx)
    if j == WET_FROM:
        extra += 0.9 * math.sin(Y / 6.9 + 1.0) + 0.4 * math.sin(Y / 2.3)
    return dx + extra


def sand_z(X, Y):
    dx = X - HALF
    prev = (col_dx(0, Y), PROF[0][1])
    if dx <= prev[0]:
        return 0.0
    for j in range(1, len(PROF)):
        cur = (col_dx(j, Y), PROF[j][1])
        if dx <= cur[0]:
            t = (dx - prev[0]) / max(1e-6, cur[0] - prev[0])
            return prev[1] + (cur[1] - prev[1]) * t
        prev = cur
    return PROF[-1][1]


def waterline_x(Y):
    """World X where the sand meets the sea at Y."""
    lo, hi = HALF, HALF + 50.0
    for _ in range(30):
        mid = (lo + hi) / 2
        if sand_z(mid, Y) > SEA_Z:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


# ----------------------------------------------------------------------------------------------------------------------
# build
# ----------------------------------------------------------------------------------------------------------------------
def build(ctx):
    _register_materials()
    col = ctx.col(MOD)
    st = {'night': ctx.night}
    ground(ctx, col)
    trample(ctx, col)
    alleys(ctx, col)
    roundabouts(ctx, col)
    fence(ctx, col)
    beach(ctx, col)
    boats(ctx, col)
    ground_life(ctx, col)
    return st


# ----------------------------------------------------------------------------------------------------------------------
# the base ground: festival square + farmland patchwork
# ----------------------------------------------------------------------------------------------------------------------
FAR = 3000.0


def ground(ctx, col):
    rng = ctx.rng('terrain.fields')
    mb = ctx.builder('terrain_ground')
    tracks = ctx.builder('terrain_farm_tracks')
    mb.plane((0.0, 0.0, 0.0), (2 * HALF, 2 * HALF), 'grass_worn')

    xs = [-HALF]
    while xs[-1] > -FAR:
        xs.append(max(-FAR, xs[-1] - rng.uniform(110.0, 260.0)))
    xs = list(reversed(xs))
    cols = list(zip(xs[:-1], xs[1:])) + [(-HALF, HALF)]

    kinds = [('grass', 0.22), ('dirt', 0.05), ('stubble', 0.24), ('ploughed', 0.16), ('crop', 0.2), ('sunflower', 0.13)]
    names, weights = [k for k, _ in kinds], [w for _, w in kinds]

    def mat_for():
        k = rng.choices(names, weights)[0]
        if k in ('grass', 'dirt'):
            return k
        return f'terrain.{k}_{rng.choice("XY")}'

    def rows(y0, y1, lo, hi):
        ys = [y0]
        while ys[-1] < y1:
            ys.append(min(y1, ys[-1] + rng.uniform(lo, hi)))
        if len(ys) > 2 and ys[-1] - ys[-2] < lo * 0.5:
            ys.pop(-2)
        return ys

    for (x0, x1) in cols:
        if x0 == -HALF:
            bands = [rows(HALF, FAR, 90.0, 260.0), rows(-FAR, -HALF, 90.0, 260.0)]
        else:
            bands = [rows(-FAR, FAR, 80.0, 280.0)]
        for ys in bands:
            for y0, y1 in zip(ys[:-1], ys[1:]):
                mb.plane(((x0 + x1) / 2, (y0 + y1) / 2, 0.0), (x1 - x0, y1 - y0), mat_for())
            for y in ys[1:-1]:
                if abs(abs(y) - HALF) < 1.0:
                    continue
                tracks.ribbon([(x0, y), (x1, y)], 3.4, 0.008, 'dirt')
                tracks.ribbon([(x0, y), (x1, y)], 0.7, 0.010, 'grass')
        if x0 > -FAR and x0 < -HALF - 1.0:
            tracks.ribbon([(x0, -FAR), (x0, FAR)], 3.6, 0.0085, 'dirt')
            tracks.ribbon([(x0, -FAR), (x0, FAR)], 0.7, 0.0105, 'grass')
    mb.build(col)
    tracks.build(col)


# ----------------------------------------------------------------------------------------------------------------------
# trampled zones, worn paths, ruts, the Food Corner gravel, puddles
# ----------------------------------------------------------------------------------------------------------------------
ZONE = {'mare': (90.0, 95.0, 8.0), 'medie': (55.0, 60.0, 5.0), 'acoperita': (30.0, 30.0, 2.0), 'platforma': (30.0, 30.0, 2.0)}


def trample(ctx, col):
    rng = ctx.rng('terrain.trample')
    wb = WBuilder('terrain_trampled')
    ctx._terrain_puddle_spots = []
    for p in ctx.of_kind('scena'):
        W, D, off = ZONE.get(p.get('size'), (30.0, 30.0, 2.0))
        X, Y = ctx.world(p)
        yaw = ctx.yaw(p)
        fx, fy = front_dir(yaw)
        cx, cy = X + fx * (off + D / 2), Y + fy * (off + D / 2)
        # the zone, its local frame: front of the stage = -Y of the yaw frame, so depth runs along Y
        wb.blob(cx, cy, 0.012, W / 2 * 1.08, D / 2 * 1.06, yaw, 'terrain.blend_trample', rng, core=0.35, rings=8, segs=64, wobble=1.4)
        # a muddier patch right in front of the stage, and lobes that break the outline where people wander off
        wb.blob(X + fx * (off + D * 0.22), Y + fy * (off + D * 0.22), 0.0135, W * 0.3, D * 0.2, yaw, 'terrain.blend_trample', rng, core=0.5, rings=4, segs=40)
        for k in range(3):
            lx, ly = (rng.random() - 0.5) * W * 0.8, -(off + D * (0.3 + rng.random() * 0.6))
            bx, by = local_to_world(X, Y, yaw, lx, ly)
            wb.blob(bx, by, 0.0126 + k * 0.0002, W * (0.18 + rng.random() * 0.12), D * (0.18 + rng.random() * 0.12), yaw + rng.random() * PI,
                    'terrain.blend_trample', rng, core=0.2, wmax=0.75, rings=5, segs=40, wobble=1.6)
        # puddles in the trampled ground
        for i in range(2 if p.get('size') in ('mare', 'medie') else 1):
            lx = (rng.random() - 0.5) * W * 0.55
            ly = -(off + D * (0.35 + rng.random() * 0.45))
            ctx._terrain_puddle_spots.append((local_to_world(X, Y, yaw, lx, ly), 'terrain.puddle_dirt'))

    # Food Corner: gravel laid over x 49..71, z 20..33
    X0, Y1 = to_world(49, 20)
    X1, Y0 = to_world(71, 33)
    gw, gh = X1 - X0, Y1 - Y0
    wb.blob((X0 + X1) / 2, (Y0 + Y1) / 2, 0.016, gw / 2 * 1.07, gh / 2 * 1.1, 0.0, 'terrain.blend_gravel', rng, core=0.86, rings=8, segs=72, wobble=0.25, square=9.0)

    # worn paths (desire lines) across the grass, layout coordinates
    worn = [
        ([(86, 58), (92, 58.5), (100, 58)], 6.0, 0.9),        # promenada-est to the beach access
        ([(45, 39), (48, 33), (52, 30)], 4.0, 0.7),           # mediana to the Food Corner
        ([(72, 14), (78, 15), (84, 20)], 5.0, 0.8),           # promenada-nord to the Essence Stage
        ([(64, 52), (67, 48), (70, 44)], 4.0, 0.7),           # to the Nibiru Space Theatre
        ([(45, 62), (47, 67), (48, 72)], 4.0, 0.7),           # to Bar 3
        ([(24, 57), (18, 56.5), (14, 55)], 4.0, 0.6),         # to the VIP bar
        ([(36, 45), (40, 43), (47, 44)], 3.5, 0.6),           # to the coffee bar
        ([(21, 34), (16, 31.5)], 3.5, 0.6),                   # to Dinner in the Sky
        ([(86, 70), (90, 70), (93, 72)], 3.5, 0.6),           # to the medical point
        ([(55, 14), (56, 19), (56, 21)], 4.0, 0.8),           # promenada-nord into the Food Corner
        ([(64, 52), (60, 47), (54, 48)], 3.5, 0.6),           # between the domes
    ]
    for i, (pts, w, wm) in enumerate(worn):
        path = resample(fillet([to_world(*q) for q in pts], 12.0), 3.0)
        wob = ctx.rng(f'terrain.worn{i}')
        path = [(x + (wob.random() - 0.5) * 0.6, y + (wob.random() - 0.5) * 0.6) for x, y in path]
        wb.strip(path, w, 0.0142 + i * 0.0002, 'terrain.blend_dirt', wmax=wm, taper=0.12)

    # tyre ruts: the service track inside the fence and the routes from the gates to the stage backs
    in8 = HALF - 7.0
    rut_routes = [
        [(-200.0, -in8), (175.0, -in8)],
        [(-205.0, in8), (238.0, in8)],
        [(in8, 238.0), (in8, 135.0)],
        [(in8, 78.0), (in8, -18.0)],
        [(in8, -62.0), (in8, -238.0)],
        [(-in8, 190.0), (-in8, 60.0)],
        [(-in8, -10.0), (-in8, -238.0)],
        [(-238.0, -in8), (-205.0, -in8)],
        [to_world(4, 30), to_world(6, 75), to_world(14, 90), to_world(24, 93)],     # west service road to the back of Scena 1
        [to_world(96, 93), to_world(80, 95), to_world(62, 94), to_world(55, 92)],   # SE gate to the back of Nibiru
        [to_world(96, 93), to_world(94, 75), to_world(94, 45), to_world(95, 20), to_world(90, 12)],  # SE gate to Essence
    ]
    for i, route in enumerate(rut_routes):
        path = resample(fillet(route, 25.0), 4.0)
        wob = ctx.rng(f'terrain.rut{i}')
        ph = wob.random() * 10
        path = [(x + 0.35 * math.sin(k * 0.21 + ph), y + 0.35 * math.cos(k * 0.17 + ph)) for k, (x, y) in enumerate(path)]
        for side in (-0.9, 0.9):
            wb.strip(offset_path(path, side), 0.7, 0.0155 + i * 0.0001 + (0.00005 if side > 0 else 0.0), 'terrain.blend_rut',
                     wmax=0.8, taper=0.04, prof=(0.0, 0.8, 0.8, 0.0))
        wb.strip(path, 3.4, 0.0150 + i * 0.0001, 'terrain.blend_trample', wmax=0.3, taper=0.05, prof=(0.0, 0.45, 0.2, 0.45, 0.0))

    # puddles beside the alleys and on the ruts
    pr = ctx.rng('terrain.puddles')
    for d in ctx.decor_of('alley'):
        pts = ctx.path_world(d)
        L = path_len(pts)
        if L < 60:
            continue
        for _ in range(1):
            s = pr.uniform(0.2, 0.8) * L
            (px, py), (dx, dy) = point_at(pts, s)
            side = pr.choice((-1, 1))
            off = d.get('r', 2) * S / 2 + 2.0 + pr.random() * 1.5
            qx, qy = px - dy * off * side, py + dx * off * side
            if ctx.alley_clearance(qx, qy) > 1.2 and ctx.inside_ground(qx, qy, 10):
                ctx._terrain_puddle_spots.append(((qx, qy), 'terrain.puddle_grass'))
    for (qx, qy), mat in ctx._terrain_puddle_spots:
        n = 1 + int(pr.random() * 2)
        for k in range(n):
            ox, oy = (pr.random() - 0.5) * 4, (pr.random() - 0.5) * 4
            wb.blob(qx + ox, qy + oy, 0.020 + k * 0.0003, 1.2 + pr.random() * 2.0, 0.8 + pr.random() * 1.2, pr.random() * PI, mat, pr, core=0.25, rings=4, segs=28, wobble=2.2)
    wb.build(col)


# ----------------------------------------------------------------------------------------------------------------------
# alleys
# ----------------------------------------------------------------------------------------------------------------------
PAVED_MAT = {'promenada-nord': 'track_mat', 'promenada-est': 'track_mat', 'aleea-sud': 'track_mat', 'aleea-mediana': 'track_mat'}


def _alley_geoms(ctx):
    out = []
    for i, d in enumerate(ctx.decor_of('alley')):
        w = d.get('r', 2) * S
        path = fillet(ctx.path_world(d), max(8.0, w * 1.6))
        out.append({'d': d, 'i': i, 'w': w, 'path': path, 'z': 0.03 + 0.002 * i})
    return out


def alleys(ctx, col):
    mb = ctx.builder('terrain_alleys')
    kerb = ctx.builder('terrain_alley_kerbs')
    geoms = _alley_geoms(ctx)
    ctx._terrain_alleys = geoms
    rounds = [(ctx.world(d), d.get('r', 3) * S) for d in ctx.decor_of('roundabout')]

    def covered(X, Y, me):
        for g in geoms:
            if g is me:
                continue
            p = g['path']
            for a, b in zip(p[:-1], p[1:]):
                if _seg_dist(X, Y, a, b) < g['w'] / 2 + 0.25:
                    return True
        for (cx, cy), r in rounds:
            if math.hypot(X - cx, Y - cy) < r + 0.3:
                return True
        return False

    for g in geoms:
        mat = PAVED_MAT.get(g['d']['id'], 'gravel')
        mb.ribbon(g['path'], g['w'], g['z'], mat, thickness=0.03)
        top = g['z'] + 0.03
        dense = resample(g['path'], 1.5)
        for side in (-1, 1):
            edge = offset_path(dense, side * (g['w'] / 2 + 0.12))
            run = []
            for q in edge:
                if covered(q[0], q[1], g):
                    if len(run) > 1:
                        kerb.ribbon(run, 0.32, g['z'], 'concrete', thickness=top - g['z'] + 0.015)
                    run = []
                else:
                    run.append(q)
            if len(run) > 1:
                kerb.ribbon(run, 0.32, g['z'], 'concrete', thickness=top - g['z'] + 0.015)
    mb.build(col)
    kerb.build(col)


# ----------------------------------------------------------------------------------------------------------------------
# roundabouts
# ----------------------------------------------------------------------------------------------------------------------
SIGN_TARGETS = {
    'sens-1': [('Scenă 1', (24, 79)), ('Food Corner', (60, 27)), ('IEȘIRE', (2, 1)), ('Roata', (26, 32))],
    'sens-2': [('Scenă 1', (24, 79)), ('Nibiru Arena', (55, 81)), ('Zona VIP', (8, 57)), ('Scenă 6', (30, 40))],
    'sens-3': [('Food Corner', (60, 27)), ('Lidl Tower', (45, 52)), ('The Bus', (30, 40)), ('Essence Stage', (88, 18))],
    'sens-4': [('Nibiru Arena', (55, 81)), ('The Fool', (74, 60)), ('Plaja', (100, 58)), ('Essence Stage', (88, 18))],
}
FLAG_COLS = ['#ff3d9a', '#3de0ff', '#ffb020', '#14213d', '#ff3d9a', '#3de0ff', '#ffb020', '#14213d']


def signpost(ctx, mb, X, Y, z0, targets, night):
    """A finger post: one post and arrow boards pointing to real places, lettered on both faces."""
    mb.cyl((X, Y, z0), 0.07, 3.9, 'paint:#1d2b44', segs=12)
    mb.cyl((X, Y, z0 + 3.9), 0.09, 0.08, 'paint:#ff3d9a', segs=12)
    txt = 'emit:#f4f1e8:4' if night else 'paint:#f4f1e8'
    for k, (label, (tx, tz)) in enumerate(targets):
        TX, TY = to_world(tx, tz)
        ang = math.atan2(TY - Y, TX - X)
        h = z0 + 3.45 - k * 0.42
        L = 1.95
        with mb.at(X, Y, 0.0, rot_z=ang):
            pts = [(0.1, 0.0), (L - 0.22, 0.0), (L, 0.15), (L - 0.22, 0.3), (0.1, 0.3)]
            # the board stands in the XZ plane: build it as a prism in X/Z by hand
            vs = [(x, -0.025, h - 0.15 + zz) for x, zz in pts] + [(x, 0.025, h - 0.15 + zz) for x, zz in pts]
            n = len(pts)
            faces = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
            mb.add(vs, faces, 'paint:#1d2b44')
            mb.box((L - 0.08, 0.0, h), (0.1, 0.056, 0.3), 'paint:#ff3d9a')
        cx, cy = local_to_world(X, Y, ang, 0.95, -0.03)
        ctx.text(label, (cx, cy, h - 0.085), 0.19, txt, rot_z=ang, extrude=0.004, col=MOD + 'Signs', font_name='bold')
        cx, cy = local_to_world(X, Y, ang, 0.95, 0.03)
        ctx.text(label, (cx, cy, h - 0.085), 0.19, txt, rot_z=ang + PI, extrude=0.004, col=MOD + 'Signs', font_name='bold')


def totem(ctx, mb, X, Y, z0, yaw, night, c1='#ff3d9a', c2='#3de0ff'):
    with mb.at(X, Y, z0, rot_z=yaw):
        mb.box_base((0, 0, 0), (2.5, 0.6, 0.35), 'concrete')
        mb.box_base((0, 0, 0.35), (2.3, 0.45, 4.6), 'metal_dark')
        for s in (-1, 1):
            mb.box((0, s * 0.235, 2.15), (2.05, 0.02, 3.2), f'led:{c1}:{c2}:8')
            mb.box((0, s * 0.235, 4.3), (2.1, 0.02, 0.62), 'paint:#14213d')
        mb.box_base((0, 0, 4.95), (2.45, 0.6, 0.08), 'metal')
    neon = 'neon:#ffffff:10'
    for s in (-1, 1):
        lx, ly = local_to_world(X, Y, yaw, 0.0, s * 0.255)
        ctx.text('BEACH, PLEASE!', (lx, ly, z0 + 4.18), 0.27, neon, rot_z=yaw if s < 0 else yaw + PI, extrude=0.01, col=MOD + 'Signs', font_name='bold')


def roundabouts(ctx, col):
    mb = ctx.builder('terrain_roundabouts')
    rng = ctx.rng('terrain.rb')
    night = ctx.night
    for idx, d in enumerate(ctx.decor_of('roundabout')):
        X, Y = ctx.world(d)
        R = d.get('r', 3) * S
        top = 0.088
        mb.prism(circle_pts(X, Y, R - 0.35, 72), 0.03, top, 'gravel')
        ring_prism(mb, X, Y, R - 0.35, R, 0.03, top + 0.012, 'concrete', segs=72)
        ring_prism(mb, X, Y, 4.85, 6.4, 0.03, top + 0.004, 'track_mat', segs=56)
        # the island: a planter with a low concrete wall
        ring_prism(mb, X, Y, 4.45, 4.85, 0.03, 0.55, 'concrete', segs=56)
        mb.disc((X, Y, 0.48), 4.46, 'dirt', segs=56)
        ctx.block_circle(X, Y, 5.0)
        for i in range(14):
            a = 2 * PI * i / 14 + rng.random() * 0.2
            r = 3.4 + rng.random() * 0.6
            mb.sphere((X + r * math.cos(a), Y + r * math.sin(a), 0.62), 0.42 + rng.random() * 0.3, 'foliage', segs=10, rings=6, scale=(1.0, 1.0, 0.75))
        z0 = 0.48
        yaw = idx * 0.7 + 0.3
        if d['id'] == 'sens-2':
            for i in range(8):
                a = 2 * PI * i / 8
                px, py = X + 2.6 * math.cos(a), Y + 2.6 * math.sin(a)
                mb.cyl((px, py, z0), 0.045, 7.2, 'metal', segs=8)
                mb.sphere((px, py, z0 + 7.25), 0.07, 'metal', segs=8, rings=5)
                # a flag hanging off the top, blowing inland (west), gently waved
                cols, rowsn = 6, 2
                vs, fs = [], []
                for c in range(cols + 1):
                    u = c / cols
                    wv = 0.12 * math.sin(u * 5.0 + i)
                    for r_ in range(rowsn + 1):
                        vs.append((px - 0.06 - u * 1.5, py + wv, z0 + 7.1 - r_ / rowsn * 1.0 - u * 0.12))
                for c in range(cols):
                    for r_ in range(rowsn):
                        a0 = c * (rowsn + 1) + r_
                        fs.append((a0, a0 + rowsn + 1, a0 + rowsn + 2, a0 + 1))
                mb.add(vs, fs, f'tarp:{FLAG_COLS[i]}')
            signpost(ctx, mb, X, Y, z0, SIGN_TARGETS[d['id']], night)
            ctx.point_light(f'terrain_rb{idx}', (X, Y, 3.0), 1800, color=(1.0, 0.8, 0.6), radius=0.3, col=MOD + 'Lights')
            continue
        if d['id'] == 'sens-3':
            with mb.at(X, Y, z0, rot_z=yaw):
                mb.box_base((0, 0, 0), (1.6, 0.9, 0.7), 'concrete')
                mb.torus((0, 0, 3.55), 2.75, 0.2, 'chrome', segs=48, rsegs=10, axis='Y')
                mb.torus((0, 0, 3.55), 2.45, 0.05, 'neon:#ff3d9a:12', segs=48, rsegs=6, axis='Y')
                mb.torus((0, 0, 3.55), 1.9, 0.12, 'metalc:#d9a33b', segs=40, rsegs=8, axis='Y')
            sx, sy = local_to_world(X, Y, yaw, 0.0, -3.0)
            signpost(ctx, mb, sx, sy, z0, SIGN_TARGETS[d['id']], night)
            ctx.spot(f'terrain_rb{idx}', (X + 3.0, Y - 3.0, 0.9), (X, Y, 3.5), 9000, color=(1.0, 0.55, 0.85), angle_deg=50, col=MOD + 'Lights')
            continue
        c = ('#ff3d9a', '#3de0ff') if idx == 0 else ('#a177ff', '#ffb020')
        totem(ctx, mb, X, Y, z0, yaw, night, *c)
        sx, sy = local_to_world(X, Y, yaw, 0.0, -3.0)
        signpost(ctx, mb, sx, sy, z0, SIGN_TARGETS[d['id']], night)
        ctx.point_light(f'terrain_rb{idx}', local_to_world(X, Y, yaw, 1.8, -3.4) + (1.2,), 900, color=(1.0, 0.78, 0.55), radius=0.2, col=MOD + 'Lights')
    mb.build(col)


# ----------------------------------------------------------------------------------------------------------------------
# perimeter fence
# ----------------------------------------------------------------------------------------------------------------------
PANEL = 3.5


def _fence_runs():
    """(start XY, end XY, inward yaw) of each straight run, leaving the three fixed openings."""
    H = HALF
    west_open = (to_world(0, 0)[1], to_world(0, 10)[1])      # Y 250 .. 200
    south_open = (to_world(87, 100)[0], to_world(99, 100)[0])  # X 185 .. 245
    east_open = (to_world(100, 55)[1], to_world(100, 61)[1])   # Y -25 .. -55
    return [
        ((-H, H), (H, H), 0.0),                                  # north, inside is -Y
        ((-H, west_open[1]), (-H, -H), PI / 2),                  # west
        ((-H, -H), (south_open[0], -H), PI),                     # south
        ((south_open[1], -H), (H, -H), PI),
        ((H, H), (H, east_open[0]), -PI / 2),                    # east
        ((H, east_open[1]), (H, -H), -PI / 2),
    ]


def _panel(mb, banner=None):
    """One temporary fence panel at the origin along X, its LEFT foot (x = -1.75) included."""
    hw = PANEL / 2 - 0.03
    zb, zt = 0.1, 2.0
    r = 0.021
    for x in (-hw, hw):
        mb.tube((x, 0, 0.02), (x, 0, zt), r, 'steel', segs=8)
    mb.tube((-hw, 0, zt), (hw, 0, zt), r, 'steel', segs=8)
    mb.tube((-hw, 0, zb), (hw, 0, zb), r, 'steel', segs=8)
    mb.quad((-hw, 0, zb), (hw, 0, zb), (hw, 0, zt), (-hw, 0, zt), 'terrain.fence_mesh')
    # the foot (recycled rubber block) and the coupler clamps at the joint
    with mb.at(-PANEL / 2, 0, 0):
        mb.box_base((0, 0, 0), (0.68, 0.2, 0.13), 'rubber')
        mb.box_base((0, 0, 0.13), (0.5, 0.14, 0.02), 'rubber')
        for z in (0.35, 1.8):
            mb.box((0, 0, z), (0.12, 0.07, 0.1), 'steel')
    if banner:
        bg, fg, label, font_name, stripe = banner
        for s in (-1, 1):
            y = s * 0.034
            if s < 0:
                mb.quad((-hw, y, 0.14), (hw, y, 0.14), (hw, y, 1.96), (-hw, y, 1.96), f'tarp:{bg}')
            else:
                mb.quad((hw, y, 0.14), (-hw, y, 0.14), (-hw, y, 1.96), (hw, y, 1.96), f'tarp:{bg}')
            mb.box((0, y, 0.32), (2 * hw, 0.004, 0.18), f'tarp:{stripe}')
            add_text(mb, label, 0.0, y + s * 0.004, 0.86, 0.34, f'matte:{fg}', back=s > 0, font_name=font_name)
        # eyelets / cable ties along the top and bottom
        for x in (-1.5, -0.75, 0.0, 0.75, 1.5):
            for z in (0.18, 1.92):
                mb.box((x, 0, z), (0.035, 0.08, 0.035), 'rubber')


BANNERS = [
    ('#14213d', '#ffffff', 'BEACH, PLEASE!', 'impact', '#ff3d9a'),
    ('#ff3d9a', '#14213d', 'BEACH, PLEASE!', 'impact', '#14213d'),
    ('#f4f1e8', '#14213d', 'COSTINEȘTI', 'black', '#3de0ff'),
]


def fence(ctx, col):
    rng = ctx.rng('terrain.fence')
    plain, joints, stays, bags = [], [], [], []
    bann = [[] for _ in BANNERS]
    ends = ctx.builder('terrain_fence_ends')
    for (a, b, yaw) in _fence_runs():
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        n = max(1, int(math.ceil(L / PANEL - 0.05)))
        sp = L / n
        ux, uy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        # panel local +X must run from a to b: rot so that right_dir(rot) == u
        rot = math.atan2(uy, ux)
        # stays and banners go by the inward yaw: inward is front_dir(yaw); panel local -Y must point inward
        fx, fy = front_dir(rot)
        ix, iy = front_dir(yaw)
        flip = (fx * ix + fy * iy) < 0
        rot_p = rot + PI if flip else rot
        k = 0
        while k < n:
            # banners come in runs of 3 to 6 panels, about a third of the fence
            if rng.random() < 0.13 and k + 3 <= n:
                m = min(n - k, 3 + int(rng.random() * 4))
                which = rng.randrange(len(BANNERS))
            else:
                m, which = 1, None
            for q in range(m):
                t = (k + q + 0.5) * sp
                X, Y = a[0] + ux * t, a[1] + uy * t
                # with the panel flipped, its left foot sits at the far joint: shift by one panel so feet stay on joints
                place = (X, Y, 0.0, rot_p, 1.0)
                (plain if which is None else bann[which]).append(place)
                jx, jy = a[0] + ux * (k + q + (1 if flip else 0)) * sp, a[1] + uy * (k + q + (1 if flip else 0)) * sp
                joints.append((jx, jy))
                if (k + q) % 6 == 3:
                    stays.append((X, Y, 0.0, yaw, 1.0))
                if rng.random() < 0.22:
                    bags.append((jx, jy, 0.13, rot_p + (rng.random() - 0.5) * 0.3, 1.0))
            k += m
        # the foot at the free end of the run
        ex, ey = (a if flip else b)
        with ends.at(ex, ey, 0.0, rot_z=rot_p):
            ends.box_base((0, 0, 0), (0.68, 0.2, 0.135), 'rubber')
        # nobody walks through the fence
        steps = int(L / 3.0)
        for s in range(steps + 1):
            t = s / max(1, steps)
            ctx.block_circle(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 1.0)
    ends.build(col)

    pm = ctx.builder('terrain_fence_panel')
    _panel(pm)
    ctx.scatter('terrain_fence_panels', pm.build(col), plain, col)
    for i, spec in enumerate(BANNERS):
        bm = ctx.builder(f'terrain_fence_banner{i}')
        _panel(bm, spec)
        ctx.scatter(f'terrain_fence_banners{i}', bm.build(col), bann[i], col)
    sm = ctx.builder('terrain_fence_stay')
    sm.tube((0, 0, 1.55), (0, -1.45, 0.12), 0.019, 'steel', segs=8)
    sm.tube((0, 0, 0.35), (0, -1.2, 0.12), 0.017, 'steel', segs=8)
    sm.box_base((0, -1.4, 0), (0.6, 0.22, 0.13), 'rubber')
    sm.box((0, 0, 1.55), (0.1, 0.08, 0.1), 'steel')
    ctx.scatter('terrain_fence_stays', sm.build(col), stays, col)
    bg = ctx.builder('terrain_fence_sandbag')
    bg.box((0, 0, 0.07), (0.62, 0.36, 0.13), 'fabric:#9b8a62')
    bg.sphere((0, 0, 0.07), 0.3, 'fabric:#8f7f58', segs=10, rings=6, scale=(1.05, 0.6, 0.25))
    ctx.scatter('terrain_fence_sandbags', bg.build(col), bags, col)
    ctx._terrain_fence_joints = joints


# ----------------------------------------------------------------------------------------------------------------------
# beach and sea
# ----------------------------------------------------------------------------------------------------------------------
ACCESS_Y = to_world(100, 58)[1]       # the middle of the beach access opening (Y = -40)
PIER_DECK = 0.75


def _rows_y():
    ys, y = [], -FAR
    while y < FAR:
        ys.append(y)
        y += 2.5 if -600.0 < y < 700.0 else 25.0
    ys.append(FAR)
    return ys


def beach(ctx, col):
    rng = ctx.rng('terrain.beach')
    night = ctx.night
    mb = ctx.builder('terrain_beach')
    ys = _rows_y()
    ncol = len(PROF)
    verts, mats = [], []
    for Y in ys:
        for j in range(ncol):
            verts.append((HALF + col_dx(j, Y), Y, PROF[j][1]))
    dry, wet = [], []
    for r in range(len(ys) - 1):
        for j in range(ncol - 1):
            a = r * ncol + j
            (wet if j >= WET_FROM else dry).append((a, a + 1, a + ncol + 1, a + ncol))
    mb.add(verts, dry, 'sand')
    # the wet faces share the vertices: add them again as their own list (MeshBuilder adds verts per call)
    mb.add(verts, wet, 'sand_wet')
    mb.plane(((HALF + 12.0 + FAR) / 2, 0.0, SEA_Z), (FAR - HALF - 12.0, 2 * FAR), 'water')
    mb.build(col)

    # foam: the swash line and broken lines of small breakers
    fm = ctx.builder('terrain_foam')
    lines = [(0.25, 0.7, 0.8, 0.0), (2.2, 1.1, 0.55, 1.0), (5.5, 1.6, 0.42, 2.0), (10.0, 1.2, 0.3, 3.0), (16.0, 0.9, 0.2, 4.0)]
    for off, w, cover, ph in lines:
        run = []
        y = -800.0
        while y < 900.0:
            gate = 0.5 + 0.5 * math.sin(y / 23.0 + ph * 1.7) * math.sin(y / 9.1 + ph)
            on = gate < cover or off < 0.5
            if on:
                xw = waterline_x(y) + off + 0.6 * math.sin(y / 5.3 + ph) * (off > 0.5)
                run.append((xw, y))
            if (not on or y + 2.0 >= 900.0) and len(run) > 1:
                fm.ribbon(run, w * (0.6 + 0.4 * rng.random()), SEA_Z + 0.004 + ph * 0.0004, 'terrain.foam')
                run = []
            elif not on:
                run = []
            y += 2.0
    fm.build(col)

    # the walkway from inside the fence to the water, then the pier
    wk = ctx.builder('terrain_walkway')
    y0 = ACCESS_Y
    hw = 1.3
    x_start, x_ramp, x_pier = HALF - 16.0, HALF + 8.0, HALF + 16.0
    x_end = HALF + 50.0
    x = x_start
    step = 1.0
    while x < x_pier - 1e-6:
        x1 = min(x_pier, x + step)

        def top(xx):
            if xx <= HALF:
                return 0.12
            base = sand_z(xx, y0) + 0.12
            if xx <= x_ramp:
                return base
            t = (xx - x_ramp) / (x_pier - x_ramp)
            b0 = sand_z(x_ramp, y0) + 0.12
            return b0 + (PIER_DECK - b0) * _smooth(t * 0.5 + 0.5 * t)
        t0, t1 = top(x), top(x1)
        slab_x(wk, x, x1, t0, t1, y0 - hw, y0 + hw, 0.05, 'deck')
        # sleeper under each metre, sitting on the sand (or posts under the ramp)
        gz = sand_z(x + 0.5, y0) if x + 0.5 > HALF else 0.0
        if t0 - 0.05 - gz > 0.25:
            for s in (-1, 1):
                wk.box_base((x + 0.5, y0 + s * (hw - 0.1), gz - 0.2), (0.12, 0.12, t0 - 0.05 - gz + 0.2), 'wood_dark')
            wk.box((x + 0.5, y0, t0 - 0.11), (0.1, 2 * hw, 0.1), 'wood_dark')
        else:
            wk.box((x + 0.5, y0, (t0 - 0.05 + gz) / 2), (0.12, 2 * hw + 0.3, max(0.04, t0 - 0.05 - gz)), 'wood_dark')
        x = x1
    # the pier: deck, piles, beams, railings, lamps, benches at its head
    xh0, xh1 = x_end - 7.0, x_end
    slab_x(wk, x_pier, xh0, PIER_DECK, PIER_DECK, y0 - hw - 0.2, y0 + hw + 0.2, 0.07, 'deck')
    slab_x(wk, xh0, xh1, PIER_DECK, PIER_DECK, y0 - 4.0, y0 + 4.0, 0.07, 'deck')
    px = x_pier + 0.3
    while px <= xh1 + 0.01:
        wide = px >= xh0 - 0.01
        for s in ((-1, 1) if not wide else (-1, -0.33, 0.33, 1)):
            yy = y0 + s * ((hw + 0.1) if not wide else 3.85)
            wk.cyl((px, yy, -2.2), 0.14, PIER_DECK - 0.07 + 2.2, 'wood_dark', segs=10)
        wk.box((px, y0, PIER_DECK - 0.14), (0.16, (2 * hw + 0.4) if not wide else 8.0, 0.14), 'wood_dark')
        px += 3.0
    # railings
    rails = []
    for s in (-1, 1):
        yy = y0 + s * (hw + 0.15)
        rails.append([(x_pier, yy), (xh0, yy)])
    rails.append([(xh0, y0 - hw - 0.15), (xh0, y0 - 3.9), (xh1, y0 - 3.9), (xh1, y0 + 3.9), (xh0, y0 + 3.9), (xh0, y0 + hw + 0.15)])
    for path in rails:
        dense = resample(path, 1.8)
        for (qx, qy) in dense:
            wk.box_base((qx, qy, PIER_DECK), (0.08, 0.08, 1.05), 'wood')
        wk.polyline([(qx, qy, PIER_DECK + 1.05) for qx, qy in path], 0.035, 'wood', segs=6)
        wk.polyline([(qx, qy, PIER_DECK + 0.55) for qx, qy in path], 0.025, 'wood', segs=6)
    # lamps along the pier
    lamps = [(x_pier + 2.0, y0 + hw + 0.15), (x_pier + 14.0, y0 - hw - 0.15), (xh0 + 0.5, y0 + 3.9), (xh1 - 0.5, y0 - 3.9)]
    for i, (lx, ly) in enumerate(lamps):
        wk.cyl((lx, ly, PIER_DECK), 0.06, 3.4, 'metal_dark', segs=10)
        wk.box((lx, ly, PIER_DECK + 3.45), (0.32, 0.32, 0.06), 'metal_dark')
        wk.cyl((lx, ly, PIER_DECK + 3.0), 0.13, 0.42, 'glass', segs=10)
        wk.sphere((lx, ly, PIER_DECK + 3.18), 0.07, 'bulb_warm', segs=8, rings=5)
        ctx.point_light(f'terrain_pier{i}', (lx, ly, PIER_DECK + 3.1), 2600, color=(1.0, 0.72, 0.45), radius=0.12, col=MOD + 'Lights')
    # benches looking at the sea, a lifebuoy
    for s in (-1, 1):
        bx, by = xh1 - 2.2, y0 + s * 2.3
        wk.box_base((bx, by, PIER_DECK + 0.42), (0.45, 1.8, 0.05), 'wood_light')
        wk.box((bx - 0.24, by, PIER_DECK + 0.72), (0.05, 1.8, 0.4), 'wood_light')
        for e in (-0.8, 0.8):
            wk.box_base((bx, by + e, PIER_DECK), (0.45, 0.06, 0.42), 'metal_dark')
    wk.box_base((xh0 + 0.2, y0 - 3.7, PIER_DECK), (0.1, 0.1, 1.3), 'paint:#f4f1e8')
    wk.torus((xh0 + 0.2, y0 - 3.62, PIER_DECK + 1.0), 0.3, 0.07, 'paint:#ff5a1f', segs=20, rsegs=8, axis='Y')
    # small marker lights along the walkway on the sand
    for i in range(6):
        mx = HALF + 1.5 + i * 2.7
        for s in (-1, 1):
            gz = sand_z(mx, y0 + s * (hw + 0.35))
            wk.cyl((mx, y0 + s * (hw + 0.35), gz), 0.06, 0.32, 'metal_dark', segs=8)
            wk.cyl((mx, y0 + s * (hw + 0.35), gz + 0.32), 0.065, 0.06, 'emit:#ffcf8a:9', segs=8)
    wk.build(col)

    # people on the walkway and the pier
    for i, (wx, ws) in enumerate([(HALF - 6.0, 0.6), (HALF + 3.0, -0.5), (HALF + 11.0, 0.5), (x_pier + 6.0, -0.6), (x_pier + 18.0, 0.5)]):
        tz = 0.12 if wx <= HALF else (sand_z(wx, y0) + 0.12 if wx < x_ramp else PIER_DECK)
        if x_ramp < wx < x_pier:
            tz = PIER_DECK
        ctx.add_person('walk', wx, y0 + ws, PI / 2 if i % 2 == 0 else -PI / 2, z=tz)
    for i, (sx, sy, yaw) in enumerate([(xh1 - 1.0, y0 - 1.0, PI / 2), (xh1 - 1.0, y0 - 0.3, PI / 2 + 0.3), (xh1 - 0.9, y0 + 1.8, PI / 2 - 0.2),
                                       (xh0 + 1.5, y0 + 3.3, 0.2), (x_pier + 10.0, y0 + 0.9, PI / 2 + 1.2)]):
        ctx.add_person('stand', sx, sy, yaw, z=PIER_DECK)

    beach_arch(ctx, col, night)
    beach_props(ctx, col, rng)


def beach_arch(ctx, col, night):
    mb = ctx.builder('terrain_beach_arch')
    y0 = ACCESS_Y
    yaw = -PI / 2           # its front looks west, into the festival
    with mb.at(HALF, y0, 0.0, rot_z=yaw):
        for s in (-1, 1):
            mb.box_base((s * 5.2, 0, 0), (1.1, 1.1, 0.5), 'concrete')
            mb.truss((s * 5.2, 0, 0.5), (s * 5.2, 0, 5.4), 0.4, 'metal')
        mb.truss((-5.45, 0, 5.6), (5.45, 0, 5.6), 0.4, 'metal')
        mb.box((0, 0, 4.55), (7.6, 0.16, 1.3), 'paint:#14213d')
        mb.box((0, 0, 3.87), (7.6, 0.18, 0.06), 'paint:#ff3d9a')
        # festoon of bulbs between the towers
        pts = []
        for i in range(25):
            t = i / 24
            x = -5.0 + 10.0 * t
            pts.append((x, -0.25, 3.7 - 0.55 * math.sin(t * PI)))
        mb.polyline(pts, 0.012, 'rubber', segs=4)
        for p in pts[1:-1:2]:
            mb.sphere((p[0], p[1], p[2] - 0.08), 0.06, 'bulb_warm', segs=8, rings=5)
    ctx.text('PLAJA', local_to_world(HALF, y0, yaw, 0.0, -0.1) + (4.2,), 0.75, 'neon:#3de0ff:12', rot_z=yaw, extrude=0.03, col=MOD + 'Signs', font_name='black')
    ctx.text('BEACH, PLEASE!', local_to_world(HALF, y0, yaw, 0.0, 0.1) + (4.3,), 0.55, 'neon:#ff3d9a:12', rot_z=yaw + PI, extrude=0.03, col=MOD + 'Signs', font_name='impact')
    ctx.spot('terrain_arch', (HALF - 8.0, y0, 6.5), (HALF, y0, 1.0), 12000, color=(1.0, 0.75, 0.55), angle_deg=55, col=MOD + 'Lights')
    for s in (-1, 1):
        ctx.block_circle(*local_to_world(HALF, y0, yaw, s * 5.2, 0.0), 0.9)
    mb.build(col)


def beach_props(ctx, col, rng):
    night = ctx.night
    # sunbeds and closed parasols in blocks along the dry sand, leaving the access, the court and the tower free
    blocks = [(-290.0, -150.0), (-100.0, -58.0), (-22.0, 48.0), (78.0, 240.0)]
    beds, umbs = [], []
    for (ya, yb) in blocks:
        for dxr in (4.2, 7.8, 11.2):
            y = ya + 1.5
            while y < yb - 1.5:
                X = HALF + dxr + (rng.random() - 0.5) * 0.3
                for s in (-0.45, 0.45):
                    if rng.random() < 0.93:
                        beds.append((X, y + s, sand_z(X, y + s), (rng.random() - 0.5) * 0.12, 1.0))
                umbs.append((X - 0.6, y, sand_z(X - 0.6, y), rng.random() * 2 * PI, 1.0))
                y += 3.7
            ctx.block_rect(HALF + dxr - 1.2, ya, HALF + dxr + 1.2, yb)
    bed = ctx.builder('terrain_sunbed')
    for x in (-0.85, 0.85):
        for y in (-0.3, 0.3):
            bed.box_base((x, y, 0), (0.04, 0.04, 0.3), 'metal')
    bed.box_base((0.15, 0, 0.27), (1.45, 0.66, 0.05), 'metal')
    bed.box_base((0.15, 0, 0.32), (1.4, 0.64, 0.07), 'randfabric:umbrellas')
    slab_xz(bed, -0.55, 0.36, -0.98, 0.95, -0.31, 0.31, 0.07, 'randfabric:umbrellas')
    bed.box((-0.6, 0, 0.3), (0.06, 0.66, 0.05), 'metal')
    ctx.scatter('terrain_sunbeds', bed.build(col), beds, col)
    um = ctx.builder('terrain_parasol')
    um.cyl((0, 0, 0), 0.24, 0.1, 'concrete', segs=12)
    um.cyl((0, 0, 0.1), 0.022, 2.45, 'wood_light', segs=8)
    um.lathe([(0.03, 0.0), (0.15, 0.25), (0.17, 0.6), (0.11, 0.95), (0.03, 1.12)], (0, 0, 1.28), 'randfabric:umbrellas', segs=12)
    um.box((0, 0, 1.75), (0.36, 0.05, 0.04), 'randfabric:umbrellas')
    um.sphere((0, 0, 2.58), 0.04, 'wood_light', segs=8, rings=4)
    ctx.scatter('terrain_parasols', um.build(col), umbs, col)

    mb = ctx.builder('terrain_beach_props')
    # lifeguard tower looking at the sea
    tx, ty = HALF + 10.0, 62.0
    gz = sand_z(tx, ty)
    yaw = PI / 2
    with mb.at(tx, ty, gz, rot_z=yaw):
        for x in (-0.9, 0.9):
            for y in (-0.9, 0.9):
                mb.box_base((x, y, -0.3), (0.14, 0.14, 2.55), 'wood')
        mb.box_base((0, 0, 2.25), (2.4, 2.4, 0.1), 'wood')
        mb.box_base((0, 0.2, 2.35), (1.9, 1.7, 0.95), 'paint:#c8302a')
        mb.box((0, -0.66, 3.75), (1.9, 0.05, 0.85), 'glass_dark')
        for x in (-0.95, 0.95):
            mb.box_base((x, 0.2, 3.3), (0.08, 1.7, 0.9), 'paint:#f4f1e8')
        mb.box_base((0, 0.2, 3.3), (1.9, 0.08, 0.9), 'paint:#f4f1e8')
        mb.prism([(-1.3, -1.25), (1.3, -1.25), (1.3, 1.45), (-1.3, 1.45)], 4.2, 4.32, 'paint:#c8302a')
        for x in (-1.15, 1.15):
            mb.box_base((x, -1.15, 2.35), (0.06, 0.06, 1.0), 'wood')
        mb.box((0, -1.15, 3.33), (2.36, 0.06, 0.06), 'wood')
        # ladder at the back
        for x in (-0.35, 0.35):
            mb.tube((x, 1.25, 2.3), (x, 2.6, -0.1), 0.035, 'wood', segs=6)
        for k in range(7):
            t = (k + 0.5) / 7
            mb.box((0, 1.25 + 1.35 * t, 2.3 - 2.4 * t), (0.7, 0.05, 0.04), 'wood')
        mb.cyl((1.1, 0.9, 2.35), 0.025, 3.6, 'metal', segs=6)
        mb.quad((1.1, 0.9, 5.85), (1.1, 1.8, 5.85), (1.1, 1.8, 5.25), (1.1, 0.9, 5.25), 'fabric:#c8302a')
    for back in (False, True):
        lx, ly = local_to_world(tx, ty, yaw, 0.0, 1.07 if back else -1.03)
        ctx.text('SALVAMAR', (lx, ly, gz + 2.6), 0.36, 'matte:#ffffff', rot_z=yaw + (PI if back else 0.0), extrude=0.01, col=MOD + 'Signs', font_name='bold')
    ctx.block_circle(tx, ty, 2.0)
    ctx.add_person('staff', tx, ty - 0.3, yaw, z=gz + 2.35)

    # beach volleyball court: rope lines, two posts, the net
    cy0, cx0 = -125.0, HALF + 6.0
    for path in ([(cx0 - 4, cy0 - 8), (cx0 + 4, cy0 - 8), (cx0 + 4, cy0 + 8), (cx0 - 4, cy0 + 8), (cx0 - 4, cy0 - 8)],):
        dense = resample(path, 1.0)
        mb.polyline([(qx, qy, sand_z(qx, qy) + 0.012) for qx, qy in dense], 0.025, 'plastic:#1f6fd0', segs=5)
    for s in (-1, 1):
        px = cx0 + s * 4.8
        gz = sand_z(px, cy0)
        mb.cyl((px, cy0, gz - 0.3), 0.05, 2.85, 'paint:#e8e4da', segs=10)
        mb.tube((px, cy0, gz + 2.4), (cx0 + s * 7.0, cy0, sand_z(cx0 + s * 7.0, cy0)), 0.006 * 5, 'rubber', segs=4)
    gz = sand_z(cx0, cy0)
    mb.quad((cx0 - 4.75, cy0, gz + 1.43), (cx0 + 4.75, cy0, gz + 1.43), (cx0 + 4.75, cy0, gz + 2.43), (cx0 - 4.75, cy0, gz + 2.43), 'terrain.net')
    mb.box((cx0, cy0, gz + 2.4), (9.5, 0.03, 0.06), 'canvas')
    ctx.block_circle(cx0 - 4.8, cy0, 0.5)
    ctx.block_circle(cx0 + 4.8, cy0, 0.5)
    # bins along the walkway head
    for k, (bx, by) in enumerate([(HALF + 2.5, ACCESS_Y - 3.0), (HALF + 2.5, ACCESS_Y + 3.0), (HALF + 3.0, 50.0), (HALF + 3.0, -140.0)]):
        gz = sand_z(bx, by)
        mb.cyl((bx, by, gz), 0.3, 0.95, 'plastic:#2e7d32', segs=14)
        mb.cyl((bx, by, gz + 0.95), 0.32, 0.06, 'plastic:#1b5e20', segs=14)
    mb.build(col)


# ----------------------------------------------------------------------------------------------------------------------
# boats
# ----------------------------------------------------------------------------------------------------------------------
def _boat(ctx, mb, X, Y, yaw, L, B, colours, night, name):
    top_c, band_c, bottom_c = colours
    stations = 13
    with mb.at(X, Y, SEA_Z, rot_z=yaw):
        sections = []
        for i in range(stations):
            s = i / (stations - 1)             # 0 stern .. 1 bow
            y = L / 2 - s * L                  # bow towards local -Y
            w = B / 2 * min(1.0, 1.25 * (1.0 - s) ** 0.6) + 0.02
            top = 0.85 + 0.35 * s * s
            bot = -0.55 + 0.25 * (s ** 3) + 0.12 * (1 - s) ** 4
            sec = [(-w, top), (-w * 0.98, 0.32), (-w * 0.8, -0.05), (-w * 0.4, bot * 0.85), (0.0, bot),
                   (w * 0.4, bot * 0.85), (w * 0.8, -0.05), (w * 0.98, 0.32), (w, top)]
            sections.append([(x, y, z) for x, z in sec])
        m = len(sections[0])
        verts = [p for sec in sections for p in sec]
        bands = {0: top_c, 1: band_c}
        for j in range(m - 1):
            mat = top_c if j in (0, m - 2) else (band_c if j in (1, m - 3) else bottom_c)
            faces = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(stations - 1)]
            mb.add(verts, faces, mat)
        mb.add(sections[0], [tuple(range(m))], top_c)
        # deck and gunwale
        deck = []
        for i in range(stations):
            (lx, ly, lz), (rx, ry, rz) = sections[i][0], sections[i][-1]
            deck.append(((lx * 0.95, ly, lz - 0.12), (rx * 0.95, ry, rz - 0.12)))
        dv = [p for pair in deck for p in pair]
        mb.add(dv, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(stations - 1)], 'deck')
        for side in (0, -1):
            mb.polyline([sec[side] for sec in sections], 0.04, 'wood', segs=6)
        # cabin
        cy0, cy1 = -0.4, 1.9
        dz = 0.85 - 0.12
        cw = B / 2 - 0.35
        mb.box_base((0, (cy0 + cy1) / 2, dz), (2 * cw, cy1 - cy0, 1.35), 'paint:#f4f2ec')
        win = 'emit:#ffc68a:5' if night else 'glass_dark'
        for s in (-1, 1):
            mb.box((s * (cw + 0.01), (cy0 + cy1) / 2 + 0.1, dz + 0.95), (0.03, cy1 - cy0 - 0.6, 0.4), win)
        mb.box((0, cy0 - 0.01, dz + 0.95), (2 * cw - 0.3, 0.03, 0.42), win)
        mb.box((0, cy1 + 0.01, dz + 0.9), (0.6, 0.03, 0.9), win)
        mb.box_base((0, (cy0 + cy1) / 2, dz + 1.35), (2 * cw + 0.2, cy1 - cy0 + 0.4, 0.07), 'paint:#e8e8e8')
        mb.cyl((0, cy0 + 0.6, dz + 1.42), 0.03, 1.9, 'metal', segs=6)
        mb.sphere((0, cy0 + 0.6, dz + 3.35), 0.06, 'bulb_cool', segs=8, rings=5)
        mb.sphere((cw - 0.05, cy0 - 0.05, dz + 1.43), 0.05, 'emit:#ff2a1a:30', segs=8, rings=5)
        mb.sphere((-cw + 0.05, cy0 - 0.05, dz + 1.43), 0.05, 'emit:#1aff5a:30', segs=8, rings=5)
        # outboard engine and fenders
        mb.box_base((0, L / 2 + 0.25, 0.1), (0.38, 0.45, 0.9), 'paint:#1b1c1f')
        mb.box_base((0, L / 2 + 0.2, -0.45), (0.12, 0.2, 0.6), 'paint:#1b1c1f')
        for s in (-1, 1):
            for fy in (-0.8, 0.6):
                mb.cyl((s * (B / 2 + 0.07), fy, 0.15), 0.09, 0.45, 'plastic:#f4f2ec', segs=8)
    lx, ly = local_to_world(X, Y, yaw, 0.0, 2.3)
    ctx.point_light(f'terrain_{name}_deck', (lx, ly, SEA_Z + 2.4), 600 if night else 0.0, color=(1.0, 0.72, 0.45), radius=0.1, col=MOD + 'Lights')
    lx, ly = local_to_world(X, Y, yaw, 0.0, 0.75)
    ctx.point_light(f'terrain_{name}_cabin', (lx, ly, SEA_Z + 1.5), 120 if night else 0.0, color=(1.0, 0.7, 0.45), radius=0.2, col=MOD + 'Lights')


def boats(ctx, col):
    mb = ctx.builder('terrain_boats')
    specs = {'boat-1': (0.9, 7.2, 2.5, ('paint:#f2f2ee', 'paint:#1f4e79', 'paint:#6e2219')),
             'boat-2': (2.3, 6.2, 2.3, ('paint:#f2f2ee', 'paint:#b33a3a', 'paint:#20262b'))}
    for d in ctx.decor_of('boat'):
        X, Y = ctx.world(d)
        yaw, L, B, cols = specs.get(d['id'], (0.5, 6.5, 2.3, ('paint:#f2f2ee', 'paint:#1f4e79', 'paint:#6e2219')))
        _boat(ctx, mb, X, Y, yaw, L, B, cols, ctx.night, d['id'])
        # its mooring buoy
        bx, by = local_to_world(X, Y, yaw, 0.0, -L / 2 - 6.0)
        mb.sphere((bx, by, SEA_Z + 0.05), 0.35, 'plastic:#ff6a1a', segs=12, rings=8)
        mb.polyline([local_to_world(X, Y, yaw, 0.0, -L / 2 + 0.1) + (SEA_Z + 1.0,), (bx, by, SEA_Z + 0.3)], 0.015, 'rubber', segs=4)
    mb.build(col)


# ----------------------------------------------------------------------------------------------------------------------
# ground life: painted signs, cable ramps, grass tufts, pallets
# ----------------------------------------------------------------------------------------------------------------------
PAINT = [
    # (alley id, metres from its start, text, target layout point the arrow points to)
    ('aleea-vest', 40.0, 'Scenă 1', (24, 79)),
    ('aleea-vest', 22.0, 'IEȘIRE', (2, 1)),
    ('promenada-nord', 30.0, 'Food Corner', (60, 27)),
    ('promenada-nord', 200.0, 'Essence Stage', (88, 18)),
    ('aleea-sud', 30.0, 'Nibiru Arena', (55, 81)),
    ('aleea-sud', 150.0, 'The Fool', (74, 60)),
    ('promenada-est', 120.0, 'Plaja', (100, 58)),
    ('promenada-est', 230.0, 'IEȘIRE', (96, 93)),
    ('aleea-mediana', 100.0, 'The Bus', (30, 40)),
    ('diagonala-1', 50.0, 'Nibiru Arena', (55, 81)),
    ('aleea-vest', 120.0, 'Roata', (26, 32)),
]
RAMPS = [('promenada-nord', 95.0), ('promenada-nord', 160.0), ('aleea-sud', 95.0), ('promenada-est', 60.0), ('aleea-mediana', 140.0),
         ('aleea-vest', 160.0), ('diagonala-2', 30.0)]


def _arrow(mb, X, Y, z, rot, mat, scale=1.0):
    pts = [(-0.17, -1.2), (0.17, -1.2), (0.17, 0.25), (0.55, 0.25), (0.0, 1.2), (-0.55, 0.25), (-0.17, 0.25)]
    with mb.at(X, Y, z, rot_z=rot, scale=scale):
        mb.poly([(x, y, 0.0) for x, y in pts], mat)


def ground_life(ctx, col):
    rng = ctx.rng('terrain.life')
    geoms = {g['d']['id']: g for g in ctx._terrain_alleys}
    paint = ctx.builder('terrain_paint')
    for aid, s, label, target in PAINT:
        g = geoms.get(aid)
        if not g:
            continue
        L = path_len(g['path'])
        (px, py), (dx, dy) = point_at(g['path'], min(s, L - 5.0))
        top = g['z'] + 0.03
        TX, TY = to_world(*target)
        # the arrow points where the place is; the word reads for whoever walks that way
        tdx, tdy = _norm(TX - px, TY - py)
        along = 1.0 if (tdx * dx + tdy * dy) >= 0 else -1.0
        rdx, rdy = dx * along, dy * along
        rot = yaw_reading(rdx, rdy)
        ox, oy = -rdy, rdx                                  # to the left of the reading direction
        side = 1.0 if (tdx * ox + tdy * oy) > 0.35 else (-1.0 if (tdx * ox + tdy * oy) < -0.35 else 0.0)
        cx, cy = px - ox * g['w'] * 0.18, py - oy * g['w'] * 0.18
        ctx.text(label, (cx, cy, top + 0.0035), 1.15, 'road_paint', rot_z=rot, upright=False, extrude=0.0015, col=MOD + 'Signs', font_name='bold')
        ax, ay = cx + rdx * 3.2, cy + rdy * 3.2
        arot = yaw_reading(tdx, tdy) if side else rot
        _arrow(paint, ax, ay, top + 0.0025, arot, 'road_paint', 1.1)
    for aid, s in RAMPS:
        g = geoms.get(aid)
        if not g:
            continue
        (px, py), (dx, dy) = point_at(g['path'], min(s, path_len(g['path']) - 3.0))
        top = g['z'] + 0.03
        rot = math.atan2(dy, dx) - PI / 2          # local Y along the alley, local X across it
        n = int(math.ceil((g['w'] + 0.6) / 0.9))
        with paint.at(px, py, top, rot_z=rot):
            for k in range(n):
                x0 = -n * 0.45 + k * 0.9 + 0.005
                x1 = x0 + 0.89
                prof = [(-0.28, 0.0), (0.28, 0.0), (0.12, 0.075), (-0.12, 0.075)]
                vs = [(x0, y, z) for y, z in prof] + [(x1, y, z) for y, z in prof]
                paint.add(vs, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], 'rubber')
                paint.box((x0 + 0.445, 0.0, 0.078), (0.82, 0.2, 0.008), 'road_paint_yellow')
            # the cables coming out of the ends and running off over the grass
            for s_ in (-1, 1):
                ex = s_ * (n * 0.45 + 0.05)
                paint.polyline([(ex, -0.08, 0.02), (ex + s_ * 1.2, -0.2, -top + 0.03), (ex + s_ * 3.0, -0.6, -top + 0.03)], 0.022, 'rubber', segs=6)
                paint.polyline([(ex, 0.08, 0.02), (ex + s_ * 1.3, 0.25, -top + 0.03), (ex + s_ * 2.8, 0.9, -top + 0.03)], 0.018, 'rubber', segs=6)
    paint.build(col)

    # tufts of taller grass along the fence (both sides) and in the roundabout planters
    tb = ctx.builder('terrain_tuft')
    tr = ctx.rng('terrain.tuftproto')
    for i in range(16):
        a = 2 * PI * i / 16 + tr.random() * 0.3
        r0 = 0.03 + tr.random() * 0.06
        h = 0.45 + tr.random() * 0.5
        lean = 0.12 + tr.random() * 0.25
        bx, by = r0 * math.cos(a), r0 * math.sin(a)
        tx, ty = bx + lean * math.cos(a), by + lean * math.sin(a)
        px, py = -math.sin(a) * 0.022, math.cos(a) * 0.022
        tb.add([(bx - px, by - py, 0.0), (bx + px, by + py, 0.0), (tx, ty, h)], [(0, 1, 2)], 'terrain.tuft')
    tuft = tb.build(col)
    tufts = []
    for (a, b, yaw) in _fence_runs():
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        ux, uy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        ix, iy = front_dir(yaw)
        t = rng.random() * 2
        while t < L:
            for side in (-1, 1):
                if rng.random() < 0.55:
                    off = 0.35 + rng.random() * 1.1
                    X = a[0] + ux * t + ix * off * side + (rng.random() - 0.5) * 0.3
                    Y = a[1] + uy * t + iy * off * side
                    z = sand_z(X, Y) if X > HALF else 0.0
                    if side > 0 and ctx.alley_clearance(X, Y) < 0.5:
                        continue
                    tufts.append((X, Y, z, rng.random() * 2 * PI, 0.7 + rng.random() * 0.8))
            t += 1.1 + rng.random() * 1.2
    for d in ctx.decor_of('roundabout'):
        X, Y = ctx.world(d)
        for i in range(18):
            a = rng.random() * 2 * PI
            r = 1.5 + rng.random() * 2.6
            tufts.append((X + r * math.cos(a), Y + r * math.sin(a), 0.48, rng.random() * 2 * PI, 1.0 + rng.random() * 0.6))
    ctx.scatter('terrain_tufts', tuft, tufts, col)

    # pallets and stacks of pallets by the fence, inside, where nothing else stands
    pal = ctx.builder('terrain_pallets')
    placed = 0
    tries = 0
    runs = _fence_runs()
    while placed < 22 and tries < 400:
        tries += 1
        a, b, yaw = runs[rng.randrange(len(runs))]
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 20:
            continue
        t = rng.uniform(8.0, L - 8.0)
        ux, uy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        ix, iy = front_dir(yaw)
        off = 2.2 + rng.random() * 1.5
        X, Y = a[0] + ux * t + ix * off, a[1] + uy * t + iy * off
        if ctx.is_blocked(X, Y, 2.0) or ctx.alley_clearance(X, Y) < 3.0:
            continue
        rot = math.atan2(uy, ux) + (rng.random() - 0.5) * 0.4
        n = 1 + int(rng.random() * 5)
        with pal.at(X, Y, 0.0, rot_z=rot):
            for k in range(n):
                z = k * 0.144
                for y in (-0.55, 0.0, 0.55):
                    pal.box_base((0, y, z), (0.8, 0.1, 0.022), 'wood_light')
                for x in (-0.33, 0.0, 0.33):
                    pal.box_base((x, 0, z + 0.022), (0.1, 1.2, 0.078), 'wood_light')
                for x in (-0.36, -0.18, 0.0, 0.18, 0.36):
                    pal.box_base((x, 0, z + 0.1), (0.1, 1.2, 0.022), 'wood_light' if (k + x * 10) % 2 else 'wood')
            if n <= 2 and rng.random() < 0.6:
                # a few sandbags waiting on top
                for k in range(3):
                    pal.box((-0.2 + k * 0.2, 0.0, n * 0.144 + 0.07), (0.34, 0.6, 0.12), 'fabric:#9b8a62')
        ctx.block_circle(X, Y, 1.0)
        placed += 1
    pal.build(col)
