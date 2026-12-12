"""
Cue Drop festival map: the domes, the sports courts and the west VIP zone.

  Nibiru Space Theatre (great geodesic dome with a nebula skin, airlock tunnel, sign, queue)
  dom-1 (clear lounge dome), dom-2 (projection dome), dom-se (chill-out dome, open sides),
  Domeniile Mitroi (clear wine-bar dome), Baschet, Padel (two courts), Roller Rink, Zona VIP (west).

Moves against the layout (to clear alleys, roundabouts and neighbours; see the report):
  dom-2 5 m north-west (it overlapped roundabout sens-4 and the Nibiru dome), dom-se about 13 m west-south-west
  (it overlapped the south-east control tents and the Fast Lane gate), Domeniile Mitroi 18 m north-west (the layout
  puts it on promenada-nord, on top of Bar 5), the Roller Rink 15 m south-east (aleea-mediana crosses its rectangle).
"""
import math

from mathutils import Vector

from . import materials
from .core import PI, local_to_world, yaw_towards, front_dir

COL = 'DomesSport'

# world positions (metres) of everything this module builds
NIB = (100.0, 30.0, 30.0)           # x, y, radius
NIB_YAW = math.radians(30.0)        # the airlock looks south-south-east (clear of info point and roundabout)
DOM1 = (20.0, 10.0, 15.0)
DOM2 = (55.0, 20.0, 15.0)
DOMSE = (175.0, -208.0, 19.0)
MITROI = (-73.0, 198.0, 9.0)
BASK = (-45.0, 115.5)
PADEL = (-15.0, 110.0)
RINK = (-182.0, 37.5)
VIP = (-232.5, -100.0, -185.0, 25.0)  # X0, Y0, X1, Y1 (layout rect)


# ----------------------------------------------------------------------------------------------------------------------
# materials
# ----------------------------------------------------------------------------------------------------------------------
def _materials(night):
    reg = materials.register

    def nebula(nt):
        P = nt.coords()
        n1 = nt.noise(P, 0.035, detail=7, rough=0.6, distortion=1.8)
        n2 = nt.noise(P, 0.12, detail=4, rough=0.5)
        v = nt.math('ADD', nt.math('MULTIPLY', n1, 0.7), nt.math('MULTIPLY', n2, 0.3))
        col = nt.ramp(v, [(0.30, '#07041f'), (0.42, '#2a1470'), (0.51, '#8a2a9a'), (0.59, '#2f6fd8'), (0.67, '#61e0f0'), (0.76, '#ffd6f4')])
        stars = nt.math('LESS_THAN', nt.voronoi(P, 1.6), 0.04)
        col = nt.mix(stars, col, '#ffffff')
        if night:
            nt.pbr('#d9d6cf', rough=0.55, Emission_Color=col, Emission_Strength=3.0)
        else:
            nt.pbr(nt.mix(0.1, '#e6e3dc', col), rough=0.5, Sheen_Weight=0.2)

    def projection(nt):
        P = nt.coords()
        bands = nt.wave(P, 0.09, distortion=7.0, detail=3.0, direction='Z')
        swirl = nt.noise(P, 0.07, detail=3, distortion=3.0)
        cells = nt.voronoi(P, 0.25, out='Color')
        v = nt.math('ADD', nt.math('MULTIPLY', bands, 0.35), nt.math('MULTIPLY', swirl, 0.65))
        col = nt.ramp(v, [(0.18, '#090320'), (0.32, '#ff3d9a'), (0.46, '#ffb020'), (0.58, '#3de0ff'), (0.72, '#7dff6a'), (0.86, '#a177ff')])
        col = nt.mix(0.3, col, cells, 'MULTIPLY')
        if night:
            nt.pbr('#1c1c20', rough=0.5, Emission_Color=col, Emission_Strength=4.0)
        else:
            nt.pbr('#d2d2cf', rough=0.6, Sheen_Weight=0.2)

    def _grid(nt, s, w, colour, diamond):
        P = nt.coords()
        x, y, z = nt.xyz(P)
        h = nt.math('ADD', x, y)
        if diamond:
            a = nt.math('FRACT', nt.math('DIVIDE', nt.math('ADD', h, z), s))
            b = nt.math('FRACT', nt.math('DIVIDE', nt.math('SUBTRACT', h, z), s))
        else:
            a = nt.math('FRACT', nt.math('DIVIDE', h, s))
            b = nt.math('FRACT', nt.math('DIVIDE', z, s))
        wire = nt.math('MAXIMUM', nt.math('LESS_THAN', a, w), nt.math('LESS_THAN', b, w))
        tr = nt.new('ShaderNodeBsdfTransparent')
        mt = nt.new('ShaderNodeBsdfPrincipled', Base_Color=colour, Roughness=0.45, Metallic=0.7)
        mx = nt.new('ShaderNodeMixShader')
        nt.put(mx.inputs[0], wire)
        nt.put(mx.inputs[1], tr.outputs[0])
        nt.put(mx.inputs[2], mt.outputs[0])
        nt.surface(mx)

    reg('domes_sport.chainlink', lambda nt: _grid(nt, 0.065, 0.16, '#6a7076', True))
    reg('domes_sport.net', lambda nt: _grid(nt, 0.045, 0.14, '#111214', False))
    reg('domes_sport.blacknet', lambda nt: _grid(nt, 0.05, 0.22, '#101012', False))

    def turf(nt):
        P = nt.coords()
        f = nt.noise(P, 60.0, detail=2)
        m = nt.noise(P, 1.2, detail=3)
        col = nt.mix(nt.math('MULTIPLY', f, 0.3), nt.ramp(m, [(0.3, '#1b4c96'), (0.7, '#2763b8')]), '#0f2a55')
        nt.pbr(col, rough=0.95, normal=nt.bump(f, 0.6, 0.01), Sheen_Weight=0.4)

    def rink(nt):
        P = nt.coords()
        m = nt.noise(P, 0.6, detail=4)
        col = nt.ramp(m, [(0.3, '#1a2034'), (0.7, '#252c46')])
        nt.pbr(col, rough=0.16, Coat_Weight=0.7, Coat_Roughness=0.05)

    def pool(nt):
        P = nt.coords()
        caus = nt.voronoi(P, 1.3, feature='F2')
        c1 = nt.voronoi(P, 1.3)
        lines = nt.math('SUBTRACT', caus, c1)
        glow = nt.ramp(lines, [(0.0, '#d8fffb'), (0.12, '#36d6cf'), (0.4, '#0b6f86')])
        if night:
            nt.pbr('#5fb7c4', rough=0.3, Emission_Color=glow, Emission_Strength=2.2)
        else:
            nt.pbr(nt.mix(0.4, '#5fb7c4', glow), rough=0.3)

    def mirror(nt):
        P = nt.coords()
        cells = nt.voronoi(P, 12.0, out='Color')
        nt.pbr(nt.ramp(nt.xyz(cells)[0], [(0.0, '#9aa0a6'), (1.0, '#f4f6f8')]), rough=0.05, metal=1.0)

    reg('domes_sport.nebula', nebula)
    reg('domes_sport.projection', projection)
    reg('domes_sport.turf', turf)
    reg('domes_sport.rink', rink)
    reg('domes_sport.pool', pool)
    reg('domes_sport.mirror', mirror)


# ----------------------------------------------------------------------------------------------------------------------
# small geometry helpers
# ----------------------------------------------------------------------------------------------------------------------
def _geo(n, R):
    """A geodesic-style hemisphere: rings of 5(n-i) vertices, staggered, stitched into triangles. Returns V, tris, edges."""
    V, rings = [], []
    for i in range(n + 1):
        lat = (PI / 2) * i / n
        k = 5 * (n - i) if i < n else 1
        off = (PI / k) * (i % 2) if i < n else 0.0
        ids = []
        for j in range(k):
            a = off + 2 * PI * j / k
            V.append((R * math.cos(lat) * math.cos(a), R * math.cos(lat) * math.sin(a), R * math.sin(lat)))
            ids.append(len(V) - 1)
        rings.append((ids, off))
    tris = []
    for i in range(n):
        A, oa = rings[i]
        B, ob = rings[i + 1]
        a, b = len(A), len(B)
        p = q = 0
        while p < a or q < b:
            na = oa + 2 * PI * (p + 1) / a
            nb = ob + 2 * PI * (q + 1) / b
            if p < a and (q >= b or na <= nb):
                t = (A[p % a], B[q % b], A[(p + 1) % a])
                p += 1
            else:
                t = (A[p % a], B[q % b], B[(q + 1) % b])
                q += 1
            if len(set(t)) == 3:
                tris.append(t)
    out = []
    for t in tris:
        a, b, c = (Vector(V[i]) for i in t)
        if (b - a).cross(c - a).dot((a + b + c) / 3) < 0:
            t = (t[0], t[2], t[1])
        out.append(t)
    edges = set()
    for t in out:
        for u, v in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            edges.add((min(u, v), max(u, v)))
    return V, out, sorted(edges)


def _dome(fr, sk, R, n, tube_r, frame_mat, skin_mat, skin_from=-1.0, skip=None, base_mat='concrete', z0=0.25):
    """A geodesic dome in the builders' current frame, standing on a ring footing. `skip(lx, ly, lz)` leaves skin out."""
    V, T, E = _geo(n, R)
    fr.lathe([(R - 0.35, 0.0), (R + 0.35, 0.0), (R + 0.35, z0), (R - 0.35, z0), (R - 0.35, 0.0)], (0, 0, 0), base_mat, segs=max(48, 5 * n * 2))
    with fr.at(0, 0, z0):
        for a, b in E:
            fr.tube(V[a], V[b], tube_r, frame_mat, segs=6)
        for p in V:
            fr.sphere(p, tube_r * 1.9, frame_mat, segs=8, rings=4)
    if sk is None or not skin_mat:
        return V
    k = (R - tube_r * 1.3) / R
    Vs = [(x * k, y * k, z * k) for x, y, z in V]
    keep = []
    for t in T:
        cx = sum(V[i][0] for i in t) / 3
        cy = sum(V[i][1] for i in t) / 3
        cz = sum(V[i][2] for i in t) / 3
        if cz < skin_from * R:
            continue
        if skip and skip(cx, cy, cz + z0):
            continue
        keep.append(t)
    with sk.at(0, 0, z0):
        sk.add(Vs, keep, skin_mat)
    return V


def _stadium(cx, cy, L, W, n=14):
    """A stadium outline (two half circles joined by straights) along X, counter-clockwise seen from above."""
    r, a = W / 2, (L - W) / 2
    pts = []
    for i in range(n + 1):
        t = -PI / 2 + PI * i / n
        pts.append((cx + a + r * math.cos(t), cy + r * math.sin(t)))
    for i in range(n + 1):
        t = PI / 2 + PI * i / n
        pts.append((cx - a + r * math.cos(t), cy + r * math.sin(t)))
    return pts


def _wall(mb, pts, z0, z1, mat, closed=False, skip=None):
    n = len(pts)
    V, F = [], []
    for i in range(n if closed else n - 1):
        if skip and skip(i):
            continue
        a, b = pts[i], pts[(i + 1) % n]
        k = len(V)
        V += [(a[0], a[1], z0), (b[0], b[1], z0), (b[0], b[1], z1), (a[0], a[1], z1)]
        F.append((k, k + 1, k + 2, k + 3))
    if F:
        mb.add(V, F, mat)


def _panel(mb, a, b, z0, z1, mat):
    """One vertical quad between two XY points."""
    mb.add([(a[0], a[1], z0), (b[0], b[1], z0), (b[0], b[1], z1), (a[0], a[1], z1)], [(0, 1, 2, 3)], mat)


def _catenary(p0, p1, sag, n):
    out = []
    for i in range(n + 1):
        t = i / n
        out.append((p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t - sag * 4 * t * (1 - t)))
    return out


def _string_lights(mb, p0, p1, sag=0.5, spacing=0.9, bulb='bulb_warm'):
    L = math.dist(p0, p1)
    n = max(2, int(L / spacing))
    pts = _catenary(p0, p1, sag, n)
    mb.polyline(pts, 0.008, 'rubber', segs=4)
    for p in pts[1:-1]:
        mb.sphere((p[0], p[1], p[2] - 0.06), 0.045, bulb, segs=6, rings=4)


def _strip(mb, left, right, mat, smooth=True):
    n = len(left)
    mb.add(left + right, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], mat, smooth)


def _palm(mb, x, y, z, h, rnd, pot=True):
    if pot:
        mb.lathe([(0.28, 0.0), (0.36, 0.05), (0.46, 0.72), (0.5, 0.78), (0.42, 0.78), (0.42, 0.7)], (x, y, z), 'matte:#d8d0c0', segs=14)
        mb.disc((x, y, z + 0.7), 0.43, 'dirt', segs=14)
        z += 0.7
    la = rnd.random() * 2 * PI
    lean = 0.25 + rnd.random() * 0.5
    trunk = []
    for i in range(6):
        t = i / 5
        trunk.append((x + math.cos(la) * lean * t * t, y + math.sin(la) * lean * t * t, z + h * t))
    for (a, b), r0 in zip(zip(trunk[:-1], trunk[1:]), (0.15, 0.13, 0.12, 0.11, 0.1)):
        mb.tube(a, b, r0, 'bark', segs=7, r_end=r0 - 0.015)
    top = trunk[-1]
    mb.sphere(top, 0.2, 'bark', segs=8, rings=5)
    nf = 9
    for k in range(nf):
        ang = 2 * PI * k / nf + rnd.random() * 0.4
        dx, dy = math.cos(ang), math.sin(ang)
        px, py = -dy, dx
        L = 1.5 + rnd.random() * 0.6
        rise = 0.3 + rnd.random() * 0.3
        left, right = [], []
        for s in range(7):
            t = s / 6
            cx, cy, cz = top[0] + dx * L * t, top[1] + dy * L * t, top[2] + rise * t - 1.05 * t * t
            w = 0.34 * math.sin(PI * min(t * 1.1, 1.0)) + 0.02
            left.append((cx + px * w, cy + py * w, cz - 0.08 * w))
            right.append((cx - px * w, cy - py * w, cz - 0.08 * w))
        _strip(mb, left, right, 'foliage')


def _sofa(mb, x, y, z, rot, w=2.2, fab='fabric:#e6dfcf', frame='wood_dark', cushion='fabric:#2f5d6a'):
    """A lounge sofa whose seat faces its local -Y. Seat top at z + 0.42."""
    with mb.at(x, y, z, rot_z=rot):
        mb.box_base((0, 0, 0), (w, 0.88, 0.1), frame)
        mb.box_base((0, -0.04, 0.1), (w - 0.3, 0.78, 0.32), fab)
        mb.box_base((0, 0.34, 0.1), (w, 0.2, 0.74), fab)
        for sx in (-1, 1):
            mb.box_base((sx * (w / 2 - 0.1), -0.02, 0.1), (0.2, 0.84, 0.52), fab)
        n = max(2, int(w / 0.8))
        for i in range(n):
            cx = -w / 2 + 0.35 + i * (w - 0.7) / max(1, n - 1)
            mb.box((cx, 0.18, 0.66), (0.42, 0.12, 0.4), cushion if i % 2 == 0 else fab, rot_z=0.1 * (i - n / 2))
        for sx in (-1, 1):
            for sy in (-1, 1):
                mb.box_base((sx * (w / 2 - 0.08), sy * 0.36, -0.0), (0.06, 0.06, 0.02), 'metal_dark')


def _low_table(mb, x, y, z, rot, w=1.2, d=0.7, top='wood_light'):
    with mb.at(x, y, z, rot_z=rot):
        mb.box_base((0, 0, 0.34), (w, d, 0.05), top)
        for sx in (-1, 1):
            for sy in (-1, 1):
                mb.box_base((sx * (w / 2 - 0.06), sy * (d / 2 - 0.06), 0), (0.05, 0.05, 0.34), 'metal_dark')
        mb.cyl((w * 0.2, 0, 0.39), 0.06, 0.12, 'glass', segs=8)
        mb.cyl((-w * 0.25, 0.1, 0.39), 0.05, 0.02, 'bulb_warm', segs=8)


def _heater(mb, x, y, z=0.0):
    mb.cyl((x, y, z), 0.26, 0.08, 'metal_dark', segs=12)
    mb.tube((x, y, z + 0.08), (x, y, z + 1.95), 0.04, 'steel', segs=8)
    mb.cyl((x, y, z + 1.95), 0.12, 0.28, 'emit:#ff6a1a:8', segs=10)
    mb.tube((x, y, z + 2.23), (x, y, z + 2.3), 0.05, 'steel', segs=8)
    mb.cyl((x, y, z + 2.3), 0.45, 0.12, 'steel', segs=16, r_top=0.05)


def _bollard(mb, x, y, z=0.0):
    mb.cyl((x, y, z), 0.08, 0.7, 'metal_dark', segs=8)
    mb.cyl((x, y, z + 0.5), 0.085, 0.14, 'emit:#ffcf8a:6', segs=8)


def _pendant(mb, x, y, ztop, z, shade='metalc:#b87333'):
    mb.tube((x, y, ztop), (x, y, z + 0.25), 0.006, 'rubber', segs=4)
    mb.cyl((x, y, z), 0.22, 0.25, shade, segs=12, r_top=0.05)
    mb.sphere((x, y, z + 0.02), 0.07, 'bulb_warm', segs=8, rings=5)


def _stool(mb, x, y, z=0.0, h=0.75):
    mb.cyl((x, y, z), 0.2, 0.03, 'metal_dark', segs=10)
    mb.tube((x, y, z), (x, y, z + h - 0.05), 0.025, 'steel', segs=6)
    mb.torus((x, y, z + 0.3), 0.15, 0.012, 'steel', segs=12, rsegs=4)
    mb.cyl((x, y, z + h - 0.05), 0.19, 0.05, 'wood_dark', segs=12)


def _barrel(mb, x, y, z=0.0, table=True):
    prof = [(0.29, 0.0), (0.34, 0.2), (0.37, 0.45), (0.34, 0.7), (0.29, 0.9)]
    mb.lathe(prof, (x, y, z), 'wood', segs=16)
    mb.disc((x, y, z + 0.9), 0.29, 'wood_dark', segs=16)
    for zz, r in ((0.12, 0.32), (0.3, 0.36), (0.6, 0.36), (0.78, 0.32)):
        mb.torus((x, y, z + zz), r + 0.008, 0.012, 'metal_dark', segs=20, rsegs=4)
    if table:
        mb.cyl((x, y, z + 0.9), 0.06, 0.1, 'metal_dark', segs=8)
        mb.cyl((x, y, z + 1.0), 0.45, 0.04, 'wood_dark', segs=20)


def _crowd_barrier(mb, a, b, h=1.1):
    """A row of steel crowd barriers (2.5 m panels) from a to b on the ground."""
    L = math.dist(a, b)
    n = max(1, round(L / 2.5))
    dx, dy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
    for i in range(n):
        p0 = (a[0] + dx * (i * L / n) + dx * 0.05, a[1] + dy * (i * L / n) + dy * 0.05)
        p1 = (a[0] + dx * ((i + 1) * L / n) - dx * 0.05, a[1] + dy * ((i + 1) * L / n) - dy * 0.05)
        for p in (p0, p1):
            mb.tube((p[0], p[1], 0.12), (p[0], p[1], h), 0.022, 'steel', segs=6)
            mb.tube((p[0] - dy * 0.3, p[1] + dx * 0.3, 0.02), (p[0] + dy * 0.3, p[1] - dx * 0.3, 0.02), 0.02, 'steel', segs=4)
        for zz in (0.15, h):
            mb.tube((p0[0], p0[1], zz), (p1[0], p1[1], zz), 0.02, 'steel', segs=6)
        m = max(3, int(math.dist(p0, p1) / 0.14))
        for k in range(1, m):
            t = k / m
            q = (p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t)
            mb.tube((q[0], q[1], 0.15), (q[0], q[1], h), 0.009, 'steel', segs=4)


def _stanchion_line(mb, a, b, rope='fabric:#7a0d1a', post='metalc:#b8902f', step=2.0):
    L = math.dist(a, b)
    n = max(1, round(L / step))
    pts = [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]
    for p in pts:
        mb.cyl((p[0], p[1], 0.0), 0.16, 0.04, post, segs=10)
        mb.tube((p[0], p[1], 0.04), (p[0], p[1], 0.98), 0.025, post, segs=8)
        mb.sphere((p[0], p[1], 1.0), 0.04, post, segs=8, rings=4)
    for p, q in zip(pts[:-1], pts[1:]):
        mb.polyline(_catenary((p[0], p[1], 0.92), (q[0], q[1], 0.92), 0.18, 6), 0.02, rope, segs=5)


def _flood_pole(mb, x, y, h, aim, mat_head='emit:#f2f6ff:12'):
    """A lighting mast with a floodlight head tilted towards `aim` (XY)."""
    mb.cyl((x, y, 0), 0.35, 0.3, 'concrete', segs=10)
    mb.tube((x, y, 0.3), (x, y, h), 0.09, 'steel', segs=8, r_end=0.06)
    yaw = yaw_towards(x, y, aim[0], aim[1])
    with mb.at(x, y, h, rot_z=yaw):
        mb.box((0, 0, 0.05), (1.4, 0.12, 0.12), 'steel')
        for sx in (-0.45, 0.45):
            with mb.at(sx, -0.2, 0.0):
                mb.box((0, 0, 0), (0.55, 0.18, 0.42), 'metal_dark')
                mb.box((0, -0.095, -0.02), (0.48, 0.02, 0.35), mat_head)


# ----------------------------------------------------------------------------------------------------------------------
# Nibiru Space Theatre
# ----------------------------------------------------------------------------------------------------------------------
def _nibiru(ctx, col):
    X, Y, R = NIB
    yaw = NIB_YAW
    fr = ctx.builder('nibiru_frame')
    sk = ctx.builder('nibiru_skin')
    ent = ctx.builder('nibiru_entrance')

    def skip(lx, ly, lz):
        return ly < -R * 0.8 and abs(lx) < 4.2 and lz < 5.2

    with fr.at(X, Y, 0, rot_z=yaw), sk.at(X, Y, 0, rot_z=yaw):
        _dome(fr, sk, R, 9, 0.13, 'metal', 'domes_sport.nebula', skip=skip, z0=0.35)
    # uplights in the footing, and service bits around the dome
    rnd = ctx.rng('nibiru')
    with ent.at(X, Y, 0, rot_z=yaw):
        for i in range(36):
            a = 2 * PI * i / 36
            px, py = (R + 0.6) * math.cos(a), (R + 0.6) * math.sin(a)
            if py < -R * 0.8 and abs(px) < 6:
                continue
            ent.box_base((px, py, 0), (0.35, 0.35, 0.22), 'metal_dark', rot_z=a)
            ent.box((px - math.cos(a) * 0.18, py - math.sin(a) * 0.18, 0.13), (0.02, 0.26, 0.12), 'emit:#8c6cff:9', rot_z=a)
        # generator and AC units behind the dome
        for k, a in enumerate((PI * 0.35, PI * 0.42, PI * 0.62)):
            px, py = (R + 4.0) * math.cos(a), (R + 4.0) * math.sin(a)
            with ent.at(px, py, 0, rot_z=a + PI / 2):
                if k == 0:
                    ent.box_base((0, 0, 0), (5.8, 2.3, 2.5), 'container:#e8e4da:0')
                    ent.box_base((2.0, -1.2, 0.3), (1.2, 0.08, 1.4), 'metal_dark')
                    ent.tube((2.6, 0, 2.5), (2.6, 0, 3.4), 0.12, 'metal_dark', segs=8)
                else:
                    ent.box_base((0, 0, 0), (2.2, 1.4, 1.8), 'paint:#c9ccd0')
                    ent.cyl((0.5, -0.71, 0.9), 0.45, 0.02, 'metal_dark', segs=16)
                    ent.tube((0, 0.7, 1.4), (0, 4.0, 0.2), 0.25, 'canvas', segs=10)
        # cables on the ground from the generator to the dome
        ent.polyline([((R + 4) * math.cos(PI * 0.35), (R + 4) * math.sin(PI * 0.35) - 1.2, 0.04), ((R + 1.2) * math.cos(PI * 0.37), (R + 1.2) * math.sin(PI * 0.37), 0.04)], 0.035, 'rubber', segs=5)

        # ---- the airlock tunnel (local frame: dome centre at the origin, front -Y) ----
        y_in, y_out = -R + 3.0, -R - 9.0
        prof = []
        for i in range(13):
            t = PI * i / 12
            prof.append((3.3 * math.cos(t), 1.4 + 3.1 * math.sin(t)))
        prof = [(3.3, 0.06)] + prof + [(-3.3, 0.06)]
        rings = []
        nr = 10
        for j in range(nr + 1):
            yy = y_in + (y_out - y_in) * j / nr
            rings.append([(px, yy, pz) for px, pz in reversed(prof)])
        ent.loft(rings, 'tarp:#c9ccd4', smooth=True)
        # ribs outside, a floor, a glowing ceiling strip inside
        for j in range(nr + 1):
            yy = y_in + (y_out - y_in) * j / nr
            pts = [(px * 1.03, yy, pz * 1.0 + (0.04 if pz > 1.4 else 0)) for px, pz in prof[1:-1]]
            ent.polyline([(pts[0][0], yy, 0.06)] + pts + [(pts[-1][0], yy, 0.06)], 0.07, 'metal_dark', segs=6)
        ent.box_base((0, (y_in + y_out) / 2, 0.0), (6.4, abs(y_out - y_in), 0.08), 'rubber')
        ent.box((0, (y_in + y_out) / 2 - 0.5, 4.38), (0.5, abs(y_out - y_in) - 1.0, 0.04), 'emit:#bfe6ff:6')
        for sx in (-1, 1):
            ent.box((sx * 3.05, (y_in + y_out) / 2, 0.25), (0.04, abs(y_out - y_in), 0.06), 'neon:#3de0ff:12')
        # the portal: a thick frame with a neon outline
        outer = [(px * 1.18, pz * 1.08) for px, pz in prof[1:-1]]
        inner = [(px * 1.0, pz) for px, pz in prof[1:-1]]
        ringA = [(px, y_out - 0.05, pz) for px, pz in outer]
        ringB = [(px, y_out - 0.05, pz) for px, pz in inner]
        _strip(ent, ringB, ringA, 'paint:#17181c', smooth=False)
        ringC = [(px, y_out + 0.6, pz) for px, pz in outer]
        _strip(ent, ringA, ringC, 'paint:#17181c', smooth=False)
        ent.polyline([(px * 1.09, y_out - 0.12, pz * 1.04) for px, pz in prof[1:-1]], 0.05, 'neon:#c39bff:14', segs=6)
        ent.box_base((-3.6, y_out + 0.27, 0), (0.6, 0.7, 1.4), 'paint:#17181c')
        ent.box_base((3.6, y_out + 0.27, 0), (0.6, 0.7, 1.4), 'paint:#17181c')
        # the inner airlock wall: glass sliding doors in a dark frame, lit behind
        yw = y_out + 4.0
        ent.box_base((0, yw, 0.08), (6.6, 0.12, 4.5), 'paint:#101116')
        ent.box_base((0, yw - 0.08, 0.08), (2.6, 0.06, 2.4), 'glass_dark')
        ent.box((0, yw - 0.12, 2.6), (3.0, 0.04, 0.12), 'neon:#3de0ff:12')
        ent.box((0, yw + 0.3, 1.4), (2.4, 0.05, 2.2), 'emit:#6a4dff:5')
        # ramp mat and a welcome carpet out front
        ent.box_base((0, y_out - 3.0, 0), (4.2, 6.0, 0.06), 'fabric:#25184a')
        # the sign header on two truss legs
        ys = y_out - 1.4
        for sx in (-7.4, 7.4):
            ent.box_base((sx, ys, 0), (0.9, 0.9, 0.2), 'concrete')
            ent.truss((sx, ys, 0.2), (sx, ys, 8.0), 0.45, 'metal')
        ent.truss((-7.65, ys, 8.0), (7.65, ys, 8.0), 0.45, 'metal')
        ent.box((0, ys + 0.05, 6.75), (14.2, 0.2, 2.0), 'matte:#0c0b14')
        ent.box((0, ys - 0.07, 5.78), (14.2, 0.04, 0.05), 'neon:#3de0ff:12')
        ent.box((0, ys - 0.07, 7.72), (14.2, 0.04, 0.05), 'neon:#3de0ff:12')
        # queue lanes: two rows of crowd barriers going out from the carpet
        q0 = y_out - 6.2
        _crowd_barrier(ent, (-1.0, q0), (-1.0, q0 - 17.5))
        _crowd_barrier(ent, (1.0, q0), (1.0, q0 - 17.5))
        _crowd_barrier(ent, (-6.5, y_out - 0.5), (-6.5, y_out - 8.0))
        _crowd_barrier(ent, (6.5, y_out - 0.5), (6.5, y_out - 8.0))
        # a ticket scanner podium and two flight cases
        ent.box_base((-2.2, y_out - 5.6, 0), (0.6, 0.45, 1.1), 'paint:#17181c')
        ent.box_base((-2.2, y_out - 5.75, 1.1), (0.4, 0.05, 0.25), 'emit:#3de0ff:5')
        ent.box_base((3.2, y_out - 1.0, 0), (1.2, 0.6, 0.7), 'metal_dark')
        ent.box_base((3.2, y_out - 1.0, 0.7), (1.0, 0.6, 0.55), 'metal_dark')
    fr.build(col)
    sk.build(col)
    ent.build(col)

    def W(lx, ly):
        return local_to_world(X, Y, yaw, lx, ly)
    sx, sy = W(0, -R - 9.0 - 1.4 - 0.14)
    ctx.text('Nibiru Space Theatre', (sx, sy, 6.25), 1.05, 'neon:#e2c9ff:12', rot_z=yaw, col=COL, font_name='bold', extrude=0.04)
    # light: two spots on the sign, one lamp in the tunnel mouth, one at the queue
    for lx in (-6.0, 6.0):
        p = W(lx, -R - 20.0)
        t = W(lx * 0.4, -R - 10.4)
        ctx.spot('ds_nib_sign', (p[0], p[1], 1.0), (t[0], t[1], 6.6), 9000, color=(0.75, 0.7, 1.0), angle_deg=16, col=COL)
    p = W(0, -R - 7.5)
    ctx.point_light('ds_nib_tunnel', (p[0], p[1], 3.6), 1800, color=(0.72, 0.55, 1.0), radius=0.4, col=COL)
    p = W(0, -R - 21.0)
    ctx.point_light('ds_nib_queue', (p[0], p[1], 4.5), 5000, color=(0.8, 0.75, 1.0), radius=0.5, col=COL)
    # blocks and people
    ctx.block_circle(X, Y, R + 0.8)
    for ly in (-R - 3.0, -R - 7.0):
        p = W(0, ly)
        ctx.block_box(p[0], p[1], 7.2, 4.0, yaw)
    q = W(0, -R - 9.0 - 6.6)
    ctx.queue(q[0], q[1], yaw + PI, 24, spacing=0.72, seed='nibiru')
    p = W(-0.3, -R - 9.0 - 2.4)
    ctx.add_person('staff', p[0], p[1], yaw, 0.0)
    p = W(-2.2, -R - 9.0 - 6.2)
    ctx.add_person('staff', p[0], p[1], yaw + 0.6, 0.0)
    for lx in (-2.6, 2.6):
        p = W(lx, -R - 9.4)
        ctx.add_person('security', p[0], p[1], yaw, 0.0)
    for side in (-1, 1):
        p = W(side * 14.0, -R - 9.0)
        ctx.crowd_area(p[0], p[1], yaw + PI, 12.0, 14.0, 14, seed=f'nibiru{side}', mix={'stand': 0.6, 'walk': 0.4})


# ----------------------------------------------------------------------------------------------------------------------
# the small domes
# ----------------------------------------------------------------------------------------------------------------------
def _porch(mb, R, w=3.2, h=2.7, depth=2.2, glass='glass', frame='metal_dark', z=0.0, front='glass', glow='emit:#ffd9a0:5'):
    """A small glass entrance porch on a dome's local front (-Y)."""
    y0, y1 = -R - depth + 0.6, -R + 0.8
    yc = (y0 + y1) / 2
    for sx in (-1, 1):
        mb.box_base((sx * w / 2, yc, z), (0.05, y1 - y0, h), glass)
        for yy in (y0, y1):
            mb.box_base((sx * w / 2, yy, z), (0.1, 0.1, h), frame)
    mb.box_base((0, yc, z + h), (w + 0.3, y1 - y0 + 0.3, 0.14), frame)
    mb.box_base((0, y0, z), (w, 0.05, h), front)
    if glow:
        mb.box_base((0, yc, z + h - 0.02), (w - 0.4, y1 - y0 - 0.4, 0.02), glow)
    mb.box_base((0, y0, z + h - 0.25), (w, 0.08, 0.1), frame)
    mb.box_base((0, y0, z), (0.06, 0.08, h), frame)
    mb.box_base((0, yc, 0.0), (w + 0.4, y1 - y0 + 0.8, 0.08), 'rubber')


def _dom1(ctx, col):
    """dom-1: a clear dome with a lounge inside."""
    X, Y, R = DOM1
    yaw = yaw_towards(X, Y, 0.0, 0.0) + 0.3
    fr = ctx.builder('dom1_frame')
    sk = ctx.builder('dom1_skin')
    inn = ctx.builder('dom1_inside')

    def skip(lx, ly, lz):
        return ly < -R * 0.75 and abs(lx) < 2.4 and lz < 3.4

    with fr.at(X, Y, 0, rot_z=yaw), sk.at(X, Y, 0, rot_z=yaw):
        _dome(fr, sk, R, 6, 0.075, 'metal_dark', 'glass', skip=skip, z0=0.2)
    rnd = ctx.rng('dom1')
    seats = []
    with inn.at(X, Y, 0, rot_z=yaw):
        _porch(inn, R)
        inn.cyl((0, 0, 0.0), R - 0.4, 0.15, 'deck', segs=48)
        inn.cyl((0, 0, 0.15), 6.2, 0.012, 'fabric:#8b5a3c', segs=40)
        inn.cyl((0, 0, 0.162), 4.6, 0.01, 'fabric:#d9c7a3', segs=40)
        # a ring of sofas facing the middle, low tables in between
        for i in range(7):
            a = 2 * PI * (i + 0.5) / 7 + PI / 2
            if abs(math.cos(a - (-PI / 2))) > 0.93:
                continue
            px, py = 5.4 * math.cos(a), 5.4 * math.sin(a)
            rot = yaw_towards(px, py, 0, 0)
            fab = ['fabric:#e9e2d2', 'fabric:#2f5d6a', 'fabric:#b4623e'][i % 3]
            _sofa(inn, px, py, 0.15, rot, w=2.4, fab=fab, cushion='fabric:#e0b93a' if i % 2 else 'fabric:#f1ece0')
            seats.append((px, py, rot))
            tx, ty = 3.6 * math.cos(a), 3.6 * math.sin(a)
            _low_table(inn, tx, ty, 0.15, rot, w=1.1, d=0.6)
        # a centre piece: a round low table with a lamp and plants
        inn.cyl((0, 0, 0.15), 1.1, 0.42, 'wood_dark', segs=24)
        inn.cyl((0, 0, 0.57), 1.2, 0.04, 'wood_light', segs=24)
        inn.sphere((0, 0, 0.9), 0.32, 'bulb_warm', segs=12, rings=8, scale=(1, 1, 0.6))
        # palms and floor lamps round the edge
        for i in range(6):
            a = 2 * PI * i / 6 + 0.25
            if math.sin(a) < -0.8:
                continue
            _palm(inn, 9.8 * math.cos(a), 9.8 * math.sin(a), 0.15, 2.0 + rnd.random() * 0.8, rnd)
        for i in range(5):
            a = 2 * PI * i / 5 + 0.8
            px, py = 7.8 * math.cos(a), 7.8 * math.sin(a)
            inn.cyl((px, py, 0.15), 0.18, 0.03, 'metal_dark', segs=10)
            inn.tube((px, py, 0.18), (px, py, 1.6), 0.018, 'metalc:#b8902f', segs=6)
            inn.cyl((px, py, 1.45), 0.28, 0.35, 'fabric:#f3e8d0', segs=14, r_top=0.2)
            inn.sphere((px, py, 1.55), 0.08, 'bulb_warm', segs=6, rings=4)
        # a chandelier of warm bulbs hanging from the top hub
        inn.tube((0, 0, R + 0.1), (0, 0, 6.0), 0.015, 'rubber', segs=4)
        inn.torus((0, 0, 6.0), 1.6, 0.03, 'metalc:#b8902f', segs=32, rsegs=6)
        for i in range(16):
            a = 2 * PI * i / 16
            inn.tube((1.6 * math.cos(a), 1.6 * math.sin(a), 6.0), (1.6 * math.cos(a), 1.6 * math.sin(a), 5.4 - 0.3 * (i % 3)), 0.005, 'rubber', segs=4)
            inn.sphere((1.6 * math.cos(a), 1.6 * math.sin(a), 5.35 - 0.3 * (i % 3)), 0.07, 'bulb_warm', segs=6, rings=4)
        # a drinks cart and the sign over the porch
        inn.box_base((-6.5, 5.5, 0.15), (1.6, 0.6, 0.95), 'wood_dark')
        inn.box_base((-6.5, 5.5, 1.1), (1.7, 0.7, 0.04), 'metalc:#b8902f')
        for k in range(6):
            inn.cyl((-7.1 + k * 0.24, 5.5, 1.14), 0.035, 0.28, 'glass_dark', segs=6)
        inn.box_base((0, -R - 1.55, 2.95), (3.0, 0.1, 0.55), 'paint:#141416')
    inn.build(col)
    fr.build(col)
    sk.build(col)

    def W(lx, ly):
        return local_to_world(X, Y, yaw, lx, ly)
    p = W(0, -R - 1.62)
    ctx.text('LOUNGE', (p[0], p[1], 3.05), 0.36, 'neon:#ffd9a0:12', rot_z=yaw, col=COL, extrude=0.02)
    c = W(0, 0)
    ctx.point_light('ds_dom1_a', (c[0], c[1], 7.0), 6500, color=(1.0, 0.72, 0.45), radius=1.0, col=COL)
    p = W(0, -7.0)
    ctx.point_light('ds_dom1_b', (p[0], p[1], 3.0), 1500, color=(1.0, 0.7, 0.45), radius=0.6, col=COL)
    ctx.block_circle(X, Y, R + 0.5)
    for px, py, rot in seats:
        for lx in (-0.55, 0.55):
            if rnd.random() < 0.85:
                q = local_to_world(X, Y, yaw, *local_to_world(px, py, rot, lx, -0.05))
                ctx.add_person('sit', q[0], q[1], yaw + rot + (rnd.random() - 0.5) * 0.4, 0.15 + 0.42)
    for i in range(4):
        a = rnd.random() * 2 * PI
        q = W(8.5 * math.cos(a), 8.5 * math.sin(a))
        ctx.add_person('stand', q[0], q[1], rnd.random() * 2 * PI, 0.15)
    for i in range(3):
        q = W(-1.5 + i * 1.5, -R - 3.5 - rnd.random())
        ctx.add_person('walk', q[0], q[1], yaw + PI + (rnd.random() - 0.5), 0.0)


def _dom2(ctx, col):
    """dom-2: an opaque dome with projections on its skin, two projector towers outside."""
    X, Y, R = DOM2
    yaw = yaw_towards(X, Y, 0.0, 0.0) - 0.4
    fr = ctx.builder('dom2_frame')
    sk = ctx.builder('dom2_skin')
    ex = ctx.builder('dom2_extras')

    def skip(lx, ly, lz):
        return ly < -R * 0.75 and abs(lx) < 2.4 and lz < 3.4

    with fr.at(X, Y, 0, rot_z=yaw), sk.at(X, Y, 0, rot_z=yaw):
        _dome(fr, sk, R, 6, 0.07, 'metal_dark', 'domes_sport.projection', skip=skip, z0=0.2)
    with ex.at(X, Y, 0, rot_z=yaw):
        _porch(ex, R, glass='glass_dark', front='glass_dark', glow='emit:#9fb8ff:4')
        ex.box_base((0, -R + 1.0, 0.08), (3.0, 0.1, 2.6), 'tarp:#0d0d12')
        # projector towers: square truss, a projector on top, flight cases
        for a in (-0.9, 0.9, PI):
            px, py = (R + 7.0) * math.sin(a), -(R + 7.0) * math.cos(a)
            ex.box_base((px, py, 0), (1.2, 1.2, 0.15), 'steel')
            ex.truss((px, py, 0.15), (px, py, 4.6), 0.4, 'metal')
            ex.box_base((px, py, 4.6), (1.0, 1.0, 0.08), 'steel')
            r = yaw_towards(px, py, 0, 0)
            with ex.at(px, py, 4.68, rot_z=r):
                ex.box_base((0, 0, 0), (0.7, 0.9, 0.45), 'paint:#1a1a1d')
                ex.tube((0, -0.45, 0.22), (0, -0.6, 0.22), 0.11, 'metal_dark', segs=12, caps=True)
                ex.tube((0, -0.6, 0.22), (0, -0.61, 0.22), 0.09, 'emit:#e8f0ff:12', segs=12, caps=True)
            ex.box_base((px + 1.0, py, 0), (0.8, 0.6, 0.6), 'metal_dark')
            ex.polyline([(px, py, 0.03), (px * 0.62, py * 0.62, 0.03), (px * 0.55, py * 0.55 + 0.4, 0.03)], 0.025, 'rubber', segs=4)
        # benches round the front to watch the show
        for i in range(-2, 3):
            a = i * 0.32
            px, py = (R + 4.2) * math.sin(a), -(R + 4.2) * math.cos(a)
            r = yaw_towards(px, py, 0, 0) + PI
            with ex.at(px, py, 0, rot_z=r):
                ex.box_base((0, 0, 0.4), (2.2, 0.45, 0.06), 'wood')
                for sx in (-0.9, 0.9):
                    ex.box_base((sx, 0, 0), (0.08, 0.4, 0.4), 'metal_dark')
    fr.build(col)
    sk.build(col)
    ex.build(col)
    ctx.block_circle(X, Y, R + 0.5)
    rnd = ctx.rng('dom2')
    for i in range(-2, 3):
        a = i * 0.32
        px, py = (R + 4.2) * math.sin(a), -(R + 4.2) * math.cos(a)
        r = yaw_towards(px, py, 0, 0) + PI
        for lx in (-0.5, 0.5):
            if rnd.random() < 0.7:
                q = local_to_world(X, Y, yaw, *local_to_world(px, py, r, lx, -0.05))
                ctx.add_person('sit', q[0], q[1], yaw + r + PI, 0.46)
    for i in range(14):
        a = (rnd.random() - 0.5) * 2.2
        d = R + 2.0 + rnd.random() * 6.0
        px, py = d * math.sin(a), -d * math.cos(a)
        q = local_to_world(X, Y, yaw, px, py)
        ctx.add_person('stand', q[0], q[1], yaw + yaw_towards(px, py, 0, 0) + PI + (rnd.random() - 0.5) * 0.5, 0.0)
    p = local_to_world(X, Y, yaw, 0, -R - 0.5)
    ctx.point_light('ds_dom2_door', (p[0], p[1], 2.4), 800, color=(0.7, 0.8, 1.0), radius=0.3, col=COL)


def _domse(ctx, col):
    """dom-se: a chill-out dome with open sides, hammocks, beanbags, rugs and lanterns."""
    X, Y, R = DOMSE
    yaw = 0.3
    fr = ctx.builder('domse_frame')
    sk = ctx.builder('domse_skin')
    inn = ctx.builder('domse_inside')
    skin_mat = 'tarp_glow:#f3e2c4:1.3' if ctx.night else 'tarp:#efe4d0'
    with fr.at(X, Y, 0, rot_z=yaw), sk.at(X, Y, 0, rot_z=yaw):
        V = _dome(fr, sk, R, 7, 0.085, 'wood_dark', skin_mat, skin_from=0.42, z0=0.2)
    rnd = ctx.rng('domse')
    bags = []
    seats = []
    with inn.at(X, Y, 0, rot_z=yaw):
        inn.cyl((0, 0, 0.0), R - 1.0, 0.1, 'deck', segs=56)
        rug_cols = ['fabric:#8c3b2a', 'fabric:#2a5a6a', 'fabric:#c9a44a', 'fabric:#5b3f8c', 'fabric:#3f6f4f']
        for i in range(5):
            a = 2 * PI * i / 5 + 0.3
            inn.box((7.5 * math.cos(a), 7.5 * math.sin(a), 0.106), (4.2, 3.0, 0.012), rug_cols[i], rot_z=a)
        inn.cyl((0, 0, 0.1), 3.4, 0.012, 'fabric:#d8c7a6', segs=36)
        # a low round platform with lanterns in the middle
        inn.cyl((0, 0, 0.1), 1.3, 0.3, 'wood', segs=24)
        for i in range(7):
            a = 2 * PI * i / 7
            px, py = 0.85 * math.cos(a), 0.85 * math.sin(a)
            inn.cyl((px, py, 0.4), 0.12, 0.3, 'glass', segs=8)
            inn.sphere((px, py, 0.52), 0.06, 'bulb_warm', segs=6, rings=4)
        # hammocks on steel stands round the edge, facing in
        for i in range(6):
            a = 2 * PI * i / 6 + 0.5
            px, py = 12.0 * math.cos(a), 12.0 * math.sin(a)
            r = a + PI / 2
            with inn.at(px, py, 0.1, rot_z=r):
                inn.tube((-1.9, 0, 0.04), (1.9, 0, 0.04), 0.04, 'metal_dark', segs=6)
                for sx in (-1, 1):
                    inn.tube((sx * 1.9, -0.4, 0.03), (sx * 1.9, 0.4, 0.03), 0.035, 'metal_dark', segs=6)
                    inn.tube((sx * 1.9, 0, 0.04), (sx * 1.55, 0, 1.25), 0.04, 'metal_dark', segs=6)
                left, right = [], []
                for k in range(9):
                    t = k / 8
                    xx = -1.5 + 3.0 * t
                    zz = 1.2 - 0.75 * math.sin(PI * t)
                    w = 0.42 + 0.12 * math.sin(PI * t)
                    left.append((xx, -w, zz + 0.08 * math.sin(PI * t)))
                    right.append((xx, w, zz + 0.08 * math.sin(PI * t)))
                mid = [(x0, 0.0, z0 - 0.1 * math.sin(PI * k / 8)) for k, (x0, _, z0) in enumerate(left)]
                _strip(inn, left, mid, 'stripes:#f2e8d5:#c0392b:0.12:90')
                _strip(inn, mid, right, 'stripes:#f2e8d5:#c0392b:0.12:90')
            seats.append((px, py, r, 'hammock'))
        # lanterns hanging from the frame: hubs about 6 to 9 m up
        hubs = [p for p in V if 5.0 < p[2] < 11.0]
        for k, p in enumerate(hubs[::3]):
            px, py, pz = p[0] * 0.95, p[1] * 0.95, p[2] + 0.2 - 0.3
            inn.tube((px, py, pz), (px, py, pz - 1.6), 0.006, 'rubber', segs=4)
            inn.sphere((px, py, pz - 1.85), 0.25, 'fabric:#f2b766' if k % 2 else 'fabric:#e46a4a', segs=10, rings=7, scale=(1, 1, 1.15))
            inn.sphere((px, py, pz - 1.85), 0.08, 'bulb_warm', segs=6, rings=4)
        # string lights round the eaves
        eaves = [p for p in V if 7.0 < p[2] < 8.5]
        eaves.sort(key=lambda p: math.atan2(p[1], p[0]))
        for a0, b0 in zip(eaves, eaves[1:] + eaves[:1]):
            _string_lights(inn, (a0[0], a0[1], a0[2] + 0.1), (b0[0], b0[1], b0[2] + 0.1), sag=0.6, spacing=1.0)
        # side tables and crates
        for i in range(8):
            a = 2 * PI * i / 8 + 0.1
            px, py = 5.2 * math.cos(a), 5.2 * math.sin(a)
            inn.box_base((px, py, 0.1), (0.5, 0.5, 0.4), 'wood_light', rot_z=a)
        # beanbags, placed for scatter
        for i in range(26):
            for _ in range(20):
                a = rnd.random() * 2 * PI
                d = 2.4 + rnd.random() * 7.8
                px, py = d * math.cos(a), d * math.sin(a)
                if all(math.hypot(px - bx, py - by) > 1.2 for bx, by, _ in bags):
                    break
            r = yaw_towards(px, py, 0, 0) + (rnd.random() - 0.5) * 0.9
            bags.append((px, py, r))
    fr.build(col)
    sk.build(col)
    inn.build(col)
    # beanbag proto, scattered with colours per instance
    bb = ctx.builder('domse_beanbag')
    bb.sphere((0, 0, 0.3), 0.5, 'randfabric:festival', segs=14, rings=8, scale=(1.0, 1.0, 0.62))
    bb.sphere((0, 0.25, 0.48), 0.33, 'randfabric:festival', segs=12, rings=6, scale=(1.0, 0.6, 0.8))
    proto = bb.build(col)
    pl = []
    for px, py, r in bags:
        q = local_to_world(X, Y, yaw, px, py)
        pl.append((q[0], q[1], 0.1, yaw + r, 1.0))
    ctx.scatter('domse_beanbags', proto, pl, col)
    # light, blocks, people
    ctx.point_light('ds_domse_a', (X, Y, 9.0), 6000, color=(1.0, 0.68, 0.4), radius=1.5, col=COL)
    ctx.point_light('ds_domse_b', (X, Y, 1.4), 900, color=(1.0, 0.6, 0.3), radius=0.4, col=COL)
    ctx.block_circle(X, Y, R + 0.3)
    for (q0, q1, z, r, _), i in zip(pl, range(len(pl))):
        if i % 4 != 3:
            ctx.add_person('sit', q0, q1, r, 0.1 + 0.35)
    for px, py, r, _ in seats[:5]:
        q = local_to_world(X, Y, yaw, px, py)
        ctx.add_person('sit', q[0], q[1], yaw + r + PI / 2, 0.1 + 0.55)
    ctx.crowd_area(*local_to_world(X, Y, yaw, 0, 4.0), yaw + PI, 9.0, 6.0, 10, seed='domse', mix={'dance': 0.5, 'stand': 0.5}, z=0.1, ignore_blocks=True)
    for i in range(6):
        a = rnd.random() * 2 * PI
        d = R + 1.5 + rnd.random() * 4
        ctx.add_person('walk', X + d * math.cos(a), Y + d * math.sin(a), a + PI / 2)
    sg = ctx.builder('domse_sign')
    with sg.at(X, Y, 0, rot_z=yaw):
        for sx in (-2.4, 2.4):
            sg.box_base((sx, -R - 3.0, 0), (0.22, 0.22, 3.4), 'wood_dark')
        sg.box_base((0, -R - 3.0, 2.45), (5.4, 0.16, 1.0), 'wood_dark')
        sg.box_base((0, -R - 3.0, 3.4), (5.6, 0.3, 0.1), 'wood_dark')
        for k in range(6):
            sg.sphere((-2.5 + k, -R - 3.12, 3.3), 0.05, 'bulb_warm', segs=6, rings=4)
    sg.build(col)
    p = local_to_world(X, Y, yaw, 0, -R - 3.1)
    ctx.text('CHILL OUT', (p[0], p[1], 2.65), 0.6, 'neon:#ffb46b:12', rot_z=yaw, col=COL, extrude=0.02)
    ctx.block_box(p[0], p[1], 5.4, 0.6, yaw)


def _mitroi(ctx, col):
    """Domeniile Mitroi: a clear wine-bar dome with a round bar, barrel tables and warm pendants."""
    X, Y, R = MITROI
    yaw = 0.0
    fr = ctx.builder('mitroi_frame')
    sk = ctx.builder('mitroi_skin')
    inn = ctx.builder('mitroi_inside')

    def skip(lx, ly, lz):
        return ly < -R * 0.7 and abs(lx) < 2.0 and lz < 3.1

    with fr.at(X, Y, 0, rot_z=yaw), sk.at(X, Y, 0, rot_z=yaw):
        V = _dome(fr, sk, R, 5, 0.06, 'metalc:#3a2a1e', 'glass', skip=skip, z0=0.2)
    rnd = ctx.rng('mitroi')
    barrels = []
    with inn.at(X, Y, 0, rot_z=yaw):
        _porch(inn, R, w=3.0, glass='glass')
        inn.cyl((0, 0, 0.0), R - 0.3, 0.12, 'wood_dark', segs=40)
        # the round bar: counter ring, top, foot rail, glowing back column with bottles
        inn.lathe([(1.9, 0.12), (2.5, 0.12), (2.5, 1.08), (1.9, 1.08), (1.9, 0.12)], (0, 0, 0), 'wood_dark', segs=40)
        inn.lathe([(1.82, 1.08), (2.68, 1.08), (2.68, 1.14), (1.82, 1.14), (1.82, 1.08)], (0, 0, 0), 'matte:#ece7dd', segs=40)
        inn.torus((0, 0, 0.32), 2.62, 0.025, 'metalc:#b8902f', segs=40, rsegs=6)
        inn.torus((0, 0, 0.18), 2.52, 0.03, 'emit:#ffb46b:6', segs=40, rsegs=6)
        inn.cyl((0, 0, 0.12), 0.75, 2.6, 'wood_dark', segs=20)
        for k, zz in enumerate((0.9, 1.3, 1.7, 2.1)):
            inn.cyl((0, 0, zz), 1.0, 0.04, 'wood', segs=24)
            for i in range(14):
                a = 2 * PI * (i + 0.5 * k) / 14
                inn.cyl((0.88 * math.cos(a), 0.88 * math.sin(a), zz + 0.04), 0.04, 0.3, 'glass_dark' if (i + k) % 3 else 'paint:#5a1020', segs=6)
        inn.cyl((0, 0, 2.72), 1.25, 0.12, 'wood', segs=24)
        inn.torus((0, 0, 2.8), 1.2, 0.03, 'bulb_warm', segs=40, rsegs=4)
        # stools round the bar
        for i in range(10):
            a = 2 * PI * (i + 0.5) / 10
            if math.sin(a) < -0.85:
                continue
            _stool(inn, 3.05 * math.cos(a), 3.05 * math.sin(a), 0.12)
        # barrels as standing tables, with a stool or two
        for i in range(8):
            a = 2 * PI * (i + 0.25) / 8
            if math.sin(a) < -0.8:
                continue
            px, py = 5.9 * math.cos(a), 5.9 * math.sin(a)
            _barrel(inn, px, py, 0.12)
            barrels.append((px, py))
            inn.cyl((px + 0.15, py, 1.16), 0.035, 0.14, 'glass', segs=6)
            inn.cyl((px - 0.12, py + 0.1, 1.16), 0.035, 0.3, 'glass_dark', segs=6)
        # wine racks along the back wall (north)
        for i in range(3):
            a = PI / 2 + (i - 1) * 0.5
            px, py = 7.6 * math.cos(a), 7.6 * math.sin(a)
            with inn.at(px, py, 0.12, rot_z=a - PI / 2):
                inn.box_base((0, 0, 0), (1.8, 0.4, 1.9), 'wood')
                for rr in range(5):
                    for cc in range(7):
                        inn.tube((-0.75 + cc * 0.25, -0.21, 0.2 + rr * 0.35), (-0.75 + cc * 0.25, -0.05, 0.2 + rr * 0.35), 0.04, 'glass_dark', segs=6, caps=True)
        # pendants hanging from the frame hubs
        for k, p in enumerate([p for p in V if 3.5 < p[2] < 7.5]):
            if k % 2:
                continue
            px, py = p[0] * 0.92, p[1] * 0.92
            _pendant(inn, px, py, p[2] + 0.1, 2.6 + (k % 3) * 0.2)
        # the sign: a wooden arch over the porch with a lit name board
        for sx in (-2.3, 2.3):
            inn.box_base((sx, -R - 2.4, 0), (0.25, 0.25, 3.6), 'wood_dark')
        inn.box_base((0, -R - 2.4, 3.6), (5.2, 0.3, 0.9), 'wood_dark')
        inn.box_base((0, -R - 2.6, 0.0), (6.0, 0.6, 0.06), 'wood_dark')
        for sx in (-3.2, 3.2):
            _barrel(inn, sx, -R - 2.2, 0.0, table=False)
            _palm(inn, sx * 1.5, -R - 1.4, 0.0, 1.6, rnd)
    fr.build(col)
    sk.build(col)
    inn.build(col)
    ctx.text('Domeniile Mitroi', (X, Y - R - 2.58, 3.82), 0.52, 'neon:#ffd9a0:12', rot_z=yaw, col=COL, font_name='bold', extrude=0.02)
    ctx.text('WINE BAR', (X, Y - R - 2.58, 3.65 - 0.4), 0.28, 'emit:#ffcf8a:6', rot_z=yaw, col=COL, extrude=0.01)
    ctx.point_light('ds_mitroi_a', (X, Y, 4.2), 3800, color=(1.0, 0.66, 0.38), radius=0.8, col=COL)
    ctx.point_light('ds_mitroi_b', (X, Y - 5.5, 2.6), 900, color=(1.0, 0.66, 0.38), radius=0.4, col=COL)
    ctx.spot('ds_mitroi_sign', (X, Y - R - 9.0, 0.6), (X, Y - R - 2.4, 3.9), 2500, color=(1.0, 0.8, 0.6), angle_deg=20, col=COL)
    ctx.block_circle(X, Y, R + 0.5)
    for a in (-0.6, 0.0, 0.6):
        ctx.add_person('bartender', X + 1.4 * math.cos(a - PI / 2), Y + 1.4 * math.sin(a - PI / 2), a, 0.12)
    ctx.add_person('bartender', X, Y + 1.4, PI, 0.12)
    for i in range(10):
        a = 2 * PI * (i + 0.5) / 10
        if math.sin(a) < -0.85 or rnd.random() < 0.4:
            continue
        ctx.add_person('sit', X + 3.05 * math.cos(a), Y + 3.05 * math.sin(a), yaw_towards(0, 0, -math.cos(a), -math.sin(a)) + PI, 0.12 + 0.75)
    for px, py in barrels:
        for k in range(2 + int(rnd.random() * 2)):
            a = rnd.random() * 2 * PI
            qx, qy = px + 0.75 * math.cos(a), py + 0.75 * math.sin(a)
            ctx.add_person('stand', X + qx, Y + qy, yaw_towards(qx, qy, px, py), 0.12)
    for i in range(4):
        ctx.add_person('walk', X - 3 + i * 2.0, Y - R - 5.0 - rnd.random() * 2, PI + (rnd.random() - 0.5), 0.0)


# ----------------------------------------------------------------------------------------------------------------------
# courts
# ----------------------------------------------------------------------------------------------------------------------
def _rect_path(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def _fence(mb, pts, h, mat='domes_sport.chainlink', post='metal_dark', step=2.5, gaps=()):
    """A mesh fence along a closed polyline with posts and a top rail. `gaps` = [(i_seg, t0, t1)] openings."""
    n = len(pts)
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]
        L = math.dist(a, b)
        cuts = [(t0, t1) for (k, t0, t1) in gaps if k == i]
        spans = [(0.0, 1.0)]
        for t0, t1 in cuts:
            nxt = []
            for s0, s1 in spans:
                if t1 <= s0 or t0 >= s1:
                    nxt.append((s0, s1))
                else:
                    if t0 > s0:
                        nxt.append((s0, t0))
                    if t1 < s1:
                        nxt.append((t1, s1))
            spans = nxt
        for s0, s1 in spans:
            p0 = (a[0] + (b[0] - a[0]) * s0, a[1] + (b[1] - a[1]) * s0)
            p1 = (a[0] + (b[0] - a[0]) * s1, a[1] + (b[1] - a[1]) * s1)
            _panel(mb, p0, p1, 0.05, h - 0.03, mat)
            mb.tube((p0[0], p0[1], h), (p1[0], p1[1], h), 0.025, post, segs=6)
            mb.tube((p0[0], p0[1], 0.08), (p1[0], p1[1], 0.08), 0.015, post, segs=4)
            m = max(1, round(math.dist(p0, p1) / step))
            for k in range(m + 1):
                t = k / m
                q = (p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t)
                mb.tube((q[0], q[1], 0.0), (q[0], q[1], h + 0.04), 0.03, post, segs=6)


def _basket(ctx, col):
    cx, cy = BASK
    mb = ctx.builder('court_basket')
    Lc, Wc = 26.0, 14.0
    with mb.at(cx, cy, 0):
        mb.box_base((0, 0, 0), (31.0, 18.0, 0.06), 'matte:#2f6b4c')
        mb.box_base((0, 0, 0.06), (Lc, Wc, 0.015), 'matte:#24508c')
        z = 0.077
        # painted keys
        for sx in (-1, 1):
            mb.box_base((sx * (Lc / 2 - 2.9), 0, 0.075), (5.8, 4.9, 0.004), 'matte:#b8462e')
        mb.cyl((0, 0, 0.075), 1.8, 0.004, 'matte:#b8462e', segs=40)
        lw, lm = 0.05, 'road_paint'
        mb.ribbon(_rect_path(-Lc / 2, -Wc / 2, Lc / 2, Wc / 2), lw, z, lm, closed=True)
        mb.ribbon([(0, -Wc / 2), (0, Wc / 2)], lw, z, lm)
        mb.ribbon([(1.8 * math.cos(2 * PI * i / 40), 1.8 * math.sin(2 * PI * i / 40)) for i in range(40)], lw, z + 0.001, lm, closed=True)
        for sx in (-1, 1):
            bx = sx * Lc / 2
            fx = sx * (Lc / 2 - 5.8)
            mb.ribbon([(bx, -2.45), (fx, -2.45), (fx, 2.45), (bx, 2.45)], lw, z + 0.001, lm)
            mb.ribbon([(fx + 1.8 * math.cos(PI / 2 + PI * i / 20) * (-sx), 1.8 * math.sin(PI / 2 + PI * i / 20)) for i in range(21)], lw, z + 0.001, lm)
            rim_x = sx * (Lc / 2 - 1.575)
            r3 = 6.3
            th = math.asin(6.0 / r3)
            arc = [(rim_x - sx * r3 * math.cos(t), r3 * math.sin(t)) for t in [-th + 2 * th * i / 30 for i in range(31)]]
            arc = [(bx, -6.0)] + arc + [(bx, 6.0)]
            mb.ribbon(arc, lw, z + 0.001, lm)
            # the hoop on its stand, outside the baseline
            sbx = sx * (Lc / 2 + 1.7)
            mb.box_base((sbx, 0, 0.06), (1.4, 1.8, 0.55), 'paint:#1f3f7a')
            mb.box_base((sbx, 0, 0.61), (1.4, 1.8, 0.05), 'rubber')
            mb.tube((sbx, 0, 0.6), (sbx, 0, 3.2), 0.1, 'paint:#1f3f7a', segs=10)
            mb.tube((sbx, 0, 2.0), (sbx, 0, 3.2), 0.13, 'fabric:#1f3f7a', segs=10)
            bbx = sx * (Lc / 2 - 1.2)
            mb.tube((sbx, 0, 3.2), (bbx + sx * 0.35, 0, 3.2), 0.08, 'paint:#1f3f7a', segs=8)
            mb.tube((sbx, 0, 2.3), (bbx + sx * 0.35, 0, 3.0), 0.06, 'paint:#1f3f7a', segs=8)
            mb.box_base((bbx + sx * 0.18, 0, 2.95), (0.3, 0.6, 0.5), 'metal_dark')
            mb.box_base((bbx, 0, 2.9), (0.04, 1.8, 1.05), 'glass')
            for yy in (-0.9, 0.9):
                mb.tube((bbx, yy, 2.9), (bbx, yy, 3.95), 0.02, 'metal_dark', segs=4)
            for zz in (2.9, 3.95):
                mb.tube((bbx, -0.9, zz), (bbx, 0.9, zz), 0.02, 'metal_dark', segs=4)
            mb.box_base((bbx - sx * 0.025, 0, 3.05), (0.01, 0.59, 0.03), 'road_paint')
            mb.box_base((bbx - sx * 0.025, 0, 3.47), (0.01, 0.59, 0.03), 'road_paint')
            for yy in (-0.295, 0.295):
                mb.box_base((bbx - sx * 0.025, yy, 3.05), (0.01, 0.03, 0.45), 'road_paint')
            rcx = bbx - sx * 0.38
            mb.torus((rcx, 0, 3.05), 0.23, 0.012, 'paint:#e0541b', segs=20, rsegs=4)
            mb.box_base((bbx - sx * 0.08, 0, 3.0), (0.16, 0.2, 0.06), 'paint:#e0541b')
            for i in range(12):
                a = 2 * PI * i / 12
                mb.tube((rcx + 0.23 * math.cos(a), 0.23 * math.sin(a), 3.04), (rcx + 0.15 * math.cos(a + 0.3), 0.15 * math.sin(a + 0.3), 2.62), 0.004, 'canvas', segs=3)
            mb.torus((rcx, 0, 2.62), 0.15, 0.005, 'canvas', segs=12, rsegs=3)
        # balls lying about, benches, a bin
        for (bx, by) in ((-9.0, 3.2), (4.0, -5.0), (14.6, 7.8)):
            mb.sphere((bx, by, 0.2), 0.12, 'matte:#d0601f', segs=10, rings=6)
        for bx in (-8.0, 8.0):
            mb.box_base((bx, -8.2, 0.42), (3.0, 0.4, 0.05), 'wood')
            for sx in (-1.2, 1.2):
                mb.box_base((bx + sx, -8.2, 0.06), (0.08, 0.36, 0.36), 'metal_dark')
        mb.cyl((15.0, -8.4, 0.0), 0.3, 0.95, 'paint:#2d6a3e', segs=12)
    # the low fence round the run-off, with a gate on the south side
    fpts = [(cx - 15.6, cy - 9.1), (cx + 15.6, cy - 9.1), (cx + 15.6, cy + 9.1), (cx - 15.6, cy + 9.1)]
    _fence(mb, fpts, 1.2, gaps=[(0, 0.47, 0.53)])
    # a banner with the name on the south fence, facing out
    mb.box_base((cx, cy - 9.2, 1.3), (6.0, 0.06, 1.0), 'matte:#24508c')
    for sx in (-2.95, 2.95):
        mb.tube((cx + sx, cy - 9.15, 0.0), (cx + sx, cy - 9.15, 2.35), 0.035, 'metal_dark', segs=6)
    # floodlight masts at the corners
    for sx in (-1, 1):
        for sy in (-1, 1):
            _flood_pole(mb, cx + sx * 16.6, cy + sy * 10.0, 9.0, (cx + sx * 6.0, cy))
    mb.build(col)
    ctx.text('BASCHET', (cx, cy - 9.27, 1.5), 0.62, 'paint:#ffffff', rot_z=0.0, col=COL, font_name='black', extrude=0.01)
    for sx in (-1, 1):
        ctx.spot('ds_bask', (cx + sx * 16.6, cy + 10.0, 9.0), (cx + sx * 6.0, cy - 1.0, 0.0), 40000, color=(0.95, 0.97, 1.0), angle_deg=95, blend=1.0, radius=0.8, col=COL)
    ctx.block_rect(cx - 15.7, cy - 9.2, cx + 15.7, cy + 9.2)
    rnd = ctx.rng('basket')
    for i in range(10):
        px = cx + (rnd.random() - 0.5) * 22
        py = cy + (rnd.random() - 0.5) * 11
        hoop = cx + (12.0 if px > cx else -12.0)
        ctx.add_person('dance' if i % 3 == 0 else 'walk', px, py, yaw_towards(px, py, hoop, cy) + (rnd.random() - 0.5) * 1.2, 0.075)
    for i in range(9):
        px = cx + (rnd.random() - 0.5) * 26
        ctx.add_person('stand', px, cy - 10.4 - rnd.random() * 2.0, PI + (rnd.random() - 0.5) * 0.6, 0.0)
    for bx in (-8.0, 8.0):
        ctx.add_person('sit', cx + bx - 0.6, cy - 8.2, 0.0 + PI, 0.47)


def _padel(ctx, col):
    cx0, cy = PADEL
    mb = ctx.builder('court_padel')
    mb.box_base((cx0, cy, 0), (23.0, 22.4, 0.05), 'concrete')
    rnd = ctx.rng('padel')
    for k, cx in enumerate((cx0 - 5.4, cx0 + 5.4)):
        with mb.at(cx, cy, 0):
            mb.box_base((0, 0, 0.05), (10.0, 20.0, 0.025), 'domes_sport.turf')
            z = 0.078
            for yy in (-6.95, 6.95):
                mb.ribbon([(-5.0, yy), (5.0, yy)], 0.05, z, 'road_paint')
            mb.ribbon([(0, -6.95), (0, 6.95)], 0.05, z, 'road_paint')
            # the net
            mb.add([(-5.0, 0, 0.08), (5.0, 0, 0.08), (5.0, 0, 0.88), (-5.0, 0, 0.88)], [(0, 1, 2, 3)], 'domes_sport.net')
            mb.box((0, 0, 0.9), (10.0, 0.03, 0.06), 'canvas')
            for sx in (-1, 1):
                mb.box_base((sx * 5.05, 0, 0.05), (0.08, 0.08, 0.95), 'paint:#111316')
            # walls: glass at the back and the ends of the sides, mesh elsewhere, black frame
            for sy in (-1, 1):
                yb = sy * 10.0
                for i in range(5):
                    x0, x1 = -5.0 + i * 2.0, -5.0 + (i + 1) * 2.0
                    mb.box_base(((x0 + x1) / 2, yb, 0.05), (1.96, 0.012, 3.0), 'glass')
                _panel(mb, (-5.0, yb), (5.0, yb), 3.05, 4.0, 'domes_sport.blacknet')
                for sx in (-1, 1):
                    xs = sx * 5.0
                    mb.box_base((xs, sy * 9.0, 0.05), (0.012, 1.96, 3.0), 'glass')
                    mb.box_base((xs, sy * 7.0, 0.05), (0.012, 1.96, 2.0), 'glass')
                    _panel(mb, (xs, sy * 8.0), (xs, sy * 6.0), 2.05, 3.0, 'domes_sport.blacknet')
                    _panel(mb, (xs, sy * 6.0), (xs, sy * 2.6), 0.05, 3.0, 'domes_sport.blacknet')
                    _panel(mb, (xs, sy * 1.0), (xs, 0.0), 0.05, 3.0, 'domes_sport.blacknet')
                    mb.tube((xs, sy * 2.6, 2.95), (xs, sy * 1.0, 2.95), 0.03, 'paint:#111316', segs=6)
            # posts every 2 m round the cage
            posts = []
            for i in range(6):
                posts += [(-5.0 + i * 2.0, -10.0, 4.0), (-5.0 + i * 2.0, 10.0, 4.0)]
            for j in range(1, 10):
                yy = -10.0 + j * 2.0
                posts += [(-5.0, yy, 3.0 if abs(yy) < 9 else 4.0), (5.0, yy, 3.0 if abs(yy) < 9 else 4.0)]
            for (px, py, h) in posts:
                mb.box_base((px, py, 0.05), (0.07, 0.07, h), 'paint:#111316')
            for sy in (-1, 1):
                mb.tube((-5.0, sy * 10.0, 4.0), (5.0, sy * 10.0, 4.0), 0.03, 'paint:#111316', segs=6)
                mb.tube((-5.0, sy * 10.0, 3.03), (5.0, sy * 10.0, 3.03), 0.025, 'paint:#111316', segs=6)
            for sx in (-1, 1):
                mb.tube((sx * 5.0, -9.0, 3.0), (sx * 5.0, 9.0, 3.0), 0.03, 'paint:#111316', segs=6)
            # lamps on posts outside the cage, LED heads leaning in
            for sx in (-1, 1):
                for sy in (-1, 1):
                    if (k == 0 and sx == 1) or (k == 1 and sx == -1):
                        continue
                    px, py = sx * 5.6, sy * 6.5
                    mb.tube((px, py, 0.05), (px, py, 6.0), 0.06, 'paint:#111316', segs=8)
                    mb.tube((px, py, 6.0), (px - sx * 0.6, py, 6.0), 0.04, 'paint:#111316', segs=6)
                    mb.box((px - sx * 0.75, py, 5.95), (0.5, 1.1, 0.08), 'paint:#111316')
                    mb.box((px - sx * 0.75, py, 5.905), (0.44, 1.0, 0.01), 'emit:#f4f8ff:12')
            for (bx, by) in ((1.5, -4.0), (-3.0, 6.5)):
                mb.sphere((bx, by, 0.11), 0.035, 'matte:#d8ff3a', segs=6, rings=4)
    # middle lamp posts shared by the two cages
    for sy in (-1, 1):
        px, py = cx0, cy + sy * 6.5
        mb.tube((px, py, 0.05), (px, py, 6.0), 0.06, 'paint:#111316', segs=8)
        for sx in (-1, 1):
            mb.tube((px, py, 6.0), (px + sx * 0.6, py, 6.0), 0.04, 'paint:#111316', segs=6)
            mb.box((px + sx * 0.75, py, 5.95), (0.5, 1.1, 0.08), 'paint:#111316')
            mb.box((px + sx * 0.75, py, 5.905), (0.44, 1.0, 0.01), 'emit:#f4f8ff:12')
    # a name board on the south side and a bench
    mb.box_base((cx0, cy - 11.0, 0.0), (0.12, 0.12, 2.6), 'paint:#111316')
    mb.box_base((cx0, cy - 11.05, 1.6), (5.0, 0.08, 1.0), 'matte:#1b4c96')
    mb.box_base((cx0 - 7.0, cy - 11.0, 0.42), (2.4, 0.4, 0.05), 'wood')
    for sx in (-1.0, 1.0):
        mb.box_base((cx0 - 7.0 + sx, cy - 11.0, 0.05), (0.08, 0.36, 0.37), 'metal_dark')
    mb.build(col)
    ctx.text('PADEL', (cx0, cy - 11.12, 1.82), 0.6, 'paint:#ffffff', rot_z=0.0, col=COL, font_name='black', extrude=0.01)
    for cx in (cx0 - 5.4, cx0 + 5.4):
        ctx.spot('ds_padel', (cx, cy, 9.5), (cx, cy, 0.0), 30000, color=(0.95, 0.97, 1.0), angle_deg=130, blend=1.0, radius=1.0, col=COL)
    ctx.block_rect(cx0 - 11.5, cy - 11.2, cx0 + 11.5, cy + 11.2)
    for cx in (cx0 - 5.4, cx0 + 5.4):
        for sy in (-1, 1):
            for sx in (-1, 1):
                px, py = cx + sx * 2.4 + (rnd.random() - 0.5), cy + sy * (6.0 + rnd.random() * 2.5)
                ctx.add_person('dance' if rnd.random() < 0.4 else 'walk', px, py, (PI if sy < 0 else 0.0) + (rnd.random() - 0.5) * 0.6, 0.075)
    for i in range(5):
        ctx.add_person('stand', cx0 - 9 + i * 4.3, cy - 12.6 - rnd.random(), PI + (rnd.random() - 0.5) * 0.6, 0.0)
    ctx.add_person('sit', cx0 - 7.4, cy - 11.0, PI, 0.47)


def _roller(ctx, col):
    cx, cy = RINK
    mb = ctx.builder('roller_rink')
    L, Wd = 30.0, 17.0
    apron = _stadium(cx, cy, L + 6.0, Wd + 6.0, 16)
    mb.prism(apron, 0.0, 0.06, 'matte:#2a2c30')
    surf = _stadium(cx, cy, L, Wd, 16)
    mb.prism(surf, 0.0, 0.12, 'domes_sport.rink')
    z = 0.121
    mb.ribbon(_stadium(cx, cy, 22.0, 10.0, 20), 0.14, z, 'paint:#ff3d9a', closed=True)
    mb.ribbon(_stadium(cx, cy, 25.0, 12.6, 20), 0.06, z, 'paint:#3de0ff', closed=True)
    mb.ribbon([(cx + 2.2 * math.cos(2 * PI * i / 32), cy + 2.2 * math.sin(2 * PI * i / 32)) for i in range(32)], 0.1, z, 'road_paint', closed=True)
    # barrier boards with a rail and a neon strip; an opening at the east end for the skate hire
    bar = _stadium(cx, cy, L + 0.3, Wd + 0.3, 16)
    n = len(bar)
    gate = {0, n - 1}
    for i in range(n):
        if i in gate:
            continue
        a, b = bar[i], bar[(i + 1) % n]
        _panel(mb, a, b, 0.12, 1.0, 'plastic:#f2f2ee')
        mb.tube((a[0], a[1], 1.05), (b[0], b[1], 1.05), 0.04, 'metal', segs=6)
        mb.tube((a[0], a[1], 0.56), (b[0], b[1], 0.56), 0.016, 'neon:#a177ff:12', segs=4)
        mb.tube((a[0], a[1], 0.06), (a[0], a[1], 1.08), 0.035, 'metal', segs=6)
    # benches on the north apron to put skates on
    for bx in (-8.0, 0.0, 8.0):
        mb.box_base((cx + bx, cy + 10.4, 0.48), (3.0, 0.45, 0.05), 'wood')
        for sx in (-1.2, 1.2):
            mb.box_base((cx + bx + sx, cy + 10.4, 0.06), (0.08, 0.4, 0.42), 'metal_dark')
    # the DJ corner, west of the rink
    dx, dy = cx - 19.5, cy - 4.5
    with mb.at(dx, dy, 0, rot_z=PI / 2):
        mb.box_base((0, 0, 0), (4.0, 3.0, 0.4), 'deck')
        mb.box_base((0, -0.9, 0.4), (2.2, 0.7, 0.95), 'paint:#111113')
        mb.box((0, -1.26, 0.88), (2.2, 0.02, 0.9), 'led:#ff3d9a:#a177ff:8')
        mb.box_base((0, -0.9, 1.35), (2.3, 0.8, 0.04), 'metal_dark')
        for sx in (-0.65, 0.0, 0.65):
            mb.box_base((sx, -0.9, 1.39), (0.5, 0.42, 0.07), 'metal_dark')
            mb.cyl((sx, -0.88, 1.46), 0.14, 0.01, 'screen_off' if sx else 'emit:#3de0ff:6', segs=16)
        for sx in (-1.6, 1.6):
            mb.box_base((sx, -0.6, 0.4), (0.7, 0.7, 1.1), 'matte:#151517')
            mb.box_base((sx, -0.6, 1.5), (0.6, 0.6, 0.8), 'matte:#151517')
            for zz in (0.75, 1.15, 1.9):
                mb.tube((sx, -0.95, zz), (sx, -0.97, zz), 0.2 if zz < 1.5 else 0.12, 'rubber', segs=12, caps=True)
        for sx in (-1.9, 1.9):
            mb.truss((sx, 1.3, 0.4), (sx, 1.3, 3.6), 0.3, 'metal')
        mb.truss((-2.05, 1.3, 3.6), (2.05, 1.3, 3.6), 0.3, 'metal')
        mb.box((0, 1.2, 2.2), (3.4, 0.1, 2.2), 'led:#ff3d9a:#3de0ff:8')
        mb.polyline([(1.8, -1.0, 0.41), (2.4, -1.6, 0.03), (4.5, -1.8, 0.03)], 0.025, 'rubber', segs=4)
    # the skate hire container, east of the rink, its hatch looking west
    kx, ky = cx + 22.0, cy
    kyaw = -PI / 2
    with mb.at(kx, ky, 0, rot_z=kyaw):
        cm = 'container:#d9a33b:90'
        mb.box_base((0, 1.16, 0.1), (6.06, 0.12, 2.49), cm)
        for sx in (-1, 1):
            mb.box_base((sx * 2.97, 0, 0.1), (0.12, 2.44, 2.49), cm)
        mb.box_base((0, 0, 2.47), (6.06, 2.44, 0.12), cm)
        mb.box_base((0, 0, 0.0), (6.06, 2.44, 0.15), 'metal_dark')
        mb.box_base((0, -1.16, 0.1), (6.06, 0.12, 0.95), cm)
        mb.box_base((0, -1.16, 2.15), (6.06, 0.12, 0.32), cm)
        for sx in (-2.0, 0.0, 2.0):
            mb.box_base((sx, -1.16, 1.05), (0.14, 0.12, 1.1), cm)
        mb.box_base((0, -1.35, 1.05), (5.8, 0.5, 0.05), 'wood_light')
        mb.box((0, -1.75, 2.55), (6.06, 1.3, 0.05), cm, rot_z=0.0)
        mb.box((0, -1.25, 2.38), (5.9, 0.04, 0.3), 'matte:#151517')
        for sx in (-2.8, 2.8):
            mb.tube((sx, -2.38, 0.0), (sx, -2.38, 2.55), 0.03, 'metal_dark', segs=6)
        mb.box((0, 0, 2.4), (5.6, 2.0, 0.03), 'emit:#fff1d6:5')
        # shelves of skates inside
        for k, sx in enumerate((-2.2, -0.8, 0.8, 2.2)):
            mb.box_base((sx, 0.9, 0.15), (1.2, 0.4, 2.2), 'wood')
            for rr in range(4):
                for cc in range(3):
                    mcol = ['plastic:#ff3d9a', 'plastic:#3de0ff', 'plastic:#f2f2ee', 'plastic:#ffb020'][(rr + cc + k) % 4]
                    mb.box_base((sx - 0.38 + cc * 0.38, 0.8, 0.45 + rr * 0.48), (0.12, 0.28, 0.16), mcol)
                    mb.box_base((sx - 0.32 + cc * 0.38, 0.8, 0.45 + rr * 0.48), (0.12, 0.28, 0.16), mcol)
    # the truss arch over the middle of the rink with a mirror ball and coloured heads
    for sy in (-1, 1):
        mb.box_base((cx, cy + sy * 10.5, 0.06), (1.0, 1.0, 0.12), 'steel')
        mb.truss((cx, cy + sy * 10.5, 0.18), (cx, cy + sy * 10.5, 7.0), 0.45, 'metal')
    mb.truss((cx, cy - 10.75, 7.0), (cx, cy + 10.75, 7.0), 0.45, 'metal')
    mb.box((cx, cy, 8.15), (0.16, 11.5, 1.7), 'matte:#121214')
    for sy in (-3.5, 3.5):
        mb.tube((cx, cy + sy, 7.2), (cx, cy + sy, 7.3), 0.04, 'metal_dark', segs=4)
    mb.tube((cx, cy, 6.8), (cx, cy, 5.75), 0.01, 'metal_dark', segs=4)
    mb.sphere((cx, cy, 5.35), 0.42, 'domes_sport.mirror', segs=20, rings=12, smooth=False)
    heads = [('#ff3d9a', -7.5), ('#3de0ff', -4.5), ('#a177ff', -1.5), ('#ffb020', 1.5), ('#7dff6a', 4.5), ('#ff3d9a', 7.5)]
    for c, sy in heads:
        for sx in (-0.35, 0.35):
            mb.cyl((cx + sx, cy + sy, 6.35), 0.14, 0.4, 'metal_dark', segs=10)
            mb.cyl((cx + sx, cy + sy, 6.33), 0.12, 0.02, f'emit:{c}:14', segs=10)
    mb.build(col)
    for rot in (PI / 2, -PI / 2):
        fx = cx + (0.1 if rot > 0 else -0.1)
        ctx.text('Roller Rink', (fx, cy, 7.75), 1.05, 'neon:#ff4fb0:14', rot_z=rot, col=COL, font_name='bold', extrude=0.03)
    ctx.text('ÎNCHIRIERE ROLE', (kx - 1.29, ky, 2.3), 0.22, 'emit:#ffe3a8:7', rot_z=kyaw, col=COL, extrude=0.01)
    for c, sy, tgt in (((1.0, 0.25, 0.65), -5.0, -7.0), ((0.25, 0.85, 1.0), 5.0, 7.0), ((0.65, 0.4, 1.0), 0.0, 0.0)):
        ctx.spot('ds_rink', (cx, cy + sy, 6.6), (cx + tgt, cy + sy * 0.3, 0.0), 16000, color=c, angle_deg=55, blend=0.4, col=COL)
    ctx.spot('ds_rink_ball', (cx + 8.0, cy, 0.4), (cx, cy, 5.35), 1500, color=(1.0, 1.0, 1.0), angle_deg=4, col=COL)
    p = local_to_world(kx, ky, kyaw, 0, -0.2)
    ctx.point_light('ds_rink_hire', (p[0], p[1], 3.2), 1500, color=(1.0, 0.82, 0.6), radius=0.4, col=COL)
    ctx.block_rect(cx - 18.0, cy - 11.5, cx + 18.0, cy + 11.5)
    ctx.block_box(kx, ky, 2.6, 6.2, 0.0)
    ctx.block_box(dx, dy, 3.2, 4.2, 0.0)
    rnd = ctx.rng('roller')
    # skaters going round anticlockwise on the track between the two painted ovals
    for i in range(38):
        t = (i + rnd.random() * 0.6) / 38
        Lr, Wr = 21.0 + rnd.random() * 5.0, 9.0 + rnd.random() * 4.0
        pts = _stadium(cx, cy, Lr, Wr, 16)
        f = t * len(pts)
        j = int(f) % len(pts)
        a, b = pts[j], pts[(j + 1) % len(pts)]
        u = f - int(f)
        px, py = a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u
        yaw = yaw_towards(a[0], a[1], b[0], b[1])
        ctx.add_person('dance' if rnd.random() < 0.3 else 'walk', px, py, yaw, 0.12)
    for i in range(4):
        ctx.add_person('walk', cx + (rnd.random() - 0.5) * 8, cy + (rnd.random() - 0.5) * 3, rnd.random() * 2 * PI, 0.12)
    for i in range(12):
        a = rnd.random() * 2 * PI
        p = (cx + 17.6 * math.cos(a), cy + 10.3 * math.sin(a))
        if abs(p[0] - (cx - 19.5)) < 3 or p[0] > cx + 15:
            continue
        ctx.add_person('stand', p[0], p[1], yaw_towards(p[0], p[1], cx, cy), 0.06)
    for bx in (-8.0, 8.0):
        ctx.add_person('sit', cx + bx + 0.5, cy + 10.4, PI, 0.53)
    p = local_to_world(dx, dy, PI / 2, 0.0, -0.1)
    ctx.add_person('performer', p[0], p[1], PI / 2, 0.4)
    for sx in (-1.2, 1.2):
        p = local_to_world(kx, ky, kyaw, sx, -0.4)
        ctx.add_person('staff', p[0], p[1], kyaw, 0.15)
    p = local_to_world(kx, ky, kyaw, 0.6, -2.3)
    ctx.queue(p[0], p[1], kyaw + PI, 5, seed='skates')


# ----------------------------------------------------------------------------------------------------------------------
# the west VIP zone
# ----------------------------------------------------------------------------------------------------------------------
def _hedge(mb, a, b, rnd, h=1.95):
    L = math.dist(a, b)
    if L < 0.5:
        return
    cxy = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    rot = math.atan2(b[1] - a[1], b[0] - a[0])
    with mb.at(cxy[0], cxy[1], 0, rot_z=rot):
        mb.box_base((0, 0, 0), (L, 1.0, 0.45), 'wood_dark')
        mb.box_base((0, 0, 0.45), (L - 0.1, 0.86, h - 0.6), 'foliage_dark')
        n = max(1, int(L / 1.1))
        for i in range(n):
            x = -L / 2 + (i + 0.5) * L / n
            mb.sphere((x, (rnd.random() - 0.5) * 0.2, h - 0.2), 0.52, 'foliage_dark', segs=8, rings=5, scale=(1.1, 0.9, 0.6))


def _cabana(mb, x, y, rot, people, ctx, rnd):
    with mb.at(x, y, 0, rot_z=rot):
        mb.box_base((0, 0, 0), (4.4, 4.4, 0.22), 'deck')
        for sx in (-2.05, 2.05):
            for sy in (-2.05, 2.05):
                mb.box_base((sx, sy, 0.22), (0.14, 0.14, 2.5), 'wood_light')
        for sy in (-2.05, 2.05):
            mb.box_base((0, sy, 2.72), (4.4, 0.12, 0.16), 'wood_light')
        # a pitched canvas roof
        mb.add([(-2.35, -2.35, 2.8), (2.35, -2.35, 2.8), (2.35, 0, 3.6), (-2.35, 0, 3.6)], [(0, 1, 2, 3)], 'stripes:#f4efe6:#1f3f5a:0.3:0')
        mb.add([(2.35, 2.35, 2.8), (-2.35, 2.35, 2.8), (-2.35, 0, 3.6), (2.35, 0, 3.6)], [(0, 1, 2, 3)], 'stripes:#f4efe6:#1f3f5a:0.3:0')
        for sx in (-1, 1):
            mb.add([(sx * 2.35, -2.35, 2.8), (sx * 2.35, 2.35, 2.8), (sx * 2.35, 0, 3.6)], [(0, 1, 2) if sx > 0 else (2, 1, 0)], 'canvas')
        # curtains: closed on the back and sides, tied back at the front
        mb.box_base((0, 2.0, 0.22), (4.0, 0.05, 2.5), 'fabric:#f1ece0')
        for sx in (-1, 1):
            mb.box_base((sx * 2.0, 0.4, 0.22), (0.05, 3.2, 2.5), 'fabric:#f1ece0')
            mb.cyl((sx * 1.9, -2.0, 0.22), 0.16, 2.5, 'fabric:#f1ece0', segs=8, r_top=0.1)
            mb.torus((sx * 1.9, -2.0, 1.2), 0.17, 0.02, 'metalc:#b8902f', segs=12, rsegs=4)
        # an L of cushions on a low platform, a table and a lantern
        mb.box_base((0, 1.2, 0.22), (3.6, 1.2, 0.3), 'wood_dark')
        mb.box_base((0, 1.2, 0.52), (3.5, 1.1, 0.16), 'fabric:#e9e2d2')
        for i in range(4):
            mb.box((-1.3 + i * 0.86, 1.7, 0.85), (0.6, 0.16, 0.5), 'fabric:#c2763a' if i % 2 else 'fabric:#2f5d6a', rot_z=0.1 * (i - 1.5))
        _low_table(mb, 0, -0.3, 0.22, 0.0, w=1.4, d=0.8)
        mb.tube((0, 0, 3.4), (0, 0, 2.3), 0.006, 'rubber', segs=4)
        mb.sphere((0, 0, 2.15), 0.22, 'fabric:#f2b766', segs=10, rings=7, scale=(1, 1, 1.2))
        mb.sphere((0, 0, 2.15), 0.07, 'bulb_warm', segs=6, rings=4)
    for i in range(people):
        p = local_to_world(x, y, rot, -1.1 + i * 1.1, 1.15)
        ctx.add_person('sit', p[0], p[1], rot + (rnd.random() - 0.5) * 0.5, 0.68)


def _daybed(mb, x, y, rot):
    with mb.at(x, y, 0, rot_z=rot):
        mb.box_base((0, 0, 0), (2.4, 2.4, 0.32), 'wood_dark')
        mb.box_base((0, 0, 0.32), (2.2, 2.2, 0.2), 'fabric:#f3efe6')
        for i in range(3):
            mb.box((-0.7 + i * 0.7, 0.9, 0.72), (0.55, 0.18, 0.42), 'fabric:#2f5d6a' if i == 1 else 'fabric:#e0b93a', rot_z=0.1 * (i - 1))
        for sx in (-1.12, 1.12):
            for sy in (-1.12, 1.12):
                mb.box_base((sx, sy, 0.32), (0.08, 0.08, 2.0), 'wood_dark')
        for sy in (-1.12, 1.12):
            mb.box_base((0, sy, 2.3), (2.32, 0.08, 0.08), 'wood_dark')
        for sx in (-1.12, 1.12):
            mb.box_base((sx, 0, 2.3), (0.08, 2.32, 0.08), 'wood_dark')
        mb.box_base((0, 0, 2.38), (2.3, 2.3, 0.02), 'fabric:#f6f2ea')
        for sx in (-1.12, 1.12):
            for sy in (-1.12, 1.12):
                mb.cyl((sx, sy, 0.32), 0.13, 2.0, 'fabric:#f6f2ea', segs=8, r_top=0.06)


def _vip(ctx, col):
    X0, Y0, X1, Y1 = VIP
    rnd = ctx.rng('vip')
    hd = ctx.builder('vip_hedges')
    fl = ctx.builder('vip_floors')
    fu = ctx.builder('vip_furniture')
    st = ctx.builder('vip_structures')
    li = ctx.builder('vip_lights')
    pl = ctx.builder('vip_plants')

    hx0, hx1, hy0, hy1 = X0 + 0.6, X1 - 0.6, Y0 + 0.6, Y1 - 0.6
    # hedge screens; gaps for the sanitary block (west), Bar VIP (east) and the entrance arch (east)
    _hedge(hd, (hx0, hy1), (hx1, hy1), rnd)
    _hedge(hd, (hx0, hy0), (hx1, hy0), rnd)
    _hedge(hd, (hx0, hy0 + 0.5), (hx0, -42.0), rnd)
    _hedge(hd, (hx0, -18.0), (hx0, hy1 - 0.5), rnd)
    _hedge(hd, (hx1, hy0 + 0.5), (hx1, -36.5), rnd)
    _hedge(hd, (hx1, -13.5), (hx1, 1.0), rnd)
    _hedge(hd, (hx1, 7.0), (hx1, hy1 - 0.5), rnd)
    _stanchion_line(fu, (hx1, -36.0), (hx1, -14.0), step=2.2)

    # the entrance arch on the east side, looking east (local front -Y = world +X)
    ax, ay, ayaw = hx1, 4.0, PI / 2
    with st.at(ax, ay, 0, rot_z=ayaw):
        for sx in (-1, 1):
            st.box_base((sx * 2.75, 0, 0), (0.9, 1.1, 0.5), 'wood_dark')
            st.box_base((sx * 2.75, 0, 0.5), (0.8, 1.0, 3.6), 'foliage_dark')
            for k in range(5):
                st.sphere((sx * 2.75 + (rnd.random() - 0.5) * 0.3, -0.45, 0.9 + k * 0.7), 0.3, 'foliage', segs=8, rings=5)
        st.box_base((0, 0, 4.1), (6.4, 1.0, 1.1), 'foliage_dark')
        st.box_base((0, -0.52, 4.25), (4.4, 0.06, 0.8), 'paint:#0f0f10')
        st.box_base((0, -0.56, 4.18), (4.5, 0.02, 0.04), 'metalc:#c9a24a')
        st.box_base((0, -0.56, 5.03), (4.5, 0.02, 0.04), 'metalc:#c9a24a')
        # red carpet, rope lines and a host podium
        st.box_base((0, -4.0, 0.0), (2.4, 8.0, 0.06), 'fabric:#6e0f1c')
        _stanchion_line(st, (-1.6, -1.2), (-1.6, -8.0))
        _stanchion_line(st, (1.6, -1.2), (1.6, -8.0))
        st.box_base((-2.6, -1.8, 0), (0.8, 0.5, 1.1), 'wood_dark')
        st.box_base((-2.6, -1.8, 1.1), (0.9, 0.6, 0.04), 'metalc:#c9a24a')
        st.box_base((-2.6, -2.06, 0.5), (0.5, 0.02, 0.3), 'emit:#ffcf8a:5')
    for sx in (-3.7, 3.7):
        p = local_to_world(ax, ay, ayaw, sx, -1.4)
        _palm(pl, p[0], p[1], 0.0, 2.6 + rnd.random() * 0.6, rnd)
    p = local_to_world(ax, ay, ayaw, 0, -0.58)
    ctx.text('Zona VIP', (p[0], p[1], 4.4), 0.55, 'metalc:#e8c36a', rot_z=ayaw, col=COL, font_name='bold', extrude=0.03)
    for sx in (-3.0, 3.0):
        q = local_to_world(ax, ay, ayaw, sx, -7.0)
        t = local_to_world(ax, ay, ayaw, 0, -0.6)
        ctx.spot('ds_vip_arch', (q[0], q[1], 0.5), (t[0], t[1], 4.6), 3500, color=(1.0, 0.85, 0.6), angle_deg=24, col=COL)

    # timber decking: the spine walk, the entry walk, the bar deck, the lounge terrace
    sx0 = -208.0
    fl.box_base((sx0, -36.0, 0.05), (3.2, 116.0, 0.1), 'deck')
    fl.box_base(((hx1 + sx0) / 2 - 0.4, ay, 0.05), (hx1 - sx0 - 0.8, 3.2, 0.1), 'deck')
    fl.box_base(((hx1 + sx0) / 2 - 0.4, ay, 0.15), (hx1 - sx0 - 1.0, 1.6, 0.012), 'fabric:#6e0f1c')
    fl.box_base((-196.5, 17.0, 0.05), (11.0, 9.0, 0.12), 'deck')
    fl.box_base((-197.5, -34.0, 0.05), (13.0, 50.0, 0.15), 'deck')
    # gravel paths to the cabanas and daybeds
    fl.box_base((-217.0, -64.0, 0.05), (14.0, 34.0, 0.03), 'gravel')

    # ---- the reflecting basin with its underwater glow ----
    bx0, bx1, by0, by1 = -222.0, -216.0, 0.0, 16.0
    fl.box_base(((bx0 + bx1) / 2, (by0 + by1) / 2, 0.05), (bx1 - bx0, by1 - by0, 0.06), 'domes_sport.pool')
    for (cxy, sz) in ((((bx0 + bx1) / 2, by0), (bx1 - bx0 + 0.7, 0.35)), (((bx0 + bx1) / 2, by1), (bx1 - bx0 + 0.7, 0.35)),
                      ((bx0, (by0 + by1) / 2), (0.35, by1 - by0)), ((bx1, (by0 + by1) / 2), (0.35, by1 - by0))):
        fl.box_base((cxy[0], cxy[1], 0.0), (sz[0], sz[1], 0.5), 'concrete')
    fl.box_base(((bx0 + bx1) / 2, (by0 + by1) / 2, 0.36), (bx1 - bx0 - 0.3, by1 - by0 - 0.3, 0.005), 'glass')
    for k in range(4):
        yy = by0 + 2.0 + k * 4.0
        fl.sphere(((bx0 + bx1) / 2, yy, 0.38), 0.25, 'foliage', segs=8, rings=4, scale=(1, 1, 0.25))
        fl.cyl(((bx0 + bx1) / 2 + 1.2, yy + 1.5, 0.12), 0.06, 0.2, 'emit:#bff6ff:8', segs=8)

    # ---- the cocktail counter, facing south, by the north hedge ----
    cxc, cyc = -196.5, 18.0
    with st.at(cxc, cyc, 0.17, rot_z=0.0):
        st.box_base((0, 0, 0), (7.0, 0.7, 1.05), 'wood_dark')
        st.box_base((0, -0.05, 1.05), (7.3, 0.85, 0.06), 'matte:#ece7dd')
        st.box((0, -0.37, 0.1), (6.9, 0.03, 0.04), 'neon:#ffb46b:12')
        for i in range(7):
            st.box_base((-3.0 + i * 1.0, -0.36, 0.15), (0.06, 0.02, 0.8), 'metalc:#b8902f')
        st.box_base((0, 1.75, 0), (7.0, 0.45, 0.95), 'wood_dark')
        st.box_base((0, 1.95, 0.95), (7.0, 0.12, 1.9), 'emit:#ffcf8a:4')
        for zz in (1.3, 1.8, 2.3):
            st.box_base((0, 1.8, zz), (7.0, 0.35, 0.03), 'glass')
            for i in range(26):
                c = 'glass_dark' if i % 3 else ('metalc:#b8902f' if i % 2 else 'glass')
                st.cyl((-3.2 + i * 0.255, 1.8, zz + 0.03), 0.035, 0.26 + 0.05 * (i % 2), c, segs=6)
        # a pergola over the bar with pendants
        for sx in (-3.9, 3.9):
            for sy in (-1.4, 2.3):
                st.box_base((sx, sy, 0), (0.16, 0.16, 3.1), 'wood_dark')
        for sy in (-1.4, 2.3):
            st.box_base((0, sy, 3.1), (8.1, 0.16, 0.2), 'wood_dark')
        for i in range(9):
            st.box_base((-3.9 + i * 0.975, 0.45, 3.3), (0.1, 4.0, 0.12), 'wood_dark')
        for i in range(5):
            _pendant(st, -2.8 + i * 1.4, -0.05, 3.3, 2.2)
        st.box_base((0, 2.3, 3.3), (4.6, 0.12, 0.6), 'paint:#141416')
        for i in range(6):
            _stool(st, -2.75 + i * 1.1, -1.0, 0.0)
    ctx.text('COCKTAIL BAR', (cxc, cyc + 2.23, 0.17 + 3.42), 0.36, 'neon:#ffd9a0:12', rot_z=0.0, col=COL, extrude=0.02)
    # high tables in front of the bar
    for (tx, ty) in ((-200.0, 11.0), (-196.0, 10.5), (-192.0, 11.5)):
        fu.cyl((tx, ty, 0.15), 0.3, 0.03, 'metal_dark', segs=12)
        fu.tube((tx, ty, 0.15), (tx, ty, 1.1), 0.04, 'steel', segs=6)
        fu.cyl((tx, ty, 1.1), 0.4, 0.04, 'matte:#ece7dd', segs=16)

    # ---- the long lounge under a pergola with string lights ----
    deck_z = 0.2
    groups = [-14.0, -22.0, -30.0, -38.0, -46.0, -54.0]
    seats = []
    for gy in groups:
        for (sx, rot) in ((-199.9, PI / 2), (-195.1, -PI / 2)):
            fab = ['fabric:#e6dfcf', 'fabric:#d9cbb0', 'fabric:#2f4e5a'][int(rnd.random() * 3)]
            _sofa(fu, sx, gy, deck_z, rot, w=2.4, fab=fab)
            seats.append((sx, gy, rot))
        _low_table(fu, -197.5, gy, deck_z, PI / 2, w=1.4, d=0.8)
        for k in (-1, 1):
            fu.box_base((-197.5, gy + k * 2.3, deck_z), (0.5, 0.5, 0.42), 'fabric:#c2763a', rot_z=0.4)
        if gy != -54.0:
            _heater(fu, -197.5, gy - 4.0, deck_z)
    for sx in (-203.6, -191.4):
        for k in range(9):
            py = -9.5 - k * 6.125
            st.box_base((sx, py, deck_z), (0.18, 0.18, 3.2), 'wood_dark')
        st.box_base((sx, -34.0, deck_z + 3.2), (0.2, 49.5, 0.24), 'wood_dark')
    for k in range(9):
        py = -9.5 - k * 6.125
        st.box_base((-197.5, py, deck_z + 3.44), (12.4, 0.14, 0.18), 'wood_dark')
        if k < 8:
            _string_lights(li, (-203.5, py, deck_z + 3.3), (-191.5, py - 6.1, deck_z + 3.3), sag=0.5, spacing=0.8)
            _string_lights(li, (-191.5, py, deck_z + 3.3), (-203.5, py - 6.1, deck_z + 3.3), sag=0.5, spacing=0.8)
    for py in (-9.0, -59.0):
        for sx in (-202.0, -193.0):
            pl.box_base((sx, py, deck_z), (2.6, 0.7, 0.6), 'wood_dark')
            for k in range(4):
                pl.sphere((sx - 0.9 + k * 0.6, py, deck_z + 0.85), 0.36, 'foliage', segs=8, rings=5)

    # ---- cabanas along the west hedge, daybeds in front of them ----
    for k, cy in enumerate((-50.0, -59.0, -68.0, -77.0)):
        _cabana(st, -226.4, cy, PI / 2, 2 + (k % 2), ctx, rnd)
    for k, cy in enumerate((-49.5, -57.5, -65.5, -73.5, -81.5)):
        _daybed(fu, -216.5, cy, PI / 2)
        for j in range(1 + (k % 2)):
            p = local_to_world(-216.5, cy, PI / 2, -0.5 + j * 1.0, 0.2)
            ctx.add_person('sit', p[0], p[1], PI / 2 + PI + (rnd.random() - 0.5) * 0.6, 0.52)
    # a fire-pit lounge north of the cabanas
    fpx, fpy = -217.0, -12.0
    fu.cyl((fpx, fpy, 0.05), 0.9, 0.4, 'concrete', segs=20)
    fu.cyl((fpx, fpy, 0.45), 0.7, 0.02, 'emit:#ff6a1a:6', segs=20)
    for i in range(6):
        a = 2 * PI * i / 6
        fu.sphere((fpx + 0.35 * math.cos(a), fpy + 0.35 * math.sin(a), 0.5), 0.12, 'emit:#ff8a2a:10', segs=6, rings=4)
    for i in range(5):
        a = 2 * PI * i / 5 + 0.3
        px, py = fpx + 3.0 * math.cos(a), fpy + 3.0 * math.sin(a)
        r = yaw_towards(px, py, fpx, fpy)
        _sofa(fu, px, py, 0.05, r, w=1.9, fab='fabric:#d9cbb0')
        seats.append((px, py, r))

    # ---- the restroom trailer in the north-west corner ----
    tx, ty = -225.5, 20.4
    with st.at(tx, ty, 0, rot_z=0.0):
        st.box_base((0, 0, 0.62), (6.2, 2.4, 2.45), 'paint:#f1f1ee')
        st.box_base((0, 0, 3.07), (6.3, 2.5, 0.1), 'paint:#c9c9c4')
        st.box_base((0, 0, 0.45), (6.0, 2.2, 0.17), 'metal_dark')
        for sx in (-0.9, 0.9):
            st.tube((sx, -1.15, 0.38), (sx, 1.15, 0.38), 0.36, 'rubber', segs=14, caps=True)
        st.tube((3.1, 0, 0.5), (4.3, 0, 0.3), 0.05, 'metal_dark', segs=6)
        for i, sx in enumerate((-2.0, 0.0, 2.0)):
            st.box_base((sx, -1.21, 0.75), (0.85, 0.03, 2.0), 'paint:#3a3d42')
            st.box_base((sx + 0.3, -1.24, 1.7), (0.05, 0.03, 0.12), 'metal')
            st.box_base((sx, -1.23, 2.78), (0.5, 0.02, 0.18), 'emit:#e8f4ff:6')
            st.box_base((sx, -1.65, 0.0), (1.1, 0.9, 0.62), 'metal_dark')
            st.box_base((sx, -1.65 - 0.45 + 0.15, 0.0), (1.1, 0.3, 0.32), 'metal_dark')
        for sx in (-2.6, 2.6):
            st.tube((sx, -2.1, 0.62), (sx, -2.1, 1.6), 0.025, 'steel', segs=6)
        st.tube((-2.6, -2.1, 1.6), (2.6, -2.1, 1.6), 0.025, 'steel', segs=6)
        st.box_base((0, -1.24, 3.17 - 0.45), (1.0, 0.03, 0.01), 'metal')
    ctx.text('WC', (tx + 2.95, ty - 1.24, 2.25), 0.35, 'emit:#e8f4ff:6', rot_z=0.0, col=COL, extrude=0.01)
    ctx.block_box(tx, ty, 6.4, 4.2, 0.0)

    # ---- the viewing terrace on scaffold, facing the Beach, Please! Stage ----
    vx, vy = -198.0, -87.0
    stage = (-130.0, -145.0)
    vyaw = yaw_towards(vx, vy, stage[0], stage[1])
    tw, td, th = 14.0, 9.0, 3.0
    with st.at(vx, vy, 0, rot_z=vyaw):
        xs = [-tw / 2 + i * 2.0 for i in range(8)]
        ys = [-td / 2 + j * 1.8 for j in range(6)]
        for x in xs:
            for y in ys:
                st.box_base((x, y, 0), (0.22, 0.22, 0.04), 'steel')
                st.tube((x, y, 0.04), (x, y, th + 1.1 if y in (ys[0], ys[-1]) or x in (xs[0], xs[-1]) else th), 0.024, 'steel', segs=6)
        for zz in (0.25, 1.6, th - 0.12):
            for y in ys:
                st.tube((xs[0], y, zz), (xs[-1], y, zz), 0.024, 'steel', segs=6)
            for x in xs:
                st.tube((x, ys[0], zz), (x, ys[-1], zz), 0.024, 'steel', segs=6)
        for i in range(len(xs) - 1):
            if i % 2 == 0:
                for y in (ys[0], ys[-1]):
                    st.tube((xs[i], y, 0.25), (xs[i + 1], y, th - 0.12), 0.02, 'steel', segs=4)
        for j in range(len(ys) - 1):
            for x in (xs[0], xs[-1]):
                st.tube((x, ys[j], 0.25), (x, ys[j + 1], th - 0.12), 0.02, 'steel', segs=4)
        st.box_base((0, 0, th - 0.1), (tw + 0.3, td + 0.3, 0.15), 'deck')
        # glass balustrade at the front, rails on the sides and back
        st.box_base((0, -td / 2 - 0.1, th + 0.05), (tw, 0.03, 1.0), 'glass')
        st.tube((-tw / 2, -td / 2 - 0.1, th + 1.08), (tw / 2, -td / 2 - 0.1, th + 1.08), 0.035, 'wood_light', segs=6)
        for sx in (-1, 1):
            st.tube((sx * tw / 2, -td / 2, th + 1.1), (sx * tw / 2, td / 2, th + 1.1), 0.025, 'steel', segs=6)
            st.tube((sx * tw / 2, -td / 2, th + 0.55), (sx * tw / 2, td / 2, th + 0.55), 0.02, 'steel', segs=6)
            st.box_base((sx * tw / 2, 0, th + 0.05), (0.03, td, 0.15), 'wood')
        st.tube((-tw / 2, td / 2, th + 1.1), (tw / 2 - 2.4, td / 2, th + 1.1), 0.025, 'steel', segs=6)
        st.tube((-tw / 2, td / 2, th + 0.55), (tw / 2 - 2.4, td / 2, th + 0.55), 0.02, 'steel', segs=6)
        st.box_base((0, -td / 2 - 0.12, th - 0.75), (tw, 0.03, 0.6), 'fabric:#141416')
        # the stair at the back, going up towards +x
        nst = 15
        for i in range(nst):
            xpos = (tw / 2 - 2.4) - (nst - i) * 0.3 + 0.15
            st.box_base((xpos, td / 2 + 0.8, (i + 1) * th / (nst + 1) - 0.04), (0.32, 1.4, 0.06), 'deck')
        x_lo, x_hi = (tw / 2 - 2.4) - nst * 0.3, tw / 2 - 2.4
        for yy in (td / 2 + 0.1, td / 2 + 1.5):
            st.tube((x_lo, yy, 0.0), (x_hi, yy, th), 0.04, 'steel', segs=6)
            st.tube((x_lo, yy, 1.0), (x_hi, yy, th + 1.0), 0.025, 'steel', segs=6)
            st.tube((x_lo, yy, 0.0), (x_lo, yy, 1.0), 0.025, 'steel', segs=6)
        # furniture up top: high tables, a lounge sofa, two heaters, string lights
        for i in range(4):
            px = -5.0 + i * 3.4
            st.cyl((px, -1.0, th + 0.05), 0.25, 0.03, 'metal_dark', segs=10)
            st.tube((px, -1.0, th + 0.05), (px, -1.0, th + 1.1), 0.035, 'steel', segs=6)
            st.cyl((px, -1.0, th + 1.1), 0.38, 0.04, 'matte:#ece7dd', segs=14)
        _sofa(st, -3.5, 3.4, th + 0.05, PI, w=2.6)
        _sofa(st, 1.0, 3.4, th + 0.05, PI, w=2.6)
        _heater(st, -6.2, 2.6, th + 0.05)
        _heater(st, 6.2, -2.0, th + 0.05)
        for sx in (-1, 1):
            st.tube((sx * tw / 2, -td / 2, th + 1.1), (sx * tw / 2, -td / 2, th + 3.4), 0.03, 'steel', segs=6)
            st.tube((sx * tw / 2, td / 2, th + 1.1), (sx * tw / 2, td / 2, th + 3.4), 0.03, 'steel', segs=6)
        _string_lights(li, (-tw / 2, -td / 2, th + 3.4), (tw / 2, -td / 2, th + 3.4), sag=0.7, spacing=0.8)
        _string_lights(li, (-tw / 2, td / 2, th + 3.4), (tw / 2, td / 2, th + 3.4), sag=0.7, spacing=0.8)
        _string_lights(li, (-tw / 2, -td / 2, th + 3.4), (-tw / 2, td / 2, th + 3.4), sag=0.5, spacing=0.8)
        _string_lights(li, (tw / 2, -td / 2, th + 3.4), (tw / 2, td / 2, th + 3.4), sag=0.5, spacing=0.8)
        st.box_base((-5.0, td / 2 + 0.06, 0.5), (3.6, 0.03, 1.6), 'matte:#141416')
    ctx.block_box(vx, vy, tw + 0.4, td + 3.4, vyaw)

    # ---- palms along the spine, planters, heaters, bollards, string lights over the spine ----
    for k, py in enumerate([18.0, 12.0, -3.0, -11.0, -19.0, -27.0, -35.0, -43.0, -51.0, -59.0, -67.0, -75.0, -82.0]):
        for sx in (-211.0, -205.0):
            if sx == -205.0 and (-62.0 < py < -6.0):
                continue
            if (k + (sx > -208)) % 2 == 0:
                _palm(pl, sx, py, 0.0, 2.3 + rnd.random() * 1.2, rnd)
            else:
                pl.box_base((sx, py, 0.0), (1.0, 1.0, 0.6), 'wood_dark')
                pl.sphere((sx, py, 0.95), 0.55, 'foliage', segs=10, rings=6, scale=(1, 1, 0.8))
    for py in range(18, -95, -6):
        for sx in (-210.0, -206.0):
            _bollard(li, sx, float(py), 0.0)
    poles = []
    for py in (20.0, 8.0, -4.0, -16.0, -28.0, -40.0, -52.0, -64.0, -76.0):
        for sx in (-211.6, -204.4):
            li.cyl((sx, py, 0.0), 0.18, 0.1, 'concrete', segs=8)
            li.tube((sx, py, 0.1), (sx, py, 4.2), 0.06, 'wood_dark', segs=8)
            poles.append((sx, py))
    for i in range(0, len(poles) - 2, 2):
        a, b, c, d = poles[i], poles[i + 1], poles[i + 2], poles[i + 3]
        _string_lights(li, (a[0], a[1], 4.15), (d[0], d[1], 4.15), sag=0.6, spacing=0.85)
        _string_lights(li, (b[0], b[1], 4.15), (c[0], c[1], 4.15), sag=0.6, spacing=0.85)
    for k, (ux, uy) in enumerate(((-200.0, -66.5), (-191.5, -65.5), (-193.5, -73.0), (-226.0, -90.0), (-218.5, -92.5), (-226.0, -8.0))):
        fu.cyl((ux, uy, 0.0), 0.35, 0.06, 'metal_dark', segs=12)
        fu.tube((ux, uy, 0.06), (ux, uy, 2.5), 0.025, 'wood_light', segs=6)
        fu.cyl((ux, uy, 2.05), 1.5, 0.5, 'canvas' if k % 2 else 'stripes:#f4efe6:#1f3f5a:0.3:0', segs=8, r_top=0.04, smooth=False)
        fu.tube((ux, uy, 0.06), (ux, uy, 0.72), 0.04, 'metal_dark', segs=6)
        fu.cyl((ux, uy, 0.72), 0.5, 0.04, 'matte:#ece7dd', segs=16)
        for j in range(4):
            a = PI / 4 + j * PI / 2
            qx, qy = ux + 0.85 * math.cos(a), uy + 0.85 * math.sin(a)
            r = yaw_towards(qx, qy, ux, uy)
            with fu.at(qx, qy, 0.0, rot_z=r):
                for sx in (-0.2, 0.2):
                    for sy in (-0.2, 0.2):
                        fu.tube((sx, sy, 0.0), (sx, sy, 0.43), 0.015, 'metal_dark', segs=4)
                fu.box_base((0, 0, 0.43), (0.46, 0.46, 0.04), 'wood_light')
                fu.box_base((0, 0.22, 0.47), (0.46, 0.03, 0.4), 'wood_light')
            if (j + k) % 3 != 2:
                ctx.add_person('sit', qx, qy, r, 0.45)
    for (hx, hy) in ((-212.0, 5.0), (-213.0, -30.0), (-221.0, -86.0), (-205.0, -70.0)):
        _heater(fu, hx, hy, 0.0)

    for b in (hd, fl, fu, st, li, pl):
        b.build(col)

    # ---- light: warm pools over the lounge, the bar, the terrace, the cabanas ----
    for py in (-16.0, -34.0, -52.0):
        ctx.point_light('ds_vip_lounge', (-197.5, py, 3.0), 4500, color=(1.0, 0.68, 0.4), radius=0.6, col=COL)
    ctx.point_light('ds_vip_bar', (cxc, cyc - 1.0, 3.0), 3000, color=(1.0, 0.7, 0.42), radius=0.5, col=COL)
    ctx.point_light('ds_vip_terrace', (vx, vy, th + 3.0), 4000, color=(1.0, 0.7, 0.45), radius=0.6, col=COL)
    ctx.point_light('ds_vip_cabanas', (-221.0, -64.0, 3.5), 4000, color=(1.0, 0.66, 0.4), radius=0.6, col=COL)
    ctx.point_light('ds_vip_spine', (-208.0, 4.0, 3.6), 3000, color=(1.0, 0.7, 0.42), radius=0.6, col=COL)
    ctx.point_light('ds_vip_fire', (fpx, fpy, 1.0), 800, color=(1.0, 0.45, 0.15), radius=0.3, col=COL)

    # ---- people ----
    for (px, py, rot) in seats:
        for lx in (-0.55, 0.55):
            if rnd.random() < 0.75:
                q = local_to_world(px, py, rot, lx, -0.05)
                z = (deck_z if abs(px + 197.5) < 7 and -60 < py < -8 else 0.05) + 0.42
                ctx.add_person('sit', q[0], q[1], rot + (rnd.random() - 0.5) * 0.4, z)
    for i in range(6):
        p = local_to_world(cxc, cyc, 0.0, -2.75 + i * 1.1, -1.0)
        if i % 2 == 0:
            ctx.add_person('sit', p[0], p[1], PI, 0.17 + 0.75)
        else:
            ctx.add_person('queue', p[0], p[1] - 0.3, PI, 0.17)
    for sx in (-1.8, 1.8):
        ctx.add_person('bartender', cxc + sx, cyc + 0.8, 0.0, 0.17)
    for (tx2, ty2) in ((-200.0, 11.0), (-196.0, 10.5), (-192.0, 11.5)):
        for k in range(3):
            a = 2 * PI * k / 3 + rnd.random()
            qx, qy = tx2 + 0.75 * math.cos(a), ty2 + 0.75 * math.sin(a)
            ctx.add_person('stand', qx, qy, yaw_towards(qx, qy, tx2, ty2), 0.0)
    # the terrace crowd looking at the stage
    fx, fy = local_to_world(vx, vy, vyaw, 0.0, -td / 2 + 0.5)
    ctx.crowd_area(fx, fy, vyaw, tw - 1.5, 3.2, 22, seed='vipterrace', z=th + 0.05, mix={'cheer': 0.5, 'stand': 0.5}, ignore_blocks=True)
    for i in range(4):
        p = local_to_world(vx, vy, vyaw, -5.0 + i * 3.4, -1.0)
        for k in range(2):
            ctx.add_person('stand', p[0] + (k - 0.5) * 0.8, p[1] + 0.4, vyaw + PI * k, th + 0.05)
    for lx in (-3.5, 1.0):
        for k in (-0.6, 0.6):
            p = local_to_world(vx, vy, vyaw, lx + k, 3.4 - 0.05)
            ctx.add_person('sit', p[0], p[1], vyaw + PI, th + 0.05 + 0.42)
    # groups standing on the lawn and by the basin, waiters, security at the arch, guests arriving
    for (gx, gy, n) in ((-214.0, -2.0, 4), (-213.0, 20.0, 3), (-200.0, 0.0, 4), (-214.0, -40.0, 3), (-203.0, -70.0, 4), (-213.0, -90.0, 3), (-191.0, -64.0, 3), (-224.0, -2.0, 3)):
        for k in range(n):
            a = 2 * PI * k / n + rnd.random() * 0.5
            qx, qy = gx + 0.7 * math.cos(a), gy + 0.7 * math.sin(a)
            ctx.add_person('stand', qx, qy, yaw_towards(qx, qy, gx, gy), 0.0)
    for i in range(7):
        py = 14.0 - i * 15.0
        ctx.add_person('staff', -208.0 + (rnd.random() - 0.5) * 1.5, py, PI if i % 2 else 0.0, 0.15)
    for lx in (-2.1, 2.1):
        p = local_to_world(ax, ay, ayaw, lx, -1.0)
        ctx.add_person('security', p[0], p[1], ayaw, 0.0)
    p = local_to_world(ax, ay, ayaw, -2.6, -1.3)
    ctx.add_person('staff', p[0], p[1], ayaw, 0.0)
    p = local_to_world(ax, ay, ayaw, 0.0, -2.2)
    ctx.queue(p[0], p[1], ayaw + PI, 6, seed='vipgate')
    ctx.add_person('security', -207.0, -97.0 + 2.0, 0.0, 0.0)
    ctx.add_person('security', hx1 - 1.5, -25.0, -PI / 2, 0.0)
    for i in range(4):
        ctx.add_person('walk', -208.0 + (rnd.random() - 0.5), 2.0 - i * 22.0 - rnd.random() * 6, PI * (i % 2), 0.15)


# ----------------------------------------------------------------------------------------------------------------------
def build(ctx):
    _materials(ctx.night)
    col = ctx.col(COL)
    n0, l0 = len(ctx.people), len(ctx.lights)
    steps = [('nibiru', _nibiru), ('dom1', _dom1), ('dom2', _dom2), ('domse', _domse), ('mitroi', _mitroi),
             ('basket', _basket), ('padel', _padel), ('roller', _roller), ('vip', _vip)]
    for name, fn in steps:
        a, b = len(ctx.people), len(ctx.lights)
        fn(ctx, col)
        print(f'[domes_sport] {name:7s} people {len(ctx.people) - a:4d}  lights {len(ctx.lights) - b:3d}')
    print(f'[domes_sport] people {len(ctx.people) - n0}, lights {len(ctx.lights) - l0}')
