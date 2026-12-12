"""
Cue Drop festival map: the SERVICES module.

The two entrances (north-west and south-east: portals, barrier lanes, scanning gates, control tents, ticket booth),
the four info points, the eight sanitary blocks, the four medical points, the field hospital and the command centre.
Entry point: build(ctx).
"""
import math

from mathutils import Matrix

from . import materials
from .core import PI, MeshBuilder, local_to_world, to_world, yaw_to_centre

COL = 'Services'
SIGNS = 'Services_signs'


# ----------------------------------------------------------------------------------------------------------------------
# own materials
# ----------------------------------------------------------------------------------------------------------------------
def _m_toilet(nt):
    P = nt.coords()
    x, y, z = nt.xyz(P)
    ribs = nt.math('SINE', nt.math('MULTIPLY', nt.math('ADD', x, y), 2 * PI / 0.16))
    col = nt.pick(['#1b5aa8', '#2b7d3e', '#1b5aa8', '#22508f', '#2b7d3e'])
    col = nt.mix(nt.math('MULTIPLY', nt.noise(P, 4.0, detail=3), 0.12), col, '#0a0a0a')
    nt.pbr(col, rough=0.38, normal=nt.bump(ribs, 0.15, 0.01), Specular_IOR_Level=0.55)


def _m_roof_white(nt):
    nt.pbr('#f1f1ec', rough=0.45, Subsurface_Weight=0.15, Specular_IOR_Level=0.5)


def _m_mesh(nt):
    P = nt.coords()
    x, y, z = nt.xyz(P)
    u = nt.math('ADD', x, y)
    a = nt.math('LESS_THAN', nt.math('FRACT', nt.math('DIVIDE', u, 0.1)), 0.16)
    b = nt.math('LESS_THAN', nt.math('FRACT', nt.math('DIVIDE', z, 0.25)), 0.07)
    wire = nt.math('MAXIMUM', a, b)
    tr = nt.new('ShaderNodeBsdfTransparent', Color='#ffffff')
    gl = nt.new('ShaderNodeBsdfPrincipled', Base_Color='#a7adb2', Roughness=0.4, Metallic=1.0)
    mx = nt.new('ShaderNodeMixShader')
    nt.put(mx.inputs[0], wire)
    nt.put(mx.inputs[1], tr.outputs[0])
    nt.put(mx.inputs[2], gl.outputs[0])
    nt.surface(mx)


def _m_banner(nt):
    P = nt.coords()
    x, y, z = nt.xyz(P)
    s = nt.math('ADD', nt.math('ADD', x, y), nt.math('MULTIPLY', z, 1.4))
    band = nt.math('FRACT', nt.math('DIVIDE', s, 2.4))
    pink = nt.math('LESS_THAN', band, 0.13)
    yel = nt.math('MULTIPLY', nt.math('GREATER_THAN', band, 0.2), nt.math('LESS_THAN', band, 0.25))
    col = nt.mix(pink, '#141a36', '#ff3d9a')
    col = nt.mix(yel, col, '#ffb020')
    nt.pbr(col, rough=0.75, Sheen_Weight=0.2)


def _m_amb(nt):
    P = nt.coords()
    x, y, z = nt.xyz(P)
    chk = nt.new('ShaderNodeTexChecker', Vector=P, Color1='#f2d21a', Color2='#1d8a3c', Scale=2.5).outputs['Color']
    band = nt.math('MULTIPLY', nt.math('GREATER_THAN', z, 0.82), nt.math('LESS_THAN', z, 1.62))
    red = nt.math('MULTIPLY', nt.math('GREATER_THAN', z, 1.8), nt.math('LESS_THAN', z, 1.95))
    col = nt.mix(band, '#f4f4f0', chk)
    col = nt.mix(red, col, '#c8141e')
    nt.pbr(col, rough=0.28, Coat_Weight=0.4, Coat_Roughness=0.1)


def _m_reflect(nt):
    """Hi-vis reflective tape: yellow-orange with a faint glow so it catches the night."""
    nt.pbr('#ffb21a', rough=0.3, Emission_Color='#ffb21a', Emission_Strength=0.6)


def _m_map(nt):
    P = nt.coords()
    base = nt.ramp(nt.noise(P, 1.6, detail=2), [(0.0, '#cfe3b5'), (0.45, '#e9dfc2'), (0.62, '#b9d7e8'), (0.8, '#f3c9d6')], 'CONSTANT')
    edge = nt.voronoi(P, 2.2, feature='DISTANCE_TO_EDGE')
    line = nt.math('LESS_THAN', edge, 0.03)
    col = nt.mix(line, base, '#d94f3d')
    nt.pbr(col, rough=0.5, Emission_Color=col, Emission_Strength=1.6)


def _m_grating(nt):
    P = nt.coords()
    x, y, z = nt.xyz(P)
    a = nt.math('LESS_THAN', nt.math('FRACT', nt.math('DIVIDE', nt.math('ADD', x, y), 0.04)), 0.3)
    nt.pbr(nt.mix(a, '#2a2c2f', '#6b6f73'), rough=0.5, metal=0.8)


def _register():
    for name, fn in (('services.toilet', _m_toilet), ('services.roof', _m_roof_white), ('services.mesh', _m_mesh),
                     ('services.banner', _m_banner), ('services.amb', _m_amb), ('services.reflect', _m_reflect),
                     ('services.map', _m_map), ('services.grating', _m_grating)):
        materials.register(name, fn)


# ----------------------------------------------------------------------------------------------------------------------
# frames and helpers
# ----------------------------------------------------------------------------------------------------------------------
class F:
    """A local frame on the ground: origin (X, Y), turned by yaw (front = local -Y)."""

    def __init__(self, X, Y, yaw=0.0):
        self.X, self.Y, self.yaw = X, Y, yaw

    def p(self, lx, ly):
        return local_to_world(self.X, self.Y, self.yaw, lx, ly)

    def sub(self, lx, ly, rot=0.0):
        X, Y = self.p(lx, ly)
        return F(X, Y, self.yaw + rot)

    def at(self, mb, z=0.0):
        return mb.at(self.X, self.Y, z, rot_z=self.yaw)


class S:
    """Module state: the context, the night switch, shared instancing lists, counters."""
    ctx = None
    night = True
    barriers = []
    toilets = []
    heras = []
    heras_b = []
    lamps = 0


def T(f, body, lx, ly, z, size, mat, rot=0.0, font='bold', extrude=0.02, align='CENTER'):
    X, Y = f.p(lx, ly)
    return S.ctx.text(body, (X, Y, z), size, mat, rot_z=f.yaw + rot, extrude=extrude, align=align, col=SIGNS, font_name=font)


def sign(mb, f, lx, ly, z, w, h, body, size, pmat, tmat, rot=0.0, both=True, font='bold', depth=0.08, back_body=None):
    """A panel centred at (lx, ly, z) of the frame f, turned by rot, with text on its face (and back)."""
    with f.at(mb):
        mb.box((lx, ly, z), (w, depth, h), pmat, rot_z=rot)
    g = f.sub(lx, ly, rot)
    if body:
        T(g, body, 0, -depth / 2 - 0.03, z - size * 0.36, size, tmat, font=font)
    if both and (back_body or body):
        T(g, back_body or body, 0, depth / 2 + 0.03, z - size * 0.36, size, tmat, rot=PI, font=font)


def light_point(name, X, Y, z, power, color=(1.0, 0.8, 0.6), radius=0.2):
    S.lamps += 1
    return S.ctx.point_light(f'svc_{name}', (X, Y, z), power, color=color, radius=radius, col=COL + '_lights')


def light_spot(name, loc, target, power, color=(1.0, 0.85, 0.7), angle=70.0, blend=0.4):
    S.lamps += 1
    return S.ctx.spot(f'svc_{name}', loc, target, power, color=color, angle_deg=angle, blend=blend, radius=0.25, col=COL + '_lights')


def light_area(name, loc, target, power, color=(1.0, 0.92, 0.82), size=(2.0, 2.0)):
    S.lamps += 1
    return S.ctx.area(f'svc_{name}', loc, target, power, color=color, size=size, col=COL + '_lights')


def win_mat(k=0):
    if not S.night:
        return 'glass_dark'
    return ('emit:#ffd9a3:4', 'emit:#dfe9ff:3.5', 'emit:#ffe7c4:3')[k % 3]


def tent_wall():
    return 'tarp_glow:#f2efe6:0.9' if S.night else 'canvas'


def side_prism(mb, prof, x0, x1, mat):
    """Extrudes a profile [(y, z), ...] along local X from x0 to x1."""
    n = len(prof)
    pts = [(x0, y, z) for y, z in prof] + [(x1, y, z) for y, z in prof]
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    faces.append(tuple(reversed(range(n))))
    faces.append(tuple(range(n, 2 * n)))
    mb.add(pts, faces, mat)


def catenary(p0, p1, sag, n=10):
    pts = []
    for i in range(n + 1):
        t = i / n
        pts.append((p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t - sag * 4 * t * (1 - t)))
    return pts


def festoon(mb, p0, p1, sag=0.6, spacing=1.0):
    L = math.dist(p0, p1)
    n = max(2, int(L / spacing))
    pts = catenary(p0, p1, sag, n)
    mb.polyline(pts, 0.012, 'rubber', segs=4)
    for p in pts[1:-1]:
        mb.sphere((p[0], p[1], p[2] - 0.08), 0.055, 'bulb_warm', segs=8, rings=5)


def heras_line(f, pts, banner=False):
    """Temporary fence panels (3.5 m) along a local polyline of frame f."""
    for a, b in zip(pts[:-1], pts[1:]):
        L = math.dist(a, b)
        n = max(1, round(L / 3.5))
        ang = math.atan2(b[1] - a[1], b[0] - a[0])
        for i in range(n):
            t = (i + 0.5) / n
            lx, ly = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            X, Y = f.p(lx, ly)
            (S.heras_b if banner else S.heras).append((X, Y, 0.0, f.yaw + ang, 1.0))


def barrier_line(f, a, b, z=0.0):
    """Crowd barriers (2.5 m) from local point a to b of frame f."""
    L = math.dist(a, b)
    n = max(1, round(L / 2.55))
    ang = math.atan2(b[1] - a[1], b[0] - a[0])
    for i in range(n):
        t = (i + 0.5) / n
        X, Y = f.p(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        S.barriers.append((X, Y, z, f.yaw + ang, 1.0))


def block_local(f, lx, ly, sx, sy, rot=0.0):
    X, Y = f.p(lx, ly)
    S.ctx.block_box(X, Y, sx, sy, f.yaw + rot)


def person(kind, f, lx, ly, look_rot=0.0, z=0.0):
    """A person in frame f looking along the frame's front turned by look_rot (0: looks out of the front)."""
    X, Y = f.p(lx, ly)
    S.ctx.add_person(kind, X, Y, f.yaw + look_rot, z)


# ----------------------------------------------------------------------------------------------------------------------
# prototypes for instancing
# ----------------------------------------------------------------------------------------------------------------------
def proto_barrier(col):
    mb = MeshBuilder('svc_proto_barrier')
    h = 1.2
    m = 'steel'
    mb.tube((-h, 0, 1.08), (h, 0, 1.08), 0.021, m, segs=6)
    mb.tube((-h, 0, 0.17), (h, 0, 0.17), 0.021, m, segs=6)
    for x in (-h, h):
        mb.tube((x, 0, 0.05), (x, 0, 1.1), 0.021, m, segs=6, caps=True)
        mb.box((x, 0, 0.025), (0.05, 0.7, 0.045), m)
    n = 12
    for i in range(1, n):
        x = -h + 2 * h * i / n
        mb.tube((x, 0, 0.17), (x, 0, 1.08), 0.011, m, segs=5)
    mb.box((h + 0.05, 0, 1.0), (0.1, 0.035, 0.035), m)
    mb.box((-h - 0.05, 0, 0.3), (0.1, 0.035, 0.035), m)
    return mb.build(col)


def proto_toilet(col):
    mb = MeshBuilder('svc_proto_toilet')
    mb.box_base((0, 0, 0), (1.2, 1.2, 0.1), 'plastic:#2d3136')
    mb.box_base((0, 0, 0.1), (1.14, 1.14, 2.02), 'services.toilet')
    # corner pillars
    for sx in (-1, 1):
        for sy in (-1, 1):
            mb.box_base((sx * 0.57, sy * 0.57, 0.1), (0.07, 0.07, 2.04), 'services.toilet')
    # door with frame lines, handle, vacancy indicator
    mb.box_base((0, -0.585, 0.16), (0.78, 0.04, 1.88), 'services.toilet')
    for x in (-0.41, 0.41):
        mb.box_base((x, -0.6, 0.14), (0.03, 0.03, 1.92), 'plastic:#20242a')
    mb.box_base((0, -0.6, 2.06), (0.85, 0.03, 0.03), 'plastic:#20242a')
    mb.box((0.3, -0.62, 1.05), (0.05, 0.05, 0.16), 'metal')
    mb.box((0.3, -0.615, 1.32), (0.1, 0.03, 0.05), 'paint:#2fa84f')
    # roof: white translucent with a slight dome
    mb.box_base((0, 0, 2.12), (1.3, 1.3, 0.07), 'services.roof')
    mb.sphere((0, 0, 2.18), 0.62, 'services.roof', segs=12, rings=3, scale=(1, 1, 0.22), cut_below=0.0)
    # vent pipe at the back
    mb.cyl((0.42, 0.62, 1.2), 0.05, 1.45, 'plastic:#1e1e1e', segs=8)
    mb.cyl((0.42, 0.62, 2.62), 0.075, 0.08, 'plastic:#1e1e1e', segs=8)
    # small vents on the sides
    for x in (-0.585, 0.585):
        mb.box((x, 0.2, 1.9), (0.03, 0.4, 0.12), 'plastic:#20242a')
    return mb.build(col)


def _heras(mb, banner):
    h = 1.75
    m = 'steel'
    mb.tube((-h, 0, 0.12), (h, 0, 0.12), 0.021, m, segs=6)
    mb.tube((-h, 0, 2.0), (h, 0, 2.0), 0.021, m, segs=6)
    for x in (-h, h):
        mb.tube((x, 0, 0.0), (x, 0, 2.0), 0.021, m, segs=6, caps=True)
        mb.box_base((x, 0, 0.0), (0.2, 0.62, 0.14), 'concrete')
        mb.box((x, 0, 1.6), (0.09, 0.05, 0.08), 'metal')
    mb.quad((-h, 0, 0.12), (h, 0, 0.12), (h, 0, 2.0), (-h, 0, 2.0), 'services.mesh')
    if banner:
        for y in (-0.03, 0.03):
            mb.quad((-h + 0.03, y, 0.25), (h - 0.03, y, 0.25), (h - 0.03, y, 1.95), (-h + 0.03, y, 1.95), 'services.banner')
        for y in (-0.035, 0.035):
            for z in (0.3, 1.9):
                for x in (-1.2, 0.0, 1.2):
                    mb.box((x, y, z), (0.04, 0.012, 0.012), 'plastic:#111111')


def proto_heras(col, banner):
    mb = MeshBuilder('svc_proto_heras_banner' if banner else 'svc_proto_heras')
    _heras(mb, banner)
    return mb.build(col)


# ----------------------------------------------------------------------------------------------------------------------
# furniture and small props (drawn into a builder inside a frame)
# ----------------------------------------------------------------------------------------------------------------------
def table(mb, x, y, rot=0.0, L=1.8, W=0.75, top='plastic:#ececea', z=0.0, cloth=None):
    with mb.at(x, y, z, rot_z=rot):
        mb.box_base((0, 0, 0.71), (L, W, 0.04), top)
        if cloth:
            mb.box_base((0, -W / 2 - 0.005, 0.25), (L, 0.01, 0.48), cloth)
        for sx in (-1, 1):
            for sy in (-1, 1):
                mb.tube((sx * (L / 2 - 0.08), sy * (W / 2 - 0.06), 0), (sx * (L / 2 - 0.08), sy * (W / 2 - 0.06), 0.71), 0.016, 'metal_dark', segs=5)


def chair(mb, x, y, rot=0.0, mat='plastic:#2b2f36'):
    with mb.at(x, y, 0, rot_z=rot):
        mb.box_base((0, 0, 0.42), (0.44, 0.42, 0.04), mat)
        mb.box_base((0, 0.2, 0.46), (0.44, 0.04, 0.42), mat)
        for sx in (-1, 1):
            for sy in (-1, 1):
                mb.tube((sx * 0.19, sy * 0.18, 0), (sx * 0.19, sy * 0.18, 0.42), 0.012, 'metal_dark', segs=4)


def crate(mb, x, y, z=0.0, rot=0.0, mat='plastic:#2f6fb3'):
    mb.box_base((x, y, z), (0.6, 0.4, 0.32), mat, rot_z=rot)


def tray(mb, x, y, z, rot=0.0):
    mb.box_base((x, y, z), (0.55, 0.38, 0.08), 'plastic:#4b5259', rot_z=rot)


def lockers(mb, x, y, rot=0.0, n=4, mat='paint:#2b6fb3'):
    with mb.at(x, y, 0, rot_z=rot):
        w = 0.45
        for i in range(n):
            cx = (i - (n - 1) / 2) * w
            mb.box_base((cx, 0, 0.05), (w - 0.01, 0.5, 1.85), mat)
            for k in range(4):
                mb.box((cx, -0.255, 0.3 + k * 0.45), (w - 0.06, 0.012, 0.4), 'paint:#1f4f86' if 'b3' in mat else 'metal_dark')
                mb.box((cx + 0.13, -0.265, 0.3 + k * 0.45), (0.05, 0.02, 0.08), 'screen_off')
        mb.box_base((0, 0, 0), (n * w, 0.5, 0.05), 'metal_dark')


def bin_(mb, x, y, mat='plastic:#2f7d3a'):
    mb.cyl((x, y, 0), 0.3, 0.95, mat, segs=12)
    mb.cyl((x, y, 0.95), 0.32, 0.06, 'plastic:#222222', segs=12)


def stretcher(mb, x, y, rot=0.0, z=0.0):
    with mb.at(x, y, z, rot_z=rot):
        mb.box_base((0, 0, 0.62), (0.58, 1.95, 0.1), 'plastic:#e2571e')
        mb.box_base((0, 0.75, 0.72), (0.5, 0.35, 0.08), 'plastic:#f0f0ee')
        for sx in (-0.27, 0.27):
            mb.tube((sx, -1.0, 0.62), (sx, 1.0, 0.62), 0.02, 'chrome', segs=6)
        for sx in (-1, 1):
            for sy in (-1, 1):
                mb.tube((sx * 0.24, sy * 0.8, 0.08), (sx * 0.24, sy * 0.8, 0.62), 0.018, 'chrome', segs=5)
                mb.sphere((sx * 0.24, sy * 0.8, 0.06), 0.06, 'rubber', segs=8, rings=4)


def gas_bottle(mb, x, y, mat='paint:#e8e8e8'):
    mb.cyl((x, y, 0), 0.11, 1.1, mat, segs=10)
    mb.sphere((x, y, 1.1), 0.11, mat, segs=10, rings=4, cut_below=0.0)
    mb.cyl((x, y, 1.18), 0.03, 0.12, 'chrome', segs=6)


def generator(mb, f, lx, ly, rot=0.0, L=3.6, W=1.4, H=1.9, mat='paint:#e9ebe6'):
    with f.at(mb):
        with mb.at(lx, ly, 0, rot_z=rot):
            mb.box_base((0, 0, 0), (L + 0.2, W + 0.1, 0.18), 'metal_dark')
            mb.box_base((0, 0, 0.18), (L, W, H), mat)
            for sy in (-1, 1):
                for i in range(3):
                    mb.box((-L / 2 + 0.6 + i * 1.05, sy * (W / 2 + 0.01), 0.18 + H * 0.55), (0.8, 0.03, 0.9), 'metal_dark')
                mb.box((L / 2 - 0.35, sy * (W / 2 + 0.01), 0.18 + H * 0.5), (0.4, 0.03, 0.5), 'paint:#2b2f33')
            mb.box((0, 0, 0.18 + H + 0.04), (L * 0.6, W * 0.6, 0.08), 'metal_dark')
            mb.cyl((L / 2 - 0.5, 0.25, 0.18 + H), 0.09, 0.7, 'metal_dark', segs=10)
            mb.cyl((L / 2 - 0.5, 0.25, 0.18 + H + 0.7), 0.11, 0.05, 'metal_dark', segs=10)
            mb.box((L / 2 + 0.01, 0, 0.18 + H * 0.6), (0.03, 0.5, 0.35), 'screen_off')
            mb.box((L / 2 + 0.02, 0.18, 0.18 + H * 0.72), (0.02, 0.05, 0.05), 'emit:#39ff7a:12')
            # fuel bund under it
            mb.box_base((-L / 2 - 0.9, 0, 0), (1.2, 1.0, 0.9), 'plastic:#20242a')
    block_local(f, lx, ly, L + 1.4, W + 0.4, rot)


def cable(mb, f, pts):
    with f.at(mb):
        mb.polyline([(x, y, 0.03) for x, y in pts], 0.028, 'rubber', segs=5)


# ----------------------------------------------------------------------------------------------------------------------
# bigger pieces
# ----------------------------------------------------------------------------------------------------------------------
SQ8 = [(-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0)]


def pagoda(mb, f, s=5.0, h=2.4, walls='blr', roof=None, valance=None, val_mat='emit:#f4f6ff:5', z0=0.0):
    """A pagoda tent s x s with its eaves at h, front open at local -Y unless 'f' in walls."""
    roof = roof or ('services.roof' if not S.night else 'tarp_glow:#f4f1e8:0.6')
    wall = tent_wall()
    hs = s / 2
    with f.at(mb, z0):
        for sx in (-1, 1):
            for sy in (-1, 1):
                mb.box_base((sx * (hs - 0.04), sy * (hs - 0.04), 0), (0.08, 0.08, h), 'metal')
                mb.box_base((sx * (hs - 0.04), sy * (hs - 0.04), 0), (0.25, 0.25, 0.02), 'steel')
                # guy rope to a peg
                mb.tube((sx * hs, sy * hs, h - 0.1), (sx * (hs + 1.1), sy * (hs + 1.1), 0.02), 0.008, 'rope' if False else 'plastic:#d8d2c0', segs=4)
                mb.box_base((sx * (hs + 1.1), sy * (hs + 1.1), 0), (0.1, 0.1, 0.12), 'concrete')
        for a, b in (((-hs, -hs), (hs, -hs)), ((hs, -hs), (hs, hs)), ((hs, hs), (-hs, hs)), ((-hs, hs), (-hs, -hs))):
            mb.tube((a[0], a[1], h - 0.02), (b[0], b[1], h - 0.02), 0.035, 'metal', segs=6)
        prof = [(hs + 0.12, h), (hs * 0.8, h + 0.32), (hs * 0.48, h + 0.8), (hs * 0.22, h + 1.3), (0.05, h + 1.72)]
        rings = [[(r * cx, r * cy, z) for cx, cy in SQ8] for r, z in prof]
        mb.loft(rings, roof, smooth=False, cap_end=True)
        mb.cyl((0, 0, h + 1.7), 0.03, 0.4, 'metal', segs=8)
        # valance
        for (cx, cy, sx, sy) in ((0, -hs - 0.12, s + 0.24, 0.02), (0, hs + 0.12, s + 0.24, 0.02), (-hs - 0.12, 0, 0.02, s + 0.24), (hs + 0.12, 0, 0.02, s + 0.24)):
            mb.box((cx, cy, h - 0.12), (sx, sy, 0.3), roof)
        for side in walls:
            if side == 'b':
                mb.box((0, hs, h / 2 + 0.02), (s, 0.03, h - 0.04), wall)
            elif side == 'f':
                mb.box((0, -hs, h / 2 + 0.02), (s, 0.03, h - 0.04), wall)
            elif side == 'l':
                mb.box((-hs, 0, h / 2 + 0.02), (0.03, s, h - 0.04), wall)
                mb.box((-hs - 0.02, 0, 1.55), (0.02, s * 0.6, 0.55), win_mat(2) if S.night else 'glass')
            elif side == 'r':
                mb.box((hs, 0, h / 2 + 0.02), (0.03, s, h - 0.04), wall)
                mb.box((hs + 0.02, 0, 1.55), (0.02, s * 0.6, 0.55), win_mat(2) if S.night else 'glass')
    if valance:
        T(f, valance, 0, -hs - 0.16, z0 + h - 0.2, 0.2, val_mat, font='bold')


def ambulance(mb, f, lx, ly, rot=0.0, text=True):
    """A box-body ambulance (about 6.0 x 2.1 x 2.8 m) with its front at local -Y of the sub-frame."""
    g = f.sub(lx, ly, rot)
    with g.at(mb):
        for x in (-0.9, 0.9):
            for y in (-1.85, 1.75):
                mb.tube((x - 0.13, y, 0.37), (x + 0.13, y, 0.37), 0.37, 'rubber', segs=14, caps=True)
                mb.tube((x - 0.14 if x < 0 else x + 0.14, y, 0.37), (x - 0.15 if x < 0 else x + 0.15, y, 0.37), 0.2, 'steel', segs=10, caps=True)
        mb.box_base((0, 0.1, 0.28), (1.86, 5.4, 0.3), 'metal_dark')
        # box body
        mb.box_base((0, 1.15, 0.58), (2.08, 3.9, 2.2), 'services.amb')
        mb.box_base((0, 1.15, 2.78), (2.0, 3.8, 0.06), 'paint:#e8e8e4')
        # cab
        prof = [(-0.8, 0.58), (-0.8, 2.48), (-1.5, 2.44), (-2.2, 1.38), (-2.92, 1.2), (-2.98, 0.58)]
        side_prism(mb, [(y, z) for y, z in reversed(prof)], -0.98, 0.98, 'services.amb')
        # windscreen and side windows
        mb.quad((-0.9, -1.53, 2.38), (0.9, -1.53, 2.38), (0.9, -2.18, 1.45), (-0.9, -2.18, 1.45), 'glass_dark')
        for x in (-0.99, 0.99):
            mb.quad((x, -1.45, 1.42), (x, -0.88, 1.42), (x, -0.88, 2.3), (x, -1.45, 2.3), 'glass_dark')
            mb.box((x * 1.08, -1.62, 1.78), (0.06, 0.18, 0.26), 'rubber')
        # bumper, grille, lights
        mb.box_base((0, -2.98, 0.42), (2.0, 0.14, 0.28), 'plastic:#2a2c2f')
        mb.box((0, -2.97, 0.95), (0.9, 0.04, 0.3), 'metal_dark')
        for x in (-0.72, 0.72):
            mb.box((x, -2.95, 1.0), (0.32, 0.05, 0.18), 'emit:#fff6e0:6' if S.night else 'chrome')
            mb.box((x, 3.12, 1.0), (0.18, 0.04, 0.3), 'emit:#ff2015:5')
        # light bars
        mb.box_base((0, -1.15, 2.48), (1.5, 0.32, 0.14), 'plastic:#dcdcdc')
        for x in (-0.55, -0.18, 0.18, 0.55):
            mb.box_base((x, -1.15, 2.5), (0.3, 0.34, 0.12), 'emit:#2a5bff:14' if (x < 0) else 'emit:#ff2a20:12')
        for x in (-0.92, 0.92):
            mb.box_base((x, 3.02, 2.78), (0.18, 0.12, 0.14), 'emit:#2a5bff:14')
            mb.box_base((x, -0.75, 2.78), (0.14, 0.12, 0.12), 'emit:#2a5bff:14')
        # rear doors and side door lines
        mb.box((0, 3.11, 1.68), (0.02, 0.02, 2.0), 'rubber')
        for x in (-1.045, 1.045):
            mb.box((x, 0.2, 1.65), (0.02, 0.02, 1.9), 'rubber')
            mb.box((x, 1.2, 1.65), (0.02, 0.02, 1.9), 'rubber')
            mb.box((x, 1.8, 2.25), (0.02, 1.4, 0.45), 'glass_dark')
        mb.box((0, 3.11, 2.2), (1.4, 0.02, 0.5), 'glass_dark')
        mb.box_base((0, 3.2, 0.42), (1.6, 0.3, 0.12), 'metal_dark')
    if text:
        for sgn in (-1, 1):
            T(g, 'AMBULANȚĂ', sgn * 1.07, 1.45, 2.05, 0.3, 'paint:#1d3f8a', rot=sgn * PI / 2, font='black', extrude=0.004)
    block_local(f, lx, ly, 2.3, 6.4, rot)


def frame_tent(mb, f, W, L, wall_h=2.8, ridge=4.6, door_side=1, cross=True, wins=True, z0=0.0):
    """A frame tent (width along local X, length along local Y), walls and windows; doors on the side door_side (+1: +X)."""
    wall = tent_wall()
    roof = 'services.roof' if not S.night else 'tarp_glow:#f4f1e8:0.5'
    hw, hl = W / 2, L / 2
    with f.at(mb, z0):
        # floor
        mb.box_base((0, 0, 0.05), (W, L, 0.1), 'plastic:#5d636a')
        # walls
        for sx in (-1, 1):
            mb.box((sx * hw, 0, wall_h / 2 + 0.1), (0.04, L, wall_h - 0.2), wall)
        for sy in (-1, 1):
            mb.box((0, sy * hl, wall_h / 2 + 0.1), (W, 0.04, wall_h - 0.2), wall)
            mb.poly([(-hw, sy * hl, wall_h), (hw, sy * hl, wall_h), (0, sy * hl, ridge)] if sy < 0 else [(hw, sy * hl, wall_h), (-hw, sy * hl, wall_h), (0, sy * hl, ridge)], roof)
        # roof slopes with an overhang
        o = 0.25
        for sx in (-1, 1):
            a = (sx * (hw + o), -hl - 0.1, wall_h - o * (ridge - wall_h) / hw)
            b = (sx * (hw + o), hl + 0.1, wall_h - o * (ridge - wall_h) / hw)
            mb.quad(a, b, (0, hl + 0.1, ridge), (0, -hl - 0.1, ridge), roof)
            mb.tube((sx * (hw + o), -hl - 0.1, a[2]), (sx * (hw + o), hl + 0.1, a[2]), 0.05, 'metal', segs=6)
        mb.tube((0, -hl - 0.1, ridge + 0.02), (0, hl + 0.1, ridge + 0.02), 0.06, 'metal', segs=6)
        # frame legs and rafters
        n = max(1, round(L / 3.0))
        for i in range(n + 1):
            y = -hl + L * i / n
            for sx in (-1, 1):
                mb.box_base((sx * (hw + 0.05), y, 0), (0.1, 0.1, wall_h), 'metal')
                mb.box_base((sx * (hw + 0.05), y, 0), (0.3, 0.3, 0.02), 'steel')
            # base rail weights
            for sx in (-1, 1):
                mb.box_base((sx * (hw + 0.3), y, 0), (0.4, 0.4, 0.25), 'concrete')
        # windows
        if wins:
            m = 4
            for sx in (-1, 1):
                for i in range(m):
                    y = -hl + L * (i + 0.5) / m
                    if sx == door_side and i in (1, 2):
                        continue
                    mb.box((sx * (hw + 0.03), y, 1.7), (0.02, 1.4, 0.7), win_mat(0) if S.night else 'glass')
        # door
        mb.box((door_side * (hw + 0.03), 0, 1.15), (0.03, 1.8, 2.1), 'emit:#fff3dc:3' if S.night else 'paint:#2b2f33')
        mb.box_base((door_side * (hw + 0.8), 0, 0), (1.5, 2.2, 0.12), 'plastic:#5d636a')
        if cross:
            for sy in (-1, 1):
                y = sy * (hl + 0.06)
                mb.box((0, y, wall_h + 0.6), (1.4, 0.03, 0.42), 'paint:#d0021b')
                mb.box((0, y, wall_h + 0.6), (0.42, 0.03, 1.4), 'paint:#d0021b')


def truss_tower(mb, x, y, H, size=1.0, mat='metal'):
    mb.truss((x, y, 0.8), (x, y, H), size, mat, chord=0.04, lace=0.02)
    mb.box_base((x, y, 0), (2.2, 2.2, 0.8), 'concrete')
    mb.box_base((x, y, 0.8), (size + 0.3, size + 0.3, 0.03), 'steel')


def feather_flag(mb, x, y, mat, h=4.6, rot=0.0):
    with mb.at(x, y, 0, rot_z=rot):
        mb.box_base((0, 0, 0), (0.5, 0.5, 0.06), 'metal_dark')
        pts = [(0, 0, 0.06), (0, 0, h * 0.8), (0.18, 0, h * 0.93), (0.45, 0, h)]
        mb.polyline(pts, 0.018, 'metal', segs=5)
        edge = []
        for i in range(9):
            t = i / 8
            edge.append((0.02 + 0.85 * math.sin(t * PI * 0.92) ** 0.7 * (1 - 0.35 * t), 0, 1.0 + (h - 1.0) * t))
        poly = [(0.02, 0, 1.0)] + edge[1:] + [(0.45, 0, h), (0.03, 0, h * 0.8)]
        mb.poly(poly, mat)


def turnstile(mb, x, y, scanner=True):
    """A gate cabinet standing at (x, y) of the current frame, its length along local Y; scanner head looking to -Y."""
    mb.box_base((x, y, 0.06), (0.32, 1.15, 0.95), 'steel')
    mb.box_base((x, y, 1.01), (0.36, 1.2, 0.04), 'metal_dark')
    mb.box((x, y - 0.58, 0.6), (0.33, 0.02, 0.55), 'paint:#1b1d22')
    for side in (-1, 1):
        hub = (x + side * 0.17, y - 0.1, 0.92)
        mb.cyl((hub[0] - side * 0.02, hub[1], hub[2] - 0.05), 0.07, 0.1, 'chrome', segs=10)
        mb.tube(hub, (x + side * 0.65, y - 0.1, 0.92), 0.02, 'chrome', segs=6)
        mb.tube(hub, (x + side * 0.45, y - 0.32, 0.62), 0.02, 'chrome', segs=6)
    if scanner:
        mb.tube((x, y - 0.35, 1.05), (x, y - 0.35, 1.35), 0.03, 'metal_dark', segs=6)
        mb.box((x, y - 0.38, 1.42), (0.26, 0.12, 0.2), 'plastic:#1a1c20')
        mb.box((x, y - 0.445, 1.42), (0.2, 0.01, 0.14), 'emit:#39ff7a:7')


# ----------------------------------------------------------------------------------------------------------------------
# entrance (shared by north-west and south-east)
# ----------------------------------------------------------------------------------------------------------------------
def portal(mb, f, x0, x1, ly, H, title_size, flags):
    """A monumental truss portal in frame f spanning local x0..x1 at local ly (outside is -Y)."""
    span = x1 - x0
    xm = (x0 + x1) / 2
    hb = 3.4
    with f.at(mb):
        for x in (x0, x1):
            truss_tower(mb, x, ly, H + 0.5, 1.0)
            # LED screen on the outward face of each tower
            mb.box((x, ly - 0.58, 1.0 + (H - 2.0) / 2 + 0.3), (1.2, 0.1, H - 4.6), 'led:#ff3d9a:#ffb020:8')
            mb.box((x, ly + 0.58, 1.0 + (H - 2.0) / 2 + 0.3), (1.2, 0.1, H - 4.6), 'led:#3de0ff:#ff3d9a:8')
            for cx in (-0.52, 0.52):
                mb.box((x + cx, ly, H / 2 + 0.4), (0.05, 1.08, H - 0.8), 'neon:#3de0ff:12')
            # top flag pole with flag
            mb.tube((x, ly, H + 0.5), (x, ly, H + 4.0), 0.04, 'metal', segs=6)
            mb.poly([(x, ly, H + 2.4), (x + 1.8, ly + 0.15, H + 2.5), (x + 1.75, ly - 0.1, H + 3.8), (x, ly, H + 3.9)], 'tarp:#ff3d9a' if x == x0 else 'tarp:#ffb020')
        # header: two trusses and the banner between them
        mb.truss((x0 + 0.5, ly, H), (x1 - 0.5, ly, H), 0.8, 'metal', chord=0.035, lace=0.018)
        mb.truss((x0 + 0.5, ly, H - hb - 0.8), (x1 - 0.5, ly, H - hb - 0.8), 0.8, 'metal', chord=0.035, lace=0.018)
        mb.box((xm, ly, H - hb / 2 - 0.4), (span - 1.2, 0.16, hb - 0.2), 'matte:#0b0d1a')
        for z in (H - 0.62, H - hb - 0.18):
            mb.box((xm, ly - 0.1, z), (span - 1.4, 0.06, 0.08), 'neon:#ff3d9a:13')
            mb.box((xm, ly + 0.1, z), (span - 1.4, 0.06, 0.08), 'neon:#ff3d9a:13')
        # sandbag / ballast lines
        for x in (x0, x1):
            for k in range(3):
                mb.box_base((x + (k - 1) * 0.55, ly - 1.35, 0), (0.5, 0.35, 0.16), 'fabric:#6b5d40')
    zt = H - hb / 2 - 0.4 - title_size * 0.36
    T(f, 'BEACH, PLEASE!', xm, ly - 0.14, zt, title_size, 'emit:#fff1c4:9', font='black', extrude=0.05)
    T(f, 'BEACH, PLEASE!', xm, ly + 0.14, zt, title_size, 'emit:#fff1c4:9', rot=PI, font='black', extrude=0.05)
    with f.at(mb):
        for (fx, fy, m) in flags:
            feather_flag(mb, fx, fy, m, rot=0.0)
            block_local(f, fx, fy, 0.6, 0.6)
    block_local(f, x0, ly, 2.3, 2.3)
    block_local(f, x1, ly, 2.3, 2.3)


def gate_line(mb, f, lanes, lane_w, x_start, g, depth, labels, title, subtitle, canopy_h=4.4, bag_check=True):
    """Lanes of barriers from depth in front of the gate line (local y = g - depth) to it, gates, canopy, signs."""
    n = lanes
    x_end = x_start + n * lane_w
    xs = [x_start + i * lane_w for i in range(n + 1)]
    y0 = g - depth
    with f.at(mb):
        # rubber floor mats along the lanes
        mb.box_base(((x_start + x_end) / 2, g - depth / 2 + 1.0, 0.0), (x_end - x_start + 0.6, depth + 5.0, 0.06), 'rubber')
        # canopy: a flat membrane roof on truss legs
        cx0, cx1 = x_start - 1.4, x_end + 1.4
        cy0, cy1 = g - 2.4, g + 2.6
        for x in (cx0, (cx0 + cx1) / 2, cx1):
            for y in (cy0, cy1):
                mb.truss((x, y, 0.1), (x, y, canopy_h), 0.3, 'metal', chord=0.022, lace=0.011)
                mb.box_base((x, y, 0), (0.6, 0.6, 0.1), 'steel')
        for y in (cy0, cy1):
            mb.truss((cx0, y, canopy_h + 0.15), (cx1, y, canopy_h + 0.15), 0.3, 'metal', chord=0.022, lace=0.011)
        mb.box_base(((cx0 + cx1) / 2, (cy0 + cy1) / 2, canopy_h + 0.3), (cx1 - cx0 + 0.6, cy1 - cy0 + 0.6, 0.22), 'services.roof')
        # fascia with the gate name
        mb.box(((cx0 + cx1) / 2, cy0 - 0.35, canopy_h + 0.55), (cx1 - cx0 + 0.6, 0.12, 1.1), 'matte:#0b0d1a')
        mb.box(((cx0 + cx1) / 2, cy0 - 0.43, canopy_h + 0.03), (cx1 - cx0 + 0.6, 0.05, 0.06), 'neon:#3de0ff:12')
        mb.box(((cx0 + cx1) / 2, cy0 - 0.43, canopy_h + 1.07), (cx1 - cx0 + 0.6, 0.05, 0.06), 'neon:#3de0ff:12')
        # light strips under the canopy, one per lane
        for i in range(n):
            xc = x_start + (i + 0.5) * lane_w
            mb.box((xc, (cy0 + cy1) / 2, canopy_h + 0.17), (0.25, cy1 - cy0 - 0.6, 0.04), 'emit:#fff3e0:7')
        # gate cabinets on every lane divider
        for x in xs:
            turnstile(mb, x, g)
        # barriers: lane dividers from y0 to the gate
        for x in xs:
            barrier_line(f, (x, y0), (x, g - 0.7))
            barrier_line(f, (x, g + 0.7), (x, g + 3.2)) if x in (xs[0], xs[-1]) else None
        # lane signs hanging from the canopy, and bag-check tables
        for i in range(n):
            xc = x_start + (i + 0.5) * lane_w
            for dx in (-0.6, 0.6):
                mb.tube((xc + dx, cy0 + 0.25, canopy_h + 0.15), (xc + dx, cy0 + 0.25, 3.55), 0.012, 'metal_dark', segs=4)
            if bag_check:
                table(mb, xs[i] + 0.45, g - 3.6, rot=PI / 2, L=1.5, W=0.6)
                tray(mb, xs[i] + 0.45, g - 3.9, 0.75, rot=PI / 2)
                tray(mb, xs[i] + 0.45, g - 3.2, 0.75, rot=PI / 2)
    for i in range(n):
        xc = x_start + (i + 0.5) * lane_w
        lab = labels[i]
        tcol = {'BILETE': 'emit:#ffffff:8', 'FAST LANE': 'emit:#ffb020:8', 'STAFF': 'emit:#3de0ff:8'}.get(lab, 'emit:#ffffff:8')
        sign(mb, f, xc, cy0 + 0.25, 3.3, lane_w - 0.15, 0.5, lab, 0.3 if len(lab) < 7 else 0.24, 'paint:#14161c', tcol, back_body=lab, font='narrow')
    T(f, title, (cx0 + cx1) / 2, cy0 - 0.47, canopy_h + 0.55, 0.52, 'emit:#ffffff:8', font='black')
    T(f, subtitle, (cx0 + cx1) / 2, cy0 - 0.47, canopy_h + 0.16, 0.3, 'emit:#3de0ff:8', font='bold')
    T(f, title, (cx0 + cx1) / 2, cy1 + 0.15, canopy_h + 0.55, 0.5, 'emit:#ffffff:7', rot=PI, font='black')
    with f.at(mb):
        mb.box(((cx0 + cx1) / 2, cy1 + 0.1, canopy_h + 0.55), (cx1 - cx0 + 0.6, 0.12, 1.1), 'matte:#0b0d1a')
    for i in range(n + 1):
        block_local(f, xs[i], g, 0.4, 1.2)
    # people: queues in the lanes, security at the gates and the tables
    rng = S.ctx.rng(f'gates:{title}')
    for i in range(n):
        xc = x_start + (i + 0.5) * lane_w
        X, Y = f.p(xc + 0.15, g - 4.6)
        lab = labels[i]
        k = {'BILETE': rng.randint(12, 18), 'FAST LANE': rng.randint(5, 9), 'STAFF': rng.randint(1, 3)}.get(lab, 8)
        k = min(k, int((depth - 4.6) / 0.75) + 1)
        S.ctx.queue(X, Y, f.yaw + PI, k, spacing=0.78, seed=f'svc:{title}:{i}')
        person('queue', f, xc + 0.1, g - 1.0, PI)
        if bag_check:
            person('security', f, xs[i] + 0.45, g - 2.6, 0.0)
        person('security', f, xs[i] + 0.25, g + 1.3, PI * 0.5 if i % 2 else 0.0)
    person('security', f, xs[-1] + 0.6, g + 1.0, -PI / 2)
    person('staff', f, x_start - 1.0, g + 1.5, 0.3)


# ----------------------------------------------------------------------------------------------------------------------
# venues
# ----------------------------------------------------------------------------------------------------------------------
def entrance_nw(ctx, col):
    mb = MeshBuilder('svc_entrance_nw')
    # local frame: outside is west (front -Y looks west), local +X points south
    f = F(-250.0, 226.0, -PI / 2)
    # portal just outside the fence line, over the access road
    flags = [(-25.5, -9.0, 'tarp:#ff3d9a'), (-21.0, -9.0, 'tarp:#ffb020'), (12.5, -9.0, 'tarp:#3de0ff'), (16.0, -9.0, 'tarp:#ff3d9a'),
             (-25.5, -16.0, 'tarp:#3de0ff'), (16.0, -16.0, 'tarp:#ffb020')]
    portal(mb, f, -23.0, 13.0, -5.0, 12.0, 3.0, flags)
    # main gate: Poartă 1 (6 lanes) with its gate line at world X = -240
    labels = ['BILETE'] * 5 + ['STAFF']
    gate_line(mb, f, 6, 2.2, -22.0, 10.0, 13.5, labels, 'Poartă 1', 'Intrarea de nord-vest')
    # fast lane: Poartă 2, a separate corridor ending at a gate pod near world (-215, 225)
    fx0, fx1, g2 = 3.0, 7.4, 27.0
    gate_line(mb, f, 2, 2.2, fx0, g2, 27.0, ['FAST LANE', 'FAST LANE'], 'Poartă 2', 'Fast Lane nord-vest', canopy_h=3.9)
    # festoons over the plaza between the portal and the lanes
    with f.at(mb):
        for x in (-21.0, -17.0, -13.0, -9.0):
            festoon(mb, (x, -4.6, 8.0), (x, 7.4, 4.55), sag=0.7)
    # the queue of people still outside the portal and walkers on the road
    rng = ctx.rng('svc:nw:walk')
    for i in range(30):
        lx = rng.uniform(-20, 10)
        ly = rng.uniform(-26, -7)
        person('walk', f, lx, ly, PI + rng.uniform(-0.4, 0.4))
    for i in range(10):
        person('stand', f, rng.uniform(-18, 0), rng.uniform(-4, 0), PI + rng.uniform(-1.0, 1.0))
    mb.build(col)
    # real lamps: the canopies and two washes on the plaza
    X, Y = f.p(-8.8, 10.2)
    light_area('nw_canopy', (X, Y, 4.1), (X, Y, 0), 9000, size=(5.0, 14.0))
    X, Y = f.p(5.2, 27.2)
    light_area('nw_fast', (X, Y, 3.6), (X, Y, 0), 2500, size=(3.0, 4.0))
    for i, lx in enumerate((-23.0, 13.0)):
        X, Y = f.p(lx, -5.0)
        T2 = f.p(lx * 0.4 - 4, 3.0)
        light_spot(f'nw_wash{i}', (X, Y, 12.3), (T2[0], T2[1], 0), 60000, color=(1.0, 0.72, 0.85), angle=45)


def entrance_se(ctx, col):
    mb = MeshBuilder('svc_entrance_se')
    f = F(225.0, -250.0, 0.0)          # outside is south
    flags = [(-28.0, -7.0, 'tarp:#ff3d9a'), (-23.0, -7.0, 'tarp:#ffb020'), (14.0, -7.0, 'tarp:#3de0ff'), (19.0, -7.0, 'tarp:#ff3d9a')]
    portal(mb, f, -30.0, 17.0, -3.5, 10.0, 2.9, flags)
    # Poartă 3: 5 lanes ending at the gate line at world Y = -222
    gate_line(mb, f, 5, 2.2, -0.5, 28.0, 14.5, ['BILETE'] * 4 + ['STAFF'], 'Poartă 3', 'Intrarea de sud-est')
    # Poartă 4: the fast lane, two lanes ending near world (207, -212)
    gate_line(mb, f, 2, 2.2, -20.2, 38.0, 13.0, ['FAST LANE', 'FAST LANE'], 'Poartă 4', 'Fast Lane sud-est', canopy_h=3.9)
    with f.at(mb):
        for x in (0.0, 5.5, 11.0):
            festoon(mb, (x, -3.1, 6.0), (x, 25.4, 4.55), sag=1.0, spacing=1.2)
    rng = ctx.rng('svc:se:walk')
    for i in range(18):
        person('walk', f, rng.uniform(-26, 12), rng.uniform(-22, -6), PI + rng.uniform(-0.5, 0.5))
    mb.build(col)
    X, Y = f.p(5.0, 28.2)
    light_area('se_canopy', (X, Y, 4.1), (X, Y, 0), 7500, size=(5.0, 12.0))
    X, Y = f.p(-18.0, 38.2)
    light_area('se_fast', (X, Y, 3.6), (X, Y, 0), 2500, size=(3.0, 4.0))
    for i, lx in enumerate((-30.0, 17.0)):
        X, Y = f.p(lx, -3.5)
        T2 = f.p(lx * 0.4 - 4, 6.0)
        light_spot(f'se_wash{i}', (X, Y, 10.3), (T2[0], T2[1], 0), 50000, color=(1.0, 0.72, 0.85), angle=45)


def control_tents(ctx, col, name, cells, yaw):
    """A row of white pagoda tents with tables, lockers and staff (the bag and ticket control)."""
    mb = MeshBuilder(f'svc_tents_{name}')
    for i, (X, Y) in enumerate(cells):
        f = F(X, Y, yaw)
        pagoda(mb, f, 5.0, 2.4, walls='blr', valance='CONTROL', val_mat='paint:#14161c')
        with f.at(mb):
            mb.box_base((0, 0, 0), (4.9, 4.9, 0.05), 'plastic:#4a4f55')
            table(mb, -1.1, -1.4, 0.0, cloth='matte:#1d6fe0')
            table(mb, 1.1, -1.4, 0.0, cloth='matte:#1d6fe0')
            for x in (-1.6, -0.6, 0.6, 1.6):
                tray(mb, x, -1.4, 0.75)
            lockers(mb, -1.2, 2.1, 0.0, n=4)
            lockers(mb, 1.2, 2.1, 0.0, n=4, mat='paint:#e8e8e2')
            chair(mb, -1.0, -0.4, 0.0)
            chair(mb, 1.0, -0.4, 0.0)
            crate(mb, 2.1, 0.8, 0.0, 0.3)
            crate(mb, 2.1, 0.8, 0.32, 0.2, 'plastic:#c0392b')
            bin_(mb, -2.9, -2.6)
        block_local(f, 0, 0.5, 5.0, 4.0)
        person('staff', f, -1.1, -0.85, 0.0)
        person('staff', f, 1.1, -0.85, 0.0)
        if i % 2 == 0:
            person('security', f, 2.6, -2.9, 0.3)
        person('stand', f, -0.9 + (i % 3) * 0.6, -2.4, PI)
        person('stand', f, 1.3, -2.6, PI + 0.3)
    mb.build(col)


def ticket_booth(ctx, col):
    """Two office containers with four ticket windows under a lit BILETE sign, facing south (zone 'bilete')."""
    mb = MeshBuilder('svc_ticket_booth')
    f = F(206.5, -238.8, 0.0)
    with f.at(mb):
        mb.box_base((0, -1.8, 0), (14.0, 3.0, 0.08), 'concrete')
        for x in (-3.05, 3.05):
            mb.box_base((x, 0, 0.12), (6.06, 2.44, 2.59), 'container:#e8e4da:0')
            for sx in (-1, 1):
                for sz in (0.12, 2.66):
                    mb.box((x + sx * 2.98, -1.18, sz), (0.12, 0.12, 0.14), 'metal_dark')
            mb.box_base((x, 0, 0.0), (6.1, 2.5, 0.12), 'metal_dark')
        for i, x in enumerate((-4.6, -1.5, 1.5, 4.6)):
            mb.box((x, -1.23, 1.55), (1.6, 0.04, 1.0), win_mat(i))
            mb.box((x, -1.25, 1.55), (1.7, 0.02, 0.06), 'metal')
            mb.box((x, -1.4, 1.02), (1.8, 0.35, 0.05), 'steel')
            mb.box((x, -1.3, 0.55), (0.25, 0.05, 0.22), 'paint:#20242a')
            mb.box((x, -1.24, 2.25), (1.4, 0.02, 0.35), 'emit:#ffffff:5')
        # awning and the roof sign frame
        mb.box((0, -1.9, 2.75), (12.6, 1.4, 0.06), 'stripes:#ffffff:#ff3d9a:0.35:0')
        for x in (-6.0, 6.0):
            mb.tube((x, -2.55, 0.08), (x, -2.55, 2.72), 0.035, 'metal', segs=6)
        for x in (-4.5, 4.5):
            mb.truss((x, -0.3, 2.71), (x, -0.3, 4.4), 0.3, 'metal', chord=0.02, lace=0.01)
        mb.box((0, -0.3, 4.6), (10.0, 0.25, 1.6), 'matte:#0b0d1a')
        mb.box((0, -0.45, 3.84), (10.0, 0.05, 0.08), 'neon:#ff3d9a:13')
        mb.box((0, -0.45, 5.36), (10.0, 0.05, 0.08), 'neon:#ff3d9a:13')
        # queue barriers in front of the windows
        for x in (-6.2, -3.05, 0.0, 3.05, 6.2):
            pass
    for x in (-6.15, -3.05, 0.0, 3.05, 6.15):
        barrier_line(f, (x, -2.8), (x, -7.9))
    T(f, 'BILETE', 0, -0.47, 4.6 - 1.05 * 0.36, 1.05, 'emit:#ffffff:9', font='black')
    T(f, 'BILETE', 0, -0.15, 4.6 - 1.05 * 0.36, 1.05, 'emit:#ffffff:8', rot=PI, font='black')
    for i, x in enumerate((-4.6, -1.5, 1.5, 4.6)):
        T(f, f'CASA {i + 1}', x, -1.27, 2.17, 0.17, 'paint:#14161c', font='bold')
        person('staff', f, x, -0.3, 0.0, z=0.12)
        X, Y = f.p(x, -2.3)
        ctx.queue(X, Y, PI, 5 + (i * 3) % 4, seed=f'svc:bilete:{i}')
    block_local(f, 0, 0, 12.4, 2.6)
    mb.build(col)


def info_point(ctx, col, p, X, Y, yaw, title):
    mb = MeshBuilder(f'svc_info_{p["key"]}')
    f = F(X, Y, yaw)
    blue = 'paint:#1d5fc8'
    with f.at(mb):
        mb.box_base((0, 0, 0), (4.0, 3.0, 0.18), 'deck')
        mb.box_base((0, -0.6, 0.18), (4.2, 3.6, 0.0001), 'deck')
        # counter: front and a return on the right
        mb.box_base((0, -1.15, 0.18), (3.6, 0.55, 0.87), blue)
        mb.box_base((0, -1.15, 1.05), (3.8, 0.7, 0.05), 'wood_light')
        mb.box((0, -1.43, 0.62), (3.4, 0.02, 0.5), 'emit:#ffffff:4')
        # back wall, roof on four posts
        mb.box_base((0, 1.45, 0.18), (4.0, 0.1, 2.6), 'paint:#f2f2ee')
        for sx in (-1, 1):
            for sy in (-1, 1):
                mb.box_base((sx * 1.95, sy * 1.42, 0.18), (0.1, 0.1, 2.65), 'metal_dark')
        mb.box_base((0, -0.1, 2.83), (4.6, 3.6, 0.18), 'paint:#f2f2ee')
        mb.box((0, -1.92, 2.92), (4.6, 0.06, 0.5), 'emit:#1d6fe0:5')
        for sx in (-1, 1):
            mb.box((sx * 2.32, -0.1, 2.92), (0.06, 3.6, 0.5), 'emit:#1d6fe0:5')
        # inside: a laptop, a brochure rack, a stool, a crate of maps
        mb.box_base((-0.8, -1.05, 1.1), (0.34, 0.24, 0.02), 'metal_dark')
        mb.box((-0.8, -0.93, 1.23), (0.34, 0.02, 0.24), 'emit:#cfe3ff:4')
        mb.box_base((1.2, -1.05, 1.1), (0.5, 0.3, 0.25), 'paint:#ffb020')
        chair(mb, -0.6, 0.0, PI)
        crate(mb, 1.4, 0.9, 0.18)
        # map board on the left side wall, facing out (+X turned to the side)
        mb.box_base((2.15, 0.4, 0.18), (0.08, 2.0, 2.4), 'paint:#14161c')
        mb.box((2.2, 0.4, 1.55), (0.02, 1.8, 1.25), 'services.map')
        mb.box((2.2, 0.4, 2.35), (0.02, 1.8, 0.22), 'emit:#1d6fe0:5')
        # the totem with the big i
        mb.box_base((-2.7, 0.6, 0), (0.7, 0.5, 0.25), 'concrete')
        mb.box_base((-2.7, 0.6, 0.25), (0.45, 0.32, 6.6), 'paint:#0f1a2e')
        mb.tube((-2.7, 0.42, 6.0), (-2.7, 0.78, 6.0), 0.75, 'emit:#1d6fe0:6', segs=24, caps=True)
        mb.torus((-2.7, 0.42, 6.0), 0.75, 0.04, 'neon:#ffffff:10', segs=32, rsegs=6, axis='Y')
        mb.box((-2.7, 0.42, 4.4), (0.46, 0.02, 1.6), 'emit:#1d6fe0:5')
    for side, dy in ((0.0, 0.40), (PI, 0.80)):
        T(f, 'i', -2.7, dy, 6.0 - 1.15 * 0.36, 1.15, 'emit:#ffffff:10', rot=side, font='black', extrude=0.03)
    T(f, 'INFO', 0, -1.97, 2.92 - 0.3 * 0.36, 0.3, 'emit:#ffffff:8', font='black')
    T(f, title, 0, -1.46, 0.62 - 0.17 * 0.36, 0.17 if len(title) > 6 else 0.26, 'paint:#14161c', font='bold')
    g = f.sub(2.22, 0.4, PI / 2)
    T(g, 'HARTA FESTIVALULUI', 0, 0, 2.31, 0.12, 'emit:#ffffff:6', font='bold')
    g2 = f.sub(-2.7, 0.6, 0.0)
    T(g2, 'INFO', 0, -0.2, 4.2, 0.28, 'emit:#ffffff:8', font='black')
    block_local(f, 0, 0, 4.0, 3.0)
    block_local(f, -2.7, 0.6, 0.7, 0.5)
    person('staff', f, -0.6, -0.4, 0.0, z=0.18)
    person('staff', f, 0.9, -0.5, 0.15, z=0.18)
    person('stand', f, -0.3, -2.0, PI + 0.1)
    person('stand', f, 0.8, -2.15, PI - 0.25)
    person('stand', f, 2.9, 0.5, -PI / 2)
    X2, Y2 = f.p(0.0, -2.6)
    light_point(f'info_{p["key"]}', X2, Y2, 3.4, 900, color=(0.85, 0.9, 1.0))
    mb.build(col)


def sanitary(ctx, col, p, X, Y, yaw, w=16.0, d=12.0):
    """A sanitary compound w x d: toilet rows, a urinal trailer, hand-wash, water tank, privacy screens, sign, mast."""
    mb = MeshBuilder(f'svc_{p["key"].replace(" ", "_")}')
    f = F(X, Y, yaw)
    hw, hd = w / 2, d / 2
    z0 = 0.06
    with f.at(mb):
        mb.box_base((0, 0, 0), (w, d, z0), 'track_mat')
    # back row of cabins facing the front
    nb = int((w - 3.0) / 1.28)
    for i in range(nb):
        lx = -hw + 1.0 + i * 1.28
        Xc, Yc = f.p(lx, hd - 0.9)
        S.toilets.append((Xc, Yc, z0, f.yaw, 1.0))
    # left side row facing inwards (+X)
    nl = int((d - 5.0) / 1.28)
    for i in range(nl):
        ly = -hd + 3.2 + i * 1.28
        Xc, Yc = f.p(-hw + 0.9, ly)
        S.toilets.append((Xc, Yc, z0, f.yaw + PI / 2, 1.0))
    # a second, shorter row back to back in the middle
    for i in range(4):
        lx = -2.5 + i * 1.28
        Xc, Yc = f.p(lx, 0.6)
        S.toilets.append((Xc, Yc, z0, f.yaw, 1.0))
    block_local(f, 0, hd - 0.9, w - 2.0, 1.4)
    block_local(f, -hw + 0.9, 0, 1.4, d - 4.0)
    block_local(f, -0.6, 0.6, 5.2, 1.4)
    with f.at(mb):
        # urinal / toilet trailer along the right side, facing -X
        with mb.at(hw - 1.5, -0.2, z0, rot_z=-PI / 2):
            mb.box_base((0, 0, 0.55), (6.0, 2.4, 2.5), 'paint:#f0f0ec')
            mb.box_base((0, 0, 3.05), (6.1, 2.5, 0.08), 'metal')
            mb.box_base((0, 0, 0.3), (5.6, 2.2, 0.25), 'metal_dark')
            for x in (-1.6, 1.6):
                mb.box((x, -1.21, 1.7), (0.9, 0.04, 2.0), 'paint:#3a4048')
                mb.box((x, -1.24, 2.85), (0.9, 0.02, 0.22), 'emit:#ffffff:4')
                # steps
                for k in range(3):
                    mb.box_base((x, -1.45 - k * 0.28, 0.0), (1.0, 0.28, 0.55 - k * 0.18), 'services.grating')
                mb.tube((x + 0.55, -1.25, 0.6), (x + 0.55, -2.0, 0.0), 0.02, 'steel', segs=5)
                mb.tube((x + 0.55, -1.25, 1.5), (x + 0.55, -2.0, 0.9), 0.02, 'steel', segs=5)
            mb.box((0, -1.21, 2.4), (0.6, 0.03, 0.4), win_mat(1))
            mb.box_base((2.95, 0, 0.0), (0.1, 0.1, 0.55), 'steel')
            mb.tube((3.0, 0, 0.45), (3.6, 0, 0.35), 0.04, 'metal_dark', segs=6)
        # hand-wash: a double trough on legs with mirrors over it, near the entrance
        with mb.at(2.2, -hd + 3.4, z0):
            mb.box_base((0, 0, 0.82), (2.6, 0.9, 0.12), 'steel')
            mb.box_base((0, 0, 0.78), (2.4, 0.7, 0.06), 'chrome')
            for sx in (-1, 1):
                for sy in (-1, 1):
                    mb.tube((sx * 1.15, sy * 0.35, 0), (sx * 1.15, sy * 0.35, 0.82), 0.025, 'steel', segs=5)
            mb.box_base((0, 0, 0.94), (2.6, 0.06, 0.95), 'chrome')
            mb.box_base((0, 0, 1.89), (2.7, 0.1, 0.06), 'metal_dark')
            for x in (-0.8, 0.0, 0.8):
                for sy in (-1, 1):
                    mb.tube((x, sy * 0.06, 1.12), (x, sy * 0.22, 1.12), 0.015, 'chrome', segs=5)
            mb.box_base((1.45, 0, 0.0), (0.5, 0.5, 0.75), 'plastic:#2b6fb3')
        # water tank (IBC cage) feeding the hand-wash
        with mb.at(4.6, -hd + 1.8, z0):
            mb.box_base((0, 0, 0.15), (1.1, 1.0, 1.0), 'plastic:#e9ecee')
            for sx in (-1, 1):
                for sy in (-1, 1):
                    mb.tube((sx * 0.56, sy * 0.51, 0.15), (sx * 0.56, sy * 0.51, 1.17), 0.015, 'steel', segs=4)
            for z in (0.5, 0.85, 1.17):
                mb.box((0, 0, z), (1.14, 1.04, 0.03), 'steel')
            mb.box_base((0, 0, 0.0), (1.2, 1.1, 0.15), 'metal_dark')
            mb.cyl((0, 0, 1.17), 0.15, 0.08, 'plastic:#20242a', segs=10)
        mb.polyline([(4.6, -hd + 1.3, z0 + 0.25), (3.7, -hd + 2.6, z0 + 0.05), (2.2, -hd + 3.1, z0 + 0.05)], 0.03, 'plastic:#2b2f36', segs=5)
        # bins
        bin_(mb, -hw + 1.0, -hd + 1.2)
        bin_(mb, -hw + 1.7, -hd + 1.2, 'plastic:#f2c400')
        # sign pole and lighting mast
        mb.box_base((-2.6, -hd - 0.6, 0), (0.6, 0.6, 0.3), 'concrete')
        mb.cyl((-2.6, -hd - 0.6, 0.3), 0.06, 4.2, 'metal', segs=10)
        mb.box_base((hw - 0.6, -hd + 0.6, 0), (1.0, 1.0, 0.5), 'concrete')
        mb.cyl((hw - 0.6, -hd + 0.6, 0.5), 0.09, 7.0, 'metal', segs=10, r_top=0.06)
        mb.box((hw - 0.6, -hd + 0.6, 7.45), (1.1, 0.12, 0.08), 'metal_dark')
        for sx in (-0.4, 0.4):
            mb.box((hw - 0.6 + sx, -hd + 0.45, 7.35), (0.38, 0.22, 0.26), 'metal_dark')
            mb.box((hw - 0.6 + sx, -hd + 0.33, 7.3), (0.3, 0.02, 0.18), 'emit:#fff1dc:28' if S.night else 'glass')
    # privacy screens with banner wrap: the front (with an opening), the sides
    heras_line(f, [(-hw, -hd), (-1.6, -hd)], banner=True)
    heras_line(f, [(4.0, -hd - 0.4), (hw, -hd - 0.4)], banner=True)
    heras_line(f, [(-hw - 0.3, -hd), (-hw - 0.3, hd)], banner=True)
    heras_line(f, [(hw + 0.3, -hd + 1.5), (hw + 0.3, hd)], banner=True)
    sign(mb, f, -2.6, -hd - 0.6, 4.25, 1.3, 0.9, 'WC', 0.62, 'paint:#14161c', 'emit:#ffffff:9', font='black')
    with f.at(mb):
        mb.box((-2.6, -hd - 0.65, 4.82), (1.3, 0.1, 0.06), 'neon:#3de0ff:12')
    T(f, p['key'].upper().replace('BLOC SANITAR', 'BLOC SANITAR'), -2.6, -hd - 0.67, 3.55, 0.15, 'emit:#ffffff:6', font='bold')
    # the lamp
    X1, Y1 = f.p(hw - 0.6, -hd + 0.4)
    Xc, Yc = f.p(-1.0, -1.5)
    light_spot(f'wc_{p["key"]}', (X1, Y1, 7.2), (Xc, Yc, 0), 9000, color=(1.0, 0.88, 0.72), angle=110, blend=0.6)
    # people: a short queue at the opening, someone washing hands, a cleaner
    rng = ctx.rng(f'svc:wc:{p["key"]}')
    Xq, Yq = f.p(1.2, -hd - 0.8)
    ctx.queue(Xq, Yq, f.yaw + PI, rng.randint(4, 7), seed=f'svc:wc:{p["key"]}')
    person('stand', f, 1.8, -hd + 2.75, PI, z=z0)
    person('stand', f, 2.8, -hd + 2.8, PI, z=z0)
    person('walk', f, -1.0, -1.6, PI * 0.8, z=z0)
    person('staff', f, -4.0, -3.0, 0.6, z=z0)
    mb.build(col)


def medical_point(ctx, col, d, X, Y, yaw):
    mb = MeshBuilder(f'svc_{d["id"]}')
    f = F(X, Y, yaw)
    pagoda(mb, f, 5.0, 2.5, walls='blr', valance='PRIM AJUTOR', val_mat='paint:#c8141e')
    with f.at(mb):
        mb.box_base((0, 0, 0), (4.9, 4.9, 0.06), 'plastic:#9aa1a8')
        stretcher(mb, -1.0, 0.6, 0.0)
        stretcher(mb, 1.0, 0.8, 0.0)
        mb.box_base((0.2, 2.15, 0.06), (1.2, 0.45, 1.6), 'paint:#f2f2ee')
        mb.box((0.2, 1.92, 1.25), (0.5, 0.02, 0.5), 'paint:#d0021b')
        gas_bottle(mb, 1.9, 2.0, 'paint:#e8e8e8')
        gas_bottle(mb, 2.1, 1.75, 'paint:#e8e8e8')
        chair(mb, -1.9, -1.3, PI / 2)
        table(mb, 1.4, -1.5, 0.0, L=1.2, W=0.6)
        crate(mb, -2.0, 1.9, 0.06, 0, 'plastic:#c0392b')
        # red cross sign on a pole at the front corner
        mb.box_base((-2.9, -2.9, 0), (0.6, 0.6, 0.3), 'concrete')
        mb.cyl((-2.9, -2.9, 0.3), 0.06, 4.0, 'metal', segs=10)
        mb.box((-2.9, -2.9, 4.6), (1.2, 0.1, 1.2), 'emit:#ffffff:5')
        mb.box((-2.9, -2.96, 4.6), (0.9, 0.02, 0.3), 'emit:#e0101a:7')
        mb.box((-2.9, -2.96, 4.6), (0.3, 0.02, 0.9), 'emit:#e0101a:7')
        mb.box((-2.9, -2.84, 4.6), (0.9, 0.02, 0.3), 'emit:#e0101a:7')
        mb.box((-2.9, -2.84, 4.6), (0.3, 0.02, 0.9), 'emit:#e0101a:7')
    T(f, 'MEDICAL', -2.9, -2.97, 3.8, 0.28, 'emit:#ffffff:7', font='black')
    T(f, 'MEDICAL', -2.9, -2.83, 3.8, 0.28, 'emit:#ffffff:7', rot=PI, font='black')
    block_local(f, 0, 0, 5.2, 5.2)
    ambulance(mb, f, 5.3, 0.4, 0.0)
    person('medic', f, -0.2, -1.6, 0.2)
    person('medic', f, 1.6, 0.0, -PI / 2)
    person('sit', f, -1.9, -1.3, PI / 2, z=0.52)
    person('stand', f, -0.8, -3.6, PI)
    Xl, Yl = f.p(0, -0.5)
    light_point(f'med_{d["id"]}', Xl, Yl, 2.3, 600, color=(1.0, 0.97, 0.92))
    mb.build(col)


def field_hospital(ctx, col):
    d = ctx.decor_id('spital')
    X0, Y0, X1, Y1 = ctx.rect_world(d)       # -237.5, 40, -205, 95
    mb = MeshBuilder('svc_field_hospital')
    f = F(-224.0, 0.0, 0.0)
    Ys = (84.0, 70.5, 57.0)
    for i, yc in enumerate(Ys):
        frame_tent(mb, F(-224.0, yc, 0.0), 10.0, 13.5, door_side=1, cross=(i != 1))
        ctx.block_rect(-229.5, yc - 6.9, -218.5, yc + 6.9)
    g = F(-224.0, 70.5, 0.0)
    T(g, 'Spital de campanie', 5.12, 0.0, 3.22, 0.42, 'paint:#c8141e', rot=PI / 2, font='black', extrude=0.01)
    # red cross on the middle tent's roof (east slope)
    with g.at(mb):
        mb.box((2.6, 0, 3.75), (0.04, 2.4, 0.8), 'paint:#d0021b', rot_z=0.0)
    # triage canopy east of the middle tent
    tf = F(-212.5, 70.5, PI / 2)       # front looks east
    with tf.at(mb):
        mb.box_base((0, 0, 0), (9.0, 6.0, 0.06), 'plastic:#9aa1a8')
        for x in (-4.4, 0, 4.4):
            for y in (-2.9, 2.9):
                mb.box_base((x, y, 0), (0.1, 0.1, 3.0), 'metal')
        mb.box_base((0, 0, 3.0), (9.4, 6.4, 0.12), 'services.roof')
        mb.box((0, -3.25, 2.85), (9.4, 0.04, 0.4), 'paint:#d0021b')
        for k, x in enumerate((-3.0, -1.0, 1.0, 3.0)):
            stretcher(mb, x, 0.6, 0.0)
        for x in (-3.2, -2.4, 2.4, 3.2):
            chair(mb, x, -1.9, PI)
        table(mb, 0.0, -1.8, 0.0, L=1.8, W=0.7)
        gas_bottle(mb, 4.0, 2.4)
        gas_bottle(mb, 4.2, 2.1)
    T(tf, 'TRIAJ', 0, -3.3, 2.73, 0.24, 'emit:#ffffff:7', font='black')
    ctx.block_box(-212.5, 70.5, 6.2, 9.2)
    # two ambulances and the generator
    ambulance(mb, f, 13.0, 49.5, 0.0)
    ambulance(mb, f, 13.5, 58.0, 0.0)
    generator(mb, F(-234.0, 92.0, 0.0), 0, 0, PI / 2)
    cable(mb, F(0, 0, 0), [(-234.0, 89.6), (-233.0, 86.0), (-229.3, 84.0)])
    # lit red-cross totem by the road side
    with mb.at(-208.5, 91.0, 0):
        mb.box_base((0, 0, 0), (1.6, 1.0, 0.3), 'concrete')
        mb.box_base((0, 0, 0.3), (1.3, 0.5, 5.6), 'paint:#f2f2ee')
        mb.box((-0.26, 0, 4.4), (0.02, 1.2, 0.4), 'emit:#e0101a:8') if False else None
        for sy in (-0.26, 0.26):
            mb.box((0, sy, 4.4), (0.9, 0.02, 0.28), 'emit:#e0101a:8')
            mb.box((0, sy, 4.4), (0.28, 0.02, 0.9), 'emit:#e0101a:8')
            mb.box((0, sy, 2.2), (1.1, 0.02, 2.2), 'emit:#ffffff:4')
    tt = F(-208.5, 91.0, PI / 2)
    T(tt, 'SPITAL', 0, -0.28, 2.8, 0.26, 'paint:#c8141e', font='black')
    tt2 = F(-208.5, 91.0, 0.0)
    T(tt2, 'SPITAL', 0, -0.28, 2.8, 0.26, 'paint:#c8141e', font='black')
    ctx.block_box(-208.5, 91.0, 1.6, 1.0)
    # people
    for k in range(5):
        Xp, Yp = -214.5 + (k % 3) * 2.4, 68.0 + k * 1.3
        ctx.add_person('medic', Xp, Yp, PI / 2 + 0.5 * (k - 2), 0.06)
    for x in (-3.2, -2.4, 2.4):
        person('sit', tf, x, -1.9, PI, z=0.52)
    for yc in Ys:
        ctx.add_person('medic', -217.6, yc + 0.6, PI / 2, 0.0)
        ctx.add_person('staff', -217.0, yc - 1.2, PI, 0.0)
    ctx.add_person('medic', -210.0, 47.5, 0.0, 0.0)
    ctx.add_person('medic', -209.0, 56.5, PI / 2, 0.0)
    ctx.add_person('staff', -232.0, 93.5, -PI / 2, 0.0)
    light_area('spital_triage', (-212.5, 70.5, 2.85), (-212.5, 70.5, 0), 3500, size=(5.0, 8.0))
    light_spot('spital_front', (-208.5, 92.0, 7.0), (-215.0, 70.0, 0), 25000, color=(0.85, 0.92, 1.0), angle=60, blend=0.6)
    mb.build(col)


def command_centre(ctx, col):
    p = ctx.point('Central')
    X, Y = ctx.world(p)
    f = F(X, Y, 0.0)                    # the front looks south (to the north promenade)
    mb = MeshBuilder('svc_command')
    hw, hd = 14.0, 11.0
    with f.at(mb):
        mb.box_base((0, 0, 0), (2 * hw, 2 * hd, 0.05), 'gravel')
        # two storeys of office containers, 3 x 20 ft each, along the back
        Lc, Wc, Hc = 6.06, 2.44, 2.59
        yb = hd - 3.2
        for lvl in range(2):
            z = 0.15 + lvl * Hc
            for i in range(3):
                x = -6.1 + i * 6.1
                mb.box_base((x, yb, z), (Lc, Wc, Hc), 'container:#e8e4da:0')
                for sx in (-1, 1):
                    for sz in (z, z + Hc - 0.14):
                        for sy in (-1, 1):
                            mb.box_base((x + sx * (Lc / 2 - 0.08), yb + sy * (Wc / 2 - 0.08), sz), (0.18, 0.18, 0.14), 'metal_dark')
                # windows and a door on the front face
                for k, wx in enumerate((-1.9, 1.0)):
                    mb.box((x + wx, yb - Wc / 2 - 0.02, z + 1.45), (1.3, 0.04, 1.0), win_mat(i + lvl + k))
                    mb.box((x + wx, yb - Wc / 2 - 0.04, z + 2.0), (1.4, 0.04, 0.06), 'metal')
                mb.box((x + 2.4, yb - Wc / 2 - 0.02, z + 1.05), (0.9, 0.04, 2.0), 'paint:#3a3f44')
                mb.box((x + 2.15, yb - Wc / 2 - 0.05, z + 1.05), (0.05, 0.04, 0.12), 'metal')
                # AC unit on the back
                mb.box_base((x, yb + Wc / 2 + 0.25, z + 1.3), (0.85, 0.35, 0.6), 'plastic:#e6e6e6')
                mb.tube((x, yb + Wc / 2 + 0.43, z + 1.6), (x, yb + Wc / 2 + 0.44, z + 1.6), 0.22, 'metal_dark', segs=12, caps=True)
            mb.box_base((0, yb, 0.0), (18.4, Wc + 0.2, 0.15), 'concrete') if lvl == 0 else None
        # balcony walkway along the upper front, with a railing
        zb = 0.15 + Hc
        yw = yb - Wc / 2 - 0.65
        mb.box_base((0, yw, zb - 0.06), (18.3, 1.3, 0.06), 'services.grating')
        for k in range(10):
            x = -9.1 + k * 18.2 / 9
            mb.tube((x, yw - 0.62, zb - 0.06), (x, yw - 0.62, 0.15), 0.05, 'paint:#e0b020', segs=6) if k % 3 == 0 else None
            mb.tube((x, yw - 0.62, zb), (x, yw - 0.62, zb + 1.1), 0.025, 'paint:#e0b020', segs=6)
        for z in (zb + 0.55, zb + 1.1):
            mb.tube((-9.1, yw - 0.62, z), (9.1, yw - 0.62, z), 0.025, 'paint:#e0b020', segs=6)
        # banner with the name on the railing
        mb.box((0, yw - 0.66, zb + 0.6), (7.0, 0.03, 0.95), 'matte:#0b0d1a')
        mb.box((0, yw - 0.69, zb + 1.05), (7.0, 0.02, 0.05), 'neon:#3de0ff:12')
        # external stair at the east end, up to the walkway
        sx0 = 9.6
        nst = 14
        ys = yw - 0.65 - nst * 0.27
        for k in range(nst):
            zz = 0.15 + (k + 1) * (zb - 0.15) / nst
            mb.box((sx0 + 0.55, ys + k * 0.27 + 0.13, zz - 0.03), (1.0, 0.3, 0.05), 'services.grating')
        for sx in (sx0 + 0.02, sx0 + 1.08):
            mb.tube((sx, ys - 0.1, 0.15), (sx, yw - 0.65, zb), 0.04, 'paint:#e0b020', segs=6)
            mb.tube((sx, ys - 0.1, 1.1), (sx, yw - 0.65, zb + 1.0), 0.025, 'paint:#e0b020', segs=6)
        mb.box_base((sx0 + 0.3, yw, zb - 0.06), (1.6, 1.3, 0.06), 'services.grating')
        mb.tube((sx0 + 1.08, yw - 0.65, zb + 1.0), (sx0 + 1.08, yw + 0.65, zb + 1.0), 0.025, 'paint:#e0b020', segs=6)
        mb.tube((sx0 + 1.08, yw + 0.65, zb), (sx0 + 1.08, yw + 0.65, 0.15), 0.05, 'paint:#e0b020', segs=6)
        # lattice mast with antennas, dishes and cameras (with guy wires)
        mx, my = -9.5, -5.5
        H = 24.0
        mb.box_base((mx, my, 0), (1.6, 1.6, 0.5), 'concrete')
        mb.truss((mx, my, 0.5), (mx, my, H), 0.6, 'steel', chord=0.03, lace=0.015, bay=0.9)
        for k in range(3):
            a = k * 2 * PI / 3 + 0.3
            gx, gy = mx + 4.0 * math.cos(a), my + 4.0 * math.sin(a)
            mb.tube((mx, my, 17.0), (gx, gy, 0.3), 0.015, 'steel', segs=4)
            mb.box_base((gx, gy, 0), (0.6, 0.6, 0.3), 'concrete')
        for k in range(3):
            a = k * 2 * PI / 3
            ax, ay = mx + 0.55 * math.cos(a), my + 0.55 * math.sin(a)
            mb.box_base((ax, ay, 19.5), (0.26, 0.1, 1.5), 'plastic:#f0f0ee', rot_z=a + PI / 2)
            mb.box_base((mx + 0.5 * math.cos(a + 1.0), my + 0.5 * math.sin(a + 1.0), 12.0), (0.3, 0.18, 0.18), 'plastic:#f0f0ee', rot_z=a)
            mb.sphere((mx + 0.66 * math.cos(a + 1.0), my + 0.66 * math.sin(a + 1.0), 12.09), 0.06, 'glass_dark', segs=8, rings=4)
        mb.tube((mx + 0.2, my, H), (mx + 0.2, my, H + 4.5), 0.03, 'steel', segs=6)
        mb.tube((mx - 0.2, my + 0.1, H), (mx - 0.2, my + 0.1, H + 3.0), 0.04, 'plastic:#f0f0ee', segs=6)
        mb.sphere((mx + 0.2, my, H + 4.55), 0.09, 'emit:#ff2010:30', segs=8, rings=5)
        mb.sphere((mx + 0.3, my, 14.0), 0.07, 'emit:#ff2010:30', segs=8, rings=5)
        for (dz, a, r) in ((16.0, 0.8, 0.55), (21.0, 2.6, 0.4)):
            with mb.at(mx + 0.7 * math.cos(a), my + 0.7 * math.sin(a), dz, rot_z=a - PI / 2):
                with mb.at(matrix=Matrix.Rotation(PI / 2 - 0.15, 4, 'X')):
                    mb.lathe([(0.02, 0.0), (r * 0.5, 0.05), (r * 0.85, 0.14), (r, 0.22)], (0, 0, 0), 'plastic:#ecece8', segs=16)
                    mb.tube((0, 0, 0.0), (0, 0, r * 0.9), 0.02, 'metal_dark', segs=4)
        # satellite truck parked in the yard
        with mb.at(5.0, -5.0, 0, rot_z=PI / 2):
            for x in (-1.0, 1.0):
                for y in (-2.8, 1.2, 2.6):
                    mb.tube((x - 0.15, y, 0.5), (x + 0.15, y, 0.5), 0.5, 'rubber', segs=14, caps=True)
            mb.box_base((0, 0, 0.45), (2.4, 9.0, 0.4), 'metal_dark')
            mb.box_base((0, 1.2, 0.85), (2.5, 6.4, 2.9), 'paint:#f0f0ee')
            side_prism(mb, [(-4.5, 0.85), (-4.5, 2.5), (-4.2, 3.4), (-2.0, 3.45), (-2.0, 0.85)], -1.22, 1.22, 'paint:#25303f')
            mb.quad((-1.12, -4.21, 3.35), (1.12, -4.21, 3.35), (1.12, -4.52, 2.55), (-1.12, -4.52, 2.55), 'glass_dark')
            for x in (-0.9, 0.9):
                mb.box((x, -4.55, 1.3), (0.4, 0.04, 0.2), 'emit:#fff6e0:6' if S.night else 'chrome')
            mb.box((1.26, 1.2, 2.4), (0.02, 5.5, 0.18), 'paint:#1d5fc8')
            mb.box((-1.26, 1.2, 2.4), (0.02, 5.5, 0.18), 'paint:#1d5fc8')
            mb.box_base((0, 3.0, 3.75), (1.2, 1.2, 0.25), 'metal_dark')
            with mb.at(0, 3.0, 4.2):
                with mb.at(matrix=Matrix.Rotation(-0.75, 4, 'X')):
                    mb.lathe([(0.04, 0.0), (0.6, 0.06), (1.0, 0.18), (1.2, 0.3)], (0, 0, 0), 'plastic:#ecece8', segs=20)
                    for k in range(3):
                        a = k * 2 * PI / 3
                        mb.tube((1.1 * math.cos(a), 1.1 * math.sin(a), 0.28), (0, 0, 1.0), 0.02, 'metal_dark', segs=4)
                    mb.box((0, 0, 1.02), (0.16, 0.16, 0.16), 'metal_dark')
            mb.box_base((0, -1.2, 3.75), (0.8, 0.5, 0.18), 'metal_dark')
            mb.box_base((1.6, 2.0, 0.0), (0.8, 0.8, 0.85), 'metal_dark') if False else None
        # generators behind the yard corner, with cables to the containers
    generator(mb, f, 11.6, 3.6, PI / 2)
    generator(mb, f, -12.2, 4.6, PI / 2, mat='paint:#2f6b4a')
    cable(mb, f, [(11.6, 1.5), (10.8, 0.5), (8.5, 0.6), (7.0, 5.6)])
    cable(mb, f, [(-12.2, 6.8), (-11.0, 7.6), (-9.0, 6.5)])
    cable(mb, f, [(11.0, 1.6), (6.0, -2.5), (5.0, -3.6)])
    # the fenced yard with a gate in the front, a guard hut and a flag
    heras_line(f, [(-1.75 - 3.5 * 3, -hd), (-hw, -hd), (-hw, hd), (hw, hd), (hw, -hd), (1.75 + 3.5 * 3, -hd)])
    heras_line(f, [(-1.75 - 3.5 * 3, -hd), (-2.8, -hd)])
    heras_line(f, [(2.8, -hd), (1.75 + 3.5 * 3, -hd)])
    heras_line(f, [(-2.6, -hd - 0.4), (-2.6, -hd - 4.0)])            # the gate leaf swung open
    with f.at(mb):
        with mb.at(4.6, -hd + 1.6, 0):
            mb.box_base((0, 0, 0.05), (1.8, 1.8, 2.4), 'paint:#e8e4da')
            mb.box_base((0, 0, 2.45), (2.1, 2.1, 0.1), 'metal_dark')
            mb.box((0, -0.91, 1.5), (1.3, 0.03, 0.8), win_mat(1))
            mb.box((-0.91, 0, 1.5), (0.03, 1.1, 0.8), win_mat(0))
        mb.box_base((-3.5, -hd - 0.6, 0), (0.5, 0.5, 0.25), 'concrete')
        mb.cyl((-3.5, -hd - 0.6, 0.25), 0.04, 3.2, 'metal', segs=8)
        mb.box((-3.5, -hd - 0.6, 2.2), (1.2, 0.08, 0.7), 'paint:#c8141e')
        mb.box_base((0, -hd - 1.0, 0), (5.2, 2.0, 0.06), 'concrete')
    T(f, 'Comandă', 0, yb - Wc / 2 - 0.65 - 0.72, zb + 0.32, 0.62, 'emit:#ffffff:8', font='black')
    g = f.sub(-3.5, -hd - 0.65, 0.0)
    T(g, 'ACCES INTERZIS', 0, 0, 2.12, 0.13, 'emit:#ffffff:6', font='black')
    T(g, 'PERSONAL AUTORIZAT', 0, 0, 1.92, 0.1, 'emit:#ffffff:5', font='bold')
    ctx.block_rect(X - hw, Y + hd - 5.2, X + hw, Y + hd)
    block_local(f, 5.0, -5.0, 9.2, 2.6, PI / 2)
    block_local(f, -9.5, -5.5, 1.6, 1.6)
    block_local(f, 4.6, -hd + 1.6, 2.0, 2.0)
    # people: staff on the balcony and in the yard, security at the gate
    for k, x in enumerate((-6.0, -2.5, 3.5)):
        person('staff', f, x, yw, PI if k != 1 else 0.0, z=zb)
    for (x, y, r) in ((-6.5, -1.5, 0.3), (-5.6, -2.3, 2.5), (2.0, 1.0, PI), (8.0, -3.0, -1.0), (0.5, 4.5, 0.0), (-2.5, 3.8, PI)):
        person('staff', f, x, y, r)
    person('security', f, -1.2, -hd - 0.8, 0.0)
    person('security', f, 1.3, -hd - 0.7, 0.2)
    person('security', f, 4.6, -hd + 1.6, 0.0)
    Xl, Yl = f.p(0.0, 0.0)
    light_spot('cmd_yard', (Xl - 9.5, Yl - 5.0, 11.0), (Xl + 1.0, Yl + 1.0, 0), 30000, color=(0.85, 0.93, 1.0), angle=75, blend=0.5)
    Xg, Yg = f.p(0.0, -hd - 0.3)
    light_point('cmd_gate', Xg, Yg, 4.5, 1500, color=(1.0, 0.85, 0.65))
    mb.build(col)


# ----------------------------------------------------------------------------------------------------------------------
# placement
# ----------------------------------------------------------------------------------------------------------------------
SANITARY_PLACE = {
    # key: (world X, world Y, yaw, w, d) where the layout point had to move off an alley or a neighbour
    'Bloc sanitar 2': (115.0, 194.0, 0.0, 16.0, 11.0),          # north of the north promenade
    'Bloc sanitar 3': (-241.0, -30.0, PI, 16.0, 11.0),          # west of the VIP zone, against the fence
    'Bloc sanitar 6': (167.5, 50.0, PI / 2, 16.0, 12.0),         # west of the east promenade, front to it
}


def _clear(ctx, X, Y, yaw, w, d):
    worst = 1e9
    for lx in (-w / 2, 0, w / 2):
        for ly in (-d / 2, 0, d / 2):
            wx, wy = local_to_world(X, Y, yaw, lx, ly)
            worst = min(worst, ctx.alley_clearance(wx, wy))
    return worst


def _place(ctx, X, Y, yaw, w, d, maxoff=13.0):
    """Moves a footprint the least distance (up to maxoff) to get it off the alley paving."""
    if _clear(ctx, X, Y, yaw, w, d) > 0.5:
        return X, Y
    best = None
    for r in range(1, int(maxoff) + 1):
        for k in range(24):
            a = k * 2 * PI / 24
            nx, ny = X + r * math.cos(a), Y + r * math.sin(a)
            c = _clear(ctx, nx, ny, yaw, w, d)
            if c > 0.5 and (best is None or c > best[0]):
                best = (c, nx, ny)
        if best:
            return best[1], best[2]
    return X, Y


def build(ctx):
    S.ctx = ctx
    S.night = ctx.night
    S.barriers, S.toilets, S.heras, S.heras_b, S.lamps = [], [], [], [], 0
    _register()
    col = ctx.col(COL)

    entrance_nw(ctx, col)
    control_tents(ctx, col, 'nv', [(-190.0, y) for y in (204.5, 211.0, 217.5, 224.0, 230.5)], -PI / 2)
    command_centre(ctx, col)

    entrance_se(ctx, col)
    control_tents(ctx, col, 'se', [(174.0, -171.0), (180.5, -171.0), (187.0, -171.0)], 0.0)
    ticket_booth(ctx, col)

    # info points: a kiosk with a tall totem
    for p in ctx.of_kind('punct_info'):
        X, Y = ctx.world(p)
        yaw = ctx.yaw(p)
        if p['key'] == 'Punct info 2':
            X, Y, yaw = 203.5, -228.5, PI / 2          # next to the ticket booth, facing the path in
        elif p['key'] == 'Punct info 3':
            X, Y, yaw = 2.0, -49.0, 0.0                # moved off the south alley, facing it
        else:
            X, Y = _place(ctx, X, Y, yaw, 7.0, 4.0)
        info_point(ctx, col, p, X, Y, yaw, p['name'])

    for p in ctx.of_kind('bloc_sanitar'):
        if p['key'] in SANITARY_PLACE:
            X, Y, yaw, w, d = SANITARY_PLACE[p['key']]
        else:
            X, Y = ctx.world(p)
            yaw = ctx.yaw(p)
            w, d = 16.0, 12.0
            X, Y = _place(ctx, X, Y, yaw, w + 1.0, d + 2.0)
        sanitary(ctx, col, p, X, Y, yaw, w, d)

    MED = {'medical-3': (225.5, -176.0), 'medical-4': (-19.0, -36.0)}
    for d in ctx.decor_of('medical'):
        X, Y = MED.get(d['id'], ctx.world(d))
        yaw = yaw_to_centre(X, Y)
        medical_point(ctx, col, d, X, Y, yaw)

    field_hospital(ctx, col)

    # instanced things
    if S.barriers:
        ctx.scatter('svc_barriers', proto_barrier(col), S.barriers, col)
    if S.toilets:
        ctx.scatter('svc_toilets', proto_toilet(col), S.toilets, col)
    if S.heras:
        ctx.scatter('svc_heras', proto_heras(col, False), S.heras, col)
    if S.heras_b:
        ctx.scatter('svc_heras_banner', proto_heras(col, True), S.heras_b, col)
    print(f'[services] barriers {len(S.barriers)}  toilets {len(S.toilets)}  fence panels {len(S.heras) + len(S.heras_b)}  lamps {S.lamps}')
