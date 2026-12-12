"""
Cue Drop festival map: the Food Corner (module 'food').

Ten food stalls in two rows that face each other across an eating court:
  north row (layout z = 24, 'Stand 1' to 'Stand 5')  fronts south (rot_z 0)
  south row (layout z = 29, 'Stand 6' to 'Stand 10') fronts north (rot_z pi)
The court between them has picnic tables with parasols, barrel tables, bins, a water refill point, festoon garlands on
poles and a lit FOOD CORNER arch at each end. Owned rectangle: layout x 49..71, z 20..33.
"""
import math

import bpy

from . import materials
from .core import PI, local_to_world, to_world

COL = 'Food'
SIGNS = 'FoodSigns'
WARM = (1.0, 0.70, 0.42)


# ----------------------------------------------------------------------------------------------------------------------
# materials of this module
# ----------------------------------------------------------------------------------------------------------------------
def _xz(nt):
    """Coordinates for vertical faces: (x + y, z), so a texture reads the same on fronts and sides."""
    x, y, z = nt.xyz(nt.coords())
    c = nt.new('ShaderNodeCombineXYZ', X=nt.math('ADD', x, y), Y=z, Z=0.0)
    return c.outputs[0]


def _cells(nt, u, v, su, sv):
    """Cell index (floor) and position inside the cell (fract) for a grid of su x sv metres."""
    a = nt.math('DIVIDE', u, su)
    b = nt.math('DIVIDE', v, sv)
    return nt.math('FLOOR', a), nt.math('FLOOR', b), nt.math('FRACT', a), nt.math('FRACT', b)


def _band(nt, f, lo, hi):
    return nt.math('MULTIPLY', nt.math('GREATER_THAN', f, lo), nt.math('LESS_THAN', f, hi))


def _wn(nt, a, b):
    vec = nt.new('ShaderNodeCombineXYZ', X=a, Y=b, Z=0.37).outputs[0]
    return nt.new('ShaderNodeTexWhiteNoise', Vector=vec, noise_dimensions='3D').outputs['Value']


def _register_materials():
    reg = materials.register

    def shingle(nt):
        P = nt.coords()
        tiles = nt.brick(P, 1.0, '#4a3b31', '#2f2a27', '#120f0d', mortar_size=0.014, width=0.34, height=0.21)
        fac = nt.brick(P, 1.0, 0.0, 0.0, 1.0, mortar_size=0.014, width=0.34, height=0.21, out='Fac')
        col = nt.mix(nt.math('MULTIPLY', nt.noise(P, 1.2, detail=5), 0.35), tiles, '#6b5a48')
        nt.pbr(col, rough=0.85, normal=nt.bump(nt.math('ADD', fac, nt.math('MULTIPLY', nt.noise(P, 20.0), 0.3)), 0.7, 0.03))
    reg('food.shingle', shingle)

    def tiles(nt):
        V = _xz(nt)
        col = nt.brick(V, 1.0, '#ecebe6', '#dedbd2', '#8c8983', mortar_size=0.006, width=0.15, height=0.15)
        fac = nt.brick(V, 1.0, 0.0, 0.0, 1.0, mortar_size=0.006, width=0.15, height=0.15, out='Fac')
        nt.pbr(col, rough=0.18, normal=nt.bump(nt.math('SUBTRACT', 1.0, fac), 0.4, 0.004))
    reg('food.tiles', tiles)

    def alu(nt):
        V = _xz(nt)
        seam = nt.brick(V, 1.0, 0.0, 0.0, 1.0, mortar_size=0.01, width=1.22, height=0.61, out='Fac')
        P = nt.coords()
        col = nt.mix(nt.math('MULTIPLY', seam, 0.8), nt.ramp(nt.noise(P, 2.0, detail=4), [(0.3, '#c2c7cc'), (0.7, '#d9dde1')]), '#55595e')
        nt.pbr(col, rough=nt.ramp(nt.noise(P, 5.0, detail=3), [(0.3, 0.14), (0.8, 0.3)]), metal=1.0, normal=nt.bump(seam, 0.5, 0.006))
    reg('food.alu', alu)

    def fridge(nt):
        x, y, z = nt.xyz(nt.coords())
        u = nt.math('ADD', x, y)
        ci, ri, fx, fz = _cells(nt, u, z, 0.085, 0.34)
        bottle = nt.math('MULTIPLY', _band(nt, fx, 0.16, 0.84), _band(nt, fz, 0.06, 0.66))
        cap = nt.math('MULTIPLY', _band(nt, fx, 0.36, 0.64), _band(nt, fz, 0.66, 0.74))
        pal = nt.ramp(_wn(nt, ci, ri), [(0.0, '#d8241f'), (0.16, '#f2b705'), (0.3, '#2a9d3a'), (0.45, '#1f5fbf'),
                                         (0.6, '#e8e8e8'), (0.72, '#ff7a00'), (0.86, '#7b2a8f')], 'CONSTANT')
        col = nt.mix(bottle, '#cfe0ff', pal)
        col = nt.mix(cap, col, '#202020')
        shelf = nt.math('LESS_THAN', fz, 0.035)
        col = nt.mix(shelf, col, '#f4f7ff')
        nt.emit(col, 3.5)
    reg('food.fridge', fridge)

    def embers(nt):
        P = nt.coords()
        v = nt.voronoi(P, 14.0)
        n = nt.noise(P, 3.0, detail=4)
        col = nt.ramp(nt.math('ADD', nt.math('MULTIPLY', v, 0.8), nt.math('MULTIPLY', n, 0.45)),
                      [(0.15, '#ffc85a'), (0.38, '#ff5410'), (0.62, '#4a1204'), (0.85, '#0c0604')])
        nt.pbr('#0e0d0c', rough=0.9, Emission_Color=col, Emission_Strength=6.0)
    reg('food.embers', embers)

    def chalk(nt):
        P = nt.coords()
        nt.pbr(nt.mix(nt.math('MULTIPLY', nt.noise(P, 3.0, detail=6), 0.5), '#1b2320', '#3b4642'), rough=0.95)
    reg('food.chalkboard', chalk)

    def lantern(nt):
        x, y, z = nt.xyz(nt.coords())
        ribs = nt.math('GREATER_THAN', nt.math('FRACT', nt.math('DIVIDE', z, 0.05)), 0.82)
        nt.emit(nt.mix(ribs, '#ff3322', '#5a0c06'), 7.0)
    reg('food.lantern', lantern)

    def gelato(nt):
        x, y, z = nt.xyz(nt.coords())
        ci, ri, fx, fy = _cells(nt, x, y, 0.27, 0.3)
        pal = nt.ramp(_wn(nt, ci, ri), [(0.0, '#f3e6c4'), (0.15, '#5a3420'), (0.3, '#9ccc65'), (0.45, '#f28aa0'),
                                         (0.6, '#fff27a'), (0.75, '#ffffff'), (0.88, '#f6a04b')], 'CONSTANT')
        bump = nt.noise(nt.coords(), 18.0, detail=3)
        nt.pbr(pal, rough=0.6, normal=nt.bump(bump, 0.6, 0.02), Emission_Color=pal, Emission_Strength=0.9)
    reg('food.gelato', gelato)

    def oven(nt):
        P = nt.coords()
        b = nt.brick(P, 1.0, '#8a3b22', '#a5512c', '#cfc4b0', mortar_size=0.008, width=0.22, height=0.075)
        soot = nt.ramp(nt.noise(P, 1.5, detail=5), [(0.45, 0.0), (0.7, 0.7)])
        nt.pbr(nt.mix(soot, b, '#1a120e'), rough=0.9,
               normal=nt.bump(nt.brick(P, 1.0, 0.0, 0.0, 1.0, mortar_size=0.008, width=0.22, height=0.075, out='Fac'), 0.5, 0.01))
    reg('food.oven', oven)

    def interior(nt):
        """Warm wall at the back of a hatch, lit by the kitchen lamps (a faint glow keeps it alive from far)."""
        V = _xz(nt)
        col = nt.brick(V, 1.0, '#f1ede4', '#e3ddd0', '#9a958c', mortar_size=0.006, width=0.2, height=0.1)
        nt.pbr(col, rough=0.25, Emission_Color='#ffd9a8', Emission_Strength=0.6)
    reg('food.interior', interior)


# ----------------------------------------------------------------------------------------------------------------------
# geometry helpers (all in the builder's current frame)
# ----------------------------------------------------------------------------------------------------------------------
_BOX_FACES = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]


def slab(mb, pts, t, mat):
    """A plate whose top face is the quad `pts` (counter-clockwise from above), `t` thick downwards."""
    bot = [(x, y, z - t) for x, y, z in pts]
    mb.add(bot + list(pts), _BOX_FACES, mat)


def strip(mb, a, b, mat, smooth=True):
    """Skins two open polylines of equal length (no wrap-around)."""
    n = len(a)
    faces = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]
    mb.add(list(a) + list(b), faces, mat, smooth)


def gable(mb, x0, x1, y0, y1, ze, zr, oh, mat, t=0.07, end_mat=None, ridge_mat='metal_dark'):
    """A pitched roof with its ridge along X, eaves at height ze on y0 and y1, overhang oh all round."""
    ym = (y0 + y1) / 2
    s = (zr - ze) / (ym - y0)
    zE = ze - s * oh
    slab(mb, [(x0 - oh, y0 - oh, zE), (x1 + oh, y0 - oh, zE), (x1 + oh, ym, zr), (x0 - oh, ym, zr)], t, mat)
    slab(mb, [(x0 - oh, ym, zr), (x1 + oh, ym, zr), (x1 + oh, y1 + oh, zE), (x0 - oh, y1 + oh, zE)], t, mat)
    mb.tube((x0 - oh, ym, zr + 0.02), (x1 + oh, ym, zr + 0.02), 0.06, ridge_mat, segs=8, caps=True)
    if end_mat:
        for x in (x0, x1):
            mb.poly([(x, y0, ze - t), (x, y1, ze - t), (x, ym, zr - t)], end_mat)


def pyramid(mb, x0, x1, y0, y1, ze, za, mat):
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    c = [(x0, y0, ze), (x1, y0, ze), (x1, y1, ze), (x0, y1, ze)]
    for i in range(4):
        a, b = c[i], c[(i + 1) % 4]
        mb.add([a, b, (cx, cy, za)], [(0, 1, 2)], mat)


def post(mb, x, y, z0, z1, s, mat):
    mb.box_base((x, y, z0), (s, s, z1 - z0), mat)


def festoon(mb, p0, p1, sag, step=0.6, r=0.045, cable='rubber', drop=0.1):
    """A sagging cable between two points with warm bulbs hanging from it every `step` metres."""
    L = math.dist(p0[:2], p1[:2]) + abs(p1[2] - p0[2])
    n = max(2, int(L / step))
    pts = []
    for i in range(n + 1):
        t = i / n
        pts.append((p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t - sag * 4 * t * (1 - t)))
    mb.polyline(pts, 0.008, cable, segs=4)
    for p in pts[1:-1]:
        mb.cyl((p[0], p[1], p[2] - drop + r * 0.6), 0.016, drop - r * 0.6, 'metal_dark', segs=5, smooth=False)
        mb.sphere((p[0], p[1], p[2] - drop), r, 'bulb_warm', segs=7, rings=4)


def wheel(mb, x, y, zc, r, w, side=-1):
    mb.tube((x, y - w / 2, zc), (x, y + w / 2, zc), r, 'rubber', segs=18, caps=True)
    yo = y + side * (w / 2 + 0.005)
    mb.tube((x, yo - 0.01, zc), (x, yo + 0.01, zc), r * 0.55, 'chrome', segs=14, caps=True)


def walls_hatch(mb, x0, x1, y0, y1, zf, zt, hx0, hx1, hz0, hz1, mat, t=0.06, roof=None, floor='deck', lining=None):
    """A box room (floor zf, roof zt) whose front wall (y0) has a serving hatch hx0..hx1 x hz0..hz1."""
    cx, cy, L, D = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0
    mb.box((cx, cy, zf - 0.05), (L, D, 0.1), floor)
    mb.box((cx, cy, zt - t / 2), (L, D, t), roof or mat)
    mb.box((cx, y1 - t / 2, (zf + zt) / 2), (L, t, zt - zf), mat)
    for x in (x0 + t / 2, x1 - t / 2):
        mb.box((x, cy, (zf + zt) / 2), (t, D, zt - zf), mat)
    yf = y0 + t / 2
    mb.box((cx, yf, (zf + hz0) / 2), (L, t, hz0 - zf), mat)
    mb.box((cx, yf, (hz1 + zt) / 2), (L, t, zt - hz1), mat)
    mb.box(((x0 + hx0) / 2, yf, (hz0 + hz1) / 2), (hx0 - x0, t, hz1 - hz0), mat)
    mb.box(((hx1 + x1) / 2, yf, (hz0 + hz1) / 2), (x1 - hx1, t, hz1 - hz0), mat)
    if lining:
        mb.box((cx, y1 - t - 0.012, (zf + zt) / 2), (L - 2 * t - 0.02, 0.02, zt - zf - t), lining)
        for x in (x0 + t + 0.012, x1 - t - 0.012):
            mb.box((x, cy, (zf + zt) / 2), (0.02, D - 2 * t - 0.02, zt - zf - t), lining)


def flap(mb, x0, x1, y, z, length, down_deg, mat, t=0.045, struts=True):
    """A hatch flap hinged at (y, z), propped open outwards (towards -y), sloping down by `down_deg`."""
    a = math.radians(down_deg)
    yo, zo = y - length * math.cos(a), z - length * math.sin(a)
    slab(mb, [(x0, yo, zo), (x1, yo, zo), (x1, y, z), (x0, y, z)], t, mat)
    if struts:
        for x in (x0 + 0.15, x1 - 0.15):
            mb.tube((x, y - 0.03, z - 0.75), (x, y - length * 0.6 * math.cos(a), z - length * 0.6 * math.sin(a) - t), 0.016, 'chrome', segs=6)
    return yo, zo


def counter(mb, rng, x0, x1, y, d, h, body, top, items=True, sauces=True, till=True):
    """A counter (front face at y - d/2) with a top, and the things that live on it."""
    cx = (x0 + x1) / 2
    mb.box_base((cx, y, 0.0 if h < 1.3 else h - 1.0), (x1 - x0, d, (h - 0.04) if h < 1.3 else 0.96), body)
    mb.box_base((cx, y - 0.03, h - 0.04), (x1 - x0 + 0.06, d + 0.1, 0.04), top)
    if not items:
        return
    L = x1 - x0
    if till:
        tx = x0 + min(0.55, L * 0.2)
        mb.box_base((tx, y + 0.05, h), (0.36, 0.32, 0.09), 'plastic:#1e1e1e')
        mb.box((tx, y + 0.1, h + 0.25), (0.32, 0.025, 0.22), 'screen_off')
        mb.box((tx, y + 0.086, h + 0.25), (0.29, 0.004, 0.19), 'emit:#bfe3ff:2.5')
        mb.tube((tx, y + 0.12, h + 0.09), (tx, y + 0.12, h + 0.14), 0.02, 'metal_dark', segs=6)
        mb.box_base((tx + 0.35, y - 0.12, h), (0.08, 0.16, 0.045), 'plastic:#2b2b2b')
        mb.box((tx + 0.35, y - 0.13, h + 0.047), (0.06, 0.06, 0.004), 'emit:#9fffd0:3')
    for k in range(max(1, int(L / 1.6))):
        nx = x0 + (k + 0.6) * L / max(1, int(L / 1.6))
        mb.box_base((nx, y - 0.05, h), (0.14, 0.09, 0.15), 'chrome')
        mb.box_base((nx, y - 0.05, h + 0.005), (0.12, 0.07, 0.14), 'matte:#f4f2ec')
        if sauces:
            for j, c in enumerate(('#c81e1e', '#f2c014', '#f3efe4')):
                bx = nx + 0.16 + j * 0.075
                mb.cyl((bx, y - 0.1, h), 0.032, 0.18, f'plastic:{c}', segs=10)
                mb.cyl((bx, y - 0.1, h + 0.18), 0.032, 0.05, f'plastic:{c}', segs=10, r_top=0.008)
    # cups and a stack of trays
    for k in range(3):
        mb.cyl((x1 - 0.35 - k * 0.1, y + 0.1, h), 0.04, 0.11 + rng.random() * 0.12, 'matte:#f7f5ef', segs=10, r_top=0.045)


def fridge(mb, x, y, w=0.66, d=0.62, h=1.95, body='paint:#eeeeea', head='emit:#e8f2ff:5'):
    """A glass-door drinks fridge looking towards -y, its shelves glowing."""
    mb.box_base((x, y, 0.0), (w, d, h), body)
    mb.box((x, y - d / 2 - 0.006, h * 0.47), (w - 0.1, 0.012, h * 0.8), 'food.fridge')
    mb.box((x, y - d / 2 - 0.004, h - 0.12), (w - 0.06, 0.01, 0.16), head)
    mb.tube((x + w / 2 - 0.08, y - d / 2 - 0.04, h * 0.3), (x + w / 2 - 0.08, y - d / 2 - 0.04, h * 0.7), 0.015, 'chrome', segs=6)
    mb.box((x, y - d / 2 - 0.02, h * 0.47), (w - 0.04, 0.02, h * 0.84), 'glass')


def griddle(mb, x, y, w=0.9, z=0.0, plate='metal_dark'):
    mb.box_base((x, y, z), (w, 0.7, 0.86), 'steel')
    mb.box_base((x, y + 0.02, z + 0.86), (w - 0.05, 0.62, 0.035), plate)
    mb.box_base((x, y + 0.31, z + 0.86), (w, 0.06, 0.12), 'steel')
    for k in range(3):
        mb.tube((x - w / 3 + k * w / 3, y - 0.35, z + 0.72), (x - w / 3 + k * w / 3, y - 0.39, z + 0.72), 0.022, 'rubber', segs=8, caps=True)


def fryer(mb, x, y, z=0.0):
    mb.box_base((x, y, z), (0.48, 0.68, 0.9), 'steel')
    mb.box_base((x, y + 0.03, z + 0.86), (0.4, 0.5, 0.045), 'paint:#b07a22')
    for dx in (-0.1, 0.1):
        mb.box_base((x + dx, y - 0.02, z + 0.9), (0.17, 0.3, 0.12), 'metal')
        mb.tube((x + dx, y - 0.17, z + 1.0), (x + dx, y - 0.42, z + 1.05), 0.012, 'rubber', segs=6)


def hood(mb, x0, x1, y, z, depth=0.9, roof=None):
    """An extractor hood over the back counter (y = its back), with a duct up through the roof."""
    a = [(x0, y - depth, z), (x1, y - depth, z), (x1, y, z), (x0, y, z)]
    b = [(x0 + 0.15, y - depth * 0.45, z + 0.42), (x1 - 0.15, y - depth * 0.45, z + 0.42), (x1 - 0.15, y, z + 0.42), (x0 + 0.15, y, z + 0.42)]
    mb.loft([a, b], 'steel', smooth=False, cap_end=True)
    mb.box((x0 + (x1 - x0) / 2, y - depth / 2, z + 0.02), (x1 - x0 - 0.1, depth - 0.1, 0.03), 'metal_dark')
    if roof:
        cx = (x0 + x1) / 2
        mb.cyl((cx, y - 0.25, z + 0.42), 0.14, roof - z - 0.42 + 0.7, 'steel', segs=12)
        mb.cyl((cx, y - 0.25, roof + 0.7), 0.24, 0.12, 'steel', segs=12, r_top=0.05)


def crates(mb, rng, x, y, n, colors=('#2a6fb3', '#d23b2b', '#2c8a43', '#3a3a3a')):
    for i in range(n):
        lvl = i % 3
        col = i // 3
        c = colors[rng.randrange(len(colors))]
        mb.box_base((x + col * 0.64 + rng.uniform(-0.03, 0.03), y + rng.uniform(-0.04, 0.04), lvl * 0.3), (0.6, 0.4, 0.29), f'plastic:{c}', rot_z=rng.uniform(-0.06, 0.06))
        mb.box_base((x + col * 0.64, y - 0.205, lvl * 0.3 + 0.18), (0.18, 0.01, 0.05), 'rubber')


def gas(mb, x, y, n, color='#c9472f'):
    for i in range(n):
        gx = x + i * 0.36
        mb.cyl((gx, y, 0.0), 0.155, 0.52, f'paint:{color}', segs=14)
        mb.sphere((gx, y, 0.52), 0.155, f'paint:{color}', segs=14, rings=4, cut_below=0.0, scale=(1, 1, 0.5))
        mb.cyl((gx, y, 0.58), 0.1, 0.1, 'paint:#8a8f94', segs=10, caps=False)
        mb.cyl((gx, y, 0.6), 0.025, 0.08, 'metalc:#b8902f', segs=6)
    mb.box_base((x + (n - 1) * 0.18, y + 0.22, 0.0), (n * 0.36 + 0.2, 0.04, 0.9), 'metal_dark')


def handwash(mb, x, y, rot=0.0):
    with mb.at(x, y, 0.0, rot_z=rot):
        for dx in (-0.25, 0.25):
            for dy in (-0.18, 0.18):
                mb.tube((dx, dy, 0.0), (dx, dy, 0.85), 0.018, 'metal', segs=6)
        mb.box_base((0, 0, 0.82), (0.6, 0.44, 0.05), 'plastic:#f2f2f2')
        mb.cyl((0, -0.04, 0.84), 0.15, 0.04, 'steel', segs=14)
        mb.box_base((0, 0.13, 0.87), (0.38, 0.17, 0.42), 'plastic:#2a7fd4')
        mb.cyl((0, 0.13, 1.29), 0.05, 0.05, 'plastic:#ffffff', segs=8)
        mb.tube((0.0, 0.04, 1.0), (0.0, -0.06, 1.0), 0.015, 'chrome', segs=6)
        mb.cyl((0.22, -0.12, 0.87), 0.035, 0.16, 'plastic:#f2d74e', segs=8)
        mb.cyl((-0.22, -0.1, 0.87), 0.06, 0.2, 'matte:#f4f2ec', segs=10)


def generator(mb, x, y, rot):
    with mb.at(x, y, 0.0, rot_z=rot):
        mb.box_base((0, 0, 0.05), (3.0, 1.3, 0.16), 'metal_dark')
        mb.box_base((0, 0, 0.21), (2.8, 1.15, 1.45), 'paint:#e8e6dc')
        for k in range(6):
            mb.box((-1.0 + k * 0.12, -0.58, 1.0), (0.06, 0.02, 0.7), 'metal_dark')
            mb.box((0.5 + k * 0.12, 0.58, 1.0), (0.06, 0.02, 0.7), 'metal_dark')
        mb.box((0.95, -0.585, 1.1), (0.45, 0.02, 0.35), 'paint:#2b2b2b')
        mb.box((0.85, -0.6, 1.2), (0.05, 0.01, 0.03), 'emit:#4dff7a:6')
        mb.box((1.0, -0.6, 1.2), (0.05, 0.01, 0.03), 'emit:#ffb020:6')
        mb.cyl((-1.1, 0.3, 1.66), 0.07, 0.6, 'metal_dark', segs=10)
        mb.cyl((-1.1, 0.3, 2.26), 0.11, 0.06, 'metal_dark', segs=10)
        mb.box_base((0.0, 0.0, 1.66), (1.6, 0.06, 0.04), 'paint:#f2c014')
        # a fuel tank on its tray
        mb.box_base((2.2, 0.0, 0.0), (1.0, 0.9, 0.12), 'paint:#3b3b3b')
        mb.cyl((2.2, 0.0, 0.12), 0.38, 0.75, 'plastic:#d8d4c4', segs=16)
        mb.cyl((2.2, 0.0, 0.87), 0.08, 0.06, 'plastic:#2a2a2a', segs=8)


def cable(mb, pts):
    mb.polyline([(x, y, 0.028) for x, y in pts], 0.022, 'rubber', segs=6)


# ----------------------------------------------------------------------------------------------------------------------
# a stall: local frame, people, lights, signs
# ----------------------------------------------------------------------------------------------------------------------
class Stall:
    def __init__(self, ctx, p, idx):
        self.ctx = ctx
        self.p = p
        self.idx = idx
        self.X, self.Y = ctx.world(p)
        self.yaw = 0.0 if p['z'] < 26.5 else PI
        self.deg = round(math.degrees(self.yaw))
        self.rng = ctx.rng('food:' + p['key'])
        self.mb = ctx.builder(f'food_stall_{idx:02d}')
        self.queue_pts = []

    def w(self, lx, ly):
        return local_to_world(self.X, self.Y, self.yaw, lx, ly)

    def text(self, body, lx, ly, z, size, mat, font='bold', maxw=None, back=False, extrude=0.02):
        X, Y = self.w(lx, ly)
        ob = self.ctx.text(body, (X, Y, z), size, mat, rot_z=self.yaw + (PI if back else 0.0), col=SIGNS, font_name=font, extrude=extrude)
        _fit(ob, maxw)
        return ob

    def light(self, lx, ly, z, power, color=WARM, radius=0.25):
        X, Y = self.w(lx, ly)
        return self.ctx.point_light(f'food_{self.idx:02d}_{len(self.ctx.lights)}', (X, Y, z), power, color=color, radius=radius, col=COL)

    def spot_down(self, lx, ly, z, power, angle=70.0, color=WARM):
        X, Y = self.w(lx, ly)
        return self.ctx.spot(f'food_{self.idx:02d}_s{len(self.ctx.lights)}', (X, Y, z), (X, Y, 0.0), power, color=color, angle_deg=angle, blend=0.6, radius=0.3, col=COL)

    def staff(self, xs, ly, z=0.0):
        for lx in xs:
            X, Y = self.w(lx + self.rng.uniform(-0.1, 0.1), ly)
            self.ctx.add_person('staff', X, Y, self.yaw + self.rng.uniform(-0.25, 0.25), z=z)

    def queue(self, lx, ly, n, side=1):
        """A queue whose head stands at local (lx, ly) facing the counter; it bends away sideways (side +1 = local +x)."""
        X, Y = self.w(lx, ly)
        ang = side * self.rng.uniform(0.55, 0.85)
        yaw = self.yaw + PI + ang
        self.ctx.queue(X, Y, yaw, n, spacing=0.72, seed=f'food{self.idx}')
        self.queue_pts.extend(self.ctx.people[-n:])

    def block(self, lx, ly, sx, sy):
        X, Y = self.w(lx, ly)
        self.ctx.block_box(X, Y, sx, sy, self.yaw)

    # -- signage --------------------------------------------------------------------------------------------------------
    def fascia(self, word, lx, ly, z, w, h, panel, letters, size, font='black', depth=0.16):
        """A sign board (centre lx, ly, z) with the stall's word in big 3D letters on its front."""
        self.mb.box((lx, ly, z), (w, depth, h), panel)
        self.text(word, lx, ly - depth / 2 - 0.03, z - size * 0.36, size, letters, font=font, maxw=w * 0.88)

    def plate(self, lx, ly, z):
        """The small 'Food Corner N' plate on a corner."""
        self.mb.box((lx, ly, z), (1.0, 0.04, 0.24), 'paint:#141414')
        self.mb.box((lx, ly - 0.022, z + 0.105), (1.0, 0.006, 0.02), 'emit:#ffb347:6')
        self.text(self.p['name'], lx, ly - 0.035, z - 0.06, 0.14, 'emit:#ffffff:5', font='bold', maxw=0.9, extrude=0.005)

    def menu(self, lx, ly, items, accent, rot=0.0):
        """A free-standing back-lit menu board (item names only)."""
        mb = self.mb
        with mb.at(lx, ly, 0.0, rot_z=rot):
            for dx in (-0.6, 0.6):
                mb.box_base((dx, 0.0, 0.0), (0.07, 0.07, 2.3), 'metal_dark')
                mb.box_base((dx, 0.0, 0.0), (0.12, 0.45, 0.04), 'metal_dark')
            mb.box((0, 0.0, 1.5), (1.32, 0.09, 1.6), 'metal_dark')
            mb.box((0, -0.05, 1.45), (1.2, 0.012, 1.4), 'emit:#fff1dc:3.2')
            mb.box((0, -0.05, 2.2), (1.32, 0.03, 0.2), f'emit:{accent}:6')
        X, Y = self.w(lx, ly)
        dx, dy = math.sin(self.yaw + rot) * 0.07, -math.cos(self.yaw + rot) * 0.07
        lines = items.split('\n')
        size = min(0.14, 1.25 / (len(lines) * 1.25))
        ob = self.ctx.text(items, (X + dx, Y + dy, 1.98), size, 'paint:#1d1d1d', rot_z=self.yaw + rot, col=SIGNS, font_name='condensed', extrude=0.004)
        ob.data.space_line = 1.25
        _fit(ob, 1.08)
        self.block(lx, ly, 1.4, 0.5)


def _fit(ob, maxw):
    if not maxw:
        return
    try:
        bpy.context.view_layer.update()
        w = ob.dimensions.x
        if w > maxw > 0:
            s = maxw / w
            ob.scale = (s, s, s)
    except Exception as ex:  # never fatal: the sign is merely a little wide
        print(f'NOTE food: could not measure text ({ex})')


# ----------------------------------------------------------------------------------------------------------------------
# the ten stalls
# ----------------------------------------------------------------------------------------------------------------------
def _interior_kit(st, x0, x1, yb, zf, roof, hood_on=True, appliances=('griddle', 'fryer')):
    """The kitchen line along the back wall (yb = inner face of the back wall)."""
    mb = st.mb
    x = x0 + 0.5
    with mb.at(0, 0, zf):
        for a in appliances:
            if a == 'griddle':
                griddle(mb, x + 0.45, yb - 0.37, 0.9)
                x += 0.95
            elif a == 'fryer':
                fryer(mb, x + 0.25, yb - 0.37)
                x += 0.52
            elif a == 'bench':
                mb.box_base((x + 0.6, yb - 0.33, 0.0), (1.2, 0.64, 0.88), 'steel')
                mb.box_base((x + 0.6, yb - 0.33, 0.88), (1.22, 0.66, 0.03), 'steel')
                x += 1.25
        if x < x1 - 1.2:
            mb.box_base(((x + x1 - 0.2) / 2, yb - 0.33, 0.0), (x1 - 0.2 - x, 0.64, 0.9), 'steel')
            mb.box_base(((x + x1 - 0.2) / 2, yb - 0.33, 0.9), (x1 - 0.2 - x, 0.66, 0.03), 'chrome')
        # shelf with boxes and bottles above the line
        mb.box((x0 + (x1 - x0) / 2, yb - 0.15, 1.75), (x1 - x0 - 0.3, 0.28, 0.03), 'steel')
        for k in range(int((x1 - x0 - 0.6) / 0.32)):
            if st.rng.random() < 0.7:
                c = st.rng.choice(('#c94b2a', '#f1e7cf', '#2f6fb0', '#e8b030', '#3c8a46'))
                mb.box_base((x0 + 0.35 + k * 0.32, yb - 0.15, 1.765), (0.24, 0.22, 0.16 + st.rng.random() * 0.14), f'matte:{c}')
    if hood_on:
        hood(mb, x0 + 0.3, min(x1 - 0.3, x0 + 2.4), yb, zf + 1.85, 0.8, roof)


def stall_container(st, word, color, items, accent, letters, kind='burgers'):
    """A 20 ft container with a serving hatch whose flap is propped up as an awning, a light box on the roof."""
    mb, rng = st.mb, st.rng
    L, D, H, z0 = 6.06, 2.44, 2.59, 0.18
    x0, x1, y0, y1 = -L / 2, L / 2, -0.2, -0.2 + D
    cmat = f'container:{color}:{st.deg}'
    dark = 'paint:#232323' if color != '#1b1b1d' else 'paint:#101011'
    # blocks it stands on
    for x in (x0 + 0.3, x1 - 0.3):
        for y in (y0 + 0.3, y1 - 0.3):
            mb.box_base((x, y, 0.0), (0.4, 0.4, z0), 'concrete')
    hx0, hx1, hz0, hz1 = -2.35, 2.35, z0 + 1.0, z0 + 2.2
    walls_hatch(mb, x0, x1, y0, y1, z0 + 0.1, z0 + H, hx0, hx1, hz0, hz1, cmat, t=0.05, floor='paint:#3a3a3a', lining='food.tiles')
    # corner posts and rails, corner castings
    for x in (x0, x1):
        for y in (y0, y1):
            mb.box_base((x - 0.06 * (1 if x > 0 else -1), y - 0.06 * (1 if y > 0 else -1), z0), (0.16, 0.16, H), dark)
            for z in (z0 + 0.09, z0 + H - 0.09):
                mb.box((x - 0.06 * (1 if x > 0 else -1), y - 0.06 * (1 if y > 0 else -1), z), (0.18, 0.18, 0.18), 'metal_dark')
    for y in (y0 - 0.01, y1 + 0.01):
        mb.box((0, y, z0 + 0.08), (L, 0.06, 0.16), dark)
        mb.box((0, y, z0 + H - 0.08), (L, 0.06, 0.16), dark)
    # doors with locking bars on the +x end
    for k in range(4):
        yy = y0 + 0.35 + k * 0.58
        mb.tube((x1 + 0.04, yy, z0 + 0.2), (x1 + 0.04, yy, z0 + H - 0.2), 0.022, 'steel', segs=6)
        mb.box((x1 + 0.05, yy, z0 + 1.2), (0.04, 0.1, 0.18), 'metal_dark')
    # hatch frame, the outer shelf and the flap awning
    mb.box((0, y0 - 0.03, hz0 - 0.02), (hx1 - hx0 + 0.12, 0.06, 0.06), 'chrome')
    mb.box((0, y0 - 0.25, hz0 - 0.03), (hx1 - hx0, 0.45, 0.045), 'steel')
    for x in (hx0 + 0.3, 0.0, hx1 - 0.3):
        mb.tube((x, y0 - 0.02, hz0 - 0.4), (x, y0 - 0.42, hz0 - 0.06), 0.018, 'steel', segs=6)
    yo, zo = flap(mb, hx0 - 0.05, hx1 + 0.05, y0 - 0.03, hz1 + 0.02, 1.35, 12.0, cmat)
    festoon(mb, (hx0, yo + 0.05, zo - 0.06), (hx1, yo + 0.05, zo - 0.06), 0.12, step=0.45, r=0.035, drop=0.06)
    # sauces, napkins on the outer shelf; till inside
    counter(mb, rng, hx0 + 0.2, hx1 - 0.2, y0 + 0.42, 0.55, z0 + 1.0, 'steel', 'steel', items=True)
    _interior_kit(st, x0 + 0.1, x1 - 0.1, y1 - 0.07, z0 + 0.1, z0 + H, appliances=('griddle', 'fryer', 'fryer') if kind == 'burgers' else ('bench', 'griddle'))
    if kind == 'noodles':
        with mb.at(0, 0, z0 + 0.1):
            for k, wx in enumerate((-2.0, -1.3)):
                mb.cyl((wx, y1 - 0.45, 0.9), 0.2, 0.06, 'metal_dark', segs=14)
                mb.torus((wx, y1 - 0.45, 0.97), 0.11, 0.02, 'emit:#4f8dff:8', segs=14, rsegs=5)
                mb.lathe([(0.04, 0.0), (0.2, 0.05), (0.31, 0.15), (0.34, 0.2)], (wx, y1 - 0.45, 0.99), 'metal_dark', segs=18)
                mb.tube((wx + 0.3, y1 - 0.45, 1.17), (wx + 0.62, y1 - 0.5, 1.2), 0.018, 'wood_dark', segs=6)
    # roof light box
    st.fascia(word, 0.0, y0 + 0.5, z0 + H + 0.75, 5.2, 1.05, 'paint:#141414', letters, 0.78)
    for x in (-2.2, 2.2):
        mb.box_base((x, y0 + 0.5, z0 + H), (0.08, 0.08, 0.24), 'metal_dark')
    st.plate(-2.45, y0 - 0.06, z0 + 0.62)
    # a drinks fridge by the right end, menu by the left, crates and gas behind
    fridge(mb, x1 + 0.55, y0 + 0.55, body='paint:#d9d9d6')
    st.menu(x0 - 1.0, y0 - 0.2, items, accent, rot=0.25)
    crates(mb, rng, x0 + 0.2, y1 + 0.45, 7)
    gas(mb, x1 - 1.4, y1 + 0.35, 3)
    handwash(mb, x1 + 0.6, y1 - 0.6, rot=0.0)
    if kind == 'noodles':
        # a string of red paper lanterns along the front
        for k in range(7):
            lx = -2.7 + k * 0.9
            mb.tube((lx, yo + 0.1, zo - 0.05), (lx, yo + 0.1, zo - 0.25), 0.006, 'rubber', segs=4)
            mb.sphere((lx, yo + 0.1, zo - 0.45), 0.2, 'food.lantern', segs=12, rings=8, scale=(1.0, 1.0, 1.15))
            mb.cyl((lx, yo + 0.1, zo - 0.7), 0.08, 0.04, 'paint:#1a1a1a', segs=8)
            mb.cyl((lx, yo + 0.1, zo - 0.24), 0.08, 0.04, 'paint:#1a1a1a', segs=8)
    st.block(0.0, (y0 + y1) / 2 + 0.2, L + 2.6, D + 1.4)
    st.staff([-1.6, -0.2, 1.3][: 2 + (rng.random() < 0.6)], y0 + 1.15, z=z0 + 0.1)
    st.light(0.0, y0 - 0.75, hz1 - 0.15, 1400)
    st.light(0.0, y1 - 1.1, z0 + H - 0.35, 500, color=(1.0, 0.85, 0.7))
    return y0 - 0.6


def stall_hut(st, word, items, accent, roof='shingle', paint='#1e3d2f', letters='emit:#fff0c8:8', oven=False, W=8.0):
    """A timber-frame hut, planked sides and back, a long counter, a pitched roof with a deep overhang."""
    mb, rng = st.mb, st.rng
    x0, x1, y0, y1 = -W / 2, W / 2, -2.0, 2.0
    ze, zr = 2.8, 3.9
    mb.box_base((0, 0, 0.0), (W + 0.3, 4.3, 0.12), 'deck')
    posts = [x0, x0 + W / 3, x1 - W / 3, x1]
    for x in posts:
        for y in (y0, y1):
            post(mb, x, y, 0.12, ze, 0.14, 'wood_dark')
    for x in (x0, x1):
        post(mb, x, 0.0, 0.12, ze, 0.12, 'wood_dark')
    mb.box((0, y0, ze - 0.08), (W + 0.14, 0.14, 0.16), 'wood_dark')
    mb.box((0, y1, ze - 0.08), (W + 0.14, 0.14, 0.16), 'wood_dark')
    # planked back and sides (the 'wood' material shows the boards), a painted skirt in front
    mb.box((0, y1 - 0.04, (ze + 0.12) / 2), (W, 0.06, ze - 0.12), 'wood')
    for x in (x0 + 0.03, x1 - 0.03):
        mb.box((x, 0.0, (ze + 0.12) / 2), (0.06, y1 - y0, ze - 0.12), 'wood')
    if roof == 'shingle':
        gable(mb, x0, x1, y0, y1, ze, zr, 0.55, 'food.shingle', end_mat='wood_dark')
    else:
        gable(mb, x0, x1, y0, y1, ze, zr + 0.2, 0.45, 'canvas', t=0.03, end_mat='canvas', ridge_mat='wood_dark')
    # front counter
    counter(mb, rng, x0 + 0.1, x1 - 0.1, y0 + 0.35, 0.6, 1.05, f'paint:{paint}', 'wood_light')
    for x in (x0 + 0.1, x1 - 0.1):
        mb.box_base((x, y0 + 0.35, 0.12), (0.1, 0.62, 0.92), 'wood_dark')
    # fascia under the front eave
    st.fascia(word, 0.0, y0 - 0.12, ze - 0.36, W - 0.4, 0.62, f'paint:{paint}', letters, 0.5)
    festoon(mb, (x0 - 0.4, y0 - 0.5, ze - 0.36), (x1 + 0.4, y0 - 0.5, ze - 0.36), 0.22, step=0.5, r=0.04)
    st.plate(x0 + 0.75, y0 - 0.2, 0.75)
    yb = y1 - 0.08
    if oven:
        ox, oy = x1 - 1.25, y1 - 1.05
        mb.box_base((ox, oy, 0.12), (1.7, 1.6, 0.95), 'food.oven')
        mb.sphere((ox, oy, 1.07), 0.82, 'food.oven', segs=24, rings=8, cut_below=0.0, scale=(1, 1, 0.82))
        mb.torus((ox, oy - 0.8, 1.07), 0.32, 0.07, 'food.oven', segs=12, rsegs=6, arc=PI, axis='Y')
        arc = [(ox + 0.3 * math.cos(PI * k / 12), oy - 0.82, 1.07 + 0.3 * math.sin(PI * k / 12)) for k in range(13)]
        mb.poly(list(reversed(arc)), 'food.embers')
        mb.box((ox, oy - 0.88, 1.04), (0.8, 0.14, 0.05), 'food.oven')
        mb.cyl((ox, oy - 0.3, 1.6), 0.11, zr + 1.2 - 1.6, 'metal_dark', segs=12)
        mb.cyl((ox, oy - 0.3, zr + 1.2), 0.22, 0.12, 'metal_dark', segs=12, r_top=0.04)
        # a peel and wood logs
        mb.tube((ox - 1.0, oy - 0.5, 0.12), (ox - 0.9, oy - 0.55, 1.7), 0.015, 'wood_light', segs=6)
        mb.box((ox - 0.9, oy - 0.62, 1.8), (0.32, 0.02, 0.34), 'wood_light')
        for k in range(9):
            mb.tube((ox - 0.5 + (k % 3) * 0.12, oy + 0.6, 0.18 + (k // 3) * 0.11), (ox + 0.5, oy + 0.6, 0.18 + (k // 3) * 0.11), 0.05, 'bark', segs=7, caps=True)
        # prep bench with pizzas
        mb.box_base((x0 + 2.0, yb - 0.35, 0.12), (3.0, 0.66, 0.9), 'steel')
        for k in range(4):
            px = x0 + 0.85 + k * 0.72
            mb.cyl((px, yb - 0.35, 1.02), 0.17, 0.015, 'matte:#e2b26b', segs=16)
            mb.cyl((px, yb - 0.35, 1.035), 0.145, 0.006, 'matte:#b63b22', segs=16)
            for j in range(4):
                a = j * 1.6 + k
                mb.cyl((px + 0.07 * math.cos(a), yb - 0.35 + 0.07 * math.sin(a), 1.04), 0.03, 0.006, 'matte:#f2e6c0', segs=6)
        for k in range(2):
            mb.box_base((x0 + 0.35, yb - 1.0 - k * 0.45, 0.12), (0.4, 0.3, 0.55), 'matte:#e9e0c8', rot_z=0.2 * k)
    else:
        # doughnut line: fryer, a long bench with trays of doughnuts, a sugar tub
        fryer(mb, x0 + 0.6, yb - 0.37, z=0.12)
        fryer(mb, x0 + 1.15, yb - 0.37, z=0.12)
        mb.box_base((x0 + 3.6, yb - 0.35, 0.12), (3.8, 0.66, 0.9), 'steel')
        for t in range(4):
            tx = x0 + 2.1 + t * 0.95
            mb.box_base((tx, yb - 0.35, 1.02), (0.8, 0.5, 0.025), 'steel')
            for i in range(5):
                for j in range(3):
                    glaze = ('matte:#c98a46', 'matte:#f2a0c0', 'matte:#5a3420', 'matte:#f4efe6')[(i + j + t) % 4]
                    mb.torus((tx - 0.32 + i * 0.16, yb - 0.5 + j * 0.15, 1.07), 0.05, 0.026, glaze, segs=10, rsegs=6)
        # glass display case on the counter with more
        mb.box_base((x1 - 1.4, y0 + 0.4, 1.05), (1.5, 0.5, 0.04), 'steel')
        mb.box((x1 - 1.4, y0 + 0.4, 1.3), (1.5, 0.5, 0.45), 'glass')
        mb.box((x1 - 1.4, y0 + 0.4, 1.52), (1.5, 0.5, 0.02), 'emit:#fff4e0:5')
        for i in range(8):
            mb.torus((x1 - 2.0 + i * 0.17, y0 + 0.4, 1.12), 0.055, 0.028, 'matte:#d0884a' if i % 2 else 'matte:#e98cb4', segs=10, rsegs=6)
    fridge(mb, (x0 + 3.9) if oven else (x1 - 0.45), yb - 0.4, body='paint:#e6e6e2')
    st.menu(x1 + 0.95, y0 - 0.35, items, accent, rot=-0.25)
    crates(mb, rng, x0 + 0.4, y1 + 0.45, 6)
    gas(mb, x1 - 1.0, y1 + 0.35, 2)
    handwash(mb, x0 - 0.55, y1 - 0.6)
    st.block(0.0, 0.2, W + 1.2, 4.8)
    st.staff([-2.4, -0.6, 1.2, 2.6][: 3 + (rng.random() < 0.4)], y0 + 1.15, z=0.12)
    st.light(-W / 4, y0 - 0.35, ze - 0.8, 900)
    st.light(W / 4, y0 - 0.35, ze - 0.8, 900)
    st.light(0.0, 0.8, ze + 0.2, 450, color=(1.0, 0.82, 0.62))
    return y0 - 0.2


def stall_market(st, word, items, accent):
    """LANGOSI: a steel-frame market stall under a red and white striped pitched canopy with a scalloped valance."""
    mb, rng = st.mb, st.rng
    W = 7.0
    x0, x1, y0, y1 = -W / 2, W / 2, -1.6, 1.8
    ze, zr = 2.35, 3.05
    stripes = f'stripes:#f4efe4:#c62a24:0.35:{st.deg}'
    mb.box_base((0, 0.1, 0.0), (W + 0.2, 3.7, 0.08), 'paint:#2e2e2e')
    for x in (x0, 0.0, x1):
        for y in (y0, y1):
            mb.cyl((x, y, 0.08), 0.035, ze - 0.08, 'metal', segs=8)
    for y in (y0, y1):
        mb.tube((x0, y, ze), (x1, y, ze), 0.03, 'metal', segs=8)
    gable(mb, x0, x1, y0, y1, ze, zr, 0.18, stripes, t=0.02, end_mat=stripes, ridge_mat='metal')
    # scalloped valance on the front and the back
    for yy in (y0 - 0.18 - 0.005,):
        n = int((W + 0.36) / 0.35)
        for k in range(n):
            xa = x0 - 0.18 + k * (W + 0.36) / n
            xb = xa + (W + 0.36) / n
            c = 'tarp:#c62a24' if k % 2 else 'tarp:#f4efe4'
            mb.poly([(xa, yy, ze - 0.05), (xb, yy, ze - 0.05), (xb, yy, ze - 0.3), ((xa + xb) / 2, yy, ze - 0.48), (xa, yy, ze - 0.3)][::-1], c)
    # striped back and side walls (tarp)
    mb.box((0, y1 + 0.02, ze / 2 + 0.04), (W, 0.02, ze - 0.08), stripes)
    for x in (x0 - 0.02, x1 + 0.02):
        mb.box((x, 0.1, ze / 2 + 0.04), (0.02, y1 - y0, ze - 0.08), stripes)
    # counter with a glass display of langosi
    counter(mb, rng, x0 + 0.15, x1 - 0.15, y0 + 0.35, 0.6, 1.0, 'paint:#f4efe4', 'wood_light')
    mb.box_base((-1.2, y0 + 0.42, 1.0), (1.8, 0.42, 0.04), 'steel')
    mb.box((-1.2, y0 + 0.42, 1.23), (1.8, 0.42, 0.4), 'glass')
    mb.box((-1.2, y0 + 0.42, 1.44), (1.8, 0.42, 0.02), 'emit:#fff4e0:5')
    for k in range(6):
        mb.sphere((-1.85 + k * 0.26, y0 + 0.42, 1.07), 0.12, 'matte:#d9a050', segs=12, rings=4, cut_below=0.0, scale=(1, 1, 0.25))
    # two big frying pots on gas burners, a dough bench
    for k, px in enumerate((-2.2, -1.2)):
        mb.cyl((px, y1 - 0.55, 0.08), 0.28, 0.62, 'metal_dark', segs=14)
        mb.cyl((px, y1 - 0.55, 0.7), 0.36, 0.32, 'steel', segs=20)
        mb.cyl((px, y1 - 0.55, 1.0), 0.33, 0.01, 'paint:#b9842a', segs=20)
        mb.tube((px + 0.36, y1 - 0.55, 0.9), (px + 0.55, y1 - 0.55, 0.92), 0.02, 'metal_dark', segs=6)
        mb.polyline([(px, y1 - 0.3, 0.2), (px + 0.3, y1 + 0.1, 0.06), (1.6 + k * 0.36, y1 + 0.45, 0.55)], 0.012, 'paint:#e07020', segs=5)
    mb.box_base((1.2, y1 - 0.45, 0.08), (2.2, 0.7, 0.85), 'steel')
    mb.box_base((1.2, y1 - 0.45, 0.93), (2.2, 0.72, 0.04), 'wood_light')
    for k in range(5):
        mb.sphere((0.4 + k * 0.38, y1 - 0.45, 0.97), 0.1, 'matte:#efe2c2', segs=10, rings=4, cut_below=0.0, scale=(1, 1, 0.6))
    hood(mb, -2.6, -0.8, y1 - 0.05, 1.95, 0.85, zr)
    # the sign: a light box hanging from the front beam
    st.fascia(word, 0.0, y0 - 0.25, ze + 0.55, 4.6, 0.8, 'emit:#fff6e6:4.5', 'paint:#9c1b1b', 0.56, depth=0.12)
    for x in (-2.0, 2.0):
        mb.tube((x, y0 - 0.25, ze + 0.95), (x, y0 - 0.05, ze + 0.35), 0.015, 'metal_dark', segs=4)
    festoon(mb, (x0 - 0.18, y0 - 0.25, ze - 0.05), (x1 + 0.18, y0 - 0.25, ze - 0.05), 0.2, step=0.45, r=0.04)
    st.plate(x1 - 0.7, y0 - 0.02, 0.6)
    st.menu(x0 - 1.0, y0 - 0.3, items, accent, rot=0.25)
    crates(mb, rng, x1 - 1.8, y1 + 0.45, 6)
    gas(mb, 1.6, y1 + 0.45, 2, color='#d8582c')
    handwash(mb, x1 + 0.55, y1 - 0.5)
    fridge(mb, x1 + 0.5, y0 + 0.5)
    st.block(0.0, 0.3, W + 2.0, 4.2)
    st.staff([-1.8, 0.0, 1.6][: 2 + (rng.random() < 0.7)], y0 + 1.1, z=0.08)
    st.light(0.0, y0 - 0.45, ze - 0.15, 1300)
    st.light(0.0, 0.8, ze, 400, color=(1.0, 0.82, 0.62))
    return y0 - 0.2


def stall_grill(st, word, items, accent):
    """GRILL & MICI: an open gazebo with a dark canvas roof, a long charcoal grill with mici behind the counter."""
    mb, rng = st.mb, st.rng
    W = 7.0
    x0, x1, y0, y1 = -W / 2, W / 2, -2.0, 2.0
    ze, za = 2.5, 3.8
    mb.box_base((0, 0, 0.0), (W + 0.3, 4.3, 0.1), 'deck')
    for x in (x0, 0.0, x1):
        for y in (y0, y1):
            mb.box_base((x, y, 0.1), (0.06, 0.06, ze - 0.1), 'metal_dark')
            mb.box_base((x, y, 0.1), (0.25, 0.25, 0.012), 'metal_dark')
    for y in (y0, y1):
        mb.tube((x0, y, ze), (x1, y, ze), 0.035, 'metal_dark', segs=6)
    for x in (x0, x1):
        mb.tube((x, y0, ze), (x, y1, ze), 0.035, 'metal_dark', segs=6)
    pyramid(mb, x0 - 0.15, 0.0, y0 - 0.15, y1 + 0.15, ze, za, 'tarp:#2b2522')
    pyramid(mb, 0.0, x1 + 0.15, y0 - 0.15, y1 + 0.15, ze, za, 'tarp:#2b2522')
    # valance around the roof edge
    mb.box((0, y0 - 0.16, ze - 0.14), (W + 0.3, 0.02, 0.3), 'tarp:#2b2522')
    mb.box((0, y1 + 0.16, ze - 0.14), (W + 0.3, 0.02, 0.3), 'tarp:#2b2522')
    mb.box((0, y1 + 0.02, ze / 2 + 0.05), (W, 0.02, ze - 0.1), 'canvas')
    # guy ropes and pegs
    for x, y, dx, dy in ((x0, y0, -0.9, -0.9), (x1, y0, 0.9, -0.9), (x0, y1, -0.9, 0.9), (x1, y1, 0.9, 0.9)):
        mb.tube((x, y, ze), (x + dx, y + dy, 0.0), 0.006, 'matte:#e9e2cf', segs=4)
        mb.cyl((x + dx, y + dy, 0.0), 0.02, 0.12, 'metal', segs=5)
    # counter in front, the grill trough right behind it, a smoke hood over it
    counter(mb, rng, x0 + 0.1, x1 - 0.1, y0 + 0.3, 0.55, 1.05, 'wood_dark', 'wood')
    gx0, gx1, gy = -2.6, 1.0, y0 + 1.15
    for x in (gx0 + 0.1, gx1 - 0.1):
        for y in (gy - 0.3, gy + 0.3):
            mb.tube((x, y, 0.1), (x, y, 0.8), 0.025, 'metal_dark', segs=6)
    mb.box_base(((gx0 + gx1) / 2, gy, 0.8), (gx1 - gx0, 0.72, 0.26), 'metal_dark')
    mb.box_base(((gx0 + gx1) / 2, gy, 0.96), (gx1 - gx0 - 0.1, 0.62, 0.05), 'food.embers')
    for k in range(int((gx1 - gx0) / 0.09)):
        x = gx0 + 0.06 + k * 0.09
        mb.tube((x, gy - 0.32, 1.05), (x, gy + 0.32, 1.05), 0.007, 'steel', segs=4)
    for k in range(34):
        x = gx0 + 0.15 + (k % 17) * 0.2 + rng.uniform(-0.02, 0.02)
        y = gy - 0.15 + (k // 17) * 0.3
        mb.tube((x, y - 0.05, 1.08), (x, y + 0.05, 1.08), 0.022, 'matte:#5e3018', segs=7, caps=True)
    for k in range(6):
        x = gx0 + 0.3 + k * 0.5
        mb.tube((x, gy + 0.2, 1.08), (x + 0.22, gy + 0.2, 1.08), 0.02, 'matte:#7a3a22', segs=7, caps=True)
    hood(mb, gx0 - 0.1, gx1 + 0.1, gy + 0.45, 1.85, 0.95, za - 0.3)
    # a bread bin, mustard tubs, a charcoal stack
    for k in range(3):
        mb.cyl((1.5 + k * 0.26, y0 + 0.4, 1.05), 0.1, 0.12, 'plastic:#e8b30f', segs=12)
    mb.box_base((2.4, y0 + 0.3, 1.05), (0.5, 0.36, 0.2), 'wood_light')
    for k in range(6):
        mb.box_base((x1 - 0.5, y1 - 0.5 - (k % 3) * 0.35, (k // 3) * 0.3 + 0.1), (0.6, 0.34, 0.3), 'matte:#2c2c2c')
    # a barrel smoker by the side
    mb.tube((x1 + 0.6, y0 + 0.8, 0.85), (x1 + 0.6, y0 + 2.0, 0.85), 0.32, 'metal_dark', segs=16, caps=True)
    for y in (y0 + 0.9, y0 + 1.9):
        mb.tube((x1 + 0.35, y, 0.0), (x1 + 0.6, y, 0.6), 0.025, 'metal_dark', segs=6)
        mb.tube((x1 + 0.85, y, 0.0), (x1 + 0.6, y, 0.6), 0.025, 'metal_dark', segs=6)
    mb.cyl((x1 + 0.6, y0 + 1.9, 1.1), 0.07, 0.8, 'metal_dark', segs=10)
    # the sign board on top of the front beam
    st.fascia(word, 0.0, y0 - 0.2, ze + 0.5, 5.6, 0.72, 'wood_dark', 'neon:#ff7a2a:13', 0.52, depth=0.12)
    for x in (-2.3, 2.3):
        mb.box_base((x, y0 - 0.12, ze - 0.05), (0.05, 0.05, 0.25), 'metal_dark')
    st.plate(x0 + 0.7, y0 - 0.02, 0.62)
    st.menu(x0 - 1.05, y0 - 0.2, items, accent, rot=0.25)
    gas(mb, x0 + 0.3, y1 + 0.45, 2)
    crates(mb, rng, 0.4, y1 + 0.45, 5)
    handwash(mb, x1 + 0.55, y1 + 0.2)
    fridge(mb, x1 - 0.5, y1 - 0.45, body='paint:#c62222', head='emit:#ffffff:5')
    st.block(0.0, 0.2, W + 2.0, 4.8)
    st.staff([-1.8, -0.3, 1.5][: 2 + (rng.random() < 0.8)], gy + 0.75, z=0.1)
    st.light(-1.5, y0 - 0.3, ze - 0.2, 1100)
    st.light(1.5, y0 - 0.3, ze - 0.2, 1100)
    st.light(-0.8, gy, 1.7, 250, color=(1.0, 0.45, 0.15), radius=0.4)
    return y0 - 0.1


def _rr_ring(D, H, zb, rb, rt, n=4, open_at=None):
    """A rounded-rectangle section in (y, z): bottom corners radius rb, top corners rt. With open_at = (z0, z1) it is an
    open path from the front (y = -D/2) at z0 down, round the back and over the top back to the front at z1."""
    hy = D / 2
    pts = []

    def arc(cy, cz, r, a0, a1):
        for k in range(n + 1):
            a = a0 + (a1 - a0) * k / n
            pts.append((cy + r * math.cos(a), cz + r * math.sin(a)))
    if open_at:
        pts.append((-hy, open_at[0]))
    arc(-hy + rb, zb + rb, rb, PI, 1.5 * PI)
    arc(hy - rb, zb + rb, rb, 1.5 * PI, 2 * PI)
    arc(hy - rt, zb + H - rt, rt, 0.0, 0.5 * PI)
    arc(-hy + rt, zb + H - rt, rt, 0.5 * PI, PI)
    if open_at:
        pts.append((-hy, open_at[1]))
    return pts


def stall_trailer(st, word, items, accent):
    """KURTOS: a rounded polished aluminium trailer with a lit hatch, a flap awning, a spit oven on the counter."""
    mb, rng = st.mb, st.rng
    D, H, zb = 2.3, 2.45, 0.5
    xm0, xm1, xe = -2.0, 2.0, 3.5
    hz0, hz1 = zb + 0.95, zb + 1.95
    yc = 0.6

    def ring(x, f=1.0, open_at=None):
        out = []
        for y, z in _rr_ring(D, H, zb, 0.12, 0.6, 5, open_at):
            out.append((x, yc + y * f, zb + (z - zb) * (0.28 + 0.72 * f)))
        return out
    a = ring(xm0, open_at=(hz0, hz1))
    b = ring(xm1, open_at=(hz0, hz1))
    strip(mb, a, b, 'food.alu')
    for sgn in (-1, 1):
        rings = []
        xs = xm1 if sgn > 0 else xm0
        for k in range(8):
            t = k / 7
            f = math.sqrt(max(0.0, 1.0 - (t * 0.96) ** 2))
            rings.append(ring(xs + sgn * (xe - abs(xs)) * t, f))
        if sgn < 0:
            rings = [r[::-1] for r in rings]
        mb.loft(rings, 'food.alu', cap_end=True)
    # the hatch: frame, inner floor, interior, counter
    mb.box((0, yc - D / 2 - 0.02, hz0), (xm1 - xm0, 0.06, 0.05), 'chrome')
    mb.box((0, yc - D / 2 - 0.02, hz1), (xm1 - xm0, 0.06, 0.05), 'chrome')
    mb.box((0, yc, zb + 0.06), (xm1 - xm0 + 1.0, D - 0.1, 0.1), 'paint:#3a3a3a')
    mb.box((0, yc + D / 2 - 0.1, zb + 1.2), (xm1 - xm0 + 0.6, 0.02, 2.0), 'food.interior')
    for x in (xm0 + 0.02, xm1 - 0.02):
        mb.box((x, yc, zb + 1.2), (0.03, D - 0.1, 2.1), 'food.interior')
    counter(mb, rng, xm0 + 0.1, xm1 - 0.1, yc - D / 2 + 0.3, 0.45, hz0 + 0.02, 'steel', 'steel', items=True)
    mb.box((0, yc - D / 2 - 0.18, hz0 - 0.02), (xm1 - xm0, 0.36, 0.04), 'steel')
    # kurtos spit oven: a glowing box with the rolls turning on spits
    ox = 0.9
    mb.box_base((0.0, yc + 0.55, zb + 0.11), (3.7, 0.7, 0.84), 'steel')
    mb.box_base((ox, yc + 0.35, zb + 0.95), (1.1, 0.6, 0.6), 'steel')
    mb.box((ox, yc + 0.04, zb + 1.25), (0.95, 0.02, 0.45), 'glass')
    mb.box((ox, yc + 0.64, zb + 1.25), (0.95, 0.02, 0.45), 'emit:#ff8a2a:3')
    for k in range(3):
        y = yc + 0.35
        z = zb + 1.07 + k * 0.15
        mb.tube((ox - 0.5, y, z), (ox + 0.5, y, z), 0.01, 'chrome', segs=4)
        mb.tube((ox - 0.3, y, z), (ox + 0.3, y, z), 0.05, 'matte:#c9822f', segs=10, caps=True, r_end=0.04)
    for k in range(5):
        mb.tube((-1.4 + k * 0.2, yc + 0.2, zb + 1.0), (-1.4 + k * 0.2, yc + 0.5, zb + 1.0), 0.045, 'matte:#b87228', segs=10, caps=True, r_end=0.035)
    # wheels with fenders, A-frame, jockey wheel, steps, stabilisers
    for x in (-0.55, 0.55):
        for y in (yc - D / 2 + 0.12, yc + D / 2 - 0.12):
            wheel(mb, x, y, 0.36, 0.34, 0.2, side=-1 if y < yc else 1)
    mb.box((0, yc - D / 2 + 0.05, zb + 0.05), (1.9, 0.06, 0.25), 'chrome')
    mb.box((0, yc + D / 2 - 0.05, zb + 0.05), (1.9, 0.06, 0.25), 'chrome')
    mb.tube((xe - 0.2, yc - 0.6, zb), (xe + 1.3, yc, 0.45), 0.04, 'metal_dark', segs=6)
    mb.tube((xe - 0.2, yc + 0.6, zb), (xe + 1.3, yc, 0.45), 0.04, 'metal_dark', segs=6)
    mb.box((xe + 1.35, yc, 0.47), (0.25, 0.12, 0.1), 'metal_dark')
    mb.cyl((xe + 1.0, yc, 0.0), 0.04, 0.47, 'metal_dark', segs=6)
    mb.tube((xe + 0.9, yc, 0.08), (xe + 1.1, yc, 0.08), 0.08, 'rubber', segs=10, caps=True)
    mb.box_base((xe + 0.55, yc, zb), (0.5, 0.7, 0.32), 'paint:#2f2f2f')
    for x in (-xe + 0.6, xe - 0.6):
        for y in (yc - 0.8, yc + 0.8):
            mb.tube((x, y, zb), (x, y, 0.0), 0.03, 'metal_dark', segs=5)
            mb.box_base((x, y, 0.0), (0.18, 0.18, 0.02), 'metal_dark')
    # flap awning (alu) and a striped valance
    yo, zo = flap(mb, xm0 + 0.05, xm1 - 0.05, yc - D / 2 - 0.01, hz1 + 0.04, 1.3, 8.0, 'food.alu')
    mb.box((0, yo - 0.01, zo - 0.2), (xm1 - xm0 - 0.1, 0.02, 0.32), f'stripes:#ffffff:#e0407a:0.18:{st.deg}')
    festoon(mb, (xm0 + 0.1, yo + 0.1, zo - 0.05), (xm1 - 0.1, yo + 0.1, zo - 0.05), 0.1, step=0.4, r=0.035, drop=0.07)
    # sign on the roof: neon letters on a wooden board
    st.fascia(word, 0.0, yc, zb + H + 0.6, 4.4, 0.85, 'wood_dark', 'neon:#ff4fa3:13', 0.64, depth=0.14)
    for x in (-1.6, 1.6):
        mb.box_base((x, yc, zb + H - 0.05), (0.06, 0.06, 0.25), 'metal_dark')
    st.plate(xm0 + 0.65, yc - D / 2 - 0.03, hz0 - 0.32)
    st.menu(-xe - 0.5, yc - 1.3, items, accent, rot=0.35)
    crates(mb, rng, -xe + 0.2, yc + D / 2 + 0.6, 5)
    gas(mb, 1.8, yc + D / 2 + 0.45, 2)
    handwash(mb, -xe - 0.3, yc + 0.9)
    # steps up to the side door at the back
    for k in range(3):
        mb.box_base((-1.2, yc + D / 2 + 0.55 - k * 0.22, 0.0), (0.7, 0.25, 0.17 * (k + 1)), 'steel')
    st.block(0.0, yc, 2 * xe + 1.5, D + 0.6)
    st.staff([-0.9, 0.5][: 1 + (rng.random() < 0.85)], yc - 0.22, z=zb + 0.11)
    st.light(0.0, yo + 0.4, zo - 0.25, 1300)
    st.light(0.0, yc + 0.3, zb + H - 0.4, 500, color=(1.0, 0.85, 0.7))
    return yc - D / 2 - 0.5


def _cab(mb, xa, xb, D, yc, mat, glass_mat='glass_dark', nose_h=1.35, roof_h=2.55, zb=0.5):
    """A vehicle cab from xa (meets the box body) to xb (the bumper): side profile extruded across the width."""
    prof = [(xa, zb), (xb, zb), (xb + 0.05, zb + 0.65), (xb - 0.35, nose_h), (xb - 0.75, nose_h + 0.08), (xb - 1.05, roof_h - 0.05), (xa, roof_h)]
    left = [(x, yc - D / 2, z) for x, z in prof]
    right = [(x, yc + D / 2, z) for x, z in prof]
    mb.loft([left, right], mat, smooth=False, cap_start=True, cap_end=True)
    # windscreen and side windows
    p0, p1 = prof[4], prof[5]
    mb.quad((p0[0] + 0.02, yc - D / 2 + 0.12, p0[1] + 0.06), (p0[0] + 0.02, yc + D / 2 - 0.12, p0[1] + 0.06),
            (p1[0] + 0.03, yc + D / 2 - 0.12, p1[1] - 0.1), (p1[0] + 0.03, yc - D / 2 + 0.12, p1[1] - 0.1), glass_mat)
    for y in (yc - D / 2 - 0.006, yc + D / 2 + 0.006):
        mb.poly([(xa + 0.15, y, nose_h + 0.1), (p0[0] - 0.08, y, nose_h + 0.15), (p1[0] - 0.02, y, roof_h - 0.2), (xa + 0.15, y, roof_h - 0.2)], glass_mat)
    # bumper, grille, headlights
    mb.box((xb + 0.05, yc, zb + 0.12), (0.12, D + 0.05, 0.22), 'chrome')
    mb.box((xb + 0.04, yc, zb + 0.45), (0.04, D * 0.45, 0.3), 'chrome')
    for y in (yc - D / 2 + 0.3, yc + D / 2 - 0.3):
        mb.tube((xb + 0.02, y, zb + 0.5), (xb + 0.07, y, zb + 0.5), 0.1, 'emit:#fff2d0:5', segs=12, caps=True)
        mb.tube((xb - 0.1, y, zb + 0.2), (xb + 0.08, y, zb + 0.2), 0.05, 'emit:#ffb020:4', segs=8, caps=True)
    for y in (yc - D / 2 - 0.12, yc + D / 2 + 0.12):
        mb.box((xa + 0.3, y, nose_h + 0.3), (0.05, 0.05, 0.18), 'metal_dark')


def stall_truck(st, word, items, accent, color, stripe, letters, van=False):
    """TACOS: a step-van food truck. WAFFLES (van=True): a ribbed vintage van in pastel."""
    mb, rng = st.mb, st.rng
    D, zb = 2.3, 0.62
    yc = 0.5
    bx0, bx1 = (-3.1, 1.8) if not van else (-2.5, 1.5)
    zt = 3.05 if not van else 2.75
    hx0, hx1 = bx0 + 0.45, bx1 - 0.35
    hz0, hz1 = zb + 0.95, zb + 1.95
    body = f'paint:{color}' if not van else f'container:{color}:{st.deg}'
    walls_hatch(mb, bx0, bx1, yc - D / 2, yc + D / 2, zb + 0.1, zt, hx0, hx1, hz0, hz1, body, t=0.05, roof='paint:#e8e8e4', floor='paint:#3a3a3a', lining='food.tiles')
    # stripe along the side and the back, chassis, wheels
    mb.box(((bx0 + bx1) / 2, yc - D / 2 - 0.012, zb + 0.5), (bx1 - bx0, 0.012, 0.22), f'paint:{stripe}')
    mb.box(((bx0 + bx1) / 2, yc - D / 2 - 0.012, zt - 0.2), (bx1 - bx0, 0.012, 0.12), f'paint:{stripe}')
    mb.box(((bx0 + bx1) / 2 + 0.5, yc, zb - 0.12), (bx1 - bx0 + 1.6, D - 0.3, 0.24), 'metal_dark')
    xr, xf = bx0 + 0.9, bx1 + 1.2
    for x in (xr, xf):
        for y, s in ((yc - D / 2 + 0.15, -1), (yc + D / 2 - 0.15, 1)):
            wheel(mb, x, y, 0.42, 0.42, 0.26, side=s)
    for x in (xr,):
        mb.box((x, yc - D / 2 - 0.02, 0.9), (1.15, 0.04, 0.08), 'chrome')
    _cab(mb, bx1, bx1 + 1.75 if not van else bx1 + 1.45, D, yc, body,
         nose_h=1.35 if not van else 1.2, roof_h=zt - 0.35 if not van else zt - 0.1, zb=zb - 0.12)
    # hatch: frame, outer shelf, flap
    mb.box(((hx0 + hx1) / 2, yc - D / 2 - 0.03, hz0 - 0.02), (hx1 - hx0 + 0.1, 0.06, 0.06), 'chrome')
    mb.box(((hx0 + hx1) / 2, yc - D / 2 - 0.22, hz0 - 0.03), (hx1 - hx0, 0.4, 0.04), 'steel')
    yo, zo = flap(mb, hx0 - 0.05, hx1 + 0.05, yc - D / 2 - 0.03, hz1 + 0.03, 1.3, 10.0, body)
    festoon(mb, (hx0, yo + 0.05, zo - 0.06), (hx1, yo + 0.05, zo - 0.06), 0.12, step=0.42, r=0.035, drop=0.06)
    counter(mb, rng, hx0 + 0.15, hx1 - 0.15, yc - D / 2 + 0.38, 0.45, hz0 + 0.02, 'steel', 'steel')
    _interior_kit(st, bx0 + 0.1, bx1 - 0.1, yc + D / 2 - 0.07, zb + 0.1, zt, appliances=('griddle', 'bench') if not van else ('bench', 'bench'))
    if van:
        # waffle irons on the back bench
        for k in range(3):
            wx = bx0 + 0.6 + k * 0.5
            mb.box_base((wx, yc + D / 2 - 0.45, zb + 0.1 + 0.91), (0.34, 0.4, 0.1), 'metal_dark')
            mb.box_base((wx, yc + D / 2 - 0.45, zb + 0.1 + 1.01), (0.3, 0.36, 0.06), 'steel')
            mb.box((wx, yc + D / 2 - 0.7, zb + 1.06), (0.08, 0.04, 0.02), 'emit:#ff4030:6')
    # roof sign
    st.fascia(word, (bx0 + bx1) / 2, yc - 0.3, zt + 0.62, bx1 - bx0 - 0.4, 0.9, 'paint:#141414', letters, 0.68)
    for x in (bx0 + 0.8, bx1 - 0.8):
        mb.box_base((x, yc - 0.3, zt), (0.06, 0.06, 0.2), 'metal_dark')
    st.plate(bx0 + 0.65, yc - D / 2 - 0.03, zb + 0.82 if not van else zb + 0.7)
    st.menu(bx0 - 1.0, yc - D / 2 - 0.4, items, accent, rot=0.3)
    crates(mb, rng, bx0 + 0.3, yc + D / 2 + 0.55, 6)
    gas(mb, -0.2, yc + D / 2 + 0.4, 2)
    handwash(mb, bx0 - 0.5, yc + 0.6)
    mb.box_base((bx0 - 0.2, yc, 0.32), (0.32, 0.9, 0.05), 'steel')
    mb.box_base((bx0 - 0.02, yc, 0.0), (0.04, 0.9, 0.34), 'metal_dark')
    st.block((bx0 + bx1 + 1.6) / 2, yc, bx1 - bx0 + 3.4, D + 0.8)
    st.staff([hx0 + 0.8, (hx0 + hx1) / 2 + 0.2, hx1 - 0.7][: 2 + (rng.random() < 0.5)], yc - 0.2, z=zb + 0.1)
    st.light((hx0 + hx1) / 2, yo + 0.4, zo - 0.25, 1300)
    st.light((bx0 + bx1) / 2, yc + 0.3, zt - 0.35, 450, color=(1.0, 0.85, 0.7))
    return yc - D / 2 - 0.55


def stall_kiosk(st, word, items, accent):
    """INGHETATA: a pastel timber kiosk with a striped awning, a gelato display and a giant cone on the roof."""
    mb, rng = st.mb, st.rng
    W, Dk = 5.4, 3.0
    x0, x1, y0, y1 = -W / 2, W / 2, -1.2, 1.8
    zf, zt = 0.15, 2.75
    walls_hatch(mb, x0, x1, y0, y1, zf, zt, x0 + 0.4, x1 - 0.4, zf + 0.95, zf + 2.15, 'paint:#bfe1ee', t=0.08, roof='paint:#f6f2e8', floor='deck', lining='food.interior')
    # trim: corner boards, a cornice, a skirting
    for x in (x0, x1):
        for y in (y0, y1):
            mb.box_base((x, y, 0.0), (0.12, 0.12, zt + 0.1), 'paint:#f7f3ea')
    mb.box((0, (y0 + y1) / 2, zt + 0.08), (W + 0.3, Dk + 0.3, 0.16), 'paint:#f7f3ea')
    mb.box((0, y0 - 0.02, 0.12), (W, 0.04, 0.24), 'paint:#f7f3ea')
    # striped awning sloping out over the hatch
    a = math.radians(22)
    L = 1.5
    zh = zt - 0.05
    slab(mb, [(x0 - 0.1, y0 - L * math.cos(a), zh - L * math.sin(a)), (x1 + 0.1, y0 - L * math.cos(a), zh - L * math.sin(a)), (x1 + 0.1, y0, zh), (x0 - 0.1, y0, zh)], 0.02, f'stripes:#ffffff:#3a8fd0:0.3:{st.deg}')
    n = 15
    for k in range(n):
        xa = x0 - 0.1 + k * (W + 0.2) / n
        xb = xa + (W + 0.2) / n
        yy = y0 - L * math.cos(a) - 0.005
        zz = zh - L * math.sin(a)
        mb.poly([(xa, yy, zz), ((xa + xb) / 2, yy, zz - 0.2), (xb, yy, zz)], 'tarp:#3a8fd0' if k % 2 else 'tarp:#ffffff')
    for x in (x0 + 0.2, x1 - 0.2):
        mb.tube((x, y0, zh - 1.0), (x, y0 - L * math.cos(a) + 0.1, zh - L * math.sin(a) - 0.02), 0.015, 'chrome', segs=6)
    festoon(mb, (x0, y0 - L * math.cos(a) + 0.05, zh - L * math.sin(a) - 0.02), (x1, y0 - L * math.cos(a) + 0.05, zh - L * math.sin(a) - 0.02), 0.1, step=0.4, r=0.035, drop=0.05)
    # gelato display: a low freezer behind the hatch with a sloped glass front, tubs of colours
    hz0 = zf + 0.95
    mb.box_base((0, y0 + 0.45, zf), (W - 1.0, 0.75, hz0 - zf - 0.02), 'paint:#f4f4f2')
    for i in range(14):
        for j in range(2):
            mb.box_base((-1.95 + i * 0.3, y0 + 0.3 + j * 0.31, hz0 - 0.06), (0.27, 0.28, 0.06), 'food.gelato')
            mb.box_base((-1.95 + i * 0.3, y0 + 0.3 + j * 0.31, hz0), (0.27, 0.28, 0.045), 'food.gelato')
    mb.quad((-2.2, y0 + 0.08, hz0 + 0.02), (2.2, y0 + 0.08, hz0 + 0.02), (2.2, y0 + 0.5, hz0 + 0.42), (-2.2, y0 + 0.5, hz0 + 0.42), 'glass')
    mb.box((0, y0 + 0.62, hz0 + 0.44), (4.4, 0.24, 0.03), 'emit:#eaf4ff:6')
    for k in range(5):
        mb.cyl((-2.0 + k * 0.08, y0 - 0.1, hz0 + 0.02), 0.035, 0.16 + k * 0.02, 'matte:#d9a04e', segs=8, r_top=0.04)
    counter(mb, rng, x0 + 0.4, x1 - 0.4, y0 - 0.17, 0.3, hz0 + 0.02, 'paint:#f7f3ea', 'wood_light', sauces=False)
    # back: freezer chest, cone stacks, a sink
    mb.box_base((-1.5, y1 - 0.45, zf), (1.4, 0.7, 0.88), 'paint:#f4f4f2')
    mb.box_base((0.6, y1 - 0.4, zf), (1.8, 0.6, 0.9), 'steel')
    for k in range(6):
        mb.cyl((0.0 + k * 0.2, y1 - 0.4, zf + 0.9), 0.04, 0.35, 'matte:#d9a04e', segs=8, r_top=0.05)
    fridge(mb, x1 - 0.5, y1 - 0.42, w=0.6, d=0.55, h=1.85)
    # the giant cone on the roof
    cx, cy = 0.0, 0.4
    mb.box_base((cx, cy, zt + 0.16), (0.8, 0.8, 0.12), 'paint:#f7f3ea')
    mb.cyl((cx, cy, zt + 0.28), 0.06, 1.3, 'matte:#c98b45', segs=20, r_top=0.42)
    for k in range(18):
        a = k * PI / 9
        mb.tube((cx + 0.07 * math.cos(a), cy + 0.07 * math.sin(a), zt + 0.3), (cx + 0.42 * math.cos(a + 0.6), cy + 0.42 * math.sin(a + 0.6), zt + 1.56), 0.012, 'matte:#9c6430', segs=4)
    for z, c, r in ((zt + 1.78, '#f2a7c2', 0.46), (zt + 2.28, '#fff3d6', 0.42), (zt + 2.72, '#6b3a22', 0.36)):
        mb.sphere((cx, cy, z), r, f'paint:{c}', segs=20, rings=12, scale=(1, 1, 0.9))
    mb.sphere((cx + 0.05, cy - 0.05, zt + 3.1), 0.1, 'paint:#c0172e', segs=12, rings=8)
    X, Y = st.w(0.0, y0 - 0.12)
    tx, ty = st.w(cx, cy)
    st.ctx.spot(f'food_{st.idx:02d}_cone', (X, Y, zt + 0.25), (tx, ty, zt + 2.0), 600, color=(1.0, 0.86, 0.75), angle_deg=35.0, blend=0.5, col=COL)
    # the fascia under the cornice
    st.fascia(word, 0.0, y0 - 0.1, zt + 0.46, W - 0.6, 0.6, 'emit:#fff6ea:4', 'paint:#2f7fbf', 0.44, depth=0.08)
    st.plate(x1 - 0.65, y0 - 0.06, zf + 0.45)
    st.menu(x0 - 1.0, y0 - 0.3, items, accent, rot=0.25)
    crates(mb, rng, x0 + 0.2, y1 + 0.45, 4, colors=('#f2f2f2', '#2a6fb3'))
    handwash(mb, x1 + 0.6, y1 - 0.4)
    # a bench of two stools in front for children to climb on: no, keep the queue space clear
    st.block(0.0, (y0 + y1) / 2, W + 1.2, Dk + 0.8)
    st.staff([-1.0, 0.8][: 1 + (rng.random() < 0.9)], y0 + 1.15, z=zf)
    st.light(0.0, y0 - 0.9, zh - 0.55, 1200)
    st.light(0.0, 0.6, zt - 0.4, 400, color=(1.0, 0.88, 0.75))
    return y0 - 0.55


# what each stall is (by its layout key)
STALLS = {
    'Stand 1': ('container', dict(word='BURGERS', color='#b5422f', letters='emit:#ffcc33:8', accent='#ffcc33',
                                  items='CLASSIC BURGER\nCHEESEBURGER\nCHICKEN BURGER\nVEGGIE BURGER\nCARTOFI PRĂJIȚI')),
    'Stand 2': ('hut', dict(word='PIZZA', roof='shingle', paint='#1e3d2f', letters='emit:#fff0c8:8', oven=True, W=8.5, accent='#e0402a',
                            items='MARGHERITA\nQUATTRO FORMAGGI\nDIAVOLA\nPROSCIUTTO E FUNGHI\nVEGETARIANĂ')),
    'Stand 3': ('market', dict(word='LANGOȘI', accent='#c62a24',
                               items='LANGOȘ CU BRÂNZĂ\nLANGOȘ CU SMÂNTÂNĂ\nLANGOȘ CU USTUROI\nLANGOȘ CU CAȘCAVAL')),
    'Stand 4': ('grill', dict(word='GRILL & MICI', accent='#ff7a2a',
                              items='MICI\nCÂRNAȚI\nCEAFĂ LA GRĂTAR\nPIEPT DE PUI\nMUȘTAR ȘI PÂINE')),
    'Stand 5': ('trailer', dict(word='KÜRTŐS', accent='#ff4fa3',
                                items='SCORȚIȘOARĂ\nNUCĂ DE COCOS\nNUCĂ\nCIOCOLATĂ\nCU ÎNGHEȚATĂ')),
    'Stand 6': ('container', dict(word='NOODLES', color='#1b1b1d', letters='neon:#ff2a3a:13', accent='#ff2a3a', kind='noodles',
                                  items='NOODLES CU PUI\nNOODLES CU VITĂ\nNOODLES VEGETARIENE\nOREZ PRĂJIT\nSUPĂ RAMEN')),
    'Stand 7': ('truck', dict(word='TACOS', color='#e8b23a', stripe='#1f7f7a', letters='neon:#7dff6a:12', accent='#7dff6a',
                              items='TACOS CU PUI\nTACOS CU VITĂ\nBURRITO\nNACHOS\nQUESADILLA')),
    'Stand 8': ('hut', dict(word='GOGOȘI', roof='canvas', paint='#7a2f52', letters='emit:#ffd1e6:8', oven=False, W=7.5, accent='#ff6fb0',
                            items='GOGOȘI CU ZAHĂR\nGOGOȘI CU CIOCOLATĂ\nGOGOȘI CU DULCEAȚĂ\nGOGOȘI CU VANILIE')),
    'Stand 9': ('truck', dict(word='WAFFLES', color='#f2b8c6', stripe='#ffffff', letters='emit:#ffe3a3:8', accent='#f2b8c6', van=True,
                              items='WAFFLE CLASIC\nWAFFLE CU CIOCOLATĂ\nWAFFLE CU FRUCTE\nWAFFLE CU FRIȘCĂ')),
    'Stand 10': ('kiosk', dict(word='ÎNGHEȚATĂ', accent='#3a8fd0',
                               items='VANILIE\nCIOCOLATĂ\nFISTIC\nCĂPȘUNI\nLĂMÂIE\nCOCOS')),
}

BUILDERS = {'container': stall_container, 'hut': stall_hut, 'market': stall_market, 'grill': stall_grill,
            'trailer': stall_trailer, 'truck': stall_truck, 'kiosk': stall_kiosk}


# ----------------------------------------------------------------------------------------------------------------------
# the court
# ----------------------------------------------------------------------------------------------------------------------
def _picnic_proto(ctx, col):
    mb = ctx.builder('food_picnic_proto')
    mb.box_base((0, 0, 0.71), (1.8, 0.76, 0.04), 'wood_light')
    for y in (-0.6, 0.6):
        mb.box_base((0, y, 0.41), (1.8, 0.27, 0.04), 'wood_light')
    for x in (-0.62, 0.62):
        mb.box((x, 0, 0.39), (0.07, 1.5, 0.05), 'wood')
        mb.box((x, 0, 0.69), (0.07, 0.72, 0.04), 'wood')
        for s in (-1, 1):
            mb.tube((x, s * 0.66, 0.0), (x, s * 0.14, 0.71), 0.04, 'wood', segs=4, smooth=False, caps=True)
    mb.tube((-0.62, 0, 0.3), (0.62, 0, 0.3), 0.025, 'wood', segs=6)
    return mb.build(col)


def _parasol_proto(ctx, col):
    mb = ctx.builder('food_parasol_proto')
    mb.cyl((0, 0, 0.0), 0.022, 2.45, 'metal', segs=8)
    mb.cyl((0, 0, 1.95), 1.35, 0.42, 'randfabric:umbrellas', segs=8, r_top=0.03, smooth=False, caps=False)
    mb.cyl((0, 0, 1.93), 1.36, 0.06, 'randfabric:umbrellas', segs=8, smooth=False, caps=False)
    for k in range(8):
        a = k * PI / 4
        mb.tube((0, 0, 1.55), (1.2 * math.cos(a), 1.2 * math.sin(a), 2.0), 0.01, 'metal', segs=4)
    mb.cyl((0, 0, 2.37), 0.04, 0.12, 'metal', segs=8)
    return mb.build(col)


def build(ctx):
    _register_materials()
    col = ctx.col(COL)
    people0 = len(ctx.people)
    lights0 = len(ctx.lights)

    # ---- the ten stalls -----------------------------------------------------------------------------------------------
    stalls = []
    for p in sorted(ctx.of_kind('stand'), key=lambda q: int(q['key'].split()[-1])):
        kind, kw = STALLS.get(p['key'], ('hut', dict(word='FOOD', accent='#ffb347', items='')))
        st = Stall(ctx, p, int(p['key'].split()[-1]))
        clear = ctx.alley_clearance(st.X, st.Y)
        if clear < 8.0:
            print(f'NOTE food: {p["key"]} is {clear:.1f} m from an alley')
        with st.mb.at(st.X, st.Y, 0.0, rot_z=st.yaw):
            front = BUILDERS[kind](st, **kw)
        st.front = front
        st.mb.build(col)
        stalls.append(st)

    # queues, in front of every counter, bending sideways
    for st in stalls:
        n = 5 + st.rng.randrange(10)
        side = 1 if st.idx % 2 else -1
        st.queue(st.rng.uniform(-0.8, 0.8), st.front, n, side=side)

    # ---- the court ----------------------------------------------------------------------------------------------------
    Xw, Yn = to_world(49.0, 20.0)
    Xe, Ys = to_world(71.0, 33.0)
    yn_front = max(s.Y for s in stalls) - 3.0     # north row (fronts south)
    ys_front = min(s.Y for s in stalls) + 3.0     # south row (fronts north)
    ymid = (yn_front + ys_front) / 2
    xs_st = sorted({round(s.X, 1) for s in stalls})
    xgap = [(a + b) / 2 for a, b in zip(xs_st[:-1], xs_st[1:])]
    xpole = [xs_st[0] - 12.5] + xgap + [xs_st[-1] + 12.5]
    yp_n, yp_s = yn_front - 1.2, ys_front + 1.2

    furn = ctx.builder('food_court')
    lights_mb = ctx.builder('food_garlands')
    rng = ctx.rng('food:court')

    # poles with garlands of warm bulbs (round the court and across it)
    poles = [(x, y) for x in xpole for y in (yp_s, yp_n)]
    ztop = 6.2
    for x, y in poles:
        furn.cyl((x, y, 0.0), 0.09, ztop + 0.3, 'paint:#2a2a2a', segs=10)
        furn.box_base((x, y, 0.0), (0.5, 0.5, 0.06), 'metal_dark')
        furn.cyl((x, y, ztop + 0.3), 0.12, 0.05, 'metal_dark', segs=10)
        out = 1 if y > ymid else -1
        furn.tube((x, y, ztop + 0.1), (x, y + out * 2.6, 0.0), 0.006, 'matte:#e8e2d0', segs=4)
        furn.cyl((x, y + out * 2.6, 0.0), 0.025, 0.15, 'metal', segs=5)
        furn.box_base((x, y + out * 2.6, 0.0), (0.25, 0.25, 0.04), 'paint:#f2c014')
        ctx.block_circle(x, y, 0.4)
    for y in (yp_s, yp_n):
        for a, b in zip(xpole[:-1], xpole[1:]):
            festoon(lights_mb, (a, y, ztop), (b, y, ztop), 0.9, step=0.65)
    for k, x in enumerate(xpole):
        festoon(lights_mb, (x, yp_n, ztop - 0.1), (x, yp_s, ztop - 0.1), 0.85, step=0.65)
    for a, b in zip(xpole[:-1], xpole[1:]):
        festoon(lights_mb, (a, yp_n, ztop - 0.2), (b, yp_s, ztop - 0.2), 1.1, step=0.7)
        festoon(lights_mb, (a, yp_s, ztop - 0.25), (b, yp_n, ztop - 0.25), 1.1, step=0.7)
    # a few real lamps over the court, hung from the crossings
    for x in [(a + b) / 2 for a, b in zip(xpole[:-1], xpole[1:])]:
        furn.cyl((x, ymid, ztop - 1.3), 0.02, 0.5, 'rubber', segs=5)
        furn.cyl((x, ymid, ztop - 1.55), 0.22, 0.25, 'metal_dark', segs=12, r_top=0.06, caps=False)
        furn.sphere((x, ymid, ztop - 1.55), 0.08, 'bulb_warm', segs=8, rings=5)
        ctx.point_light(f'food_court_{x:.0f}', (x, ymid, ztop - 1.65), 3200, color=WARM, radius=0.3, col=COL)

    # the water refill point in the middle of the court
    wx, wy = (xs_st[0] + xs_st[-1]) / 2, ymid
    furn.box_base((wx, wy, 0.0), (1.6, 1.0, 0.08), 'metal_dark')
    furn.box_base((wx, wy, 0.0), (1.5, 0.9, 0.04), 'steel')
    furn.box_base((wx, wy, 0.08), (0.5, 0.5, 1.35), 'paint:#1f6fb8')
    furn.box_base((wx, wy, 1.43), (0.58, 0.58, 0.05), 'paint:#f2f2f2')
    for s in (-1, 1):
        for dx in (-0.12, 0.12):
            furn.tube((wx + dx, wy + s * 0.25, 1.05), (wx + dx, wy + s * 0.36, 1.05), 0.016, 'chrome', segs=6)
            furn.cyl((wx + dx, wy + s * 0.36, 0.98), 0.016, 0.07, 'chrome', segs=6)
        furn.box((wx, wy + s * 0.26, 0.7), (0.4, 0.02, 0.3), 'paint:#f2f2f2')
    furn.box_base((wx, wy, 1.48), (0.08, 0.08, 1.0), 'metal_dark')
    furn.box((wx, wy, 2.6), (1.7, 0.12, 0.45), 'emit:#e6f6ff:5')
    for s, ry in ((-1, 0.0), (1, PI)):
        ctx.text('APĂ POTABILĂ', (wx, wy + s * 0.08, 2.5), 0.26, 'paint:#0f4f8f', rot_z=ry, col=SIGNS, font_name='black', extrude=0.01)
    # a blue water tank behind it (feeds the taps)
    ctx.block_box(wx, wy, 1.8, 1.2)

    # big shared bins with recycling signs
    bin_spots = [(xgap[0], yn_front + 4.6, 0.0), (xgap[2], ys_front - 4.6, PI), (Xw + 3.4, ymid + 4.8, PI / 2), (Xe - 3.4, ymid - 4.8, -PI / 2)]
    for bx, by, br in bin_spots:
        with furn.at(bx, by, 0.0, rot_z=br):
            for k, (lid, lab) in enumerate((('#f2c014', 'plastic'), ('#2a6fb3', 'paper'), ('#5a5f66', 'rest'))):
                x = -1.45 + k * 1.45
                furn.box_base((x, 0.0, 0.18), (1.3, 1.0, 1.1), 'plastic:#3d4247' if lab == 'rest' else 'plastic:#2f3338')
                furn.box_base((x, -0.05, 1.28), (1.36, 1.1, 0.07), f'plastic:{lid}')
                furn.box((x, -0.51, 0.95), (0.9, 0.012, 0.35), f'plastic:{lid}')
                for dx in (-0.5, 0.5):
                    for dy in (-0.35, 0.35):
                        furn.tube((x + dx, dy - 0.05, 0.09), (x + dx, dy + 0.05, 0.09), 0.09, 'rubber', segs=10, caps=True)
            furn.box_base((0.0, 0.6, 0.0), (0.06, 0.06, 2.5), 'metal_dark')
            furn.box((0.0, 0.58, 2.35), (2.4, 0.05, 0.4), 'paint:#2f8a3e')
        X, Y = local_to_world(bx, by, br, 0.0, 0.53)
        ctx.text('RECICLARE', (X, Y, 2.24), 0.24, 'emit:#ffffff:4', rot_z=br, col=SIGNS, font_name='black', extrude=0.01)
        ctx.block_box(bx, by, 4.6, 1.6, br)

    # cables from two generators behind the rows, and a cable ramp across the east end of the court
    gN = ((xs_st[1] + xs_st[2]) / 2, yn_front + 13.5)
    gS = (xs_st[-1] + 10.5, ys_front - 11.0)
    generator(furn, gN[0], gN[1], 0.0)
    generator(furn, gS[0], gS[1], PI / 2)
    ctx.block_box(gN[0] + 0.6, gN[1], 4.4, 1.6, 0.0)
    ctx.block_box(gS[0], gS[1] + 0.6, 1.6, 4.4, 0.0)
    ynb = yn_front + 7.6
    ysb = ys_front - 7.6
    cable(furn, [(gN[0] - 1.6, gN[1]), (gN[0] - 2.5, ynb + 0.3), (xs_st[0] - 4.0, ynb)])
    cable(furn, [(gN[0] + 1.6, gN[1] + 0.3), (gN[0] + 3.0, ynb + 0.5), (xs_st[-1] + 6.5, ynb + 0.2), (xpole[-1] + 0.6, yp_n + 1.5)])
    cable(furn, [(gS[0], gS[1] + 1.6), (gS[0] - 1.0, ysb), (xs_st[0] - 4.0, ysb - 0.2)])
    for x in xs_st:
        cable(furn, [(x - 2.0, ynb), (x - 2.0, ynb - 1.6)])
        cable(furn, [(x + 2.0, ysb), (x + 2.0, ysb + 1.6)])
    xr = xpole[-1] - 3.0
    cable(furn, [(xr, yp_n + 1.5), (xr, yp_n + 0.8)])
    cable(furn, [(xr, yp_s - 0.8), (xr, ysb), (gS[0] - 1.0, ysb)])
    n_ramp = int((yp_n - yp_s + 1.6) / 0.9)
    for k in range(n_ramp):
        y = yp_s - 0.8 + (k + 0.5) * 0.9
        furn.box_base((xr, y, 0.0), (0.5, 0.88, 0.06), 'rubber')
        furn.box_base((xr, y, 0.06), (0.18, 0.86, 0.012), 'plastic:#f2c014')

    # FOOD CORNER arches at both ends of the court
    for ex, yaw in ((Xw + 1.8, -PI / 2), (Xe - 1.8, PI / 2)):
        span = (yp_n - yp_s) - 5.0
        with furn.at(ex, ymid, 0.0, rot_z=yaw):
            for sx in (-span / 2, span / 2):
                furn.truss((sx, 0, 0.0), (sx, 0, 5.4), 0.4, 'metal')
                furn.box_base((sx, 0, 0.0), (0.9, 0.9, 0.5), 'concrete')
                furn.box_base((sx, 0, 0.5), (0.6, 0.6, 0.02), 'metal_dark')
            furn.truss((-span / 2 - 0.2, 0, 5.6), (span / 2 + 0.2, 0, 5.6), 0.4, 'metal')
            furn.box((0, 0, 4.75), (span - 1.4, 0.3, 1.3), 'paint:#141414')
            furn.box((0, -0.16, 4.18), (span - 1.4, 0.02, 0.05), 'neon:#ffb347:12')
            furn.box((0, 0.16, 4.18), (span - 1.4, 0.02, 0.05), 'neon:#ffb347:12')
            for k in range(int(span / 0.6)):
                x = -span / 2 + 0.3 + k * 0.6
                furn.sphere((x, -0.25, 5.4), 0.06, 'bulb_warm', segs=8, rings=5)
                furn.sphere((x, 0.25, 5.4), 0.06, 'bulb_warm', segs=8, rings=5)
            for sx in (-span / 2, span / 2):
                for k in range(8):
                    furn.sphere((sx, -0.26, 0.9 + k * 0.6), 0.06, 'bulb_warm', segs=8, rings=5)
        for back in (False, True):
            X, Y = local_to_world(ex, ymid, yaw, 0.0, 0.17 if back else -0.17)
            ob = ctx.text('FOOD CORNER', (X, Y, 4.42), 0.82, 'neon:#ffd27a:12', rot_z=yaw + (PI if back else 0.0), col=SIGNS, font_name='black', extrude=0.03)
            _fit(ob, span - 2.0)
        for sx in (-span / 2, span / 2):
            X, Y = local_to_world(ex, ymid, yaw, sx, 0.0)
            ctx.block_circle(X, Y, 0.7)
        X, Y = local_to_world(ex, ymid, yaw, 0.0, -2.5)
        ctx.spot(f'food_arch_{ex:.0f}', (X, Y, 6.5), (ex, ymid, 0.0), 9000, color=(1.0, 0.78, 0.5), angle_deg=60.0, blend=0.7, radius=0.4, col=COL)

    # barrel standing tables between the stalls and at the ends
    barrels = []
    for i, x in enumerate(xgap):
        if i != 0:
            barrels += [(x - 1.25, yn_front + 4.4), (x + 1.25, yn_front + 4.6)]
        if i != 2:
            barrels += [(x - 1.25, ys_front - 4.6), (x + 1.25, ys_front - 4.4)]
    barrels += [(Xw + 4.6, ymid - 2.6), (Xw + 4.6, ymid - 5.4), (Xe - 5.4, ymid + 2.6), (Xe - 5.4, ymid + 5.4)]
    for bx, by in barrels:
        furn.lathe([(0.0, 0.0), (0.27, 0.0), (0.31, 0.25), (0.33, 0.5), (0.31, 0.75), (0.27, 0.98), (0.0, 0.98)], (bx, by, 0.0), 'wood_dark', segs=18)
        for z in (0.16, 0.82):
            furn.torus((bx, by, z), 0.3 + (0.01 if z < 0.5 else 0.0), 0.015, 'metal_dark', segs=18, rsegs=4)
        furn.cyl((bx, by, 0.98), 0.45, 0.05, 'wood_light', segs=20)
        if rng.random() < 0.7:
            furn.cyl((bx + 0.1, by + 0.05, 1.03), 0.04, 0.14, 'plastic:#f3efe4', segs=8, r_top=0.045)
            furn.cyl((bx - 0.12, by - 0.08, 1.03), 0.1, 0.02, 'matte:#e9e3d6', segs=10)
        ctx.block_circle(bx, by, 0.5)

    # picnic tables in rows across the court, clear of the queues, poles and the water point
    qpts = [(q['x'], q['y']) for st in stalls for q in st.queue_pts]
    cands = []
    for yrow in (ymid - 2.7, ymid + 2.7, ymid - 5.6, ymid + 5.6):
        for k in range(26):
            cands.append((xpole[0] + 3.0 + k * (xpole[-1] - xpole[0] - 6.0) / 25, yrow))
    tables = []
    for x, y in cands:
        if len(tables) >= 40:
            break
        if any(math.hypot(x - qx, y - qy) < 1.6 for qx, qy in qpts):
            continue
        if abs(x - wx) < 2.2 and abs(y - wy) < 1.4:
            continue
        if any(math.hypot(x - px, y - py) < 1.3 for px, py in poles) or ctx.is_blocked(x, y, 1.0) or abs(x - xr) < 1.6:
            continue
        if any(abs(x - tx) < 2.3 and abs(y - ty) < 1.7 for tx, ty in tables):
            continue
        tables.append((x, y))
    tplace, pplace = [], []
    for i, (x, y) in enumerate(tables):
        r = rng.uniform(-0.06, 0.06)
        tplace.append((x, y, 0.0, r, 1.0))
        if i % 3 != 1:
            pplace.append((x, y, 0.0, rng.uniform(0, PI), 1.0))
        ctx.block_box(x, y, 1.9, 1.6, r)
    proto = _picnic_proto(ctx, col)
    ctx.scatter('food_picnic_tables', proto, tplace, col)
    proto = _parasol_proto(ctx, col)
    ctx.scatter('food_parasols', proto, pplace, col)

    # people at the tables
    seated = 0
    for i, (x, y, z, r, s) in enumerate(tplace):
        if rng.random() < 0.18:
            continue
        n = rng.randint(2, 6)
        seats = [(sx, sy) for sy in (-0.6, 0.6) for sx in (-0.55, 0.0, 0.55)]
        rng.shuffle(seats)
        for sx, sy in seats[:n]:
            X, Y = local_to_world(x, y, r, sx, sy)
            ctx.add_person('sit', X, Y, r + (PI if sy < 0 else 0.0) + rng.uniform(-0.3, 0.3), z=0.45)
            seated += 1
    # people round the barrel tables
    for bx, by in barrels:
        n = rng.randint(1, 4)
        a0 = rng.uniform(0, 2 * PI)
        for k in range(n):
            a = a0 + k * 2 * PI / n + rng.uniform(-0.3, 0.3)
            X, Y = bx + 0.75 * math.cos(a), by + 0.75 * math.sin(a)
            ctx.add_person('stand', X, Y, math.atan2(bx - X, -(by - Y)), z=0.0)

    # people moving through the court and standing about with food
    placed, tries = 0, 0
    want = 125
    taken = [(q['x'], q['y']) for q in ctx.people[people0:]]
    while placed < want and tries < want * 40:
        tries += 1
        x = rng.uniform(Xw + 1.0, Xe - 1.0)
        y = rng.uniform(ys_front + 0.8, yn_front - 0.8)
        if rng.random() < 0.25:     # some at the ends and in front of the arches
            y = ymid + rng.uniform(-4.5, 4.5)
        if ctx.is_blocked(x, y, 0.35) or any((x - a) ** 2 + (y - b) ** 2 < 0.55 for a, b in taken[-300:]):
            continue
        if rng.random() < 0.55:
            yaw = (PI / 2 if rng.random() < 0.5 else -PI / 2) + rng.uniform(-0.6, 0.6)
            ctx.add_person('walk', x, y, yaw)
            taken.append((x, y))
            placed += 1
        else:
            n = rng.randint(2, 3)
            a0 = rng.uniform(0, 2 * PI)
            ok = []
            for k in range(n):
                a = a0 + k * 2 * PI / n
                px, py = x + 0.55 * math.cos(a), y + 0.55 * math.sin(a)
                if not ctx.is_blocked(px, py, 0.25):
                    ok.append((px, py))
            for px, py in ok:
                ctx.add_person('stand', px, py, math.atan2(x - px, -(y - py)) + rng.uniform(-0.3, 0.3))
                taken.append((px, py))
                placed += 1

    furn.build(col)
    lights_mb.build(col)
    print(f'food: {len(stalls)} stalls, {len(tables)} picnic tables ({seated} seated), {len(barrels)} barrel tables, '
          f'{len(ctx.people) - people0} people, {len(ctx.lights) - lights0} lamps')
