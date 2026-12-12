"""
Cue Drop festival map: the SURROUNDINGS module. Everything outside the fence except the beach and the sea:
DN 39, the access road, the Costinesti to Constanta railway with its level crossing and station (and a stopped train),
the two car parks, the heliport, the coach station, the drop-off, the camping, the streets Emil Costinescu and
Henri Coanda, the town of Costinesti, every tree, the fields and the far horizon (hills, tree lines, village lights).

Entry point: build(ctx). Everything is built with MeshBuilder (few big meshes) plus scattered protos for the
things that repeat (cars, tents, chairs, trees, light pools).
"""
import math

from mathutils import Matrix

from . import materials
from .core import PI, HALF, to_world, front_dir, local_to_world

N = 'surroundings'


def _sm(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


# ----------------------------------------------------------------------------------------------------------------------
# materials of this module
# ----------------------------------------------------------------------------------------------------------------------
WALLS = {'white': '#ebe8e1', 'cream': '#e7dbbd', 'yellow': '#e6cf86', 'peach': '#e2b898', 'blue': '#b9c7d0',
         'green': '#c5d0b0', 'grey': '#bdb9b1', 'ochre': '#cf9e6a'}


def _band(nt, f, a, b):
    return nt.math('MULTIPLY', nt.math('GREATER_THAN', f, a), nt.math('LESS_THAN', f, b))


def _facade_u(nt):
    """World position along a vertical wall (any horizontal orientation) and its height."""
    P = nt.coords()
    X, Y, Z = nt.xyz(P)
    geo = nt.new('ShaderNodeNewGeometry')
    nx, ny, nz = nt.xyz(geo.outputs['Normal'])
    u = nt.math('SUBTRACT', nt.math('MULTIPLY', Y, nx), nt.math('MULTIPLY', X, ny))
    return P, u, Z, nx, ny, nz


def _facade_fn(wall, night, share=0.42, glow=3.0, sp=3.0, fh=3.0):
    """A plastered wall with a 3 m x 3 m window grid in world metres; at night a random share of the windows is lit."""
    def fn(nt):
        m = nt.math
        P, u, Z, nx, ny, nz = _facade_u(nt)
        cu = m('DIVIDE', u, sp)
        cv = m('DIVIDE', Z, fh)
        fu, fv = m('FRACT', cu), m('FRACT', cv)
        side = m('LESS_THAN', m('ABSOLUTE', nz), 0.5)
        sel = m('MULTIPLY', side, m('GREATER_THAN', Z, 0.7))
        win = m('MULTIPLY', m('MULTIPLY', _band(nt, fu, 0.26, 0.74), _band(nt, fv, 0.30, 0.86)), sel)
        frame = m('MULTIPLY', m('MULTIPLY', _band(nt, fu, 0.235, 0.765), _band(nt, fv, 0.275, 0.885)), sel)
        sill = m('MULTIPLY', m('MULTIPLY', _band(nt, fu, 0.21, 0.79), _band(nt, fv, 0.245, 0.285)), sel)
        mull = m('MULTIPLY', _band(nt, fu, 0.49, 0.51), win)
        slab = m('MULTIPLY', _band(nt, fv, 0.0, 0.03), side)
        cid = nt.new('ShaderNodeCombineXYZ', X=m('FLOOR', cu), Y=m('FLOOR', cv), Z=m('ADD', m('MULTIPLY', nx, 3.7), m('MULTIPLY', ny, 9.1)))
        wn = nt.new('ShaderNodeTexWhiteNoise', Vector=cid.outputs[0], noise_dimensions='3D')
        r = wn.outputs['Value']
        rx, ry, _ = nt.xyz(wn.outputs['Color'])
        dirt = nt.noise(P, 0.35, detail=5, rough=0.6)
        streak = nt.noise(nt.coords(scale=1.0), 2.5, detail=3)
        wallc = nt.mix(m('MULTIPLY', dirt, 0.28), wall, '#5b554c')
        wallc = nt.mix(m('MULTIPLY', streak, 0.08), wallc, '#3a352f')
        wallc = nt.mix(m('MULTIPLY', m('LESS_THAN', Z, 0.7), 0.65), wallc, '#4e4a44')
        wallc = nt.mix(m('MULTIPLY', slab, 0.3), wallc, '#6f6a62')
        glass = nt.mix(m('GREATER_THAN', r, 0.62), '#0a0f15', nt.ramp(ry, [(0.0, '#5a4a3a'), (1.0, '#8c8a80')]))
        col = nt.mix(sill, wallc, '#d6d1c6')
        col = nt.mix(frame, col, '#ecebe6')
        col = nt.mix(win, col, glass)
        col = nt.mix(mull, col, '#d9d9d4')
        rough = m('ADD', m('MULTIPLY', m('SUBTRACT', win, mull), -0.8), 0.88)
        extra = {}
        if night:
            lit = m('MULTIPLY', m('LESS_THAN', r, share), m('SUBTRACT', win, mull))
            ecol = nt.ramp(rx, [(0.0, '#ff9440'), (0.4, '#ffbd70'), (0.78, '#ffdcae'), (0.9, '#ffe9cf'), (0.96, '#b8d0ff')], 'CONSTANT')
            ec = nt.mix(m('MULTIPLY', m('GREATER_THAN', r, share * 0.6), 0.55), ecol, '#3a2614')   # some rooms behind curtains
            extra = {'Emission_Color': ec, 'Emission_Strength': m('MULTIPLY', lit, m('ADD', m('MULTIPLY', ry, glow), glow * 0.45))}
        nt.pbr(col, rough=rough, Specular_IOR_Level=0.5, **extra)
    return fn


def _shopfront_fn(night, tone, strength=3.2):
    """Shop windows: aluminium mullions every 1.5 m, glass; at night bright interiors."""
    def fn(nt):
        m = nt.math
        P, u, Z, nx, ny, nz = _facade_u(nt)
        fu = m('FRACT', m('DIVIDE', u, 1.5))
        glass = m('MULTIPLY', _band(nt, fu, 0.04, 0.96), m('MULTIPLY', m('GREATER_THAN', m('FRACT', m('DIVIDE', Z, 3.0)), 0.06), m('LESS_THAN', m('FRACT', m('DIVIDE', Z, 3.0)), 0.84)))
        glass = m('MULTIPLY', glass, m('LESS_THAN', m('ABSOLUTE', nz), 0.5))
        inside = nt.noise(P, 0.9, detail=3)
        col = nt.mix(glass, '#2a2c30', nt.mix(m('MULTIPLY', inside, 0.5), '#0d1116', '#33363a'))
        extra = {}
        if night:
            ecol = nt.mix(m('MULTIPLY', inside, 0.6), tone, '#ffffff')
            extra = {'Emission_Color': ecol, 'Emission_Strength': m('MULTIPLY', glass, m('ADD', m('MULTIPLY', inside, strength), strength * 0.6))}
        nt.pbr(col, rough=m('ADD', m('MULTIPLY', glass, -0.5), 0.55), metal=m('SUBTRACT', 0.7, m('MULTIPLY', glass, 0.7)), **extra)
    return fn


def _tiles_fn(c1, c2):
    """Clay roof tiles: courses every 0.16 m of height, staggered tiles."""
    def fn(nt):
        m = nt.math
        P, u, Z, nx, ny, nz = _facade_u(nt)
        row = m('DIVIDE', Z, 0.11)
        fr = m('FRACT', row)
        cu = m('ADD', m('DIVIDE', u, 0.24), m('MULTIPLY', m('FLOOR', row), 0.5))
        fc = m('FRACT', cu)
        h = m('ADD', m('MULTIPLY', fr, 0.7), m('MULTIPLY', m('ABSOLUTE', m('SUBTRACT', fc, 0.5)), -0.5))
        cid = nt.new('ShaderNodeCombineXYZ', X=m('FLOOR', cu), Y=m('FLOOR', row), Z=1.3)
        wn = nt.new('ShaderNodeTexWhiteNoise', Vector=cid.outputs[0], noise_dimensions='3D')
        big = nt.noise(P, 0.05, detail=3)
        col = nt.ramp(big, [(0.3, c1), (0.75, c2)])
        col = nt.mix(m('MULTIPLY', wn.outputs['Value'], 0.35), col, '#3c1c10')
        col = nt.mix(m('MULTIPLY', m('LESS_THAN', fr, 0.12), 0.45), col, '#1e0e08')
        moss = nt.noise(P, 0.4, detail=5)
        col = nt.mix(m('MULTIPLY', m('GREATER_THAN', moss, 0.62), 0.35), col, '#4a4a3a')
        nt.pbr(col, rough=0.72, normal=nt.bump(h, 0.45, 0.03))
    return fn


def _pool_fn(color, strength):
    """An additive glow lying on the ground under a lamp: brightest in the middle, fading to nothing at radius 1."""
    def fn(nt):
        m = nt.math
        P = nt.coords()
        d = nt.new('ShaderNodeVectorMath', operation='LENGTH', Vector=P).outputs['Value']
        f = m('POWER', m('MAXIMUM', m('SUBTRACT', 1.0, d), 0.0), 2.0)
        em = nt.new('ShaderNodeEmission', Color=color, Strength=m('MULTIPLY', f, strength))
        tr = nt.new('ShaderNodeBsdfTransparent')
        add = nt.new('ShaderNodeAddShader')
        nt.put(add.inputs[0], tr)
        nt.put(add.inputs[1], em)
        nt.surface(add)
    return fn


def _field_fn(c1, c2, c3, row=0.75, angle=0.0):
    """A farm field: crop rows along one direction, patchy colour."""
    def fn(nt):
        m = nt.math
        P = nt.coords(rot_z=angle)
        x, _, _ = nt.xyz(P)
        rows = m('ABSOLUTE', m('SUBTRACT', m('FRACT', m('DIVIDE', x, row)), 0.5))
        patch = nt.noise(nt.coords(), 0.015, detail=4)
        fine = nt.noise(nt.coords(), 3.0, detail=3)
        col = nt.ramp(patch, [(0.3, c1), (0.7, c2)])
        col = nt.mix(m('MULTIPLY', m('GREATER_THAN', rows, 0.3), 0.5), col, c3)
        col = nt.mix(m('MULTIPLY', fine, 0.2), col, '#000000')
        nt.pbr(col, rough=0.95, normal=nt.bump(rows, 0.5, 0.05))
    return fn


def _farland(nt):
    """Distant farmland seen from far away: a patchwork of fields, darker hedges."""
    m = nt.math
    P = nt.coords()
    cells = nt.voronoi(P, 0.006, out='Color')
    cx, cy, cz = nt.xyz(cells)
    col = nt.ramp(cx, [(0.0, '#6f6a3a'), (0.25, '#8f8448'), (0.45, '#4f5f2a'), (0.65, '#3f5226'), (0.85, '#6b5838'), (1.0, '#5c6a30')], 'CONSTANT')
    edge = nt.voronoi(P, 0.006, feature='DISTANCE_TO_EDGE')
    col = nt.mix(m('LESS_THAN', edge, 0.03), col, '#1f2e14')
    col = nt.mix(m('MULTIPLY', nt.noise(P, 0.05, detail=4), 0.3), col, '#1b2412')
    nt.pbr(col, rough=0.95)


def _tentfab(night):
    def fn(nt):
        m = nt.math
        col = nt.pick(materials.PALETTES['tents'])
        extra = {}
        if night:
            lit = m('GREATER_THAN', m('FRACT', m('MULTIPLY', nt.random(), 7.31)), 0.72)
            extra = {'Emission_Color': nt.mix(0.55, col, '#ffd9a0'), 'Emission_Strength': m('MULTIPLY', lit, 1.6)}
        nt.pbr(col, rough=0.75, normal=nt.bump(nt.noise(nt.coords(), 14.0, detail=4), 0.25, 0.01), Sheen_Weight=0.3, **extra)
    return fn


def _barrier(nt):
    m = nt.math
    _, _, Z = nt.xyz(nt.coords())
    band = m('GREATER_THAN', m('FRACT', m('DIVIDE', Z, 1.0)), 0.5)
    nt.pbr(nt.mix(band, '#f2f2ee', '#c81e1e'), rough=0.4)


def _register(night):
    R = materials.register
    for k, c in WALLS.items():
        R(f'{N}.fac_{k}', _facade_fn(c, night))
    R(f'{N}.fac_station', _facade_fn('#e3d3ad', night, share=0.7))
    R(f'{N}.shop_warm', _shopfront_fn(night, '#ffd9a6'))
    R(f'{N}.shop_cool', _shopfront_fn(night, '#e8f1ff', 3.6))
    R(f'{N}.tiles', _tiles_fn('#8e3a20', '#b8562f'))
    R(f'{N}.tiles_brown', _tiles_fn('#5a2e1e', '#7d4430'))
    R(f'{N}.tiles_grey', _tiles_fn('#3e3f42', '#5e5f62'))
    R(f'{N}.pool_warm', _pool_fn('#ffb257', 1.1))
    R(f'{N}.pool_white', _pool_fn('#ffe6c4', 1.0))
    R(f'{N}.pool_big', _pool_fn('#f3f0ff', 0.55))
    R(f'{N}.pool_faint', _pool_fn('#ffb46b', 0.3))
    R(f'{N}.stubble', _field_fn('#b39a5c', '#c9b072', '#8d7643', 0.6, 0.3))
    R(f'{N}.crop', _field_fn('#3b5226', '#52692e', '#2a2416', 0.8, 0.0))
    R(f'{N}.plough', _field_fn('#5a4630', '#6e5638', '#3c2e1f', 0.5, 1.1))
    R(f'{N}.farland', _farland)
    R(f'{N}.tentfab', _tentfab(night))
    R(f'{N}.barrier', _barrier)


# ----------------------------------------------------------------------------------------------------------------------
# small geometry helpers
# ----------------------------------------------------------------------------------------------------------------------
def ext_x(mb, prof, x0, x1, mat, caps=True):
    """Extrudes a profile [(y, z), ...] (counter-clockwise seen from +X) from x0 to x1."""
    n = len(prof)
    pts = [(x0, y, z) for y, z in prof] + [(x1, y, z) for y, z in prof]
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    if caps:
        faces.append(tuple(reversed(range(n))))
        faces.append(tuple(range(n, 2 * n)))
    mb.add(pts, faces, mat)


def ext_y(mb, prof, y0, y1, mat, caps=True):
    """Extrudes a profile [(x, z), ...] (counter-clockwise seen from -Y) from y0 to y1."""
    prof = list(reversed(prof))
    n = len(prof)
    pts = [(x, y0, z) for x, z in prof] + [(x, y1, z) for x, z in prof]
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    if caps:
        faces.append(tuple(reversed(range(n))))
        faces.append(tuple(range(n, 2 * n)))
    mb.add(pts, faces, mat)


def sag(p0, p1, s, n=8):
    out = []
    for i in range(n + 1):
        t = i / n
        out.append((p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t - s * 4 * t * (1 - t)))
    return out


def offset_path(path, d):
    """The polyline moved sideways by d (positive: to the left of the direction of travel)."""
    out = []
    n = len(path)
    for i in range(n):
        p0, p1 = path[max(0, i - 1)], path[min(n - 1, i + 1)]
        dx, dy = p1[0] - p0[0], p1[1] - p0[1]
        ln = math.hypot(dx, dy) or 1.0
        out.append((path[i][0] - dy / ln * d, path[i][1] + dx / ln * d))
    return out


def walk_path(path, step, start=0.0):
    """Points (x, y, heading) every `step` metres along a polyline."""
    out = []
    pos = start
    acc = 0.0
    for a, b in zip(path[:-1], path[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        while pos <= acc + L:
            t = (pos - acc) / L if L > 0 else 0
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, math.atan2(b[1] - a[1], b[0] - a[0])))
            pos += step
        acc += L
    return out


def dashes(path, dash, gap):
    segs = []
    for a, b in zip(path[:-1], path[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        ux, uy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        s = gap / 2
        while s + dash <= L:
            segs.append([(a[0] + ux * s, a[1] + uy * s), (a[0] + ux * (s + dash), a[1] + uy * (s + dash))])
            s += dash + gap
    return segs


def hip_roof(mb, x0, y0, x1, y1, z, rise, mat, over=0.45, fascia='paint:#5b4636'):
    """A hip roof over the rectangle (with an overhang): two trapezoids and two triangles, a soffit and a fascia."""
    x0, y0, x1, y1 = x0 - over, y0 - over, x1 + over, y1 + over
    w, d = x1 - x0, y1 - y0
    zt = z + rise
    if w >= d:
        yc = (y0 + y1) / 2
        r0, r1 = (x0 + d / 2, yc, zt), (x1 - d / 2, yc, zt)
        mb.add([(x0, y0, z), (x1, y0, z), r1, r0], [(0, 1, 2, 3)], mat)
        mb.add([(x1, y1, z), (x0, y1, z), r0, r1], [(0, 1, 2, 3)], mat)
        mb.add([(x0, y1, z), (x0, y0, z), r0], [(0, 1, 2)], mat)
        mb.add([(x1, y0, z), (x1, y1, z), r1], [(0, 1, 2)], mat)
        mb.tube(r0, r1, 0.09, mat, segs=6)
    else:
        xc = (x0 + x1) / 2
        r0, r1 = (xc, y0 + w / 2, zt), (xc, y1 - w / 2, zt)
        mb.add([(x1, y0, z), (x1, y1, z), r1, r0], [(0, 1, 2, 3)], mat)
        mb.add([(x0, y1, z), (x0, y0, z), r0, r1], [(0, 1, 2, 3)], mat)
        mb.add([(x0, y0, z), (x1, y0, z), r0], [(0, 1, 2)], mat)
        mb.add([(x1, y1, z), (x0, y1, z), r1], [(0, 1, 2)], mat)
        mb.tube(r0, r1, 0.09, mat, segs=6)
    mb.add([(x0, y0, z), (x0, y1, z), (x1, y1, z), (x1, y0, z)], [(0, 1, 2, 3)], 'matte:#d9d4c8')
    t = 0.16
    mb.box(((x0 + x1) / 2, y0, z - t / 2), (w, 0.06, t), fascia)
    mb.box(((x0 + x1) / 2, y1, z - t / 2), (w, 0.06, t), fascia)
    mb.box((x0, (y0 + y1) / 2, z - t / 2), (0.06, d, t), fascia)
    mb.box((x1, (y0 + y1) / 2, z - t / 2), (0.06, d, t), fascia)


# ----------------------------------------------------------------------------------------------------------------------
# vehicles
# ----------------------------------------------------------------------------------------------------------------------
CARS = {
    'hatch': dict(L=4.05, W=1.76, r=0.31, ax=(-1.28, 1.25), hz=0.72, tz=0.86,
                  body=[(-1.96, 0.25), (1.93, 0.25), (2.03, 0.5), (2.01, 0.97), (-1.18, 0.94), (-1.98, 0.80), (-2.04, 0.5)],
                  cab=[(-1.18, 0.94), (1.99, 0.97), (1.80, 1.43), (-0.18, 1.48)],
                  side=[[(-1.0, 1.0), (0.36, 1.0), (0.36, 1.42), (-0.16, 1.44)], [(0.48, 1.0), (1.84, 1.0), (1.70, 1.38), (0.48, 1.41)]]),
    'estate': dict(L=4.62, W=1.8, r=0.32, ax=(-1.45, 1.36), hz=0.74, tz=0.88,
                   body=[(-2.24, 0.27), (2.2, 0.27), (2.32, 0.5), (2.3, 0.98), (-1.3, 0.95), (-2.26, 0.80), (-2.32, 0.5)],
                   cab=[(-1.3, 0.95), (2.28, 0.98), (2.2, 1.44), (-0.3, 1.49)],
                   side=[[(-1.12, 1.01), (0.25, 1.01), (0.25, 1.43), (-0.28, 1.45)], [(0.37, 1.01), (1.3, 1.01), (1.3, 1.43), (0.37, 1.44)],
                         [(1.42, 1.01), (2.12, 1.01), (2.08, 1.40), (1.42, 1.42)]]),
    'suv': dict(L=4.5, W=1.86, r=0.36, ax=(-1.38, 1.33), hz=0.9, tz=1.0,
                body=[(-2.18, 0.38), (2.15, 0.38), (2.26, 0.6), (2.24, 1.12), (-1.15, 1.08), (-2.2, 0.96), (-2.26, 0.6)],
                cab=[(-1.15, 1.08), (2.22, 1.12), (2.08, 1.66), (-0.2, 1.70)],
                side=[[(-0.98, 1.15), (0.35, 1.15), (0.35, 1.63), (-0.2, 1.65)], [(0.47, 1.15), (1.95, 1.15), (1.86, 1.58), (0.47, 1.62)]]),
    'van': dict(L=4.95, W=1.95, r=0.34, ax=(-1.6, 1.55), hz=0.84, tz=0.95,
                body=[(-2.42, 0.35), (2.45, 0.35), (2.48, 0.55), (2.48, 1.05), (-1.55, 1.02), (-2.43, 0.92), (-2.5, 0.55)],
                cab=[(-1.55, 1.02), (2.47, 1.05), (2.46, 1.98), (-0.85, 1.98)],
                side=[[(-1.42, 1.1), (-0.62, 1.1), (-0.62, 1.82), (-0.92, 1.82)]]),
}


def car(mb, kind, paint, lights=False, night=False, taxi=False):
    """A car at the frame origin, front towards -Y, wheels on z = 0."""
    c = CARS[kind]
    L, W, r = c['L'], c['W'], c['r']
    Wc = W - (0.05 if kind == 'van' else 0.13)
    ext_x(mb, c['body'], -W / 2, W / 2, paint)
    ext_x(mb, c['cab'], -Wc / 2, Wc / 2, paint)
    gl = 'glass_dark'
    for sx in (-1, 1):
        x = sx * (Wc / 2 + 0.006)
        for poly in c['side']:
            pts = [(x, y, z) for y, z in poly]
            mb.poly(pts if sx > 0 else list(reversed(pts)), gl)
    cab = c['cab']
    for a, b, front in ((cab[3], cab[0], True), (cab[1], cab[2], False)):
        dy, dz = b[0] - a[0], b[1] - a[1]
        ln = math.hypot(dy, dz)
        ny, nz = dz / ln * 0.008, -dy / ln * 0.008
        e = 0.06 / ln
        A = (a[0] + dy * e + ny, a[1] + dz * e + nz)
        B = (b[0] - dy * e + ny, b[1] - dz * e + nz)
        hw = Wc / 2 - 0.07
        mb.quad((-hw, A[0], A[1]), (hw, A[0], A[1]), (hw, B[0], B[1]), (-hw, B[0], B[1]), gl)
    # wheels and hubs
    for y in c['ax']:
        for sx in (-1, 1):
            x0, x1 = sx * (W / 2 - 0.25), sx * (W / 2 - 0.01)
            mb.tube((x0, y, r), (x1, y, r), r, 'rubber', segs=14, caps=True)
            mb.tube((x1, y, r), (x1 + sx * 0.012, y, r), r * 0.62, 'steel', segs=10, caps=True)
    # bumpers, grille, plates, mirrors
    mb.box((0, -L / 2 + 0.05, c['body'][0][1] + 0.12), (W - 0.04, 0.12, 0.2), 'plastic:#1b1c1e')
    mb.box((0, L / 2 - 0.03, c['body'][0][1] + 0.14), (W - 0.04, 0.12, 0.22), 'plastic:#1b1c1e')
    mb.box((0, -L / 2 + 0.03, c['hz'] - 0.1), (W * 0.42, 0.06, 0.16), 'metal_dark')
    mb.box((0, -L / 2 - 0.02, c['body'][0][1] + 0.12), (0.52, 0.02, 0.11), 'plastic:#efefe8')
    mb.box((0, L / 2 + 0.035, c['tz'] - 0.3), (0.52, 0.02, 0.11), 'plastic:#efefe8')
    y_m = cab[0][0] + 0.28
    for sx in (-1, 1):
        mb.box((sx * (Wc / 2 + 0.12), y_m, cab[0][1] + 0.08), (0.2, 0.07, 0.13), paint)
    head = 'emit:#fff4e2:22' if lights else 'plastic:#d9dde0'
    tail = 'emit:#ff1a0c:12' if lights else 'plastic:#7a0d0b'
    for sx in (-1, 1):
        mb.box((sx * (W / 2 - 0.27), -L / 2 + 0.03 + (0.02 if kind == 'van' else 0.0), c['hz']), (0.36, 0.08, 0.12), head)
        mb.box((sx * (W / 2 - 0.16), L / 2 + 0.01, c['tz']), (0.26, 0.06, 0.14), tail)
    if taxi:
        mb.box((0, 0.6, cab[3][1] + 0.12), (0.62, 0.2, 0.16), 'emit:#ffd84a:6' if night else 'plastic:#f4d03f')


def coach(mb, X, Y, yaw, livery, lit=False, lights=False, night=False, z=0.0):
    """A 12 m touring coach standing at (X, Y), front towards rot_z = yaw."""
    W = 2.55
    with mb.at(X, Y, z, rot_z=yaw):
        prof = [(-5.98, 0.42), (5.95, 0.42), (6.02, 0.62), (6.02, 3.36), (5.88, 3.58), (-5.55, 3.62), (-5.93, 3.32), (-6.06, 1.05), (-6.02, 0.62)]
        ext_x(mb, prof, -W / 2, W / 2, 'paint:#eeeeea')
        win = ('emit:#ffe4bd:2.2' if lit else 'glass_dark') if night else 'glass_dark'
        for sx in (-1, 1):
            x = sx * (W / 2 + 0.008)
            mb.box((x, 0.55, 2.33), (0.02, 10.6, 1.38), win)
            for k in range(7):
                mb.box((x, -4.5 + k * 1.68, 2.33), (0.03, 0.09, 1.4), 'metal_dark')
            mb.box((x, 0.2, 1.12), (0.03, 11.6, 0.32), livery)
            mb.box((x, 0.2, 3.36), (0.03, 11.6, 0.12), livery)
            for k in range(3):
                mb.box((x, -2.4 + k * 2.4, 0.95), (0.025, 2.2, 0.03), 'metal_dark')
        # door on the right side (local -X when the front is -Y)
        mb.box((-W / 2 - 0.012, -4.95, 1.75), (0.03, 0.95, 2.4), 'glass_dark')
        # windscreen, rear window, displays, lights
        mb.add([(-1.2, -6.04, 1.12), (1.2, -6.04, 1.12), (1.15, -5.9, 3.22), (-1.15, -5.9, 3.22)], [(0, 1, 2, 3)], 'glass_dark')
        mb.box((0, -5.92, 3.38), (1.6, 0.05, 0.2), 'emit:#ffb020:6' if night else 'screen_off')
        mb.box((0, 6.03, 2.6), (2.1, 0.03, 0.9), 'glass_dark')
        head = 'emit:#fff4e2:22' if lights else 'plastic:#d9dde0'
        tail = 'emit:#ff1a0c:12' if lights else 'plastic:#7a0d0b'
        for sx in (-1, 1):
            mb.box((sx * 0.95, -6.05, 0.82), (0.45, 0.04, 0.16), head)
            mb.box((sx * 1.15, 6.04, 1.0), (0.14, 0.04, 0.7), tail)
            mb.tube((sx * 1.25, -5.6, 2.9), (sx * 1.5, -6.25, 2.6), 0.03, 'metal_dark')
            mb.box((sx * 1.5, -6.28, 2.35), (0.08, 0.12, 0.36), 'metal_dark')
        mb.box((0, -6.06, 0.55), (2.4, 0.08, 0.26), 'plastic:#2a2b2d')
        for y in (-3.85, 2.55, 3.85):
            for sx in (-1, 1):
                mb.tube((sx * (W / 2 - 0.32), y, 0.5), (sx * (W / 2 - 0.02), y, 0.5), 0.5, 'rubber', segs=14, caps=True)
                mb.tube((sx * (W / 2 - 0.02), y, 0.5), (sx * (W / 2 - 0.005), y, 0.5), 0.3, 'steel', segs=10, caps=True)
        mb.box((0, 0.5, 3.7), (1.4, 2.6, 0.18), 'plastic:#dcdcd8')


# ----------------------------------------------------------------------------------------------------------------------
# the module
# ----------------------------------------------------------------------------------------------------------------------
class Surr:
    def __init__(self, ctx):
        self.ctx = ctx
        self.night = ctx.night
        self.col = ctx.col('Surroundings')
        self.pools = []          # (X, Y, radius, kind)
        self.lights = 0
        self.mb = {}
        self.trees = []          # (X, Y, kind)
        self.parked = {k: [] for k in CARS}
        self.no_tree = []        # rectangles (X0, Y0, X1, Y1) where no tree may stand
        self.buildings = []      # town footprints (X0, Y0, X1, Y1)

    # -- plumbing ---------------------------------------------------------------------------------------------------
    def B(self, name):
        if name not in self.mb:
            self.mb[name] = self.ctx.builder(f'surr_{name}')
        return self.mb[name]

    def keep(self, x0, y0, x1, y1):
        self.no_tree.append((min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)))

    def lit(self, color, strength):
        return f'emit:{color}:{strength}' if self.night else f'paint:{color}'

    def text(self, body, loc, size, mat, rot_z=0.0, upright=True, font='bold', extrude=0.03):
        return self.ctx.text(body, loc, size, mat, rot_z=rot_z, upright=upright, col='Surroundings', font_name=font, extrude=extrude)

    def real_lamp(self, name, x, y, z, power, color=(1.0, 0.78, 0.5), angle=130.0, kind='spot'):
        if not self.night or self.lights >= 40:
            return
        self.lights += 1
        if kind == 'point':
            self.ctx.point_light(f'surr_{name}', (x, y, z), power, color=color, radius=0.25, col='Surroundings')
        else:
            self.ctx.spot(f'surr_{name}', (x, y, z), (x, y, 0.0), power, color=color, angle_deg=angle, blend=0.7, radius=0.2, col='Surroundings')

    def lamp_post(self, X, Y, yaw, h=8.0, arm=1.6, warm=True, pool=11.0, light=0, double=False):
        """A street lamp standing at (X, Y), its arm reaching towards its front (yaw). Returns the head position."""
        mb = self.B('roads')
        head = ('bulb_warm' if warm else 'emit:#ffeedd:26') if self.night else 'plastic:#e8ecef'
        heads = []
        with mb.at(X, Y, 0, rot_z=yaw):
            mb.cyl((0, 0, 0), 0.24, 0.35, 'concrete', segs=8)
            mb.cyl((0, 0, 0.35), 0.1, h - 0.35, 'steel', r_top=0.06, segs=10)
            mb.cyl((0, 0, 0.35), 0.13, 1.0, 'steel', segs=10)
            for s in ((1,) if not double else (1, -1)):
                mb.tube((0, 0, h - 0.5), (0, -s * arm * 0.55, h + 0.12), 0.045, 'steel', segs=6)
                mb.tube((0, -s * arm * 0.55, h + 0.12), (0, -s * arm, h + 0.08), 0.045, 'steel', segs=6)
                mb.box((0, -s * (arm + 0.28), h + 0.06), (0.34, 0.78, 0.13), 'metal_dark')
                mb.box((0, -s * (arm + 0.28), h - 0.02), (0.24, 0.62, 0.03), head)
                heads.append(local_to_world(X, Y, yaw, 0, -s * (arm + 0.28)))
        for hx, hy in heads:
            self.pools.append((hx, hy, pool, 'warm' if warm else 'white'))
            if light:
                self.real_lamp(f'lamp{self.lights}', hx, hy, h - 0.2, light, (1.0, 0.72, 0.42) if warm else (1.0, 0.9, 0.78))
        return heads

    # -- roads ------------------------------------------------------------------------------------------------------
    def road(self, path, width, z=0.03, top=0.07, shoulder=1.2, centre='dash', edges=True, sz=0.042):
        mb = self.B('roads')
        mb.ribbon(path, width, z, 'asphalt', thickness=top - z)
        if shoulder:
            mb.ribbon(path, width + 2 * shoulder, sz, 'gravel')
        lz = top + 0.004
        if edges:
            for s in (-1, 1):
                mb.ribbon(offset_path(path, s * (width / 2 - 0.3)), 0.15, lz, 'road_paint')
        if centre == 'dash':
            for seg in dashes(path, 3.0, 6.0):
                mb.ribbon(seg, 0.14, lz, 'road_paint')
        elif centre == 'solid':
            mb.ribbon(path, 0.14, lz, 'road_paint')

    def pavement(self, path, width, top=0.15, kerb=True):
        mb = self.B('roads')
        mb.ribbon(path, width, 0.03, 'concrete', thickness=top - 0.03)
        if kerb:
            for s in (-1, 1):
                mb.ribbon(offset_path(path, s * (width / 2 - 0.1)), 0.2, 0.03, 'matte:#a5a29a', thickness=top - 0.02)

    # ==================================================================================================================
    def dn39(self):
        ctx = self.ctx
        d = ctx.decor_id('dn39')
        X = to_world(d['path'][0][0], 0)[0]
        self.X39 = X
        path = [(X, 1250.0), (X, -1150.0)]
        self.road(path, 7.5, shoulder=1.6, sz=0.046)
        self.keep(X - 14, -1200, X + 14, 1300)
        # lamps on the festival side, only along the ground
        k = 0
        for Y in range(-250, 251, 40):
            k += 1
            self.lamp_post(X + 5.6, Y, PI / 2 + PI, h=9.0, arm=2.2, warm=True, pool=13.0, light=14000 if k % 3 == 1 else 0)
        # kilometre posts and delineators
        mb = self.B('roads')
        for Y in range(-1100, 1240, 50):
            for s in (-1, 1):
                mb.box_base((X + s * 5.2, Y, 0.03), (0.12, 0.12, 1.0), 'plastic:#f1f1ec')
                mb.box_base((X + s * 5.2 - s * 0.065, Y, 0.78), (0.01, 0.1, 0.16), 'emit:#ffb020:8' if self.night else 'paint:#ff9a20')
        # traffic: northbound on the east lane (front towards +Y), southbound on the west lane
        mv = self.B('traffic')
        traffic = [('hatch', 'paint:#9a1c1f', X + 1.9, 150.0, PI), ('estate', 'paint:#8d9399', X + 1.9, -40.0, PI),
                   ('suv', 'paint:#111214', X - 1.9, 60.0, 0.0), ('hatch', 'paint:#e8e8e8', X - 1.9, -180.0, 0.0),
                   ('van', 'paint:#f0f0ec', X + 1.9, 330.0, PI), ('estate', 'paint:#1f3f7a', X - 1.9, 260.0, 0.0)]
        for kind, paint, cx, cy, yaw in traffic:
            with mv.at(cx, cy, 0.07, rot_z=yaw):
                car(mv, kind, paint, lights=self.night, night=self.night)
            if self.night and kind in ('hatch', 'suv'):
                fx, fy = front_dir(yaw)
                self.lights += 1
                ctx.spot(f'surr_head{self.lights}', (cx + fx * 2.2, cy + fy * 2.2, 0.75), (cx + fx * 30, cy + fy * 30, 0.0), 2500, color=(1.0, 0.95, 0.85), angle_deg=40, blend=0.5, radius=0.1, col='Surroundings')
        coach(mv, X + 1.9, -110.0, PI, 'paint:#1f4fa8', lit=True, lights=self.night, night=self.night, z=0.07)
        # a road sign at the junction with the access road
        jy = to_world(0, 8)[1]
        self.sign_post(X + 6.5, jy - 25, 0.0, ['FESTIVAL', 'PARCARE'], '#1f5fbf')
        self.sign_post(X - 6.5, jy + 25, PI, ['FESTIVAL', 'PARCARE'], '#1f5fbf')

    def sign_post(self, X, Y, yaw, lines, bg, w=3.2):
        """A two-post road sign facing `yaw`, white text on a coloured board."""
        mb = self.B('roads')
        h = 0.55 * len(lines) + 0.3
        with mb.at(X, Y, 0, rot_z=yaw):
            for sx in (-1, 1):
                mb.cyl((sx * w * 0.35, 0, 0), 0.05, 2.0 + h, 'steel', segs=8)
            mb.box((0, -0.06, 2.0 + h / 2), (w, 0.05, h), f'paint:{bg}')
            mb.box((0, -0.03, 2.0 + h / 2), (w + 0.08, 0.03, h + 0.08), 'paint:#f4f4f0')
        for i, t in enumerate(lines):
            lx, ly = local_to_world(X, Y, yaw, 0, -0.1)
            self.text(t, (lx, ly, 2.0 + h - 0.5 - i * 0.55), 0.38, self.lit('#ffffff', 3), rot_z=yaw, extrude=0.01)

    def access_road(self):
        ctx = self.ctx
        d = ctx.decor_id('acces')
        pts = ctx.path_world(d)
        Y = pts[0][1]
        self.Yacc = Y
        path = [(self.X39 + 3.75, Y), (-256.0, Y), (-251.0, Y + 4.0)]
        self.road(path, 7.0, shoulder=1.0)
        self.keep(self.X39, Y - 8, -250, Y + 10)
        walk = [(-600.0, Y + 4.75), (-256.5, Y + 4.75), (-251.5, Y + 9.5)]
        self.pavement(walk, 2.5)
        self.walkway = walk
        # the hump over the level crossing
        mb = self.B('roads')
        XR = self.XR
        for (ya, yb, top, mat) in ((Y - 3.5, Y + 3.5, 0.07, 'asphalt'), (Y + 3.5, Y + 6.0, 0.15, 'concrete')):
            ext_y(mb, [(-288.0, 0.03), (XR - 2.8, 0.03), (XR - 2.8, 0.44), (XR - 7.0, 0.44), (-288.0, top)], ya, yb, mat)
            ext_y(mb, [(XR + 2.8, 0.03), (-256.5, 0.03), (-256.5, top), (XR + 6.5, 0.44), (XR + 2.8, 0.44)], ya, yb, mat)
        for s in (-1, 1):
            mb.box((XR - 4.9, Y + s * 3.2, 0.445), (4.2, 0.15, 0.01), 'road_paint')
            mb.box((XR + 4.6, Y + s * 3.2, 0.445), (3.6, 0.15, 0.01), 'road_paint')
        # lamps along the north side
        for i, Xl in enumerate(range(-590, -290, 36)):
            self.lamp_post(Xl, Y + 6.6, 0.0 if i % 2 else 0.0, h=8.0, arm=1.8, warm=False, pool=11.0, light=9000 if i in (2, 5, 8) else 0)

    # ==================================================================================================================
    def railway(self):
        ctx = self.ctx
        d = ctx.decor_id('cale-ferata')
        XR = to_world(d['path'][0][0], 0)[0]
        self.XR = XR
        mb = self.B('rail')
        y0, y1 = -1150.0, 1250.0
        ext_y(mb, [(XR - 2.7, 0.02), (XR + 2.7, 0.02), (XR + 1.75, 0.25), (XR - 1.75, 0.25)], y0, y1, 'gravel')
        self.keep(XR - 9, y0, XR + 9, y1)
        Yc = self.Yacc_layout = to_world(0, ctx.decor_id('acces')['path'][0][1])[1]
        # sleepers (only where the camera can see them)
        y = -330.0
        while y < 430.0:
            if not (Yc - 5.6 < y < Yc + 6.6):
                mb.box((XR, y, 0.24), (2.6, 0.26, 0.12), 'concrete')
            y += 0.62
        # rails
        for sx in (-1, 1):
            x = XR + sx * 0.755
            mb.box((x, (y0 + y1) / 2, 0.36), (0.07, y1 - y0, 0.14), 'steel')
            mb.box((x, (y0 + y1) / 2, 0.30), (0.15, y1 - y0, 0.03), 'metal_dark')
        # level crossing planking
        ya, yb = Yc - 5.5, Yc + 6.5
        for xa, xb in ((XR - 2.8, XR - 0.82), (XR - 0.69, XR + 0.69), (XR + 0.82, XR + 2.8)):
            mb.box(((xa + xb) / 2, (ya + yb) / 2, 0.355), (xb - xa, yb - ya, 0.17), 'rubber')
        for k in range(int((yb - ya) / 1.2)):
            mb.box((XR, ya + 0.6 + k * 1.2, 0.442), (5.6, 0.04, 0.006), 'metal_dark')
        # catenary: masts on the east side every 55 m, contact wire 5.6 m up, messenger 6.9 m
        masts = list(range(-1100, 1240, 60))
        wire, mess = [], []
        for i, Y in enumerate(masts):
            xm = XR + 3.9
            mb.box_base((xm, Y, 0.0), (0.6, 0.6, 0.35), 'concrete')
            for dx in (-0.12, 0.12):
                for dy in (-0.12, 0.12):
                    mb.tube((xm + dx, Y + dy, 0.35), (xm + dx * 0.6, Y + dy * 0.6, 8.2), 0.035, 'steel', segs=5)
            for k in range(9):
                z = 0.6 + k * 0.85
                mb.tube((xm - 0.11, Y - 0.11, z), (xm + 0.11, Y + 0.11, z + 0.8), 0.015, 'steel', segs=4)
            mb.tube((xm, Y, 7.0), (XR - 0.4, Y, 7.0), 0.04, 'steel', segs=6)
            mb.tube((xm, Y, 5.8), (XR + (0.25 if i % 2 else -0.25), Y, 5.75), 0.035, 'steel', segs=6)
            mb.tube((xm - 0.1, Y, 6.3), (xm - 0.1, Y, 5.6), 0.06, 'plastic:#7a5a3a', segs=6)
            wire.append((XR + (0.25 if i % 2 else -0.25), Y, 5.6))
            mess.append((XR, Y, 7.0))
        for a, b in zip(wire[:-1], wire[1:]):
            mb.tube(a, b, 0.012, 'metal_dark', segs=4)
        for a, b in zip(mess[:-1], mess[1:]):
            pts = sag(a, b, 0.9, 6)
            mb.polyline(pts, 0.012, 'metal_dark', segs=4)
            if -340 < a[1] < 440:
                for t in (1, 2, 3, 4, 5):
                    p = pts[t]
                    mb.tube((p[0], p[1], p[2]), (p[0], p[1], 5.62), 0.006, 'metal_dark', segs=3)
        self.level_crossing(Yc)

    def level_crossing(self, Yc):
        mb = self.B('rail')
        XR = self.XR
        night = self.night
        # barriers (raised: the train is standing in the station)
        for (bx, by, yaw) in ((XR - 6.2, Yc - 4.4, -PI / 2), (XR + 6.2, Yc + 7.0, PI / 2)):
            with mb.at(bx, by, 0, rot_z=yaw):
                mb.box_base((0, 0, 0.03), (0.5, 0.5, 1.15), 'paint:#e8e8e4')
                mb.box_base((0, 0, 1.18), (0.42, 0.42, 0.25), 'paint:#c81e1e')
                mb.box_base((0.0, -0.32, 1.1), (0.14, 0.14, 6.2), f'{N}.barrier')
                mb.box((0.0, 0.25, 1.05), (0.3, 0.3, 0.6), 'metal_dark')
        # warning signals with St Andrew's cross, two red lamps (off) and the white lamp (crossing free, lit)
        for (sx, sy, yaw) in ((XR - 6.3, Yc + 4.2, -PI / 2), (XR + 6.3, Yc - 4.0, PI / 2)):
            with mb.at(sx, sy, 0, rot_z=yaw):
                mb.cyl((0, 0, 0.03), 0.08, 4.2, 'paint:#f2f2ee', segs=10)
                for k in range(5):
                    mb.cyl((0, 0, 0.3 + k * 0.8), 0.085, 0.4, 'paint:#c81e1e', segs=10)
                for ang in (0.6, -0.6):
                    with mb.at(0, -0.12, 3.75, matrix=Matrix.Translation((0, -0.12, 3.75)) @ Matrix.Rotation(ang, 4, 'Y')):
                        mb.box((0, 0, 0), (1.35, 0.03, 0.2), 'paint:#f4f4f0')
                        mb.box((0, -0.017, 0), (1.25, 0.01, 0.1), 'paint:#c81e1e')
                mb.box((0, -0.08, 2.75), (1.1, 0.08, 0.36), 'paint:#141414')
                for lx in (-0.34, 0.34):
                    mb.tube((lx, -0.12, 2.75), (lx, -0.2, 2.75), 0.14, 'plastic:#4a0806', segs=12, caps=True)
                mb.box((0, -0.08, 3.18), (0.36, 0.08, 0.36), 'paint:#141414')
                mb.tube((0, -0.12, 3.18), (0, -0.2, 3.18), 0.12, 'emit:#eef3ff:24' if night else 'plastic:#dfe6ee', segs=12, caps=True)
        # the crossing keeper's hut
        with mb.at(XR - 9.5, Yc + 10.5, 0, rot_z=-PI / 2):
            mb.box_base((0, 0, 0.03), (2.4, 2.4, 2.6), 'matte:#d9cfb5')
            mb.box((0, -1.21, 1.6), (1.4, 0.03, 0.9), 'emit:#ffd9a0:2.5' if night else 'glass_dark')
            mb.box((0.0, 0, 2.72), (2.9, 2.9, 0.2), 'paint:#5a2a1c')
        self.keep(XR - 11, Yc + 9, XR - 8, Yc + 12)
        self.ctx.block_box(XR - 9.5, Yc + 10.5, 2.6, 2.6)
        self.real_lamp('crossing', XR, Yc + 1, 7.5, 6000, (1.0, 0.85, 0.65))

    # ==================================================================================================================
    def station(self):
        ctx = self.ctx
        night = self.night
        mb = self.B('station')
        XR = self.XR
        d = ctx.decor_id('gara')
        X0, Y0, X1, Y1 = ctx.rect_world(d)
        self.keep(X0 - 15, Y0 - 40, XR + 4, -120)
        # the building: 27 m x 12 m, two floors, hip roof, its front to the tracks (east)
        bx0, bx1, by0, by1 = -306.0, -294.0, -264.0, -237.0
        mb.box_base(((bx0 + bx1) / 2, (by0 + by1) / 2, 0.0), (bx1 - bx0, by1 - by0, 6.6), f'{N}.fac_station')
        mb.box_base(((bx0 + bx1) / 2, (by0 + by1) / 2, 0.0), (bx1 - bx0 + 0.16, by1 - by0 + 0.16, 0.6), 'matte:#8a8478')
        mb.box(((bx0 + bx1) / 2, (by0 + by1) / 2, 3.0), (bx1 - bx0 + 0.12, by1 - by0 + 0.12, 0.18), 'matte:#d8ceb6')
        hip_roof(mb, bx0, by0, bx1, by1, 6.6, 3.2, f'{N}.tiles_brown')
        ctx.block_rect(bx0, by0, bx1, by1)
        # doors east and west, a clock, the name boards
        for x, s in ((bx1, 1), (bx0, -1)):
            mb.box((x + s * 0.04, -250.5, 1.35), (0.1, 2.4, 2.7), 'wood_dark')
            mb.box((x + s * 0.09, -250.5, 1.45), (0.03, 1.9, 2.2), 'emit:#ffe0b0:3' if night else 'glass_dark')
            mb.box((x + s * 0.7, -250.5, 2.95), (1.4, 3.4, 0.12), 'metal_dark')
        mb.tube((bx1, -244.5, 5.0), (bx1 + 0.06, -244.5, 5.0), 0.5, 'metal_dark', segs=20, caps=True)
        mb.tube((bx1 + 0.06, -244.5, 5.0), (bx1 + 0.12, -244.5, 5.0), 0.42, 'emit:#fff8e8:4' if night else 'plastic:#f8f8f4', segs=20, caps=True)
        mb.box((bx1 + 0.13, -244.5, 5.12), (0.02, 0.04, 0.3), 'metal_dark')
        mb.box((bx1 + 0.13, -244.4, 5.0), (0.02, 0.22, 0.04), 'metal_dark')
        mb.box((bx1 + 0.1, -250.5, 4.1), (0.08, 8.2, 1.2), 'paint:#1d3f8a')
        self.text('COSTINEȘTI', (bx1 + 0.16, -250.5, 3.72), 0.85, self.lit('#ffffff', 6), rot_z=PI / 2)
        mb.box((bx0 - 0.1, -250.5, 4.1), (0.08, 8.2, 1.2), 'paint:#1d3f8a')
        self.text('Gara Costinești', (bx0 - 0.16, -250.5, 3.8), 0.7, self.lit('#ffffff', 6), rot_z=-PI / 2)
        # forecourt (west) with benches, bins, lamps, a taxi
        mb.box_base((-317.0, -250.0, 0.03), (22.0, 40.0, 0.03), 'concrete')
        for k in range(4):
            yy = -264 + k * 8.5
            self.bench(mb, -309.5, yy, PI / 2)
        for yy in (-266.0, -234.0):
            self.lamp_post(-311.0, yy, -PI / 2, h=6.5, arm=1.0, warm=True, pool=9.0, light=5000 if yy < -250 else 0)
        # platform: 0.75 m high, with a ramp at each end of the pedestrian crossing gap
        px0, px1 = XR - 11.2, XR - 1.65
        pa, pb = -238.0, -128.0
        ext_x(mb, [(pa, 0.0), (pb, 0.0), (pb, 0.75), (pa + 6.0, 0.75), (pa, 0.05)], px0, px1, 'concrete')
        ext_x(mb, [(-306.0, 0.0), (-248.0, 0.0), (-248.0, 0.05), (-254.0, 0.75), (-306.0, 0.75)], px0, px1, 'concrete')
        for ya, yb in ((pa + 6.0, pb), (-306.0, -254.0)):
            mb.box((px1 - 0.25, (ya + yb) / 2, 0.755), (0.5, yb - ya, 0.012), 'matte:#e7e4da')
            mb.box((px1 - 0.85, (ya + yb) / 2, 0.757), (0.12, yb - ya, 0.012), 'road_paint_yellow')
        ctx.block_rect(px0, pa + 6, px1, pb)
        ctx.block_rect(px0, -306, px1, -254)
        # pedestrian crossing over the tracks (planking) in the gap
        mb.box((XR, -243.0, 0.355), (4.8, 9.0, 0.17), 'wood_dark')
        # canopy over the platform by the building
        ca, cb = -232.0, -186.0
        for yy in range(int(ca) + 2, int(cb), 8):
            mb.cyl((px0 + 3.2, yy, 0.75), 0.12, 3.25, 'paint:#2d4f6e', segs=10)
            mb.tube((px0 + 3.2, yy, 3.6), (px1 - 0.6, yy, 3.95), 0.08, 'paint:#2d4f6e', segs=6)
            mb.tube((px0 + 3.2, yy, 3.6), (px0 + 0.2, yy, 3.75), 0.08, 'paint:#2d4f6e', segs=6)
        mb.add([(px0 + 0.1, ca, 3.75), (px1 - 0.5, ca, 4.0), (px1 - 0.5, cb, 4.0), (px0 + 0.1, cb, 3.75)], [(0, 1, 2, 3)], 'metal')
        mb.add([(px0 + 0.1, cb, 3.72), (px1 - 0.5, cb, 3.97), (px1 - 0.5, ca, 3.97), (px0 + 0.1, ca, 3.72)], [(0, 1, 2, 3)], 'matte:#cfd3d6')
        for xx in (px0 + 2.0, px1 - 2.2):
            mb.box((xx, (ca + cb) / 2, 3.7), (0.12, cb - ca - 2, 0.04), 'emit:#eef2ff:9' if night else 'plastic:#f0f0f0')
        # platform furniture: name board, benches, bins, timetable boards
        for yy in (-214.0, -160.0):
            mb.cyl((px0 + 1.0, yy - 1.6, 0.75), 0.05, 2.6, 'steel', segs=8)
            mb.cyl((px0 + 1.0, yy + 1.6, 0.75), 0.05, 2.6, 'steel', segs=8)
            mb.box((px0 + 1.0, yy, 3.05), (0.08, 3.6, 0.6), 'paint:#1d3f8a')
            for s in (-1, 1):
                self.text('COSTINEȘTI', (px0 + 1.0 + s * 0.05, yy, 2.86), 0.4, self.lit('#ffffff', 6), rot_z=PI / 2 if s > 0 else -PI / 2, extrude=0.01)
        for yy in (-226.0, -206.0, -196.0, -170.0, -150.0):
            self.bench(mb, px0 + 2.0, yy, PI / 2, z=0.75)
            mb.cyl((px0 + 2.0, yy + 1.6, 0.75), 0.22, 0.85, 'paint:#2d4f6e', segs=10)
        mb.box_base((px0 + 0.6, -200.0, 0.75), (0.1, 1.4, 2.0), 'metal_dark')
        mb.box((px0 + 0.66, -200.0, 2.2), (0.02, 1.2, 0.7), 'emit:#ffb020:5' if night else 'screen_off')
        self.real_lamp('canopy1', px0 + 4.0, -222.0, 3.5, 2500, (1.0, 0.95, 0.88), kind='point')
        self.real_lamp('canopy2', px0 + 4.0, -196.0, 3.5, 2500, (1.0, 0.95, 0.88), kind='point')
        # paving between the building and the platform (kept off the alley that crosses here)
        mb.box_base(((bx1 + px0) / 2, -265.0, 0.03), (px0 - bx1, 14.0, 0.03), 'concrete')
        mb.box_base(((bx1 + px0) / 2, -232.0, 0.03), (px0 - bx1, 12.0, 0.03), 'concrete')
        # people on the platform and leaving the station
        rng = ctx.rng('surr:station')
        for i in range(14):
            yy = -230 + rng.random() * 90
            ctx.add_person('stand', px0 + 2.5 + rng.random() * 5.0, yy, PI / 2 + (rng.random() - 0.5) * 2.0, z=0.75)
        for i in range(8):
            t = rng.random()
            ctx.add_person('walk', -292 + 30 * t, -250 + 14 * t + (rng.random() - 0.5) * 2, PI / 2 + 0.4, z=0.06)
        self.train()

    def bench(self, mb, X, Y, yaw, z=0.0):
        with mb.at(X, Y, z, rot_z=yaw):
            for sx in (-0.8, 0.8):
                mb.box_base((sx, 0, 0), (0.06, 0.45, 0.43), 'metal_dark')
                mb.box((sx, 0.2, 0.7), (0.06, 0.05, 0.55), 'metal_dark')
            for k in range(3):
                mb.box((0, -0.15 + k * 0.15, 0.44), (1.8, 0.12, 0.04), 'wood')
            for k in range(2):
                mb.box((0, 0.24, 0.62 + k * 0.17), (1.8, 0.04, 0.12), 'wood')

    def train(self):
        mb = self.B('train')
        night = self.night
        XR = self.XR
        win = 'emit:#ffe6bf:3.2' if night else 'glass_dark'
        Lc, gap, y0 = 24.2, 0.8, -235.0
        prof = [(-1.45, 0.95), (1.45, 0.95), (1.47, 3.55), (1.25, 3.95), (0.6, 4.12), (-0.6, 4.12), (-1.25, 3.95), (-1.47, 3.55)]
        for i in range(4):
            ya, yb = y0 + i * (Lc + gap), y0 + i * (Lc + gap) + Lc
            ext_y(mb, [(XR + x, z) for x, z in prof], ya, yb, 'paint:#e9e9e4')
            mb.box_base((XR, (ya + yb) / 2, 0.72), (2.7, Lc - 0.4, 0.26), 'metal_dark')
            for sx in (-1, 1):
                x = XR + sx * 1.475
                mb.box((x, (ya + yb) / 2, 1.3), (0.02, Lc - 0.3, 0.3), 'paint:#b3202a')
                mb.box((x, (ya + yb) / 2, 3.45), (0.02, Lc - 0.3, 0.08), 'paint:#b3202a')
                for door in (ya + 3.4, yb - 3.4):
                    mb.box((x + sx * 0.005, door, 2.15), (0.02, 1.4, 2.1), 'paint:#b3202a')
                    mb.box((x + sx * 0.012, door - 0.33, 2.55), (0.02, 0.5, 0.9), win)
                    mb.box((x + sx * 0.012, door + 0.33, 2.55), (0.02, 0.5, 0.9), win)
                yy = ya + 5.2
                while yy < yb - 5.0:
                    mb.box((x + sx * 0.006, yy, 2.5), (0.02, 1.7, 0.95), win)
                    yy += 2.15
            for by in (ya + 3.0, yb - 3.0):
                mb.box_base((XR, by, 0.42), (2.3, 2.8, 0.45), 'metal_dark')
                for wy in (by - 1.1, by + 1.1):
                    for sx in (-1, 1):
                        mb.tube((XR + sx * 0.62, wy, 0.85), (XR + sx * 0.84, wy, 0.85), 0.42, 'steel', segs=12, caps=True)
            for k in range(2):
                mb.box_base((XR, ya + 7 + k * 10, 4.1), (1.6, 2.4, 0.38), 'plastic:#c9c9c4')
            if i < 3:
                mb.box((XR, yb + gap / 2, 2.4), (2.0, gap + 0.1, 2.7), 'rubber')
        # driving cabs at both ends
        for yend, s in ((y0, -1), (y0 + 4 * (Lc + gap) - gap, 1)):
            mb.add([(XR - 1.3, yend + s * 0.005, 2.3), (XR + 1.3, yend + s * 0.005, 2.3), (XR + 1.2, yend + s * 0.005, 3.5), (XR - 1.2, yend + s * 0.005, 3.5)], [(0, 1, 2, 3)], 'glass_dark')
            mb.box((XR, yend + s * 0.01, 1.4), (2.9, 0.02, 0.5), 'paint:#b3202a')
            for sx in (-1, 1):
                mb.box((XR + sx * 0.95, yend + s * 0.02, 1.85), (0.3, 0.03, 0.2), 'emit:#fff4e2:20' if night and s > 0 else ('emit:#ff2010:10' if night else 'plastic:#d9dde0'))
            mb.box((XR, yend + s * 0.02, 3.75), (0.4, 0.03, 0.16), 'emit:#fff4e2:18' if night and s > 0 else 'plastic:#d9dde0')
        # pantograph up to the wire on the second car
        py = y0 + (Lc + gap) + 12.0
        mb.box_base((XR, py, 4.12), (1.2, 1.2, 0.15), 'metal_dark')
        mb.tube((XR - 0.4, py - 0.4, 4.27), (XR, py + 0.5, 4.95), 0.03, 'steel', segs=5)
        mb.tube((XR + 0.4, py - 0.4, 4.27), (XR, py + 0.5, 4.95), 0.03, 'steel', segs=5)
        mb.tube((XR, py + 0.5, 4.95), (XR, py - 0.3, 5.56), 0.03, 'steel', segs=5)
        mb.tube((XR - 0.8, py - 0.3, 5.56), (XR + 0.8, py - 0.3, 5.56), 0.03, 'metal_dark', segs=5)
        self.ctx.block_rect(XR - 1.6, y0, XR + 1.6, y0 + 4 * (Lc + gap))

    # ==================================================================================================================
    def parkings(self):
        ctx = self.ctx
        mb = self.B('parking')
        night = self.night
        rng = ctx.rng('surr:parking')
        kinds = ['hatch'] * 4 + ['estate'] * 3 + ['suv'] * 3 + ['van']
        for pid in ('parcare-mare', 'parcare-mica'):
            d = ctx.decor_id(pid)
            X0, Y0, X1, Y1 = ctx.rect_world(d)
            self.keep(X0 - 3, Y0 - 3, X1 + 3, Y1 + 3)
            rows = d.get('rows', 2)
            mb.box_base(((X0 + X1) / 2, (Y0 + Y1) / 2, 0.03), (X1 - X0, Y1 - Y0, 0.03), 'asphalt')
            mb.ribbon([(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)], 0.3, 0.03, 'matte:#a5a29a', thickness=0.13, closed=True)
            H = Y1 - Y0
            aisle = 7.0
            margin = (H - rows * 10.0 - (rows + 1) * aisle) / 2
            y = Y0 + margin + aisle
            bays = []
            for r in range(rows):
                bays.append((y, 0.0))          # a row whose cars look south (nose into the bay, towards -Y)
                bays.append((y + 5.0, PI))     # the row behind, cars look north
                y += 10.0 + aisle
            n_bay = int((X1 - X0 - 4.0) / 2.5)
            xa = X0 + 2.0
            for (yb, yaw) in bays:
                # bay lines
                for k in range(n_bay + 1):
                    mb.plane((xa + k * 2.5, yb + 2.5, 0.066), (0.12, 4.8), 'road_paint')
                mb.plane(((X0 + X1) / 2, yb + (5.0 if yaw == 0.0 else 0.0), 0.067), (X1 - X0 - 4.0, 0.12), 'road_paint')
                for k in range(n_bay):
                    if rng.random() < (0.86 if pid == 'parcare-mare' else 0.8):
                        kind = rng.choice(kinds)
                        L = CARS[kind]['L']
                        face = yaw if rng.random() < 0.75 else yaw + PI
                        cx = xa + k * 2.5 + 1.25 + (rng.random() - 0.5) * 0.25
                        cy = yb + 2.5 + (rng.random() - 0.5) * 0.3 + (0.0 if L > 4.5 else 0.3 * (1 if yaw == 0.0 else -1))
                        self.parked[kind].append((cx, cy, 0.06, face + (rng.random() - 0.5) * 0.06, 1.0))
                ctx.block_rect(X0 + 2, yb, X1 - 2, yb + 5)
            # aisle arrows
            for r in range(rows + 1):
                ya = Y0 + margin + aisle / 2 + r * (10.0 + aisle)
                for xx in range(int(X0 + 20), int(X1 - 10), 40):
                    mb.add([(xx, ya - 0.25, 0.067), (xx + 2.4, ya - 0.25, 0.067), (xx + 2.4, ya + 0.25, 0.067), (xx, ya + 0.25, 0.067)], [(0, 1, 2, 3)], 'road_paint')
                    mb.add([(xx + 2.4, ya - 0.6, 0.067), (xx + 3.4, ya, 0.067), (xx + 2.4, ya + 0.6, 0.067)], [(0, 1, 2)], 'road_paint')
            # lighting masts in the aisles
            n_m = 4 if pid == 'parcare-mare' else 2
            for k in range(n_m):
                mx = X0 + (X1 - X0) * (k + 0.5) / n_m
                my = Y0 + margin + aisle / 2 + (rows // 2) * (10.0 + aisle)
                self.mast(mb, mx, my, 14.0)
                self.pools.append((mx, my, 30.0, 'big'))
                self.real_lamp(f'{pid}{k}', mx, my, 13.6, 60000, (0.95, 0.93, 1.0), angle=150)
            # entrance, cabin, barrier, P signs
            if pid == 'parcare-mare':
                ey = Y0 + margin + aisle / 2 + (rows // 2) * (10.0 + aisle)
                self.road([(self.X39 + 3.75, ey), (X0 + 0.5, ey)], 7.0, shoulder=0.8, centre='solid')
                cab = (X0 - 4.5, ey + 6.5)
                lane = [((X0 + X1) / 2 + 60, Y0 - 0.5), ((X0 + X1) / 2 + 60, self.Yacc + 3.6)]
                self.road(lane, 6.0, shoulder=0.6, centre=None)
                self.keep(lane[0][0] - 5, lane[1][1], lane[0][0] + 5, lane[0][1])
                self.footpath = [(X1 - 4, Y0 - 1), (X1 + 2, Y0 - 20), (-305.0, 262.0), (-292.0, self.Yacc + 6.5)]
                self.B('roads').ribbon(self.footpath, 2.6, 0.035, 'gravel', thickness=0.02)
                self.keep(-316, self.Yacc, -284, Y0)
            else:
                ex, ey = (X0 + X1) / 2, Y0
                self.road([(ex, self.Yacc + 3.6), (ex, Y0 + 0.5)], 7.0, shoulder=0.8, centre='solid')
                cab = (ex + 7.0, Y0 + 4.5)
            self.cabin(mb, cab[0], cab[1])
            ctx.add_person('staff', cab[0] - 2.2, cab[1] - 1.0, PI / 2 if pid == 'parcare-mare' else 0.0)
            self.p_sign(mb, cab[0] - 3.5, cab[1] + 3.0, PI / 2 if pid == 'parcare-mare' else 0.0)
            self.p_sign(mb, X1 - 3.0, Y1 + 2.5, PI)
            self.p_sign(mb, X0 + 3.0, Y0 - 2.5, 0.0)
            # people walking away from their cars, towards the gate
            for i in range(18 if pid == 'parcare-mare' else 8):
                r = rng.choice(bays)
                ctx.add_person('walk', X0 + 5 + rng.random() * (X1 - X0 - 10), r[0] + (-2.0 if r[1] == 0.0 else 7.0) + rng.random() * 1.5 - 0.75, -PI / 2 + PI + (rng.random() - 0.5) * 0.8)
        # sign at the DN 39 entrance of the big car park
        d = ctx.decor_id('parcare-mare')
        X0, Y0, X1, Y1 = ctx.rect_world(d)
        self.sign_post(self.X39 + 6.5, (Y0 + Y1) / 2 - 14, 0.0, ['PARCARE', 'FESTIVAL'], '#1f5fbf', w=3.0)

    def mast(self, mb, X, Y, h):
        mb.box_base((X, Y, 0.0), (0.9, 0.9, 0.5), 'concrete')
        mb.cyl((X, Y, 0.5), 0.2, h - 0.5, 'steel', r_top=0.12, segs=10)
        mb.box((X, Y, h), (3.2, 0.2, 0.2), 'steel')
        head = 'emit:#f4f1ff:22' if self.night else 'plastic:#e8ecef'
        for dx in (-1.3, -0.45, 0.45, 1.3):
            for s in (-1, 1):
                mb.box((X + dx, Y + s * 0.35, h - 0.05), (0.6, 0.35, 0.3), 'metal_dark')
                mb.box((X + dx, Y + s * 0.35, h - 0.21), (0.5, 0.28, 0.02), head)

    def cabin(self, mb, X, Y):
        night = self.night
        mb.box_base((X, Y, 0.06), (2.4, 2.0, 2.45), 'paint:#e6e6e2')
        mb.box((X, Y - 1.01, 1.55), (1.9, 0.02, 1.0), 'emit:#fff0d0:3' if night else 'glass')
        mb.box((X - 1.21, Y, 1.55), (0.02, 1.4, 1.0), 'emit:#fff0d0:3' if night else 'glass')
        mb.box((X, Y, 2.6), (2.9, 2.5, 0.16), 'paint:#2b3d55')
        mb.box((X + 1.21, Y + 0.2, 1.1), (0.02, 0.85, 2.0), 'paint:#8c8f92')
        mb.box_base((X - 2.0, Y - 0.6, 0.06), (0.35, 0.35, 1.0), 'paint:#e8e8e4')
        mb.box((X - 2.0, Y - 3.0, 0.95), (0.1, 4.8, 0.1), f'{N}.barrier')
        mb.box((X - 2.0, Y - 3.0, 0.95), (0.11, 4.8, 0.02), 'paint:#c81e1e')
        self.ctx.block_box(X, Y, 2.4, 2.0)

    def p_sign(self, mb, X, Y, yaw):
        with mb.at(X, Y, 0, rot_z=yaw):
            mb.cyl((0, 0, 0), 0.05, 3.2, 'steel', segs=8)
            mb.box((0, -0.06, 2.8), (0.9, 0.04, 0.9), 'paint:#1f4fa8')
            mb.box((0, -0.04, 2.8), (0.98, 0.03, 0.98), 'paint:#f4f4f0')
        lx, ly = local_to_world(X, Y, yaw, 0, -0.09)
        self.text('P', (lx, ly, 2.5), 0.7, self.lit('#ffffff', 5), rot_z=yaw, extrude=0.01)

    # ==================================================================================================================
    def heliport(self):
        ctx = self.ctx
        mb = self.B('transit')
        night = self.night
        d = ctx.decor_id('heliport')
        X, Y = ctx.world(d)
        R = d.get('r', 4) * 5.0
        self.keep(X - R - 3, Y - R - 3, X + R + 3, Y + R + 3)
        mb.cyl((X, Y, 0.0), R * 0.72, 0.18, 'concrete', segs=48)
        mb.cyl((X, Y, 0.0), R * 0.98, 0.06, 'grass_worn', segs=48)
        for rr, wd, mat in ((R * 0.6, 0.45, 'road_paint'), (R * 0.68, 0.25, 'road_paint_yellow')):
            mb.ribbon([(X + rr * math.cos(2 * PI * k / 64), Y + rr * math.sin(2 * PI * k / 64)) for k in range(64)], wd, 0.181, mat, closed=True)
        for bx, by, sx, sy in ((-1.6, 0, 0.7, 5.2), (1.6, 0, 0.7, 5.2), (0, 0, 2.6, 0.7)):
            mb.box((X + bx, Y + by, 0.181), (sx, sy, 0.006), 'road_paint')
        light = 'emit:#43ff7a:22' if night else 'plastic:#3ea85a'
        for k in range(20):
            a = 2 * PI * k / 20
            px, py = X + R * 0.7 * math.cos(a), Y + R * 0.7 * math.sin(a)
            mb.cyl((px, py, 0.18), 0.09, 0.18, 'metal_dark', segs=8)
            mb.cyl((px, py, 0.36), 0.07, 0.08, light, segs=8)
        # perimeter fence and windsock
        pts = []
        for k in range(49):
            a = 2 * PI * k / 48
            pts.append((X + R * 1.0 * math.cos(a), Y + R * 1.0 * math.sin(a)))
        for k, (px, py) in enumerate(pts[:-1]):
            if 20 <= k <= 23:
                continue
            mb.cyl((px, py, 0), 0.035, 1.6, 'steel', segs=6)
            nx, ny = pts[k + 1]
            for z in (0.4, 1.0, 1.55):
                mb.tube((px, py, z), (nx, ny, z), 0.015, 'steel', segs=4)
        wx, wy = X + R * 0.86, Y + R * 0.45
        mb.cyl((wx, wy, 0), 0.07, 6.0, 'paint:#e8e8e4', segs=8)
        mb.torus((wx + 0.3, wy, 5.75), 0.3, 0.025, 'steel', segs=12, rsegs=4, axis='X')
        mb.tube((wx + 0.3, wy, 5.75), (wx + 2.2, wy - 0.3, 5.45), 0.3, 'stripes:#ff5a00:#f2f2ee:0.38:0', segs=12, r_end=0.13)
        mb.cyl((wx, wy, 6.0), 0.1, 0.12, 'emit:#ff2a10:24' if night else 'plastic:#c02010', segs=8)
        # the helicopter on the pad, nose to the west
        self.helicopter(mb, X, Y, -PI / 2)
        ctx.block_circle(X, Y, R * 0.8)
        ctx.add_person('staff', X + 4.5, Y - 6.0, PI * 0.9)
        ctx.add_person('security', X - R - 1.5, Y + 2.0, PI / 2)
        self.real_lamp('heli', X + R * 0.9, Y - R * 0.9, 9.0, 9000, (0.9, 0.95, 1.0), angle=90)
        mb.cyl((X + R * 0.9, Y - R * 0.9, 0), 0.12, 9.0, 'steel', segs=8)
        mb.box((X + R * 0.9, Y - R * 0.9, 9.0), (0.6, 0.5, 0.35), 'metal_dark')
        mb.box((X + R * 0.9, Y - R * 0.9, 8.82), (0.5, 0.4, 0.02), 'emit:#f4f1ff:20' if night else 'plastic:#e8ecef')

    def helicopter(self, mb, X, Y, yaw):
        with mb.at(X, Y, 0.18, rot_z=yaw):
            body = 'paint:#1e2a3a'
            mb.sphere((0, -0.4, 1.55), 1.0, body, segs=18, rings=12, scale=(1.05, 2.4, 1.0))
            mb.sphere((0, -2.1, 1.55), 0.82, 'glass_dark', segs=16, rings=10, scale=(1.0, 0.95, 0.88))
            mb.tube((0, 1.6, 1.85), (0, 6.6, 2.05), 0.32, body, segs=10, r_end=0.13)
            mb.box((0, 6.5, 2.55), (0.08, 0.7, 1.1), body)
            mb.box((0, 6.0, 2.02), (1.6, 0.35, 0.06), body)
            mb.tube((0.1, 6.6, 2.4), (0.18, 6.6, 2.4), 0.12, 'metal_dark', segs=8, caps=True)
            mb.box((0.2, 6.6, 2.4), (0.03, 0.12, 1.3), 'metal_dark')
            mb.box((0, 0.6, 2.6), (1.1, 1.8, 0.5), body)
            mb.cyl((0, -0.2, 2.8), 0.16, 0.45, 'metal_dark', segs=10)
            for k in range(4):
                a = PI / 4 + k * PI / 2
                with mb.at(0, -0.2, 3.25, rot_z=a):
                    mb.box((0, 2.8, 0), (0.32, 5.5, 0.04), 'metal_dark')
            for sx in (-1, 1):
                mb.tube((sx * 0.95, -2.3, 0.08), (sx * 0.95, 1.4, 0.08), 0.05, 'steel', segs=6)
                mb.tube((sx * 0.95, -2.3, 0.08), (sx * 0.95, -2.6, 0.25), 0.05, 'steel', segs=6)
                for yy in (-1.3, 0.5):
                    mb.tube((sx * 0.95, yy, 0.08), (sx * 0.6, yy, 0.9), 0.04, 'steel', segs=6)
            mb.box((0, -0.8, 1.6), (2.12, 1.0, 0.65), 'glass_dark')
            mb.cyl((0, 2.0, 0.85), 0.07, 0.06, 'emit:#ff2010:20' if self.night else 'plastic:#c02010', segs=8)

    def coach_station(self):
        ctx = self.ctx
        mb = self.B('transit')
        night = self.night
        rng = ctx.rng('surr:coaches')
        d = ctx.decor_id('autobuze')
        X0, Y0, X1, Y1 = ctx.rect_world(d)
        self.keep(X0 - 3, self.Yacc, X1 + 3, Y1 + 3)
        mb.box_base(((X0 + X1) / 2, (Y0 + Y1) / 2, 0.03), (X1 - X0, Y1 - Y0, 0.03), 'asphalt')
        mb.ribbon([(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)], 0.3, 0.03, 'matte:#a5a29a', thickness=0.13, closed=True)
        self.road([((X0 + X1) / 2 - 8, self.Yacc + 3.6), ((X0 + X1) / 2 - 8, Y0 + 0.5)], 7.0, shoulder=0.6, centre=None)
        self.road([((X0 + X1) / 2 + 12, self.Yacc + 3.6), ((X0 + X1) / 2 + 12, Y0 + 0.5)], 7.0, shoulder=0.6, centre=None)
        # sawtooth bays along the north edge, coaches nose to the north-west
        liveries = ['paint:#1f4fa8', 'paint:#b3202a', 'paint:#2f7a4a', 'paint:#e0a020', 'paint:#5a2f8a', 'paint:#1a1a1a', 'paint:#0f7f8a']
        yaw = PI + 0.5
        for k in range(7):
            cx = X0 + 6.5 + k * 6.3
            cy = Y1 - 9.0
            fx, fy = front_dir(yaw)
            mx, my = cx + 3.15, cy
            a, b = (mx - fx * 6.6, my - fy * 6.6), (mx + fx * 6.6, my + fy * 6.6)
            mb.ribbon([a, b], 0.15, 0.066, 'road_paint')
            coach(mb, cx, cy, yaw, liveries[k], lit=rng.random() < 0.5, lights=False, night=night)
            ctx.block_box(cx, cy, 2.6, 12.0, yaw)
            if k in (1, 4):
                dx, dy = local_to_world(cx, cy, yaw, -1.9, -4.9)
                ctx.queue(dx, dy, yaw + PI / 2, 6, seed=f'coach{k}')
        # the shelter on the south side with benches and a sign
        sx0, sx1, sy = X0 + 6.0, X1 - 6.0, Y0 + 4.5
        for xx in range(int(sx0), int(sx1) + 1, 5):
            mb.cyl((xx, sy + 1.0, 0.06), 0.08, 2.9, 'steel', segs=8)
        mb.box(((sx0 + sx1) / 2, sy, 3.0), (sx1 - sx0 + 1.0, 3.2, 0.15), 'metal')
        mb.box(((sx0 + sx1) / 2, sy + 1.55, 1.6), (sx1 - sx0, 0.04, 2.6), 'glass')
        mb.box(((sx0 + sx1) / 2, sy, 2.9), (sx1 - sx0 - 1.0, 0.15, 0.04), 'emit:#eef2ff:8' if night else 'plastic:#f0f0f0')
        for xx in range(int(sx0) + 2, int(sx1) - 1, 5):
            self.bench(mb, xx + 0.5, sy + 0.6, PI)
        mb.box_base((sx1 + 2.0, sy, 0.06), (0.25, 0.25, 4.5), 'steel')
        mb.box((sx1 + 2.0, sy - 0.15, 4.0), (3.4, 0.1, 0.9), 'paint:#1d3f8a')
        self.text('AUTOCARE', (sx1 + 2.0, sy - 0.22, 3.72), 0.55, self.lit('#ffffff', 6), rot_z=0.0, extrude=0.01)
        mb.box((sx0 - 1.5, sy, 1.4), (0.12, 1.4, 2.2), 'emit:#ffb020:5' if night else 'screen_off')
        ctx.block_rect(sx0, sy - 0.5, sx1, sy + 1.6)
        ctx.crowd_area((sx0 + sx1) / 2, sy + 7.0, PI, sx1 - sx0 - 2, 4.0, 22, kind='stand', seed='surr:coachstand', ignore_blocks=True)
        self.real_lamp('coach1', (sx0 + sx1) / 2 - 8, sy, 2.8, 3000, (1.0, 0.95, 0.9), kind='point')
        self.real_lamp('coach2', (sx0 + sx1) / 2 + 8, sy, 2.8, 3000, (1.0, 0.95, 0.9), kind='point')
        self.lamp_post(X1 + 2.0, Y1 - 12, -PI / 2, h=8.0, arm=1.4, warm=False, pool=12.0)
        self.lamp_post(X0 - 2.0, Y1 - 12, PI / 2, h=8.0, arm=1.4, warm=False, pool=12.0)

    def dropoff(self):
        ctx = self.ctx
        mb = self.B('transit')
        night = self.night
        d = ctx.decor_id('drop-off')
        X0, Y0, X1, Y1 = ctx.rect_world(d)
        Ya = self.Yacc + 6.0
        self.keep(X0 - 3, self.Yacc, X1 + 3, Y1 + 3)
        mb.box_base(((X0 + X1) / 2, (Ya + Y1) / 2, 0.03), (X1 - X0, Y1 - Ya, 0.035), 'asphalt')
        mb.box_base(((X0 + X1) / 2, Y1 - 3.0, 0.03), (X1 - X0 - 4, 2.4, 0.12), 'concrete')
        for k in range(7):
            mb.plane((X0 + 3 + k * 4.0, Y1 - 6.8, 0.071), (0.12, 5.0), 'road_paint')
        mb.plane(((X0 + X1) / 2, Ya + 1.6, 0.071), (X1 - X0 - 2, 0.15), 'road_paint')
        self.text('DROP-OFF', ((X0 + X1) / 2, Ya + 4.0, 0.075), 1.3, 'road_paint', upright=False, extrude=0.0)
        # shelter sign
        mb.cyl((X0 + 2.0, Y1 - 3.0, 0.15), 0.06, 3.2, 'steel', segs=8)
        mb.cyl((X1 - 2.0, Y1 - 3.0, 0.15), 0.06, 3.2, 'steel', segs=8)
        mb.box(((X0 + X1) / 2, Y1 - 3.0, 3.4), (X1 - X0 - 3, 2.2, 0.12), 'metal')
        mb.box(((X0 + X1) / 2, Y1 - 4.12, 3.15), (6.0, 0.08, 0.5), 'paint:#f2c230')
        self.text('TAXI  DROP-OFF', ((X0 + X1) / 2, Y1 - 4.18, 2.98), 0.34, 'paint:#141414', rot_z=0.0, extrude=0.01)
        rng = ctx.rng('surr:dropoff')
        taxis = [('hatch', 'paint:#f2c230', True), ('estate', 'paint:#f2c230', True), ('suv', 'paint:#111214', False), ('estate', 'paint:#e8e8e8', False), ('hatch', 'paint:#f2c230', True)]
        for k, (kind, paint, tx) in enumerate(taxis):
            cx = X0 + 5 + k * 4.0
            with mb.at(cx, Y1 - 6.8, 0.065, rot_z=PI + (rng.random() - 0.5) * 0.05):
                car(mb, kind, paint, lights=(night and k == 2), night=night, taxi=tx)
            ctx.block_box(cx, Y1 - 6.8, 1.9, 4.6)
        for i in range(10):
            ctx.add_person('stand' if i % 3 else 'walk', X0 + 2 + rng.random() * (X1 - X0 - 4), Y1 - 2.0 - rng.random() * 1.5, PI + (rng.random() - 0.5) * 1.5, z=0.15)
        self.lamp_post(X1 + 1.5, Y1 - 3.0, -PI / 2, h=7.0, arm=1.2, warm=False, pool=10.0, light=5000)

    # ==================================================================================================================
    def camping(self):
        ctx = self.ctx
        night = self.night
        mb = self.B('camping')
        rng = ctx.rng('surr:camping')
        d = ctx.decor_id('camping')
        X0, Y0, X1, Y1 = ctx.rect_world(d)
        rows = d.get('rows', 6)
        self.keep(X0 - 2, Y0 - 2, X1 + 2, Y1 + 2)
        self.camp_rect = (X0, Y0, X1, Y1)
        band = (Y1 - Y0) / rows
        tents_dome, tents_tunnel, chairs = [], [], []
        # the service area at the west end: reception, caravans; the sanitary blocks in the middle
        excl = [(X0, Y0, X0 + 34, Y1), (-120.0, Y0, -112.0, Y1), (-112.0, Y0 + band * 2 + 3, -88.0, Y0 + band * 4 - 3), (-38.0, Y0 + band * 2 + 3, -20.0, Y0 + band * 4 - 3)]

        def free(x, y):
            return not any(a <= x <= c and b <= y <= e for a, b, c, e in excl)

        bulb_w = 'bulb_warm'
        bulbs = ['bulb_warm', 'bulb_warm', 'emit:#ff7ab8:28', 'bulb_warm', 'emit:#8fd8ff:28', 'bulb_warm', 'emit:#ffd040:28']
        pole_tops = []
        for r in range(rows):
            yc = Y0 + band * (r + 0.5)
            path = [(X0 + 14.0, yc), (X1 - 1.0, yc)]
            mb.ribbon(path, 3.6, 0.03, 'grass_worn')
            for s in (-1, 1):
                x = X0 + 36.0
                while x < X1 - 3.0:
                    w = rng.uniform(3.0, 4.6)
                    x += w
                    if rng.random() < 0.12:
                        continue
                    kind = 'tunnel' if rng.random() < 0.24 else 'dome'
                    dep = 4.2 if kind == 'tunnel' else 2.4
                    ty = yc + s * (2.1 + dep / 2 + rng.random() * 1.2)
                    if not free(x, ty):
                        continue
                    yaw = (PI if s < 0 else 0.0) + (rng.random() - 0.5) * 0.35
                    sc = rng.uniform(0.9, 1.15)
                    (tents_tunnel if kind == 'tunnel' else tents_dome).append((x, ty, 0.0, yaw, sc))
                    ctx.block_circle(x, ty, 1.3 if kind == 'dome' else 2.0)
                    # a few camp chairs in front, some with people
                    if rng.random() < 0.2:
                        fx, fy = front_dir(yaw)
                        gx, gy = x + fx * (dep / 2 + 1.3), ty + fy * (dep / 2 + 1.3)
                        n = rng.choice((2, 2, 3))
                        for k in range(n):
                            a = yaw + PI + (k - (n - 1) / 2) * 1.0
                            cx, cy = gx + math.sin(a) * 0.9, gy - math.cos(a) * 0.9
                            cyaw = math.atan2(gx - cx, -(gy - cy))
                            chairs.append((cx, cy, 0.0, cyaw, 1.0))
                            if rng.random() < 0.65:
                                ctx.add_person('sit', cx, cy, cyaw, z=0.4)
                        if rng.random() < 0.5:
                            ctx.add_person('stand', gx + fx * 0.8, gy + fy * 0.8, yaw + PI)
                        mb.box_base((gx, gy, 0.0), (0.5, 0.4, 0.38), 'plastic:#2a6fb3' if rng.random() < 0.5 else 'plastic:#c23b3b')
                        mb.cyl((gx, gy, 0.38), 0.07, 0.2, 'plastic:#e8e8e0', segs=8)
                        if night:
                            mb.sphere((gx, gy, 0.66), 0.06, 'bulb_warm', segs=8, rings=5)
            # fairy lights along the path, on poles on its north edge
            xs = list(range(int(X0 + 36), int(X1 - 2), 12))
            prev = None
            for xp in xs:
                top = (xp, yc + 1.85, 3.1)
                mb.cyl((xp, yc + 1.85, 0.0), 0.05, 3.15, 'wood', segs=6)
                pole_tops.append(top)
                if prev is not None:
                    pts = sag(prev, top, 0.55, 12)
                    mb.polyline(pts, 0.008, 'rubber', segs=3)
                    for k in range(1, 15):
                        t = k / 15
                        p = (prev[0] + (top[0] - prev[0]) * t, prev[1], prev[2] - 0.55 * 4 * t * (1 - t) - 0.06)
                        mb.sphere(p, 0.045, bulbs[(k + r) % len(bulbs)] if night else 'plastic:#f4efe0', segs=6, rings=4)
                prev = top
            for i in range(6):
                xx = X0 + 40 + rng.random() * (X1 - X0 - 44)
                ctx.add_person('walk', xx, yc + (rng.random() - 0.5) * 2.0, (PI / 2 if rng.random() < 0.6 else -PI / 2) + (rng.random() - 0.5) * 0.4)
        # trees between the back-to-back rows
        for r in range(1, rows):
            yb = Y0 + band * r
            x = X0 + 40 + rng.random() * 10
            while x < X1 - 5:
                self.trees.append((x, yb + (rng.random() - 0.5) * 1.5, rng.choice(('plane', 'round', 'round', 'poplar'))))
                x += rng.uniform(16, 32)
        self.tent_lists = (tents_dome, tents_tunnel, chairs)
        # central N-S path
        mb.ribbon([(-116.0, Y0 + 1.0), (-116.0, Y1 - 1.0)], 3.4, 0.031, 'grass_worn')
        # sanitary blocks (showers + toilets)
        for bx in (-100.0, -29.0):
            by = Y0 + band * 3
            self.sanitary(mb, bx, by)
        # reception at the south-west corner, with the barrier and the big sign
        self.reception(mb, X0 + 8.0, Y0 + 7.0)
        # caravans and camper vans in the west area
        cv = [(X0 + 14.0, Y0 + 35.0, 'caravan', 0.1), (X0 + 25.0, Y0 + 35.0, 'caravan', -0.08), (X0 + 14.0, Y0 + 52.0, 'camper', PI + 0.05),
              (X0 + 25.0, Y0 + 52.0, 'caravan', PI), (X0 + 14.0, Y0 + 70.0, 'camper', 0.0), (X0 + 25.0, Y0 + 70.0, 'camper', 0.15), (X0 + 18.0, Y0 + 88.0, 'caravan', PI - 0.1)]
        for k, (cx, cy, kind, yaw) in enumerate(cv):
            if kind == 'caravan':
                self.caravan(mb, cx, cy, yaw, ['paint:#f2f2ee', 'paint:#e8e2d2', 'paint:#f2f2ee'][k % 3])
            else:
                with mb.at(cx, cy, 0.0, rot_z=yaw):
                    self.camper(mb)
            ctx.block_box(cx, cy, 2.6, 7.5, yaw)
            fx, fy = front_dir(yaw + PI / 2)
            for j in range(2):
                ctx.add_person('sit', cx + fx * 2.8 + j * 0.8, cy + fy * 2.8 + (j - 0.5) * 1.2, yaw + PI / 2 + PI, z=0.4)
                chairs.append((cx + fx * 2.8 + j * 0.8, cy + fy * 2.8 + (j - 0.5) * 1.2, 0.0, yaw + PI / 2 + PI, 1.0))
        # real lamps over the camp (warm), and pools under some pole tops
        for k, (lx, ly) in enumerate(((X0 + 70, Y0 + band * 1.5), (X0 + 140, Y0 + band * 2.5), (X1 - 30, Y0 + band * 3.5), (X0 + 110, Y0 + band * 4.5))):
            mb.cyl((lx, ly + 2.5, 0), 0.08, 5.0, 'wood', segs=6)
            mb.sphere((lx, ly + 2.5, 5.05), 0.18, 'bulb_warm' if night else 'plastic:#f4efe0', segs=10, rings=6)
            self.real_lamp(f'camp{k}', lx, ly + 2.5, 4.8, 4500, (1.0, 0.7, 0.4), kind='point')
        for (px, py, pz) in pole_tops[::2]:
            self.pools.append((px, py - 1.8, 4.5, 'faint'))
        # the footpath from the camping to the north-west entrance
        fp = [(X0 + 3.0, Y0 + 2.0), (X0 - 22.0, Y0 - 14.0), (-252.0, 246.0), (-255.0, 236.0)]
        self.B('roads').ribbon(fp, 3.0, 0.036, 'gravel', thickness=0.015)
        for p in walk_path(fp, 7.0, 2.0):
            ctx.add_person('walk', p[0] + (rng.random() - 0.5) * 1.6, p[1] + (rng.random() - 0.5) * 1.6, p[2] + PI / 2 + (rng.random() - 0.5) * 0.4, z=0.05)
        self.keep(X0 - 40, 236, X0 + 4, Y0 + 4)

    def sanitary(self, mb, X, Y):
        night = self.night
        mb.box_base((X, Y, 0.0), (12.4, 3.2, 0.3), 'concrete')
        mb.box_base((X, Y, 0.3), (12.19, 2.44, 2.59), 'container:#e8e4da:0')
        mb.box((X, Y, 2.95), (12.6, 3.4, 0.08), 'metal')
        for k in range(6):
            for s in (-1, 1):
                dx = X - 5.0 + k * 2.0
                mb.box((dx, Y + s * 1.23, 1.4), (0.85, 0.03, 1.95), 'paint:#5d7f9e' if k < 3 else 'paint:#9e5d6e')
                mb.box((dx, Y + s * 1.25, 2.6), (0.6, 0.02, 0.1), 'emit:#eef2ff:10' if night else 'plastic:#f0f0f0')
        for s in (-1, 1):
            mb.box((X - 3.0, Y + s * 1.27, 3.25), (2.2, 0.06, 0.55), 'paint:#2b6fb3')
            mb.box((X + 3.0, Y + s * 1.27, 3.25), (2.2, 0.06, 0.55), 'paint:#2b6fb3')
            for xx, t in ((X - 3.0, 'DUȘURI'), (X + 3.0, 'WC')):
                self.text(t, (xx, Y + s * 1.31, 3.08), 0.36, self.lit('#ffffff', 6), rot_z=0.0 if s < 0 else PI, extrude=0.01)
        for k in range(3):
            mb.box_base((X + 7.4, Y - 1.0 + k * 0.9, 0.0), (0.7, 0.7, 1.0), 'plastic:#3f8f4f')
        self.ctx.block_box(X, Y, 12.6, 3.4)
        self.real_lamp(f'wc{int(X)}', X, Y - 3.0, 3.2, 2000, (0.95, 0.97, 1.0), kind='point')

    def reception(self, mb, X, Y):
        night = self.night
        with mb.at(X, Y, 0, rot_z=0.0):
            mb.box_base((0, 0, 0), (6.4, 4.4, 0.3), 'deck')
            mb.box_base((0, 0.4, 0.3), (6.0, 3.4, 2.6), 'wood')
            mb.box((0, -1.32, 1.6), (2.4, 0.04, 1.0), 'emit:#ffd9a0:3' if night else 'glass')
            mb.box((2.0, -1.32, 1.35), (1.0, 0.05, 2.1), 'wood_dark')
            mb.prism([(-3.4, -2.4), (3.4, -2.4), (3.4, 2.6), (-3.4, 2.6)], 2.95, 3.1, 'wood_dark')
            for sx in (-3.0, 3.0):
                mb.cyl((sx, -2.1, 0.3), 0.08, 2.65, 'wood', segs=8)
            mb.box((0, -2.2, 3.5), (4.6, 0.1, 0.75), 'wood_dark')
        self.text('RECEPȚIE', (X, Y - 2.29, 3.25), 0.48, self.lit('#ffe2b0', 6), rot_z=0.0, extrude=0.01)
        # camping arch over the entrance path
        ax, ay = X - 6.0, Y - 8.0
        for sx in (-3.0, 3.0):
            mb.box_base((ax + sx, ay, 0), (0.3, 0.3, 4.4), 'wood_dark')
        mb.box((ax, ay, 4.6), (7.2, 0.3, 0.9), 'wood')
        self.text('CAMPING', (ax, ay - 0.17, 4.33), 0.62, self.lit('#ffe2b0', 7), rot_z=0.0, extrude=0.01)
        self.ctx.block_box(X, Y, 6.4, 4.4)
        self.ctx.add_person('staff', X - 1.0, Y - 2.0, 0.0, z=0.3)
        self.real_lamp('reception', X, Y - 3.5, 3.0, 2500, (1.0, 0.75, 0.5), kind='point')

    def caravan(self, mb, X, Y, yaw, paint):
        night = self.night
        lit = 'emit:#ffd9a0:3' if night else 'glass_dark'
        with mb.at(X, Y, 0, rot_z=yaw):
            ext_x(mb, [(-3.0, 0.45), (3.0, 0.45), (3.1, 0.7), (3.05, 2.4), (2.8, 2.62), (-2.6, 2.62), (-3.0, 2.3), (-3.1, 0.7)], -1.15, 1.15, paint)
            mb.box((0, 0, 1.0), (2.33, 6.1, 0.12), 'paint:#8a1e1e')
            for sx in (-1, 1):
                mb.box((sx * 1.16, -1.5, 1.75), (0.03, 1.4, 0.6), lit)
                mb.box((sx * 1.16, 1.4, 1.75), (0.03, 1.2, 0.6), lit)
                mb.tube((sx * 0.9, 0.2, 0.33), (sx * 1.2, 0.2, 0.33), 0.33, 'rubber', segs=12, caps=True)
            mb.add([(-0.9, -3.08, 1.55), (0.9, -3.08, 1.55), (0.85, -3.02, 2.2), (-0.85, -3.02, 2.2)], [(0, 1, 2, 3)], lit)
            mb.tube((0, -3.0, 0.5), (0, -4.2, 0.45), 0.05, 'metal_dark', segs=6)
            mb.cyl((0, -4.1, 0.0), 0.05, 0.45, 'metal_dark', segs=6)
            mb.box((1.18, 0.9, 1.35), (0.03, 0.7, 1.9), 'paint:#d8d8d4')
            # awning on the door side (+X)
            mb.add([(1.2, -1.2, 2.45), (1.2, 2.4, 2.45), (3.5, 2.4, 2.15), (3.5, -1.2, 2.15)], [(0, 1, 2, 3)], 'stripes:#2e86ab:#f4efe6:0.35:90')
            for yy in (-1.2, 2.4):
                mb.tube((3.5, yy, 0.0), (3.5, yy, 2.15), 0.025, 'steel', segs=5)
        if night:
            lx, ly = local_to_world(X, Y, yaw, 2.4, 0.6)
            mb.sphere((lx, ly, 2.1), 0.06, 'bulb_warm', segs=8, rings=5)

    def camper(self, mb):
        night = self.night
        lit = 'emit:#ffd9a0:3' if night else 'glass_dark'
        ext_x(mb, [(-3.4, 0.45), (3.5, 0.45), (3.55, 0.7), (3.5, 2.95), (-1.8, 2.95), (-2.0, 2.6), (-2.7, 1.9), (-3.45, 1.2), (-3.55, 0.7)], -1.15, 1.15, 'paint:#f4f4f0')
        ext_x(mb, [(-2.0, 2.6), (-1.8, 2.95), (-1.2, 3.3), (-2.4, 3.1)], -1.1, 1.1, 'paint:#f4f4f0')
        mb.add([(-1.0, -2.72, 1.92), (1.0, -2.72, 1.92), (1.0, -1.97, 2.62), (-1.0, -1.97, 2.62)], [(0, 1, 2, 3)], 'glass_dark')
        for sx in (-1, 1):
            mb.box((sx * 1.16, -2.2, 2.05), (0.03, 0.8, 0.6), 'glass_dark')
            mb.box((sx * 1.16, 0.6, 2.0), (0.03, 1.4, 0.55), lit)
            mb.box((sx * 1.16, 2.6, 2.0), (0.03, 0.8, 0.5), lit)
            mb.box((sx * 1.16, 0.0, 1.0), (0.03, 7.0, 0.1), 'paint:#3a5f8a')
            for yy in (-2.3, 2.2):
                mb.tube((sx * 0.85, yy, 0.36), (sx * 1.17, yy, 0.36), 0.36, 'rubber', segs=12, caps=True)
        for sx in (-1, 1):
            mb.box((sx * 0.8, -3.55, 0.85), (0.3, 0.04, 0.14), 'plastic:#d9dde0')
            mb.box((sx * 0.95, 3.52, 1.1), (0.14, 0.04, 0.5), 'plastic:#7a0d0b')

    # ==================================================================================================================
    def streets(self):
        """Str. Henri Coandă (with the town around it) and Str. Emil Costinescu."""
        ctx = self.ctx
        rng = ctx.rng('surr:streets')
        # Henri Coanda: carriageway 7 m, parking lane on the south side, pavements
        d = ctx.decor_id('henri-coanda')
        Yh = to_world(0, d['path'][0][1])[1]
        self.Yh = Yh
        xa, xb = 0.0, 242.0
        self.road([(xa, Yh), (xb, Yh)], 7.0, shoulder=0, centre='dash')
        self.B('roads').ribbon([(xa, Yh - 4.65), (xb, Yh - 4.65)], 2.3, 0.03, 'asphalt', thickness=0.035)
        self.pavement([(xa, Yh + 4.75), (xb, Yh + 4.75)], 2.5)
        for a, b in ((xa, 27.0), (33.0, 108.0), (114.0, 183.0), (189.0, xb)):
            self.pavement([(a, Yh - 6.9), (b, Yh - 6.9)], 2.2)
        for k in range(int((xb - xa) / 6)):
            self.B('roads').plane((xa + 3 + k * 6.0, Yh - 5.75, 0.069), (0.12, 0.6), 'road_paint')
        for zx in (111.0, 190.0):
            for k in range(7):
                self.B('roads').plane((zx - 2.4 + k * 0.8, Yh, 0.0745), (0.45, 6.6), 'road_paint')
        self.keep(xa - 2, Yh - 9, xb + 2, Yh + 7)
        sp_x = 34.0
        self.street_plate(sp_x, Yh + 6.4, 0.0, 'Str. Henri Coandă')
        self.street_plate(160.0, Yh - 8.4, PI, 'Str. Henri Coandă')
        for i, X in enumerate(range(6, 240, 24)):
            self.lamp_post(X, Yh + 5.6, 0.0, h=7.5, arm=1.4, warm=True, pool=10.0, light=7000 if i % 2 == 0 else 0)
        for i, X in enumerate(range(18, 240, 24)):
            self.lamp_post(X, Yh - 7.35, PI, h=7.5, arm=1.4, warm=True, pool=10.0)
        # parked cars along the south kerb
        for k in range(int((xb - xa) / 6)):
            if rng.random() < 0.62:
                kind = rng.choice(['hatch', 'hatch', 'estate', 'suv', 'van'])
                self.parked[kind].append((xa + 3 + k * 6.0 + (rng.random() - 0.5) * 0.6, Yh - 4.6, 0.065, PI / 2 if rng.random() < 0.7 else -PI / 2, 1.0))
                ctx.block_box(xa + 3 + k * 6.0, Yh - 4.6, 4.6, 1.9)
        # walkers on both pavements, most of them heading east to the south-east entrance
        for i in range(34):
            X = 5 + rng.random() * 232
            side = rng.random() < 0.6
            yy = Yh + 4.75 if side else Yh - 6.9
            ctx.add_person('walk', X, yy + (rng.random() - 0.5) * 1.2, (PI / 2 if rng.random() < 0.8 else -PI / 2) + (rng.random() - 0.5) * 0.3, z=0.15)
        self.town()
        self.emil_costinescu()

    def street_plate(self, X, Y, yaw, name):
        mb = self.B('roads')
        with mb.at(X, Y, 0, rot_z=yaw):
            mb.cyl((0, 0, 0.15), 0.04, 2.8, 'steel', segs=8)
            mb.box((0, -0.05, 2.75), (2.3, 0.03, 0.4), 'paint:#1d3f8a')
            mb.box((0, -0.035, 2.75), (2.38, 0.02, 0.48), 'paint:#f4f4f0')
        lx, ly = local_to_world(X, Y, yaw, 0, -0.075)
        self.text(name, (lx, ly, 2.65), 0.2, self.lit('#ffffff', 3), rot_z=yaw, extrude=0.005)

    def emil_costinescu(self):
        ctx = self.ctx
        d = ctx.decor_id('emil-costinescu')
        pts = ctx.path_world(d)
        Xc = 243.0
        ya, yb = pts[0][1], pts[1][1]
        self.road([(Xc, ya), (Xc, yb)], 5.5, shoulder=0, centre='dash')
        self.pavement([(Xc + 4.0, ya), (Xc + 4.0, yb)], 2.4)
        self.street_plate(Xc + 5.4, ya - 3.0, -PI / 2, 'Str. Emil Costinescu')
        for i, Y in enumerate((ya - 8.0, ya - 26.0, yb + 28.0, yb + 8.0)):
            self.lamp_post(Xc + 4.7, Y, -PI / 2, h=7.0, arm=1.4, warm=True, pool=9.0, light=6000 if i in (1, 2) else 0)
        for Y, kind in ((ya - 85.0, 'van'), (ya - 91.5, 'hatch'), (ya - 4.0, 'estate')):
            self.parked[kind].append((Xc - 1.4, Y, 0.07, PI, 1.0))
            ctx.block_box(Xc - 1.4, Y, 1.9, 4.8)
        for i in range(8):
            r = ctx.rng('surr:emil').random
            ctx.add_person('walk', Xc + 4.0 + (r() - 0.5), ya - 5 - i * 13.0, PI + (0.0 if i % 3 else PI), z=0.15)

    # -- the town -------------------------------------------------------------------------------------------------------
    def town(self):
        ctx = self.ctx
        rng = ctx.rng('surr:town')
        Yh = self.Yh
        # back streets (E-W) and cross streets (N-S)
        Y2, Y3 = Yh - 71.0, Yh - 140.0
        cross = (30.0, 111.0, 186.0)
        spans_x = [(0.0, 26.1), (33.9, 107.1), (114.9, 182.1), (189.9, 242.0)]
        for Ys in (Y2, Y3):
            self.road([(0.0, Ys), (242.0, Ys)], 6.5, shoulder=0, centre=None, top=0.064)
            for a, b in spans_x:
                self.pavement([(a, Ys + 4.15), (b, Ys + 4.15)], 1.8)
                self.pavement([(a, Ys - 4.15), (b, Ys - 4.15)], 1.8)
        for Xs in cross:
            self.road([(Xs, Yh - 3.5), (Xs, Y3 - 3.25)], 6.0, shoulder=0, centre=None, edges=False, top=0.058)
            for ya_, yb_ in ((Yh - 8.0, Y2 + 5.05), (Y2 - 5.05, Y3 + 5.05)):
                self.pavement([(Xs - 3.9, ya_), (Xs - 3.9, yb_)], 1.8)
                self.pavement([(Xs + 3.9, ya_), (Xs + 3.9, yb_)], 1.8)
        self.keep(-2, Y3 - 8, 244, Yh)
        for i, X in enumerate(range(12, 240, 30)):
            self.lamp_post(X, Y2 + 5.2, 0.0, h=7.0, arm=1.2, warm=True, pool=9.0, light=6000 if i in (2, 5) else 0)
            self.lamp_post(X + 15, Y3 + 5.2, 0.0, h=7.0, arm=1.2, warm=True, pool=9.0, light=6000 if i == 4 else 0)
        for Xs in (30.0, 111.0, 186.0):
            for Y in (Yh - 30.0, Yh - 104.0):
                self.lamp_post(Xs + 4.7, Y, -PI / 2, h=7.0, arm=1.2, warm=True, pool=9.0)
        self.street_plate(26.0, Y2 + 6.0, 0.0, 'Str. Plajei')
        # building frontages: (x0, x1, front line Y, facing +1 north / -1 south, main street?)
        cols = [(3.0, 24.0), (36.0, 105.0), (117.0, 180.0), (192.0, 240.0)]
        fronts = []
        for c0, c1 in cols:
            fronts.append((c0, c1, Yh - 8.0, 1, True))
            fronts.append((c0, c1, Y2 + 6.0, -1, False))
            fronts.append((c0, c1, Y2 - 6.0, 1, False))
            fronts.append((c0, c1, Y3 + 6.0, -1, False))
        for c0, c1 in cols[1:3]:
            fronts.append((c0, c1, Y3 - 6.0, 1, False))
        signs = {'shop': ['MAGAZIN', 'FARMACIE', 'RESTAURANT', 'MAGAZIN', 'CAFENEA', 'BRUTĂRIE', 'SUVENIRURI'], 'n': 0}
        count = 0
        for (c0, c1, yf, sgn, main) in fronts:
            x = c0 + rng.choice((0.0, 0.0, 3.0))
            while x <= c1 - 9.0:
                room = c1 - x
                r = rng.random()
                if main:
                    typ = 'shop' if r < 0.38 else ('hotel' if r < 0.6 else ('pensiune' if r < 0.85 else 'villa'))
                else:
                    typ = 'villa' if r < 0.5 else ('pensiune' if r < 0.8 else ('hotel' if r < 0.9 else 'shop'))
                if c0 >= 192.0 and typ == 'villa' and rng.random() < 0.5:
                    typ = 'hotel'
                if typ == 'hotel':
                    w = rng.choice((18.0, 21.0, 24.0))
                elif typ == 'pensiune':
                    w = rng.choice((12.0, 15.0))
                else:
                    w = rng.choice((9.0, 12.0))
                if w > room:
                    w = 9.0
                    typ = 'villa' if typ in ('hotel', 'pensiune') else typ
                self.building(x, x + w, yf, sgn, typ, rng, signs)
                count += 1
                x += w + rng.choice((3.0, 3.0, 6.0))
        self.n_buildings = count
        # trees in the gardens, avoiding the buildings
        tries = 0
        n = 0
        while n < 90 and tries < 2000:
            tries += 1
            X = rng.uniform(2.0, 240.0)
            Y = rng.uniform(Y3 - 40.0, Yh - 10.0)
            if any(a - 3.0 < X < c + 3.0 and b - 3.0 < Y < e + 3.0 for a, b, c, e in self.buildings):
                continue
            if any(abs(Y - ys) < 6.5 for ys in (Y2, Y3)) or any(abs(X - xs) < 6.0 for xs in (30.0, 111.0, 186.0)):
                continue
            self.trees.append((X, Y, rng.choice(('round', 'round', 'plane', 'pine', 'poplar'))))
            n += 1

    def building(self, x0, x1, yf, sgn, typ, rng, signs):
        """One building on the lot x0..x1, its front wall on the line yf (facing north when sgn = 1)."""
        ctx = self.ctx
        night = self.night
        mb = self.B('town')
        w = x1 - x0
        if typ == 'hotel':
            floors, depth, setback = rng.choice((4, 5, 5, 6)), rng.choice((12.0, 15.0)), 0.0
        elif typ == 'pensiune':
            floors, depth, setback = 3, 12.0, rng.choice((0.0, 3.0))
        elif typ == 'shop':
            floors, depth, setback = rng.choice((1, 1, 2)), 9.0, 0.0
        else:
            floors, depth, setback = 2, rng.choice((9.0, 12.0)), rng.choice((3.0, 6.0))
        fy = yf - sgn * setback                    # the front wall
        by = fy - sgn * depth                      # the back wall
        Y0, Y1 = min(fy, by), max(fy, by)
        H = floors * 3.0
        wall = rng.choice(list(WALLS))
        mb.box_base(((x0 + x1) / 2, (Y0 + Y1) / 2, 0.0), (w, depth, H), f'{N}.fac_{wall}')
        mb.box_base(((x0 + x1) / 2, (Y0 + Y1) / 2, 0.0), (w + 0.12, depth + 0.12, 0.55), 'matte:#7f7a70')
        self.buildings.append((x0, Y0, x1, Y1))
        ctx.block_rect(x0, Y0, x1, Y1)
        rot = PI if sgn > 0 else 0.0               # text facing the street
        out = sgn                                   # outward direction of the front (in Y)
        xc = (x0 + x1) / 2
        door_x = x0 + 1.5 + 3.0 * rng.randrange(max(1, int(w / 3.0)))
        if typ in ('villa', 'pensiune'):
            mb.box((door_x, fy + out * 0.05, 1.1), (1.1, 0.1, 2.2), 'wood_dark')
            mb.box_base((door_x, fy + out * 0.7, 0.0), (1.8, 1.4, 0.3), 'concrete')
            hip_roof(mb, x0, Y0, x1, Y1, H, min(w, depth) * 0.32, f'{N}.' + rng.choice(('tiles', 'tiles', 'tiles_brown', 'tiles_grey')))
            ch_x = x0 + w * rng.uniform(0.25, 0.75)
            mb.box_base((ch_x, (Y0 + Y1) / 2 + 1.0, H + 0.5), (0.6, 0.6, min(w, depth) * 0.32 + 0.5), 'matte:#a59c8e')
        elif typ == 'hotel':
            mb.box_base((xc, (Y0 + Y1) / 2, H), (w, depth, 0.9), f'matte:{WALLS[wall]}')
            mb.box_base((xc, (Y0 + Y1) / 2, H + 0.9), (w + 0.1, depth + 0.1, 0.08), 'matte:#8f8a80')
            mb.box_base((xc, (Y0 + Y1) / 2, H + 0.05), (w - 0.6, depth - 0.6, 0.1), 'gravel')
            for k in range(rng.randrange(2, 5)):
                mb.box_base((x0 + 2.0 + rng.random() * (w - 4), Y0 + 2.0 + rng.random() * (depth - 4), H + 0.1), (1.1, 0.8, 0.9), 'plastic:#d8d8d4')
            mb.cyl((x0 + 2.5, Y0 + 2.5, H + 0.1), 0.7, 1.6, 'plastic:#3a6fb0', segs=12)
            # lobby glazing and canopy
            mb.box((xc, fy + out * 0.06, 1.5), (min(9.0, w - 3.0), 0.1, 2.6), f'{N}.shop_warm')
            mb.box((xc, fy + out * 1.4, 2.95), (min(10.0, w - 2.0), 2.8, 0.2), 'metal_dark')
            mb.box((xc, fy + out * 2.79, 2.95), (min(10.0, w - 2.0), 0.03, 0.08), 'emit:#ffe2b0:8' if night else 'plastic:#f0f0f0')
            self.text('HOTEL', (xc, fy + out * 0.2, H + 0.95), 1.3, ('neon:#ff3d9a:12' if rng.random() < 0.4 else 'neon:#5fd2ff:12') if night else 'paint:#d8202a', rot_z=rot, extrude=0.08)
            mb.box((xc, fy + out * 0.08, H + 1.6), (5.0, 0.1, 1.6), 'metal_dark')
            if night:
                lx = xc
                self.pools.append((lx, fy + out * 3.0, 7.0, 'warm'))
            for k in range(2):
                ctx.add_person('stand', xc - 2 + k * 3.0, fy + out * 3.5, (0.0 if out > 0 else PI) + 0.4 * k, z=0.15)
        else:   # shop
            mb.box_base((xc, (Y0 + Y1) / 2, H), (w, depth, 0.7), f'matte:{WALLS[wall]}')
            mb.box_base((xc, (Y0 + Y1) / 2, H + 0.7), (w + 0.1, depth + 0.1, 0.08), 'matte:#8f8a80')
            mb.box((xc, fy + out * 0.06, 1.4), (w - 1.2, 0.1, 2.4), f'{N}.' + rng.choice(('shop_warm', 'shop_cool')))
            name = signs['shop'][signs['n'] % len(signs['shop'])]
            signs['n'] += 1
            mb.box((xc, fy + out * 0.1, 2.95), (w - 0.6, 0.12, 0.7), 'paint:#1e1e22')
            col = {'FARMACIE': '#3dff7a', 'RESTAURANT': '#ffcf6a', 'CAFENEA': '#ffd6a0'}.get(name, '#ffffff')
            self.text(name, (xc, fy + out * 0.2, 2.74), 0.42 if len(name) > 8 else 0.5, self.lit(col, 7) if name != 'FARMACIE' else ('neon:#3dff7a:12' if night else 'paint:#1f8f3a'), rot_z=rot, extrude=0.02)
            if name == 'FARMACIE':
                cx_ = x0 + 0.9
                cm = 'neon:#3dff7a:14' if night else 'paint:#1f8f3a'
                mb.box((cx_, fy + out * 0.35, 3.0), (0.7, 0.12, 0.22), cm)
                mb.box((cx_, fy + out * 0.35, 3.0), (0.22, 0.12, 0.7), cm)
            aw = rng.choice(('stripes:#c0392b:#f4efe6:0.35:0', 'stripes:#2e6f4f:#f4efe6:0.35:0', 'stripes:#1f4e79:#f4efe6:0.35:0'))
            if name in ('RESTAURANT', 'CAFENEA'):
                self.terrace(mb, xc, fy + out * 1.15, out, rng)
            else:
                mb.add([(x0 + 0.4, fy, 2.55), (x1 - 0.4, fy, 2.55), (x1 - 0.4, fy + out * 1.6, 2.15), (x0 + 0.4, fy + out * 1.6, 2.15)], [(0, 1, 2, 3)], aw)
            if name not in ('RESTAURANT', 'CAFENEA'):
                for k in range(2):
                    ctx.add_person('stand', xc - 1.5 + k * 2.4, fy + out * 2.6, (0.0 if out > 0 else PI), z=0.15)
            if night:
                self.pools.append((xc, fy + out * 2.5, 6.0, 'white'))
        # balconies for guest houses and hotels
        if typ in ('pensiune', 'hotel'):
            for f in range(1, floors):
                z = f * 3.0
                bw = w - 1.2
                mb.box((xc, fy + out * 0.65, z), (bw, 1.3, 0.18), 'concrete')
                mb.box((xc, fy + out * 1.28, z + 0.6), (bw, 0.04, 1.0), 'glass')
                mb.box((xc, fy + out * 1.28, z + 1.12), (bw, 0.06, 0.06), 'steel')
                for sx in (-1, 1):
                    mb.box((xc + sx * bw / 2, fy + out * 0.65, z + 0.6), (0.04, 1.3, 1.0), 'glass')
                for k in range(int(bw / 6.0)):
                    mb.box((x0 + 3.0 + k * 6.0, fy + out * 0.65, z + 1.3), (0.12, 1.3, 2.6), f'matte:{WALLS[wall]}')
            if typ == 'pensiune':
                name = rng.choice(('PENSIUNE', 'CAZARE', 'PENSIUNE'))
                mb.box((xc, fy + out * 1.33, 3.62), (len(name) * 0.42 + 0.8, 0.06, 0.62), 'paint:#2b2b30')
                self.text(name, (xc, fy + out * 1.39, 3.43), 0.42, self.lit('#ffe0a8', 7), rot_z=rot, extrude=0.02)
        # air conditioners and dishes on the walls
        for k in range(rng.randrange(1, 4) * floors // 2 + 1):
            f = rng.randrange(floors)
            cx = x0 + 3.0 * rng.randrange(max(1, int(w / 3))) + 0.35
            if typ in ('pensiune', 'hotel') and f > 0:
                continue
            mb.box((cx, fy + out * 0.18, f * 3.0 + 0.55), (0.8, 0.3, 0.55), 'plastic:#e4e4e0')
        if rng.random() < 0.3:
            mb.cyl((x1 - 0.6, fy - out * 0.6, H + 0.1), 0.04, 1.0, 'steel', segs=6)
            mb.sphere((x1 - 0.6, fy - out * 0.6, H + 1.2), 0.4, 'plastic:#e8e8e4', segs=10, rings=6, scale=(1, 0.4, 1))
        # garden fence for villas
        if typ == 'villa' and setback >= 3.0:
            yl = yf - out * 0.2
            mb.box((xc, yl, 0.3), (w + 3.0, 0.25, 0.6), 'matte:#cfc8b8')
            k = 0
            xx = x0 - 1.5
            while xx <= x1 + 1.5:
                mb.box((xx, yl, 0.95), (0.05, 0.05, 0.7), 'metal_dark')
                xx += 0.25
                k += 1
            mb.box((xc, yl, 1.28), (w + 3.0, 0.06, 0.05), 'metal_dark')
            if rng.random() < 0.6:
                kind = rng.choice(['hatch', 'estate', 'suv'])
                self.parked[kind].append((x1 + 1.3 if door_x < xc else x0 - 1.3, fy - out * 3.0, 0.0, PI if out > 0 else 0.0, 1.0))
        if night and typ in ('villa', 'pensiune'):
            mb.box((door_x + 0.9, fy + out * 0.08, 2.35), (0.18, 0.12, 0.24), 'emit:#ffcf8a:14')

    def terrace(self, mb, X, Y, out, rng):
        ctx = self.ctx
        mb.box_base((X, Y, 0.15), (7.0, 2.0, 0.1), 'deck')
        for k in range(2):
            tx = X - 1.8 + k * 3.6
            ty = Y
            mb.cyl((tx, ty, 0.25), 0.04, 0.72, 'metal_dark', segs=6)
            mb.cyl((tx, ty, 0.95), 0.45, 0.03, 'wood_light', segs=14)
            mb.cyl((tx, ty, 0.25), 0.03, 2.1, 'metal_dark', segs=6)
            mb.cyl((tx, ty, 2.0), 1.3, 0.5, 'canvas', r_top=0.05, segs=16)
            for s in (-1, 1):
                cx = tx + s * 0.75
                mb.box_base((cx, ty, 0.25), (0.42, 0.42, 0.2), 'metal_dark')
                mb.box((cx, ty, 0.47), (0.44, 0.44, 0.04), 'plastic:#2b2b30')
                mb.box((cx + s * 0.2, ty, 0.75), (0.04, 0.42, 0.55), 'plastic:#2b2b30')
                if rng.random() < 0.75:
                    ctx.add_person('sit', cx, ty, PI / 2 if s < 0 else -PI / 2, z=0.49)
            if self.night:
                mb.sphere((tx, ty, 2.05), 0.06, 'bulb_warm', segs=8, rings=5)

    # ==================================================================================================================
    def tree_belts(self):
        ctx = self.ctx
        rng = ctx.rng('surr:trees')
        Yacc = self.Yacc

        def bad(X, Y, margin=0.0):
            for a, b, c, e in self.no_tree:
                if a - margin < X < c + margin and b - margin < Y < e + margin:
                    return True
            return X > 238.0 and Y > -300.0 or X > 246.0

        placed = [(t[0], t[1]) for t in self.trees]
        grid = {}

        def ok(X, Y, dmin):
            i, j = int(X // 10), int(Y // 10)
            for di in (-1, 0, 1):
                for dj in (-1, 0, 1):
                    for (px, py) in grid.get((i + di, j + dj), ()):
                        if (px - X) ** 2 + (py - Y) ** 2 < dmin * dmin:
                            return False
            return True

        def put(X, Y, kind):
            grid.setdefault((int(X // 10), int(Y // 10)), []).append((X, Y))
            self.trees.append((X, Y, kind))

        for (X, Y) in placed:
            grid.setdefault((int(X // 10), int(Y // 10)), []).append((X, Y))
        # belts 20 to 90 m outside the fence: north, west, south
        belts = [  # (X0, Y0, X1, Y1, count, mix)
            (0.0, 270.0, 236.0, 340.0, 110, ('plane', 'poplar', 'round', 'round', 'pine')),
            (-250.0, 270.0, -218.0, 335.0, 18, ('poplar', 'round')),
            (-340.0, -225.0, -282.0, Yacc - 12.0, 140, ('poplar', 'poplar', 'plane', 'round')),
            (-325.0, Yacc + 14.0, -282.0, 252.0, 20, ('poplar', 'round')),
            (-250.0, -340.0, -8.0, -270.0, 120, ('plane', 'round', 'poplar', 'pine')),
            (-340.0, -340.0, -250.0, -300.0, 25, ('round', 'plane')),
        ]
        for (x0, y0, x1, y1, cnt, mix) in belts:
            n = 0
            tries = 0
            while n < cnt and tries < cnt * 40:
                tries += 1
                # clumps: pick near a previous tree of this belt half the time
                X, Y = rng.uniform(x0, x1), rng.uniform(y0, y1)
                if bad(X, Y, 3.0) or not ok(X, Y, 6.5):
                    continue
                put(X, Y, rng.choice(mix))
                n += 1
        # poplar alley along DN 39 (west side) and along the access road (south side)
        for Y in range(-1000, 1100, 16):
            X = self.X39 - 13.0 + rng.uniform(-0.6, 0.6)
            if -1000 < Y < 1100 and not (Yacc - 15 < Y < Yacc + 15):
                if math.hypot(X, Y) < 820:
                    put(X, Y + rng.uniform(-2, 2), 'poplar')
        for X in range(-600, -300, 14):
            if rng.random() < 0.8 and not bad(X, Yacc - 9.0):
                put(X + rng.uniform(-1, 1), Yacc - 9.5, rng.choice(('round', 'plane')))
        # hedgerows and copses in the fields between DN 39 and the ground
        for cx, cy, r, cnt in ((-470.0, -120.0, 40.0, 14), (-520.0, 80.0, 30.0, 10), (-380.0, -270.0, 35.0, 12), (-560.0, -250.0, 25.0, 8),
                               (-470.0, 440.0, 40.0, 14), (-150.0, 430.0, 50.0, 16), (100.0, 400.0, 45.0, 14), (-420.0, 170.0, 25.0, 6)):
            k = 0
            for _ in range(cnt * 20):
                if k >= cnt:
                    break
                X, Y = cx + rng.uniform(-r, r), cy + rng.uniform(-r, r)
                if bad(X, Y, 2.0) or not ok(X, Y, 6.0):
                    continue
                put(X, Y, rng.choice(('round', 'plane', 'poplar', 'round')))
                k += 1
        for (ax, ay, bx, by) in ((-600.0, -20.0, -345.0, -20.0), (-345.0, -290.0, -345.0, 190.0), (-600.0, 395.0, -40.0, 395.0)):
            L = math.hypot(bx - ax, by - ay)
            t = 0.0
            while t < L:
                X, Y = ax + (bx - ax) * t / L + rng.uniform(-1.5, 1.5), ay + (by - ay) * t / L + rng.uniform(-1.5, 1.5)
                if not bad(X, Y, 1.0) and ok(X, Y, 5.0) and rng.random() < 0.75:
                    put(X, Y, rng.choice(('round', 'round', 'poplar')))
                t += rng.uniform(7, 12)
        # a few inside the ground, along the fence
        inside = 0
        for k in range(400):
            if inside >= 12:
                break
            side = rng.choice(('n', 'w', 's'))
            if side == 'n':
                X, Y = rng.uniform(-200, 200), HALF - rng.uniform(4, 7)
            elif side == 'w':
                X, Y = -HALF + rng.uniform(4, 7), rng.uniform(-190, 170)
            else:
                X, Y = rng.uniform(-200, 150), -HALF + rng.uniform(4, 7)
            near = any(math.hypot(X - ctx.world(p)[0], Y - ctx.world(p)[1]) < (70.0 if p['kind'] == 'scena' else 30.0) for p in ctx.points if p['kind'] in ('scena', 'poarta', 'central', 'sector'))
            if near or ctx.is_blocked(X, Y, 3.0) or ctx.alley_clearance(X, Y) < 4.0 or not ok(X, Y, 10.0):
                continue
            put(X, Y, rng.choice(('round', 'plane')))
            inside += 1
        for (X, Y, kind) in self.trees:
            ctx.block_circle(X, Y, 0.6)

    # ==================================================================================================================
    def fields(self):
        mb = self.B('far')
        for (x0, y0, x1, y1, mat) in ((-600.0, -290.0, -350.0, -26.0, 'stubble'), (-600.0, -14.0, -350.0, 192.0, 'crop'),
                                      (-740.0, -300.0, -640.0, 300.0, 'stubble'), (-560.0, 400.0, -20.0, 560.0, 'crop'),
                                      (10.0, 350.0, 236.0, 560.0, 'stubble'), (-560.0, -560.0, -20.0, -352.0, 'plough'),
                                      (0.0, -640.0, 236.0, -460.0, 'crop'), (-740.0, 320.0, -640.0, 500.0, 'plough')):
            mb.box_base(((x0 + x1) / 2, (y0 + y1) / 2, 0.0), (x1 - x0, y1 - y0, 0.03), f'{N}.{mat}')

    def far(self):
        ctx = self.ctx
        rng = ctx.rng('surr:far')
        mb = self.B('far')
        X39, XR = self.X39, self.XR

        def h(X, Y):
            r = math.hypot(X, Y)
            k = _sm((r - 830.0) / 700.0)
            n = 0.5 + 0.3 * math.sin(X * 0.0021 + 1.3) * math.cos(Y * 0.0017 - 0.4) + 0.2 * math.sin(X * 0.0057 + Y * 0.0041)
            far_rise = _sm((r - 1500.0) / 1100.0) * (25.0 + 30.0 * math.sin(X * 0.0013 - Y * 0.0011 + 0.7) ** 2)
            v = k * (4.0 + 22.0 * n) + far_rise
            v *= _sm((abs(X - X39) - 40.0) / 160.0) * 0.85 + 0.15 * _sm((abs(X - X39) - 20.0) / 40.0)
            v *= _sm((abs(X - XR) - 30.0) / 160.0) * 0.9 + 0.1 * _sm((abs(X - XR) - 15.0) / 30.0)
            return max(0.0, v)

        self.h = h
        cell = 80.0
        xs = sorted(set([-3200.0 + i * cell for i in range(int((240.0 + 3200.0) / cell) + 1)] + [X39 - 10.0, X39 + 10.0, XR - 8.0, XR + 8.0]))
        ys = [-3200.0 + j * cell for j in range(int(6400.0 / cell) + 1)]
        nx, ny = len(xs), len(ys)
        verts = []
        for j, Y in enumerate(ys):
            for i, X in enumerate(xs):
                verts.append((X, Y, 0.04 + h(X, Y)))
        faces = []
        for j in range(ny - 1):
            for i in range(nx - 1):
                cx, cy = (xs[i] + xs[i + 1]) / 2, ys[j] + cell / 2
                if math.hypot(cx, cy) < 800.0 + cell:
                    continue
                a = j * nx + i
                faces.append((a, a + 1, a + 1 + nx, a + nx))
        mb.add(verts, faces, f'{N}.farland')
        # an inner ring that meets the near ground: from r = 790 out to the grid
        # tree lines (windbreaks) and copses on the far land
        for k in range(26):
            r = rng.uniform(900.0, 2300.0)
            a = rng.uniform(math.radians(95), math.radians(275))    # angle from +X: north-west, west, south-west
            cx, cy = r * math.cos(a), r * math.sin(a)
            if cx > 200:
                continue
            ang = rng.uniform(0, PI)
            L = rng.uniform(200.0, 700.0)
            t = -L / 2
            while t < L / 2:
                X, Y = cx + math.cos(ang) * t, cy + math.sin(ang) * t
                if X < 230 and math.hypot(X, Y) > 860 and abs(X - X39) > 30 and abs(X - XR) > 25:
                    s = rng.uniform(5.0, 9.0)
                    mb.sphere((X, Y, h(X, Y) + s * 0.7), s, rng.choice(('foliage_dark', 'foliage')), segs=8, rings=5, scale=(1.0, 1.0, rng.uniform(0.9, 1.3)), smooth=True)
                t += rng.uniform(9.0, 16.0)
        for k in range(40):
            r = rng.uniform(1700.0, 3000.0)
            a = rng.uniform(math.radians(90), math.radians(280))
            X, Y = r * math.cos(a), r * math.sin(a)
            if X > 200:
                continue
            for q in range(rng.randrange(3, 8)):
                px, py = X + rng.uniform(-60, 60), Y + rng.uniform(-60, 60)
                s = rng.uniform(14.0, 26.0)
                mb.sphere((px, py, h(px, py) + s * 0.5), s, 'foliage_dark', segs=8, rings=5, scale=(1.3, 1.3, 0.75))
        # villages: small houses (day) and their lights (night)
        lights = ['bulb_warm', 'bulb_warm', 'emit:#ffd9a0:30', 'emit:#ffc080:30', 'bulb_cool']
        villages = [(1650.0, 200.0), (2300.0, 235.0), (1500.0, 255.0), (2600.0, 268.0), (1900.0, 300.0), (1400.0, 320.0), (2500.0, 330.0),
                    (1800.0, 350.0), (2700.0, 205.0), (1250.0, 192.0)]
        for (r, bearing) in villages:
            b = math.radians(bearing)
            cx, cy = r * math.sin(b), r * math.cos(b)
            n = rng.randrange(22, 45)
            for q in range(n):
                px, py = cx + rng.gauss(0, 90), cy + rng.gauss(0, 70)
                z = h(px, py)
                if q % 2 == 0:
                    w, d = rng.uniform(8, 14), rng.uniform(7, 10)
                    mb.box_base((px, py, z), (w, d, rng.uniform(4, 7)), rng.choice(('matte:#d8d0c0', 'matte:#e2dccd', 'matte:#c9bfa9')))
                    mb.add([(px - w / 2, py - d / 2, z + 5), (px + w / 2, py - d / 2, z + 5), (px + w / 2, py, z + 8), (px - w / 2, py, z + 8)], [(0, 1, 2, 3)], f'{N}.tiles')
                    mb.add([(px + w / 2, py + d / 2, z + 5), (px - w / 2, py + d / 2, z + 5), (px - w / 2, py, z + 8), (px + w / 2, py, z + 8)], [(0, 1, 2, 3)], f'{N}.tiles')
                if self.night:
                    mb.sphere((px + rng.uniform(-6, 6), py + rng.uniform(-6, 6), z + rng.uniform(2.0, 6.0)), rng.uniform(0.6, 1.1), rng.choice(lights), segs=6, rings=4)
            # street lights strung along the village road
            if self.night:
                ang = rng.uniform(0, PI)
                for q in range(-8, 9):
                    px, py = cx + math.cos(ang) * q * 35, cy + math.sin(ang) * q * 35
                    mb.sphere((px, py, h(px, py) + 7.0), 0.9, 'emit:#ffb35a:34', segs=6, rings=4)
        # a telecom mast with a red light on the far hill
        for (r, bearing) in ((2200.0, 285.0), (2800.0, 330.0)):
            b = math.radians(bearing)
            X, Y = r * math.sin(b), r * math.cos(b)
            z = h(X, Y)
            mb.cyl((X, Y, z), 1.2, 45.0, 'steel', r_top=0.4, segs=6)
            mb.sphere((X, Y, z + 45.5), 1.0, 'emit:#ff2010:30' if self.night else 'plastic:#c02010', segs=6, rings=4)

    # ==================================================================================================================
    def protos(self):
        ctx = self.ctx
        col = self.col
        # parked cars
        for kind, pl in self.parked.items():
            if not pl:
                continue
            mb = ctx.builder(f'surr_proto_car_{kind}')
            car(mb, kind, 'rand:cars')
            ob = mb.build(col)
            ctx.scatter(f'surr_cars_{kind}', ob, pl, col)
        dome, tunnel, chairs = self.tent_lists
        fab = f'{N}.tentfab'
        if dome:
            mb = ctx.builder('surr_proto_tent_dome')
            mb.sphere((0, 0.2, 0), 1.0, fab, segs=16, rings=7, scale=(1.05, 1.0, 1.15), cut_below=0.0)
            mb.sphere((0, -0.6, 0), 0.72, fab, segs=14, rings=6, scale=(1.0, 0.95, 1.2), cut_below=0.0)
            mb.sphere((0, -1.29, 0), 0.42, 'matte:#1d1f22', segs=12, rings=5, scale=(1.0, 0.06, 1.5), cut_below=0.0)
            for a in (PI / 4, -PI / 4):
                with mb.at(0, 0.2, 0, rot_z=a):
                    mb.torus((0, 0, 0), 1.05, 0.015, 'metal_dark', segs=16, rsegs=4, arc=PI, axis='Y')
            for (gx, gy, tx, ty) in ((0.9, -0.9, 1.6, -1.7), (-0.9, -0.9, -1.6, -1.7), (0.9, 1.0, 1.6, 1.8), (-0.9, 1.0, -1.6, 1.8)):
                mb.tube((gx, gy, 0.75), (tx, ty, 0.0), 0.008, 'plastic:#e8e2d0', segs=3)
            ob = mb.build(col)
            ctx.scatter('surr_tents_dome', ob, dome, col)
        if tunnel:
            mb = ctx.builder('surr_proto_tent_tunnel')
            rings = []
            for (y, a, b) in ((-2.1, 0.5, 0.12), (-1.75, 1.05, 1.1), (-1.0, 1.18, 1.42), (0.0, 1.2, 1.38), (1.0, 1.16, 1.28), (1.6, 1.0, 1.0), (2.05, 0.55, 0.14)):
                ring = []
                for q in range(11):
                    t = PI * q / 10
                    ring.append((a * math.cos(t), y, b * math.sin(t)))
                rings.append(ring)
            mb.loft(rings, fab, smooth=True, cap_start=True, cap_end=True)
            mb.sphere((0, -1.78, 0), 0.5, 'matte:#1d1f22', segs=12, rings=5, scale=(1.0, 0.06, 1.6), cut_below=0.0)
            for y in (-1.75, 0.0, 1.6):
                mb.torus((0, y, 0), 1.08 if y != 1.6 else 0.92, 0.015, 'metal_dark', segs=14, rsegs=4, arc=PI, axis='Y')
            ob = mb.build(col)
            ctx.scatter('surr_tents_tunnel', ob, tunnel, col)
        if chairs:
            mb = ctx.builder('surr_proto_chair')
            for sx in (-0.24, 0.24):
                mb.tube((sx, -0.22, 0.0), (sx, 0.2, 0.42), 0.012, 'metal_dark', segs=5)
                mb.tube((sx, 0.2, 0.0), (sx, -0.22, 0.42), 0.012, 'metal_dark', segs=5)
                mb.tube((sx, 0.2, 0.42), (sx, 0.28, 0.9), 0.012, 'metal_dark', segs=5)
                mb.tube((sx, -0.2, 0.62), (sx, 0.2, 0.62), 0.015, 'randfabric:tents', segs=5)
            mb.box((0, 0.0, 0.4), (0.5, 0.44, 0.04), 'randfabric:tents')
            mb.add([(-0.25, 0.21, 0.44), (0.25, 0.21, 0.44), (0.25, 0.28, 0.9), (-0.25, 0.28, 0.9)], [(0, 1, 2, 3)], 'randfabric:tents')
            ob = mb.build(col)
            ctx.scatter('surr_chairs', ob, chairs, col)
        # trees
        rng = ctx.rng('surr:treeproto')
        by_kind = {}
        trng = ctx.rng('surr:treeplace')
        for (X, Y, kind) in self.trees:
            by_kind.setdefault(kind, []).append((X, Y, 0.0, trng.uniform(0, 2 * PI), trng.uniform(0.75, 1.25)))
        for kind, pl in by_kind.items():
            mb = ctx.builder(f'surr_proto_tree_{kind}')
            getattr(self, f'tree_{kind}')(mb, rng)
            ob = mb.build(col)
            ctx.scatter(f'surr_trees_{kind}', ob, pl, col)
        # light pools (night only)
        if self.night:
            groups = {}
            for (X, Y, r, kind) in self.pools:
                groups.setdefault(kind, []).append((X, Y, 0.09 if kind != 'big' else 0.075, 0.0, r))
            for kind, pl in groups.items():
                mb = ctx.builder(f'surr_proto_pool_{kind}')
                mb.disc((0, 0, 0), 1.0, f'{N}.pool_{kind}', segs=24)
                ob = mb.build(col)
                ob.visible_shadow = False
                ctx.scatter(f'surr_pools_{kind}', ob, pl, col)

    def _crown(self, mb, rng, cx, cy, cz, rx, ry, rz, n, lump, mat):
        for k in range(n):
            a = rng.uniform(0, 2 * PI)
            e = rng.uniform(-0.8, 0.9)
            d = rng.uniform(0.35, 0.85)
            px = cx + math.cos(a) * math.cos(e) * rx * d
            py = cy + math.sin(a) * math.cos(e) * ry * d
            pz = cz + math.sin(e) * rz * d
            s = lump * rng.uniform(0.75, 1.15)
            mb.sphere((px, py, pz), s, mat, segs=10, rings=6, scale=(1.0, 1.0, rng.uniform(0.8, 1.05)))

    def tree_plane(self, mb, rng):
        mb.cyl((0, 0, 0), 0.38, 4.2, 'bark', r_top=0.26, segs=10)
        for (a, l, z) in ((0.3, 3.2, 3.6), (2.4, 3.0, 3.9), (4.3, 3.4, 3.4), (1.4, 2.6, 4.1)):
            mb.tube((0, 0, z), (math.cos(a) * l, math.sin(a) * l, z + 2.6), 0.16, 'bark', segs=6, r_end=0.07)
        mb.tube((0, 0, 4.0), (0.3, 0.2, 8.5), 0.2, 'bark', segs=6, r_end=0.08)
        self._crown(mb, rng, 0, 0, 8.6, 5.2, 5.0, 3.4, 16, 2.6, 'foliage')

    def tree_round(self, mb, rng):
        mb.cyl((0, 0, 0), 0.24, 3.2, 'bark', r_top=0.17, segs=8)
        for (a, z) in ((0.5, 2.9), (2.6, 3.1), (4.5, 2.8)):
            mb.tube((0, 0, z), (math.cos(a) * 1.6, math.sin(a) * 1.6, z + 1.8), 0.1, 'bark', segs=6, r_end=0.05)
        self._crown(mb, rng, 0, 0, 6.2, 3.3, 3.2, 2.7, 12, 1.9, 'foliage')

    def tree_poplar(self, mb, rng):
        mb.cyl((0, 0, 0), 0.26, 3.0, 'bark', r_top=0.2, segs=8)
        mb.cyl((0, 0, 3.0), 0.2, 12.0, 'bark', r_top=0.05, segs=6)
        for k in range(9):
            z = 4.0 + k * 1.95
            rr = 1.9 * (1.0 - (k / 9.0) ** 2 * 0.75)
            mb.sphere((rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), z), rr, 'foliage_dark', segs=10, rings=6, scale=(1.0, 1.0, 1.35))

    def tree_pine(self, mb, rng):
        mb.cyl((0, 0, 0), 0.24, 8.5, 'bark', r_top=0.12, segs=8)
        for (a, l) in ((0.4, 2.2), (2.5, 2.0), (4.4, 2.4)):
            mb.tube((0, 0, 7.6), (math.cos(a) * l, math.sin(a) * l, 9.6), 0.08, 'bark', segs=5, r_end=0.04)
        self._crown(mb, rng, 0, 0, 10.0, 3.4, 3.4, 1.2, 10, 1.7, 'foliage_dark')

    # ==================================================================================================================
    def run(self):
        _register(self.night)
        ctx = self.ctx
        self.railway_pre()
        self.dn39()
        self.access_road()
        self.railway()
        self.station()
        self.parkings()
        self.heliport()
        self.coach_station()
        self.dropoff()
        self.camping()
        self.streets()
        self.fields()
        self.far()
        self.tree_belts()
        for name, mb in self.mb.items():
            mb.build(self.col)
        self.protos()
        print(f'[surroundings] buildings {self.n_buildings}  trees {len(self.trees)}  cars {sum(len(v) for v in self.parked.values())}  '
              f'tents {len(self.tent_lists[0]) + len(self.tent_lists[1])}  pools {len(self.pools)}  real lamps {self.lights}')

    def railway_pre(self):
        d = self.ctx.decor_id('cale-ferata')
        self.XR = to_world(d['path'][0][0], 0)[0]


def build(ctx):
    Surr(ctx).run()
