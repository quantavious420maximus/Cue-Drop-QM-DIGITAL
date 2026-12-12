"""
Cue Drop festival map: the three small stages.

  Scenă 4  The Fool Stand-up Comedy  a striped big-top comedy tent (faces west), layout 74,60
  Scenă 5  Eclipse Music Spot        a DJ platform in the round under a ring truss (faces south), layout 59,33
  Scenă 6  The Bus                   a double-decker party bus with a fold-down stage and a festoon yard (faces south), layout 30,40

Every venue is built in its own local frame (front = -Y) and turned into place with its rot_z.
"""
import math

from . import materials
from .core import PI, local_to_world, yaw_towards

COL = 'StagesSmall'
C4, C5, C6 = '#7dff6a', '#a177ff', '#ff6b4a'


# ----------------------------------------------------------------------------------------------------------------------
# helpers
# ----------------------------------------------------------------------------------------------------------------------
class Frame:
    """A venue's local frame: local (lx, ly, z) to world, local yaw to world yaw."""

    def __init__(self, X, Y, yaw):
        self.X, self.Y, self.yaw = X, Y, yaw

    def w(self, lx, ly, z=0.0):
        X, Y = local_to_world(self.X, self.Y, self.yaw, lx, ly)
        return (X, Y, z)

    def xy(self, lx, ly):
        return local_to_world(self.X, self.Y, self.yaw, lx, ly)

    def ry(self, a=0.0):
        return self.yaw + a


def _v(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def _norm(d):
    ln = math.sqrt(sum(c * c for c in d)) or 1.0
    return tuple(c / ln for c in d)


def festoon(mb, p0, p1, sag=0.6, spacing=0.9, bulb='bulb_warm'):
    """A string of festoon bulbs hanging between two points (builder frame)."""
    L = math.dist(p0, p1)
    n = max(2, int(L / spacing))
    pts = []
    for i in range(n + 1):
        t = i / n
        x, y, z = _v(p0, p1, t)
        pts.append((x, y, z - sag * 4 * t * (1 - t)))
    mb.polyline(pts, 0.012, 'rubber', segs=4)
    for p in pts[1:-1]:
        mb.tube(p, (p[0], p[1], p[2] - 0.07), 0.02, 'rubber', segs=5, caps=True)
        mb.sphere((p[0], p[1], p[2] - 0.12), 0.05, bulb, segs=6, rings=4)
    return pts


def speaker_stack(mb, subs=2, tops=3, w=1.15):
    """A ground stack facing -Y: sub-bass cabinets with line-array tops on a rigging frame, standing on z = 0."""
    z = 0.0
    for _ in range(subs):
        mb.box_base((0, 0, z), (w, 0.85, 0.62), 'paint:#141517')
        mb.box_base((0, -0.43, z + 0.04), (w - 0.08, 0.03, 0.54), 'fabric:#0b0b0c')
        for sx in (-1, 1):
            mb.box_base((sx * (w / 2 + 0.02), 0, z + 0.25), (0.04, 0.22, 0.08), 'metal_dark')
        z += 0.62
    mb.box_base((0, 0, z), (w - 0.1, 0.6, 0.06), 'metal_dark')
    z += 0.06
    for i in range(tops):
        mb.box_base((0, 0.03 * i, z), (w - 0.15, 0.52, 0.34), 'paint:#141517', rot_z=0)
        mb.box_base((0, -0.27 + 0.03 * i, z + 0.03), (w - 0.25, 0.03, 0.28), 'fabric:#0b0b0c')
        z += 0.35
    return z


def barrier(mb, L=2.5):
    """A steel crowd barrier (bike rack) along local X, centred at the origin."""
    h = L / 2
    for x in (-h + 0.05, h - 0.05):
        mb.tube((x, 0, 0.08), (x, 0, 1.1), 0.022, 'steel', segs=6)
        mb.tube((x, -0.32, 0.03), (x, 0.32, 0.03), 0.02, 'steel', segs=5)
    mb.tube((-h + 0.05, 0, 1.1), (h - 0.05, 0, 1.1), 0.022, 'steel', segs=6)
    mb.tube((-h + 0.05, 0, 0.18), (h - 0.05, 0, 0.18), 0.02, 'steel', segs=6)
    n = int(L / 0.2)
    for i in range(1, n):
        x = -h + 0.05 + (L - 0.1) * i / n
        mb.tube((x, 0, 0.18), (x, 0, 1.1), 0.01, 'steel', segs=4)


def moving_head(mb, p, aim, lens):
    """A moving-head fixture hanging under a truss at p (builder frame), its head pointed at `aim`."""
    mb.box((p[0], p[1], p[2] - 0.09), (0.38, 0.32, 0.18), 'metal_dark')
    piv = (p[0], p[1], p[2] - 0.45)
    for sx in (-1, 1):
        mb.box((p[0] + sx * 0.2, p[1], p[2] - 0.32), (0.05, 0.14, 0.34), 'metal_dark')
    d = _norm(tuple(aim[i] - piv[i] for i in range(3)))
    a = tuple(piv[i] - d[i] * 0.16 for i in range(3))
    b = tuple(piv[i] + d[i] * 0.26 for i in range(3))
    mb.tube(a, b, 0.15, 'metal_dark', segs=12, caps=True)
    mb.tube(b, tuple(b[i] + d[i] * 0.025 for i in range(3)), 0.12, lens, segs=12, caps=True)


def par_can(mb, p, aim, lens, r=0.11):
    d = _norm(tuple(aim[i] - p[i] for i in range(3)))
    b = tuple(p[i] + d[i] * 0.3 for i in range(3))
    mb.tube(p, b, r, 'metal_dark', segs=10, caps=True)
    mb.tube(b, tuple(b[i] + d[i] * 0.02 for i in range(3)), r * 0.85, lens, segs=10, caps=True)
    mb.tube((p[0], p[1], p[2] + 0.2), p, 0.015, 'metal_dark', segs=4)


def dj_booth(mb, w=2.4, d=0.85, led='led:#a177ff:#ffffff:8', z=0.0):
    """A DJ booth facing -Y (front panel LED), standing on z: decks, mixer and a laptop on top."""
    mb.box_base((0, 0, z), (w, d, 1.0), 'paint:#101012')
    mb.box_base((0, -d / 2 - 0.01, z + 0.06), (w - 0.1, 0.02, 0.86), led)
    mb.box_base((0, 0, z + 1.0), (w + 0.06, d + 0.06, 0.04), 'metal_dark')
    top = z + 1.04
    for x in (-0.62, 0.62):
        mb.box_base((x, 0.05, top), (0.34, 0.42, 0.1), 'metal_dark')
        mb.cyl((x, 0.0, top + 0.1), 0.11, 0.012, 'chrome', segs=20)
        mb.box_base((x, 0.21, top + 0.1), (0.2, 0.06, 0.012), 'emit:#7ab8ff:4')
    mb.box_base((0, 0.05, top), (0.34, 0.4, 0.1), 'metal_dark')
    for i in range(4):
        mb.cyl((-0.11 + i * 0.075, 0.0, top + 0.1), 0.015, 0.03, 'emit:#ff9a3d:6', segs=6)
    mb.box_base((0, 0.3, top), (0.36, 0.25, 0.02), 'metal_dark')
    with mb.at(0, 0.38, top + 0.02):
        mb.box((0, 0.0, 0.13), (0.36, 0.015, 0.25), 'screen_off')
        mb.box((0, -0.01, 0.13), (0.33, 0.004, 0.21), 'emit:#cfd8ff:3')


def chair_proto(ctx):
    ch = ctx.builder('ss_chair')
    ch.box((0, 0, 0.44), (0.44, 0.42, 0.035), 'plastic:#1d1e22')
    ch.box((0, 0.2, 0.72), (0.42, 0.035, 0.26), 'plastic:#1d1e22')
    for x in (-0.2, 0.2):
        ch.tube((x, -0.2, 0.0), (x, 0.215, 0.88), 0.013, 'steel', segs=5)
        ch.tube((x, 0.2, 0.0), (x, -0.06, 0.43), 0.013, 'steel', segs=5)
    ch.tube((-0.2, -0.16, 0.08), (0.2, -0.16, 0.08), 0.01, 'steel', segs=4)
    return ch.build(ctx.col(COL))


def pallet(mb, x, y, z, rot=0.0):
    """A EUR pallet 1.2 x 0.8 x 0.144 m lying flat, its top at z + 0.144."""
    with mb.at(x, y, z, rot_z=rot):
        for i in range(5):
            yy = -0.4 + 0.05 + i * 0.175
            mb.box_base((0, yy, 0.122), (1.2, 0.1, 0.022), 'wood_light')
        for xx in (-0.55, 0.0, 0.55):
            for yy in (-0.33, 0.0, 0.33):
                mb.box_base((xx, yy, 0.022), (0.1, 0.14, 0.078), 'wood_light')
            mb.box_base((xx, 0, 0.1), (0.1, 0.8, 0.022), 'wood')
        for yy in (-0.35, 0.0, 0.35):
            mb.box_base((0, yy, 0.0), (1.2, 0.1, 0.022), 'wood')


def parasol(mb, x, y, mat, r=1.45, h=2.5):
    mb.cyl((x, y, 0), 0.25, 0.08, 'concrete', segs=12)
    mb.tube((x, y, 0.08), (x, y, h + 0.25), 0.025, 'wood', segs=6, caps=True)
    mb.lathe([(0.03, h + 0.3), (r * 0.5, h + 0.12), (r, h - 0.12), (r * 1.001, h - 0.2)], (x, y, 0), mat, segs=8, smooth=False)
    for i in range(8):
        a = 2 * PI * (i + 0.5) / 8
        mb.tube((x, y, h - 0.4), (x + math.cos(a) * r * 0.6, y + math.sin(a) * r * 0.6, h + 0.0), 0.01, 'wood', segs=4)


def bin_(mb, x, y, mat='plastic:#2f6b3a'):
    mb.cyl((x, y, 0), 0.32, 1.0, mat, segs=14)
    mb.cyl((x, y, 1.0), 0.34, 0.06, 'plastic:#1d1e22', segs=14)


# ----------------------------------------------------------------------------------------------------------------------
# materials of this module
# ----------------------------------------------------------------------------------------------------------------------
def _register(night, tent_c):
    cx, cy = tent_c

    def tent(nt):
        P = nt.coords()
        x, y, _ = nt.xyz(P)
        ang = nt.math('ARCTAN2', nt.math('SUBTRACT', y, cy), nt.math('SUBTRACT', x, cx))
        band = nt.math('GREATER_THAN', nt.math('FRACT', nt.math('MULTIPLY', ang, 44 / (2 * PI))), 0.5)
        col = nt.mix(band, '#7c141c', '#eee2c6')
        col = nt.mix(nt.math('MULTIPLY', nt.noise(P, 1.1, detail=4), 0.16), col, '#3a2a20')
        extra = {'Emission_Color': col, 'Emission_Strength': 0.22} if night else {}
        nt.pbr(col, rough=0.55, normal=nt.bump(nt.noise(P, 1.8, detail=5, distortion=0.6), 0.22, 0.03), Sheen_Weight=0.2, **extra)

    def brick(nt):
        x, y, z = nt.xyz(nt.coords())
        v = nt.new('ShaderNodeCombineXYZ', X=nt.math('ADD', x, y), Y=z, Z=0.0)
        b = nt.new('ShaderNodeTexBrick', Vector=v.outputs[0], Scale=1.0, Color1='#5e2216', Color2='#8f3d26', Mortar='#a99c88',
                   Mortar_Size=0.012, Brick_Width=0.23, Row_Height=0.075, Bias=0.0)
        grime = nt.noise(nt.coords(), 1.4, detail=6, rough=0.7)
        col = nt.mix(nt.math('MULTIPLY', grime, 0.35), b.outputs['Color'], '#1a0e0a')
        nt.pbr(col, rough=0.88, normal=nt.bump(nt.math('SUBTRACT', 1.0, b.outputs['Fac']), 0.6, 0.01))

    def floor(nt):
        P = nt.coords()
        b = nt.new('ShaderNodeTexBrick', Vector=P, Scale=1.0, Color1='#2b2c31', Color2='#24252a', Mortar='#09090b',
                   Mortar_Size=0.01, Brick_Width=1.0, Row_Height=1.0, offset=0.0)
        studs = nt.voronoi(P, 11.0)
        wear = nt.noise(P, 0.6, detail=5)
        col = nt.mix(nt.math('MULTIPLY', wear, 0.25), b.outputs['Color'], '#4a4b50')
        nt.pbr(col, rough=nt.ramp(wear, [(0.3, 0.35), (0.7, 0.6)]), normal=nt.bump(nt.math('ADD', nt.math('MULTIPLY', studs, 0.3), nt.math('SUBTRACT', 1.0, b.outputs['Fac'])), 0.4, 0.01))

    def window(nt):
        P = nt.coords()
        if night:
            glow = nt.ramp(nt.noise(P, 0.9, detail=3), [(0.3, '#ff9a55'), (0.7, '#ffd29a')])
            nt.pbr('#06080a', rough=0.06, Emission_Color=glow, Emission_Strength=2.6)
        else:
            nt.pbr(nt.ramp(nt.noise(P, 0.5, detail=2), [(0.3, '#0b1014'), (0.7, '#1a242a')]), rough=0.05, Specular_IOR_Level=0.8)

    def chalkboard(nt):
        P = nt.coords()
        smear = nt.noise(P, 3.0, detail=6, rough=0.7)
        nt.pbr(nt.ramp(smear, [(0.3, '#1b2420'), (0.75, '#2d3a35')]), rough=0.92)

    def eclipse_black(nt):
        nt.pbr('#020203', rough=0.7)

    materials.register('stages_small.tent', tent)
    materials.register('stages_small.brick', brick)
    materials.register('stages_small.floor', floor)
    materials.register('stages_small.window', window)
    materials.register('stages_small.chalkboard', chalkboard)
    materials.register('stages_small.black', eclipse_black)


def _totem(ctx, mb, fr, lx, ly, label, color, rot=0.0):
    """A small 'Scenă N' totem by a venue: a dark post with a glowing plate, its face along the local front turned by rot."""
    with mb.at(lx, ly, 0, rot_z=rot):
        mb.box_base((0, 0, 0), (1.7, 0.45, 0.08), 'concrete')
        mb.box_base((0, 0, 0.08), (1.5, 0.25, 2.9), 'paint:#141416')
        mb.box_base((0, -0.13, 2.1), (1.4, 0.02, 0.62), f'emit:{color}:2.5')
        mb.box_base((0, -0.13, 0.45), (1.4, 0.02, 0.05), f'emit:{color}:4')
    X, Y = fr.xy(*_rot2_add(lx, ly, rot, 0.0, -0.155))
    ctx.text(label, (X, Y, 2.27), 0.3, 'paint:#0c0c0e', rot_z=fr.ry(rot), extrude=0.008, col=COL, font_name='black')


def _rot2_add(lx, ly, rot, dx, dy):
    c, s = math.cos(rot), math.sin(rot)
    return (lx + dx * c - dy * s, ly + dx * s + dy * c)


# ----------------------------------------------------------------------------------------------------------------------
# Scenă 4: The Fool Stand-up Comedy (a big-top comedy tent, open to the west)
# ----------------------------------------------------------------------------------------------------------------------
TW, TD = 13.0, 16.0        # half width (local X, north-south), half depth (local Y, west-east)
EAVE, PEAK = 3.6, 11.5


def _ring_pt(th, t):
    c, s = math.cos(th), math.sin(th)
    k = min(TW / abs(c) if abs(c) > 1e-6 else 1e9, TD / abs(s) if abs(s) > 1e-6 else 1e9)
    ox, oy = c * k, s * k
    ix, iy = 0.45 * c, max(-6.0, min(6.0, 6.0 * s * 2.5)) + 0.45 * s
    return (ix + (ox - ix) * t, iy + (oy - iy) * t, EAVE + (PEAK - EAVE) * (1 - t) ** 1.7)


def roof_z(lx, ly):
    """Height of the tent canvas above a local point (approximate, by searching the loft parameters)."""
    best, bz = 1e9, EAVE
    for i in range(72):
        th = 2 * PI * i / 72
        for j in range(21):
            x, y, z = _ring_pt(th, j / 20)
            d = (x - lx) ** 2 + (y - ly) ** 2
            if d < best:
                best, bz = d, z
    return bz


def festoon_under(mb, p0, p1, spacing=0.8, clear=0.35):
    """A festoon inside the tent, sagging enough to stay under the canvas."""
    sag = 0.4
    for k in range(1, 10):
        t = k / 10
        x, y, z = _v(p0, p1, t)
        need = (z - (roof_z(x, y) - clear)) / (4 * t * (1 - t))
        sag = max(sag, need)
    festoon(mb, p0, p1, sag=sag, spacing=spacing)


def _tent_center(ctx):
    p = ctx.point('Scenă 4')
    X, Y = ctx.world(p)
    yaw = ctx.yaw(p)
    # the alley 'aleea-sud' runs ~10 m south of the point: slide the tent north (local -X) until its stakes clear it
    for shift in range(8, 15):
        fr = Frame(*local_to_world(X, Y, yaw, -float(shift), 0.0), yaw)
        worst = min(ctx.alley_clearance(*fr.xy(lx, ly)) for lx in (TW + 3.0,) for ly in (-TD - 3, -TD / 2, 0, TD / 2, TD + 3))
        if worst > 1.5:
            return fr, shift
    return fr, shift


def build_tent(ctx, fr):
    col = ctx.col(COL)
    rnd = ctx.rng('ss:tent')
    yaw = fr.yaw
    mb = ctx.builder('ss4_tent')
    st = ctx.builder('ss4_structure')
    lights = 0

    with mb.at(fr.X, fr.Y, 0, rot_z=yaw), st.at(fr.X, fr.Y, 0, rot_z=yaw):
        # -- roof: a two-pole big top, lofted from a ring round the ridge out to the eave rectangle
        N, M = 88, 16
        rings = []
        for j in range(M + 1):
            t = j / M
            ring = []
            for i in range(N):
                ring.append(_ring_pt(2 * PI * i / N, t))
            rings.append(ring)
        mb.loft(rings, 'stages_small.tent', smooth=True, cap_start=True)
        # roof seams (darker welded seams radiating out)
        for i in range(0, N, 4):
            st.polyline([(r[i][0], r[i][1], r[i][2] - 0.03) for r in rings[::2]] + [(rings[-1][i][0], rings[-1][i][1], rings[-1][i][2] - 0.03)], 0.018, 'tarp:#3b0a0e', segs=4)

        # -- king poles, quarter poles, flags
        for py in (-6.0, 6.0):
            st.cyl((0, py, 0.0), 0.35, 0.05, 'steel', segs=12)
            st.tube((0, py, 0.05), (0, py, PEAK + 1.6), 0.13, 'paint:#c9c3b5', segs=12, caps=True)
            st.sphere((0, py, PEAK + 1.7), 0.16, 'metalc:#c9a227', segs=10, rings=6)
            st.tube((0, py, PEAK + 1.7), (0, py, PEAK + 3.0), 0.025, 'steel', segs=5)
            st.poly([(0, py, PEAK + 3.0), (0, py, PEAK + 2.25), (1.4, py, PEAK + 2.62)], f'tarp:{C4}')
            st.poly([(1.4, py, PEAK + 2.62), (0, py, PEAK + 2.25), (0, py, PEAK + 3.0)], f'tarp:{C4}')
        for (qx, qy) in ((-6.5, -10), (6.5, -10), (-6.5, 0), (6.5, 0)):
            st.tube((qx, qy, 0.0), (qx, qy, roof_z(qx, qy) - 0.02), 0.07, 'steel', segs=8)
            st.cyl((qx, qy, 0.0), 0.2, 0.04, 'steel', segs=10)

        # -- side poles along the perimeter, guy ropes and stakes, eave beam
        per = []
        nx, ny = 8, 10
        for i in range(nx + 1):
            per.append((-TW + 2 * TW * i / nx, -TD, (0, -1)))
            per.append((-TW + 2 * TW * i / nx, TD, (0, 1)))
        for i in range(1, ny):
            per.append((-TW, -TD + 2 * TD * i / ny, (-1, 0)))
            per.append((TW, -TD + 2 * TD * i / ny, (1, 0)))
        stakes = []
        for (x, y, (ox, oy)) in per:
            st.tube((x, y, 0.0), (x, y, EAVE + 0.35), 0.05, 'metal', segs=6, caps=True)
            st.cyl((x, y, 0.0), 0.12, 0.03, 'steel', segs=8)
            if abs(x) == TW and abs(y) == TD:
                dirs = [(ox, oy), ((1 if x > 0 else -1), 0)] if oy > 0 else [((1 if x > 0 else -1) * 0.7, -0.7)]
            elif oy < 0:
                dirs = []          # the open front: no ropes across the entrance
            else:
                dirs = [(ox, oy)]
            for (dx, dy) in dirs:
                sx, sy = x + dx * 2.9, y + dy * 2.9
                st.tube((x, y, EAVE + 0.3), (sx, sy, 0.06), 0.011, 'matte:#d9d2bd', segs=4)
                st.box_base((sx, sy, 0.0), (0.06, 0.06, 0.12), 'steel')
                st.tube((sx, sy, 0.12), (sx, sy, 0.0), 0.04, f'plastic:#e0b020', segs=6, caps=True)
                stakes.append((sx, sy))
        rect = [(-TW, -TD), (TW, -TD), (TW, TD), (-TW, TD), (-TW, -TD)]
        st.polyline([(x, y, EAVE + 0.02) for x, y in rect], 0.05, 'metal', segs=6)

        # -- walls on the closed sides (north, south, east); the west side (local -Y) is open
        walls = [((-TW, -TD), (-TW, TD)), ((TW, TD), (TW, -TD)), ((-TW, TD), (TW, TD))]
        for (a, b) in walls:
            mb.quad((a[0], a[1], 0.32), (b[0], b[1], 0.32), (b[0], b[1], EAVE), (a[0], a[1], EAVE), 'stages_small.tent')
            mb.quad((a[0], a[1], 0.04), (b[0], b[1], 0.04), (b[0], b[1], 0.34), (a[0], a[1], 0.34), 'tarp:#2a1414')
        # half-tied door flaps rolled up at the front corners
        for sx in (-1, 1):
            st.tube((sx * (TW - 0.3), -TD - 0.05, 0.4), (sx * (TW - 0.3), -TD - 0.05, EAVE - 0.1), 0.28, 'stages_small.tent', segs=10)
        # scalloped valance along all four eaves
        for (a, b) in [((-TW, -TD), (TW, -TD)), ((TW, -TD), (TW, TD)), ((TW, TD), (-TW, TD)), ((-TW, TD), (-TW, -TD))]:
            L = math.dist(a, b)
            n = int(L / 1.0)
            ox, oy = (b[1] - a[1]) / L, -(b[0] - a[0]) / L
            for i in range(n):
                p0 = _v((a[0], a[1], 0), (b[0], b[1], 0), i / n)
                p1 = _v((a[0], a[1], 0), (b[0], b[1], 0), (i + 1) / n)
                pm = _v(p0, p1, 0.5)
                m = 'tarp:#7c141c' if i % 2 else 'tarp:#eee2c6'
                o = 0.06
                mb.poly([(p0[0] + ox * o, p0[1] + oy * o, EAVE + 0.05), (pm[0] + ox * o, pm[1] + oy * o, EAVE - 0.45), (p1[0] + ox * o, p1[1] + oy * o, EAVE + 0.05)], m)
                mb.poly([(p1[0] + ox * o, p1[1] + oy * o, EAVE + 0.05), (pm[0] + ox * o, pm[1] + oy * o, EAVE - 0.45), (p0[0] + ox * o, p0[1] + oy * o, EAVE + 0.05)], m)

        # -- festoons along the open front and both long eaves, outside; and inside, ridge to corners
        for (a, b) in [((-TW, -TD - 0.25), (TW, -TD - 0.25))]:
            for i in range(6):
                p0 = _v((a[0], a[1], EAVE - 0.1), (b[0], b[1], EAVE - 0.1), i / 6)
                p1 = _v((a[0], a[1], EAVE - 0.1), (b[0], b[1], EAVE - 0.1), (i + 1) / 6)
                festoon(st, p0, p1, sag=0.35, spacing=0.55)
        for sx in (-1, 1):
            for i in range(5):
                y0 = -TD + 2 * TD * i / 5
                y1 = -TD + 2 * TD * (i + 1) / 5
                festoon(st, (sx * (TW + 0.25), y0, EAVE - 0.1), (sx * (TW + 0.25), y1, EAVE - 0.1), sag=0.4, spacing=0.6)
        for (ex, ey) in ((-TW + 0.4, -TD + 0.4), (TW - 0.4, -TD + 0.4), (-TW + 0.4, 0), (TW - 0.4, 0), (-TW + 0.4, -8), (TW - 0.4, -8)):
            py = -6.0 if ey < -1 else 0.0
            festoon_under(st, (0.15, py, 8.2), (ex, ey, EAVE - 0.15), spacing=0.8)

        # -- the stage: a 0.8 m riser with a brick backdrop, stool, mic, monitors, speakers on poles
        SY0, SY1, SH = 7.5, 12.5, 0.8
        mb.box_base((0, (SY0 + SY1) / 2, 0.0), (12.0, SY1 - SY0, SH - 0.04), 'fabric:#111113')
        mb.box_base((0, (SY0 + SY1) / 2, SH - 0.04), (12.1, SY1 - SY0 + 0.1, 0.04), 'stages_small.black')
        mb.box_base((0, SY0 - 0.03, SH - 0.05), (12.1, 0.05, 0.05), f'neon:{C4}:10')
        for sx in (-1, 1):
            for k in range(4):
                h = SH * (k + 1) / 4
                mb.box_base((sx * 6.6, SY0 + 1.2 + k * 0.3, 0.0), (1.2, 0.3, h), 'stages_small.black')
        mb.box((0, SY1 + 0.1, SH + 1.95), (12.0, 0.2, 3.9), 'stages_small.brick')
        mb.box((0, SY1 - 0.05, SH + 3.92), (12.2, 0.35, 0.08), 'metal_dark')
        for sx in (-1, 1):
            mb.box_base((sx * 6.1, SY1 + 0.1, 0.0), (0.25, 0.25, SH + 3.95), 'metal_dark')
        # backstage behind the wall: flight cases and a clothes rail
        for k in range(3):
            mb.box_base((-4 + k * 0.7, SY1 + 1.6, 0.0), (0.6, 0.6, 0.7), 'paint:#16171a')
        mb.box_base((3.5, SY1 + 2.0, 0.0), (1.4, 0.8, 0.75), 'wood_dark')
        with mb.at(0.55, 10.0, SH):
            mb.cyl((0, 0, 0), 0.22, 0.02, 'metal_dark', segs=14)
            mb.tube((0, 0, 0.02), (0, 0, 0.72), 0.025, 'chrome', segs=6)
            mb.torus((0, 0, 0.3), 0.18, 0.012, 'chrome', segs=14, rsegs=4)
            mb.cyl((0, 0, 0.72), 0.19, 0.06, 'fabric:#2a1012', segs=14)
        with mb.at(-0.6, 9.9, SH):
            mb.cyl((0.0, 0.0, 0.0), 0.2, 0.75, 'wood_dark', segs=12)
            mb.cyl((0.0, 0.0, 0.75), 0.03, 0.2, 'plastic:#bfe6ff', segs=8)
        with mb.at(0.0, 8.9, SH):
            mb.cyl((0, 0, 0), 0.16, 0.02, 'metal_dark', segs=12)
            mb.tube((0, 0, 0.02), (0, 0, 1.45), 0.012, 'chrome', segs=5)
            mb.tube((0, 0, 1.45), (0, -0.12, 1.5), 0.012, 'chrome', segs=5)
            mb.tube((0, -0.12, 1.5), (0, -0.28, 1.5), 0.022, 'metal_dark', segs=8, caps=True)
            mb.sphere((0, -0.3, 1.5), 0.03, 'metal_dark', segs=8, rings=5)
        for sx in (-1, 1):
            with mb.at(sx * 1.6, SY0 + 0.45, SH, rot_z=-sx * 0.3):
                mb.prism([(-0.3, -0.25), (0.3, -0.25), (0.3, 0.25), (-0.3, 0.25)], 0, 0.22, 'paint:#141517')
                mb.box((0, -0.18, 0.2), (0.55, 0.15, 0.24), 'fabric:#0b0b0c', rot_z=0)
            with mb.at(sx * 5.4, SY0 + 0.6, SH):
                mb.tube((0, 0, 0), (0, 0, 1.75), 0.022, 'metal_dark', segs=6)
                for k in range(3):
                    a = 2 * PI * k / 3
                    mb.tube((0, 0, 0.55), (0.55 * math.cos(a), 0.55 * math.sin(a), 0.0), 0.014, 'metal_dark', segs=4)
                mb.box_base((0, 0, 1.75), (0.42, 0.38, 0.7), 'paint:#141517')
                mb.box_base((0, -0.2, 1.8), (0.36, 0.02, 0.6), 'fabric:#0b0b0c')
        # neon on the brick: the name
        for sx in (-1, 1):
            mb.tube((sx * 5.6, SY1 - 0.02, SH + 0.3), (sx * 5.6, SY1 - 0.02, SH + 3.7), 0.025, f'neon:{C4}:12', segs=6)

        # -- front-of-house truss across the tent, hung from the roof, with spot fixtures
        TZ, TY = 5.6, 1.0
        st.truss((-7.0, TY, TZ), (7.0, TY, TZ), 0.3, 'metal')
        for sx in (-5, 5):
            st.tube((sx, TY, TZ + 0.15), (sx * 0.4, TY, roof_z(sx * 0.4, TY) - 0.05), 0.01, 'steel', segs=4)
        for k, lx in enumerate((-4.0, -1.8, 1.8, 4.0, -6.2, 6.2)):
            tgt = (0.2, 9.4, SH + 1.5) if k < 4 else (lx * 0.6, SY1, SH + 2.2)
            par_can(st, (lx, TY, TZ - 0.3), tgt, 'emit:#fff1d6:12' if k < 4 else f'emit:{C4}:10')

        # -- the sound desk at the back of the seats
        with mb.at(0, -4.0, 0, rot_z=PI):
            mb.box_base((0, 0, 0.05), (2.6, 1.6, 0.25), 'deck')
            mb.box_base((0, 0, 0.3), (1.6, 0.7, 0.62), 'paint:#18191c')
            mb.box_base((0, 0.05, 0.92), (1.5, 0.6, 0.06), 'metal_dark')
            mb.box_base((0, 0.3, 0.98), (1.2, 0.04, 0.28), 'emit:#9fc6ff:3')
            mb.box_base((0.95, 0.05, 0.3), (0.5, 0.5, 0.75), 'paint:#18191c')
            for i in range(12):
                mb.cyl((-0.6 + i * 0.11, -0.12, 0.98), 0.012, 0.03, 'emit:#ff9a3d:6' if i % 3 == 0 else 'chrome', segs=5)

        # -- poseur tables with stretch covers in the standing area
        for (px, py) in ((-8.5, -9.5), (8.5, -9.5), (-8.0, -13.5), (8.0, -13.5)):
            mb.cyl((px, py, 0.0), 0.32, 0.03, 'metal_dark', segs=12)
            mb.lathe([(0.3, 0.03), (0.12, 0.35), (0.09, 0.6), (0.14, 0.85), (0.4, 1.06), (0.42, 1.1)], (px, py, 0), 'fabric:#1a1a1d', segs=16)
            mb.cyl((px, py, 1.08), 0.42, 0.03, 'fabric:#1a1a1d', segs=16)
            mb.cyl((px + 0.12, py, 1.11), 0.035, 0.16, 'glass', segs=8)
            mb.cyl((px - 0.1, py + 0.1, 1.11), 0.04, 0.12, 'plastic:#c9a227', segs=8)

        # -- generator behind the tent with cables to it
        with mb.at(0, TD + 5.5, 0):
            mb.box_base((0, 0, 0), (3.2, 1.3, 0.25), 'metal_dark')
            mb.box_base((0, 0, 0.25), (3.0, 1.2, 1.5), 'paint:#d8b43a')
            mb.box_base((0, -0.61, 0.5), (2.6, 0.02, 0.9), 'metal_dark')
            mb.tube((1.2, 0.3, 1.75), (1.2, 0.3, 2.1), 0.06, 'metal_dark', segs=8)
        for k in range(3):
            st.polyline([(-0.8 + k * 0.15, TD + 4.8, 0.04), (-1.5 + k * 0.2, TD + 2.0, 0.04), (-2.0 + k * 0.2, TD + 0.4, 0.04), (-2.0 + k * 0.2, TD - 0.4, 0.04)], 0.025, 'rubber', segs=5)

        # -- box office booth outside the north-west corner, blackboard outside the south-west corner
        with mb.at(-TW + 1.6, -TD - 5.0, 0, rot_z=0.0):
            mb.box_base((0, 0, 0), (2.4, 1.8, 0.12), 'concrete')
            mb.box_base((0, 0.2, 0.12), (2.2, 1.4, 2.35), 'wood')
            mb.box_base((0, -0.52, 0.12), (2.2, 0.04, 0.95), 'wood_dark')
            mb.box_base((0, -0.56, 1.07), (2.25, 0.4, 0.05), 'wood_light')
            mb.box_base((0, -0.5, 1.1), (1.8, 0.03, 1.05), 'stages_small.window')
            mb.box_base((0, 0.2, 2.47), (2.6, 1.9, 0.12), 'paint:#141416')
            mb.box((0, -1.05, 2.42), (2.4, 1.0, 0.04), 'stripes:#eee2c6:#7c141c:0.3:0', rot_z=0)
            mb.box_base((0, 0.2, 2.6), (2.0, 0.15, 0.6), 'paint:#141416')
            mb.box_base((0, 0.11, 2.66), (1.9, 0.02, 0.48), f'emit:{C4}:3')
            mb.box_base((0, -0.48, 2.08), (1.3, 0.04, 0.02), 'bulb_warm')
        with mb.at(TW - 1.4, -TD - 4.6, 0, rot_z=0.0):
            for sx in (-1, 1):
                mb.tube((sx * 0.62, 0.15, 0.0), (sx * 0.55, 0.0, 1.85), 0.03, 'wood', segs=6)
                mb.tube((sx * 0.62, 0.7, 0.0), (sx * 0.55, 0.0, 1.85), 0.025, 'wood', segs=6)
            mb.box((0, 0.0, 1.2), (1.3, 0.05, 1.3), 'wood_dark')
            mb.box((0, -0.03, 1.2), (1.18, 0.02, 1.18), 'stages_small.chalkboard')
            mb.box_base((0, -0.06, 0.52), (1.3, 0.12, 0.04), 'wood')

        # bins and a cable ramp at the entrance
        for (bx, by) in ((-TW - 1.0, -TD - 1.2), (TW + 1.0, -TD - 1.2), (-TW + 0.8, TD + 1.2)):
            bin_(mb, bx, by)

    # -- signs ---------------------------------------------------------------------------------------------------------
    with st.at(fr.X, fr.Y, 0, rot_z=yaw):
        for sx in (-1, 1):
            st.tube((sx * 5.9, -TD - 0.55, 0.0), (sx * 5.9, -TD - 0.55, 5.4), 0.07, 'metal_dark', segs=8, caps=True)
            st.box_base((sx * 5.9, -TD - 0.55, 0.0), (0.5, 0.5, 0.05), 'steel')
        st.box((0, -TD - 0.55, 4.65), (11.4, 0.18, 1.6), 'paint:#101012')
        st.box((0, -TD - 0.65, 5.47), (11.4, 0.04, 0.05), f'neon:{C4}:12')
        st.box((0, -TD - 0.65, 3.83), (11.4, 0.04, 0.05), f'neon:{C4}:12')
    p = fr.w(0, -TD - 0.68, 4.75)
    ctx.text('The Fool', p, 0.78, f'neon:{C4}:13', rot_z=yaw, extrude=0.03, col=COL, font_name='black')
    p = fr.w(0, -TD - 0.68, 4.05)
    ctx.text('Stand-up Comedy', p, 0.5, 'emit:#fff4e0:7', rot_z=yaw, extrude=0.02, col=COL, font_name='bold')
    p = fr.w(0, SY1 - 0.05, SH + 2.55)
    ctx.text('The Fool', p, 1.05, f'neon:{C4}:14', rot_z=yaw, extrude=0.03, col=COL, font_name='impact')
    p = fr.w(0, SY1 - 0.05, SH + 1.85)
    ctx.text('Stand-up Comedy', p, 0.5, 'neon:#ff6fae:12', rot_z=yaw, extrude=0.02, col=COL, font_name='bold')
    # box office and blackboard
    p = fr.w(-TW + 1.6, -TD - 5.0 + 0.07, 2.75)
    ctx.text('BILETE', p, 0.34, 'paint:#0c0c0e', rot_z=yaw, extrude=0.01, col=COL, font_name='black')
    for i, line in enumerate(('STAND-UP', 'TONIGHT', 'OPEN MIC')):
        p = fr.w(TW - 1.4, -TD - 4.6 - 0.06, 1.58 - i * 0.36)
        ctx.text(line, p, 0.24 if i != 1 else 0.28, 'matte:#ecebe4', rot_z=yaw, extrude=0.004, col=COL, font_name='chalk')
    with st.at(fr.X, fr.Y, 0, rot_z=yaw):
        _totem(ctx, st, fr, -TW - 2.6, -TD - 1.5, 'Scenă 4', C4)

    mb.build(col)

    # -- chairs (scattered), seated audience ---------------------------------------------------------------------------
    proto = chair_proto(ctx)
    places, seats = [], []
    rows, per_block, pitch = 8, 19, 0.56
    for r in range(rows):
        ly = 5.0 - r * 0.95
        for blk in (-1, 1):
            for i in range(per_block):
                lx = blk * (0.95 + i * pitch + pitch / 2)
                lx += rnd.uniform(-0.03, 0.03)
                X, Y = fr.xy(lx, ly + rnd.uniform(-0.03, 0.03))
                a = yaw + PI + rnd.uniform(-0.06, 0.06)
                places.append((X, Y, 0.05, a, 1.0))
                seats.append((X, Y, a))
    ctx.scatter('ss4_chairs', proto, places, col)
    pick = rnd.sample(range(len(seats)), 250)
    for k in pick:
        X, Y, a = seats[k]
        bx, by = math.sin(a), -math.cos(a)
        ctx.add_person('sit', X - bx * 0.04, Y - by * 0.04, a + rnd.uniform(-0.15, 0.15), z=0.5)

    st.build(col)

    # -- footprints -----------------------------------------------------------------------------------------------------
    for (a, b) in [((-TW, -TD), (-TW, TD)), ((TW, -TD), (TW, TD)), ((-TW, TD), (TW, TD))]:
        X0, Y0 = fr.xy(*a)
        X1, Y1 = fr.xy(*b)
        L = math.dist((X0, Y0), (X1, Y1))
        ctx.block_box((X0 + X1) / 2, (Y0 + Y1) / 2, 0.8, L, math.atan2(-(X1 - X0), (Y1 - Y0)))
    for py in (-6.0, 6.0):
        ctx.block_circle(*fr.xy(0, py), 0.5)
    for blk in (-1, 1):
        cx = blk * (0.95 + per_block * pitch / 2)
        ctx.block_box(*fr.xy(cx, 5.0 - 3.5 * 0.95), per_block * pitch, rows * 0.95 + 0.3, yaw)
    ctx.block_box(*fr.xy(0, 10.0), 14.5, 6.0, yaw)
    ctx.block_box(*fr.xy(0, -4.0), 2.8, 1.8, yaw)
    for (px, py) in ((-8.5, -9.5), (8.5, -9.5), (-8.0, -13.5), (8.0, -13.5)):
        ctx.block_circle(*fr.xy(px, py), 0.45)
    ctx.block_box(*fr.xy(-TW + 1.6, -TD - 4.8), 2.6, 2.0, yaw)
    ctx.block_box(*fr.xy(TW - 1.4, -TD - 4.4), 1.5, 1.0, yaw)
    ctx.block_box(*fr.xy(0, TD + 5.5), 3.4, 1.5, yaw)
    for sx in (-1, 1):
        ctx.block_circle(*fr.xy(sx * 5.9, -TD - 0.55), 0.4)

    # -- people ---------------------------------------------------------------------------------------------------------
    look = yaw + PI
    ctx.add_person('performer', *fr.xy(0.0, 9.2), yaw + rnd.uniform(-0.2, 0.2), z=0.8)
    ctx.add_person('staff', *fr.xy(0.4, -4.55), look, z=0.3)
    ctx.add_person('staff', *fr.xy(-0.5, -4.55), look, z=0.3)
    ctx.add_person('staff', *fr.xy(-TW + 1.6, -TD - 4.6), yaw, z=0.12)
    ctx.add_person('security', *fr.xy(-TW + 0.4, -TD - 1.1), yaw + 0.4)
    ctx.add_person('security', *fr.xy(TW - 0.4, -TD - 1.1), yaw - 0.4)
    ctx.add_person('staff', *fr.xy(7.4, 8.0), yaw + 0.6)
    ctx.queue(*fr.xy(-TW + 1.6, -TD - 6.4), yaw + PI, 6, seed='ss4box')
    n_in = ctx.crowd_area(*fr.xy(0, -3.2), look, 23.0, 12.0, 62, seed='ss4in', mix={'stand': 0.75, 'cheer': 0.25})
    n_out = ctx.crowd_area(*fr.xy(0, -16.6), look, 20.0, 9.0, 56, seed='ss4out', mix={'stand': 0.8, 'cheer': 0.2})
    print(f'[stages_small] Scena 4: standing inside {n_in}, outside {n_out}')

    # -- lights ---------------------------------------------------------------------------------------------------------
    L = []
    L.append(ctx.spot('ss4_key_l', fr.w(-1.8, 0.9, 5.2), fr.w(0.0, 9.3, 1.9), 9000, color=(1.0, 0.93, 0.82), angle_deg=16, blend=0.35, col=COL))
    L.append(ctx.spot('ss4_key_r', fr.w(1.8, 0.9, 5.2), fr.w(0.0, 9.3, 1.9), 9000, color=(1.0, 0.93, 0.82), angle_deg=16, blend=0.35, col=COL))
    L.append(ctx.spot('ss4_wall_l', fr.w(-6.2, 0.9, 5.2), fr.w(-3.5, SY1, 2.8), 7000, color=(0.45, 1.0, 0.4), angle_deg=30, blend=0.6, col=COL))
    L.append(ctx.spot('ss4_wall_r', fr.w(6.2, 0.9, 5.2), fr.w(3.5, SY1, 2.8), 7000, color=(1.0, 0.55, 0.25), angle_deg=30, blend=0.6, col=COL))
    for i, (lx, ly) in enumerate(((-5, -9), (5, -9), (-5, 2), (5, 2), (0, -4))):
        L.append(ctx.point_light(f'ss4_house{i}', fr.w(lx, ly, min(6.8, roof_z(lx, ly) - 0.6)), 2600, color=(1.0, 0.72, 0.45), radius=0.6, col=COL))
    L.append(ctx.point_light('ss4_ridge', fr.w(0, 0, PEAK - 1.5), 2500, color=(1.0, 0.7, 0.42), radius=0.8, col=COL))
    L.append(ctx.spot('ss4_front_l', fr.w(-6, -TD - 0.9, 5.2), fr.w(-4, -TD - 8, 0), 6000, color=(1.0, 0.75, 0.48), angle_deg=55, blend=0.7, col=COL))
    L.append(ctx.spot('ss4_front_r', fr.w(6, -TD - 0.9, 5.2), fr.w(4, -TD - 8, 0), 6000, color=(1.0, 0.75, 0.48), angle_deg=55, blend=0.7, col=COL))
    L.append(ctx.point_light('ss4_box', fr.w(-TW + 1.6, -TD - 5.9, 2.3), 500, color=(1.0, 0.78, 0.5), radius=0.2, col=COL))
    L.append(ctx.spot('ss4_board', fr.w(TW - 1.4, -TD - 6.2, 2.6), fr.w(TW - 1.4, -TD - 4.6, 1.2), 500, color=(1.0, 0.85, 0.65), angle_deg=40, col=COL))
    L.append(ctx.point_light('ss4_back', fr.w(0, TD + 3.5, 3.0), 1200, color=(1.0, 0.75, 0.5), radius=0.3, col=COL))
    return len(L)


# ----------------------------------------------------------------------------------------------------------------------
# Scenă 5: Eclipse Music Spot (a DJ platform in the round)
# ----------------------------------------------------------------------------------------------------------------------
def build_eclipse(ctx, fr):
    col = ctx.col(COL)
    rnd = ctx.rng('ss:eclipse')
    mb = ctx.builder('ss5_eclipse')
    tr = ctx.builder('ss5_truss')
    RF, RP, PH, RB, RT, TZ = 12.5, 5.0, 1.2, 6.6, 7.6, 8.6
    towers = [(RT * math.cos(a), RT * math.sin(a)) for a in (PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4)]
    heads = []
    with mb.at(fr.X, fr.Y, 0, rot_z=fr.yaw), tr.at(fr.X, fr.Y, 0, rot_z=fr.yaw):
        # dance floor of interlocking panels with a yellow edge ramp and an LED edge
        n = 64
        mb.prism([(RF * math.cos(2 * PI * i / n), RF * math.sin(2 * PI * i / n)) for i in range(n)], 0.012, 0.06, 'stages_small.floor')
        mb.loft([[((RF + 0.45) * math.cos(2 * PI * i / n), (RF + 0.45) * math.sin(2 * PI * i / n), 0.012) for i in range(n)],
                 [(RF * math.cos(2 * PI * i / n), RF * math.sin(2 * PI * i / n), 0.06) for i in range(n)]], 'plastic:#d9b21c', smooth=False)
        mb.torus((0, 0, 0.065), RF - 0.06, 0.03, f'neon:{C5}:10', segs=96, rsegs=4)

        # the round platform: skirt, deck, LED rings, steps at the back (north)
        mb.cyl((0, 0, 0.06), RP, PH - 0.1, 'fabric:#0c0c0f', segs=48, smooth=True)
        mb.cyl((0, 0, PH - 0.04), RP + 0.06, 0.04, 'metal_dark', segs=48)
        mb.disc((0, 0, PH + 0.002), RP - 0.05, 'stages_small.black', segs=48)
        mb.torus((0, 0, PH - 0.07), RP + 0.07, 0.04, f'neon:{C5}:13', segs=96, rsegs=5)
        mb.torus((0, 0, 0.14), RP + 0.03, 0.035, f'neon:{C5}:10', segs=96, rsegs=4)
        for k in range(6):
            h = PH * (k + 1) / 6
            mb.box_base((0, RP + 1.55 - k * 0.3, 0.06), (1.6, 0.3, h - 0.06), 'metal_dark')
        for sx in (-1, 1):
            mb.polyline([(sx * 0.82, RP + 1.7, 0.06), (sx * 0.82, RP + 1.7, 1.0), (sx * 0.82, RP - 0.1, PH + 1.0)], 0.025, 'steel')
        # DJ booth, a hi-hat of gear, a guard rail behind the DJ
        with mb.at(0, -0.4, 0):
            dj_booth(mb, w=2.6, d=0.85, led=f'led:{C5}:#ffffff:8', z=PH)
        for k in range(3):
            mb.box_base((-2.4 + k * 0.62, 1.8, PH), (0.55, 0.45, 0.55 + 0.1 * (k % 2)), 'paint:#1b1c20')
            mb.box_base((-2.4 + k * 0.62, 1.8, PH + 0.55 + 0.1 * (k % 2)), (0.56, 0.46, 0.02), 'chrome')
        mb.box_base((2.2, 1.6, PH), (0.7, 0.5, 0.9), 'paint:#1b1c20')

        # CO2 jets on the platform rim, LED bollards round the floor
        for k in range(6):
            a = 2 * PI * (k + 0.5) / 6 + PI / 2
            if abs(math.sin(a) - 1) < 0.05:
                continue
            with mb.at((RP - 0.35) * math.cos(a), (RP - 0.35) * math.sin(a), PH, rot_z=a + PI / 2):
                mb.box_base((0, 0, 0), (0.3, 0.25, 0.18), 'paint:#1b1c20')
                mb.tube((0, 0, 0.18), (0, -0.05, 0.45), 0.035, 'chrome', segs=8, caps=True)
        for k in range(16):
            a = 2 * PI * (k + 0.25) / 16
            bx, by = (RF + 0.9) * math.cos(a), (RF + 0.9) * math.sin(a)
            mb.cyl((bx, by, 0.0), 0.14, 0.9, 'metal_dark', segs=10)
            mb.cyl((bx, by, 0.75), 0.145, 0.12, f'emit:{C5}:9', segs=10)

        # crowd barrier ring with a gap at the steps
        nb = 16
        for i in range(nb):
            a = 2 * PI * (i + 0.5) / nb
            if abs(a - PI / 2) < 0.25:
                continue
            with mb.at(RB * math.cos(a), RB * math.sin(a), 0.06, rot_z=a + PI / 2):
                barrier(mb, 2 * RB * math.sin(PI / nb) - 0.08)

        # four truss towers with speaker stacks at their feet, a ring truss on top
        for (tx, ty) in towers:
            a = math.atan2(ty, tx)
            tr.box_base((tx, ty, 0.06), (1.0, 1.0, 0.05), 'steel')
            tr.truss((tx, ty, 0.11), (tx, ty, TZ), 0.45, 'metal')
            tr.box_base((tx, ty, TZ - 0.25), (0.6, 0.6, 0.5), 'metal')
            with mb.at(tx * 0.86, ty * 0.86, 0.06, rot_z=a + PI / 2):
                speaker_stack(mb, subs=2, tops=3)
        nseg = 24
        ring = [(RT * math.cos(2 * PI * i / nseg), RT * math.sin(2 * PI * i / nseg), TZ) for i in range(nseg + 1)]
        for a, b in zip(ring[:-1], ring[1:]):
            tr.truss(a, b, 0.4, 'metal')
        mb.torus((0, 0, TZ - 0.3), RT, 0.07, f'neon:{C5}:14', segs=128, rsegs=6)
        mb.torus((0, 0, TZ + 0.3), RT, 0.04, f'neon:{C5}:10', segs=128, rsegs=4)

        # twelve moving heads under the ring, aimed across the floor
        for i in range(12):
            a = 2 * PI * (i + 0.5) / 12
            hp = (RT * math.cos(a), RT * math.sin(a), TZ - 0.25)
            b = a + PI + (0.5 if i % 2 else -0.5)
            tgt = (6.0 * math.cos(b) + hp[0] * 0.15, 6.0 * math.sin(b) + hp[1] * 0.15, 0.0)
            moving_head(mb, hp, tgt, 'emit:#f2ecff:14' if i % 3 == 0 else f'emit:{C5}:14')
            heads.append((hp, tgt, i))

        # the eclipse: a black disc with a glowing ring and corona, hung at the north (the Food Corner is behind it)
        EC = (0.0, 6.3, 5.9)
        ER = 2.6
        mb.loft([[(EC[0] + ER * math.cos(2 * PI * i / 64), EC[1] + 0.06, EC[2] + ER * math.sin(2 * PI * i / 64)) for i in range(64)],
                 [(EC[0] + ER * math.cos(2 * PI * i / 64), EC[1] - 0.06, EC[2] + ER * math.sin(2 * PI * i / 64)) for i in range(64)]],
                'stages_small.black', smooth=True, cap_start=True, cap_end=True)
        mb.torus(EC, ER + 0.05, 0.1, f'neon:{C5}:14', segs=96, rsegs=8, axis='Y')
        for side in (-1, 1):
            mb.loft([[(EC[0] + (ER + 0.12) * math.cos(2 * PI * i / 64), EC[1] + side * 0.03, EC[2] + (ER + 0.12) * math.sin(2 * PI * i / 64)) for i in range(64)],
                     [(EC[0] + (ER + 0.75) * math.cos(2 * PI * i / 64), EC[1] + side * 0.03, EC[2] + (ER + 0.75) * math.sin(2 * PI * i / 64)) for i in range(64)]],
                    'emit:#6a3fe0:1.3', smooth=False)
        for sx in (-1, 1):
            tr.tube((sx * 1.6, EC[1], EC[2] + ER * 0.78), (sx * 1.6, EC[1], TZ - 0.1), 0.012, 'steel', segs=4)
        tr.truss((-RT * 0.62, EC[1], TZ + 0.0), (RT * 0.62, EC[1], TZ), 0.35, 'metal')

        # name banners hung from the ring, south face and north face
        for side in (1, -1):
            by = -side * (RT + 0.45)
            tr.box((0, by, TZ - 1.0), (6.4, 0.08, 0.9), 'paint:#0b0b0d')
            for zz in (TZ - 0.58, TZ - 1.42):
                tr.box((0, by - side * 0.05, zz), (6.4, 0.03, 0.04), f'neon:{C5}:12')
            for sx in (-1, 1):
                tr.tube((sx * 3.0, by, TZ - 0.55), (sx * 3.0, -side * math.sqrt(RT ** 2 - 9.0), TZ - 0.2), 0.012, 'steel', segs=4)

        # a tech gazebo with flight cases at the north-west, cables to the platform
        GX, GY = -9.5, 13.0
        with mb.at(GX, GY, 0, rot_z=0.4):
            for sx in (-1, 1):
                for sy in (-1, 1):
                    mb.tube((sx * 1.45, sy * 1.45, 0), (sx * 1.45, sy * 1.45, 2.2), 0.03, 'metal', segs=6)
            mb.lathe([(2.1, 2.15), (2.05, 2.25), (0.05, 3.0)], (0, 0, 0), 'tarp:#1a1a1e', segs=4, smooth=False)
            mb.box_base((0, 0.3, 0.0), (2.0, 0.7, 0.9), 'wood_dark')
            mb.box_base((0, 0.3, 0.9), (1.2, 0.5, 0.06), 'metal_dark')
            mb.box_base((0, 0.48, 0.96), (0.8, 0.03, 0.4), 'emit:#9fc6ff:3')
            for k in range(3):
                mb.box_base((-1.0 + k * 0.6, -0.9, 0), (0.55, 0.55, 0.6), 'paint:#16171a')
                mb.box_base((-1.0 + k * 0.6, -0.9, 0.6), (0.56, 0.56, 0.03), 'chrome')
        for k in range(3):
            mb.polyline([(GX + 0.6 + 0.15 * k, GY - 1.0, 0.07), (GX + 3.5 + 0.1 * k, GY - 4.0, 0.07), (-1.0 + 0.2 * k, RP + 1.9, 0.075), (-0.6 + 0.2 * k, RP + 0.05, 0.075)], 0.022, 'rubber', segs=5)
        bin_(mb, RF + 1.5, 1.0)
        bin_(mb, -RF - 1.5, -1.5)
        _totem(ctx, mb, fr, 4.0, -RF - 1.6, 'Scenă 5', C5)
    mb.build(col)
    tr.build(col)

    # banner text (south face readable from the south, north face from the food court)
    ctx.text('Eclipse Music Spot', fr.w(0, -(RT + 0.45) - 0.07, TZ - 1.2), 0.46, f'neon:{C5}:13', rot_z=fr.yaw, extrude=0.02, col=COL, font_name='black')
    ctx.text('Eclipse Music Spot', fr.w(0, (RT + 0.45) + 0.07, TZ - 1.2), 0.46, f'neon:{C5}:13', rot_z=fr.yaw + PI, extrude=0.02, col=COL, font_name='black')

    # -- footprints -----------------------------------------------------------------------------------------------------
    ctx.block_circle(fr.X, fr.Y, RB + 0.3)
    for (tx, ty) in towers:
        ctx.block_circle(*fr.xy(tx * 0.93, ty * 0.93), 1.1)
    ctx.block_circle(*fr.xy(-9.5, 13.0), 2.3)
    ctx.block_box(*fr.xy(0, RP + 1.0), 2.0, 2.2, fr.yaw)

    # -- people: the DJ, an MC, security at the barrier, dancers round it, most to the south -------------------------
    ctx.add_person('performer', *fr.xy(0.0, 0.25), fr.yaw, z=PH)
    ctx.add_person('performer', *fr.xy(1.9, 0.6), fr.yaw - 0.4, z=PH)
    ctx.add_person('staff', *fr.xy(-2.0, 1.5), fr.yaw + 0.5, z=PH)
    for a in (-PI / 2, -PI / 2 - 0.9, -PI / 2 + 0.9, 0.2, PI - 0.2, PI / 2 + 0.3):
        ctx.add_person('security', *fr.xy((RB - 0.55) * math.cos(a), (RB - 0.55) * math.sin(a)), fr.yaw + a + PI / 2, z=0.06)
    ctx.add_person('staff', *fr.xy(-9.0, 13.6), fr.yaw + PI + 0.5)
    placed, taken, tries = 0, set(), 0
    want = 390
    cx, cy = fr.X, fr.Y
    while placed < want and tries < want * 40:
        tries += 1
        a = rnd.random() * 2 * PI
        south = max(0.0, -math.sin(a))
        if rnd.random() > 0.3 + 0.7 * south:
            continue
        r = RB + 0.45 + (RF - 0.35 - RB - 0.45) * (rnd.random() ** 0.8)
        lx, ly = r * math.cos(a), r * math.sin(a)
        key = (round(lx / 0.62), round(ly / 0.62))
        if key in taken:
            continue
        X, Y = fr.xy(lx, ly)
        if ctx.is_blocked(X, Y, 0.2):
            continue
        taken.add(key)
        k = 'dance' if rnd.random() < 0.7 else 'cheer'
        ctx.add_person(k, X, Y, yaw_towards(X, Y, cx, cy) + rnd.uniform(-0.5, 0.5), z=0.06, scale=0.92 + rnd.random() * 0.16)
        placed += 1
    n_out = ctx.crowd_area(*fr.xy(0, -RF - 0.9), fr.yaw + PI, 34.0, 18.0, 260, seed='ss5out', mix={'dance': 0.7, 'cheer': 0.3})
    print(f'[stages_small] Scena 5: on the floor {placed}, south of it {n_out}')

    # -- lights: six of the moving heads are real spots, plus key, washes ----------------------------------------------
    L = []
    for (hp, tgt, i) in heads:
        if i % 2 == 0:
            c = (0.95, 0.92, 1.0) if i % 3 == 0 else (0.55, 0.32, 1.0)
            L.append(ctx.spot(f'ss5_head{i}', fr.w(hp[0], hp[1], hp[2] - 0.5), fr.w(tgt[0], tgt[1], 0.0), 26000, color=c, angle_deg=13, blend=0.3, col=COL))
    for i, a in enumerate((PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4)):
        hp = (RT * 0.97 * math.cos(a), RT * 0.97 * math.sin(a), TZ + 0.3)
        tgt = (-RF * 0.55 * math.cos(a), -RF * 0.55 * math.sin(a), 0.0)
        L.append(ctx.spot(f'ss5_wash{i}', fr.w(*hp), fr.w(*tgt), 30000, color=(0.62, 0.42, 1.0), angle_deg=48, blend=0.8, col=COL))
    L.append(ctx.spot('ss5_dj_key', fr.w(0, -RT + 0.4, TZ - 0.4), fr.w(0, 0.2, PH + 1.5), 12000, color=(1.0, 0.95, 0.9), angle_deg=12, blend=0.4, col=COL))
    L.append(ctx.spot('ss5_eclipse_back', fr.w(0, 2.0, PH + 0.3), fr.w(0, 6.3, 6.0), 3000, color=(0.6, 0.4, 1.0), angle_deg=40, blend=0.8, col=COL))
    L.append(ctx.spot('ss5_south', fr.w(-3.0, -RT + 0.3, TZ - 0.4), fr.w(-2, -RF - 6, 0), 40000, color=(0.85, 0.8, 1.0), angle_deg=40, blend=0.8, col=COL))
    L.append(ctx.spot('ss5_south2', fr.w(3.0, -RT + 0.3, TZ - 0.4), fr.w(5, -RF - 9, 0), 40000, color=(0.6, 0.38, 1.0), angle_deg=40, blend=0.8, col=COL))
    return len(L)


# ----------------------------------------------------------------------------------------------------------------------
# Scenă 6: The Bus (a double-decker party bus with a fold-down side stage)
# ----------------------------------------------------------------------------------------------------------------------
BL, BW = 11.0, 2.55


def build_bus(ctx, fr):
    col = ctx.col(COL)
    rnd = ctx.rng('ss:bus')
    mb = ctx.builder('ss6_bus')
    yd = ctx.builder('ss6_yard')
    hx, hy = BL / 2, BW / 2
    PAINT, CREAM = 'paint:#e5553a', 'paint:#f1e6cf'
    AX = (-3.5, 3.0)
    UF = 2.5             # upper deck floor
    SZ = 1.1             # fold-down stage top
    bulbs = []
    with mb.at(fr.X, fr.Y, 0, rot_z=fr.yaw), yd.at(fr.X, fr.Y, 0, rot_z=fr.yaw):
        # chassis, wheel wells and wheels
        mb.box_base((0, 0, 0.32), (BL - 0.3, BW - 0.5, 0.22), 'metal_dark')
        for ax in AX:
            mb.box_base((ax, 0, 0.32), (1.3, BW - 0.2, 0.75), 'metal_dark')
            for sy in (-1, 1):
                w0 = sy * (hy - 0.02)
                w1 = sy * (hy - 0.34)
                mb.tube((ax, w1, 0.5), (ax, w0, 0.5), 0.5, 'rubber', segs=22, caps=True)
                mb.tube((ax, w0, 0.5), (ax, w0 + sy * 0.012, 0.5), 0.3, 'chrome', segs=16, caps=True)
                mb.tube((ax, w0 + sy * 0.012, 0.5), (ax, w0 + sy * 0.03, 0.5), 0.09, 'metal_dark', segs=10, caps=True)
                for k in range(8):
                    a = 2 * PI * k / 8
                    mb.box((ax + 0.2 * math.cos(a), w0 + sy * 0.016, 0.5 + 0.2 * math.sin(a)), (0.035, 0.012, 0.035), 'chrome')
        # lower body: skirt between the wheels, window band, cream between-decks band
        spans = [(-hx, AX[0] - 0.7), (AX[0] + 0.7, AX[1] - 0.7), (AX[1] + 0.7, hx)]
        for (x0, x1) in spans:
            mb.box_base(((x0 + x1) / 2, 0, 0.3), (x1 - x0, BW, 0.75), PAINT)
        for ax in AX:
            for sy in (-1, 1):
                mb.torus((ax, sy * (hy + 0.005), 0.45), 0.62, 0.05, 'metal_dark', segs=16, rsegs=4, arc=PI, axis='Y')
        mb.box_base((0, 0, 1.05), (BL, BW, 0.08), CREAM)
        # window band: pillars and glass on both long sides
        mb.box_base((0, 0, 1.13), (BL - 0.2, BW - 0.06, 0.92), 'stages_small.window')
        for i in range(12):
            x = -hx + 0.08 + i * (BL - 0.16) / 11
            for sy in (-1, 1):
                mb.box_base((x, sy * (hy - 0.04), 1.13), (0.13, 0.1, 0.92), PAINT)
        for sx in (-1, 1):
            mb.box_base((sx * (hx - 0.05), 0, 1.13), (0.1, BW, 0.92), PAINT)
        mb.box_base((0, 0, 2.05), (BL, BW, 0.45), CREAM)
        mb.box_base((0, 0, UF - 0.02), (BL, BW, 0.04), 'metal_dark')
        # front: windscreen, destination display, headlights, bumper, mirrors (the front is local -X)
        with mb.at(-hx, 0, 0):
            mb.box_base((-0.02, 0, 1.05), (0.04, BW - 0.3, 0.98), 'glass_dark')
            mb.box_base((-0.03, 0, 2.12), (0.04, 1.8, 0.3), 'paint:#0b0b0c')
            mb.box_base((-0.06, 0, 0.25), (0.1, BW - 0.05, 0.22), 'metal_dark')
            for sy in (-1, 1):
                mb.tube((0.0, sy * 0.9, 0.72), (-0.05, sy * 0.9, 0.72), 0.11, 'emit:#fff6e0:10', segs=12, caps=True)
                mb.box((-0.03, sy * 0.95, 0.55), (0.04, 0.22, 0.07), 'emit:#ffb020:6')
                mb.tube((0.0, sy * (hy - 0.05), 1.9), (-0.35, sy * (hy + 0.25), 1.95), 0.02, 'metal_dark', segs=5)
                mb.box((-0.35, sy * (hy + 0.27), 1.75), (0.06, 0.18, 0.32), 'metal_dark')
        with mb.at(hx, 0, 0):
            mb.box_base((0.02, 0, 1.25), (0.04, BW - 0.5, 0.7), 'stages_small.window')
            mb.box_base((0.06, 0, 0.25), (0.1, BW - 0.05, 0.22), 'metal_dark')
            for sy in (-1, 1):
                mb.box((0.03, sy * 0.95, 0.75), (0.04, 0.25, 0.32), 'emit:#ff2a1a:6')
            mb.box((0.03, 0, 0.6), (0.04, 0.52, 0.12), 'paint:#f2f0e6')
        # front door on the south side (local -Y)
        mb.box_base((-hx + 1.0, -hy - 0.01, 0.3), (0.95, 0.02, 1.95), 'metal_dark')
        for sx in (-1, 1):
            mb.box_base((-hx + 1.0 + sx * 0.22, -hy - 0.025, 0.45), (0.4, 0.02, 1.7), 'glass_dark')
        mb.box_base((-hx + 1.0, -hy - 0.2, 0.0), (0.95, 0.4, 0.28), 'metal_dark')
        # upper deck: open top, half walls with a rounded cap, rail above, the deck floor
        mb.box_base((0, 0, UF), (BL - 0.1, BW - 0.1, 0.04), 'deck')
        for sy in (-1, 1):
            mb.box_base((0, sy * (hy - 0.04), UF), (BL, 0.08, 0.95), PAINT)
            mb.tube((-hx, sy * (hy - 0.04), UF + 0.95), (hx, sy * (hy - 0.04), UF + 0.95), 0.06, CREAM, segs=8, caps=True)
        for sx in (-1, 1):
            mb.box_base((sx * (hx - 0.04), 0, UF), (0.08, BW, 0.95), PAINT)
        mb.box_base((-hx + 0.04, 0, UF + 0.95), (0.06, BW - 0.2, 0.5), 'glass')
        rail_z = 4.4
        for sy in (-1, 1):
            mb.tube((-hx + 0.1, sy * (hy - 0.05), rail_z), (hx - 0.1, sy * (hy - 0.05), rail_z), 0.03, 'chrome', segs=6, caps=True)
            for i in range(9):
                x = -hx + 0.1 + i * (BL - 0.2) / 8
                mb.tube((x, sy * (hy - 0.05), UF + 1.0), (x, sy * (hy - 0.05), rail_z), 0.025, 'chrome', segs=6)
        for sx in (-1, 1):
            mb.tube((sx * (hx - 0.1), -hy + 0.05, rail_z), (sx * (hx - 0.1), hy - 0.05, rail_z), 0.03, 'chrome', segs=6)
        # LED strips along the body
        for sy in (-1, 1):
            for z in (0.33, 2.06, UF + 0.9):
                mb.box((0, sy * (hy + 0.015), z), (BL - 0.1, 0.02, 0.035), f'neon:{C6}:12')
        for sx in (-1, 1):
            mb.box((sx * (hx + 0.015), 0, 2.06), (0.02, BW - 0.1, 0.035), f'neon:{C6}:12')
        mb.box((0, 0, 0.12), (BL - 1.0, BW - 0.7, 0.03), f'emit:{C6}:6')

        # top deck DJ booth, a goal-post truss with lights and a mirror ball over it
        with mb.at(1.6, 0.25, 0):
            dj_booth(mb, w=2.0, d=0.7, led=f'led:{C6}:#ffd36b:8', z=UF + 0.04)
        for k in range(2):
            mb.box_base((3.6 + k * 0.6, 0.6, UF + 0.04), (0.5, 0.45, 0.5), 'paint:#1b1c20')
        mb.box_base((-3.2, 0.0, UF + 0.04), (1.1, 0.9, 0.46), 'paint:#1b1c20')
        TZ = 6.0
        for sx in (-1, 1):
            mb.truss((sx * (hx - 0.4), 0.3, UF + 0.04), (sx * (hx - 0.4), 0.3, TZ), 0.3, 'metal')
        mb.truss((-(hx - 0.4), 0.3, TZ), (hx - 0.4, 0.3, TZ), 0.3, 'metal')
        mb.tube((0, 0.3, TZ - 0.15), (0, 0.3, TZ - 0.8), 0.01, 'steel', segs=4)
        mb.sphere((0, 0.3, TZ - 1.05), 0.25, 'chrome', segs=16, rings=10)
        fixtures = []
        for k, lx in enumerate((-4.0, -2.4, -0.8, 0.8, 2.4, 4.0)):
            tgt = (lx * 1.4, -10.0 - 4 * (k % 2), 0.0)
            moving_head(mb, (lx, 0.3, TZ - 0.15), tgt, f'emit:{C6}:14' if k % 2 else 'emit:#fff0dd:14')
            fixtures.append(((lx, 0.3, TZ - 0.7), tgt))
        # name sign on the truss: a black board with neon letters (text added below)
        mb.box((0, 0.3, TZ + 0.75), (5.0, 0.12, 1.1), 'paint:#0b0b0d')
        mb.box((0, 0.22, TZ + 1.27), (5.0, 0.04, 0.04), f'neon:{C6}:12')
        mb.box((0, 0.22, TZ + 0.23), (5.0, 0.04, 0.04), f'neon:{C6}:12')

        # fold-down side stage on the south side, awning above it, stairs at its west end
        SX0, SX1, SD = -2.6, 2.1, 2.7
        sy0 = -hy - SD
        mb.box_base(((SX0 + SX1) / 2, -hy - SD / 2, SZ - 0.1), (SX1 - SX0, SD, 0.1), 'deck')
        mb.box_base(((SX0 + SX1) / 2, sy0 + 0.02, SZ - 0.1), (SX1 - SX0, 0.05, 0.1), PAINT)
        mb.box_base(((SX0 + SX1) / 2, sy0 - 0.005, SZ - 0.12), (SX1 - SX0, 0.02, 0.035), f'neon:{C6}:12')
        mb.box_base(((SX0 + SX1) / 2, -hy - SD / 2, 0.15), (SX1 - SX0 - 0.1, SD - 0.1, SZ - 0.25), 'fabric:#111113')
        for x in (SX0 + 0.1, SX1 - 0.1):
            for yy in (sy0 + 0.1, -hy - 0.1):
                mb.box_base((x, yy, 0), (0.08, 0.08, SZ - 0.1), 'metal_dark')
        for sx in (SX0, SX1):
            mb.tube((sx, -hy - 0.02, SZ + 0.0), (sx, sy0 + 0.04, SZ + 0.02), 0.012, 'steel', segs=4)
            mb.tube((sx, -hy - 0.02, UF - 0.3), (sx, sy0 + 0.08, SZ + 0.02), 0.012, 'steel', segs=4)
        for k in range(4):
            mb.box_base((SX0 - 0.45 - k * 0.0, sy0 + 0.35 + k * 0.28, 0.0), (0.9, 0.28, SZ * (k + 1) / 4 - 0.05), 'metal_dark')
        for sx in (-1, 1):
            mb.tube(((SX0 + SX1) / 2 + sx * (SX1 - SX0) / 2, sy0 - 0.4, 0.0), ((SX0 + SX1) / 2 + sx * (SX1 - SX0) / 2, sy0 - 0.4, 3.25), 0.04, 'metal', segs=6)
        aw0, aw1 = (UF + 0.9, -hy - 0.05), (3.2, sy0 - 0.45)
        mb.quad((SX0 - 0.3, aw0[1], aw0[0]), (SX0 - 0.3, aw1[1], aw1[0]), (SX1 + 0.3, aw1[1], aw1[0]), (SX1 + 0.3, aw0[1], aw0[0]), f'stripes:#f1e6cf:{C6}:0.45:0')
        n = 10
        for i in range(n):
            x0 = SX0 - 0.3 + (SX1 - SX0 + 0.6) * i / n
            x1 = SX0 - 0.3 + (SX1 - SX0 + 0.6) * (i + 1) / n
            m = 'tarp:#f1e6cf' if i % 2 else f'tarp:{C6}'
            mb.poly([(x0, aw1[1], aw1[0]), (x1, aw1[1], aw1[0]), ((x0 + x1) / 2, aw1[1], aw1[0] - 0.35)], m)
            mb.poly([(x1, aw1[1], aw1[0]), (x0, aw1[1], aw1[0]), ((x0 + x1) / 2, aw1[1], aw1[0] - 0.35)], m)
        festoon(mb, (SX0 - 0.3, aw1[1] - 0.02, aw1[0] - 0.05), (SX1 + 0.3, aw1[1] - 0.02, aw1[0] - 0.05), sag=0.15, spacing=0.4)
        # stage monitors and a mic stand on the side stage
        for sx in (-1, 1):
            with mb.at(sx * 1.2 - 0.25, sy0 + 0.4, SZ):
                mb.prism([(-0.28, -0.22), (0.28, -0.22), (0.28, 0.22), (-0.28, 0.22)], 0, 0.2, 'paint:#141517')
        with mb.at(-0.25, sy0 + 0.9, SZ):
            mb.cyl((0, 0, 0), 0.15, 0.02, 'metal_dark', segs=10)
            mb.tube((0, 0, 0.02), (0, 0, 1.45), 0.012, 'chrome', segs=5)
            mb.tube((0, 0, 1.45), (0, -0.2, 1.5), 0.02, 'metal_dark', segs=6, caps=True)

        # speaker stacks either side of the bus, a little forward
        for sx in (-1, 1):
            with mb.at(sx * (hx + 1.2), -hy - 0.3, 0.0, rot_z=-sx * 0.25):
                speaker_stack(mb, subs=2, tops=2, w=1.2)

        # bus destination text frame, tail and side plate
        # -- the yard: festoon poles, strings, pallet seating with cushions, parasols, bins
        poles = {'A': (-13.0, -6.0), 'B': (13.0, -6.0), 'C': (-14.0, -15.5), 'D': (14.0, -15.5), 'E': (-12.0, -24.0), 'F': (12.0, -24.0)}
        PH = 5.2
        for (px, py) in poles.values():
            yd.box_base((px, py, 0.0), (0.6, 0.6, 0.05), 'steel')
            yd.tube((px, py, 0.05), (px, py, PH + 0.3), 0.09, 'wood', segs=8, caps=True)
            ox, oy = _norm((px, py + 15, 0))[:2]
            yd.tube((px, py, PH), (px + ox * 3.0, py + oy * 3.0 * 0.4, 0.05), 0.01, 'matte:#d9d2bd', segs=4)
        strings = [('A', 'B'), ('C', 'D'), ('E', 'F'), ('A', 'D'), ('C', 'B'), ('C', 'F'), ('E', 'D'), ('A', 'C'), ('B', 'D')]
        for (a, b) in strings:
            pa, pb = poles[a], poles[b]
            festoon(yd, (pa[0], pa[1], PH), (pb[0], pb[1], PH), sag=0.9 if math.dist(pa, pb) > 15 else 0.5, spacing=0.85)
        for sx in (-1, 1):
            festoon(yd, (sx * (hx - 0.4), 0.3, TZ - 0.3), (poles['A' if sx < 0 else 'B'][0], poles['A' if sx < 0 else 'B'][1], PH), sag=0.6, spacing=0.85)
        # pallet benches: two pallets high with seat cushions and a pallet back, plus crate tables
        seats = []
        benches = [(-11.0, -10.0, PI / 2), (-11.0, -12.0, PI / 2), (-11.0, -18.5, PI / 2), (-11.0, -20.5, PI / 2),
                   (11.0, -10.0, -PI / 2), (11.0, -12.0, -PI / 2), (11.0, -18.5, -PI / 2), (11.0, -20.5, -PI / 2),
                   (-4.0, -24.5, PI), (-2.0, -24.5, PI), (2.0, -24.5, PI), (4.0, -24.5, PI)]
        cushion = ['fabric:#e8c9a0', 'fabric:#2a6f6f', 'fabric:#c9572e', 'fabric:#e0b93a', 'fabric:#6d4c8c']
        for i, (bx, by, br) in enumerate(benches):
            # the bench's front (sitters face it) is local -Y; its back pallet stands at local +Y
            with yd.at(bx, by, 0, rot_z=br):
                pallet(yd, 0, 0, 0.0)
                pallet(yd, 0, 0, 0.144)
                yd.box_base((0, 0.0, 0.288), (1.16, 0.76, 0.12), cushion[i % len(cushion)])
                with yd.at(0, 0.44, 0.0):
                    for k in range(5):
                        yd.box_base((0, 0, 0.288 + 0.05 + k * 0.17), (1.2, 0.022, 0.1), 'wood_light')
                    for xx in (-0.55, 0.0, 0.55):
                        yd.box_base((xx, 0.05, 0.288), (0.1, 0.08, 0.86), 'wood')
                yd.box_base((-0.3, 0.3, 0.408), (0.45, 0.12, 0.38), cushion[(i + 2) % len(cushion)])
            for k in (-0.3, 0.3):
                X, Y = fr.xy(*_rot2_add(bx, by, br, k, -0.05))
                seats.append((X, Y, fr.yaw + br))
        for (tx, ty) in ((-9.6, -11.0), (-9.6, -19.5), (9.6, -11.0), (9.6, -19.5), (0.0, -23.2)):
            yd.box_base((tx, ty, 0), (0.6, 0.4, 0.3), 'plastic:#c9572e')
            yd.box_base((tx, ty, 0.3), (0.6, 0.4, 0.3), 'plastic:#2a6f6f')
            yd.box_base((tx, ty, 0.6), (0.8, 0.6, 0.04), 'wood_light')
            yd.cyl((tx + 0.15, ty, 0.64), 0.035, 0.24, 'glass', segs=8)
        for (px, py), m in zip(((-11.8, -15.3), (11.8, -15.3), (-6.0, -25.6), (6.0, -25.6)), (f'tarp:{C6}', 'tarp:#f1e6cf', 'tarp:#f1e6cf', f'tarp:{C6}')):
            parasol(yd, px, py, m)
        for (bx, by) in ((-8.5, -4.2), (8.8, -4.2), (0.0, -26.2)):
            bin_(yd, bx, by)
        # cable runs from the bus to the speakers
        for sx in (-1, 1):
            yd.polyline([(sx * (hx - 0.5), -hy + 0.2, 0.05), (sx * (hx + 0.6), -hy - 0.2, 0.05), (sx * (hx + 1.0), -hy - 0.35, 0.05)], 0.025, 'rubber', segs=5)
        _totem(ctx, yd, fr, -hx - 2.2, -4.8, 'Scenă 6', C6)
    mb.build(col)
    yd.build(col)

    # -- signs ---------------------------------------------------------------------------------------------------------
    ctx.text('The Bus', fr.w(0, 0.21, TZ + 0.52), 0.72, f'neon:{C6}:14', rot_z=fr.yaw, extrude=0.02, col=COL, font_name='black')
    ctx.text('The Bus', fr.w(0, 0.38, TZ + 0.52), 0.72, f'neon:{C6}:14', rot_z=fr.yaw + PI, extrude=0.02, col=COL, font_name='black')
    for side in (-1, 1):
        ctx.text('The Bus', fr.w(-3.9 if side < 0 else 0.0, side * (hy + 0.03), UF + 0.18), 0.62, 'paint:#f1e6cf', rot_z=fr.yaw + (0 if side < 0 else PI), extrude=0.015, col=COL, font_name='black')
    ctx.text('The Bus', fr.w(-hx - 0.06, 0.0, 2.17), 0.2, 'emit:#ffa020:8', rot_z=fr.yaw - PI / 2, extrude=0.005, col=COL, font_name='condensed')

    # -- footprints -----------------------------------------------------------------------------------------------------
    ctx.block_box(fr.X, fr.Y, BL + 0.6, BW + 0.6, fr.yaw)
    ctx.block_box(*fr.xy(-0.25, -hy - 1.4), 5.4, 3.0, fr.yaw)
    for sx in (-1, 1):
        ctx.block_circle(*fr.xy(sx * (hx + 1.2), -hy - 0.3), 1.0)
    for (px, py) in poles.values():
        ctx.block_circle(*fr.xy(px, py), 0.4)
    for (bx, by, br) in benches:
        ctx.block_box(*fr.xy(bx, by), 1.3, 1.3, fr.yaw + br)
    for (tx, ty) in ((-9.6, -11.0), (-9.6, -19.5), (9.6, -11.0), (9.6, -19.5), (0.0, -23.2)):
        ctx.block_circle(*fr.xy(tx, ty), 0.5)
    ctx.block_circle(*fr.xy(-hx - 2.2, -4.8), 0.6)

    # -- people ---------------------------------------------------------------------------------------------------------
    ctx.add_person('performer', *fr.xy(1.6, 0.85), fr.yaw, z=UF + 0.04)
    ctx.add_person('performer', *fr.xy(-0.25, sy0 + 1.25), fr.yaw + rnd.uniform(-0.3, 0.3), z=SZ)
    ctx.add_person('dance', *fr.xy(-1.6, sy0 + 1.6), fr.yaw + 0.4, z=SZ)
    ctx.add_person('staff', *fr.xy(-3.2, 0.7), fr.yaw - 0.3, z=UF + 0.04)
    ctx.add_person('security', *fr.xy(SX0 - 0.9, sy0 - 0.8), fr.yaw - 0.5)
    ctx.add_person('security', *fr.xy(SX1 + 0.9, sy0 - 0.8), fr.yaw + 0.5)
    ctx.add_person('staff', *fr.xy(-hx + 1.0, -hy - 0.8), fr.yaw + 0.3)
    for i, (X, Y, a) in enumerate(seats):
        if rnd.random() < 0.85:
            ctx.add_person('sit', X, Y, a + rnd.uniform(-0.3, 0.3), z=0.42)
    n_front = ctx.crowd_area(*fr.xy(-0.25, sy0 - 1.3), fr.yaw + PI, 20.0, 17.0, 340, seed='ss6front', mix={'dance': 0.6, 'cheer': 0.4})
    for i in range(40):
        lx = rnd.uniform(-12.5, 12.5)
        ly = rnd.uniform(-26.0, -5.0)
        X, Y = fr.xy(lx, ly)
        if ctx.is_blocked(X, Y, 0.35) or abs(lx) < 9.5 and ly > -21:
            continue
        ctx.add_person('stand', X, Y, yaw_towards(X, Y, *fr.xy(0, 0)) + rnd.uniform(-0.6, 0.6))
    print(f'[stages_small] Scena 6: front crowd {n_front}, seats {len(seats)}')

    # -- lights ---------------------------------------------------------------------------------------------------------
    L = []
    for k, (p, tgt) in enumerate(fixtures):
        if k in (0, 2, 3, 5):
            c = (1.0, 0.42, 0.28) if k % 2 else (1.0, 0.9, 0.78)
            L.append(ctx.spot(f'ss6_head{k}', fr.w(*p), fr.w(*tgt), 24000, color=c, angle_deg=22, blend=0.45, col=COL))
    L.append(ctx.spot('ss6_stage_l', fr.w(SX0 - 0.3, sy0 - 0.5, 3.4), fr.w(-0.25, sy0 + 1.2, SZ + 1.4), 4000, color=(1.0, 0.85, 0.7), angle_deg=35, blend=0.5, col=COL))
    L.append(ctx.spot('ss6_stage_r', fr.w(SX1 + 0.3, sy0 - 0.5, 3.4), fr.w(-0.25, sy0 + 1.2, SZ + 1.4), 4000, color=(1.0, 0.5, 0.35), angle_deg=35, blend=0.5, col=COL))
    L.append(ctx.spot('ss6_dj', fr.w(1.6, -3.0, TZ - 0.4), fr.w(1.6, 0.8, UF + 1.6), 4000, color=(1.0, 0.9, 0.8), angle_deg=20, blend=0.4, col=COL))
    L.append(ctx.spot('ss6_ball', fr.w(-3.0, -4.0, 3.8), fr.w(0, 0.3, TZ - 1.05), 1500, color=(1.0, 1.0, 1.0), angle_deg=6, blend=0.2, col=COL))
    L.append(ctx.point_light('ss6_lower', fr.w(0, 0, 1.8), 900, color=(1.0, 0.7, 0.42), radius=0.6, col=COL))
    L.append(ctx.point_light('ss6_upper', fr.w(-1.5, 0, UF + 1.4), 600, color=(1.0, 0.7, 0.45), radius=0.4, col=COL))
    for i, (lx, ly) in enumerate(((-7.0, -10.5), (7.0, -10.5), (-6.5, -20.0), (6.5, -20.0), (0.0, -15.5))):
        L.append(ctx.point_light(f'ss6_yard{i}', fr.w(lx, ly, 4.4), 3200, color=(1.0, 0.68, 0.38), radius=0.5, col=COL))
    for sx in (-1, 1):
        L.append(ctx.spot(f'ss6_side{sx}', fr.w(sx * (hx + 1.2), -hy - 0.3, 3.0), fr.w(sx * 4.0, -12.0, 0.0), 5000, color=(1.0, 0.45, 0.3), angle_deg=45, blend=0.7, col=COL))
    return len(L)


# ----------------------------------------------------------------------------------------------------------------------
def build(ctx):
    fr4, shift4 = _tent_center(ctx)
    _register(ctx.night, (fr4.X, fr4.Y))

    p5 = ctx.point('Scenă 5')
    X5, Y5 = ctx.world(p5)
    yaw5 = ctx.yaw(p5)
    # the Food Corner is 20 m north: sit the round floor a little south so its edge stays clear of the stands
    fr5 = Frame(*local_to_world(X5, Y5, yaw5, 0.0, -3.0), yaw5)

    p6 = ctx.point('Scenă 6')
    X6, Y6 = ctx.world(p6)
    yaw6 = ctx.yaw(p6)
    # the alley 'aleea-mediana' runs right over the point: park the bus south of the paving
    off = 4.0
    while ctx.alley_clearance(*local_to_world(X6, Y6, yaw6, 0.0, -off + BW / 2 + 0.6)) < 1.0 and off < 12:
        off += 0.5
    fr6 = Frame(*local_to_world(X6, Y6, yaw6, 0.0, -off), yaw6)

    n = build_tent(ctx, fr4)
    n += build_eclipse(ctx, fr5)
    n += build_bus(ctx, fr6)
    print(f'[stages_small] tent shifted {shift4} m north, bus {off} m south; real lamps {n}')
