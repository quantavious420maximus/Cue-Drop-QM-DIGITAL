"""
Cue Drop festival map: the bars, the shops and the cashless points (module `bars_shops`).

  * six festival bars (Bar 2 to Bar 7): one parametrised island bar, each with its own colour, facade, roof and size
  * Bar VIP (Bar 1): a raised deck with a pergola, draped fabric, pendant lamps, lounge sofas, planters and a rope line
  * Coffee / Bar (Bar 8): a 20 ft container cafe with a propped serving window, espresso machine, pastry case, neon cup
  * Fashion Street (Magazin 1 + 2): a short boardwalk street between two rows of container boutiques, with gates
  * Nibiru Merch Store (Magazin 3): a dark frame tent with a T-shirt wall, a long counter and queue lanes
  * Magazin Lidl (decor 'lidl'): a temporary supermarket hall with a glazed front, a totem, trolleys and water pallets
  * five TOP-UP kiosks and two ATM cabins

Every venue is built in its own local frame (front = -Y) inside `with mb.at(X, Y, 0, rot_z=yaw)`. A venue that would sit
on an alley or on a neighbour is moved (a few metres, see the notes printed at build time) to the nearest free spot.
"""
import math

from . import materials
from .core import PI, S, _seg_dist, front_dir, local_to_world, right_dir, yaw_towards

MOD = 'BarsShops'
LAMPS = 'BarsShopsLights'

LIDL_BLUE, LIDL_YELLOW, LIDL_RED = '#0050aa', '#fff000', '#e60a14'

# the six festival bars: siblings, not clones
FESTIVAL = {
    'Bar 2': dict(accent='#ff3d9a', glow='#ffc4dc', L=14.0, H=3.6, facade='wood_dark', slats='wood', top='wood',
                  roof='hip', roofmat='canvas', fascia='#170a11', font='black'),
    'Bar 3': dict(accent='#3de0ff', glow='#c8f3ff', L=13.4, H=3.8, facade='paint:#123049', slats=None, top='steel',
                  roof='flat', roofmat='tarp:#1b2530', fascia='#08141d', font='impact'),
    'Bar 4': dict(accent='#ffb020', glow='#ffe0aa', L=14.0, H=3.5, facade='container:#b5422f:{deg}', slats=None, top='wood_dark',
                  roof='hip', roofmat='tarp:#2b2421', fascia='#1a1208', font='condensed'),
    'Bar 5': dict(accent='#7dff6a', glow='#dcffd2', L=13.6, H=3.6, facade='matte:#1b1d1b', slats='wood_light', top='wood_light',
                  roof='flat', roofmat='canvas', fascia='#0d160c', font='black'),
    'Bar 6': dict(accent='#a177ff', glow='#e3d6ff', L=14.0, H=3.7, facade='paint:#25183f', slats=None, top='steel',
                  roof='hip', roofmat='stripes:#f4f1ea:#6a4fc2:0.5:{deg}', fascia='#120a22', font='impact'),
    'Bar 7': dict(accent='#ff6b4a', glow='#ffd6c8', L=13.8, H=3.6, facade='wood', slats='wood_dark', top='wood_dark',
                  roof='flat', roofmat='tarp:#e9e3d6', fascia='#1c0c08', font='black'),
}

BOUTIQUES = ['BOUTIQUE', 'VINTAGE', 'STREETWEAR', 'ACCESORII', 'ÎNCĂLȚĂMINTE', 'TRICOURI', 'OCHELARI', 'BIJUTERII']
BOUTIQUE_WALLS = ['#efe8dc', '#f3f0ea', '#e8ddd6', '#f2e4e4', '#e4ebe6', '#ece6f2', '#f1ece0', '#e9eef3']
CONTAINER_COLS = ['#b5422f', '#2c5d8a', '#d9a33b', '#3c6e4f', '#e8e4da', '#4a4f57', '#7b3f8c', '#2f6f73']
FOLDED = ['fabric:#111114', 'fabric:#f1eee8', 'fabric:#2f4f7a', 'fabric:#d8c3a0', 'fabric:#b3262e', 'fabric:#5d6b3a', 'fabric:#e8a0b4']


# ----------------------------------------------------------------------------------------------------------------------
# materials of this module
# ----------------------------------------------------------------------------------------------------------------------
def _register_materials():
    R = materials.register

    def bottle(nt):
        r = nt.random()
        col = nt.pick(['#2f5a22', '#6a3510', '#cfdccf', '#1b3320', '#8e5c16', '#dfe8ee', '#5c1518', '#284c66', '#b88a2a'], r)
        glow = nt.math('GREATER_THAN', nt.math('FRACT', nt.math('MULTIPLY', r, 13.7)), 0.78)
        nt.pbr(col, rough=0.08, Transmission_Weight=0.5, IOR=1.45, Emission_Color=col, Emission_Strength=nt.math('MULTIPLY', glow, 2.2))
    R('bars_shops.bottle', bottle)

    def crate(nt):
        nt.pbr(nt.pick(['#b8262b', '#1f56a0', '#23794a', '#d9a21f', '#232426', '#c75a1a']), rough=0.55)
    R('bars_shops.crate', crate)

    def cloth(nt):
        col = nt.pick(['#111114', '#f1eee8', '#2f4f7a', '#5d6b3a', '#d8c3a0', '#e8a0b4', '#b3262e', '#d6a22a', '#7a7f87',
                       '#3d2a5c', '#4f7fa8', '#efe1c6'])
        nt.pbr(col, rough=0.9, Sheen_Weight=0.4)
    R('bars_shops.cloth', cloth)

    def ice(nt):
        nt.pbr('#e9f3f7', rough=0.2, normal=nt.bump(nt.voronoi(nt.coords(), 28.0), 0.7, 0.02))
    R('bars_shops.ice', ice)

    def wiremesh(nt):
        tr = nt.new('ShaderNodeBsdfTransparent', Color='#ffffff')
        mt = nt.new('ShaderNodeBsdfPrincipled', Base_Color='#a3a9ae', Roughness=0.4, Metallic=0.9)
        mx = nt.new('ShaderNodeMixShader')
        nt.put(mx.inputs[0], 0.3)
        nt.put(mx.inputs[1], tr.outputs[0])
        nt.put(mx.inputs[2], mt.outputs[0])
        nt.surface(mx)
    R('bars_shops.wiremesh', wiremesh)

    def products(nt):
        P = nt.coords()
        x, y, z = nt.xyz(P)
        u = nt.math('ADD', x, y)
        cu = nt.math('FLOOR', nt.math('MULTIPLY', u, 6.5))
        cz = nt.math('FLOOR', nt.math('MULTIPLY', z, 2.8))
        cv = nt.new('ShaderNodeCombineXYZ', X=cu, Y=cz, Z=0.0)
        wn = nt.new('ShaderNodeTexWhiteNoise', Vector=cv.outputs[0])
        col = nt.ramp(wn.outputs['Value'], [(0.0, '#c8102e'), (0.14, '#f2c500'), (0.28, '#1d4f9c'), (0.42, '#f4f1ea'),
                                            (0.56, '#2f8f46'), (0.7, '#e86a1c'), (0.84, '#7a3b8f')], 'CONSTANT')
        fz = nt.math('FRACT', nt.math('MULTIPLY', z, 2.8))
        shelf = nt.math('LESS_THAN', fz, 0.1)
        gap = nt.math('GREATER_THAN', nt.math('FRACT', nt.math('MULTIPLY', u, 6.5)), 0.9)
        top = nt.math('GREATER_THAN', fz, 0.8)
        col = nt.mix(nt.math('MAXIMUM', gap, top), col, '#1c1d1f')
        col = nt.mix(shelf, col, '#d9dcde')
        nt.pbr(col, rough=0.45)
    R('bars_shops.products', products)

    def water(nt):
        _, _, z = nt.xyz(nt.coords())
        caps = nt.math('GREATER_THAN', nt.math('FRACT', nt.math('MULTIPLY', z, 3.3)), 0.86)
        nt.pbr(nt.mix(caps, '#8fc1e3', '#1d5fae'), rough=0.12, Transmission_Weight=0.3, Coat_Weight=0.6)
    R('bars_shops.waterpack', water)

    def marble(nt):
        n = nt.noise(nt.coords(), 1.6, detail=8, rough=0.6, distortion=3.0)
        nt.pbr(nt.ramp(n, [(0.45, '#f1eee9'), (0.5, '#8d8a86'), (0.55, '#efebe5')]), rough=0.15, Coat_Weight=0.5)
    R('bars_shops.marble', marble)

    def poster(nt):
        P = nt.coords()
        a = nt.noise(P, 1.3, detail=3, distortion=2.0)
        b = nt.wave(P, 2.0, distortion=6.0, direction='Z')
        col = nt.ramp(nt.math('ADD', nt.math('MULTIPLY', a, 0.7), nt.math('MULTIPLY', b, 0.3)),
                      [(0.3, '#0b0618'), (0.5, '#6a2bd9'), (0.62, '#3de0ff'), (0.75, '#ffffff')])
        nt.pbr(col, rough=0.5, Emission_Color=col, Emission_Strength=1.6)
    R('bars_shops.poster', poster)


# ----------------------------------------------------------------------------------------------------------------------
# small geometry helpers (all in the builder's current frame)
# ----------------------------------------------------------------------------------------------------------------------
class Fr:
    """A venue frame: world position and yaw, to turn local offsets into world positions for people, lamps, instances."""

    def __init__(self, X, Y, yaw):
        self.X, self.Y, self.yaw = X, Y, yaw

    def w(self, lx, ly):
        return local_to_world(self.X, self.Y, self.yaw, lx, ly)

    def sub(self, lx, ly, ryaw=0.0):
        X, Y = self.w(lx, ly)
        return Fr(X, Y, self.yaw + ryaw)


def hip_roof(mb, x0, x1, y0, y1, z, rise, mat):
    cy, hy = (y0 + y1) / 2, (y1 - y0) / 2
    xa, xb = x0 + hy, x1 - hy
    if xa > xb:
        xa = xb = (x0 + x1) / 2
    v = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), (xa, cy, z + rise), (xb, cy, z + rise)]
    mb.add(v, [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)], mat)


def gable_roof(mb, x0, x1, y0, y1, ze, zr, mat, ov=0.3):
    """Ridge along X at the middle of y0..y1, eaves at ze, ridge at zr, overhang `ov` beyond the eaves."""
    yc = (y0 + y1) / 2
    k = (zr - ze) / (yc - y0)
    a0, a1 = y0 - ov, y1 + ov
    zl = ze - ov * k
    mb.quad((x0 - ov, a0, zl), (x1 + ov, a0, zl), (x1 + ov, yc, zr), (x0 - ov, yc, zr), mat)
    mb.quad((x1 + ov, a1, zl), (x0 - ov, a1, zl), (x0 - ov, yc, zr), (x1 + ov, yc, zr), mat)


def slab_xz(mb, pts, y, t, mat):
    """A flat shape drawn in the XZ plane (seen from -Y), `t` thick, at depth y."""
    n = len(pts)
    v = [(x, y - t / 2, z) for x, z in pts] + [(x, y + t / 2, z) for x, z in pts]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    faces += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    mb.add(v, faces, mat)


TEE = [(-0.12, 0.0), (0.12, 0.0), (0.13, -0.02), (0.28, -0.1), (0.24, -0.26), (0.17, -0.22), (0.17, -0.72), (-0.17, -0.72),
       (-0.17, -0.22), (-0.24, -0.26), (-0.28, -0.1), (-0.13, -0.02)]


def festoon(mb, a, b, sag, step=0.5, r=0.04, bulb='bulb_warm'):
    """A sagging cable from a to b with bulbs hanging every `step` metres."""
    L = math.dist(a, b)
    n = max(4, int(L / 0.4))

    def at(t):
        return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t))

    mb.polyline([at(i / n) for i in range(n + 1)], 0.007, 'rubber', segs=4)
    nb = max(2, int(L / step))
    for k in range(1, nb):
        p = at(k / nb)
        mb.tube(p, (p[0], p[1], p[2] - 0.05), 0.012, 'rubber', segs=4)
        mb.sphere((p[0], p[1], p[2] - 0.09), r, bulb, segs=6, rings=4)


def fence_run(mb, a, b, h=2.0):
    """Temporary mesh fence panels (3.5 m max) from a to b on the ground, with rubber feet."""
    ax, ay = a
    bx, by = b
    L = math.hypot(bx - ax, by - ay)
    if L < 0.2:
        return
    n = max(1, math.ceil(L / 3.5))
    ang = math.atan2(by - ay, bx - ax)
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n
        p0 = (ax + (bx - ax) * t0, ay + (by - ay) * t0)
        p1 = (ax + (bx - ax) * t1, ay + (by - ay) * t1)
        for p in (p0, p1):
            mb.tube((p[0], p[1], 0.1), (p[0], p[1], h), 0.022, 'steel', segs=6)
        mb.tube((p0[0], p0[1], 0.16), (p1[0], p1[1], 0.16), 0.02, 'steel', segs=6)
        mb.tube((p0[0], p0[1], h), (p1[0], p1[1], h), 0.02, 'steel', segs=6)
        mb.quad((p0[0], p0[1], 0.16), (p1[0], p1[1], 0.16), (p1[0], p1[1], h), (p0[0], p0[1], h), 'bars_shops.wiremesh')
        mb.box_base((p0[0], p0[1], 0.0), (0.62, 0.2, 0.13), 'plastic:#3b3d40', rot_z=ang)
    mb.box_base((bx, by, 0.0), (0.62, 0.2, 0.13), 'plastic:#3b3d40', rot_z=ang)


def stanchion_line(mb, pts, rope='fabric:#7a0f1d', h=0.95, belt=False):
    """Posts at `pts` (x, y) on the ground with a rope (or a retractable belt) between neighbours."""
    for x, y in pts:
        mb.cyl((x, y, 0.0), 0.16, 0.03, 'chrome', segs=14)
        mb.cyl((x, y, 0.03), 0.025, h, 'chrome', segs=8)
        mb.sphere((x, y, h + 0.04), 0.04, 'chrome', segs=8, rings=5)
    for (x0, y0), (x1, y1) in zip(pts[:-1], pts[1:]):
        if belt:
            L = math.hypot(x1 - x0, y1 - y0)
            mb.box(((x0 + x1) / 2, (y0 + y1) / 2, h - 0.06), (L, 0.006, 0.05), 'rubber', rot_z=math.atan2(y1 - y0, x1 - x0))
        else:
            n = 8
            mb.polyline([(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, h - 0.05 - 0.16 * math.sin(PI * i / n)) for i in range(n + 1)], 0.022, rope, segs=6)


def wheelie_bin(mb, x, y, rz, col):
    with mb.at(x, y, 0, rot_z=rz):
        mb.box_base((0, 0, 0.06), (0.58, 0.72, 0.98), f'plastic:{col}')
        mb.box_base((0, -0.02, 1.04), (0.62, 0.8, 0.05), f'plastic:{col}')
        mb.tube((-0.25, 0.4, 1.0), (0.25, 0.4, 1.0), 0.02, 'rubber', segs=6)
        for sx in (-0.24, 0.24):
            mb.tube((sx, 0.32, 0.1), (sx + 0.05 * (1 if sx > 0 else -1), 0.32, 0.1), 0.1, 'rubber', segs=10, caps=True)


def generator(mb, x, y, rz=0.0):
    with mb.at(x, y, 0, rot_z=rz):
        mb.box_base((0, 0, 0), (2.0, 1.0, 0.12), 'metal_dark')
        mb.box_base((0, 0, 0.12), (1.9, 0.95, 1.12), 'paint:#d8a21c')
        mb.box_base((0, 0, 1.24), (1.95, 1.0, 0.04), 'paint:#c4901a')
        for i in range(9):
            mb.box((-0.75 + i * 0.09, -0.48, 0.78), (0.045, 0.02, 0.6), 'metal_dark')
        mb.box((0.55, -0.48, 0.7), (0.4, 0.02, 0.36), 'metal_dark')
        mb.box((0.55, -0.495, 0.78), (0.12, 0.01, 0.06), 'emit:#7dff6a:4')
        mb.tube((0.72, 0.22, 1.28), (0.72, 0.22, 1.62), 0.05, 'steel', segs=10, caps=True)


def tap_tower(mb, x, y, acc):
    """Beer font on a bar top (z 1.04), customers on -y."""
    z = 1.04
    mb.box_base((x, y + 0.13, z), (0.6, 0.16, 0.025), 'steel')
    mb.cyl((x, y, z), 0.045, 0.42, 'chrome', segs=12)
    mb.tube((x - 0.29, y, z + 0.44), (x + 0.29, y, z + 0.44), 0.036, 'chrome', segs=10, caps=True)
    for i, c in enumerate(['#151515', '#c0392b', '#e0b020', acc]):
        fx = x - 0.21 + i * 0.14
        mb.tube((fx, y, z + 0.44), (fx, y + 0.1, z + 0.37), 0.012, 'chrome', segs=6)
        mb.box((fx, y, z + 0.55), (0.032, 0.032, 0.15), f'paint:{c}')


def till(mb, x, y):
    """A POS terminal on a bar top (z 1.04): the bartender is on +y, the customer on -y."""
    z = 1.04
    mb.box_base((x, y, z), (0.32, 0.25, 0.06), 'plastic:#1c1d20')
    mb.box_base((x, y + 0.02, z + 0.06), (0.05, 0.05, 0.17), 'plastic:#1c1d20')
    mb.box((x, y + 0.02, z + 0.33), (0.36, 0.03, 0.23), 'plastic:#1c1d20')
    mb.box((x, y + 0.04, z + 0.33), (0.32, 0.012, 0.19), 'emit:#cfe8ff:4')
    mb.box((x, y - 0.012, z + 0.33), (0.18, 0.012, 0.1), 'emit:#8dffbf:3')
    mb.box_base((x + 0.3, y - 0.06, z), (0.09, 0.17, 0.045), 'plastic:#2a2b2e')
    mb.box((x + 0.3, y - 0.06, z + 0.05), (0.06, 0.06, 0.008), 'emit:#9fd8ff:4')


def cup_stacks(mb, x, y, n=3, z=1.04):
    for i in range(n):
        mb.cyl((x + i * 0.11, y, z), 0.045, 0.3 + 0.1 * (i % 2), 'plastic:#eef0f2', segs=10, r_top=0.05)


def fridge(mb, acc):
    """A glass-door drinks fridge in the current frame (front -Y, standing on z = 0, 0.62 wide)."""
    for sx in (-0.29, 0.29):
        mb.box_base((sx, 0.02, 0), (0.04, 0.62, 2.0), 'metal_dark')
    mb.box_base((0, 0.02, 1.84), (0.62, 0.62, 0.16), 'metal_dark')
    mb.box_base((0, 0.02, 0), (0.62, 0.62, 0.12), 'metal_dark')
    mb.box_base((0, 0.31, 0.12), (0.56, 0.02, 1.72), 'emit:#eaf5ff:5')
    cans = ['paint:#c0392b', 'metalc:#c8ccd0', 'paint:#1f56a0', 'paint:#e0b020', 'paint:#2e8b57']
    for k, z in enumerate((0.42, 0.78, 1.14, 1.5)):
        mb.box_base((0, 0.02, z), (0.54, 0.54, 0.015), 'steel')
        for i in range(5):
            mb.cyl((-0.2 + i * 0.1, -0.12, z + 0.015), 0.032, 0.125, cans[(i + k) % 5], segs=7)
            mb.cyl((-0.2 + i * 0.1, 0.06, z + 0.015), 0.032, 0.125, cans[(i + k + 2) % 5], segs=7)
    mb.box_base((0, -0.28, 0.12), (0.56, 0.02, 1.72), 'glass')
    mb.tube((0.22, -0.31, 0.8), (0.22, -0.31, 1.4), 0.012, 'chrome', segs=6)
    mb.box_base((0, -0.305, 1.86), (0.58, 0.02, 0.12), f'emit:{acc}:4')


def dress_form(mb, x, y, z=0.0, cloth='fabric:#d8cbb5'):
    """A tailor's torso on a pole and a tripod (not a person)."""
    with mb.at(x, y, z):
        for k in range(3):
            a = k * 2 * PI / 3
            mb.tube((0, 0, 0.12), (0.28 * math.cos(a), 0.28 * math.sin(a), 0.01), 0.012, 'wood_dark', segs=5)
        mb.tube((0, 0, 0.12), (0, 0, 1.0), 0.014, 'wood_dark', segs=6)
        prof = [(0.0, 0.0), (0.15, 0.02), (0.17, 0.12), (0.135, 0.3), (0.17, 0.45), (0.165, 0.55), (0.12, 0.6), (0.05, 0.63), (0.045, 0.68), (0.0, 0.7)]
        mb.lathe(prof, (0, 0, 0.98), cloth, segs=14)
        mb.cyl((0, 0, 1.68), 0.03, 0.06, 'wood_dark', segs=8)


def sofa(mb, w, base, cushion):
    """A two or three seat lounge sofa, front -Y, seat top 0.45 above its floor."""
    mb.box_base((0, 0.05, 0.08), (w, 0.86, 0.27), base)
    for k in range(int(round(w / 0.95))):
        n = int(round(w / 0.95))
        cx = -w / 2 + 0.18 + (k + 0.5) * (w - 0.36) / n
        mb.box_base((cx, -0.04, 0.35), ((w - 0.36) / n - 0.03, 0.66, 0.1), cushion)
        mb.box_base((cx, 0.28, 0.45), ((w - 0.36) / n - 0.04, 0.14, 0.34), cushion)
    mb.box_base((0, 0.4, 0.35), (w, 0.16, 0.44), base)
    for sx in (-1, 1):
        mb.box_base((sx * (w / 2 - 0.09), 0.05, 0.35), (0.18, 0.86, 0.24), base)
        for sy in (-0.33, 0.43):
            mb.cyl((sx * (w / 2 - 0.08), sy, 0.0), 0.025, 0.08, 'metalc:#b8902f', segs=6)


def palm(mb, x, y, z, h, rnd):
    """A potted palm: a gently bent trunk and drooping fronds."""
    top = (x + rnd.uniform(-0.15, 0.15), y + rnd.uniform(-0.15, 0.15), z + h)
    mb.polyline([(x, y, z), (x + (top[0] - x) * 0.4, y + (top[1] - y) * 0.4, z + h * 0.5), top], 0.07, 'bark', segs=7)
    for k in range(9):
        a = k * 2 * PI / 9 + rnd.uniform(-0.2, 0.2)
        L = rnd.uniform(1.0, 1.4)
        ca, sa = math.cos(a), math.sin(a)
        rows = []
        for i in range(7):
            t = i / 6
            d = L * t
            zz = top[2] + 0.35 * math.sin(PI * t * 0.8) - 0.55 * t * t
            wdt = 0.22 * math.sin(PI * min(1.0, t * 1.1 + 0.05))
            cx, cy = top[0] + ca * d, top[1] + sa * d
            rows.append([(cx - sa * wdt, cy + ca * wdt, zz - 0.04), (cx + sa * wdt, cy - ca * wdt, zz - 0.04)])
        pts = [p for r in rows for p in r]
        faces = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(6)]
        mb.add(pts, faces, 'foliage', smooth=True)


def shrub(mb, x, y, z, rnd, r=0.45):
    for k in range(5):
        a = k * 2 * PI / 5 + rnd.random()
        rr = r * rnd.uniform(0.55, 0.85)
        mb.sphere((x + 0.25 * r * math.cos(a), y + 0.25 * r * math.sin(a), z + rr * 0.8 + rnd.uniform(0, 0.2)), rr, 'foliage', segs=8, rings=6)


# ----------------------------------------------------------------------------------------------------------------------
# the module
# ----------------------------------------------------------------------------------------------------------------------
class _Bars:
    def __init__(self, ctx):
        self.ctx = ctx
        self.col = ctx.col(MOD)
        self.inst = {k: [] for k in ('bottle', 'keg', 'crate', 'hightable', 'stool', 'garment', 'trolley')}
        self.notes = []
        self.lamps = 0
        self._alleys, self._rounds = [], []
        for d in ctx.decor:
            if d['kind'] == 'alley':
                pts = ctx.path_world(d)
                half = d.get('r', 2) * S / 2
                for a, b in zip(pts[:-1], pts[1:]):
                    self._alleys.append((a, b, half))
            elif d['kind'] == 'roundabout':
                self._rounds.append((ctx.world(d), d.get('r', 3) * S))

    # -- placement ------------------------------------------------------------------------------------------------------
    def clear(self, X, Y):
        best = 1e9
        for a, b, half in self._alleys:
            best = min(best, _seg_dist(X, Y, a, b) - half)
        for (cx, cy), r in self._rounds:
            best = min(best, math.hypot(X - cx, Y - cy) - r)
        return best

    def release_preblocks(self):
        """Takes this module's venue circles out of the pre-blocked footprints; the real footprints replace them."""
        ctx = self.ctx
        mine = set()
        for p in ctx.points:
            if p['kind'] in ('bar', 'magazin'):
                X, Y = ctx.world(p)
                mine.add(('c', X, Y, 9.0))
        for d in ctx.decor:
            if d['kind'] == 'shop' and 'w' in d:
                mine.add(('r',) + tuple(ctx.rect_world(d)))
            elif d['kind'] in ('topup', 'atm') and 'w' not in d:
                X, Y = ctx.world(d)
                mine.add(('c', X, Y, 3.5 if d['kind'] == 'topup' else 2.5))
        ctx.blocks[:] = [b for b in ctx.blocks if b not in mine]
        ctx._grid, ctx._grid_n = {}, 0

    def fits(self, X, Y, yaw, hx, hy, amin, bmargin):
        ctx = self.ctx
        nx, ny = max(2, int(2 * hx / 1.4) + 2), max(2, int(2 * hy / 1.4) + 2)
        worst = 1e9
        for i in range(nx):
            lx = -hx + 2 * hx * i / (nx - 1)
            for j in range(ny):
                ly = -hy + 2 * hy * j / (ny - 1)
                wx, wy = local_to_world(X, Y, yaw, lx, ly)
                if not ctx.inside_ground(wx, wy, 3.0):
                    return None
                c = self.clear(wx, wy)
                if c < amin or ctx.is_blocked(wx, wy, bmargin):
                    return None
                worst = min(worst, c)
        return worst

    def spot(self, name, X, Y, yaw, hx, hy, amin=0.6, bmargin=0.4, rmax=18.0):
        """The layout point if the footprint fits there, else the nearest spot (1 m rings) where it does."""
        if self.fits(X, Y, yaw, hx, hy, amin, bmargin) is not None:
            return X, Y
        r = 1.0
        while r <= rmax + 1e-6:
            n = max(8, int(2 * PI * r / 1.0))
            best = None
            for k in range(n):
                a = 2 * PI * k / n
                cx, cy = X + r * math.cos(a), Y + r * math.sin(a)
                w = self.fits(cx, cy, yaw, hx, hy, amin, bmargin)
                if w is not None and (best is None or min(w, 4.0) > best[0] + 1e-9):
                    best = (min(w, 4.0), cx, cy)
            if best:
                self.notes.append(f'{name} moved {r:.0f} m off its layout point to clear an alley or a neighbour')
                return best[1], best[2]
            r += 1.0
        self.notes.append(f'{name}: no free spot within {rmax:.0f} m, built on its layout point')
        return X, Y

    def alley_yaw(self, X, Y):
        """rot_z that turns a front towards the nearest alley or roundabout paving."""
        best = None
        for k in range(36):
            a = k * 2 * PI / 36
            c = self.clear(X + 10 * math.cos(a), Y + 10 * math.sin(a))
            if best is None or c < best[0]:
                best = (c, a)
        a = best[1]
        return yaw_towards(X, Y, X + math.cos(a), Y + math.sin(a))

    # -- requests -------------------------------------------------------------------------------------------------------
    def person(self, F, kind, lx, ly, ryaw=0.0, z=0.0):
        X, Y = F.w(lx, ly)
        self.ctx.add_person(kind, X, Y, F.yaw + ryaw, z=z)

    def queue(self, F, lx, ly, ryaw, n, z=0.0, kind='queue', seed='q', spacing=0.75):
        """Like ctx.queue, with a floor height: a line growing backwards from (lx, ly), everybody looking along ryaw."""
        ctx = self.ctx
        X, Y = F.w(lx, ly)
        yaw = F.yaw + ryaw
        rnd = ctx.rng(f'bs:{seed}:{X:.1f}:{Y:.1f}')
        fx, fy = front_dir(yaw)
        rx, ry = right_dir(yaw)
        for i in range(n):
            side = (rnd.random() - 0.5) * 0.36
            ctx.add_person(kind, X - fx * spacing * i + rx * side, Y - fy * spacing * i + ry * side,
                           yaw + (rnd.random() - 0.5) * 0.5, z=z, scale=0.94 + rnd.random() * 0.12)

    def text(self, F, body, lx, ly, z, size, mat, ryaw=0.0, font='bold', extrude=0.03):
        X, Y = F.w(lx, ly)
        return self.ctx.text(body, (X, Y, z), size, mat, rot_z=F.yaw + ryaw, extrude=extrude, col=MOD, font_name=font)

    def put(self, kind, F, lx, ly, z=0.0, ryaw=0.0, sc=1.0):
        X, Y = F.w(lx, ly)
        self.inst[kind].append((X, Y, z, F.yaw + ryaw, sc))

    def point(self, name, F, lx, ly, z, power, color=(1.0, 0.78, 0.55), radius=0.2):
        X, Y = F.w(lx, ly)
        self.lamps += 1
        return self.ctx.point_light(f'bs_{name}', (X, Y, z), power, color=color, radius=radius, col=LAMPS)

    def area_down(self, name, F, lx, ly, z, power, size, color=(1.0, 0.82, 0.62)):
        X, Y = F.w(lx, ly)
        self.lamps += 1
        return self.ctx.area(f'bs_{name}', (X, Y, z), (X, Y, 0.0), power, color=color, size=(size, size), col=LAMPS)

    def spot_at(self, name, F, l0, l1, power, color=(1.0, 0.85, 0.7), angle=40.0):
        X0, Y0 = F.w(l0[0], l0[1])
        X1, Y1 = F.w(l1[0], l1[1])
        self.lamps += 1
        return self.ctx.spot(f'bs_{name}', (X0, Y0, l0[2]), (X1, Y1, l1[2]), power, color=color, angle_deg=angle, col=LAMPS)

    # ==================================================================================================================
    # festival bar
    # ==================================================================================================================
    def counter(self, mb, l, facade, sp, top_ext=(0.0, 0.0), d=0.65):
        """One counter run in the current frame: along X from -l/2 to l/2, outer face at y = 0, the bartender on +y."""
        mb.box_base((0, d / 2 + 0.03, 0), (l, d - 0.06, 0.98), 'wood_dark')
        mb.box_base((0, 0.075, 0), (l, 0.03, 0.14), 'metal_dark')
        mb.box_base((0, 0.025, 0.14), (l, 0.05, 0.84), facade)
        if sp.get('slats'):
            n = int(l / 0.13)
            for i in range(n):
                mb.box_base((-l / 2 + (i + 0.5) * l / n, -0.012, 0.17), (0.07, 0.026, 0.76), sp['slats'])
        e0, e1 = top_ext
        mb.box_base(((e1 - e0) / 2, (d - 0.08) / 2, 0.98), (l + e0 + e1, d + 0.2, 0.06), sp['top'])
        mb.box_base(((e1 - e0) / 2, -0.1, 0.945), (l + e0 + e1, 0.025, 0.025), f'emit:{sp["accent"]}:10')
        mb.box_base((0, d + 0.17, 0.8), (l, 0.34, 0.03), 'steel')
        mb.box_base((0, d + 0.17, 0.3), (l, 0.34, 0.03), 'steel')
        for x in (-l / 2 + 0.05, l / 2 - 0.05):
            mb.box_base((x, d + 0.17, 0.0), (0.04, 0.34, 0.8), 'steel')

    def counter_kit(self, mb, xs_till, xs_tap, xs_ice, acc, d=0.65):
        """Tills, cup stacks, beer fonts and ice wells on one counter run (same frame as `counter`)."""
        for x in xs_till:
            till(mb, x, d - 0.16)
            cup_stacks(mb, x - 0.55, d - 0.12, 3)
        for x in xs_tap:
            tap_tower(mb, x, 0.28, acc)
        for x in xs_ice:
            mb.box_base((x, d + 0.17, 0.6), (0.7, 0.36, 0.24), 'steel')
            mb.box_base((x, d + 0.17, 0.8), (0.64, 0.3, 0.05), 'bars_shops.ice')
            for i in range(3):
                mb.cyl((x - 0.2 + i * 0.2, d + 0.17, 0.83), 0.035, 0.22, 'bars_shops.bottle', segs=7)

    def festival_bar(self, p, sp, rnd):
        ctx = self.ctx
        X0, Y0 = ctx.world(p)
        yaw = ctx.yaw(p)
        L, Wd = sp['L'], 8.0
        hx, hy = L / 2, Wd / 2
        X, Y = self.spot(p['key'], X0, Y0, yaw, hx + 1.2, hy + 1.2)
        F = Fr(X, Y, yaw)
        acc, H = sp['accent'], sp['H']
        deg = round(math.degrees(yaw)) % 360
        facade = sp['facade'].replace('{deg}', str(deg))
        roofmat = sp['roofmat'].replace('{deg}', str(deg))
        yard = 3.2
        cx0, cx1 = -hx, hx - yard
        d = 0.65
        mid = (cx0 + cx1) / 2
        mb = ctx.builder('bs_' + p['key'].replace(' ', '_'))
        with mb.at(X, Y, 0, rot_z=yaw):
            # floor of the bartenders' area
            mb.box_base((mid, 0, 0.05), (cx1 - cx0 - 0.1, Wd - 0.1, 0.1), 'deck')
            # counters: the two long runs and the end
            run = cx1 - (cx0 + d)
            runc = (cx0 + d + cx1) / 2
            xs_rel = [x - runc for x in (cx0 + 1.9, cx0 + 4.6, cx0 + 7.3) if x < cx1 - 0.6]
            for side in (-1, 1):
                with mb.at(runc, side * hy, 0, rot_z=0.0 if side < 0 else PI):
                    self.counter(mb, run, facade, sp)
                    s = 1 if side < 0 else -1
                    self.counter_kit(mb, [s * x for x in xs_rel], [s * (xs_rel[0] + 1.1), s * (xs_rel[-1] - 1.1)], [s * x for x in xs_rel[:2]], acc)
            with mb.at(cx0, 0, 0, rot_z=-PI / 2):
                self.counter(mb, Wd, facade, sp, top_ext=(0.14, 0.14))
                self.counter_kit(mb, [1.2], [-1.3], [0.0], acc)
            # partition to the yard, with a door
            for y0, y1 in ((-hy, 1.2), (2.25, hy)):
                mb.box_base((cx1 + 0.04, (y0 + y1) / 2, 0), (0.08, y1 - y0, 2.4), 'paint:#1e1f22')
            mb.box_base((cx1 + 0.04, 1.725, 2.1), (0.08, 1.05, 0.3), 'paint:#1e1f22')
            # the back-bar in the middle: cabinet, backlit spine, glass shelves with bottles, crown
            bx0, bx1 = cx0 + d + 1.5, cx1 - 1.4
            bl, bxc = bx1 - bx0, (bx0 + bx1) / 2
            mb.box_base((bxc, 0, 0.1), (bl, 0.9, 0.85), 'wood_dark')
            mb.box_base((bxc, 0, 0.95), (bl + 0.06, 0.96, 0.04), sp['top'])
            mb.box_base((bxc, 0, 0.99), (bl, 0.08, 1.5), f'emit:{sp["glow"]}:2.5')
            for s in (-1, 1):
                for z in (1.3, 1.65, 2.0):
                    mb.box_base((bxc, s * 0.17, z), (bl, 0.24, 0.025), 'glass_dark')
                    mb.box_base((bxc, s * 0.29, z - 0.022), (bl, 0.012, 0.02), 'emit:#ffd6a0:8')
                    xx = bx0 + 0.09
                    while xx < bx1 - 0.08:
                        if rnd.random() > 0.08:
                            self.put('bottle', F, xx + rnd.uniform(-0.012, 0.012), s * 0.17, z + 0.025, rnd.uniform(0, 6.28), rnd.uniform(0.85, 1.15))
                        xx += 0.1
                xx = bx0 + 0.1
                while xx < bx1 - 0.08:
                    if rnd.random() > 0.3:
                        self.put('bottle', F, xx, s * 0.33, 0.99, rnd.uniform(0, 6.28), rnd.uniform(0.9, 1.2))
                    xx += 0.12
            mb.box_base((bxc, 0, 2.49), (bl + 0.12, 0.5, 0.18), f'paint:{acc}')
            mb.box_base((bxc, 0, 2.67), (bl + 0.12, 0.52, 0.03), f'emit:{acc}:6')
            for x in (bx0, bx1):
                mb.box_base((x, 0, 0.95), (0.06, 0.52, 1.6), 'metal_dark')
            # glass-door fridges against the partition and at the end of the back-bar
            for y in (-2.95, -2.3, -1.65, 2.95):
                with mb.at(cx1 - 0.34, y, 0.1, rot_z=-PI / 2):
                    fridge(mb, acc)
            for y in (-0.32, 0.32):
                with mb.at(bx0 - 0.34, y, 0.1, rot_z=-PI / 2):
                    fridge(mb, acc)
            # truss posts and the head ring
            px0, px1, py = cx0 + 0.33, cx1 - 0.2, hy - 0.33
            for x in (px0, (px0 + px1) / 2, px1):
                for y in (-py, py):
                    mb.box_base((x, y, 0), (0.5, 0.5, 0.02), 'steel')
                    mb.truss((x, y, 0.02), (x, y, H), 0.3, 'metal')
            for a, b in (((px0, -py), (px1, -py)), ((px0, py), (px1, py)), ((px0, -py), (px0, py)), ((px1, -py), (px1, py))):
                mb.truss((a[0], a[1], H + 0.15), (b[0], b[1], H + 0.15), 0.3, 'metal')
            # roof: ceiling, fascia band with neon edges, roof top
            rx0, rx1, ry = cx0 - 0.7, cx1 + 0.5, hy + 0.7
            mb.plane(((rx0 + rx1) / 2, 0, H - 0.05), (rx1 - rx0, 2 * ry), 'canvas')
            fas = f'matte:{sp["fascia"]}'
            neon = f'neon:{acc}:12'
            band0, band1 = H - 0.05, H + 0.8
            for y in (-ry, ry):
                mb.box_base(((rx0 + rx1) / 2, y, band0), (rx1 - rx0 + 0.08, 0.08, band1 - band0), fas)
            for x in (rx0, rx1):
                mb.box_base((x, 0, band0), (0.08, 2 * ry, band1 - band0), fas)
            for z in (band0 + 0.04, band1 - 0.04):
                pts = [(rx0 - 0.07, -ry - 0.07, z), (rx1 + 0.07, -ry - 0.07, z), (rx1 + 0.07, ry + 0.07, z), (rx0 - 0.07, ry + 0.07, z), (rx0 - 0.07, -ry - 0.07, z)]
                mb.polyline(pts, 0.022, neon, segs=6)
            if sp['roof'] == 'hip':
                hip_roof(mb, rx0 - 0.05, rx1 + 0.05, -ry - 0.05, ry + 0.05, band1, 1.15, roofmat)
            else:
                mb.box_base(((rx0 + rx1) / 2, 0, band1 - 0.06), (rx1 - rx0, 2 * ry, 0.06), roofmat)
                mb.box_base((rx1 - 2.0, 1.5, band1), (1.2, 0.9, 0.6), 'paint:#c9ccd0')
            # downlights
            for i in range(4):
                for y in (-hy + 1.2, hy - 1.2):
                    mb.disc((cx0 + 1.4 + i * (cx1 - cx0 - 2.4) / 3, y, H - 0.07), 0.09, 'emit:#ffe4c0:14', segs=12)
            # festoon scallops under the fascia on the long sides
            for y in (-ry - 0.06, ry + 0.06):
                xs = [rx0, (rx0 + rx1) / 2, rx1]
                for a, b in zip(xs[:-1], xs[1:]):
                    festoon(mb, (a, y, H - 0.08), (b, y, H - 0.08), 0.45)
            # hanging name boards
            for y, ry_ in ((-ry, 0.0), (ry, PI)):
                s = -1 if y < 0 else 1
                bxn = rx0 + 1.6 if y < 0 else rx1 - 1.6
                mb.box((bxn, y + s * 0.0, H - 0.42), (1.3, 0.05, 0.38), 'matte:#121212')
                for xx in (bxn - 0.5, bxn + 0.5):
                    mb.tube((xx, y, H - 0.23), (xx, y, H - 0.05), 0.008, 'steel', segs=4)
            # yard: fence, kegs, crates, generator, CO2 bottles, a cable out through the gate
            fence_run(mb, (cx1 + 0.1, -hy), (hx, -hy))
            fence_run(mb, (hx, -hy), (hx, -0.7))
            fence_run(mb, (hx, 0.7), (hx, hy))
            fence_run(mb, (hx, hy), (cx1 + 0.1, hy))
            generator(mb, cx1 + 1.65, hy - 0.75)
            for i in range(3):
                mb.cyl((cx1 + 0.3 + i * 0.26, 1.0, 0), 0.11, 1.35, 'paint:#5b6066', segs=10)
                mb.cyl((cx1 + 0.3 + i * 0.26, 1.0, 1.35), 0.04, 0.1, 'chrome', segs=6)
            kx = cx1 + 0.4
            while kx < hx - 0.3:
                ky = -hy + 0.4
                while ky < -1.0:
                    self.put('keg', F, kx, ky, 0.0, rnd.uniform(0, 6.28))
                    if rnd.random() < 0.35:
                        self.put('keg', F, kx, ky, 0.6, rnd.uniform(0, 6.28))
                    ky += 0.46
                kx += 0.46
            for cx in (cx1 + 0.45, cx1 + 0.95):
                for cy in (-0.45, -0.05):
                    for k in range(rnd.randint(3, 6)):
                        self.put('crate', F, cx, cy, k * 0.3, rnd.uniform(-0.05, 0.05))
            mb.polyline([(cx1 + 1.65, hy - 1.3, 0.03), (cx1 + 1.65, 0.0, 0.03), (hx + 0.5, 0.0, 0.03), (hx + 4.0, 0.4, 0.03)], 0.02, 'rubber', segs=5)
            mb.box_base((hx + 2.0, 0.1, 0.0), (0.5, 1.0, 0.06), 'plastic:#f2c200')
            mb.box_base((hx + 2.0, 0.1, 0.06), (0.12, 1.0, 0.005), 'plastic:#222222')
            mb.box_base((hx + 4.2, 0.4, 0.0), (0.5, 0.35, 0.9), 'paint:#2f6fd0')
            # bins at the open end
            wheelie_bin(mb, cx0 - 1.2, -hy - 1.6, 0.3, '#2f6f3f')
            wheelie_bin(mb, cx0 - 1.2, hy + 1.6, -0.2, '#3a3d42')
        mb.build(self.col)

        # signs: BAR on all four sides of the fascia, the bar's name on the hanging boards
        tm = 'emit:#fff4e4:8'
        zb = H + 0.06
        self.text(F, 'BAR', (rx0 + rx1) / 2, -ry - 0.08, zb, 0.66, tm, 0.0, sp['font'])
        self.text(F, 'BAR', (rx0 + rx1) / 2, ry + 0.08, zb, 0.66, tm, PI, sp['font'])
        self.text(F, 'BAR', rx0 - 0.08, 0.0, zb, 0.66, tm, -PI / 2, sp['font'])
        self.text(F, 'BAR', rx1 + 0.08, 0.0, zb, 0.66, tm, PI / 2, sp['font'])
        self.text(F, p['name'], rx0 + 1.6, -ry - 0.04, H - 0.52, 0.22, f'emit:{acc}:8', 0.0, 'bold', 0.015)
        self.text(F, p['name'], rx1 - 1.6, ry + 0.04, H - 0.52, 0.22, f'emit:{acc}:8', PI, 'bold', 0.015)

        # footprint, lamps
        ctx.block_box(*F.w(mid - 0.35, 0), cx1 - cx0 + 1.4, Wd + 0.3, yaw)
        ctx.block_box(*F.w((cx1 + hx) / 2, 0), yard, Wd, yaw)
        self.area_down(f'{p["key"]}_roof', F, mid, 0.0, H - 0.3, 2600, 5.0)
        self.point(f'{p["key"]}_end', F, cx0 - 0.4, 0.0, H - 0.4, 1400, radius=0.3)

        # people: bartenders looking out, customers along the counters, a hand in the yard
        z_in = 0.15
        for x in (cx0 + 2.2, cx0 + 4.7, cx0 + 7.2):
            if x < cx1 - 0.5:
                self.person(F, 'bartender', x + rnd.uniform(-0.3, 0.3), -hy + d + 0.45, 0.0, z_in)
                self.person(F, 'bartender', x + rnd.uniform(-0.3, 0.3), hy - d - 0.45, PI, z_in)
        self.person(F, 'bartender', cx0 + d + 0.45, rnd.uniform(-1.5, 1.5), -PI / 2, z_in)
        self.person(F, 'staff', (cx1 + hx) / 2 + 0.3, -0.6, rnd.uniform(0, 6.28))
        k = 0
        x = cx0 + 1.3
        while x < cx1 - 0.4:
            for side in (-1, 1):
                if rnd.random() < 0.85:
                    self.queue(F, x + rnd.uniform(-0.3, 0.3), side * (hy + 0.45), PI if side < 0 else 0.0, rnd.randint(1, 4), seed=f'{p["key"]}{k}')
                k += 1
            x += 1.7
        for y in (-2.0, 0.2, 2.2):
            if rnd.random() < 0.8:
                self.queue(F, cx0 - 0.45, y + rnd.uniform(-0.3, 0.3), PI / 2, rnd.randint(1, 3), seed=f'{p["key"]}e{y}')
        self.ring_tables(F, cx0, cx1, hy, rnd, p['key'])

    def ring_tables(self, F, cx0, cx1, hy, rnd, key):
        """High tables with stools on a ring round a bar, skipping alleys and other footprints; small groups at them."""
        ctx = self.ctx
        ox, oy = 4.6, hy + 4.3
        xa, xb = cx0 - ox, cx1 + 0.3
        spots = []
        x = xa + 1.0
        while x <= xb:
            spots += [(x, -oy), (x, oy)]
            x += 3.3
        for y in (-oy + 3.0, 0.0, oy - 3.0):
            spots.append((xa, y))
        for i, (lx, ly) in enumerate(spots):
            lx += rnd.uniform(-0.5, 0.5)
            ly += rnd.uniform(-0.4, 0.4)
            X, Y = F.w(lx, ly)
            if self.clear(X, Y) < 1.0 or ctx.is_blocked(X, Y, 0.8) or not ctx.inside_ground(X, Y, 3.0):
                continue
            self.inst['hightable'].append((X, Y, 0.0, rnd.uniform(0, 6.28), 1.0))
            ctx.block_circle(X, Y, 0.45)
            angs = [rnd.uniform(0, 2 * PI)]
            angs.append(angs[0] + PI + rnd.uniform(-0.5, 0.5))
            for a in angs[:rnd.randint(1, 2)]:
                self.inst['stool'].append((X + 0.62 * math.cos(a), Y + 0.62 * math.sin(a), 0.0, rnd.uniform(0, 6.28), 1.0))
            n = rnd.choice((0, 1, 2, 2, 3))
            for j in range(n):
                a = angs[0] + PI / 2 + j * 2 * PI / max(n, 1) + rnd.uniform(-0.3, 0.3)
                px, py = X + 0.68 * math.cos(a), Y + 0.68 * math.sin(a)
                ctx.add_person('stand', px, py, yaw_towards(px, py, X, Y), scale=0.94 + rnd.random() * 0.12)

    # ==================================================================================================================
    # Bar VIP
    # ==================================================================================================================
    def bar_vip(self, p, rnd):
        ctx = self.ctx
        X0, Y0 = ctx.world(p)
        yaw = ctx.yaw(p)
        hx, hy = 9.0, 6.5
        X, Y = self.spot(p['key'], X0, Y0, yaw, hx + 0.5, hy + 2.2)
        F = Fr(X, Y, yaw)
        zd = 0.35
        mb = ctx.builder('bs_Bar_VIP')
        with mb.at(X, Y, 0, rot_z=yaw):
            # deck, skirting, steps
            mb.box_base((0, 0, 0.05), (2 * hx, 2 * hy, zd - 0.05), 'deck')
            for y in (-hy - 0.02, hy + 0.02):
                mb.box_base((0, y, 0.0), (2 * hx + 0.08, 0.04, zd), 'wood_dark')
            for x in (-hx - 0.02, hx + 0.02):
                mb.box_base((x, 0, 0.0), (0.04, 2 * hy, zd), 'wood_dark')
            for k, zt in enumerate((0.13, 0.24)):
                mb.box_base((0, -hy - 0.9 + k * 0.3 + 0.15, 0.05), (3.6, 0.3 + (1 - k) * 0.3, zt - 0.05), 'deck')
            # glass balustrade on the sides and the front (gap at the steps)
            runs = [((-hx + 0.1, -hy + 0.1), (-1.9, -hy + 0.1)), ((1.9, -hy + 0.1), (hx - 0.1, -hy + 0.1)),
                    ((-hx + 0.1, -hy + 0.1), (-hx + 0.1, hy - 1.0)), ((hx - 0.1, -hy + 0.1), (hx - 0.1, hy - 1.0))]
            for (ax, ay), (bx, by) in runs:
                L = math.hypot(bx - ax, by - ay)
                n = max(1, math.ceil(L / 1.6))
                for i in range(n + 1):
                    t = i / n
                    mb.cyl((ax + (bx - ax) * t, ay + (by - ay) * t, zd), 0.025, 1.0, 'chrome', segs=8)
                for i in range(n):
                    t0, t1 = i / n + 0.01, (i + 1) / n - 0.01
                    a = (ax + (bx - ax) * t0, ay + (by - ay) * t0)
                    b = (ax + (bx - ax) * t1, ay + (by - ay) * t1)
                    mb.quad((a[0], a[1], zd + 0.08), (b[0], b[1], zd + 0.08), (b[0], b[1], zd + 0.95), (a[0], a[1], zd + 0.95), 'glass')
                mb.tube((ax, ay, zd + 1.0), (bx, by, zd + 1.0), 0.03, 'wood', segs=8)
            # pergola: posts, beams, rafters, draped fabric
            zt = zd + 3.4
            xs, ys = (-8.7, -2.9, 2.9, 8.7), (-6.2, 0.0, 6.0)
            for x in xs:
                for y in ys:
                    mb.box_base((x, y, zd), (0.16, 0.16, 3.4), 'wood')
            for y in ys:
                mb.box_base((0, y, zt - 0.28), (17.7, 0.12, 0.28), 'wood')
            x = -8.7
            while x <= 8.71:
                mb.box_base((x, -0.1, zt), (0.06, 12.8, 0.17), 'wood_light')
                x += 0.87
            for k in range(10):
                xc = -8.27 + k * 1.74
                for y0, y1 in ((-6.2, 0.0), (0.0, 6.0)):
                    rows = []
                    for i in range(9):
                        t = i / 8
                        zz = zt - 0.04 - 0.42 * math.sin(PI * t)
                        yy = y0 + (y1 - y0) * t
                        rows += [(xc - 0.4, yy, zz), (xc + 0.4, yy, zz)]
                    mb.add(rows, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(8)], 'fabric:#f1e7d4', smooth=True)
            # pendant lamps
            for x in (-6.0, -2.0, 2.0, 6.0):
                for y in (-4.1, -1.3, 1.6):
                    mb.tube((x, y, zt - 0.6), (x, y, zd + 2.55), 0.006, 'rubber', segs=4)
                    mb.lathe([(0.03, 0.22), (0.07, 0.18), (0.16, 0.04), (0.19, 0.0)], (x, y, zd + 2.33), 'metalc:#b8902f', segs=14)
                    mb.sphere((x, y, zd + 2.34), 0.055, 'bulb_warm', segs=8, rings=5)
            # back wall, backlit shelves, bottles
            mb.box_base((0, hy - 0.25, zd), (12.0, 0.15, 3.0), 'wood_dark')
            for i in range(25):
                mb.box_base((-6.0 + 0.25 + i * 0.48, hy - 0.34, zd), (0.05, 0.03, 3.0), 'wood')
            mb.box_base((0, hy - 0.4, zd + 0.95), (8.0, 0.04, 1.45), 'emit:#ffc58a:3')
            for z in (zd + 1.05, zd + 1.5, zd + 1.95):
                mb.box_base((0, hy - 0.58, z), (8.0, 0.32, 0.025), 'glass_dark')
                xx = -3.9
                while xx < 3.9:
                    if rnd.random() > 0.1:
                        self.put('bottle', F, xx, hy - 0.58, z + 0.025, rnd.uniform(0, 6.28), rnd.uniform(0.9, 1.2))
                    xx += 0.12
            mb.box_base((0, hy - 0.6, zd), (8.0, 0.5, 0.9), 'wood_dark')
            mb.box_base((0, hy - 0.6, zd + 0.9), (8.1, 0.55, 0.04), 'bars_shops.marble')
            # the counter: fluted front, marble top, brass foot rail, warm LED
            cy0 = 3.3
            mb.box_base((0, cy0 + 0.35, zd), (9.0, 0.65, 1.06), 'wood_dark')
            for i in range(110):
                mb.cyl((-4.48 + i * 0.0815, cy0 - 0.01, zd + 0.05), 0.03, 0.98, 'wood', segs=6)
            mb.box_base((0, cy0 + 0.32, zd + 1.06), (9.3, 0.86, 0.05), 'bars_shops.marble')
            mb.box_base((0, cy0 - 0.08, zd + 1.03), (9.2, 0.03, 0.02), 'emit:#ffb35c:9')
            mb.tube((-4.4, cy0 - 0.25, zd + 0.22), (4.4, cy0 - 0.25, zd + 0.22), 0.025, 'metalc:#b8902f', segs=8)
            for x in (-4.0, -1.0, 2.0, 4.0):
                mb.tube((x, cy0 - 0.05, zd + 0.22), (x, cy0 - 0.25, zd + 0.22), 0.015, 'metalc:#b8902f', segs=6)
            with mb.at(0, cy0 + 0.35, zd + 0.02):
                till(mb, -3.0, 0.15)
            for x in (-1.6, 1.4):
                mb.lathe([(0.0, 0.0), (0.1, 0.0), (0.13, 0.24), (0.14, 0.25), (0.0, 0.25)], (x, cy0 + 0.25, zd + 1.11), 'chrome', segs=14)
                for j in range(2):
                    mb.cyl((x - 0.04 + j * 0.08, cy0 + 0.25, zd + 1.2), 0.032, 0.26, 'bars_shops.bottle', segs=7)
            for x in (-3.6, -2.3, -0.7, 0.7, 2.3, 3.6):
                self.put('stool', F, x, cy0 - 0.6, zd, rnd.uniform(0, 6.28))
            # lounge groups
            for gx in (-5.6, 0.0, 5.6):
                gy = -2.4
                mb.box_base((gx, gy, zd), (1.25, 0.7, 0.38), 'wood_dark')
                mb.box_base((gx, gy, zd + 0.38), (1.3, 0.75, 0.04), 'wood')
                mb.cyl((gx - 0.3, gy, zd + 0.42), 0.04, 0.08, 'plastic:#f4f0e6', segs=8)
                mb.sphere((gx - 0.3, gy, zd + 0.52), 0.018, 'bulb_warm', segs=6, rings=4)
                mb.lathe([(0.0, 0.0), (0.09, 0.0), (0.11, 0.2), (0.0, 0.2)], (gx + 0.25, gy, zd + 0.42), 'chrome', segs=12)
                mb.cyl((gx + 0.25, gy, zd + 0.5), 0.03, 0.28, 'bars_shops.bottle', segs=7)
                for j in range(3):
                    mb.cyl((gx - 0.05 + j * 0.12, gy + 0.2, zd + 0.42), 0.025, 0.14, 'glass', segs=8)
                base, cush = ('fabric:#e9e1d2', 'fabric:#2f5a52') if gx != 0.0 else ('fabric:#2b2b33', 'fabric:#b5643c')
                with mb.at(gx, gy + 1.3, zd):
                    sofa(mb, 2.2, base, cush)
                with mb.at(gx, gy - 1.3, zd, rot_z=PI):
                    sofa(mb, 2.2, base, cush)
                for sx in (-0.5, 0.5):
                    self.person(F, 'sit', gx + sx, gy + 1.25, 0.0, zd + 0.45)
                    if rnd.random() < 0.75:
                        self.person(F, 'sit', gx - sx, gy - 1.25, PI, zd + 0.45)
            # planters with palms and shrubs
            for (x, y, kind) in ((-8.2, -5.7, 'palm'), (8.2, -5.7, 'palm'), (-8.2, 5.2, 'palm'), (8.2, 5.2, 'palm'),
                                 (-8.2, -0.3, 'shrub'), (8.2, -0.3, 'shrub'), (-3.0, -5.8, 'shrub'), (3.0, -5.8, 'shrub')):
                mb.box_base((x, y, zd), (0.9, 0.9, 0.75), 'matte:#2a2a2a')
                mb.box_base((x, y, zd + 0.75), (0.96, 0.96, 0.04), 'wood_dark')
                mb.box_base((x, y, zd + 0.68), (0.8, 0.8, 0.08), 'dirt')
                if kind == 'palm':
                    palm(mb, x, y, zd + 0.75, 1.9, rnd)
                else:
                    shrub(mb, x, y, zd + 0.7, rnd, 0.5)
                mb.cyl((x, y - 0.48, zd + 0.02), 0.05, 0.06, 'metal_dark', segs=8)
            # rope line on the ground in front, a host stand at the gap
            ry_ = -hy - 1.7
            stanchion_line(mb, [(-7.0 + i * 1.75, ry_) for i in range(4)] + [(-1.3, ry_)])
            stanchion_line(mb, [(1.3, ry_)] + [(1.75 + i * 1.75, ry_) for i in range(4)])
            mb.box_base((2.4, ry_ - 0.9, 0.0), (0.6, 0.45, 1.1), 'wood_dark')
            mb.box((2.4, ry_ - 0.9, 1.12), (0.62, 0.48, 0.04), 'metalc:#b8902f')
            mb.box((2.4, ry_ - 1.13, 0.85), (0.5, 0.01, 0.1), 'emit:#ffcf7a:6')
        mb.build(self.col)
        self.text(F, 'Bar VIP', 0.0, hy - 0.36, zd + 2.55, 0.5, 'neon:#ffcf7a:12', 0.0, 'bold', 0.02)
        ctx.block_box(*F.w(0, 0), 2 * hx + 0.2, 2 * hy + 0.2, yaw)
        for x in (-5.0, 0.0, 5.0):
            self.point(f'vip_{x:.0f}', F, x, -1.0, zd + 3.0, 900, radius=0.4)
        self.point('vip_bar', F, 0.0, 4.4, zd + 3.0, 900, radius=0.4)
        # people
        for x in (-2.2, 0.6, 2.8):
            self.person(F, 'bartender', x, 4.6, 0.0, zd)
        for x in (-3.0, -1.6, 1.3, 3.3):
            if rnd.random() < 0.8:
                self.person(F, 'stand', x + rnd.uniform(-0.2, 0.2), cy0 - 0.65, PI + rnd.uniform(-0.4, 0.4), zd)
        for i in range(7):
            lx, ly = rnd.uniform(-7.5, 7.5), rnd.uniform(-5.2, 0.6)
            if abs(ly + 2.4) < 2.2 and min(abs(lx - g) for g in (-5.6, 0.0, 5.6)) < 1.6:
                continue
            self.person(F, 'stand', lx, ly, rnd.uniform(0, 6.28), zd)
        self.person(F, 'security', -1.7, -hy - 2.2, 0.0)
        self.person(F, 'security', 1.8, -hy - 2.2, 0.15)
        self.person(F, 'staff', 2.4, -hy - 2.95, 0.0)
        self.queue(F, -0.2, -hy - 2.7, PI, 3, seed='vip')

    # ==================================================================================================================
    # containers
    # ==================================================================================================================
    def container_shell(self, mb, col, deg, opening=None, L=6.06, D=2.44, H=2.59, ends='doors'):
        """A 20 ft container standing in the current frame on z = 0, long side along X, the front at -Y.
        `opening` = (x0, x1, z0, z1) cut out of the front wall."""
        mat = f'container:{col}:{deg}'
        t = 0.05
        mb.box_base((0, 0, 0), (L, D, 0.12), 'metal_dark')
        mb.box_base((0, 0, H - 0.08), (L, D, 0.08), mat)
        mb.box_base((0, D / 2 - t / 2, 0.12), (L, t, H - 0.2), mat)
        for sx in (-1, 1):
            mb.box_base((sx * (L / 2 - t / 2), 0, 0.12), (t, D, H - 0.2), mat)
        y = -D / 2 + t / 2
        if opening is None:
            mb.box_base((0, y, 0.12), (L, t, H - 0.2), mat)
        else:
            x0, x1, z0, z1 = opening
            if z0 > 0.13:
                mb.box_base((0, y, 0.12), (L, t, z0 - 0.12), mat)
            mb.box_base((0, y, z1), (L, t, H - 0.08 - z1), mat)
            mb.box_base(((-L / 2 + x0) / 2, y, z0), (x0 + L / 2, t, z1 - z0), mat)
            mb.box_base(((x1 + L / 2) / 2, y, z0), (L / 2 - x1, t, z1 - z0), mat)
        # corner posts, rails and castings
        for sx in (-1, 1):
            for sy in (-1, 1):
                mb.box_base((sx * (L / 2 - 0.08), sy * (D / 2 - 0.08), 0), (0.17, 0.17, H), 'paint:#2a2b2d')
                for z in (0.0, H - 0.12):
                    mb.box_base((sx * (L / 2 - 0.09), sy * (D / 2 - 0.09), z), (0.19, 0.19, 0.12), 'metal_dark')
        for sy in (-1, 1):
            mb.box_base((0, sy * (D / 2 - 0.05), H - 0.16), (L - 0.3, 0.1, 0.16), 'paint:#2a2b2d')
        if ends == 'doors':
            for k in range(4):
                yy = -0.85 + k * 0.57
                mb.tube((L / 2 + 0.04, yy, 0.2), (L / 2 + 0.04, yy, H - 0.2), 0.022, 'steel', segs=6)
                mb.box((L / 2 + 0.05, yy, 1.1), (0.04, 0.06, 0.3), 'metal_dark')

    def coffee_bar(self, p, rnd):
        ctx = self.ctx
        X0, Y0 = ctx.world(p)
        yaw = ctx.yaw(p)
        X, Y = self.spot(p['key'], X0, Y0, yaw, 4.3, 4.6)
        F = Fr(X, Y, yaw)
        deg = round(math.degrees(yaw)) % 360
        cy = 2.0                       # container centre (local y), its front at cy - 1.22
        fy = cy - 1.22
        zc = 0.1                       # on sleepers
        zf = zc + 0.12                 # inner floor
        mb = ctx.builder('bs_Coffee_Bar')
        with mb.at(X, Y, 0, rot_z=yaw):
            for x in (-2.4, 0.0, 2.4):
                mb.box_base((x, cy, 0.0), (0.25, 2.6, 0.1), 'wood_dark')
            with mb.at(0, cy, zc):
                self.container_shell(mb, '#2d4a3e', deg, opening=(-2.3, 2.3, 1.0, 2.2))
                # awning flap propped up from the top of the window, two struts
                a = math.radians(28)
                y0, z0 = -1.24, 2.2
                y1, z1 = y0 - 1.3 * math.cos(a), z0 + 1.3 * math.sin(a)
                v = [(-2.35, y0, z0), (2.35, y0, z0), (2.35, y1, z1), (-2.35, y1, z1)]
                v += [(q[0], q[1] + 0.03, q[2] + 0.04) for q in v]
                mb.add(v, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], f'container:#2d4a3e:{deg}')
                mb.box((0, y1 + 0.2, z1 - 0.12), (4.6, 0.02, 0.04), 'emit:#ffd9a0:7')
                for sx in (-2.0, 2.0):
                    mb.tube((sx, -1.25, 1.55), (sx, y1 + 0.1, z1 - 0.02), 0.02, 'steel', segs=6)
                # outside ledge, inner counter
                mb.box_base((0, -1.37, 0.98), (4.6, 0.3, 0.04), 'wood')
                for sx in (-1.8, 0.0, 1.8):
                    mb.box_base((sx, -1.3, 0.8), (0.04, 0.12, 0.18), 'steel')
                mb.box_base((0, -0.72, 0.12), (5.7, 0.9, 0.86), 'wood_dark')
                mb.box_base((0, -0.72, 0.98), (5.8, 0.95, 0.04), 'wood_light')
                # espresso machine with cups, grinder, pastry case, till
                with mb.at(-1.25, -0.75, 1.02):
                    mb.box_base((0, 0, 0), (0.78, 0.52, 0.42), 'paint:#a8261e')
                    mb.box_base((0, 0, 0.42), (0.8, 0.54, 0.03), 'chrome')
                    mb.box_base((0, 0.27, 0.05), (0.78, 0.02, 0.3), 'chrome')
                    for i in range(2):
                        gx = -0.18 + i * 0.36
                        mb.cyl((gx, 0.3, 0.2), 0.045, 0.1, 'chrome', segs=10)
                        mb.tube((gx, 0.3, 0.2), (gx, 0.48, 0.18), 0.012, 'rubber', segs=5)
                    mb.tube((0.36, 0.28, 0.3), (0.38, 0.34, 0.08), 0.008, 'chrome', segs=5)
                    for i in range(8):
                        mb.cyl((-0.3 + (i % 4) * 0.2, -0.12 + (i // 4) * 0.22, 0.45), 0.04, 0.07, 'plastic:#f6f4ef', segs=10, r_top=0.045)
                with mb.at(-0.55, -0.7, 1.02):
                    mb.box_base((0, 0, 0), (0.2, 0.25, 0.3), 'metal_dark')
                    mb.lathe([(0.03, 0.0), (0.09, 0.16), (0.1, 0.3), (0.0, 0.31)], (0, 0, 0.3), 'glass_dark', segs=12)
                with mb.at(0.85, -0.78, 1.02):
                    mb.box_base((0, 0, 0), (1.1, 0.55, 0.08), 'wood_dark')
                    mb.box_base((0, 0, 0.08), (1.06, 0.5, 0.012), 'emit:#fff1d6:5')
                    mb.box_base((0, 0.05, 0.27), (1.0, 0.35, 0.012), 'glass_dark')
                    for tier, z in enumerate((0.1, 0.29)):
                        for i in range(6):
                            px = -0.42 + i * 0.17
                            py = -0.08 + (i % 2) * 0.16
                            if (i + tier) % 3 == 0:
                                mb.sphere((px, py, z + 0.03), 0.065, 'matte:#c98a3a', scale=(1.0, 0.55, 0.45), segs=10, rings=6)
                            elif (i + tier) % 3 == 1:
                                mb.cyl((px, py, z), 0.045, 0.05, 'matte:#e8d2b0', segs=10)
                                mb.sphere((px, py, z + 0.05), 0.055, 'matte:#5a321c', scale=(1, 1, 0.7), segs=10, rings=5, cut_below=0.0)
                            else:
                                mb.torus((px, py, z + 0.025), 0.045, 0.022, 'matte:#e9a0b8', segs=12, rsegs=6)
                    for sx in (-0.55, 0.55):
                        mb.quad((sx, -0.27, 0.08), (sx, 0.25, 0.08), (sx, 0.25, 0.48), (sx, -0.27, 0.48), 'glass')
                    mb.quad((-0.55, -0.27, 0.08), (0.55, -0.27, 0.08), (0.55, -0.27, 0.48), (-0.55, -0.27, 0.48), 'glass')
                    mb.quad((-0.55, -0.27, 0.48), (0.55, -0.27, 0.48), (0.55, 0.25, 0.48), (-0.55, 0.25, 0.48), 'glass')
                with mb.at(0, -1.2, 0.0):
                    till(mb, 2.0, 0.55)
                # back wall inside: lining, shelf with cups and coffee bags, menu board
                mb.box_base((0, 1.13, 0.12), (5.9, 0.03, 2.35), 'wood_light')
                mb.box_base((0, 1.0, 1.25), (5.0, 0.25, 0.03), 'wood_dark')
                for i in range(14):
                    if i % 3 == 2:
                        mb.box_base((-2.3 + i * 0.35, 1.0, 1.28), (0.14, 0.09, 0.22), 'matte:#6b4a2b')
                    else:
                        mb.cyl((-2.3 + i * 0.35, 1.0, 1.28), 0.045, 0.09, 'plastic:#f6f4ef', segs=10)
                mb.box_base((0, 1.08, 1.55), (2.8, 0.04, 0.85), 'matte:#1e2421')
                mb.box_base((0, 1.07, 1.53), (2.9, 0.05, 0.04), 'wood')
                mb.box_base((0, 0.0, 2.42), (5.0, 0.12, 0.03), 'emit:#fff0d8:7')
            # deck with bistro tables
            mb.box_base((0, -2.5, 0.05), (7.6, 5.0, 0.07), 'deck')
            for (tx, ty) in ((-2.5, -1.9), (2.5, -1.9), (-2.5, -4.1), (2.5, -4.1)):
                mb.cyl((tx, ty, 0.12), 0.22, 0.03, 'metal_dark', segs=14)
                mb.cyl((tx, ty, 0.15), 0.03, 0.6, 'metal_dark', segs=8)
                mb.cyl((tx, ty, 0.75), 0.33, 0.03, 'wood_light', segs=18)
                mb.cyl((tx + 0.1, ty, 0.78), 0.035, 0.08, 'plastic:#f6f4ef', segs=10)
                for sx in (-1, 1):
                    with mb.at(tx + sx * 0.62, ty, 0.12, rot_z=PI / 2 * sx):
                        mb.box_base((0, 0, 0.42), (0.42, 0.42, 0.04), 'wood')
                        mb.box_base((0, 0.2, 0.46), (0.42, 0.03, 0.42), 'wood')
                        for lx in (-0.18, 0.18):
                            for ly in (-0.18, 0.18):
                                mb.tube((lx, ly, 0.0), (lx, ly, 0.42), 0.015, 'metal_dark', segs=5)
            # poles and festoons over the deck
            for sx in (-1, 1):
                mb.cyl((sx * 3.7, -4.9, 0.12), 0.06, 3.2, 'wood_dark', segs=8)
                festoon(mb, (sx * 2.9, fy - 0.05, 2.65), (sx * 3.7, -4.9, 3.25), 0.3)
            festoon(mb, (-3.7, -4.9, 3.25), (3.7, -4.9, 3.25), 0.5)
            festoon(mb, (-2.9, fy - 0.05, 2.65), (3.7, -4.9, 3.25), 0.5)
            # roof sign frame with the neon cup
            with mb.at(0, cy + 0.3, zc + 2.59):
                mb.box_base((0, 0, 0), (4.4, 0.08, 0.05), 'metal_dark')
                for sx in (-2.1, 2.1):
                    mb.box_base((sx, 0, 0.0), (0.06, 0.06, 1.25), 'metal_dark')
                mb.box_base((0, 0.06, 0.25), (4.3, 0.04, 0.95), 'matte:#121413')
                cx, cz = -1.6, 0.4
                cup = [(cx - 0.32, 0.0, cz + 0.62), (cx - 0.28, 0.0, cz + 0.18), (cx - 0.2, 0.0, cz + 0.06), (cx + 0.2, 0.0, cz + 0.06),
                       (cx + 0.28, 0.0, cz + 0.18), (cx + 0.32, 0.0, cz + 0.62), (cx - 0.32, 0.0, cz + 0.62)]
                mb.polyline(cup, 0.025, 'neon:#ffa040:13', segs=6)
                mb.torus((cx + 0.36, 0.0, cz + 0.4), 0.12, 0.022, 'neon:#ffa040:13', segs=14, rsegs=6, arc=PI, axis='Y', start=-PI / 2)
                mb.polyline([(cx - 0.45, 0.0, cz), (cx + 0.45, 0.0, cz)], 0.022, 'neon:#ffa040:13', segs=6)
                for k in range(3):
                    sx = cx - 0.15 + k * 0.15
                    mb.polyline([(sx + 0.04 * math.sin(i * 1.3), 0.0, cz + 0.7 + i * 0.06) for i in range(6)], 0.016, 'neon:#ffffff:12', segs=5)
        mb.build(self.col)
        self.text(F, 'Coffee / Bar', 0.45, cy + 0.3 - 0.06, zc + 2.59 + 0.5, 0.42, 'neon:#ffd27a:12', 0.0, 'bold', 0.02)
        for i, w in enumerate(('ESPRESSO', 'CAPPUCCINO', 'LATTE', 'CROISSANT')):
            self.text(F, w, -0.65 + (i // 2) * 1.3, cy + 1.08 - 0.03, zc + 2.05 - (i % 2) * 0.32, 0.13, 'matte:#ecebe4', 0.0, 'chalk', 0.005)
        ctx.block_box(*F.w(0, cy), 6.3, 2.7, yaw)
        for (tx, ty) in ((-2.5, -1.9), (2.5, -1.9), (-2.5, -4.1), (2.5, -4.1)):
            ctx.block_circle(*F.w(tx, ty), 0.4)
        self.point('coffee_in', F, 0.0, cy - 0.2, zc + 2.2, 250, color=(1.0, 0.85, 0.65))
        self.point('coffee_deck', F, 0.0, -3.0, 3.4, 1800, radius=0.3)
        # people
        self.person(F, 'bartender', -1.0, cy + 0.15, 0.0, zf)
        self.person(F, 'bartender', 1.3, cy + 0.2, 0.3, zf)
        self.queue(F, 0.2, fy - 0.85, PI, 4, z=0.12, seed='coffee')
        for (tx, ty) in ((-2.5, -1.9), (2.5, -1.9), (-2.5, -4.1), (2.5, -4.1)):
            for sx in (-1, 1):
                if rnd.random() < 0.6:
                    self.person(F, 'sit', tx + sx * 0.62, ty, PI / 2 * sx + PI, 0.12 + 0.46)
        self.person(F, 'stand', -1.0, -1.4, PI + 0.4, 0.12)
        self.person(F, 'stand', 1.4, -1.5, PI - 0.3, 0.12)

    # ==================================================================================================================
    # Fashion Street
    # ==================================================================================================================
    def boutique(self, mb, Fc, idx, rnd):
        """The inside and the glass front of one container boutique (current frame = the container, front -Y, floor z 0)."""
        L, D, H = 6.06, 2.44, 2.59
        col = CONTAINER_COLS[idx % len(CONTAINER_COLS)]
        deg = round(math.degrees(Fc.yaw)) % 360
        self.container_shell(mb, col, deg, opening=(-2.95, 2.95, 0.12, H - 0.35), ends='plain')
        # glazed front: mullions, panes, door
        y = -D / 2 + 0.03
        for x in (-2.95, -1.0, 1.0, 2.95):
            mb.box_base((x, y, 0.12), (0.07, 0.07, H - 0.47), 'metal_dark')
        mb.box_base((0, y, 0.12), (5.9, 0.07, 0.1), 'metal_dark')
        mb.box_base((0, y, H - 0.4), (5.9, 0.07, 0.06), 'metal_dark')
        for x0, x1 in ((-2.92, -1.03), (1.03, 2.92), (-0.97, 0.97)):
            mb.quad((x0, y, 0.22), (x1, y, 0.22), (x1, y, H - 0.4), (x0, y, H - 0.4), 'glass')
        mb.box_base((0.0, y, 0.22), (0.04, 0.06, H - 0.62), 'metal_dark')
        mb.tube((0.12, y - 0.06, 0.8), (0.12, y - 0.06, 1.6), 0.015, 'chrome', segs=6)
        # sign board above the front
        mb.box((0, -D / 2 - 0.06, H - 0.18), (3.4, 0.06, 0.3), 'matte:#141414')
        # inside: floor, lining, lights, rail with clothes, shelving, mirror, counter, dress form
        mb.box_base((0, 0.05, 0.12), (5.9, D - 0.2, 0.02), 'wood_light')
        mb.box_base((0, D / 2 - 0.08, 0.14), (5.9, 0.03, H - 0.3), f'matte:{BOUTIQUE_WALLS[idx % len(BOUTIQUE_WALLS)]}')
        for sx in (-1, 1):
            mb.box_base((sx * 2.93, 0.05, 0.14), (0.03, D - 0.3, H - 0.3), f'matte:{BOUTIQUE_WALLS[idx % len(BOUTIQUE_WALLS)]}')
        for yy in (-0.4, 0.4):
            mb.box_base((0, yy, H - 0.16), (5.4, 0.06, 0.03), 'emit:#fff6ea:7')
        mb.tube((-2.3, 0.78, 1.7), (1.8, 0.78, 1.7), 0.016, 'chrome', segs=8)
        for x in (-2.3, -0.25, 1.8):
            mb.tube((x, 0.78, 1.7), (x, 1.12, 1.7), 0.012, 'chrome', segs=5)
        x = -2.2
        while x < 1.75:
            if rnd.random() > 0.12:
                self.put('garment', Fc, x, 0.78, 1.71, PI / 2 + rnd.uniform(-0.15, 0.15), rnd.uniform(0.9, 1.05))
            x += 0.07
        with mb.at(2.55, 0.1, 0.14):
            for sy in (-1, 1):
                mb.box_base((0, sy * 0.8, 0), (0.6, 0.04, 2.0), 'wood_light')
            for z in (0.3, 0.7, 1.1, 1.5, 1.9):
                mb.box_base((0, 0, z), (0.6, 1.6, 0.025), 'wood_light')
                if z < 1.8:
                    for k in range(4):
                        n = rnd.randint(2, 5)
                        mat = FOLDED[(k + idx + int(z * 10)) % len(FOLDED)]
                        mb.box_base((0.0, -0.58 + k * 0.38, z + 0.025), (0.34, 0.3, 0.045 * n), mat)
        mb.box_base((-2.85, -0.4, 0.3), (0.03, 0.55, 1.7), 'chrome')
        mb.box_base((-2.5, 0.55, 0.14), (0.55, 0.9, 0.95), 'wood_dark')
        mb.box_base((-2.5, 0.55, 1.09), (0.6, 0.95, 0.03), 'wood_light')
        with mb.at(-2.5, 0.45, 0.0):
            till(mb, 0.0, 0.0)
        dress_form(mb, -1.6, -0.65, 0.14, ['fabric:#d8cbb5', 'fabric:#1a1a1d', 'fabric:#b3262e', 'fabric:#efe1c6'][idx % 4])

    def fashion_street(self, p1, p2, rnd):
        ctx = self.ctx
        Xa, Ya = ctx.world(p1)
        Xb, Yb = ctx.world(p2)
        yaw = 0.0
        X, Y = self.spot('Fashion Street', (Xa + Xb) / 2, (Ya + Yb) / 2, yaw, 16.2, 5.8)
        F = Fr(X, Y, yaw)
        pitch = 6.06 + 0.8
        xs = [(-1.5 + i) * pitch for i in range(4)]
        mb = ctx.builder('bs_Fashion_Street')
        k = 0
        with mb.at(X, Y, 0, rot_z=yaw):
            mb.box_base((0, 0, 0.05), (2 * xs[-1] + 6.06, 6.0, 0.08), 'deck')
            for row, (ry, rr) in enumerate(((4.22, 0.0), (-4.22, PI))):
                for i, cx in enumerate(xs):
                    for x in (-2.4, 0.0, 2.4):
                        lx, ly = rot2_local(x, 0.0, rr)
                        mb.box_base((cx + lx, ry + ly, 0.0), (0.25, 2.6, 0.1), 'wood_dark', rot_z=rr)
                    Fc = F.sub(cx, ry, rr)
                    with mb.at(cx, ry, 0.1, rot_z=rr):
                        self.boutique(mb, Fc, k, rnd)
                    k += 1
            # gates at both ends
            gx = xs[-1] + 3.03 + 1.3
            for sx in (-1, 1):
                for y in (-2.75, 2.75):
                    mb.box_base((sx * gx, y, 0.0), (0.8, 0.8, 0.05), 'steel')
                    mb.truss((sx * gx, y, 0.05), (sx * gx, y, 4.6), 0.4, 'metal')
                mb.truss((sx * gx, -2.75, 4.8), (sx * gx, 2.75, 4.8), 0.4, 'metal')
                mb.box_base((sx * gx, 0, 3.65), (0.14, 5.0, 0.95), 'matte:#121212')
                for z in (3.67, 4.58):
                    mb.tube((sx * (gx + 0.09), -2.5, z), (sx * (gx + 0.09), 2.5, z), 0.02, 'neon:#ff3d9a:12', segs=6)
                    mb.tube((sx * (gx - 0.09), -2.5, z), (sx * (gx - 0.09), 2.5, z), 0.02, 'neon:#ff3d9a:12', segs=6)
            # festoons: scallops along both fronts, straight runs across the street
            for ry in (2.97, -2.97):
                for cx in xs:
                    festoon(mb, (cx - 2.85, ry, 2.62), (cx + 2.85, ry, 2.62), 0.35)
            for cx in xs:
                festoon(mb, (cx, -2.97, 2.65), (cx, 2.97, 2.65), 0.6, step=0.55)
            # rolling racks and dress forms out on the boardwalk
            for sy in (-1, 1):
                with mb.at(0.0, sy * 2.15, 0.13):
                    for x in (-0.75, 0.75):
                        mb.tube((x, -0.25, 0.08), (x, 0.25, 0.08), 0.015, 'chrome', segs=6)
                        mb.tube((x, 0.0, 0.08), (x, 0.0, 1.6), 0.016, 'chrome', segs=6)
                        mb.sphere((x, -0.25, 0.04), 0.04, 'rubber', segs=6, rings=4)
                        mb.sphere((x, 0.25, 0.04), 0.04, 'rubber', segs=6, rings=4)
                    mb.tube((-0.75, 0.0, 1.6), (0.75, 0.0, 1.6), 0.016, 'chrome', segs=6)
                x = -0.65
                while x < 0.66:
                    self.put('garment', F, x, sy * 2.15, 0.13 + 1.61, PI / 2 + rnd.uniform(-0.2, 0.2), rnd.uniform(0.9, 1.05))
                    x += 0.065
            for sx in (-1, 1):
                dress_form(mb, sx * (xs[-1] + 2.2), 1.6, 0.13, 'fabric:#efe1c6')
                dress_form(mb, sx * (xs[-1] + 1.4), -1.7, 0.13, 'fabric:#1a1a1d')
        mb.build(self.col)
        # signs
        k = 0
        for ry, rr in ((4.22, 0.0), (-4.22, PI)):
            for cx in xs:
                Fc = F.sub(cx, ry, rr)
                self.text(Fc, BOUTIQUES[k % len(BOUTIQUES)], 0.0, -1.22 - 0.13, 0.1 + 2.59 - 0.27, 0.18, 'emit:#ffffff:7', 0.0, 'bold', 0.012)
                k += 1
        for sx in (-1, 1):
            self.text(F, 'Fashion Street', sx * (gx + 0.11), 0.0, 3.9, 0.5, 'neon:#ff3d9a:13', sx * PI / 2, 'bold', 0.02)
            self.text(F, 'Fashion Street', sx * (gx - 0.11), 0.0, 3.9, 0.5, 'neon:#ff3d9a:13', -sx * PI / 2, 'bold', 0.02)
        for ry in (4.22, -4.22):
            ctx.block_box(*F.w(0, ry), 2 * xs[-1] + 6.3, 2.6, yaw)
        for sx in (-1, 1):
            for y in (-2.75, 2.75):
                ctx.block_circle(*F.w(sx * gx, y), 0.5)
        for x in (-9.0, 0.0, 9.0):
            self.point(f'fashion_{x:.0f}', F, x, 0.0, 4.2, 1600, radius=0.3)
        # people: staff and a shopper in each boutique, shoppers along the boardwalk
        for ry, rr in ((4.22, 0.0), (-4.22, PI)):
            for cx in xs:
                Fc = F.sub(cx, ry, rr)
                self.person(Fc, 'staff', -2.5, -0.15, 0.0, 0.24)
                self.person(Fc, 'stand', rnd.uniform(-1.5, 1.2), 0.1, PI + rnd.uniform(-0.4, 0.4), 0.24)
                if rnd.random() < 0.5:
                    self.person(Fc, 'stand', 1.9, -0.3, -PI / 2 + rnd.uniform(-0.3, 0.3), 0.24)
        for i in range(18):
            lx = rnd.uniform(-xs[-1] - 3.0, xs[-1] + 3.0)
            ly = rnd.uniform(-1.6, 1.6)
            if abs(lx) < 1.1 and abs(ly) > 1.5:
                continue
            kind = 'walk' if rnd.random() < 0.6 else 'stand'
            ryaw = (PI / 2 if rnd.random() < 0.5 else -PI / 2) + rnd.uniform(-0.3, 0.3) if kind == 'walk' else rnd.uniform(0, 6.28)
            self.person(F, kind, lx, ly, ryaw, 0.13)
        return X, Y

    # ==================================================================================================================
    # Nibiru Merch Store
    # ==================================================================================================================
    def nibiru_merch(self, p, rnd):
        ctx = self.ctx
        X0, Y0 = ctx.world(p)
        yaw = ctx.yaw(p)
        hx, hy = 6.0, 4.0
        X, Y = self.spot(p['key'], X0, Y0, yaw, hx + 0.5, hy + 4.5)
        F = Fr(X, Y, yaw)
        ze, zr = 2.6, 4.1
        dark = 'tarp:#17161c'
        mb = ctx.builder('bs_Nibiru_Merch')
        with mb.at(X, Y, 0, rot_z=yaw):
            mb.box_base((0, 0, 0.05), (2 * hx, 2 * hy, 0.05), 'track_mat')
            # frame
            for x in (-6.0, -3.0, 0.0, 3.0, 6.0):
                for y in (-hy, hy):
                    mb.box_base((x, y, 0.0), (0.09, 0.09, ze), 'metal')
                    mb.box_base((x, y, 0.0), (0.3, 0.3, 0.02), 'steel')
                mb.tube((x, -hy, ze), (x, 0.0, zr), 0.05, 'metal', segs=6)
                mb.tube((x, hy, ze), (x, 0.0, zr), 0.05, 'metal', segs=6)
            for y in (-hy, hy):
                mb.tube((-hx, y, ze), (hx, y, ze), 0.05, 'metal', segs=6)
            mb.tube((-hx, 0, zr), (hx, 0, zr), 0.05, 'metal', segs=6)
            gable_roof(mb, -hx, hx, -hy, hy, ze, zr, dark, ov=0.25)
            # walls: back and ends (with their gable triangles)
            mb.quad((hx, hy, 0.05), (-hx, hy, 0.05), (-hx, hy, ze), (hx, hy, ze), dark)
            for sx in (-1, 1):
                x = sx * hx
                mb.quad((x, -hy, 0.05), (x, hy, 0.05), (x, hy, ze), (x, -hy, ze), dark)
                mb.add([(x, -hy, ze), (x, hy, ze), (x, 0.0, zr)], [(0, 1, 2)], dark)
            # valance with the sign, neon under it
            mb.box_base((0, -hy - 0.06, ze - 0.55), (2 * hx, 0.06, 0.55), 'matte:#0d0d12')
            mb.box_base((0, -hy - 0.1, ze - 0.6), (2 * hx, 0.03, 0.03), 'neon:#a177ff:12')
            # display wall: T-shirts with prints, posters, picture lights
            mb.box_base((0, hy - 0.4, 0.1), (11.0, 0.08, 2.35), 'matte:#0c0c10')
            tees = ['fabric:#111114', 'fabric:#f1eee8', 'fabric:#6a2bd9', 'fabric:#2bb3d6', 'fabric:#7a7f87', 'fabric:#111114']
            for c in range(6):
                for r in range(3):
                    tx = -3.4 + c * 1.36
                    tz = 2.25 - r * 0.75
                    with mb.at(tx, hy - 0.47, tz):
                        slab_xz(mb, TEE, 0.0, 0.02, tees[(c + r) % len(tees)])
                        mb.box((0, -0.015, -0.3), (0.2, 0.006, 0.2), 'bars_shops.poster')
            for x in (-4.85, 4.85):
                mb.box_base((x, hy - 0.46, 0.7), (0.8, 0.02, 1.15), 'bars_shops.poster')
                mb.box_base((x, hy - 0.45, 0.66), (0.86, 0.01, 1.23), 'metal_dark')
            mb.tube((-5.2, hy - 1.2, 2.5), (5.2, hy - 1.2, 2.5), 0.025, 'metal_dark', segs=6)
            for i in range(7):
                sx = -4.5 + i * 1.5
                mb.tube((sx, hy - 1.2, 2.5), (sx, hy - 1.05, 2.3), 0.06, 'metal_dark', segs=10, caps=True)
                mb.disc((sx, hy - 1.04, 2.29), 0.05, 'emit:#fff2dc:12', segs=10)
            # hoodie rails at the ends
            for sx in (-1, 1):
                x = sx * (hx - 0.6)
                mb.tube((x, -1.2, 1.7), (x, 2.4, 1.7), 0.016, 'chrome', segs=6)
                for y in (-1.2, 2.4):
                    mb.tube((x, y, 0.1), (x, y, 1.7), 0.016, 'chrome', segs=6)
                yy = -1.1
                while yy < 2.35:
                    self.put('garment', F, x, yy, 1.71, rnd.uniform(-0.15, 0.15), rnd.uniform(1.0, 1.1))
                    yy += 0.075
            # long counter at the front with stacks, tills and a neon strip
            cy = -hy + 1.4
            mb.box_base((0, cy, 0.1), (10.0, 0.6, 0.95), 'matte:#111114')
            mb.box_base((0, cy - 0.04, 1.05), (10.2, 0.75, 0.04), 'wood')
            mb.box_base((0, cy - 0.31, 0.16), (10.0, 0.02, 0.025), 'neon:#a177ff:12')
            for i in range(3):
                mb.box_base((-4.0 + i * 0.2, cy - 0.32, 0.25 + i * 0.25), (0.02, 0.02, 0.02), 'metal_dark')
            with mb.at(0, cy - 0.3, 0.05):
                till(mb, -1.8, 0.16)
                till(mb, 2.2, 0.16)
            for i in range(10):
                x = -4.5 + i * 0.75
                if abs(x + 1.8) < 0.5 or abs(x - 2.2) < 0.5:
                    continue
                mb.box_base((x, cy - 0.05, 1.09), (0.36, 0.3, 0.05 * rnd.randint(3, 7)), tees[i % len(tees)])
            # queue lanes with belts, two feather flags
            for lx in (-3.6, -1.0, 1.4, 4.0):
                stanchion_line(mb, [(lx, -hy - 0.8), (lx, -hy - 3.0), (lx, -hy - 5.2)], belt=True)
            for sx in (-1, 1):
                x = sx * (hx + 0.9)
                mb.box_base((x, -hy - 0.4, 0), (0.5, 0.5, 0.04), 'metal_dark')
                mb.tube((x, -hy - 0.4, 0.04), (x, -hy - 0.4, 3.6), 0.02, 'metal', segs=6)
                pts = [(0.0, 3.55), (0.6, 3.45), (0.7, 2.5), (0.55, 1.2), (0.0, 1.0)]
                with mb.at(x, -hy - 0.4, 0.0, rot_z=-PI / 2 if sx > 0 else PI / 2):
                    slab_xz(mb, pts, 0.0, 0.01, 'tarp:#6a2bd9')
        mb.build(self.col)
        self.text(F, 'Nibiru Merch Store', 0.0, -hy - 0.1, ze - 0.42, 0.32, 'emit:#ffffff:8', 0.0, 'bold', 0.02)
        ctx.block_box(*F.w(0, 0), 2 * hx + 0.3, 2 * hy + 0.3, yaw)
        self.area_down('nibiru_in', F, 0.0, 0.0, ze - 0.1, 1500, 4.0, color=(0.95, 0.93, 1.0))
        self.spot_at('nibiru_wall', F, (0.0, -hy - 1.5, 3.6), (0.0, hy - 0.4, 1.5), 1200, color=(0.9, 0.85, 1.0), angle=55)
        for x in (-3.5, 0.4, 3.5):
            self.person(F, 'staff', x + rnd.uniform(-0.3, 0.3), cy + 0.75, 0.0, 0.1)
        self.queue(F, -2.3, -hy - 0.55, PI, 6, seed='nibiru1')
        self.queue(F, 2.7, -hy - 0.55, PI, 5, seed='nibiru2')
        for i in range(4):
            self.person(F, 'stand', rnd.uniform(-4.5, 4.5), rnd.uniform(0.2, 2.6), rnd.uniform(-0.6, 0.6) + PI, 0.1)

    # ==================================================================================================================
    # Lidl
    # ==================================================================================================================
    def lidl_logo(self, mb, F, lx, ly, z, size, both=False):
        """The Lidl mark on a white-edged plate: blue square, yellow disc, red ring, blue name. Faces -Y of the frame."""
        s = size
        mb.box((lx, ly + 0.02, z), (s * 1.07, 0.12, s * 1.07), 'emit:#ffffff:2.5')
        mb.box((lx, ly, z), (s, 0.14, s), f'emit:{LIDL_BLUE}:3')
        faces = [(-1, 0.0)] + ([(1, PI)] if both else [])
        for sgn, rr in faces:
            y = ly + sgn * 0.07
            mb.tube((lx, y, z), (lx, y + sgn * 0.02, z), s * 0.42, f'emit:{LIDL_YELLOW}:4', segs=32, caps=True)
            mb.torus((lx, y + sgn * 0.025, z), s * 0.42, s * 0.022, f'emit:{LIDL_RED}:5', segs=40, rsegs=6, axis='Y')
            X, Y = F.w(lx, y + sgn * 0.06)
            self.ctx.text('Lidl', (X, Y, z - s * 0.12), s * 0.36, f'emit:{LIDL_BLUE}:3', rot_z=F.yaw + rr, extrude=0.015, col=MOD, font_name='black')

    def lidl(self, d, rnd):
        ctx = self.ctx
        X0, Y0, X1, Y1 = ctx.rect_world(d)
        W, D = 35.0, 24.0
        back = min(X1, 247.5) - 1.0
        X, Y = back - D / 2, (Y0 + Y1) / 2
        yaw = -PI / 2                   # the front looks west, towards the festival
        F = Fr(X, Y, yaw)
        hw, hd = W / 2, D / 2
        ze, zr = 4.2, 4.2 + hd * math.tan(math.radians(15))
        mb = ctx.builder('bs_Lidl')
        with mb.at(X, Y, 0, rot_z=yaw):
            mb.box_base((0, 0, 0.05), (W + 0.4, D + 0.4, 0.15), 'matte:#c9cdd0')
            v = [(-4.2, -hd - 0.2, 0.2), (4.2, -hd - 0.2, 0.2), (4.2, -hd - 1.6, 0.05), (-4.2, -hd - 1.6, 0.05)]
            mb.add(v + [(q[0], q[1], 0.05) for q in v[:2]], [(0, 1, 2, 3), (1, 5, 2), (0, 3, 4)], 'concrete')
            # portal frames, purlins
            for i in range(8):
                x = -hw + i * W / 7
                for y in (-hd, hd):
                    mb.box_base((x, y, 0.2), (0.3, 0.2, ze - 0.2), 'metal')
                mb.tube((x, -hd, ze), (x, 0.0, zr), 0.12, 'metal', segs=4)
                mb.tube((x, hd, ze), (x, 0.0, zr), 0.12, 'metal', segs=4)
            for f in (0.0, 0.33, 0.66, 1.0):
                for sgn in (-1, 1):
                    yy = sgn * hd * (1 - f)
                    zz = ze + (zr - ze) * f
                    mb.tube((-hw, yy, zz - 0.12), (hw, yy, zz - 0.12), 0.05, 'metal', segs=4)
            gable_roof(mb, -hw, hw, -hd, hd, ze + 0.12, zr + 0.12, 'canvas', ov=0.35)
            mb.box_base((0, 0, zr + 0.1), (W + 0.7, 0.4, 0.08), 'metal')
            # walls: back, gable ends, the glazed front with its blue fascia
            mb.box_base((0, hd - 0.05, 0.2), (W, 0.1, ze - 0.2), 'paint:#e8eaeb')
            for sx in (-1, 1):
                x = sx * (hw - 0.05)
                mb.box_base((x, 0, 0.2), (0.1, D, ze - 0.2), 'paint:#e8eaeb')
                mb.add([(x, -hd, ze), (x, hd, ze), (x, 0.0, zr)], [(0, 1, 2)], 'canvas')
            yf = -hd
            mb.box_base((0, yf, 3.0), (W, 0.14, ze - 3.0 + 0.15), f'paint:{LIDL_BLUE}')
            mb.box_base((0, yf - 0.08, 2.98), (W, 0.03, 0.08), f'emit:{LIDL_YELLOW}:5')
            mb.box_base((0, yf, 0.2), (W, 0.12, 0.25), 'metal_dark')
            x = -hw
            while x < hw - 0.1:
                x1 = min(hw, x + 2.5)
                if not (x1 > -3.0 and x < 3.0):
                    mb.quad((x, yf, 0.45), (x1, yf, 0.45), (x1, yf, 3.0), (x, yf, 3.0), 'glass')
                mb.box_base((x, yf, 0.2), (0.08, 0.16, 2.8), 'metal')
                x = x1
            mb.box_base((hw, yf, 0.2), (0.08, 0.16, 2.8), 'metal')
            # entrance: sliding doors, canopy on two posts with downlights, the logo standing on it
            for x0 in (-3.0, 0.0):
                mb.box_base((x0 + 1.5, yf + 0.1, 0.2), (3.0, 0.08, 0.06), 'metal_dark')
                mb.box_base((x0 + 1.5, yf + 0.1, 2.6), (3.0, 0.08, 0.4), 'metal_dark')
            for x0, x1 in ((-2.9, -0.6), (0.6, 2.9)):
                mb.quad((x0, yf + 0.1, 0.26), (x1, yf + 0.1, 0.26), (x1, yf + 0.1, 2.6), (x0, yf + 0.1, 2.6), 'glass')
                for x in (x0, x1):
                    mb.box_base((x, yf + 0.1, 0.26), (0.05, 0.05, 2.34), 'metal_dark')
            mb.box_base((0, yf - 1.6, 3.0), (9.0, 3.2, 0.35), 'paint:#e8eaeb')
            mb.box_base((0, yf - 3.22, 3.0), (9.0, 0.06, 0.35), f'paint:{LIDL_BLUE}')
            mb.box_base((0, yf - 3.27, 3.0), (9.0, 0.02, 0.04), f'emit:{LIDL_YELLOW}:6')
            for sx in (-4.2, 4.2):
                mb.box_base((sx, yf - 2.9, 0.0), (0.2, 0.2, 3.0), 'metal')
            for x in (-3.0, -1.0, 1.0, 3.0):
                for y in (-0.8, -2.3):
                    mb.disc((x, yf + y, 2.99), 0.12, 'emit:#f4f8ff:12', segs=12)
            self.lidl_logo(mb, F, 0.0, yf - 2.2, 3.35 + 1.25, 2.4)
            for sx in (-0.9, 0.9):
                mb.box_base((sx, yf - 2.2, 3.35), (0.08, 0.08, 0.15), 'metal')
            # interior: ceiling light lines, gondolas of goods, fridges along the back, checkouts, a produce stand
            for y in (-8.0, -4.0, 0.0, 4.0, 8.0):
                mb.box_base((0, y, 3.95), (W - 2.0, 0.18, 0.05), 'emit:#f2f6ff:8')
                for x in (-12.0, 0.0, 12.0):
                    mb.tube((x, y, 4.0), (x, y, ze + 0.2), 0.006, 'steel', segs=4)
            gx = -13.0
            while gx <= 13.01:
                mb.box_base((gx, 1.5, 0.2), (0.92, 13.5, 0.12), 'paint:#5a5f66')
                mb.box_base((gx, 1.5, 0.32), (0.9, 13.4, 1.6), 'bars_shops.products')
                mb.box_base((gx, 1.5, 1.92), (0.94, 13.5, 0.05), 'paint:#e5e7e9')
                for y in (-5.25, 8.25):
                    mb.box_base((gx, y, 0.2), (0.96, 0.06, 1.95), 'paint:#e5e7e9')
                mb.box_base((gx, -2.0, 3.2), (0.9, 0.04, 0.35), f'paint:{LIDL_BLUE}' if int(gx) % 2 else f'paint:{LIDL_YELLOW}')
                mb.tube((gx, -2.0, 3.55), (gx, -2.0, 4.0), 0.006, 'steel', segs=4)
                gx += 2.6
            mb.box_base((0, hd - 0.55, 0.2), (W - 3.0, 0.75, 2.1), 'bars_shops.products')
            mb.box_base((0, hd - 0.95, 0.25), (W - 3.0, 0.03, 1.95), 'glass')
            mb.box_base((0, hd - 0.9, 2.25), (W - 3.0, 0.12, 0.14), 'emit:#eef6ff:8')
            for i in range(4):
                cx = -14.5 + i * 3.0
                mb.box_base((cx, -8.6, 0.2), (0.8, 3.0, 0.7), 'paint:#2c2f33')
                mb.box_base((cx, -8.2, 0.9), (0.55, 2.0, 0.02), 'rubber')
                mb.box_base((cx + 0.45, -9.0, 0.9), (0.3, 0.3, 0.3), 'plastic:#1c1d20')
                mb.box((cx + 0.45, -9.0, 1.3), (0.03, 0.3, 0.2), 'emit:#cfe8ff:4')
                mb.tube((cx - 0.3, -7.2, 0.9), (cx - 0.3, -7.2, 2.4), 0.02, 'steel', segs=5)
                mb.box((cx - 0.3, -7.2, 2.55), (0.3, 0.3, 0.3), 'emit:#ffffff:4')
            with mb.at(-6.5, -9.5, 0.2):
                mb.box_base((0, 0, 0), (2.4, 1.2, 0.75), 'wood_light')
                for i, c in enumerate(['#e0b020', '#c8102e', '#3f8f2f', '#e86a1c', '#7a3b8f', '#d9c27a']):
                    with mb.at(-0.8 + (i % 3) * 0.8, -0.3 + (i // 3) * 0.6, 0.75, rot_z=0.0):
                        mb.box_base((0, 0, 0), (0.7, 0.5, 0.18), 'wood')
                        for j in range(6):
                            mb.sphere((-0.22 + (j % 3) * 0.22, -0.1 + (j // 3) * 0.2, 0.19), 0.085, f'matte:{c}', segs=8, rings=5)
            for k in range(4):
                mb.box_base((3.6, -10.4, 0.2 + k * 0.12), (0.45, 0.32, 0.12), 'plastic:#c8102e')
            # trolley shelter with nested trolleys, pallets of water by the facade
            with mb.at(11.5, yf - 4.0, 0.0):
                for sx in (-2.0, 2.0):
                    for sy in (-1.1, 1.1):
                        mb.box_base((sx, sy, 0.0), (0.08, 0.08, 2.3), 'metal')
                mb.box_base((0, 0, 2.3), (4.4, 2.6, 0.1), f'paint:{LIDL_BLUE}')
                mb.box_base((0, -1.32, 2.3), (4.4, 0.03, 0.1), f'emit:{LIDL_YELLOW}:5')
                for sy in (-0.55, 0.55):
                    mb.tube((-2.0, sy, 0.6), (2.0, sy, 0.6), 0.02, 'steel', segs=5)
            for row, sy in enumerate((-0.55, 0.55)):
                for i in range(7):
                    self.put('trolley', F, 11.5 - 1.6 + i * 0.36, yf - 4.0 + sy - 0.05, 0.0, PI)
            for i in range(6):
                px, py = -14.2 + (i % 3) * 1.4, yf - 1.2 - (i // 3) * 1.1
                with mb.at(px, py, 0.0):
                    for sx in (-0.55, 0.0, 0.55):
                        mb.box_base((sx, 0, 0), (0.1, 0.8, 0.1), 'wood_light')
                    mb.box_base((0, 0, 0.1), (1.2, 0.8, 0.04), 'wood_light')
                    h = 1.0 + 0.2 * (i % 2)
                    mb.box_base((0, 0, 0.144), (1.16, 0.76, h), 'bars_shops.waterpack')
                    mb.box_base((0, 0, 0.144 + h), (1.18, 0.78, 0.02), 'matte:#c9a870')
                    for sy in (-0.2, 0.2):
                        mb.box_base((0, sy, 0.144 + h), (1.19, 0.03, 0.025), 'plastic:#1f56a0')
            # totem
            with mb.at(-12.0, yf - 9.0, 0.0):
                mb.box_base((0, 0, 0), (2.0, 1.0, 0.4), 'concrete')
                mb.box_base((0, 0, 0.4), (1.6, 0.5, 7.6), f'paint:{LIDL_BLUE}')
                mb.box_base((0, 0, 8.0), (1.7, 0.6, 0.08), 'metal')
                mb.box_base((0, -0.26, 0.6), (1.2, 0.02, 0.04), f'emit:{LIDL_YELLOW}:5')
                mb.box_base((0, 0.26, 0.6), (1.2, 0.02, 0.04), f'emit:{LIDL_YELLOW}:5')
            self.lidl_logo(mb, F.sub(-12.0, yf - 9.0), 0.0, 0.0, 7.1, 1.4, both=True)
            for k in range(3):
                mb.cyl((-4.0 - k * 1.8, yf - 4.0, 0.0), 0.1, 0.9, 'paint:#2a2d31', segs=10)
        mb.build(self.col)
        self.text(F, 'Magazin Lidl', -11.0, yf - 0.1, 3.25, 0.62, 'emit:#ffffff:7', 0.0, 'bold', 0.03)
        self.text(F, 'Magazin Lidl', 11.0, yf - 0.1, 3.25, 0.62, 'emit:#ffffff:7', 0.0, 'bold', 0.03)
        Ft = F.sub(-12.0, yf - 9.0)
        self.text(Ft, 'Magazin', 0.0, -0.27, 5.6, 0.34, 'emit:#ffffff:6', 0.0, 'bold', 0.015)
        self.text(Ft, 'Magazin', 0.0, 0.27, 5.6, 0.34, 'emit:#ffffff:6', PI, 'bold', 0.015)
        # footprints, lamps
        ctx.block_rect(X - hd - 0.3, Y - hw - 0.3, X + hd + 0.3, Y + hw + 0.3)
        ctx.block_box(*F.w(-12.0, yf - 9.0), 2.0, 1.0, yaw)
        ctx.block_box(*F.w(11.5, yf - 4.0), 4.6, 2.8, yaw)
        ctx.block_box(*F.w(-12.8, yf - 1.75), 4.4, 2.4, yaw)
        for x in (-8.0, 8.0):
            self.area_down(f'lidl_in{x:.0f}', F, x, 0.0, 3.85, 3500, 8.0, color=(0.95, 0.97, 1.0))
        self.point('lidl_canopy', F, 0.0, yf - 1.6, 2.8, 900, color=(0.95, 0.97, 1.0), radius=0.3)
        # people
        for i in range(4):
            self.person(F, 'staff', -14.5 + i * 3.0 + 0.75, -8.2, -PI / 2, 0.2)
        self.person(F, 'staff', -5.5, 6.0, PI / 2, 0.2)
        self.person(F, 'staff', 7.3, -1.0, -PI / 2, 0.2)
        self.person(F, 'security', 3.6, yf - 0.9, 0.0)
        for i in range(16):
            ax = -11.7 + 2.6 * rnd.randint(0, 9)
            ly = rnd.uniform(-4.5, 7.5)
            self.person(F, 'walk' if rnd.random() < 0.5 else 'stand', ax + rnd.uniform(-0.25, 0.25), ly, rnd.choice((0.0, PI)) + rnd.uniform(-0.3, 0.3), 0.2)
        for i in range(4):
            self.queue(F, -14.5 + i * 3.0 - 0.5, -7.5, PI, rnd.randint(1, 3), z=0.2, seed=f'lidl{i}')
        for i in range(7):
            self.person(F, 'walk', rnd.uniform(-6.0, 6.0), yf - rnd.uniform(3.0, 12.0), rnd.uniform(0, 6.28))
        self.person(F, 'stand', 10.2, yf - 4.3, PI)

    # ==================================================================================================================
    # TOP-UP kiosks and ATMs
    # ==================================================================================================================
    def topup(self, d, mb, rnd):
        ctx = self.ctx
        X0, Y0 = ctx.world(d)
        yaw = self.alley_yaw(X0, Y0)
        X, Y = self.spot(d['id'], X0, Y0, yaw, 1.8, 1.6, amin=0.5, bmargin=0.3, rmax=10.0)
        F = Fr(X, Y, yaw)
        H = 2.55
        body, band = 'paint:#f2f2ef', 'paint:#13a38a'
        with mb.at(X, Y, 0, rot_z=yaw):
            mb.box_base((0, 0, 0.05), (3.1, 2.5, 0.12), 'metal_dark')
            mb.box_base((0, 1.17, 0.17), (3.0, 0.06, H - 0.17), body)
            for sx in (-1, 1):
                mb.box_base((sx * 1.47, 0, 0.17), (0.06, 2.4, H - 0.17), body)
            yf = -1.17
            mb.box_base((0, yf, 0.17), (3.0, 0.06, 0.83), body)
            mb.box_base((0, yf, 1.85), (3.0, 0.06, H - 1.85), body)
            for x0, x1 in ((-1.5, -1.25), (-0.35, 0.35), (1.25, 1.5)):
                mb.box_base(((x0 + x1) / 2, yf, 1.0), (x1 - x0, 0.06, 0.85), body)
            mb.box_base((0, yf - 0.035, 0.55), (3.0, 0.012, 0.18), band)
            for sx in (-1, 1):
                mb.box_base((sx * 1.505, 0, 0.55), (0.012, 2.4, 0.18), band)
            mb.box_base((0, 0, H), (3.5, 2.9, 0.12), 'paint:#2a2d31')
            mb.box_base((0, -1.46, H - 0.04), (3.5, 0.03, 0.03), 'emit:#19e0b8:8')
            # serving windows: ledges, card readers, half-open hatches, a lit inside
            for wx in (-0.8, 0.8):
                mb.box_base((wx, yf - 0.16, 0.98), (0.95, 0.32, 0.04), 'steel')
                mb.box_base((wx + 0.25, yf - 0.2, 1.02), (0.09, 0.16, 0.045), 'plastic:#1c1d20')
                mb.box((wx + 0.25, yf - 0.2, 1.07), (0.06, 0.07, 0.008), 'emit:#9fffe6:4')
                mb.box_base((wx, yf - 0.04, 1.6), (0.9, 0.012, 0.25), 'glass')
                mb.box_base((wx, yf + 0.25, 0.17), (0.9, 0.4, 0.8), 'paint:#3a3d42')
            mb.box_base((0, 0.0, H - 0.04), (2.8, 2.2, 0.03), 'emit:#eef8ff:6')
            mb.box_base((0, 1.12, 0.6), (2.6, 0.03, 1.5), 'matte:#e9edf0')
            # side screen, roof sign box
            mb.box_base((1.52, 0.0, 1.35), (0.04, 1.05, 0.7), 'metal_dark')
            mb.box_base((1.545, 0.0, 1.39), (0.02, 0.95, 0.62), 'led:#19e0b8:#3de0ff:7')
            mb.box_base((0, 0, H + 0.12), (2.9, 0.38, 0.55), 'matte:#121417')
            for sy in (-1, 1):
                mb.tube((-1.42, sy * 0.21, H + 0.15), (1.42, sy * 0.21, H + 0.15), 0.018, 'neon:#19e0b8:12', segs=6)
            mb.box_base((-1.0, 1.4, 0.0), (0.5, 0.4, 0.9), 'paint:#2a2d31')
        self.text(F, 'TOP-UP', 0.0, -0.21, H + 0.24, 0.32, 'emit:#ffffff:8', 0.0, 'black', 0.02)
        self.text(F, 'TOP-UP', 0.0, 0.21, H + 0.24, 0.32, 'emit:#ffffff:8', PI, 'black', 0.02)
        ctx.block_box(X, Y, 3.2, 2.6, yaw)
        self.point(f'{d["id"]}', F, 0.0, -2.3, 3.2, 700, radius=0.25)
        for wx in (-0.8, 0.8):
            self.person(F, 'staff', wx, -0.4, 0.0, 0.17)
            self.queue(F, wx + rnd.uniform(-0.1, 0.1), -1.85, PI, rnd.randint(2, 4), seed=d['id'] + str(wx))

    def atm(self, d, mb, rnd):
        ctx = self.ctx
        X0, Y0 = ctx.world(d)
        yaw = self.alley_yaw(X0, Y0)
        X, Y = self.spot(d['id'], X0, Y0, yaw, 1.0, 1.0, amin=0.5, bmargin=0.3, rmax=10.0)
        F = Fr(X, Y, yaw)
        with mb.at(X, Y, 0, rot_z=yaw):
            mb.box_base((0, 0, 0.0), (1.5, 1.3, 0.1), 'concrete')
            mb.box_base((0, 0.05, 0.1), (1.3, 1.1, 2.3), 'paint:#2b2f36')
            mb.box_base((0, -0.5, 0.1), (1.3, 0.06, 0.12), 'metal_dark')
            mb.box_base((0, -0.53, 0.9), (0.9, 0.06, 0.95), 'steel')
            mb.box_base((0, -0.57, 1.35), (0.42, 0.02, 0.32), 'emit:#8fd0ff:5')
            mb.box_base((0, -0.65, 1.0), (0.42, 0.22, 0.04), 'metal_dark')
            for i in range(12):
                mb.box_base((-0.09 + (i % 3) * 0.09, -0.64 - 0.06 * (i // 3) + 0.1, 1.04), (0.06, 0.045, 0.012), 'metal')
            mb.box_base((0.3, -0.58, 1.3), (0.12, 0.03, 0.02), 'emit:#7dff6a:4')
            mb.box_base((0, -0.58, 1.12), (0.35, 0.03, 0.025), 'metal_dark')
            mb.box_base((0, -0.62, 1.88), (1.2, 0.3, 0.06), 'paint:#2b2f36')
            mb.box_base((0, -0.62, 1.86), (0.6, 0.2, 0.02), 'emit:#eef6ff:6')
            mb.box_base((0, 0.05, 2.4), (1.4, 0.5, 0.42), 'matte:#123a6b')
        self.text(F, 'ATM', 0.0, 0.05 - 0.27, 2.5, 0.3, 'emit:#ffffff:8', 0.0, 'black', 0.02)
        self.text(F, 'ATM', 0.0, 0.05 + 0.27, 2.5, 0.3, 'emit:#ffffff:8', PI, 'black', 0.02)
        ctx.block_box(X, Y, 1.5, 1.3, yaw)
        self.person(F, 'queue', 0.05, -1.05, PI)
        if rnd.random() < 0.7:
            self.queue(F, 0.3, -2.0, PI, 1, seed=d['id'])

    # ==================================================================================================================
    # instanced protos
    # ==================================================================================================================
    def protos(self):
        ctx = self.ctx
        made = {}
        mb = ctx.builder('bs_proto_bottle')
        mb.lathe([(0.0, 0.0), (0.034, 0.0), (0.036, 0.01), (0.036, 0.19), (0.026, 0.23), (0.013, 0.26), (0.013, 0.3), (0.016, 0.305), (0.0, 0.31)],
                 (0, 0, 0), 'bars_shops.bottle', segs=8)
        made['bottle'] = mb
        mb = ctx.builder('bs_proto_keg')
        mb.lathe([(0.0, 0.0), (0.18, 0.0), (0.2, 0.03), (0.2, 0.085), (0.208, 0.1), (0.2, 0.115), (0.2, 0.485), (0.208, 0.5), (0.2, 0.515), (0.2, 0.57), (0.18, 0.6), (0.0, 0.6)],
                 (0, 0, 0), 'steel', segs=16)
        mb.cyl((0, 0, 0.6), 0.03, 0.05, 'chrome', segs=8)
        made['keg'] = mb
        mb = ctx.builder('bs_proto_crate')
        mb.box_base((0, 0, 0), (0.4, 0.3, 0.02), 'bars_shops.crate')
        for sx in (-1, 1):
            mb.box_base((sx * 0.192, 0, 0), (0.016, 0.3, 0.29), 'bars_shops.crate')
            mb.box_base((0, sx * 0.142, 0), (0.4, 0.016, 0.29), 'bars_shops.crate')
        for i in range(4):
            for j in range(3):
                mb.cyl((-0.135 + i * 0.09, -0.08 + j * 0.08, 0.2), 0.013, 0.1, 'glass_dark', segs=5)
        made['crate'] = mb
        mb = ctx.builder('bs_proto_hightable')
        mb.cyl((0, 0, 0), 0.26, 0.03, 'metal_dark', segs=16)
        mb.cyl((0, 0, 0.03), 0.03, 1.05, 'metal_dark', segs=8)
        mb.lathe([(0.3, 0.02), (0.2, 0.25), (0.11, 0.6), (0.2, 0.95), (0.37, 1.08), (0.37, 1.1), (0.0, 1.1)], (0, 0, 0), 'fabric:#f2f0ea', segs=20)
        mb.cyl((0.08, 0.05, 1.1), 0.035, 0.12, 'plastic:#eef0f2', segs=10, r_top=0.04)
        made['hightable'] = mb
        mb = ctx.builder('bs_proto_stool')
        mb.cyl((0, 0, 0), 0.19, 0.025, 'metal_dark', segs=14)
        mb.cyl((0, 0, 0.025), 0.025, 0.66, 'chrome', segs=8)
        mb.torus((0, 0, 0.3), 0.15, 0.012, 'chrome', segs=16, rsegs=5)
        for k in range(4):
            a = k * PI / 2
            mb.tube((0, 0, 0.3), (0.15 * math.cos(a), 0.15 * math.sin(a), 0.3), 0.01, 'chrome', segs=4)
        mb.cyl((0, 0, 0.68), 0.19, 0.07, 'wood_dark', segs=16)
        made['stool'] = mb
        mb = ctx.builder('bs_proto_garment')
        mb.torus((0, 0, -0.035), 0.03, 0.004, 'chrome', segs=8, rsegs=4, arc=PI * 1.3, axis='Y', start=-0.2)
        mb.tube((0, 0, -0.06), (0, 0, -0.08), 0.004, 'chrome', segs=4)
        mb.polyline([(-0.2, 0, -0.16), (0, 0, -0.08), (0.2, 0, -0.16), (-0.2, 0, -0.16)], 0.005, 'plastic:#1c1d20', segs=4)
        with mb.at(0, 0, -0.13):
            slab_xz(mb, TEE, 0.0, 0.035, 'bars_shops.cloth')
        made['garment'] = mb
        mb = ctx.builder('bs_proto_trolley')
        bw, bl = 0.28, 0.45
        for z, sc in ((0.45, 0.85), (0.95, 1.0)):
            pts = [(-bw * sc, -bl, z), (bw * sc, -bl, z), (bw, bl, z), (-bw, bl, z), (-bw * sc, -bl, z)]
            mb.polyline(pts, 0.008, 'chrome', segs=4)
        for i in range(9):
            y = -bl + i * 2 * bl / 8
            for sx in (-1, 1):
                mb.tube((sx * bw * 0.9, y, 0.45), (sx * bw, y, 0.95), 0.005, 'chrome', segs=4)
        for i in range(6):
            x = -bw + i * 2 * bw / 5
            mb.tube((x * 0.85, -bl, 0.45), (x, -bl, 0.95), 0.005, 'chrome', segs=4)
            mb.tube((x, bl, 0.45), (x, bl, 0.95), 0.005, 'chrome', segs=4)
            mb.tube((x * 0.9, -bl, 0.45), (x * 0.95, bl, 0.45), 0.005, 'chrome', segs=4)
        mb.tube((-bw, bl + 0.12, 1.0), (bw, bl + 0.12, 1.0), 0.018, 'plastic:#c8102e', segs=8)
        for sx in (-1, 1):
            mb.tube((sx * bw, bl, 0.95), (sx * bw, bl + 0.12, 1.0), 0.01, 'chrome', segs=4)
            mb.tube((sx * bw * 0.85, -bl + 0.05, 0.1), (sx * bw, bl, 0.1), 0.012, 'chrome', segs=4)
            mb.tube((sx * bw, bl, 0.1), (sx * bw, bl, 0.45), 0.012, 'chrome', segs=4)
            for y, xs in ((-bl + 0.05, 0.85), (bl, 1.0)):
                mb.tube((sx * bw * xs - 0.015, y, 0.06), (sx * bw * xs + 0.015, y, 0.06), 0.055, 'rubber', segs=10, caps=True)
        made['trolley'] = mb
        for name, mbp in made.items():
            pl = self.inst[name]
            if not pl:
                continue
            proto = mbp.build(self.col)
            ctx.scatter(f'bs_{name}s', proto, pl, self.col)

    # ==================================================================================================================
    def run(self):
        ctx = self.ctx
        _register_materials()
        self.release_preblocks()
        rnd = ctx.rng('bars_shops')
        lidl = next((d for d in ctx.decor if d['id'] == 'lidl'), None)
        if lidl:
            self.lidl(lidl, ctx.rng('bs:lidl'))
        bars = {p['key']: p for p in ctx.of_kind('bar')}
        for key, sp in FESTIVAL.items():
            if key in bars:
                self.festival_bar(bars[key], sp, ctx.rng('bs:' + key))
        if 'Bar 1' in bars:
            self.bar_vip(bars['Bar 1'], ctx.rng('bs:vip'))
        if 'Bar 8' in bars:
            self.coffee_bar(bars['Bar 8'], ctx.rng('bs:coffee'))
        shops = {p['key']: p for p in ctx.of_kind('magazin')}
        if 'Magazin 1' in shops and 'Magazin 2' in shops:
            self.fashion_street(shops['Magazin 1'], shops['Magazin 2'], ctx.rng('bs:fashion'))
        if 'Magazin 3' in shops:
            self.nibiru_merch(shops['Magazin 3'], ctx.rng('bs:nibiru'))
        kmb = ctx.builder('bs_Kiosks')
        for d in ctx.decor_of('topup'):
            self.topup(d, kmb, ctx.rng('bs:' + d['id']))
        for d in ctx.decor_of('atm'):
            self.atm(d, kmb, ctx.rng('bs:' + d['id']))
        kmb.build(self.col)
        self.protos()
        for n in self.notes:
            print('bars_shops NOTE:', n)
        print(f'bars_shops: {self.lamps} lamps, {sum(len(v) for v in self.inst.values())} instances')
        _ = rnd


def rot2_local(x, y, a):
    c, s = math.cos(a), math.sin(a)
    return (x * c - y * s, x * s + y * c)


def build(ctx):
    _Bars(ctx).run()
