"""
Cue Drop festival map: the fairground and the tall attractions (module 'rides').

  * Roata (decor 'ferris', layout 26,32): a 38 m observation wheel on lattice A-frames, 24 lit gondolas, LED rim and
    spokes, a boarding deck with stairs, an operator cabin, a ticket cabin and a queue lane.
  * Dinner in the Sky (decor 'dinner', layout 16,30): a mobile crane on outriggers holding the dining platform 36 m up.
  * Lidl Tower (decor 'lidl-tower', layout 45,52) with the zipline 'cablu-turn' down to layout 34,37.
  * The zipline 'cablu-ne' between a 25 m and an 8 m pylon (layout 79,15 to 94,53).
  * The Amusement Park (decor 'amusement'): carousel, chair swing, bumper cars, drop tower, game stalls, carts, ticket
    booths, a fence and the arch with the name, festoon bulbs everywhere.
  * Hype Play (decor 'hype'): mini-ramp, pump track, climbing tower, bungee trampolines, inflatable course, cage pitch,
    street-basket half court, DJ booth, arch and flags, container changing rooms, lighting masts.
"""
import math

from mathutils import Matrix, Vector

from . import materials
from .core import PI, front_dir, local_to_world, right_dir, rot2, to_world, yaw_towards

COL = 'Rides'
SIGNS = 'RidesSigns'
LIGHTS = 'RidesLights'
FEST = ['#ff3d9a', '#3de0ff', '#ffb020', '#a177ff', '#7dff6a', '#ff6b4a']
NEON = ['neon:#ff3d9a:12', 'neon:#3de0ff:12', 'neon:#ffb020:12', 'neon:#a177ff:12']
LIDL_BLUE, LIDL_YELLOW, LIDL_RED = '#0050aa', '#fff000', '#e60a14'


# ----------------------------------------------------------------------------------------------------------------------
# own materials
# ----------------------------------------------------------------------------------------------------------------------
def _turf(nt):
    P = nt.coords()
    x, _, _ = nt.xyz(P)
    band = nt.math('GREATER_THAN', nt.math('FRACT', nt.math('DIVIDE', x, 6.0)), 0.5)
    col = nt.mix(band, '#2c6427', '#377a30')
    fine = nt.noise(P, 60.0, detail=2)
    col = nt.mix(nt.math('MULTIPLY', fine, 0.3), col, '#1d461a')
    nt.pbr(col, rough=0.8, normal=nt.bump(fine, 0.4, 0.01))


def _net(nt):
    P = nt.coords()
    x, y, z = nt.xyz(P)
    u = nt.math('FRACT', nt.math('MULTIPLY', nt.math('ADD', x, y), 6.0))
    v = nt.math('FRACT', nt.math('MULTIPLY', z, 6.0))
    strand = nt.math('MAXIMUM', nt.math('LESS_THAN', u, 0.13), nt.math('LESS_THAN', v, 0.13))
    tr = nt.new('ShaderNodeBsdfTransparent', Color='#ffffff')
    df = nt.new('ShaderNodeBsdfPrincipled', Base_Color='#202224', Roughness=0.8)
    mx = nt.new('ShaderNodeMixShader')
    nt.put(mx.inputs[0], nt.math('MULTIPLY', strand, 0.85))
    nt.put(mx.inputs[1], tr.outputs[0])
    nt.put(mx.inputs[2], df.outputs[0])
    nt.surface(mx)


def _litglass(nt):
    tr = nt.new('ShaderNodeBsdfTransparent', Color='#fff4e6')
    em = nt.new('ShaderNodeEmission', Color='#ffc98a', Strength=2.2)
    mx = nt.new('ShaderNodeMixShader')
    nt.put(mx.inputs[0], 0.42)
    nt.put(mx.inputs[1], tr.outputs[0])
    nt.put(mx.inputs[2], em.outputs[0])
    nt.surface(mx)


def _mirror(nt):
    P = nt.coords()
    facets = nt.voronoi(P, 6.0, out='Color')
    nt.pbr(nt.mix(0.25, '#e8e2d0', facets, 'MULTIPLY'), rough=0.08, metal=1.0)


def _register():
    materials.register('rides.turf', _turf)
    materials.register('rides.net', _net)
    materials.register('rides.litglass', _litglass)
    materials.register('rides.mirror', _mirror)


# ----------------------------------------------------------------------------------------------------------------------
# small helpers
# ----------------------------------------------------------------------------------------------------------------------
def octa(mb, p, r, mat):
    """A tiny bulb (8 faces)."""
    x, y, z = p
    v = [(x + r, y, z), (x - r, y, z), (x, y + r, z), (x, y - r, z), (x, y, z + r), (x, y, z - r)]
    f = [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)]
    mb.add(v, f, mat)


def bulbs_poly(mb, pts, spacing, r=0.06, mat='bulb_warm', closed=False):
    pts = [Vector(p) for p in pts]
    if closed:
        pts = pts + [pts[0]]
    carry = 0.0
    for a, b in zip(pts[:-1], pts[1:]):
        L = (b - a).length
        if L < 1e-6:
            continue
        d = (b - a) / L
        t = carry
        while t <= L:
            octa(mb, tuple(a + d * t), r, mat)
            t += spacing
        carry = t - L


def ring_pts(c, R, z, n=48, a0=0.0, arc=2 * PI):
    closed = arc >= 2 * PI - 1e-6
    m = n if closed else n + 1
    return [(c[0] + R * math.cos(a0 + arc * i / n), c[1] + R * math.sin(a0 + arc * i / n), z) for i in range(m)]


def sag_pts(a, b, sag, n=14):
    out = []
    for i in range(n + 1):
        t = i / n
        out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t)))
    return out


def garland(mb, a, b, sag=0.8, spacing=0.7, mat='bulb_warm', r=0.06):
    pts = sag_pts(a, b, sag, n=max(4, int(math.dist(a, b) / 1.5)))
    mb.polyline(pts, 0.012, 'rubber', segs=4)
    bulbs_poly(mb, [(p[0], p[1], p[2] - 0.08) for p in pts], spacing, r, mat)


def beam(mb, p0, p1, w, h, mat):
    """A rectangular beam from p0 to p1 (w across, h 'up')."""
    a, b = Vector(p0), Vector(p1)
    d = b - a
    if d.length < 1e-6:
        return
    d.normalize()
    upv = Vector((0, 0, 1)) if abs(d.z) < 0.95 else Vector((1, 0, 0))
    s = d.cross(upv).normalized()
    u = s.cross(d).normalized()
    cs = [s * w / 2 + u * h / 2, -s * w / 2 + u * h / 2, -s * w / 2 - u * h / 2, s * w / 2 - u * h / 2]
    pts = [tuple(a + c) for c in cs] + [tuple(b + c) for c in cs]
    mb.add(pts, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0), (4, 5, 6, 7)], mat)


def railing(mb, pts, h=1.05, mat='steel', post=1.6, r=0.025, closed=False, mid=True):
    pts = list(pts) + ([pts[0]] if closed else [])
    for a, b in zip(pts[:-1], pts[1:]):
        L = math.dist(a[:2], b[:2])
        n = max(1, round(L / post))
        for i in range(n + 1):
            t = i / n
            x, y, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t
            mb.tube((x, y, z), (x, y, z + h), r * 1.3, mat, segs=5)
        mb.tube((a[0], a[1], a[2] + h), (b[0], b[1], b[2] + h), r * 1.2, mat, segs=5)
        if mid:
            mb.tube((a[0], a[1], a[2] + h * 0.5), (b[0], b[1], b[2] + h * 0.5), r, mat, segs=4)


def barrier_line(mb, p0, p1, mat='steel'):
    """Crowd barriers (2.5 m panels, 1.1 m high) on the ground from p0 to p1."""
    L = math.dist(p0, p1)
    n = max(1, round(L / 2.5))
    dx, dy = (p1[0] - p0[0]) / n, (p1[1] - p0[1]) / n
    ln = math.hypot(dx, dy) or 1.0
    nx, ny = -dy / ln, dx / ln
    for i in range(n):
        ax, ay = p0[0] + dx * i + dx * 0.02, p0[1] + dy * i + dy * 0.02
        bx, by = p0[0] + dx * (i + 1) - dx * 0.02, p0[1] + dy * (i + 1) - dy * 0.02
        for (x, y) in ((ax, ay), (bx, by)):
            mb.tube((x, y, 0.08), (x, y, 1.1), 0.022, mat, segs=4)
            mb.tube((x - nx * 0.32, y - ny * 0.32, 0.03), (x + nx * 0.32, y + ny * 0.32, 0.03), 0.025, mat, segs=4)
        mb.tube((ax, ay, 1.1), (bx, by, 1.1), 0.02, mat, segs=4)
        mb.tube((ax, ay, 0.25), (bx, by, 0.25), 0.018, mat, segs=4)
        for k in range(1, 9):
            t = k / 9
            x, y = ax + (bx - ax) * t, ay + (by - ay) * t
            mb.tube((x, y, 0.25), (x, y, 1.1), 0.01, mat, segs=3)


def stair(mb, base, yaw, width, rise, tread_mat='metal_dark', frame_mat='steel', rails=True):
    """A straight stair whose foot is at `base` (x, y, z) and that climbs `rise` towards the front of `yaw`."""
    n = max(2, math.ceil(rise / 0.19))
    riser = rise / n
    tread = 0.28
    run = (n - 1) * tread + 0.14
    with mb.at(base[0], base[1], base[2], rot_z=yaw):
        for i in range(n - 1):
            mb.box((0, -(i + 0.5) * tread, (i + 1) * riser - 0.02), (width, tread * 0.94, 0.045), tread_mat)
        for sx in (-1, 1):
            x = sx * (width / 2 + 0.03)
            beam(mb, (x, 0.15, 0.0), (x, -run, rise), 0.05, 0.22, frame_mat)
            if rails:
                mb.tube((x, 0.0, 0.0), (x, 0.0, 1.0), 0.025, frame_mat, segs=5)
                mb.tube((x, -run, rise), (x, -run, rise + 1.0), 0.025, frame_mat, segs=5)
                mb.tube((x, 0.0, 1.0), (x, -run, rise + 1.0), 0.025, frame_mat, segs=5)
    return run


def sign(ctx, X0, Y0, yaw, lx, ly, z, body, size, mat, rot=0.0, font='black', extrude=0.03):
    X, Y = local_to_world(X0, Y0, yaw, lx, ly)
    return ctx.text(body, (X, Y, z), size, mat, rot_z=yaw + rot, extrude=extrude, col=SIGNS, font_name=font)


def vsign(ctx, X, Y, z, yaw, body, size, mat, font='black'):
    """Text reading bottom to top on a vertical face that looks along `yaw`; (X, Y, z) is the middle of its baseline."""
    rx, ry = right_dir(yaw)
    ob = ctx.text(body, (X + rx * size * 0.36, Y + ry * size * 0.36, z), size, mat, rot_z=0.0, col=SIGNS, font_name=font, extrude=0.04)
    M = Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(PI / 2, 4, 'X') @ Matrix.Rotation(PI / 2, 4, 'Z')
    ob.rotation_euler = M.to_euler()
    return ob


def lamp_head(mb, x, y, z, yaw, mat_glow):
    with mb.at(x, y, z, rot_z=yaw):
        mb.box((0, -0.25, 0), (0.6, 0.5, 0.22), 'metal_dark')
        mb.box((0, -0.25, -0.12), (0.5, 0.42, 0.03), mat_glow)


# ----------------------------------------------------------------------------------------------------------------------
# scaffold towers (Lidl Tower and the zipline pylons)
# ----------------------------------------------------------------------------------------------------------------------
def scaffold_tower(mb, w, height, decks, legmat, bracemat, deckmat='metal_dark', stair_top=None, stair_w=2.6, rail_skip=()):
    """
    In the current frame: a square lattice tower w x w centred at the origin up to `height`, decks at `decks`, and a
    switchback stair tower on the +X side up to `stair_top` (a multiple of 2 m). `rail_skip` lists deck sides without a
    railing ('-x', '+x', '-y', '+y').
    """
    hw = w / 2
    corners = [(-hw, -hw), (hw, -hw), (hw, hw), (-hw, hw)]
    for (x, y) in corners:
        mb.box((x, y, 0.08), (0.5, 0.5, 0.16), 'concrete')
        mb.tube((x, y, 0.16), (x, y, height), 0.085, legmat, segs=8)
    nlev = int(height / 2.0)
    for i in range(nlev + 1):
        z = min(height, i * 2.0 + 0.4)
        for k in range(4):
            a, b = corners[k], corners[(k + 1) % 4]
            mb.tube((a[0], a[1], z), (b[0], b[1], z), 0.04, bracemat, segs=5)
            if i < nlev:
                z1 = min(height, (i + 1) * 2.0 + 0.4)
                if (i + k) % 2 == 0:
                    mb.tube((a[0], a[1], z), (b[0], b[1], z1), 0.032, bracemat, segs=4)
                else:
                    mb.tube((b[0], b[1], z), (a[0], a[1], z1), 0.032, bracemat, segs=4)
    for dz in decks:
        mb.box((0, 0, dz - 0.07), (w + 0.5, w + 0.5, 0.14), deckmat)
        e = hw + 0.25
        sides = {'-y': [(-e, -e, dz), (e, -e, dz)], '+x': [(e, -e, dz), (e, e, dz)], '+y': [(e, e, dz), (-e, e, dz)], '-x': [(-e, e, dz), (-e, -e, dz)]}
        for k, seg in sides.items():
            if k in rail_skip or (stair_top and k == '+x' and dz <= stair_top):
                continue
            railing(mb, seg, h=1.05, mat='steel', post=1.5)
            mb.box(((seg[0][0] + seg[1][0]) / 2, (seg[0][1] + seg[1][1]) / 2, dz + 0.08), (abs(seg[0][0] - seg[1][0]) + 0.04, abs(seg[0][1] - seg[1][1]) + 0.04, 0.15), 'paint:#ffd21f')
    if not stair_top:
        return
    # stair tower: 4 m deep along Y, stair_w wide along X, outside the +X face
    x0, x1 = hw, hw + stair_w
    for (x, y) in ((x1, -2.0), (x1, 2.0), (x0, -2.0), (x0, 2.0)):
        mb.box((x, y, 0.08), (0.4, 0.4, 0.16), 'concrete')
        mb.tube((x, y, 0.16), (x, y, stair_top + 1.1), 0.06, bracemat, segs=6)
    lanes = (x0 + stair_w * 0.27, x0 + stair_w * 0.73)
    nfl = int(stair_top / 2.0)
    for i in range(nfl):
        z0 = i * 2.0
        dirn = 1 if i % 2 == 0 else -1
        xc = lanes[i % 2]
        n = 11
        for j in range(n):
            y = dirn * (-1.3 + (j + 0.5) * 2.6 / n)
            mb.box((xc, y, z0 + (j + 1) * 2.0 / n - 0.02), (stair_w * 0.44, 0.22, 0.04), 'metal_dark')
        for sx in (-1, 1):
            x = xc + sx * stair_w * 0.23
            beam(mb, (x, -1.3 * dirn, z0), (x, 1.3 * dirn, z0 + 2.0), 0.04, 0.18, bracemat)
        xo = xc + (stair_w * 0.23 if i % 2 else -stair_w * 0.23)
        mb.tube((xo, -1.3 * dirn, z0 + 1.0), (xo, 1.3 * dirn, z0 + 3.0), 0.022, bracemat, segs=4)
        zt = z0 + 2.0
        mb.box(((x0 + x1) / 2, 1.65 * dirn, zt - 0.03), (stair_w, 0.7, 0.06), 'metal_dark')
        # outer face ledgers and diagonals
        mb.tube((x1, -2.0, zt), (x1, 2.0, zt), 0.035, bracemat, segs=4)
        mb.tube((x0, -2.0, zt), (x1, -2.0, zt), 0.035, bracemat, segs=4)
        mb.tube((x0, 2.0, zt), (x1, 2.0, zt), 0.035, bracemat, segs=4)
        mb.tube((x1, -2.0 * dirn, z0), (x1, 2.0 * dirn, zt), 0.03, bracemat, segs=4)
        mb.tube((x1, -2.0, zt + 1.0), (x1, 2.0, zt + 1.0), 0.022, bracemat, segs=4)


# ----------------------------------------------------------------------------------------------------------------------
# Roata: the ferris wheel
# ----------------------------------------------------------------------------------------------------------------------
def ferris(ctx):
    mb = ctx.builder('rides_ferris')
    gb = ctx.builder('rides_ferris_gondolas')
    night = ctx.night
    FX, FY = -110.0, 86.0          # 10.8 m east-south-east of layout 26,32: clears the roundabout and Fashion Street
    R, H, N = 19.0, 22.5, 24
    white, frame = 'paint:#ecebe6', 'paint:#2f3440'
    win = 'rides.litglass' if night else 'glass'
    with mb.at(FX, FY, 0.0):
        # the wheel: two planar rim trusses, spokes, LED outline
        for s in (-1, 1):
            y = s * 1.6
            mb.torus((0, y, H), R, 0.11, white, segs=120, rsegs=6, axis='Y')
            mb.torus((0, y, H), R - 1.1, 0.08, white, segs=120, rsegs=6, axis='Y')
            mb.torus((0, y + s * 0.16, H), R, 0.06, 'neon:#ff3d9a:12', segs=144, rsegs=5, axis='Y')
            mb.torus((0, y + s * 0.13, H), R - 1.1, 0.045, 'neon:#3de0ff:12', segs=120, rsegs=5, axis='Y')
            M = 96
            for i in range(M):
                a0, a1 = 2 * PI * i / M, 2 * PI * (i + 1) / M
                r0, r1 = (R, R - 1.1) if i % 2 == 0 else (R - 1.1, R)
                mb.tube((r0 * math.cos(a0), y, H + r0 * math.sin(a0)), (r1 * math.cos(a1), y, H + r1 * math.sin(a1)), 0.04, white, segs=4)
            for k in range(N):
                a = -PI / 2 + 2 * PI * k / N
                ca, sa = math.cos(a), math.sin(a)
                mb.tube((1.5 * ca, s * 3.0, H + 1.5 * sa), ((R - 1.1) * ca, y, H + (R - 1.1) * sa), 0.075, white, segs=6)
                mb.tube((2.4 * ca, s * 2.95 + s * 0.14, H + 2.4 * sa), ((R - 1.4) * ca, y + s * 0.14, H + (R - 1.4) * sa), 0.04, NEON[k % 4], segs=5)
                # a second, crossing spoke (tension rod) to the next pivot
                b = a + PI / N
                mb.tube((1.5 * math.cos(a - 0.6), s * 3.0, H + 1.5 * math.sin(a - 0.6)), ((R - 1.1) * math.cos(b), y, H + (R - 1.1) * math.sin(b)), 0.025, 'steel', segs=4)
        # hub and axle
        mb.tube((0, -3.3, H), (0, 3.3, H), 1.5, 'paint:#c9c5bd', segs=24, caps=True)
        mb.tube((0, -4.6, H), (0, 4.6, H), 0.45, 'steel', segs=16, caps=True)
        for s in (-1, 1):
            mb.torus((0, s * 3.35, H), 1.15, 0.07, 'neon:#ffb020:14', segs=32, rsegs=5, axis='Y')
        # gondolas between the rims
        for k in range(N):
            a = -PI / 2 + 2 * PI * k / N
            px, pz = R * math.cos(a), H + R * math.sin(a)
            mb.tube((px, -1.65, pz), (px, 1.65, pz), 0.07, 'steel', segs=6)
            colour = 'paint:' + FEST[k % len(FEST)]
            gondola(gb, FX + px, FY, pz, colour, win)
            if k % 2 == 1 or k in (4, 20):
                bottom = pz - 2.45
                rng = ctx.rng(f'ferris-rider-{k}')
                for sx, yy in ((-1, -0.3), (1, 0.3), (-1, 0.35), (1, -0.35)):
                    if rng.random() < 0.6:
                        ctx.add_person('sit', FX + px + sx * 0.6, FY + yy, sx * PI / 2, z=bottom + 0.55, tag='ferris-rider')
        # A-frames: lattice legs from the ground to the axle bearings
        for s in (-1, 1):
            mb.box((0, s * 4.4, H), (1.6, 0.9, 1.6), frame)
            feet = []
            for sx in (-1, 1):
                foot = (sx * 8.5, s * 8.6, 0.45)
                top = (sx * 0.55, s * 4.4, H - 0.7)
                mb.truss(foot, top, 0.75, frame, chord=0.06, lace=0.03, bay=1.1)
                feet.append((foot, top))
                mb.box((sx * 8.5, s * 8.6, 0.25), (1.8, 1.8, 0.4), 'concrete')
            for zt in (8.0, 15.5):
                pts = []
                for foot, top in feet:
                    t = (zt - foot[2]) / (top[2] - foot[2])
                    pts.append(tuple(foot[i] + (top[i] - foot[i]) * t for i in range(3)))
                mb.truss(pts[0], pts[1], 0.45, frame, chord=0.04, lace=0.02)
        for sx in (-1, 1):
            mb.truss((sx * 8.5, -8.6, 0.6), (sx * 8.5, 8.6, 0.6), 0.5, frame, chord=0.04, lace=0.02)
            t = (8.0 - 0.45) / (H - 0.7 - 0.45)
            xa, ya = sx * 8.5 + (sx * 0.55 - sx * 8.5) * t, 8.6 + (4.4 - 8.6) * t
            mb.truss((xa, -ya, 8.0), (xa, ya, 8.0), 0.4, frame, chord=0.035, lace=0.018)
        for sy in (-1, 1):
            beam(mb, (-8.5, sy * 8.6, 0.6), (8.5, sy * 8.6, 0.6), 0.45, 0.5, frame)
        # aviation light and up-facing LED on top of the bearings
        for s in (-1, 1):
            octa(mb, (0, s * 4.4, H + 0.95), 0.12, 'emit:#ff2a1a:30')
        # boarding deck
        deck_z = 1.0
        mb.box((0, -1.5, deck_z - 0.12), (12.0, 10.0, 0.24), 'deck')
        mb.box((0, -1.5, (deck_z - 0.24) / 2), (11.6, 9.6, deck_z - 0.24), 'matte:#1d1f24')
        mb.box((0, -6.52, deck_z - 0.18), (12.0, 0.06, 0.16), 'neon:#ffb020:10')
        rz = deck_z
        railing(mb, [(-6, -6.5, rz), (-4.4, -6.5, rz)], mat='paint:#ecebe6')
        railing(mb, [(-2.6, -6.5, rz), (2.6, -6.5, rz)], mat='paint:#ecebe6')
        railing(mb, [(4.4, -6.5, rz), (6, -6.5, rz), (6, 3.5, rz), (-6, 3.5, rz), (-6, -6.5, rz)], mat='paint:#ecebe6')
        railing(mb, [(-6, -1.4, rz), (-1.4, -1.4, rz)], h=1.0, mat='paint:#ffb020')
        railing(mb, [(1.4, -1.4, rz), (4.2, -1.4, rz)], h=1.0, mat='paint:#ffb020')
        for sx in (-1, 1):
            run = stair(mb, (sx * 3.5, -6.5 - 1.6, 0.0), PI, 1.6, deck_z, tread_mat='metal_dark', frame_mat='paint:#ecebe6')
            mb.box((sx * 3.5, -6.5 - 1.6 - 0.4, 0.04), (2.0, 0.9, 0.06), 'rubber')
        # operator cabin on the deck
        with mb.at(4.6, 1.6, deck_z):
            mb.box_base((0, 0, 0), (1.8, 1.6, 1.0), 'paint:#2f3440')
            mb.box_base((0, 0, 1.0), (1.8, 1.6, 1.1), win)
            for cx in (-0.88, 0.88):
                for cy in (-0.78, 0.78):
                    mb.tube((cx, cy, 1.0), (cx, cy, 2.1), 0.04, 'paint:#2f3440', segs=4)
            mb.box_base((0, 0, 2.1), (2.1, 1.9, 0.15), 'paint:#2f3440')
            mb.box((0, -0.55, 1.05), (1.4, 0.5, 0.06), 'metal_dark')
        # ticket cabin on the ground
        with mb.at(-9.0, -11.0, 0.0):
            mb.box_base((0, 0, 0.05), (2.6, 2.0, 1.05), 'paint:#1d2a4a')
            mb.box_base((0, 0, 1.1), (2.6, 2.0, 1.2), win)
            for cx in (-1.28, 1.28):
                for cy in (-0.98, 0.98):
                    mb.tube((cx, cy, 1.1), (cx, cy, 2.3), 0.05, 'paint:#1d2a4a', segs=4)
            mb.box_base((0, -0.15, 2.3), (3.2, 2.6, 0.18), 'paint:#1d2a4a')
            mb.box((0, -1.1, 1.12), (2.4, 0.4, 0.05), 'wood_light')
            mb.box((0, -1.32, 2.75), (2.6, 0.12, 0.5), 'paint:#111318')
        sign(ctx, FX, FY, 0.0, -9.0, -11.0 - 1.42, 2.6, 'BILETE', 0.36, 'emit:#ffd27a:8')
        # entrance arch over the queue with the name
        ax, ay = -3.5, -10.5
        for sx in (-1, 1):
            mb.truss((ax + sx * 1.5, ay, 0.05), (ax + sx * 1.5, ay, 3.9), 0.3, 'metal', chord=0.025, lace=0.012)
        mb.truss((ax - 1.65, ay, 3.75), (ax + 1.65, ay, 3.75), 0.3, 'metal', chord=0.025, lace=0.012)
        mb.box((ax, ay, 4.45), (3.6, 0.15, 1.0), 'paint:#14161c')
        bulbs_poly(mb, [(ax - 1.8, ay - 0.1, 3.95), (ax + 1.8, ay - 0.1, 3.95), (ax + 1.8, ay - 0.1, 4.95), (ax - 1.8, ay - 0.1, 4.95)], 0.3, 0.05, 'bulb_warm', closed=True)
        sign(ctx, FX, FY, 0.0, ax, ay - 0.12, 4.12, 'ROATA', 0.62, 'neon:#ff3d9a:14')
        sign(ctx, FX, FY, 0.0, ax, ay + 0.12, 4.12, 'ROATA', 0.62, 'neon:#ff3d9a:14', rot=PI)
        # queue lane
        for lx in (ax - 1.0, ax + 1.0):
            barrier_line(mb, (lx, -8.3), (lx, -22.0))
        barrier_line(mb, (ax + 2.3, -8.3), (ax + 2.3, -14.0))
        # cables on the ground from the generator box
        mb.box_base((7.5, -9.5, 0.0), (2.4, 1.1, 1.4), 'container:#3c6e4f:0')
        mb.polyline([(7.5, -8.9, 0.04), (6.0, -7.8, 0.04), (5.0, -7.0, 0.04)], 0.04, 'rubber', segs=5)
        # cosmetic info board at the foot of the deck
        mb.box_base((-6.8, -7.4, 0.0), (0.08, 0.08, 1.9), 'steel')
    mb.build(ctx.col(COL))
    gb.build(ctx.col(COL))
    # people
    ctx.queue(FX - 3.5, FY - 8.5, PI, 16, seed='ferris-q')
    ctx.queue(FX - 9.0, FY - 12.6, PI, 4, seed='ferris-t')
    ctx.add_person('staff', FX - 9.0, FY - 10.6, 0.0, tag='ticket')
    ctx.add_person('staff', FX - 1.8, FY - 2.0, -PI / 2, z=1.0)
    ctx.add_person('staff', FX + 4.6, FY + 1.6, 0.0, z=1.0)
    for i in range(3):
        ctx.add_person('walk', FX + 3.5, FY - 9.0 - i * 1.3, 0.0, tag='exit')
    for i, (lx, ly) in enumerate([(-4.0, -4.5), (-4.9, -3.6), (-3.2, -5.2), (2.5, -4.8), (3.5, -4.0)]):
        ctx.add_person('stand' if i < 3 else 'walk', FX + lx, FY + ly, PI + 0.3 * i, z=1.0)
    # lights
    if night:
        ctx.spot('ferris_up_w', (FX - 10.0, FY - 12.0, 0.6), (FX - 6.0, FY, H + 4.0), 60000, color=(1.0, 0.35, 0.75), angle_deg=22, col=LIGHTS)
        ctx.spot('ferris_up_e', (FX + 10.0, FY - 12.0, 0.6), (FX + 6.0, FY, H + 4.0), 60000, color=(0.35, 0.8, 1.0), angle_deg=22, col=LIGHTS)
    ctx.point_light('ferris_deck', (FX, FY - 3.5, 4.8), 4000, color=(1.0, 0.8, 0.55), radius=0.3, col=LIGHTS)
    ctx.point_light('ferris_ticket', (FX - 9.0, FY - 12.8, 3.2), 1500, color=(1.0, 0.78, 0.5), col=LIGHTS)
    # footprints
    ctx.block_rect(FX - 9.6, FY - 9.8, FX + 9.6, FY + 9.6)
    ctx.block_box(FX - 9.0, FY - 11.0, 3.2, 2.6)
    ctx.block_box(FX + 7.5, FY - 9.5, 2.4, 1.1)
    for lx in (-4.5, -2.5, -1.2):
        ctx.block_box(FX + lx, FY - 15.0, 0.3, 13.5)


def gondola(mb, px, py, pz, colour, win):
    top = pz - 0.5
    for sy in (-0.7, 0.7):
        mb.tube((px, py + sy, pz), (px - 0.55, py + sy, top), 0.035, 'steel', segs=4)
        mb.tube((px, py + sy, pz), (px + 0.55, py + sy, top), 0.035, 'steel', segs=4)
    mb.sphere((px, py, top - 0.08), 1.0, colour, segs=14, rings=4, scale=(1.12, 0.84, 0.3), cut_below=0.0)
    mb.box((px, py, top - 0.12), (2.12, 1.62, 0.12), colour)
    mb.box((px, py, top - 0.58), (1.98, 1.48, 0.76), win)
    for cx in (-0.99, 0.99):
        for cy in (-0.74, 0.74):
            mb.tube((px + cx, py + cy, top - 0.96), (px + cx, py + cy, top - 0.18), 0.04, colour, segs=4)
    mb.box((px, py, top - 1.45), (2.04, 1.54, 0.98), colour)
    mb.box((px, py, top - 0.98), (2.08, 1.58, 0.06), 'chrome')
    mb.box((px, py, top - 0.28), (1.5, 1.0, 0.03), 'emit:#ffd9a8:8')
    for sx in (-1, 1):
        mb.box((px + sx * 0.75, py, top - 1.7), (0.4, 1.3, 0.45), 'fabric:#3a2f4a')


# ----------------------------------------------------------------------------------------------------------------------
# Dinner in the Sky
# ----------------------------------------------------------------------------------------------------------------------
def dinner(ctx):
    mb = ctx.builder('rides_dinner')
    night = ctx.night
    CX, CY = -183.0, 100.0          # 13 m west of layout 16,30: keeps the outriggers clear of the west alley
    yel, dark = 'paint:#f2c230', 'paint:#26272b'
    PXw, PYw = -181.0, 88.0         # where the dining platform hangs
    pivot = (CX, CY + 2.8)
    psi = yaw_towards(pivot[0], pivot[1], PXw, PYw)
    dist = math.dist(pivot, (PXw, PYw))
    zf = 2.15 + 1.6
    tip_z = 45.0
    reach = dist + 1.5
    theta = math.atan2(tip_z - zf, reach)
    Lb = math.hypot(tip_z - zf, reach)
    zp = 36.0                        # platform floor
    with mb.at(CX, CY, 0.0):
        # carrier: chassis, wheels, cab, outriggers on timber mats
        mb.box((0, 0, 1.35), (2.55, 13.0, 0.8), yel)
        mb.box((0, 0, 0.95), (1.2, 12.0, 0.4), dark)
        for y in (-4.6, -3.0, 2.6, 4.2):
            for sx in (-1, 1):
                mb.tube((sx * 0.95, y, 0.66), (sx * 1.42, y, 0.66), 0.62, 'rubber', segs=18, caps=True)
                mb.tube((sx * 1.42, y, 0.66), (sx * 1.45, y, 0.66), 0.32, 'steel', segs=12, caps=True)
            mb.box((0, y, 1.3), (2.7, 1.3, 0.12), dark)
        with mb.at(0, -5.7, 0.9):
            mb.box_base((0, 0, 0), (2.55, 1.6, 1.05), yel)
            mb.box_base((0, 0.1, 1.05), (2.4, 1.3, 0.95), 'glass_dark')
            mb.box_base((0, 0.1, 2.0), (2.5, 1.4, 0.12), yel)
            mb.box((0, -0.82, 0.5), (2.2, 0.06, 0.3), 'chrome')
            for sx in (-1, 1):
                octa(mb, (sx * 0.95, -0.82, 0.75), 0.09, 'bulb_cool')
        for y in (-4.0, 5.6):
            mb.box((0, y, 1.15), (8.6, 0.42, 0.36), yel)
            for sx in (-1, 1):
                mb.box((sx * 4.0, y, 1.15), (0.6, 0.46, 0.4), 'stripes:#ffffff:#d62839:0.12:0')
                mb.tube((sx * 4.15, y, 1.0), (sx * 4.15, y, 0.22), 0.13, 'chrome', segs=10, caps=True)
                mb.box((sx * 4.15, y, 0.2), (0.7, 0.7, 0.08), 'rubber')
                mb.box((sx * 4.15, y, 0.08), (1.5, 1.5, 0.12), 'wood_dark')
        mb.box((0, 5.8, 1.6), (2.3, 1.2, 0.5), dark)
        # superstructure, slewed towards the platform
        mb.cyl((0, 2.8, 1.75), 1.35, 0.4, 'metal_dark', segs=24)
        with mb.at(0, 2.8, 2.15, rot_z=psi - 0.0):
            mb.box_base((0, 0.6, 0), (2.6, 5.6, 1.1), yel)
            mb.box_base((0, 3.5, 0.15), (2.9, 1.6, 1.45), dark)
            mb.box((0, 4.31, 0.9), (2.7, 0.04, 0.25), 'stripes:#ffffff:#d62839:0.2:0')
            mb.box_base((-1.65, -0.7, 0.2), (0.9, 1.9, 1.75), yel)
            mb.box_base((-1.65, -0.75, 0.9), (0.94, 1.7, 0.9), 'glass_dark')
            d = Vector((0.0, -math.cos(theta), math.sin(theta)))
            F = Vector((0.0, 1.5, 1.6))
            secs = [(0.0, 14.0, 1.15, 1.05), (12.5, 25.5, 0.98, 0.9), (24.0, 36.0, 0.82, 0.75), (34.5, Lb, 0.66, 0.6)]
            for (s0, s1, w, h) in secs:
                beam(mb, tuple(F + d * s0), tuple(F + d * s1), w, h, yel)
            tip = F + d * Lb
            mb.box(tuple(tip + Vector((0, -0.2, 0.1))), (0.8, 1.1, 0.7), yel)
            mb.tube(tuple(tip + Vector((-0.42, -0.4, 0.1))), tuple(tip + Vector((0.42, -0.4, 0.1))), 0.45, 'metal_dark', segs=16, caps=True)
            beam(mb, (0, -1.4, 0.4), tuple(F + d * 10.0 + Vector((0, 0, -0.55))), 0.55, 0.55, dark)
            mb.tube((0, -1.4, 0.4), tuple(F + d * 10.0 + Vector((0, 0, -0.6))), 0.2, 'chrome', segs=10)
            for k in range(0, int(Lb), 3):
                octa(mb, tuple(F + d * k + Vector((0.6, 0, 0.5))), 0.05, 'emit:#ffffff:25')
            octa(mb, tuple(tip + Vector((0, -0.2, 0.55))), 0.14, 'emit:#ff2a1a:30')
        # crane zone barriers
        barrier_line(mb, (-5.6, -9.0), (5.6, -9.0))
        barrier_line(mb, (5.6, -9.0), (5.6, 8.0))
        barrier_line(mb, (5.6, 8.0), (-5.6, 8.0))
        barrier_line(mb, (-5.6, 8.0), (-5.6, -9.0))
    # hook, slings and the dining platform (world frame)
    tipw = Vector((CX, CY + 2.8, 2.15)) + Matrix.Rotation(psi, 3, 'Z') @ (Vector((0.0, 1.5, 1.6)) + Vector((0.0, -math.cos(theta), math.sin(theta))) * Lb)
    hook = Vector((tipw.x, tipw.y - 0.0, tipw.z - 1.6))
    for dx in (-0.18, 0.18):
        mb.tube((tipw.x + dx, tipw.y, tipw.z - 0.3), (hook.x + dx, hook.y, hook.z + 0.4), 0.03, 'steel', segs=4)
    mb.box((hook.x, hook.y, hook.z), (0.6, 0.45, 0.9), yel)
    mb.tube((hook.x, hook.y, hook.z - 0.45), (hook.x, hook.y, hook.z - 0.85), 0.08, 'steel', segs=6)
    hook_pt = (hook.x, hook.y, hook.z - 0.9)
    PX, PY = hook.x, hook.y
    with mb.at(PX, PY, zp, rot_z=psi):
        mb.box((0, 0, -0.2), (10.4, 6.4, 0.4), 'metal_dark')
        mb.box((0, 0, -0.01), (10.2, 6.2, 0.04), 'paint:#2a2b31')
        for (cx, cy, sx, sy) in ((0, -3.21, 10.4, 0.04), (0, 3.21, 10.4, 0.04), (-5.21, 0, 0.04, 6.4), (5.21, 0, 0.04, 6.4)):
            mb.box((cx, cy, -0.12), (sx, sy, 0.12), 'neon:#ff3d9a:12' if night else 'paint:#ff3d9a')
        for sx in (-1, 1):
            for sy in (-1, 1):
                mb.tube((sx * 4.4, sy * 2.6, -0.42), (sx * 1.2, sy * 0.8, -1.2), 0.05, 'metal_dark', segs=5)
        mb.box((0, 0, -1.25), (2.6, 1.8, 0.2), 'metal_dark')
        # ring table
        for (cx, cy, sx, sy) in ((0, 1.75, 8.3, 0.75), (0, -1.75, 8.3, 0.75), (3.775, 0, 0.75, 2.75), (-3.775, 0, 0.75, 2.75)):
            mb.box((cx, cy, 0.76), (sx, sy, 0.05), 'matte:#f4f1ea')
            mb.box((cx, cy, 0.4), (sx * 0.96, sy * 0.96, 0.7), 'matte:#ecebe4')
        seats = [(-3.5 + i, 2.5, 0.0) for i in range(8)] + [(-3.5 + i, -2.5, PI) for i in range(8)] + [(4.5, y, -PI / 2) for y in (-0.6, 0.6)] + [(-4.5, y, PI / 2) for y in (-0.6, 0.6)]
        for (sx, sy, sa) in seats:
            with mb.at(sx, sy, 0.0, rot_z=sa):
                mb.cyl((0, 0, 0), 0.06, 0.4, 'chrome', segs=8)
                mb.box((0, 0, 0.45), (0.5, 0.5, 0.12), 'plastic:#b01c2e')
                mb.box((0, 0.27, 0.95), (0.52, 0.09, 0.95), 'plastic:#b01c2e')
                mb.box((0, 0.2, 1.1), (0.46, 0.06, 0.5), 'plastic:#1d1d22')
                mb.disc((0, -0.62, 0.79), 0.13, 'plastic:#ffffff', segs=14)
                mb.cyl((0.18, -0.72, 0.79), 0.035, 0.16, 'glass', segs=8)
            ctx.add_person('sit', *local_to_world(PX, PY, psi, sx, sy), sa + psi, z=zp + 0.51, tag='dinner')
        for i in range(-2, 3):
            octa(mb, (i * 1.5, 1.75, 0.86), 0.03, 'bulb_warm')
            octa(mb, (i * 1.5, -1.75, 0.86), 0.03, 'bulb_warm')
        # canopy roof on corner posts; the slings hang it from the hook
        for sx in (-1, 1):
            for sy in (-1, 1):
                mb.tube((sx * 5.0, sy * 3.0, 0.0), (sx * 5.0, sy * 3.0, 3.1), 0.07, 'metal', segs=8)
        mb.box((0, 0, 3.15), (10.6, 6.6, 0.12), 'metal_dark')
        mb.poly([(-5.3, -3.3, 3.21), (5.3, -3.3, 3.21), (5.3, 0, 3.75), (-5.3, 0, 3.75)], 'canvas')
        mb.poly([(5.3, 3.3, 3.21), (-5.3, 3.3, 3.21), (-5.3, 0, 3.75), (5.3, 0, 3.75)], 'canvas')
        mb.box((0, -3.32, 2.95), (10.6, 0.05, 0.45), 'paint:#14161c')
        mb.box((0, 3.32, 2.95), (10.6, 0.05, 0.45), 'paint:#14161c')
        bulbs_poly(mb, [(-5.2, -3.2, 2.7), (5.2, -3.2, 2.7), (5.2, 3.2, 2.7), (-5.2, 3.2, 2.7)], 0.45, 0.045, 'bulb_warm', closed=True)
        bulbs_poly(mb, [(-4.5, 0.0, 3.05), (4.5, 0.0, 3.05)], 0.45, 0.045, 'bulb_warm')
        mb.box((0, 0, 3.07), (8.0, 1.6, 0.03), 'emit:#ffe2b8:4' if night else 'matte:#f4f1ea')
    sign(ctx, PX, PY, psi, 0.0, -3.36, 2.8, 'DINNER IN THE SKY', 0.3, 'emit:#ffd27a:9')
    sign(ctx, PX, PY, psi, 0.0, 3.36, 2.8, 'DINNER IN THE SKY', 0.3, 'emit:#ffd27a:9', rot=PI)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cx, cy = local_to_world(PX, PY, psi, sx * 5.0, sy * 3.0)
            mb.tube(hook_pt, (cx, cy, zp + 3.2), 0.028, 'steel', segs=4)
    for k in range(3):
        ctx.add_person('staff' if k != 1 else 'bartender', *local_to_world(PX, PY, psi, -2.0 + 2.0 * k, 0.0), psi + (PI if k % 2 else 0.0), z=zp)
    # reception tent at the base
    TX, TY, ty = -196.0, 110.0, PI / 2
    with mb.at(TX, TY, 0.0, rot_z=ty):
        mb.box((0, 0, 0.06), (5.2, 5.2, 0.1), 'deck')
        for sx in (-1, 1):
            for sy in (-1, 1):
                mb.tube((sx * 2.5, sy * 2.5, 0.1), (sx * 2.5, sy * 2.5, 2.4), 0.04, 'metal', segs=6)
        wall = 'tarp_glow:#f2efe6:1.2' if night else 'canvas'
        mb.box((0, 2.5, 1.25), (5.0, 0.04, 2.3), wall)
        mb.box((-2.5, 0, 1.25), (0.04, 5.0, 2.3), wall)
        mb.box((2.5, 0, 1.25), (0.04, 5.0, 2.3), wall)
        mb.add([(-2.6, -2.6, 2.4), (2.6, -2.6, 2.4), (2.6, 2.6, 2.4), (-2.6, 2.6, 2.4), (0, 0, 4.6)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 'canvas')
        mb.box((0, -2.55, 2.25), (5.1, 0.04, 0.35), 'paint:#14161c')
        mb.box_base((0, -1.6, 0.1), (2.4, 0.6, 1.0), 'paint:#14161c')
        mb.box((0, -1.6, 1.12), (2.6, 0.7, 0.05), 'wood_light')
        bulbs_poly(mb, [(-2.6, -2.62, 2.42), (2.6, -2.62, 2.42)], 0.35, 0.04, 'bulb_warm')
        for k in range(4):
            mb.cyl((-0.8 + k * 0.5, -1.6, 1.15), 0.035, 0.2, 'glass', segs=8)
    sign(ctx, TX, TY, ty, 0.0, -2.6, 2.13, 'Dinner in the Sky', 0.24, 'emit:#ffd27a:8', font='bold')
    mb.build(ctx.col(COL))
    ctx.add_person('staff', *local_to_world(TX, TY, ty, 0.0, -1.0), ty)
    ctx.queue(*local_to_world(TX, TY, ty, -0.4, -2.3), ty + PI, 6, seed='dinner-q')
    ctx.add_person('security', CX + 6.4, CY - 9.6, PI / 2)
    ctx.add_person('staff', CX - 1.6, CY + 3.0, 0.0)
    # lights
    cx, cy = local_to_world(PX, PY, psi, 0.0, 0.0)
    ctx.point_light('dinner_canopy_a', local_to_world(PX, PY, psi, -2.5, 0.0) + (zp + 2.6,), 1800, color=(1.0, 0.78, 0.5), radius=0.4, col=LIGHTS)
    ctx.point_light('dinner_canopy_b', local_to_world(PX, PY, psi, 2.5, 0.0) + (zp + 2.6,), 1800, color=(1.0, 0.78, 0.5), radius=0.4, col=LIGHTS)
    if night:
        ctx.spot('dinner_belly', (CX + 3.5, CY - 7.0, 0.5), (cx, cy, zp - 0.5), 40000, color=(0.6, 0.4, 1.0), angle_deg=9, col=LIGHTS)
    ctx.point_light('dinner_tent', local_to_world(TX, TY, ty, 0.0, -3.2) + (3.0,), 1500, color=(1.0, 0.8, 0.55), col=LIGHTS)
    ctx.block_rect(CX - 5.8, CY - 9.2, CX + 5.8, CY + 8.2)
    ctx.block_box(TX, TY, 5.3, 5.3, ty)


# ----------------------------------------------------------------------------------------------------------------------
# Lidl Tower and the two ziplines
# ----------------------------------------------------------------------------------------------------------------------
def zipline(mb, A, E, sag, spacing_pair=1.1, bulbs=True):
    """Two parallel sagging cables from A to E (3D points). Returns the centre-line points."""
    d = Vector((E[0] - A[0], E[1] - A[1], 0.0)).normalized()
    side = Vector((-d.y, d.x, 0.0))
    centre = sag_pts(A, E, sag, n=40)
    for s in (-0.5, 0.5):
        o = side * spacing_pair * s
        pts = [(p[0] + o.x, p[1] + o.y, p[2]) for p in centre]
        mb.polyline(pts, 0.03, 'steel', segs=5)
        if bulbs:
            bulbs_poly(mb, pts[2:-2], 6.0, 0.07, 'emit:#e8f2ff:30')
    return centre


def rider_on(ctx, mb, centre, t, tag):
    i = min(len(centre) - 2, int(t * (len(centre) - 1)))
    p, q = Vector(centre[i]), Vector(centre[i + 1])
    yaw = yaw_towards(p.x, p.y, q.x, q.y)
    mb.box((p.x, p.y, p.z - 0.12), (0.25, 0.4, 0.18), 'paint:#ffb020')
    mb.tube((p.x, p.y, p.z - 0.2), (p.x, p.y, p.z - 1.0), 0.02, 'plastic:#1d1d22', segs=4)
    ctx.add_person('sit', p.x, p.y, yaw, z=p.z - 1.55, tag=tag)


def lidl_tower(ctx):
    mb = ctx.builder('rides_lidl_tower')
    night = ctx.night
    TX, TY = to_world(45, 52)
    LX, LY = to_world(34, 37)
    W, TOP = 4.0, 32.0
    blue = 'paint:' + LIDL_BLUE
    cd = Vector((LX - TX, LY - TY, 0.0)).normalized()
    with mb.at(TX, TY, 0.0):
        mb.box((0, 0, 0.08), (6.0, 6.0, 0.12), 'concrete')
        mb.box((3.9, 0, 0.08), (3.4, 5.0, 0.12), 'concrete')
        scaffold_tower(mb, W, TOP + 4.6, [12.0, 22.0, TOP], blue, 'steel', stair_top=TOP, rail_skip=('+y', '-x'))
        railing(mb, [(-2.25, -2.25, TOP), (-2.25, 0.2, TOP)])
        railing(mb, [(0.2, 2.25, TOP), (2.25, 2.25, TOP)])
        for z in (12.0, 22.0):
            railing(mb, [(-2.25, 2.25, z), (-2.25, -2.25, z)])
            railing(mb, [(2.25, 2.25, z), (-2.25, 2.25, z)])
        # crown with the logo on four sides
        zc0, zc1 = TOP + 2.2, TOP + 4.5
        band = ('emit:' + LIDL_BLUE + ':3') if night else blue
        mb.box((0, 0, (zc0 + zc1) / 2), (W + 0.6, W + 0.6, zc1 - zc0), band)
        mb.box((0, 0, zc1 + 0.1), (W + 0.9, W + 0.9, 0.2), 'metal_dark')
        for z in (zc0 - 0.05, zc1 + 0.22):
            bulbs_poly(mb, [(-2.5, -2.5, z), (2.5, -2.5, z), (2.5, 2.5, z), (-2.5, 2.5, z)], 0.25, 0.05, 'emit:#fff27a:30', closed=True)
        for k, fy in enumerate((0.0, PI / 2, PI, -PI / 2)):
            fx_, fy_ = front_dir(fy)
            off = (W + 0.6) / 2 + 0.03
            cx, cy = fx_ * off, fy_ * off
            zm = (zc0 + zc1) / 2
            with mb.at(cx, cy, zm, rot_z=fy):
                mb.box((0, -0.02, 0), (2.0, 0.04, 2.0), 'emit:#0a4fb0:4' if night else blue)
                mb.add(*_disc_y(0.82, -0.06, 32), 'emit:' + LIDL_YELLOW + ':5' if night else 'paint:' + LIDL_YELLOW)
                mb.torus((0, -0.07, 0), 0.82, 0.045, 'emit:' + LIDL_RED + ':6' if night else 'paint:' + LIDL_RED, segs=40, rsegs=5, axis='Y')
            X, Y = TX + cx + fx_ * 0.1, TY + cy + fy_ * 0.1
            ctx.text('Lidl', (X, Y, zm - 0.22), 0.62, blue, rot_z=fy, col=SIGNS, font_name='black', extrude=0.02)
        for sx in (-1, 1):
            for sy in (-1, 1):
                mb.tube((sx * 2.2, sy * 2.2, TOP), (sx * 2.2, sy * 2.2, zc0), 0.06, 'steel', segs=6)
        # vertical banners with the name on the south and west faces
        bmat = 'emit:#0b3f96:2.5' if night else 'matte:' + LIDL_BLUE
        mb.box((0, -2.42, 18.5), (3.0, 0.05, 17.0), bmat)
        mb.box((-2.42, 0, 18.5), (0.05, 3.0, 17.0), bmat)
        for z0 in (10.0, 27.0):
            mb.box((0, -2.46, z0), (3.0, 0.04, 0.18), 'emit:' + LIDL_YELLOW + ':6' if night else 'paint:' + LIDL_YELLOW)
            mb.box((-2.46, 0, z0), (0.04, 3.0, 0.18), 'emit:' + LIDL_YELLOW + ':6' if night else 'paint:' + LIDL_YELLOW)
        # launch deck on the cable side
        lyaw = yaw_towards(0, 0, cd.x, cd.y)
        with mb.at(cd.x * 3.1, cd.y * 3.1, TOP, rot_z=lyaw):
            mb.box((0, -0.2, -0.08), (2.4, 2.6, 0.16), 'metal_dark')
            railing(mb, [(-1.2, 0.9, 0), (-1.2, -1.5, 0)])
            railing(mb, [(1.2, 0.9, 0), (1.2, -1.5, 0)])
            for sx in (-1, 1):
                mb.tube((sx * 0.9, -1.4, 0), (sx * 0.9, -1.4, 3.2), 0.08, 'paint:#ffd21f', segs=8)
                beam(mb, (sx * 0.9, -1.4, 0.0), (sx * 1.6, 2.2, -2.6), 0.12, 0.12, 'paint:#ffd21f')
            mb.tube((-1.0, -1.4, 3.2), (1.0, -1.4, 3.2), 0.08, 'paint:#ffd21f', segs=8)
        A = (TX + cd.x * 4.4, TY + cd.y * 4.4, TOP + 2.95)
    # landing platform, anchor frame and the cable
    lyaw = yaw_towards(TX, TY, LX, LY)
    EX, EY = LX + cd.x * 7.0, LY + cd.y * 7.0
    with mb.at(LX, LY, 0.0, rot_z=lyaw):
        mb.box((0, 0, 1.05), (3.2, 6.0, 0.15), 'deck')
        for sx in (-1, 1):
            for sy in (-2.8, 0.0, 2.8):
                mb.tube((sx * 1.45, sy, 0.05), (sx * 1.45, sy, 1.0), 0.06, 'steel', segs=6)
        railing(mb, [(-1.6, 3.0, 1.12), (-1.6, -3.0, 1.12)])
        railing(mb, [(1.6, 3.0, 1.12), (1.6, 0.0, 1.12)])
        stair(mb, (2.55, -1.6, 0.0), -PI / 2, 1.2, 1.12)
        mb.box((0, -1.0, 0.25), (3.0, 3.0, 0.5), 'plastic:#1f4fa0')
        # anchor frame (A-frame) at the far end and a ground anchor block
        with mb.at(0, -7.0, 0.0):
            for sx in (-1, 1):
                beam(mb, (sx * 2.6, 1.2, 0.05), (sx * 0.7, 0.0, 5.4), 0.22, 0.22, 'paint:#ffd21f')
                beam(mb, (sx * 2.6, -1.2, 0.05), (sx * 0.7, 0.0, 5.4), 0.22, 0.22, 'paint:#ffd21f')
                mb.box((sx * 2.6, 0, 0.2), (0.9, 3.0, 0.4), 'concrete')
            beam(mb, (-1.0, 0.0, 5.4), (1.0, 0.0, 5.4), 0.3, 0.3, 'paint:#ffd21f')
            mb.box_base((0, -6.0, 0.0), (2.2, 1.6, 1.0), 'concrete')
            for sx in (-0.5, 0.5):
                mb.tube((sx, 0.0, 5.4), (sx * 0.6, -6.0, 1.0), 0.03, 'steel', segs=4)
            octa(mb, (0, 0, 5.75), 0.1, 'emit:#ff2a1a:30')
        mb.box((0, 0, 3.6), (1.4, 0.5, 0.35), 'rubber')
    E = (EX, EY, 5.4)
    centre = zipline(mb, A, E, 2.4)
    rider_on(ctx, mb, centre, 0.42, 'zip-rider')
    mb.build(ctx.col(COL))
    vsign(ctx, TX, TY - 2.47, 12.0, 0.0, 'LIDL TOWER', 2.1, 'emit:' + LIDL_YELLOW + ':8')
    vsign(ctx, TX - 2.47, TY, 12.0, -PI / 2, 'LIDL TOWER', 2.1, 'emit:' + LIDL_YELLOW + ':8')
    # people
    ctx.queue(TX + 2.75 + 0.0, TY - 2.9, PI, 12, seed='lidl-q')
    ctx.add_person('staff', TX + 1.0, TY - 3.6, PI)
    for z, pts in ((12.0, [(-1.0, -1.2), (0.8, 0.9)]), (22.0, [(-0.6, -1.0), (1.0, 0.4), (-1.2, 1.0)]), (TOP, [(-1.0, -1.0), (0.6, -1.4), (1.2, 0.6), (-0.4, 0.8)])):
        for (x, y) in pts:
            ctx.add_person('stand', TX + x, TY + y, ctx.rng(f'lt{z}{x}').uniform(-PI, PI), z=z)
    sx_, sy_ = TX + cd.x * 3.2, TY + cd.y * 3.2
    ctx.add_person('staff', sx_ + 0.6, sy_, PI / 2, z=TOP)
    ctx.add_person('stand', TX + cd.x * 3.6, TY + cd.y * 3.6, lyaw, z=TOP)
    ctx.add_person('staff', *local_to_world(LX, LY, lyaw, 0.6, 1.5), lyaw + PI, z=1.12)
    for i in range(3):
        ctx.add_person('walk', *local_to_world(LX, LY, lyaw, 3.4 + i * 1.2, -1.6 - i * 0.6), lyaw + PI / 2)
    # lights
    ctx.point_light('lidl_base', (TX + 1.0, TY - 5.0, 3.5), 3000, color=(1.0, 0.82, 0.6), col=LIGHTS)
    if night:
        ctx.spot('lidl_banner', (TX - 9.0, TY - 9.0, 0.5), (TX - 1.0, TY - 1.0, 26.0), 30000, color=(0.8, 0.88, 1.0), angle_deg=14, col=LIGHTS)
    ctx.point_light('zip_landing', local_to_world(LX, LY, lyaw, 0.0, 0.0) + (4.5,), 2500, color=(1.0, 0.82, 0.6), col=LIGHTS)
    ctx.block_rect(TX - 3.2, TY - 3.2, TX + 5.4, TY + 3.2)
    ctx.block_box(LX, LY, 3.4, 6.2, lyaw)
    ctx.block_circle(*local_to_world(LX, LY, lyaw, 0.0, -7.0), 3.0)
    ctx.block_circle(*local_to_world(LX, LY, lyaw, 0.0, -13.0), 1.6)


def _disc_y(r, y, n):
    """A vertical disc facing -Y (verts, faces) at local y."""
    v = [(r * math.cos(2 * PI * i / n), y, r * math.sin(2 * PI * i / n)) for i in range(n)]
    return v, [tuple(range(n))]


def zip_ne(ctx):
    mb = ctx.builder('rides_zip_ne')
    P1 = to_world(79, 15)
    P2x, P2y = to_world(94, 53)
    P2 = (P2x + 6.0, P2y + 5.0)    # 7.8 m north-east of layout 94,53: keeps clear of the Info point there
    d = Vector((P2[0] - P1[0], P2[1] - P1[1], 0.0)).normalized()
    y1 = yaw_towards(P1[0], P1[1], P2[0], P2[1])
    with mb.at(P1[0], P1[1], 0.0, rot_z=y1):
        scaffold_tower(mb, 3.0, 25.0, [22.0], 'paint:#e94f37', 'steel', stair_top=22.0, rail_skip=('-y',))
        with mb.at(0, -2.6, 22.0):
            mb.box((0, 0, -0.08), (2.2, 2.4, 0.16), 'metal_dark')
            railing(mb, [(-1.1, 1.1, 0), (-1.1, -1.1, 0)])
            railing(mb, [(1.1, 1.1, 0), (1.1, -1.1, 0)])
            for sx in (-1, 1):
                mb.tube((sx * 0.8, -1.0, 0), (sx * 0.8, -1.0, 3.0), 0.08, 'paint:#e94f37', segs=8)
            mb.tube((-0.9, -1.0, 3.0), (0.9, -1.0, 3.0), 0.08, 'paint:#e94f37', segs=8)
        mb.box((0, -1.56, 17.0), (2.6, 0.05, 5.0), 'paint:#14161c')
        bulbs_poly(mb, [(-1.3, -1.6, 14.5), (1.3, -1.6, 14.5), (1.3, -1.6, 19.5), (-1.3, -1.6, 19.5)], 0.3, 0.05, 'bulb_warm', closed=True)
        # guy cables
        for gx, gy in ((-9.0, 9.0), (9.0, 9.0)):
            mb.tube((gx * 0.15, 1.5, 24.5), (gx, gy, 0.3), 0.02, 'steel', segs=4)
            mb.box((gx, gy, 0.3), (1.2, 1.2, 0.6), 'concrete')
    A = local_to_world(P1[0], P1[1], y1, 0.0, -3.6) + (24.9,)
    y2 = y1 + PI
    with mb.at(P2[0], P2[1], 0.0, rot_z=y2):
        scaffold_tower(mb, 3.0, 8.0, [4.0], 'paint:#e94f37', 'steel', stair_top=4.0, rail_skip=('+y',))
        with mb.at(0, 2.4, 4.0):
            mb.box((0, 0, -0.08), (2.6, 1.8, 0.16), 'metal_dark')
            mb.box((0, 0.3, -2.0), (2.6, 2.4, 0.4), 'plastic:#1f4fa0')
        mb.tube((-1.2, 1.5, 8.0), (1.2, 1.5, 8.0), 0.1, 'paint:#e94f37', segs=8)
        mb.box_base((0, -9.0, 0.0), (2.0, 1.5, 1.0), 'concrete')
        for sx in (-0.5, 0.5):
            mb.tube((sx, -1.5, 8.0), (sx * 0.6, -9.0, 1.0), 0.03, 'steel', segs=4)
        mb.box((0, 1.6, 7.5), (2.6, 0.05, 1.0), 'paint:#14161c')
    E = local_to_world(P2[0], P2[1], y2, 0.0, 1.5) + (8.0,)
    centre = zipline(mb, A, E, 3.5)
    rider_on(ctx, mb, centre, 0.55, 'zip-ne-rider')
    mb.build(ctx.col(COL))
    sx_, sy_ = local_to_world(P1[0], P1[1], y1, 0.0, -1.6)
    sign(ctx, P1[0], P1[1], y1, 0.0, -1.62, 16.0, 'ZIPLINE', 0.6, 'emit:#ffd27a:9', rot=0.0)
    sign(ctx, P2[0], P2[1], y2, 0.0, 1.64, 7.25, 'SOSIRE', 0.45, 'emit:#ffd27a:9', rot=PI)
    ctx.queue(*local_to_world(P1[0], P1[1], y1, 2.7, -2.6), y1 + PI, 9, seed='zne-q')
    ctx.add_person('staff', *local_to_world(P1[0], P1[1], y1, 0.4, -2.2), y1, z=22.0)
    ctx.add_person('stand', *local_to_world(P1[0], P1[1], y1, -0.4, -2.6), y1, z=22.0)
    ctx.add_person('staff', *local_to_world(P2[0], P2[1], y2, 0.4, 2.0), y2 + PI, z=4.0)
    ctx.point_light('zne_launch_base', local_to_world(P1[0], P1[1], y1, 3.0, -4.5) + (3.2,), 2500, color=(1.0, 0.8, 0.55), col=LIGHTS)
    ctx.point_light('zne_landing', local_to_world(P2[0], P2[1], y2, 0.0, 3.2) + (6.5,), 2000, color=(1.0, 0.8, 0.55), col=LIGHTS)
    ctx.block_rect(*_rect_of(P1, y1, -2.0, -4.2, 4.4, 2.4))
    ctx.block_rect(*_rect_of(P2, y2, -2.0, -2.4, 4.4, 4.2))
    ctx.block_circle(*local_to_world(P2[0], P2[1], y2, 0.0, -9.0), 1.6)


def _rect_of(P, yaw, x0, y0, x1, y1):
    pts = [local_to_world(P[0], P[1], yaw, x, y) for x in (x0, x1) for y in (y0, y1)]
    return (min(p[0] for p in pts), min(p[1] for p in pts), max(p[0] for p in pts), max(p[1] for p in pts))


# ----------------------------------------------------------------------------------------------------------------------
# Amusement Park
# ----------------------------------------------------------------------------------------------------------------------
def horse(mb, x, y, z, yaw, body, saddle):
    """A carousel horse centred at (x, y, z) (the middle of its body), head towards the front of `yaw`."""
    with mb.at(x, y, z, rot_z=yaw):
        mb.sphere((0, 0, 0), 1.0, body, segs=12, rings=7, scale=(0.2, 0.62, 0.26))
        mb.tube((0, -0.45, 0.1), (0, -0.7, 0.55), 0.12, body, segs=8, r_end=0.09)
        mb.sphere((0, -0.82, 0.6), 1.0, body, segs=10, rings=6, scale=(0.09, 0.24, 0.11))
        mb.box((0, -0.62, 0.55), (0.04, 0.3, 0.32), saddle)
        for sx in (-1, 1):
            mb.tube((sx * 0.1, -0.35, -0.1), (sx * 0.1, -0.62, -0.42), 0.045, body, segs=5)
            mb.tube((sx * 0.1, -0.62, -0.42), (sx * 0.1, -0.5, -0.66), 0.04, body, segs=5)
            mb.tube((sx * 0.1, 0.38, -0.1), (sx * 0.1, 0.62, -0.62), 0.05, body, segs=5)
        mb.tube((0, 0.6, 0.08), (0, 0.85, -0.35), 0.06, saddle, segs=5, r_end=0.02)
        mb.box((0, 0.0, 0.25), (0.34, 0.42, 0.06), saddle)


def carousel(mb, ctx, C, night):
    cx, cy = C
    with mb.at(cx, cy, 0.0):
        mb.lathe([(7.9, 0.02), (7.9, 0.55), (7.6, 0.6)], (0, 0, 0), 'paint:#5b1f3a', segs=48)
        mb.disc((0, 0, 0.6), 7.6, 'deck', segs=48)
        bulbs_poly(mb, ring_pts((0, 0), 7.95, 0.32, 64), 0.45, 0.05, 'bulb_warm', closed=True)
        for k in range(3):
            mb.box((0, -8.05 - k * 0.3, 0.1 + k * 0.15), (2.4, 0.3, 0.2 + k * 0.3), 'paint:#5b1f3a')
        mb.cyl((0, 0, 0.6), 1.3, 4.6, 'rides.mirror', segs=24)
        for z in (0.6, 2.8, 5.0):
            mb.cyl((0, 0, z), 1.38, 0.22, 'metalc:#c9a24a', segs=24)
        # poles and horses
        for ring, n, off in ((6.0, 16, 0.0), (4.4, 12, 0.13)):
            for k in range(n):
                a = 2 * PI * k / n + off
                px, py = ring * math.cos(a), ring * math.sin(a)
                mb.tube((px, py, 0.6), (px, py, 5.2), 0.035, 'metalc:#d4af37', segs=6)
                hz = 0.6 + 1.25 + 0.3 * math.sin(k * 1.9)
                yaw = a + PI
                body = ('paint:#f4efe6', 'paint:#f4efe6', 'paint:#2a1d14', 'paint:#8a5a33')[k % 4]
                horse(mb, px, py, hz, yaw, body, 'paint:' + ('#c8102e', '#1f4fa0', '#d4af37', '#2a7a4a')[k % 4])
                if ctx.rng(f'car{ring}{k}').random() < 0.55:
                    ctx.add_person('sit', cx + px, cy + py, yaw, z=hz + 0.3, tag='carousel')
        # canopy: alternating red / white panels, a valance with bulbs, a lit ceiling with bulb spokes
        Rc, z0, z1 = 8.3, 5.4, 7.7
        n = 24
        for k in range(n):
            a0, a1 = 2 * PI * k / n, 2 * PI * (k + 1) / n
            m = 'paint:#c8102e' if k % 2 else 'paint:#f4efe6'
            mb.add([(Rc * math.cos(a0), Rc * math.sin(a0), z0), (Rc * math.cos(a1), Rc * math.sin(a1), z0), (0, 0, z1)], [(0, 1, 2)], m)
            mb.add([(Rc * math.cos(a0), Rc * math.sin(a0), z0 - 0.75), (Rc * math.cos(a1), Rc * math.sin(a1), z0 - 0.75), (Rc * math.cos(a1), Rc * math.sin(a1), z0), (Rc * math.cos(a0), Rc * math.sin(a0), z0)], [(0, 1, 2, 3)], 'metalc:#c9a24a' if k % 2 else 'paint:#5b1f3a')
            am = (a0 + a1) / 2
            mb.add([(Rc * math.cos(a0), Rc * math.sin(a0), z0 - 0.75), (Rc * math.cos(am), Rc * math.sin(am), z0 - 1.05), (Rc * math.cos(a1), Rc * math.sin(a1), z0 - 0.75)], [(0, 1, 2)], 'paint:#c8102e')
        mb.disc((0, 0, z0 - 0.02), Rc - 0.05, 'paint:#2a1830' if night else 'paint:#f4efe6', segs=48)
        bulbs_poly(mb, ring_pts((0, 0), Rc + 0.03, z0 - 0.06, 72), 0.4, 0.055, 'bulb_warm', closed=True)
        bulbs_poly(mb, ring_pts((0, 0), Rc + 0.03, z0 - 0.7, 72), 0.4, 0.055, 'bulb_warm', closed=True)
        for k in range(12):
            a = 2 * PI * k / 12
            bulbs_poly(mb, [(1.6 * math.cos(a), 1.6 * math.sin(a), z0 - 0.08), ((Rc - 0.4) * math.cos(a), (Rc - 0.4) * math.sin(a), z0 - 0.08)], 0.55, 0.05, 'bulb_warm')
        mb.cyl((0, 0, z1 - 0.2), 0.5, 0.6, 'metalc:#c9a24a', segs=12)
        mb.sphere((0, 0, z1 + 0.6), 0.3, 'metalc:#d4af37', segs=10, rings=6)
        mb.tube((0, 0, z1 + 0.6), (0, 0, z1 + 2.0), 0.03, 'steel', segs=4)
        mb.add([(0, 0, z1 + 2.0), (0.0, 0.9, z1 + 1.8), (0, 0, z1 + 1.5)], [(0, 1, 2)], 'tarp:#ffb020')
        # fence ring with a gate to the south
        pts = [(9.2 * math.cos(a), 9.2 * math.sin(a), 0.0) for a in [(-PI / 2 + 0.17) + (2 * PI - 0.34) * i / 40 for i in range(41)]]
        railing(mb, pts, h=0.95, mat='metalc:#c9a24a', post=2.0)
    sign_pos = (cx, cy - Rc - 0.05, z0 - 0.62)
    ctx.text('CARUSEL', sign_pos, 0.42, 'emit:#ffe7a8:9', rot_z=0.0, col=SIGNS, font_name='black')


def chair_swing(mb, ctx, C, night):
    cx, cy = C
    with mb.at(cx, cy, 0.0):
        mb.cyl((0, 0, 0.02), 3.6, 0.5, 'paint:#1f2a5a', segs=32)
        mb.cyl((0, 0, 0.52), 0.95, 15.0, 'paint:#2b3a7a', segs=20, r_top=0.6)
        for k in range(6):
            a = 2 * PI * k / 6
            mb.tube((0.98 * math.cos(a), 0.98 * math.sin(a), 0.6), (0.63 * math.cos(a), 0.63 * math.sin(a), 15.4), 0.04, NEON[k % 4], segs=4)
        zc = 15.6
        mb.cyl((0, 0, zc - 0.3), 5.8, 0.6, 'paint:#ffb020', segs=36)
        n = 20
        for k in range(n):
            a0, a1 = 2 * PI * k / n, 2 * PI * (k + 1) / n
            m = 'paint:#1f6fd0' if k % 2 else 'paint:#ffd21f'
            mb.add([(6.2 * math.cos(a0), 6.2 * math.sin(a0), zc + 0.3), (6.2 * math.cos(a1), 6.2 * math.sin(a1), zc + 0.3), (0, 0, zc + 2.6)], [(0, 1, 2)], m)
        bulbs_poly(mb, ring_pts((0, 0), 6.25, zc + 0.25, 60), 0.35, 0.06, 'bulb_warm', closed=True)
        bulbs_poly(mb, ring_pts((0, 0), 5.85, zc - 0.32, 60), 0.35, 0.06, 'bulb_cool', closed=True)
        mb.sphere((0, 0, zc + 2.7), 0.3, 'metalc:#d4af37', segs=10, rings=6)
        L, tilt = 7.5, math.radians(40)
        for k in range(24):
            a = 2 * PI * k / 24
            ca, sa = math.cos(a), math.sin(a)
            r1 = 5.5 + L * math.sin(tilt)
            z1 = zc - 0.3 - L * math.cos(tilt)
            tx, ty = -sa, ca
            for s in (-0.22, 0.22):
                mb.tube((5.5 * ca + tx * s, 5.5 * sa + ty * s, zc - 0.3), (r1 * ca + tx * s, r1 * sa + ty * s, z1 + 0.6), 0.012, 'chrome', segs=3)
            with mb.at(r1 * ca, r1 * sa, z1, rot_z=a + PI):
                mb.box((0, 0, 0.0), (0.5, 0.45, 0.07), 'plastic:' + FEST[k % 6])
                mb.box((0, 0.22, 0.3), (0.5, 0.05, 0.55), 'plastic:' + FEST[k % 6])
                mb.tube((-0.25, -0.25, 0.25), (0.25, -0.25, 0.25), 0.02, 'chrome', segs=4)
                mb.tube((-0.15, -0.3, -0.35), (0.15, -0.3, -0.35), 0.02, 'chrome', segs=4)
            if k % 3 != 2:
                ctx.add_person('sit', cx + r1 * ca, cy + r1 * sa, a + PI, z=z1 + 0.04, tag='swing')
        pts = [(12.0 * math.cos(a), 12.0 * math.sin(a), 0.0) for a in [(-2.2 + 0.15) + (2 * PI - 0.3) * i / 48 for i in range(49)]]
        railing(mb, pts, h=1.1, mat='paint:#1f2a5a', post=2.2)
    ctx.text('SWING', (cx + 6.2 * math.cos(-PI / 2), cy - 6.25, zc - 0.25), 0.4, 'emit:#ffffff:8', rot_z=0.0, col=SIGNS, font_name='black')


def bumper_cars(mb, ctx, C, night):
    cx, cy = C
    W, D, Hr = 20.0, 13.0, 5.0
    with mb.at(cx, cy, 0.0):
        mb.box((0, 0, 0.15), (W, D, 0.26), 'paint:#2a2c33')
        mb.box((0, 0, 0.29), (W - 0.6, D - 0.6, 0.02), 'steel')
        for (bx, by, sx, sy) in ((0, -D / 2 + 0.2, W - 0.4, 0.3), (0, D / 2 - 0.2, W - 0.4, 0.3), (-W / 2 + 0.2, 0, 0.3, D - 0.4), (W / 2 - 0.2, 0, 0.3, D - 0.4)):
            mb.box((bx, by, 0.5), (sx, sy, 0.4), 'stripes:#ffd21f:#14161c:0.4:45')
        for px in (-W / 2, 0.0, W / 2):
            for py in (-D / 2, D / 2):
                mb.truss((px, py, 0.3), (px, py, Hr), 0.4, 'metal', chord=0.03, lace=0.014)
        mb.box((0, 0, Hr + 0.2), (W + 0.6, D + 0.6, 0.4), 'paint:#1a1b22')
        mb.box((0, 0, Hr + 0.85), (W + 1.0, D + 1.0, 0.1), 'paint:#2a2c33')
        for i in range(11):
            x = -W / 2 + 0.6 + i * (W - 1.2) / 10
            mb.box((x, 0, Hr - 0.02), (0.08, D - 0.8, 0.05), 'emit:#bfe3ff:6' if night else 'metal_dark')
        for j in range(7):
            y = -D / 2 + 0.6 + j * (D - 1.2) / 6
            mb.box((0, y, Hr - 0.04), (W - 0.8, 0.06, 0.05), 'metal_dark')
        mb.box((0, -D / 2 - 0.35, Hr + 0.6), (W + 1.0, 0.12, 1.5), 'paint:#c8102e')
        bulbs_poly(mb, [(-W / 2 - 0.5, -D / 2 - 0.43, Hr - 0.1), (W / 2 + 0.5, -D / 2 - 0.43, Hr - 0.1)], 0.35, 0.06, 'bulb_warm')
        bulbs_poly(mb, [(-W / 2 - 0.5, -D / 2 - 0.43, Hr + 1.32), (W / 2 + 0.5, -D / 2 - 0.43, Hr + 1.32)], 0.35, 0.06, 'bulb_warm')
        for sx in (-1, 1):
            bulbs_poly(mb, [(sx * (W / 2 + 0.5), -D / 2 - 0.43, Hr - 0.1), (sx * (W / 2 + 0.5), -D / 2 - 0.43, Hr + 1.32)], 0.35, 0.06, 'bulb_warm')
        mb.box((0, D / 2 - 0.05, Hr / 2 + 0.3), (W, 0.08, Hr - 0.4), 'matte:#232634')
        mb.box((-W / 2 + 0.05, 0, Hr / 2 + 0.3), (0.08, D, Hr - 0.4), 'matte:#232634')
        rng = ctx.rng('bumper')
        for k in range(10):
            x = -W / 2 + 2.0 + rng.random() * (W - 4.0)
            y = -D / 2 + 2.0 + (k % 5) * (D - 4.0) / 4 + rng.uniform(-0.4, 0.4)
            x = -W / 2 + 2.0 + (k // 5) * 7.5 + (k % 5) * 1.6 + rng.uniform(-0.5, 0.5)
            yaw = rng.uniform(-PI, PI)
            col = 'paint:' + FEST[k % 6]
            with mb.at(x, y, 0.3, rot_z=yaw):
                mb.lathe([(0.0, 0.05), (1.05, 0.05), (1.12, 0.17), (1.05, 0.3), (0.0, 0.3)], (0, 0, 0), 'rubber', segs=16)
                mb.box((0, 0.05, 0.5), (1.15, 1.6, 0.4), col)
                mb.box((0, 0.45, 0.85), (1.0, 0.5, 0.45), col)
                mb.tube((0, -0.35, 0.6), (0, -0.2, 0.95), 0.025, 'metal_dark', segs=4)
                mb.torus((0, -0.2, 0.95), 0.16, 0.02, 'rubber', segs=12, rsegs=4)
                mb.tube((0, 0.75, 0.7), (0, 0.75, Hr - 0.35), 0.025, 'steel', segs=4)
                octa(mb, (0, 0.75, Hr - 0.4), 0.06, 'emit:#bfe3ff:30')
            wx, wy = cx + x, cy + y
            if k != 3:
                ctx.add_person('sit', *local_to_world(wx, wy, yaw, 0.0, 0.15), yaw, z=0.3 + 0.72, tag='bumper')
    ctx.text('BUMPER CARS', (cx, cy - D / 2 - 0.45, Hr + 0.25), 0.8, 'neon:#ffe17a:12', rot_z=0.0, col=SIGNS, font_name='black')


def drop_tower(mb, ctx, C, night):
    cx, cy = C
    Ht, zr = 32.0, 24.0
    with mb.at(cx, cy, 0.0):
        mb.cyl((0, 0, 0.02), 3.6, 0.55, 'paint:#14161c', segs=8)
        mb.truss((0, 0, 0.55), (0, 0, Ht), 1.5, 'paint:#e9e6df', chord=0.08, lace=0.035, bay=1.2)
        for sx in (-1, 1):
            for sy in (-1, 1):
                mb.tube((sx * 0.78, sy * 0.78, 0.6), (sx * 0.78, sy * 0.78, Ht), 0.03, NEON[(sx + 1) // 2 + (sy + 1)], segs=4)
        mb.box((0, 0, Ht + 1.0), (2.4, 2.4, 2.0), 'paint:#c8102e')
        bulbs_poly(mb, [(-1.25, -1.25, Ht + 2.05), (1.25, -1.25, Ht + 2.05), (1.25, 1.25, Ht + 2.05), (-1.25, 1.25, Ht + 2.05)], 0.25, 0.05, 'bulb_warm', closed=True)
        octa(mb, (0, 0, Ht + 2.3), 0.14, 'emit:#ff2a1a:30')
        mb.cyl((0, 0, zr - 0.2), 2.6, 0.45, 'paint:#ffb020', segs=24)
        mb.torus((0, 0, zr - 0.2), 2.6, 0.06, 'neon:#ff3d9a:12', segs=32, rsegs=5)
        for k in range(12):
            a = 2 * PI * k / 12
            with mb.at(2.35 * math.cos(a), 2.35 * math.sin(a), zr, rot_z=a + PI / 2):
                mb.box((0, 0, -0.3), (0.5, 0.5, 0.1), 'plastic:#1d1d22')
                mb.box((0, 0.24, 0.2), (0.5, 0.1, 0.95), 'plastic:#1d1d22')
                mb.box((0, -0.05, 0.6), (0.44, 0.3, 0.14), 'paint:#ffb020')
            if k % 3 != 0:
                ctx.add_person('sit', cx + 2.45 * math.cos(a), cy + 2.45 * math.sin(a), a + PI / 2, z=zr - 0.22, tag='drop')
        pts = [(6.0 * math.cos(a), 6.0 * math.sin(a), 0.0) for a in [(PI + 0.25) + (2 * PI - 0.5) * i / 24 for i in range(25)]]
        railing(mb, pts, h=1.1, mat='paint:#14161c', post=2.0)
    ctx.text('DROP', (cx, cy - 1.22, Ht + 0.7), 0.75, 'emit:#ffffff:8', rot_z=0.0, col=SIGNS, font_name='black')


def stall(mb, ctx, X, Y, yaw, label, kind, colours, night):
    a, b = colours
    with mb.at(X, Y, 0.0, rot_z=yaw):
        mb.box((0, 0, 0.06), (4.0, 3.0, 0.12), 'deck')
        for sx in (-1, 1):
            for sy in (-1, 1):
                mb.tube((sx * 1.95, sy * 1.45, 0.12), (sx * 1.95, sy * 1.45, 2.7), 0.05, 'paint:' + a, segs=6)
        mb.box((0, 1.46, 1.4), (4.0, 0.06, 2.6), 'matte:#1f2230')
        for sx in (-1, 1):
            mb.box((sx * 1.97, 0.2, 1.4), (0.05, 2.5, 2.6), 'stripes:%s:%s:0.25:0' % ('#ffffff', a))
        mb.box_base((0, -1.25, 0.12), (3.9, 0.45, 0.95), 'paint:' + a)
        mb.box((0, -1.25, 1.1), (4.0, 0.6, 0.06), 'wood_light')
        mb.box((0, 0, 2.75), (4.2, 3.2, 0.1), 'paint:' + a)
        stripes = 'stripes:#ffffff:%s:0.33:%d' % (b, round(math.degrees(yaw)))
        mb.add([(-2.1, -1.55, 2.75), (2.1, -1.55, 2.75), (2.1, -2.7, 2.2), (-2.1, -2.7, 2.2)], [(0, 1, 2, 3)], stripes)
        for k in range(8):
            x0 = -2.1 + k * 0.525
            mb.add([(x0, -2.7, 2.2), (x0 + 0.525, -2.7, 2.2), (x0 + 0.2625, -2.72, 1.95)], [(0, 1, 2)], 'paint:' + (b if k % 2 else '#ffffff'))
        bulbs_poly(mb, [(-2.1, -2.74, 2.16), (2.1, -2.74, 2.16)], 0.3, 0.05, 'bulb_warm')
        for sx in (-1, 1):
            bulbs_poly(mb, [(sx * 1.95, -1.52, 0.4), (sx * 1.95, -1.52, 2.65)], 0.3, 0.05, 'bulb_warm')
        mb.box((0, -1.5, 3.15), (3.4, 0.08, 0.7), 'paint:#14161c')
        mb.box((0, 0.6, 2.62), (3.6, 1.4, 0.03), 'emit:#fff1d6:6' if night else 'matte:#f4f1ea')
        # goods on the back wall
        prize = ['#f7a8c8', '#8fd3ff', '#ffe08a', '#b9f2a1', '#d6b8ff', '#ff9e7a', '#ffffff', '#c8102e']
        if kind == 'prizes':
            for row, z in enumerate((1.25, 1.75, 2.25)):
                mb.box((0, 1.25, z - 0.03), (3.7, 0.35, 0.05), 'wood')
                for i in range(9):
                    mb.sphere((-1.6 + i * 0.4, 1.25, z + 0.15), 0.15 + 0.03 * ((i + row) % 2), 'plastic:' + prize[(i + row * 3) % 8], segs=8, rings=5)
            for i in range(7):
                mb.sphere((-1.5 + i * 0.5, -1.45, 2.35), 0.18, 'plastic:' + prize[(i * 3) % 8], segs=8, rings=5)
        elif kind == 'targets':
            for row in range(3):
                for i in range(7):
                    with mb.at(-1.5 + i * 0.5, 1.4, 1.3 + row * 0.45):
                        mb.add(*_disc_y(0.16, -0.02, 14), 'paint:#ffffff')
                        mb.add(*_disc_y(0.1, -0.03, 12), 'paint:#c8102e')
                        mb.add(*_disc_y(0.04, -0.04, 8), 'paint:#14161c')
            for i in range(3):
                mb.tube((-0.8 + i * 0.8, -1.3, 1.16), (-0.8 + i * 0.8, -0.6, 1.2), 0.03, 'metal_dark', segs=5)
        else:
            mb.box((0, 1.35, 1.8), (3.6, 0.1, 1.6), 'wood_dark')
            for i in range(24):
                mb.sphere((-1.6 + (i % 8) * 0.45, 1.22, 1.2 + (i // 8) * 0.5), 0.15, 'plastic:' + FEST[(i * 5) % 6], segs=8, rings=5)
    sign(ctx, X, Y, yaw, 0.0, -1.56, 2.94, label, 0.42, 'emit:#ffe7a8:9')
    ctx.add_person('staff', *local_to_world(X, Y, yaw, 0.3, 0.1), yaw)
    for i, lx in enumerate((-1.0, 0.7)):
        ctx.add_person('stand', *local_to_world(X, Y, yaw, lx, -2.0 - 0.3 * i), yaw + PI + 0.2 * (i - 0.5))


def kiosk(mb, ctx, X, Y, yaw, colour, night, label='BILETE'):
    win = 'rides.litglass' if night else 'glass'
    with mb.at(X, Y, 0.0, rot_z=yaw):
        mb.box_base((0, 0, 0.05), (2.0, 2.0, 1.05), 'paint:' + colour)
        mb.box_base((0, 0, 1.1), (2.0, 2.0, 1.1), win)
        for sx in (-0.98, 0.98):
            for sy in (-0.98, 0.98):
                mb.tube((sx, sy, 1.1), (sx, sy, 2.2), 0.05, 'paint:' + colour, segs=5)
        mb.add([(-1.3, -1.3, 2.2), (1.3, -1.3, 2.2), (1.3, 1.3, 2.2), (-1.3, 1.3, 2.2), (0, 0, 3.3)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 'stripes:#ffffff:%s:0.3:%d' % (colour, round(math.degrees(yaw))))
        mb.sphere((0, 0, 3.35), 0.12, 'metalc:#d4af37', segs=8, rings=5)
        bulbs_poly(mb, [(-1.3, -1.3, 2.18), (1.3, -1.3, 2.18), (1.3, 1.3, 2.18), (-1.3, 1.3, 2.18)], 0.3, 0.05, 'bulb_warm', closed=True)
        mb.box((0, -1.08, 1.12), (1.6, 0.35, 0.05), 'wood_light')
        mb.box((0, -1.05, 2.5), (1.8, 0.08, 0.45), 'paint:#14161c')
    sign(ctx, X, Y, yaw, 0.0, -1.1, 2.37, label, 0.3, 'emit:#ffe7a8:9')
    ctx.add_person('staff', *local_to_world(X, Y, yaw, 0.0, 0.2), yaw)


def cart(mb, ctx, X, Y, yaw, kind, night):
    with mb.at(X, Y, 0.0, rot_z=yaw):
        body = 'paint:#f7a8c8' if kind == 'floss' else 'paint:#c8102e'
        mb.box_base((0, 0, 0.35), (1.7, 0.85, 0.75), body)
        mb.box((0, -0.43, 0.75), (1.6, 0.02, 0.4), 'paint:#ffffff')
        for sx in (-1, 1):
            mb.tube((sx * 0.6, -0.48, 0.35), (sx * 0.6, -0.55, 0.35), 0.33, 'paint:#ffffff', segs=14, caps=True)
            mb.tube((sx * 0.6, 0.48, 0.35), (sx * 0.6, 0.55, 0.35), 0.33, 'paint:#ffffff', segs=14, caps=True)
        mb.box((0, 0, 1.12), (1.75, 0.9, 0.05), 'chrome')
        if kind == 'floss':
            mb.lathe([(0.05, 0.0), (0.42, 0.05), (0.45, 0.35), (0.4, 0.36)], (0.25, 0, 1.15), 'chrome', segs=16)
            for i in range(5):
                mb.tube((-0.6 + i * 0.12, 0.25, 1.15), (-0.6 + i * 0.12, 0.25, 1.7), 0.01, 'wood_light', segs=3)
                mb.sphere((-0.6 + i * 0.12, 0.25, 1.82), 0.14, 'plastic:#ff9ccf' if i % 2 else 'plastic:#9fd8ff', segs=8, rings=5)
        else:
            mb.box_base((0, 0, 1.15), (1.2, 0.7, 0.8), 'glass')
            mb.box_base((0, 0, 1.17), (1.1, 0.6, 0.35), 'matte:#f3d36b')
            mb.box_base((0, 0, 1.95), (1.3, 0.8, 0.12), 'paint:#c8102e')
        mb.tube((0.75, 0.3, 1.15), (0.75, 0.3, 2.6), 0.025, 'chrome', segs=5)
        n = 12
        for k in range(n):
            a0, a1 = 2 * PI * k / n, 2 * PI * (k + 1) / n
            mb.add([(0.75 + 1.1 * math.cos(a0), 0.3 + 1.1 * math.sin(a0), 2.25), (0.75 + 1.1 * math.cos(a1), 0.3 + 1.1 * math.sin(a1), 2.25), (0.75, 0.3, 2.65)], [(0, 1, 2)], 'paint:' + ('#ffffff' if k % 2 else ('#f7a8c8' if kind == 'floss' else '#ffd21f')))
        bulbs_poly(mb, ring_pts((0.75, 0.3), 1.1, 2.22, 24), 0.3, 0.04, 'bulb_warm', closed=True)
        mb.box((0, -0.47, 0.95), (1.4, 0.03, 0.28), 'paint:#14161c')
    sign(ctx, X, Y, yaw, 0.0, -0.5, 0.86, 'VATĂ DE ZAHĂR' if kind == 'floss' else 'POPCORN', 0.17, 'emit:#ffe7a8:8', font='bold')
    ctx.add_person('staff', *local_to_world(X, Y, yaw, -0.2, 0.9), yaw)
    for i in range(3):
        ctx.add_person('queue', *local_to_world(X, Y, yaw, -0.3 + i * 0.1, -1.1 - i * 0.75), yaw + PI)


def amusement(ctx):
    mb = ctx.builder('rides_amusement')
    rb = ctx.builder('rides_amusement_rides')
    night = ctx.night
    X0, Y0, X1, Y1 = ctx.rect_world(ctx.decor_id('amusement'))      # -140, 185, -75, 235
    FS = Y0 + 9.0                                                  # the south fence, clear of the promenade and the ATM
    AX = -105.0
    carousel(rb, ctx, (-108.0, 209.0), night)
    chair_swing(rb, ctx, (-88.0, 222.0), night)
    bumper_cars(rb, ctx, (-127.0, 224.0), night)
    drop_tower(rb, ctx, (-82.0, 201.0), night)
    # game stalls along the west fence, facing east
    for i, (label, kind, cols) in enumerate((('TIR', 'targets', ('#1f4fa0', '#c8102e')), ('PREMII', 'prizes', ('#c8102e', '#ffd21f')),
                                             ('JOCURI', 'balloons', ('#2a7a4a', '#ffb020')), ('DARTS', 'balloons', ('#5b1f3a', '#3de0ff')))):
        stall(mb, ctx, X0 + 3.5, FS + 4.5 + i * 4.4, PI / 2, label, kind, cols, night)
    kiosk(mb, ctx, AX - 7.0, FS + 2.6, 0.0, '#c8102e', night)
    kiosk(mb, ctx, AX + 7.0, FS + 2.6, 0.0, '#1f4fa0', night)
    cart(mb, ctx, -96.0, FS + 5.5, 0.3, 'floss', night)
    cart(mb, ctx, -121.0, FS + 6.0, -0.25, 'popcorn', night)
    # perimeter fence and the arch
    fz = 0.0
    fence = 'paint:#1d2b4a'
    railing(mb, [(AX + 4.6, FS, fz), (X1 - 0.6, FS, fz), (X1 - 0.6, Y1 - 0.6, fz), (X0 + 0.6, Y1 - 0.6, fz), (X0 + 0.6, FS, fz), (AX - 4.6, FS, fz)], h=1.2, mat=fence, post=2.5)
    with mb.at(AX, FS, 0.0):
        for sx in (-1, 1):
            mb.truss((sx * 4.5, 0, 0.05), (sx * 4.5, 0, 7.0), 0.8, 'paint:#ecebe6', chord=0.05, lace=0.025)
            mb.box((sx * 4.5, 0, 0.15), (1.2, 1.2, 0.3), 'concrete')
            bulbs_poly(mb, [(sx * 4.5 - 0.42, -0.42, 0.4), (sx * 4.5 - 0.42, -0.42, 7.0)], 0.3, 0.05, 'bulb_warm')
            bulbs_poly(mb, [(sx * 4.5 + 0.42, -0.42, 0.4), (sx * 4.5 + 0.42, -0.42, 7.0)], 0.3, 0.05, 'bulb_warm')
        mb.torus((0, 0, 7.0), 4.5, 0.18, 'paint:#ecebe6', segs=40, rsegs=8, arc=PI, axis='Y')
        bulbs_poly(mb, [(4.5 * math.cos(t), -0.25, 7.0 + 4.5 * math.sin(t)) for t in [PI * i / 40 for i in range(41)]], 0.35, 0.06, 'bulb_warm')
        mb.box((0, 0, 8.4), (8.2, 0.25, 1.5), 'paint:#14213d')
        mb.box((0, -0.14, 8.4), (8.3, 0.04, 1.6), 'neon:#ff3d9a:10')
        mb.box((0, 0, 7.2), (9.4, 0.4, 0.4), 'paint:#ecebe6')
    sign(ctx, AX, FS, 0.0, 0.0, -0.2, 8.05, 'AMUSEMENT PARK', 0.68, 'neon:#ffb020:13')
    sign(ctx, AX, FS, 0.0, 0.0, 0.2, 8.05, 'AMUSEMENT PARK', 0.68, 'neon:#ffb020:13', rot=PI)
    # festoon poles and garlands
    poles = [(-129.0, 197.0), (-117.0, 201.0), (-99.0, 203.5), (-93.0, 197.5), (-120.0, 216.0), (-98.0, 217.0)]
    for (x, y) in poles:
        mb.box((x, y, 0.15), (0.5, 0.5, 0.3), 'concrete')
        mb.tube((x, y, 0.3), (x, y, 6.2), 0.07, 'paint:#1d2b4a', segs=8)
        mb.sphere((x, y, 6.3), 0.22, 'bulb_warm' if night else 'glass', segs=8, rings=5)
    links = [(0, 1), (1, 2), (2, 3), (1, 4), (4, 5), (5, 2), (0, 4), (3, 5)]
    for i, j in links:
        a, b = poles[i], poles[j]
        garland(mb, (a[0], a[1], 5.8), (b[0], b[1], 5.8), sag=0.9, spacing=0.75)
    garland(mb, (AX - 4.5, FS, 6.8), (poles[0][0], poles[0][1], 5.8), sag=0.7, spacing=0.75)
    garland(mb, (AX + 4.5, FS, 6.8), (poles[3][0], poles[3][1], 5.8), sag=0.7, spacing=0.75)
    garland(mb, (-108.0, 209.0, 9.0), (poles[1][0], poles[1][1], 5.8), sag=0.5, spacing=0.75)
    garland(mb, (-108.0, 209.0, 9.0), (poles[2][0], poles[2][1], 5.8), sag=0.5, spacing=0.75)
    # bins, benches, a generator
    for (x, y) in ((-112.0, 199.5), (-100.5, 210.0), (-124.0, 208.0), (-93.0, 208.0)):
        mb.cyl((x, y, 0.0), 0.3, 0.95, 'plastic:#2a7a4a', segs=12)
        mb.cyl((x, y, 0.95), 0.32, 0.06, 'metal_dark', segs=12)
    for (x, y, a) in ((-125.0, 212.5, 0.0), (-96.0, 211.5, PI / 2), (-115.0, 203.0, PI)):
        with mb.at(x, y, 0.0, rot_z=a):
            mb.box((0, 0, 0.44), (1.8, 0.42, 0.06), 'wood')
            mb.box((0, 0.19, 0.75), (1.8, 0.05, 0.4), 'wood')
            for sx in (-0.75, 0.75):
                mb.box((sx, 0, 0.22), (0.06, 0.4, 0.44), 'metal_dark')
        ctx.add_person('sit', *local_to_world(x, y, a, -0.4, 0.0), a + PI, z=0.47)
        ctx.add_person('sit', *local_to_world(x, y, a, 0.45, 0.0), a + PI, z=0.47)
    mb.box_base((X1 - 4.0, Y1 - 3.0, 0.0), (3.0, 1.3, 1.6), 'container:#d9a33b:0')
    mb.polyline([(X1 - 5.5, Y1 - 3.0, 0.04), (-88.0, 233.0, 0.04), (-88.0, 222.0, 0.04)], 0.04, 'rubber', segs=5)
    mb.build(ctx.col(COL))
    rb.build(ctx.col(COL))
    # queues and the crowd
    ctx.queue(-108.0, 199.0, PI, 7, seed='car-q')
    ctx.queue(-97.5, 213.0, yaw_towards(-97.5, 213.0, -88.0, 222.0), 9, seed='swing-q')
    ctx.queue(-127.0, 216.5, PI, 8, seed='bump-q')
    ctx.queue(-88.6, 201.0, PI / 2, 8, seed='drop-q')
    ctx.queue(AX - 7.0, FS + 0.9 - 0.0, PI, 5, seed='tk1')
    ctx.queue(AX + 7.0, FS + 0.9, PI, 5, seed='tk2')
    for (x, y, a) in ((-108.0, 200.6, 0.0), (-88.0, 210.5, 0.0), (-117.0, 217.0, PI), (-88.0, 201.0, -PI / 2), (AX + 1.6, FS + 0.6, 0.0)):
        ctx.add_person('staff' if (x, y) != (AX + 1.6, FS + 0.6) else 'security', x, y, a)
    ctx.add_person('security', AX - 1.6, FS + 0.6, 0.0)
    excl = [(-108.0, 209.0, 9.6), (-88.0, 222.0, 12.6), (-82.0, 201.0, 6.6), (-96.0, FS + 5.5, 1.8), (-121.0, FS + 6.0, 1.8)] + [(x, y, 0.6) for (x, y) in poles]
    rects = [(-137.6, 217.0, -116.4, 231.6), (X0, FS, X0 + 6.5, FS + 19.0), (AX - 8.4, FS, AX - 5.6, FS + 3.8), (AX + 5.6, FS, AX + 8.4, FS + 3.8), (X1 - 6.0, Y1 - 4.5, X1, Y1)]
    rng = ctx.rng('amusement-crowd')
    placed = 0
    tries = 0
    while placed < 90 and tries < 5000:
        tries += 1
        x, y = rng.uniform(X0 + 1.5, X1 - 1.5), rng.uniform(FS + 1.0, Y1 - 1.5)
        if any((x - cx) ** 2 + (y - cy) ** 2 < r * r for cx, cy, r in excl):
            continue
        if any(a0 < x < a1 and b0 < y < b1 for a0, b0, a1, b1 in rects):
            continue
        k = 'walk' if rng.random() < 0.6 else 'stand'
        ctx.add_person(k, x, y, rng.uniform(-PI, PI))
        placed += 1
    # lights
    ctx.point_light('am_carousel', (-108.0, 209.0, 4.6), 5000, color=(1.0, 0.78, 0.5), radius=0.6, col=LIGHTS)
    ctx.point_light('am_swing', (-88.0, 222.0, 13.0), 9000, color=(1.0, 0.85, 0.65), radius=0.5, col=LIGHTS)
    ctx.area('am_bumper_a', (-132.0, 224.0, 4.7), (-132.0, 224.0, 0.0), 2500, color=(0.85, 0.92, 1.0), size=(6.0, 8.0), col=LIGHTS)
    ctx.area('am_bumper_b', (-122.0, 224.0, 4.7), (-122.0, 224.0, 0.0), 2500, color=(0.85, 0.92, 1.0), size=(6.0, 8.0), col=LIGHTS)
    ctx.point_light('am_drop', (-82.0, 197.0, 5.0), 3000, color=(1.0, 0.6, 0.85), col=LIGHTS)
    ctx.point_light('am_stalls', (X0 + 7.0, FS + 11.0, 4.2), 5000, color=(1.0, 0.8, 0.55), radius=0.4, col=LIGHTS)
    ctx.point_light('am_arch', (AX, FS + 2.0, 5.5), 5000, color=(1.0, 0.8, 0.55), radius=0.4, col=LIGHTS)
    ctx.point_light('am_plaza_a', (-117.0, 201.0, 6.0), 4000, color=(1.0, 0.8, 0.55), col=LIGHTS)
    ctx.point_light('am_plaza_b', (-98.0, 217.0, 6.0), 4000, color=(1.0, 0.8, 0.55), col=LIGHTS)
    if night:
        ctx.spot('am_drop_beam', (-82.0, 196.0, 0.6), (-82.0, 201.0, 30.0), 40000, color=(1.0, 0.3, 0.7), angle_deg=10, col=LIGHTS)
    # footprints of the rides (the whole park is blocked from the start)
    ctx.block_circle(-108.0, 209.0, 9.4)
    ctx.block_circle(-88.0, 222.0, 12.2)
    ctx.block_rect(-137.6, 217.0, -116.4, 231.6)
    ctx.block_circle(-82.0, 201.0, 6.2)


# ----------------------------------------------------------------------------------------------------------------------
# Hype Play
# ----------------------------------------------------------------------------------------------------------------------
def feather_flag(mb, x, y, yaw, colour, h=4.5):
    with mb.at(x, y, 0.0, rot_z=yaw):
        mb.cyl((0, 0, 0.0), 0.25, 0.08, 'metal_dark', segs=10)
        pts = [(0, 0, 0.08), (0, 0, h - 0.2), (0.25, 0, h + 0.1), (0.65, 0, h - 0.05)]
        mb.polyline(pts, 0.018, 'chrome', segs=4)
        prof = [(0.0, 0.6), (0.0, h - 0.2), (0.25, h + 0.1), (0.75, h - 0.15), (0.95, h - 1.2), (0.95, 1.4), (0.85, 0.6)]
        mb.add([(px + 0.03, 0.0, pz) for px, pz in prof], [tuple(range(len(prof)))], 'fabric:' + colour)


def hype(ctx):
    mb = ctx.builder('rides_hype')
    hb = ctx.builder('rides_hype_inflatable')
    night = ctx.night
    X0, Y0, X1, Y1 = ctx.rect_world(ctx.decor_id('hype'))          # 95, -205, 160, -85
    lamp = 'emit:#fff4e0:10' if night else 'matte:#e8e8e0'
    # --- entrance arch at the north end (facing the south alley) and flags
    AXc, AYc = 127.5, Y1 - 2.0
    with mb.at(AXc, AYc, 0.0, rot_z=PI):
        for sx in (-1, 1):
            mb.truss((sx * 5.0, 0, 0.05), (sx * 5.0, 0, 6.0), 0.5, 'paint:#14161c', chord=0.035, lace=0.016)
            mb.box((sx * 5.0, 0, 0.12), (1.0, 1.0, 0.24), 'concrete')
        mb.truss((-5.25, 0, 6.0), (5.25, 0, 6.0), 0.5, 'paint:#14161c', chord=0.035, lace=0.016)
        mb.box((0, 0, 7.05), (10.4, 0.3, 1.6), 'paint:#14161c')
        for z in (6.22, 7.88):
            mb.box((0, -0.17, z), (10.4, 0.04, 0.06), 'neon:#7dff6a:13')
            mb.box((0, 0.17, z), (10.4, 0.04, 0.06), 'neon:#7dff6a:13')
    sign(ctx, AXc, AYc, PI, 0.0, -0.2, 6.6, 'HYPE PLAY', 0.95, 'neon:#ff3d9a:14', font='impact')
    sign(ctx, AXc, AYc, PI, 0.0, 0.2, 6.6, 'HYPE PLAY', 0.95, 'neon:#ff3d9a:14', rot=PI, font='impact')
    for i, x in enumerate((100.0, 108.0, 116.0, 139.0, 147.0, 155.0)):
        feather_flag(mb, x, Y1 - 1.5, 0.4 * (i % 3), FEST[i % 6])
    for i, y in enumerate((-110.0, -140.0, -170.0)):
        feather_flag(mb, X0 + 1.2, y, -PI / 2, FEST[(i + 2) % 6])
        feather_flag(mb, X1 - 1.2, y, PI / 2, FEST[(i + 4) % 6])
    # --- skate mini-ramp (along X)
    RX, RY, RW = 108.0, -104.0, 7.0
    prof = []
    Rq, hq = 2.4, 1.8
    fmax = math.acos((Rq - hq) / Rq)
    prof.append((-7.0, hq))
    for i in range(11):
        f = fmax * (1 - i / 10)
        prof.append((-3.2 - Rq * math.sin(f), Rq - Rq * math.cos(f)))
    for i in range(11):
        f = fmax * i / 10
        prof.append((3.2 + Rq * math.sin(f), Rq - Rq * math.cos(f)))
    prof.append((7.0, hq))
    with mb.at(RX, RY, 0.05):
        for a, b in zip(prof[:-1], prof[1:]):
            mb.add([(a[0], -RW / 2, a[1]), (b[0], -RW / 2, b[1]), (b[0], RW / 2, b[1]), (a[0], RW / 2, a[1])], [(3, 2, 1, 0)], 'paint:#3a3029')
        for sy in (-1, 1):
            poly = [(x, sy * RW / 2, z) for x, z in prof] + [(7.0, sy * RW / 2, 0.0), (-7.0, sy * RW / 2, 0.0)]
            mb.add(poly, [tuple(range(len(poly)))], 'matte:#1f6fd0' if sy < 0 else 'matte:#ff3d9a')
        for sx in (-1, 1):
            x = sx * (3.2 + Rq * math.sin(fmax))
            mb.tube((x, -RW / 2, hq + 0.03), (x, RW / 2, hq + 0.03), 0.035, 'chrome', segs=8)
            mb.box((sx * 6.3, 0, hq / 2), (1.4, RW, hq), 'matte:#2b2d33')
            railing(mb, [(sx * 6.95, -RW / 2, hq), (sx * 6.95, RW / 2, hq)], h=1.0, mat='steel')
    # --- pump track (a closed loop of rollers)
    PCX, PCY = 141.5, -106.0
    rings = []
    N = 140
    for i in range(N + 1):
        t = 2 * PI * i / N
        a, b = 12.0, 7.0
        x, y = a * math.cos(t), b * math.sin(t) * (1 + 0.25 * math.cos(2 * t))
        dx, dy = -a * math.sin(t), b * (math.cos(t) * (1 + 0.25 * math.cos(2 * t)) - 0.5 * math.sin(t) * math.sin(2 * t))
        ln = math.hypot(dx, dy)
        nx, ny = dy / ln, -dx / ln
        h = 0.2 + 0.5 * (0.5 + 0.5 * math.sin(12 * t))
        w = 1.25
        rings.append([(PCX + x + nx * (w + 1.0), PCY + y + ny * (w + 1.0), 0.03), (PCX + x + nx * w, PCY + y + ny * w, h),
                      (PCX + x - nx * w, PCY + y - ny * w, h), (PCX + x - nx * (w + 1.0), PCY + y - ny * (w + 1.0), 0.03)])
    mb.loft(rings, 'asphalt', smooth=False)
    # --- climbing tower
    CTX_, CTY = 103.5, -130.0
    with mb.at(CTX_, CTY, 0.0):
        mb.box((0, 0, 0.18), (9.0, 9.0, 0.3), 'plastic:#1f4fa0')
        mb.box_base((0, 0, 0.3), (4.0, 4.0, 11.5), 'matte:#c9c4bb')
        mb.box((0, 0, 11.95), (4.6, 4.6, 0.3), 'paint:#14161c')
        holds = ['#ff3d9a', '#ffd21f', '#3de0ff', '#7dff6a', '#ff6b4a', '#a177ff', '#14161c']
        rng = ctx.rng('holds')
        for f, fy in enumerate((0.0, PI / 2, PI, -PI / 2)):
            fx_, fyy = front_dir(fy)
            with mb.at(fx_ * 2.0, fyy * 2.0, 0.0, rot_z=fy):
                for i in range(90):
                    x, z = rng.uniform(-1.8, 1.8), rng.uniform(0.6, 11.2)
                    mb.sphere((x, -0.02, z), 0.09 + rng.random() * 0.06, 'plastic:' + holds[rng.randrange(7)], segs=6, rings=3, scale=(1.0, 0.6, 0.8))
                for j in range(3):
                    x = -1.2 + j * 1.2
                    mb.tube((x, -0.15, 11.6), (x, -0.25, 0.6), 0.012, 'plastic:#ff3d9a', segs=3)
                    mb.box((x, -0.2, 11.7), (0.3, 0.3, 0.3), 'paint:#ffd21f')
                mb.add([(-1.8, -0.02, 4.0), (-0.6, -0.02, 4.0), (-1.2, -0.7, 6.0)], [(0, 1, 2)], 'paint:' + holds[f])
            mb.box((0, 0, 12.6), (4.6, 4.6, 1.0), 'paint:#14161c')
        for f, fy in enumerate((0.0, PI)):
            fx_, fyy = front_dir(fy)
            mb.box((fx_ * 2.33, fyy * 2.33, 12.6), (3.8, 0.04, 0.7) if f % 2 == 0 else (3.8, 0.04, 0.7), 'neon:#7dff6a:11')
    for i, (lx, z) in enumerate(((-1.2, 2.2), (0.0, 5.5), (1.2, 3.6))):
        ctx.add_person('stand', CTX_ + lx, CTY - 2.45, PI, z=z, tag='climber')
    for i in range(5):
        ctx.add_person('stand', CTX_ - 2.5 + i * 1.2, CTY - 5.5, PI + 0.2 * (i - 2))
    ctx.add_person('staff', CTX_ + 3.0, CTY - 3.5, PI)
    # --- bungee trampolines
    for i, x in enumerate((119.0, 129.0, 139.0, 149.0)):
        y = -130.0
        mb.box((x, y, 0.06), (7.0, 6.0, 0.1), 'plastic:#2a5d3a')
        mb.torus((x, y, 0.7), 2.05, 0.18, 'plastic:#1f4fa0', segs=28, rsegs=6)
        mb.disc((x, y, 0.62), 1.9, 'rubber', segs=28)
        for k in range(6):
            a = 2 * PI * k / 6
            mb.tube((x + 2.0 * math.cos(a), y + 2.0 * math.sin(a), 0.1), (x + 2.0 * math.cos(a), y + 2.0 * math.sin(a), 0.6), 0.04, 'steel', segs=4)
        for sx in (-1, 1):
            mb.box((x + sx * 3.2, y, 0.2), (0.9, 0.9, 0.2), 'concrete')
            mb.tube((x + sx * 3.2, y, 0.3), (x + sx * 2.8, y, 7.5), 0.12, 'paint:#ffb020', segs=10)
            mb.tube((x + sx * 3.2, y, 0.3), (x + sx * 3.2, y + 2.5, 0.12), 0.05, 'steel', segs=5)
            mb.tube((x + sx * 3.2, y, 0.3), (x + sx * 3.2, y - 2.5, 0.12), 0.05, 'steel', segs=5)
            octa(mb, (x + sx * 2.8, y, 7.6), 0.1, NEON[i % 4] if night else 'paint:#ffb020')
        jz = (2.6, 1.2, 3.4, 0.62)[i]
        for sx in (-1, 1):
            mb.tube((x + sx * 2.8, y, 7.4), (x + sx * 0.18, y, jz + 1.0), 0.025, 'plastic:' + FEST[i], segs=4)
        if jz > 0.7:
            ctx.add_person('cheer', x, y, 0.0, z=jz, tag='bungee')
        else:
            ctx.add_person('stand', x, y, 0.0, z=jz, tag='bungee')
    ctx.queue(117.0, -125.5, PI / 2, 6, seed='bungee-q')
    ctx.add_person('staff', 124.0, -126.5, 0.0)
    ctx.add_person('staff', 144.0, -126.5, 0.0)
    # --- inflatable obstacle course
    IX0, IX1, IY = 108.0, 148.0, -152.0
    red, yel, blu, grn = 'plastic:#e63a2e', 'plastic:#ffcc1f', 'plastic:#1e5bd8', 'plastic:#2aa64a'
    hb.box((128.0, IY, 0.3), (IX1 - IX0, 5.2, 0.5), blu)
    x = IX0 + 0.5
    k = 0
    while x < IX1 - 0.4:
        for sy in (-1, 1):
            m = red if k % 2 else yel
            hb.cyl((x, IY + sy * 2.3, 0.5), 0.42, 1.6, m, segs=10)
            hb.sphere((x, IY + sy * 2.3, 2.1), 0.42, m, segs=10, rings=4, cut_below=0.0)
        x += 0.85
        k += 1
    for gx in (115.0, 124.0, 133.0):
        for j, yy in enumerate((-1.2, 0.0, 1.2)):
            hb.cyl((gx + (j % 2) * 0.9, IY + yy, 0.55), 0.35, 1.5, grn if j % 2 else red, segs=10)
            hb.sphere((gx + (j % 2) * 0.9, IY + yy, 2.05), 0.35, grn if j % 2 else red, segs=10, rings=4, cut_below=0.0)
    for gx in (119.5, 128.5, 138.0):
        hb.tube((gx, IY - 1.9, 1.1), (gx, IY + 1.9, 1.1), 0.55, yel, segs=12, caps=True)
    hb.add([(141.0, IY - 1.9, 0.55), (141.0, IY + 1.9, 0.55), (143.5, IY + 1.9, 3.6), (143.5, IY - 1.9, 3.6)], [(0, 1, 2, 3)], red)
    hb.add([(143.5, IY - 1.9, 3.6), (143.5, IY + 1.9, 3.6), (147.8, IY + 1.9, 0.55), (147.8, IY - 1.9, 0.55)], [(0, 1, 2, 3)], yel)
    for sy in (-1, 1):
        hb.add([(141.0, IY + sy * 2.0, 0.55), (147.8, IY + sy * 2.0, 0.55), (143.5, IY + sy * 2.0, 4.4)], [(0, 1, 2)], blu)
    hb.box((106.6, IY + 1.6, 0.4), (1.2, 0.8, 0.8), 'paint:#14161c')
    hb.tube((107.2, IY + 1.6, 0.4), (108.4, IY + 1.6, 0.4), 0.18, 'plastic:#1e5bd8', segs=8)
    for i, xx in enumerate((112.0, 121.0, 126.5, 136.0, 145.0)):
        ctx.add_person('walk', xx, IY + (0.6 if i % 2 else -0.6), -PI / 2, z=0.55, tag='inflatable')
    ctx.queue(IX0 - 0.8, IY, -PI / 2, 7, seed='infl-q')
    # --- five-a-side cage pitch
    PX0, PY0, PX1, PY1 = 118.0, -202.0, 148.0, -184.0
    pcx, pcy = (PX0 + PX1) / 2, (PY0 + PY1) / 2
    mb.box((pcx, pcy, 0.04), (PX1 - PX0, PY1 - PY0, 0.06), 'rides.turf')
    lw = 0.08
    for (x, y, sx, sy) in ((pcx, PY0 + 0.6, PX1 - PX0 - 1.2, lw), (pcx, PY1 - 0.6, PX1 - PX0 - 1.2, lw), (PX0 + 0.6, pcy, lw, PY1 - PY0 - 1.2), (PX1 - 0.6, pcy, lw, PY1 - PY0 - 1.2), (pcx, pcy, lw, PY1 - PY0 - 1.2)):
        mb.box((x, y, 0.075), (sx, sy, 0.01), 'road_paint')
    mb.ribbon([(pcx + 3.0 * math.cos(2 * PI * i / 40), pcy + 3.0 * math.sin(2 * PI * i / 40)) for i in range(40)], lw, 0.075, 'road_paint', closed=True)
    for sx in (-1, 1):
        gx = pcx + sx * ((PX1 - PX0) / 2 - 0.6)
        mb.ribbon([(gx, pcy - 4.0), (gx - sx * 4.0, pcy - 4.0), (gx - sx * 4.0, pcy + 4.0), (gx, pcy + 4.0)], lw, 0.075, 'road_paint')
        for sy in (-1, 1):
            mb.tube((gx, pcy + sy * 1.5, 0.07), (gx, pcy + sy * 1.5, 2.07), 0.05, 'paint:#ffffff', segs=8)
        mb.tube((gx, pcy - 1.5, 2.07), (gx, pcy + 1.5, 2.07), 0.05, 'paint:#ffffff', segs=8)
        mb.add([(gx, pcy - 1.5, 2.07), (gx, pcy + 1.5, 2.07), (gx + sx * 1.0, pcy + 1.5, 0.07), (gx + sx * 1.0, pcy - 1.5, 0.07)], [(0, 1, 2, 3)], 'rides.net')
    for (a, b) in (((PX0, PY0), (PX1, PY0)), ((PX1, PY0), (PX1, PY1)), ((PX1, PY1), (PX0, PY1)), ((PX0, PY1), (PX0, PY0))):
        L = math.dist(a, b)
        n = max(1, round(L / 3.0))
        for i in range(n + 1):
            x, y = a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n
            mb.tube((x, y, 0.0), (x, y, 4.6), 0.05, 'steel', segs=6)
        mb.tube((a[0], a[1], 4.6), (b[0], b[1], 4.6), 0.045, 'steel', segs=6)
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        horiz = abs(b[0] - a[0]) > abs(b[1] - a[1])
        mb.box((mx, my, 0.55), (L, 0.06, 1.0) if horiz else (0.06, L, 1.0), 'paint:#1c3d7a')
        mb.add([(a[0], a[1], 1.05), (b[0], b[1], 1.05), (b[0], b[1], 4.6), (a[0], a[1], 4.6)], [(0, 1, 2, 3)], 'rides.net')
    mb.add([(PX0, PY0, 4.6), (PX1, PY0, 4.6), (PX1, PY1, 4.6), (PX0, PY1, 4.6)], [(0, 1, 2, 3)], 'rides.net')
    rng = ctx.rng('pitch')
    for i in range(10):
        side = -1 if i < 5 else 1
        ctx.add_person('walk' if rng.random() < 0.7 else 'stand', pcx + side * rng.uniform(2.0, 12.0), pcy + rng.uniform(-6.5, 6.5), rng.uniform(-PI, PI), tag='player')
    mb.sphere((pcx + 1.5, pcy + 0.8, 0.18), 0.11, 'paint:#ffffff', segs=10, rings=6)
    for i in range(12):
        ctx.add_person('stand', PX0 + 2.0 + i * 2.3, PY1 + 1.3 + (i % 2) * 0.5, 0.0, tag='watch')
    # --- street-basket half court
    BX, BY = 154.0, -176.0
    mb.box((BX, BY, 0.04), (11.0, 9.0, 0.06), 'matte:#2f6d8a')
    mb.ribbon([(BX - 5.3, BY + 4.3), (BX + 5.3, BY + 4.3), (BX + 5.3, BY - 4.3), (BX - 5.3, BY - 4.3)], 0.06, 0.075, 'road_paint', closed=True)
    mb.ribbon([(BX + 5.3 - 4.6 * math.cos(t), BY + 4.0 * math.sin(t)) for t in [-PI / 2 + PI * i / 24 for i in range(25)]], 0.06, 0.075, 'road_paint')
    mb.box((BX + 3.4, BY, 0.075), (3.8, 3.6, 0.01), 'matte:#c65d2e')
    with mb.at(BX + 5.6, BY, 0.0):
        mb.box((0, 0, 0.15), (0.8, 0.8, 0.3), 'concrete')
        mb.tube((0, 0, 0.3), (0, 0, 3.4), 0.1, 'paint:#14161c', segs=8)
        mb.tube((0, 0, 3.35), (-1.0, 0, 3.35), 0.06, 'paint:#14161c', segs=6)
        mb.box((-1.05, 0, 3.4), (0.04, 1.8, 1.05), 'glass')
        mb.box((-1.07, 0, 3.25), (0.01, 0.59, 0.45), 'paint:#ffffff')
        mb.torus((-1.32, 0, 3.05), 0.23, 0.012, 'paint:#ff5a1f', segs=20, rsegs=4)
        for k in range(10):
            a = 2 * PI * k / 10
            mb.tube((-1.32 + 0.23 * math.cos(a), 0.23 * math.sin(a), 3.05), (-1.32 + 0.15 * math.cos(a), 0.15 * math.sin(a), 2.65), 0.005, 'paint:#ffffff', segs=3)
    for i, (dx, dy) in enumerate(((1.5, 1.0), (0.0, -1.8), (-1.6, 0.6), (2.2, -1.0))):
        ctx.add_person('walk' if i % 2 else 'stand', BX + dx, BY + dy, yaw_towards(BX + dx, BY + dy, BX + 4.3, BY), tag='basket')
    # --- DJ booth facing north, with its dance floor
    DX, DY, dy_ = 106.0, -197.0, PI
    with mb.at(DX, DY, 0.0, rot_z=dy_):
        mb.box_base((0, 0, 0.0), (7.5, 4.5, 1.0), 'matte:#14161c')
        mb.box((0, 0, 1.0), (7.5, 4.5, 0.06), 'deck')
        mb.box((0, -2.27, 0.5), (7.5, 0.04, 0.9), 'led:#ff3d9a:#3de0ff:7')
        mb.box_base((0, -0.8, 1.03), (2.4, 0.8, 1.0), 'metal_dark')
        mb.box((0, -1.21, 1.5), (2.4, 0.02, 0.9), 'led:#7dff6a:#a177ff:7')
        for sx in (-0.65, 0.0, 0.65):
            mb.box((sx, -0.8, 2.06), (0.5, 0.45, 0.06), 'screen_off')
            mb.disc((sx, -0.85, 2.1), 0.16, 'chrome', segs=16)
        for sx in (-1, 1):
            for j in range(3):
                mb.box_base((sx * 3.1, -1.2, 1.03 + j * 0.9), (1.0, 0.9, 0.88), 'rubber')
                with mb.at(sx * 3.1, -1.66, 1.47 + j * 0.9):
                    mb.add(*_disc_y(0.32, 0.0, 16), 'metal_dark')
            mb.truss((sx * 3.6, 2.0, 1.06), (sx * 3.6, 2.0, 5.0), 0.3, 'metal', chord=0.025, lace=0.012)
            mb.truss((sx * 3.6, -2.0, 1.06), (sx * 3.6, -2.0, 5.0), 0.3, 'metal', chord=0.025, lace=0.012)
            mb.truss((sx * 3.6, -2.15, 5.0), (sx * 3.6, 2.15, 5.0), 0.3, 'metal', chord=0.025, lace=0.012)
        for sy in (-2.0, 2.0):
            mb.truss((-3.75, sy, 5.0), (3.75, sy, 5.0), 0.3, 'metal', chord=0.025, lace=0.012)
        mb.box((0, -2.2, 5.85), (7.4, 0.15, 1.4), 'led:#ff3d9a:#ffb020:8')
        for k in range(4):
            mb.box((-2.4 + k * 1.6, -1.9, 4.65), (0.3, 0.3, 0.4), 'metal_dark')
            octa(mb, (-2.4 + k * 1.6, -2.06, 4.55), 0.09, 'emit:#ffffff:30')
        mb.box((0, 1.9, 2.8), (7.4, 0.1, 3.5), 'matte:#14161c')
    sign(ctx, DX, DY, dy_, 0.0, -2.3, 6.55, 'HYPE PLAY', 0.5, 'emit:#ffffff:9', font='impact')
    ctx.add_person('performer', DX, DY + 0.0, dy_, z=1.06)
    ctx.add_person('staff', DX + 1.8, DY - 1.2, dy_, z=1.06)
    ctx.crowd_area(DX, DY + 3.6, dy_, 14.0, 16.0, 70, kind='dance', seed='hype-dj', mix={'dance': 0.7, 'cheer': 0.3}, ignore_blocks=True)
    # --- container changing rooms
    for i, cx in enumerate((152.9, 156.2)):
        with mb.at(cx, -196.0, 0.0):
            mb.box_base((0, 0, 0.12), (2.44, 6.06, 2.59), 'container:%s:90' % ('#2c5d8a', '#b5422f')[i])
            for sx in (-1, 1):
                for sy in (-1, 1):
                    mb.box((sx * 1.15, sy * 2.96, 0.2), (0.18, 0.18, 0.18), 'metal_dark')
            mb.box((0, 3.04, 1.3), (2.3, 0.03, 2.4), 'paint:%s' % ('#2c5d8a', '#b5422f')[i])
            for sx in (-0.5, -0.2, 0.2, 0.5):
                mb.tube((sx, 3.07, 0.3), (sx, 3.07, 2.6), 0.02, 'steel', segs=4)
            mb.box((-1.24, -1.0, 1.2), (0.04, 0.9, 2.0), 'paint:#e8e4da')
            mb.box((-1.25, -1.0, 2.4), (0.05, 1.2, 0.08), lamp)
            mb.box_base((-1.7, -1.0, 0.0), (0.9, 1.0, 0.12), 'metal_dark')
            mb.box((0, 0, 0.06), (2.4, 6.0, 0.12), 'wood_dark')
    sign(ctx, 152.9, -196.0, -PI / 2, 0.0, -1.24 - 0.0, 2.82, 'VESTIARE', 0.4, 'emit:#ffffff:7')
    ctx.add_person('walk', 150.0, -195.5, PI / 2)
    # --- lighting masts
    masts = [(97.0, -88.0), (158.0, -88.0), (97.0, -160.0), (158.0, -160.0), (116.5, -203.5), (149.5, -203.5), (116.5, -182.5), (149.5, -182.5)]
    for i, (x, y) in enumerate(masts):
        target = (pcx, pcy) if i >= 4 else ((X0 + X1) / 2, y + (-25.0 if y > -120 else 20.0))
        yaw = yaw_towards(x, y, *target)
        mb.box((x, y, 0.2), (0.8, 0.8, 0.4), 'concrete')
        H = 10.0 if i < 4 else 8.0
        mb.cyl((x, y, 0.4), 0.13, H - 0.4, 'steel', segs=10, r_top=0.08)
        with mb.at(x, y, H, rot_z=yaw):
            mb.tube((-0.7, 0, 0), (0.7, 0, 0), 0.05, 'steel', segs=5)
            for sx in (-0.5, 0.5):
                lamp_head(mb, sx, 0.0, 0.1, 0.0, lamp)
        if night:
            fx_, fy_ = front_dir(yaw)
            if i < 4:
                ctx.spot(f'hype_mast_{i}', (x + fx_ * 0.4, y + fy_ * 0.4, H - 0.2), (x + fx_ * 18.0, y + fy_ * 18.0, 0.0), 30000, color=(1.0, 0.93, 0.82), angle_deg=50, blend=0.5, radius=0.3, col=LIGHTS)
            elif i in (4, 7):
                ctx.spot(f'hype_pitch_{i}', (x + fx_ * 0.4, y + fy_ * 0.4, H - 0.2), (pcx, pcy, 0.0), 30000, color=(0.92, 0.96, 1.0), angle_deg=55, blend=0.4, radius=0.3, col=LIGHTS)
    # benches and bins along the middle walk
    for i, x in enumerate((104.0, 120.0, 136.0, 152.0)):
        with mb.at(x, -164.0, 0.0):
            mb.box((0, 0, 0.44), (1.8, 0.42, 0.06), 'wood')
            for sx in (-0.75, 0.75):
                mb.box((sx, 0, 0.22), (0.06, 0.4, 0.44), 'metal_dark')
            mb.cyl((1.4, 0, 0), 0.3, 0.95, 'plastic:#2a7a4a', segs=12)
        ctx.add_person('sit', x - 0.4, -164.0, PI if i % 2 else 0.0, z=0.47)
    mb.build(ctx.col(COL))
    hb.build(ctx.col(COL))
    # people on the skate ramp and the pump track
    ctx.add_person('stand', RX - 6.4, RY - 1.0, -PI / 2, z=hq + 0.05, tag='skater')
    ctx.add_person('stand', RX + 6.4, RY + 1.5, PI / 2, z=hq + 0.05, tag='skater')
    ctx.add_person('walk', RX + 0.5, RY, -PI / 2, z=0.05, tag='skater')
    for i in range(8):
        ctx.add_person('stand', RX - 5.0 + i * 1.4, RY - RW / 2 - 1.6, 0.0, tag='watch')
    for t in (0.6, 2.4, 4.4):
        x, y = PCX + 12.0 * math.cos(t), PCY + 7.0 * math.sin(t) * (1 + 0.25 * math.cos(2 * t))
        h = 0.2 + 0.5 * (0.5 + 0.5 * math.sin(12 * t))
        ctx.add_person('walk', x, y, t + PI, z=h, tag='pump')
    rng = ctx.rng('hype-walk')
    for i in range(30):
        y = rng.choice((-90.0, -118.0, -142.0, -164.0, -170.0))
        ctx.add_person('walk', rng.uniform(X0 + 3.0, X1 - 3.0), y + rng.uniform(-1.5, 1.5), rng.choice((PI / 2, -PI / 2)) + rng.uniform(-0.3, 0.3))
    # lights
    ctx.point_light('hype_arch', (AXc, AYc - 2.0, 5.0), 3500, color=(0.9, 1.0, 0.85), col=LIGHTS)
    if night:
        ctx.spot('hype_dj_a', (DX - 3.0, DY - 3.0 + 0.0, 4.8), (DX, DY + 8.0, 0.0), 40000, color=(1.0, 0.25, 0.7), angle_deg=35, col=LIGHTS)
        ctx.spot('hype_dj_b', (DX + 3.0, DY - 3.0 + 0.0, 4.8), (DX, DY + 8.0, 0.0), 40000, color=(0.25, 0.8, 1.0), angle_deg=35, col=LIGHTS)
    ctx.point_light('hype_climb', (CTX_, CTY - 5.0, 6.0), 4000, color=(1.0, 0.9, 0.75), col=LIGHTS)
    # footprints
    ctx.block_rect(RX - 7.2, RY - RW / 2 - 0.2, RX + 7.2, RY + RW / 2 + 0.2)
    ctx.block_rect(CTX_ - 4.5, CTY - 4.5, CTX_ + 4.5, CTY + 4.5)
    ctx.block_rect(IX0 - 0.5, IY - 2.8, IX1, IY + 2.8)
    ctx.block_rect(DX - 3.9, DY - 2.4, DX + 3.9, DY + 2.4)
    ctx.block_rect(151.6, -199.1, 157.5, -192.9)
    for x in (119.0, 129.0, 139.0, 149.0):
        ctx.block_circle(x, -130.0, 2.3)


# ----------------------------------------------------------------------------------------------------------------------
def build(ctx):
    _register()
    n0 = len(ctx.people)
    l0 = len(ctx.lights)
    ferris(ctx)
    dinner(ctx)
    lidl_tower(ctx)
    zip_ne(ctx)
    amusement(ctx)
    hype(ctx)
    col = ctx.col(COL)
    faces = sum(len(o.data.polygons) for o in col.objects if o.type == 'MESH')
    print(f'rides: {len(col.objects)} mesh objects, {faces} faces, {len(ctx.lights) - l0} lamps, {len(ctx.people) - n0} people requests')
