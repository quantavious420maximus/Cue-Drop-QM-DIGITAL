"""
Cue Drop festival map: the PEOPLE module.

Turns every request in ctx.people into a clothed human figure and adds ambient walkers along the alleys and small
standing groups on the open ground. Figures are a library of protos (built once at the origin, front -Y, standing on
z = 0) drawn with ctx.scatter; colour variety comes from the per-instance random value in the 'people.*' materials,
scrambled differently per garment slot so that skin, hair, top, bottom and shoes change independently.

A figure is lofted from elliptical cross-sections along a posed skeleton (forward kinematics: pelvis, a bending spine,
arms and legs given as spherical angles). Clothes are separate shells laid over the same skeleton, slightly larger
than the body, open at hems, necks and sleeves.
"""
import math
import time

import bpy
from mathutils import Matrix, Vector

from . import materials
from .core import HALF, PI, S, MeshBuilder, front_dir, right_dir

MAX_FIGURES = 30000
LINEUP_X0, LINEUP_Y0 = -36.0, 30.0   # the demo line-up of every proto (only with --demo-people)
AMBIENT_WALKERS = 2500
AMBIENT_GROUND = 1500
SEAT = 0.45

# ======================================================================================================================
# materials
# ======================================================================================================================
SKIN = ['#e6b898', '#e0ad8a', '#d8a07c', '#cd946e', '#eabf9f', '#c48760', '#b3764f', '#9c6342', '#7b4a2f', '#55331f']
HAIR = ['#120e0c', '#1d1410', '#2a1b12', '#2a1b12', '#3b2617', '#4a301d', '#5e3d23', '#7a5434', '#a7834f', '#cfae78',
        '#8a3a1c', '#d46a9c', '#3a58c8', '#e6dfcc', '#151110', '#2a1b12']
TOPS = ['#f2f0ea', '#f2f0ea', '#131416', '#131416', '#7d8086', '#1e2a44', '#b8322e', '#f1c232', '#ef8fb0', '#2a9d8f',
        '#55603a', '#b39ddb', '#f07b3f', '#86c5e8', '#e9e2c8', '#6b2d5c']
TOP_ALT = ['#131416', '#f2f0ea', '#1e2a44', '#c0392b', '#f1c232', '#3de0ff']
TOP2 = ['#2e6f8e', '#b8322e', '#efe9da', '#2f4f3a', '#e9b949', '#1b1b1d', '#7c4a9e', '#d9d2c3', '#3a6ea5', '#c7643c']
BOTTOMS = ['#b9a27a', '#16171a', '#1e2a44', '#4f5a36', '#e9e6df', '#d8c8a8', '#8e2b2b', '#e6a5b8', '#6c6f73', '#8fb8d8',
           '#16171a', '#2b2b2e']
DENIM = ['#1b2840', '#22375c', '#2e4a73', '#3f6089', '#5b7ea8', '#7d9cc0', '#1a1c22', '#22375c', '#2e4a73', '#9db3cf']
DRESS = ['#f3efe4', '#e8a0b4', '#f2d16b', '#9ec7e6', '#c84a4a', '#26262f', '#7fbf9a', '#f5a05a', '#b56fd0', '#ffffff']
SWIM = ['#ff5a3c', '#ffd23f', '#1fb5c9', '#3a7bd5', '#ef4f8b', '#2fbf71', '#1c1c1c', '#f7f2e8']
BIKINI = ['#e83a5f', '#111111', '#f7f2e8', '#2fb3c4', '#f4c542', '#7a4fd0', '#ff7f50']
SHOES = ['#f4f4f2', '#f4f4f2', '#f4f4f2', '#f4f4f2', '#141414', '#141414', '#8d9096', '#b52d2d', '#1e2a44', '#d9cdb5',
         '#2f6f5e', '#f0c419']
SOLES = ['#f6f5f0', '#f6f5f0', '#f6f5f0', '#b88a55', '#1a1a1a']
SANDALS = ['#1a1a1a', '#5b3a22', '#a8794b', '#d9c6a5', '#1f3f7a', '#c0392b']
HOODIE = ['#2b2b2b', '#6c6f73', '#1e2a44', '#8a2b2b', '#d8d4cc', '#3f5a3c', '#c9b48a', '#5b3f8c']
CAPS = ['#111111', '#f2f2f2', '#1e2a44', '#b33a3a', '#d9c39a', '#3c6e4f', '#e8b23a', '#ff6fa0']
BUCKET = ['#e9dfc6', '#141414', '#3c6e4f', '#f2a03d', '#86c5e8', '#f2f0ea']
BAGS = ['#151515', '#2f2f2f', '#4b5a3a', '#8a6a3f', '#2b4a7a', '#c43b3b', '#e0d6c0', '#151515']
NEON = ['#ff3d9a', '#3de0ff', '#7dff6a', '#ffb020', '#a177ff', '#ff6b4a']
FLOWERS = ['#ff6fa0', '#ffd23f', '#ffffff', '#b07cff', '#ff8a3d', '#ff4d6d']
CREW = ['#141414', '#e2205b', '#141414', '#2b2f8a']
APRON = ['#1a1a1a', '#3a2a1e', '#22402f', '#7a1f2b']
CUPS = ['#c0392b', '#f2f2f2', '#e0a030', '#c0392b', '#2b6fb3']


def _scr(nt, k, off):
    """The per-instance random value, scrambled for one slot (so slots do not change colour together)."""
    return nt.math('FRACT', nt.math('ADD', nt.math('MULTIPLY', nt.random(), k), off))


def _weave(nt, scale=420.0, strength=0.25):
    P = nt.coords()
    w = nt.math('MULTIPLY', nt.wave(P, scale, direction='X'), nt.wave(P, scale, direction='Z'))
    n = nt.noise(P, 60.0, detail=2)
    return nt.bump(nt.math('ADD', nt.math('MULTIPLY', w, 0.7), nt.math('MULTIPLY', n, 0.3)), strength, 0.002)


def _cloth(nt, col, rough=0.86, sheen=0.35, bump=0.25, **extra):
    nt.pbr(col, rough=rough, normal=_weave(nt, strength=bump), Sheen_Weight=sheen, **extra)


def _shade(nt, col, amt=0.14, scale=7.0):
    """Gentle folds / wear: darkens the colour by a soft noise."""
    return nt.mix(nt.math('MULTIPLY', nt.noise(nt.coords(), scale, detail=4), amt), col, '#000000')


def _m_skin(nt):
    P = nt.coords()
    col = nt.pick(SKIN, _scr(nt, 13.0, 0.11))
    col = nt.mix(nt.math('MULTIPLY', nt.noise(P, 18.0, detail=3), 0.10), col, '#7a3b2a')
    nt.pbr(col, rough=0.45, normal=nt.bump(nt.noise(P, 90.0, detail=2), 0.08, 0.002),
           Subsurface_Weight=0.12, Subsurface_Radius=(1.0, 0.35, 0.2), Subsurface_Scale=0.015, Specular_IOR_Level=0.45)


def _hair_col(nt):
    return nt.pick(HAIR, _scr(nt, 29.0, 0.37))


def _m_hair(nt):
    P = nt.coords()
    mp = nt.new('ShaderNodeMapping', Vector=P, Scale=(60.0, 60.0, 5.0))
    strands = nt.noise(mp.outputs[0], 3.0, detail=4, rough=0.6, distortion=0.4)
    col = nt.mix(nt.math('MULTIPLY', strands, 0.35), _hair_col(nt), '#000000')
    nt.pbr(col, rough=0.42, normal=nt.bump(strands, 0.6, 0.004), Sheen_Weight=0.6, Specular_IOR_Level=0.6)


def _m_hair_curly(nt):
    P = nt.coords()
    curls = nt.voronoi(P, 90.0)
    col = nt.mix(nt.math('MULTIPLY', curls, 0.4), _hair_col(nt), '#000000')
    nt.pbr(col, rough=0.6, normal=nt.bump(curls, 0.9, 0.006), Sheen_Weight=0.5)


def _m_hair_shaved(nt):
    P = nt.coords()
    skin = nt.pick(SKIN, _scr(nt, 13.0, 0.11))
    col = nt.mix(0.72, skin, _hair_col(nt))
    nt.pbr(col, rough=0.7, normal=nt.bump(nt.noise(P, 200.0, detail=1), 0.3, 0.001))


def _m_top(nt):
    P = nt.coords()
    x, y, z = nt.xyz(P)
    r2 = _scr(nt, 71.0, 0.57)
    base = nt.pick(TOPS, _scr(nt, 37.0, 0.13))
    alt = nt.pick(TOP_ALT, _scr(nt, 113.0, 0.31))
    stripe = nt.math('GREATER_THAN', nt.math('FRACT', nt.math('DIVIDE', z, 0.055)), 0.5)
    stripe_on = nt.math('LESS_THAN', r2, 0.17)
    col = nt.mix(nt.math('MULTIPLY', stripe, stripe_on), base, alt)
    # a large round chest print (no brand, just a shape) on some
    d = nt.math('SQRT', nt.math('ADD', nt.math('POWER', x, 2.0), nt.math('POWER', nt.math('SUBTRACT', z, 1.27), 2.0)))
    ring = nt.math('MULTIPLY', nt.math('LESS_THAN', d, 0.085), nt.math('LESS_THAN', y, 0.0))
    ring = nt.math('MULTIPLY', ring, nt.math('GREATER_THAN', r2, 0.78))
    grain = nt.math('GREATER_THAN', nt.noise(P, 30.0, detail=3), 0.5)
    col = nt.mix(ring, col, nt.mix(grain, alt, '#f6f1e4'))
    # tie-dye on a few
    td = nt.math('MULTIPLY', nt.math('GREATER_THAN', r2, 0.62), nt.math('LESS_THAN', r2, 0.74))
    swirl = nt.noise(P, 4.0, detail=3, distortion=4.0, color=True)
    col = nt.mix(td, col, nt.mix(0.45, swirl, base))
    _cloth(nt, _shade(nt, col), rough=0.88)


def _m_top2(nt):
    P = nt.coords()
    x, y, z = nt.xyz(P)
    r = _scr(nt, 53.0, 0.71)
    base = nt.pick(TOP2, _scr(nt, 19.0, 0.29))
    # plaid
    a = nt.math('GREATER_THAN', nt.math('FRACT', nt.math('DIVIDE', z, 0.09)), 0.62)
    b = nt.math('GREATER_THAN', nt.math('FRACT', nt.math('DIVIDE', nt.math('ADD', x, y), 0.09)), 0.62)
    plaid = nt.math('MAXIMUM', nt.math('MULTIPLY', a, 0.6), nt.math('MULTIPLY', b, 0.6))
    plaid_col = nt.mix(plaid, base, '#141416')
    # tropical print
    cells = nt.voronoi(P, 11.0)
    leaf = nt.math('LESS_THAN', cells, 0.32)
    trop_col = nt.mix(leaf, base, nt.pick(['#f2e6c9', '#2f7a4a', '#f08a5d', '#f9d45c'], _scr(nt, 7.0, 0.5)))
    col = nt.mix(nt.math('LESS_THAN', r, 0.35), base, plaid_col)
    col = nt.mix(nt.math('GREATER_THAN', r, 0.6), col, trop_col)
    _cloth(nt, _shade(nt, col), rough=0.8)


def _m_bottom(nt):
    _cloth(nt, _shade(nt, nt.pick(BOTTOMS, _scr(nt, 43.0, 0.77)), 0.18), rough=0.85)


def _m_denim(nt):
    P = nt.coords()
    mp = nt.new('ShaderNodeMapping', Vector=P, Rotation=(0.0, 0.7, 0.0))
    twill = nt.wave(mp.outputs[0], 380.0, direction='X')
    fade = nt.noise(P, 5.0, detail=4)
    base = nt.pick(DENIM, _scr(nt, 41.0, 0.21))
    col = nt.mix(nt.math('MULTIPLY', nt.ramp(fade, [(0.45, 0.0), (0.75, 1.0)]), 0.35), base, '#9fb3cc')
    col = nt.mix(nt.math('MULTIPLY', twill, 0.18), col, '#0b0f18')
    nt.pbr(col, rough=0.9, normal=nt.bump(twill, 0.3, 0.002), Sheen_Weight=0.25)


def _m_dress(nt):
    P = nt.coords()
    r = _scr(nt, 61.0, 0.47)
    base = nt.pick(DRESS, _scr(nt, 23.0, 0.63))
    cells = nt.voronoi(P, 26.0)
    dots = nt.math('MULTIPLY', nt.math('LESS_THAN', cells, 0.16), nt.math('GREATER_THAN', r, 0.45))
    col = nt.mix(dots, base, nt.pick(FLOWERS, _scr(nt, 5.0, 0.2)))
    _cloth(nt, _shade(nt, col, 0.12), rough=0.75, sheen=0.5)


def _m_swim(nt):
    P = nt.coords()
    r = _scr(nt, 67.0, 0.19)
    base = nt.pick(SWIM, _scr(nt, 31.0, 0.83))
    cells = nt.voronoi(P, 14.0)
    col = nt.mix(nt.math('MULTIPLY', nt.math('LESS_THAN', cells, 0.25), nt.math('GREATER_THAN', r, 0.5)), base, '#f7f2e8')
    nt.pbr(col, rough=0.55, normal=_weave(nt, strength=0.15), Sheen_Weight=0.2)


def _m_bikini(nt):
    nt.pbr(nt.pick(BIKINI, _scr(nt, 17.0, 0.41)), rough=0.5, Sheen_Weight=0.2)


def _m_shoe(nt):
    _cloth(nt, nt.pick(SHOES, _scr(nt, 47.0, 0.09)), rough=0.6, sheen=0.1, bump=0.15)


def _m_sole(nt):
    nt.pbr(nt.pick(SOLES, _scr(nt, 83.0, 0.66)), rough=0.7)


def _m_sandal(nt):
    nt.pbr(nt.pick(SANDALS, _scr(nt, 89.0, 0.12)), rough=0.6)


def _m_hoodie(nt):
    _cloth(nt, _shade(nt, nt.pick(HOODIE, _scr(nt, 97.0, 0.52)), 0.25, 5.0), rough=0.95, sheen=0.5, bump=0.4)


def _m_cap(nt):
    nt.pbr(nt.pick(CAPS, _scr(nt, 101.0, 0.33)), rough=0.8, normal=_weave(nt, strength=0.2), Sheen_Weight=0.2)


def _m_bucket(nt):
    _cloth(nt, nt.pick(BUCKET, _scr(nt, 103.0, 0.7)), rough=0.9)


def _m_bag(nt):
    nt.pbr(nt.pick(BAGS, _scr(nt, 107.0, 0.27)), rough=0.55, normal=_weave(nt, 300.0, 0.15), Sheen_Weight=0.1)


def _m_flowers(nt):
    c = nt.voronoi(nt.coords(), 30.0, out='Color')
    nt.pbr(nt.pick(FLOWERS, c), rough=0.6, Sheen_Weight=0.4)


def _m_leaves(nt):
    nt.pbr('#3c6a2e', rough=0.6)


def _m_band(nt):
    nt.emit(nt.pick(NEON, _scr(nt, 109.0, 0.44)), 7.0)


def _m_glow(nt):
    nt.emit(nt.mix(0.2, nt.pick(NEON, _scr(nt, 127.0, 0.81)), '#ffffff'), 12.0)


def _m_glasses(nt):
    nt.pbr('#08090b', rough=0.08, Coat_Weight=1.0, Coat_Roughness=0.02)


def _m_eye(nt):
    nt.pbr('#1b120d', rough=0.15, Coat_Weight=0.6)


def _m_lips(nt):
    nt.pbr(nt.mix(0.55, nt.pick(SKIN, _scr(nt, 13.0, 0.11)), '#8a3b3b'), rough=0.4)


def _m_crew(nt):
    _cloth(nt, _shade(nt, nt.pick(CREW, _scr(nt, 131.0, 0.5))), rough=0.82)


def _m_black(nt):
    _cloth(nt, _shade(nt, '#121315', 0.3), rough=0.8)


def _m_reflect(nt):
    P = nt.coords()
    nt.pbr('#c9ccd0', rough=0.25, metal=0.6, normal=nt.bump(nt.voronoi(P, 400.0), 0.2, 0.001),
           Emission_Color='#e8ecf2', Emission_Strength=0.5)


def _m_hivis(nt):
    col = nt.pick(['#cfee1c', '#cfee1c', '#ff7a1a'], _scr(nt, 137.0, 0.3))
    nt.pbr(col, rough=0.7, normal=_weave(nt, 260.0, 0.3), Emission_Color=col, Emission_Strength=0.25)


def _m_medic(nt):
    _cloth(nt, _shade(nt, '#b3121b'), rough=0.7)


def _m_medic_pants(nt):
    _cloth(nt, _shade(nt, '#1d2233'), rough=0.85)


def _m_white(nt):
    _cloth(nt, '#efefea', rough=0.85)


def _m_apron(nt):
    _cloth(nt, _shade(nt, nt.pick(APRON, _scr(nt, 139.0, 0.15))), rough=0.75)


def _m_bartee(nt):
    _cloth(nt, _shade(nt, nt.pick(['#121315', '#f1efe8', '#121315'], _scr(nt, 149.0, 0.6))), rough=0.85)


def _m_cup(nt):
    nt.pbr(nt.pick(CUPS, _scr(nt, 151.0, 0.4)), rough=0.3, Specular_IOR_Level=0.6, Coat_Weight=0.3)


def _m_beer(nt):
    nt.pbr('#d9962b', rough=0.2, Emission_Color='#d9962b', Emission_Strength=0.1)


def _m_lanyard(nt):
    nt.pbr(nt.pick(['#d42a2a', '#1f5fbf', '#141414'], _scr(nt, 157.0, 0.2)), rough=0.6)


def _m_card(nt):
    nt.pbr('#f4f4f2', rough=0.3, Emission_Color='#f4f4f2', Emission_Strength=0.15)


MATS = {
    'people.skin': _m_skin, 'people.hair': _m_hair, 'people.hair_curly': _m_hair_curly, 'people.hair_shaved': _m_hair_shaved,
    'people.top': _m_top, 'people.top2': _m_top2, 'people.bottom': _m_bottom, 'people.denim': _m_denim,
    'people.dress': _m_dress, 'people.swim': _m_swim, 'people.bikini': _m_bikini, 'people.shoe': _m_shoe,
    'people.sole': _m_sole, 'people.sandal': _m_sandal, 'people.hoodie': _m_hoodie, 'people.cap': _m_cap,
    'people.bucket': _m_bucket, 'people.bag': _m_bag, 'people.flowers': _m_flowers, 'people.leaves': _m_leaves,
    'people.band': _m_band, 'people.glow': _m_glow, 'people.glasses': _m_glasses, 'people.eye': _m_eye,
    'people.lips': _m_lips, 'people.crew': _m_crew, 'people.black': _m_black, 'people.reflect': _m_reflect,
    'people.hivis': _m_hivis, 'people.medic': _m_medic, 'people.medic_pants': _m_medic_pants, 'people.white': _m_white,
    'people.apron': _m_apron, 'people.bartee': _m_bartee, 'people.cup': _m_cup, 'people.beer': _m_beer,
    'people.lanyard': _m_lanyard, 'people.card': _m_card,
}


def register_materials():
    for k, fn in MATS.items():
        materials.register(k, fn)


# ======================================================================================================================
# geometry helpers
# ======================================================================================================================
def _se(c, s, ex):
    """Superellipse cos/sin (ex = 2 is an ellipse, larger is boxier)."""
    if ex == 2.0:
        return c, s
    p = 2.0 / ex
    return math.copysign(abs(c) ** p, c), math.copysign(abs(s) ** p, s)


def ring(c, u, v, ru, rv_front, rv_back=None, n=8, ex=2.0, t0=0.0, t1=None):
    """Points of a (super)ellipse around c in the plane (u, v). The -v side uses rv_front, the +v side rv_back.
    With t1 given, an open arc from t0 to t1 (n points, both ends included)."""
    rb = rv_front if rv_back is None else rv_back
    out = []
    for i in range(n):
        t = 2 * PI * i / n if t1 is None else t0 + (t1 - t0) * i / (n - 1)
        ct, st = _se(math.cos(t), math.sin(t), ex)
        rv = rv_front if st < 0 else rb
        out.append(tuple(c + u * (ru * ct) + v * (rv * st)))
    return out


def sheet(mb, rows, mat, smooth=True):
    """An open grid through rows of points (no wrap-around)."""
    n = len(rows[0])
    pts = [p for r in rows for p in r]
    faces = []
    for j in range(len(rows) - 1):
        for i in range(n - 1):
            a = j * n + i
            faces.append((a, a + 1, a + 1 + n, a + n))
    mb.add(pts, faces, mat, smooth)


def chain(mb, pts, rads, mat, n=8, hint=(0.0, 1.0, 0.0), cap0=False, cap1=False, ex=2.0):
    """A lofted limb through points with (ru, rv) radii per point; frames carried along the chain."""
    pts = [Vector(p) for p in pts]
    prev = Vector(hint)
    rings = []
    for i, p in enumerate(pts):
        a = pts[max(0, i - 1)]
        b = pts[min(len(pts) - 1, i + 1)]
        t = b - a
        if t.length < 1e-9:
            t = Vector((0, 0, 1))
        t.normalize()
        u = prev - t * prev.dot(t)
        if u.length < 1e-5:
            u = Vector((1, 0, 0)) - t * t.x
        u.normalize()
        prev = u
        v = t.cross(u)
        ru, rv = rads[i]
        rings.append(ring(p, u, v, ru, rv, n=n, ex=ex))
    mb.loft(rings, mat, smooth=True, cap_start=cap0, cap_end=cap1)


def frame(origin, x, y, z):
    return Matrix(((x.x, y.x, z.x, origin.x), (x.y, y.y, z.y, origin.y), (x.z, y.z, z.z, origin.z), (0, 0, 0, 1)))


def look_frame(origin, front, up=Vector((0, 0, 1))):
    """A frame at origin whose local -Y looks along `front` and whose Z is as close to `up` as possible."""
    f = Vector(front).normalized()
    y = -f
    z = Vector(up) - y * Vector(up).dot(y)
    if z.length < 1e-5:
        z = Vector((0, 0, 1)) - y * y.z if abs(y.z) < 0.9 else Vector((1, 0, 0))
    z.normalize()
    x = y.cross(z)
    return frame(Vector(origin), x, y, z)


def axis_frame(origin, zdir, ref):
    """A frame at origin whose local Z is `zdir` and whose local Y is as close to `ref` as possible."""
    z = Vector(zdir).normalized()
    y = Vector(ref) - z * Vector(ref).dot(z)
    if y.length < 1e-5:
        y = Vector((0, 1, 0)) - z * z.y
    y.normalize()
    x = y.cross(z)
    return frame(Vector(origin), x, y, z)


def sdir(el, az, s):
    """A limb direction: el = degrees from hanging straight down (180 = straight up), az = degrees in the horizontal
    plane from straight outward (0) to forward (90), inward (180) or backward (-90). s = +1 left side (+X), -1 right."""
    e, a = math.radians(el), math.radians(az)
    return Vector((s * math.sin(e) * math.cos(a), -math.sin(e) * math.sin(a), -math.cos(e)))


_TEXT = {}


def text_mesh(word, size):
    """Letters as raw (verts, faces), baseline centred at the origin, lying in XY and reading along +X."""
    key = (word, size)
    if key not in _TEXT:
        from .core import font
        cu = bpy.data.curves.new('people_txt', 'FONT')
        f = font('bold')
        if f is not None:
            cu.font = f
        cu.body = word
        cu.size = size
        cu.align_x = 'CENTER'
        cu.resolution_u = 3
        ob = bpy.data.objects.new('people_txt', cu)
        me = bpy.data.meshes.new_from_object(ob)
        _TEXT[key] = ([tuple(v.co) for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
        bpy.data.objects.remove(ob)
        bpy.data.curves.remove(cu)
        bpy.data.meshes.remove(me)
    return _TEXT[key]


# ======================================================================================================================
# the body
# ======================================================================================================================
# torso rings: a (height as a fraction of the standing height), then (half width, front depth, back depth) in units of
# H for men and for women
TORSO = [
    (0.455, (0.058, 0.044, 0.050), (0.064, 0.046, 0.054)),
    (0.490, (0.094, 0.057, 0.067), (0.104, 0.060, 0.077)),
    (0.530, (0.100, 0.061, 0.073), (0.111, 0.062, 0.086)),
    (0.570, (0.097, 0.059, 0.066), (0.104, 0.058, 0.071)),
    (0.610, (0.089, 0.057, 0.055), (0.083, 0.053, 0.052)),
    (0.650, (0.092, 0.060, 0.056), (0.083, 0.055, 0.053)),
    (0.690, (0.099, 0.065, 0.060), (0.087, 0.068, 0.056)),
    (0.725, (0.105, 0.067, 0.062), (0.090, 0.078, 0.056)),
    (0.760, (0.110, 0.063, 0.062), (0.093, 0.068, 0.056)),
    (0.790, (0.112, 0.052, 0.056), (0.097, 0.050, 0.050)),
    (0.812, (0.096, 0.043, 0.048), (0.082, 0.039, 0.043)),
    (0.826, (0.064, 0.035, 0.041), (0.056, 0.032, 0.037)),
    (0.838, (0.038, 0.029, 0.031), (0.033, 0.026, 0.028)),
]
HIP_A = 0.51
ARM = [(0.0, .031, .029), (.12, .029, .027), (.30, .025, .024), (.44, .020, .021), (.50, .019, .020), (.58, .021, .019),
       (.74, .018, .016), (.90, .0145, .011), (1.0, .0135, .0105)]
LEG = [(-0.08, .050, .054), (0.0, .052, .056), (.10, .049, .053), (.25, .042, .045), (.40, .033, .035), (.50, .030, .031),
       (.58, .031, .034), (.68, .033, .038), (.82, .025, .027), (.93, .017, .019), (1.0, .0145, .017)]
# head rings: z from the chin (units of head height), half width, front depth, back depth, forward shift
HEAD = [(0.00, .10, .08, .08, -.30), (0.06, .20, .16, .16, -.26), (0.18, .27, .26, .28, -.14), (0.32, .31, .34, .36, -.08),
        (0.48, .33, .37, .42, -.06), (0.64, .335, .37, .44, -.05), (0.78, .32, .35, .42, -.04), (0.90, .26, .27, .34, -.03),
        (0.97, .16, .16, .20, -.03), (1.00, .04, .04, .05, -.03)]
# shoe rings along the foot: y (back +, toe -), half width, bottom, top (units of H, relative to the ankle joint)
SHOE = [(0.044, .018, -.0405, -.010), (0.036, .025, -.0415, .003), (0.012, .029, -.0415, .006), (-0.025, .032, -.0415, -.009),
        (-0.060, .034, -.0415, -.020), (-0.090, .032, -.0415, -.026), (-0.110, .025, -.041, -.030), (-0.121, .012, -.040, -.034)]
FOOT = [(0.036, .016, -.038, .004), (0.012, .021, -.039, .006), (-0.030, .025, -.039, -.012), (-0.070, .027, -.039, -.024),
        (-0.098, .024, -.038, -.030), (-0.112, .012, -.037, -.033)]


def _lerp(a, b, t):
    return a + (b - a) * t


class Figure:
    def __init__(self, mb, H, fem, build, pose):
        self.mb = mb
        self.H = H
        self.fem = fem
        self.bw = build
        self.P = pose
        self.hh = 0.1333 * H
        self.L1 = 0.235 * H
        self.L2 = 0.235 * H
        self.LA1 = 0.186 * H
        self.LA2 = 0.146 * H
        self.AH = 0.042 * H
        self.hipx = (0.056 if fem else 0.052) * H * (0.5 + 0.5 * build)
        self.shx = (0.092 if fem else 0.102) * H * (0.6 + 0.4 * build)

        # legs and pelvis height
        self.legd = {}
        for s, key in ((1, 'leg_l'), (-1, 'leg_r')):
            el1, az1, el2, az2 = pose.get(key, (3, 0, 3, 0))
            self.legd[s] = [sdir(el1, az1, s), sdir(el2, az2, s)]
        if pose.get('sit'):
            pz = SEAT + 0.047 * H
            for s in (1, -1):
                d1 = self.legd[s][0]
                knee_z = pz + d1.z * self.L1
                need = (knee_z - self.AH) / self.L2
                el2 = 0.0 if need >= 1 else math.degrees(math.acos(max(-1.0, need)))
                self.legd[s][1] = sdir(el2, pose.get('shin_az', 90), s)
        else:
            pz = max(-(d1.z * self.L1 + d2.z * self.L2) for d1, d2 in self.legd.values()) + self.AH
        self.pelvis = Vector((pose.get('shift', 0.0) * H, 0.0, pz))
        self.T0 = Matrix.Translation(self.pelvis)
        self.U = self._spine(1.0)
        self.Hd = self.U @ Matrix.Translation((0, 0.012 * H, 0.37 * H)) @ Matrix.Rotation(math.radians(pose.get('head_yaw', 0)), 4, 'Z') \
            @ Matrix.Rotation(math.radians(pose.get('head_pitch', 0)), 4, 'X')
        # arms
        self.arm = {}
        for s, key in ((1, 'arm_l'), (-1, 'arm_r')):
            el1, az1, el2, az2 = pose.get(key, (8, 0, 14, 70))
            d1, d2 = sdir(el1, az1, s), sdir(el2, az2, s)
            Sj = Vector((s * self.shx, 0.004 * H, (0.818 - HIP_A) * H))
            E = Sj + d1 * self.LA1
            W = E + d2 * self.LA2
            self.arm[s] = (Sj, E, W, d1, d2)

    # -- frames -----------------------------------------------------------------------------------------------------
    def _spine(self, f):
        P = self.P
        R = Matrix.Rotation(math.radians(P.get('twist', 0)) * f, 4, 'Z') @ Matrix.Rotation(math.radians(P.get('lean', 0)) * f, 4, 'X') \
            @ Matrix.Rotation(math.radians(P.get('side', 0)) * f, 4, 'Y')
        return self.T0 @ R

    def ring_M(self, a):
        f = min(1.0, max(0.0, (a - 0.55) / 0.2))
        return self._spine(f) @ Matrix.Translation((0, 0, (a - HIP_A) * self.H))

    def prof(self, a):
        k = 2 if self.fem else 1
        if a <= TORSO[0][0]:
            w = TORSO[0][k]
        elif a >= TORSO[-1][0]:
            w = TORSO[-1][k]
        else:
            for (a0, *r0), (a1, *r1) in zip(TORSO[:-1], TORSO[1:]):
                if a0 <= a <= a1:
                    t = (a - a0) / (a1 - a0)
                    w = tuple(_lerp(p, q, t) for p, q in zip(r0[k - 1], r1[k - 1]))
                    break
        H, b = self.H, self.bw
        return w[0] * H * b, w[1] * H * b, w[2] * H * b

    def torso_ring(self, a, off=0.0, n=14, ex=2.4, t0=None, t1=None, wmul=1.0, extra_front=0.0):
        w, df, db = self.prof(a)
        M = self.ring_M(a)
        pts = ring(Vector((0, 0, 0)), Vector((1, 0, 0)), Vector((0, 1, 0)), w * wmul + off, df + off + extra_front, db + off,
                   n=n, ex=ex, t0=t0 or 0.0, t1=t1)
        return [tuple(M @ Vector(p)) for p in pts]

    def surf(self, a, x, side=-1, off=0.0):
        """A point on the torso surface at height a, lateral x (metres), front (side -1) or back (+1), in proto coords."""
        w, df, db = self.prof(a)
        d = df if side < 0 else db
        q = min(1.0, abs(x) / max(1e-4, w + off))
        y = (d + off) * (max(0.0, 1.0 - q ** 2.4)) ** (1 / 2.4) * side
        return self.ring_M(a) @ Vector((x, y, 0))

    def arm_pt(self, s, t):
        Sj, E, W, d1, d2 = self.arm[s]
        return Sj + d1 * self.LA1 * (t / 0.5) if t <= 0.5 else E + d2 * self.LA2 * ((t - 0.5) / 0.5)

    def leg_pt(self, s, t):
        hip = self.pelvis + Vector((s * self.hipx, 0, 0))
        d1, d2 = self.legd[s]
        if t < 0:
            return hip + Vector((0, 0, -t / 0.08 * 0.03 * self.H))
        if t <= 0.5:
            return hip + d1 * self.L1 * (t / 0.5)
        return hip + d1 * self.L1 + d2 * self.L2 * ((t - 0.5) / 0.5)

    def ankle(self, s):
        return self.leg_pt(s, 1.0)

    def hand_frame(self, s):
        """Frame in U space at the wrist: Z along the forearm, Y the palm normal (towards the body)."""
        Sj, E, W, d1, d2 = self.arm[s]
        return axis_frame(W, d2, Vector((-s, 0.0, 0.0)) + Vector((0, -0.3, 0)))

    def hand_centre(self, s, fist=True):
        """Proto-space centre of the hand."""
        Sj, E, W, d1, d2 = self.arm[s]
        return self.U @ (W + d2 * (0.035 if fist else 0.05) * self.H)

    def head_pt(self, z, t_deg=-90.0, off=0.0):
        """A proto-space point on the head surface: z from the chin in head heights, t angle (-90 front)."""
        hw, df, db, ys = self.head_prof(z)
        t = math.radians(t_deg)
        c, s = math.cos(t), math.sin(t)
        hh = self.hh
        return self.Hd @ Vector(((hw * hh + off) * c, ys * hh + ((df if s < 0 else db) * hh + off) * s, (z - 0.1) * hh))

    def head_prof(self, z):
        if z <= HEAD[0][0]:
            return HEAD[0][1:]
        for r0, r1 in zip(HEAD[:-1], HEAD[1:]):
            if r0[0] <= z <= r1[0]:
                t = (z - r0[0]) / (r1[0] - r0[0])
                return tuple(_lerp(p, q, t) for p, q in zip(r0[1:], r1[1:]))
        return HEAD[-1][1:]

    def head_ring(self, z, off=0.0, n=14, t0=None, t1=None, wmul=1.0):
        hw, df, db, ys = self.head_prof(z)
        hh = self.hh
        pts = ring(Vector((0, ys * hh, (z - 0.1) * hh)), Vector((1, 0, 0)), Vector((0, 1, 0)), hw * hh * wmul + off, df * hh + off,
                   db * hh + off, n=n, t0=t0 or 0.0, t1=t1)
        return [tuple(self.Hd @ Vector(p)) for p in pts]

    # -- the body -----------------------------------------------------------------------------------------------------
    def body(self, bare_feet=False):
        mb, H = self.mb, self.H
        skin = 'people.skin'
        # torso
        rings = [self.torso_ring(a) for a, *_ in TORSO]
        mb.loft(rings, skin, smooth=True, cap_start=True, cap_end=True)
        # neck
        with mb.at(matrix=self.U):
            r = (0.026 if self.fem else 0.030) * H
            chain(mb, [(0, 0.004 * H, 0.29 * H), (0, 0.008 * H, 0.33 * H), (0, 0.012 * H, 0.375 * H)],
                  [(r * 1.05, r), (r, r * 0.98), (r * 0.95, r * 0.95)], skin, n=10, hint=(1, 0, 0))
            # shoulder caps (deltoids)
            for s in (1, -1):
                Sj = self.arm[s][0]
                mb.sphere(tuple(Sj + Vector((-s * 0.008 * H, 0, -0.008 * H))), 0.027 * H * (0.88 if self.fem else 1.0) * self.bw, skin, segs=10, rings=6)
        # head
        hrings = [self.head_ring(z) for z, *_ in HEAD]
        mb.loft(hrings, skin, smooth=True, cap_start=True, cap_end=True)
        self.face()
        # arms and hands
        fm = (0.86 if self.fem else 1.0) * self.bw
        for s in (1, -1):
            with mb.at(matrix=self.U):
                pts = [self.arm_pt(s, t) for t, *_ in ARM]
                chain(mb, pts, [(ru * H * fm, rv * H * fm) for _, ru, rv in ARM], skin, n=8, hint=(0, 1, 0))
                self.hand(s)
        # legs
        lm = (1.03 if self.fem else 1.0) * self.bw
        for s in (1, -1):
            pts = [self.leg_pt(s, t) for t, *_ in LEG]
            chain(self.mb, pts, [(ru * H * lm, rv * H * lm) for _, ru, rv in LEG], skin, n=9, hint=(1, 0, 0), cap1=True)
            if bare_feet:
                self.foot(s)

    def face(self):
        mb, hh = self.mb, self.hh
        skin = 'people.skin'
        # nose
        a = self.head_pt(0.60, -90, -0.004)
        b = self.head_pt(0.43, -90, 0.020)
        mb.tube(tuple(a), tuple(b), 0.010, skin, segs=6, caps=True, r_end=0.014)
        # ears
        for s in (1, -1):
            p = self.head_pt(0.55, 0 if s > 0 else 180, -0.004)
            with mb.at(matrix=self.Hd):
                q = self.Hd.inverted() @ p
                mb.sphere((q.x + s * 0.006, q.y + 0.012, q.z), 0.032, skin, segs=8, rings=5, scale=(0.28, 0.55, 1.0))
        # eyes and brows
        for s in (1, -1):
            p = self.head_pt(0.63, -90 + s * 38, -0.006)
            mb.sphere(tuple(p), 0.0125, 'people.eye', segs=8, rings=4, scale=(1.25, 0.6, 0.75))
            b0 = self.head_pt(0.71, -90 + s * 22, 0.001)
            b1 = self.head_pt(0.715, -90 + s * 52, 0.001)
            mb.tube(tuple(b0), tuple(b1), 0.0055, 'people.hair', segs=4, caps=True)
        # mouth line
        m0 = self.head_pt(0.30, -90 + 14, 0.0)
        m1 = self.head_pt(0.30, -90 - 14, 0.0)
        mb.tube(tuple(m0), tuple(m1), 0.0055, 'people.lips', segs=4, caps=True)

    def hand(self, s, fist=None):
        """In U space (caller holds the U frame)."""
        mb, H = self.mb, self.H
        if fist is None:
            fist = self.P.get('fist_l' if s > 0 else 'fist_r', False)
        Mh = self.hand_frame(s)
        k = 0.9 if self.fem else 1.0
        with mb.at(matrix=Mh):
            if fist:
                mb.sphere((0, 0, 0.036 * H), 0.048 * H * k, 'people.skin', segs=10, rings=6, scale=(0.5, 0.48, 0.72))
                mb.sphere((s * -0.0 , -0.012 * H, 0.03 * H), 0.02 * H * k, 'people.skin', segs=6, rings=4, scale=(0.55, 0.55, 1.0))
            else:
                mb.sphere((0, 0.002 * H, 0.052 * H), 0.056 * H * k, 'people.skin', segs=10, rings=6, scale=(0.44, 0.17, 1.0))
                # thumb, on the front side of the palm
                th = Vector((0, -0.012 * H, 0.03 * H))
                mb.tube((0, -0.006 * H, 0.012 * H), tuple(th + Vector((0, -0.006 * H, 0.012 * H))), 0.009 * H * k, 'people.skin', segs=6, caps=True, r_end=0.007 * H * k)

    def foot(self, s):
        Mf = self.foot_frame(s)
        H = self.H
        with self.mb.at(matrix=Mf):
            rings = []
            for y, hw, zb, zt in FOOT:
                c = Vector((0, y * H, (zb + zt) / 2 * H))
                rings.append(ring(c, Vector((1, 0, 0)), Vector((0, 0, 1)), hw * H, (zt - zb) / 2 * H, n=8, ex=2.6))
            self.mb.loft(rings, 'people.skin', smooth=True, cap_start=True, cap_end=True)

    def foot_frame(self, s):
        A = self.ankle(s)
        d1, d2 = self.legd[s]
        grounded = A.z < self.AH + 0.02 * self.H
        z = Vector((0, 0, 1)) if grounded else (-d2).normalized()
        toe = math.radians(8.0)
        fwd = Vector((s * math.sin(toe), -math.cos(toe), 0.0))
        if not grounded:
            # the foot follows the shin, pointing a little down
            side = Vector((1, 0, 0))
            fwd = z.cross(side).normalized() * -1 if z.cross(side).dot(Vector((0, -1, 0))) < 0 else z.cross(side).normalized()
            fwd = (fwd + Vector((0, 0, -0.25))).normalized()
        y = -(fwd - z * fwd.dot(z)).normalized()
        x = y.cross(z)
        return frame(A, x, y, z)

    # -- clothes ------------------------------------------------------------------------------------------------------
    def torso_shell(self, a_lo, a_hi, off, mat, gap=0.0, hem=0.01, top_wmul=1.0, n=14, extra_front=0.0):
        As = [a_lo] + [a for a, *_ in TORSO if a_lo < a < a_hi] + [a_hi]
        rows = []
        for i, a in enumerate(As):
            o = off + (hem if i == 0 else 0.0)
            wm = top_wmul if i == len(As) - 1 else 1.0
            ef = extra_front if a > 0.66 else 0.0
            if gap > 0:
                rows.append(self.torso_ring(a, o, n=n, t0=-PI / 2 + gap, t1=3 * PI / 2 - gap, wmul=wm, extra_front=ef))
            else:
                rows.append(self.torso_ring(a, o, n=n, wmul=wm, extra_front=ef))
        if gap > 0:
            sheet(self.mb, rows, mat)
        else:
            self.mb.loft(rows, mat, smooth=True)

    def band(self, a_lo, a_hi, off, mat):
        self.mb.loft([self.torso_ring(a_lo, off), self.torso_ring(a_hi, off)], mat, smooth=True)

    def sleeve(self, s, t_end, off, mat, hem=0.012, t_start=0.0, cuff=False):
        H = self.H
        fm = (0.86 if self.fem else 1.0) * self.bw
        ts = [t for t, *_ in ARM if t_start < t < t_end]
        ts = [t_start] + ts + [t_end]
        rads = []
        for i, t in enumerate(ts):
            ru, rv = self._interp(ARM, t)
            o = off + (hem if i == len(ts) - 1 else 0.0)
            rads.append((ru * H * fm + o, rv * H * fm + o))
        with self.mb.at(matrix=self.U):
            pts = [self.arm_pt(s, t) for t in ts]
            # start a little inside the torso, towards the neck
            pts[0] = pts[0] + Vector((-s * 0.010 * H, 0, 0.0))
            chain(self.mb, pts, rads, mat, n=8, hint=(0, 1, 0))
            if cuff:
                p0, p1 = self.arm_pt(s, t_end - 0.05), self.arm_pt(s, t_end)
                ru, rv = self._interp(ARM, t_end)
                chain(self.mb, [p0, p1], [(ru * H * fm + off + 0.012, rv * H * fm + off + 0.012)] * 2, mat, n=8, hint=(0, 1, 0))

    def armband(self, s, t0, t1, off, mat):
        H = self.H
        fm = (0.86 if self.fem else 1.0) * self.bw
        with self.mb.at(matrix=self.U):
            pts = [self.arm_pt(s, t0), self.arm_pt(s, t1)]
            rads = []
            for t in (t0, t1):
                ru, rv = self._interp(ARM, t)
                rads.append((ru * H * fm + off, rv * H * fm + off))
            chain(self.mb, pts, rads, mat, n=8, hint=(0, 1, 0))

    @staticmethod
    def _interp(table, t):
        for r0, r1 in zip(table[:-1], table[1:]):
            if r0[0] <= t <= r1[0]:
                k = (t - r0[0]) / (r1[0] - r0[0])
                return _lerp(r0[1], r1[1], k), _lerp(r0[2], r1[2], k)
        return table[-1][1], table[-1][2]

    def legshell(self, s, t_end, off, mat, hem=0.014):
        H = self.H
        lm = (1.03 if self.fem else 1.0) * self.bw
        ts = [t for t, *_ in LEG if t < t_end] + [t_end]
        rads = []
        for i, t in enumerate(ts):
            ru, rv = self._interp(LEG, t)
            o = off + (hem if i == len(ts) - 1 else 0.0)
            rads.append((ru * H * lm + o, rv * H * lm + o))
        chain(self.mb, [self.leg_pt(s, t) for t in ts], rads, mat, n=9, hint=(1, 0, 0))

    def pants(self, t_end, mat, off=0.013, a_top=0.615, hem=0.014):
        self.torso_shell(0.455, a_top, off, mat, hem=0.0)
        for s in (1, -1):
            self.legshell(s, t_end, off, mat, hem=hem)
        # waistband
        self.band(a_top - 0.012, a_top, off + 0.004, mat)

    def skirt(self, a_top, frac, mat, off=0.014, flare=0.05, n=16):
        H = self.H
        pl = self.leg_pt(1, frac * 0.5)
        pr = self.leg_pt(-1, frac * 0.5)
        c = (pl + pr) / 2
        u = (pl - pr).normalized()
        legdir = (self.legd[1][0] + self.legd[-1][0]).normalized()
        v = u.cross(legdir).normalized()
        lr = 0.046 * H * self.bw
        ra = (pl - pr).length / 2 + lr + flare
        rb = lr + flare * 0.9 + 0.01 * H
        bottom = ring(c, u, v, ra, rb, n=n, ex=2.2)
        hip = self.torso_ring(0.53, off + 0.012, n=n, ex=2.2)
        top = [self.torso_ring(a_top, off, n=n, ex=2.2)]
        if a_top > 0.57:
            top = [self.torso_ring(a_top, off, n=n, ex=2.2), self.torso_ring(0.57, off + 0.006, n=n, ex=2.2)]
        mids = []
        for k in (0.35, 0.7):
            mids.append([tuple(Vector(h).lerp(Vector(b), k)) for h, b in zip(hip, bottom)])
        rows = [bottom] + mids[::-1] + [hip] + top[::-1]
        self.mb.loft(rows, mat, smooth=True)

    def straps(self, off, mat, a_front=0.775, x=None, r=0.0065):
        H = self.H
        x = x if x is not None else (0.055 if self.fem else 0.062) * H
        for s in (1, -1):
            p0 = self.surf(a_front, s * x, -1, off)
            p1 = self.surf(0.812, s * x * 1.05, -1, off + 0.004)
            p2 = self.surf(0.812, s * x * 1.05, 1, off + 0.004)
            p3 = self.surf(a_front, s * x, 1, off)
            top = (p1 + p2) / 2 + Vector((0, 0, 0.01 * H))
            self.mb.polyline([tuple(p0), tuple(p1), tuple(top), tuple(p2), tuple(p3)], r * H / 1.75, mat, segs=6)

    def tee(self, mat, sleeves=0.22, off=0.010, hem_a=0.50, collar=False):
        self.torso_shell(hem_a, 0.838, off, mat, hem=0.012, extra_front=0.004 if self.fem else 0.0)
        if sleeves:
            for s in (1, -1):
                self.sleeve(s, sleeves, off + 0.004, mat, hem=0.014 if sleeves < 0.5 else 0.006)
        if collar:
            self.mb.loft([self.torso_ring(0.834, off + 0.006), self.torso_ring(0.85, off + 0.008, wmul=1.05)], mat, smooth=True)

    def tank(self, mat, off=0.009, hem_a=0.50, top_a=0.775):
        self.torso_shell(hem_a, top_a, off, mat, hem=0.01, extra_front=0.004 if self.fem else 0.0)
        self.straps(off, mat, a_front=top_a - 0.004, r=0.009 if not self.fem else 0.007)

    def crop(self, mat, sleeves=True):
        off = 0.009
        if sleeves:
            self.torso_shell(0.665, 0.838, off, mat, hem=0.006, extra_front=0.004)
            for s in (1, -1):
                self.sleeve(s, 0.16, off + 0.004, mat, hem=0.01)
        else:
            self.torso_shell(0.665, 0.775, off, mat, hem=0.006, extra_front=0.004)
            self.straps(off, mat, a_front=0.771, r=0.006)

    def open_shirt(self, mat, off=0.026):
        self.torso_shell(0.47, 0.838, off, mat, gap=0.45, hem=0.012)
        for s in (1, -1):
            self.sleeve(s, 0.42, off + 0.002, mat, hem=0.004, cuff=True)
        # collar flaps
        self.mb.loft([self.torso_ring(0.832, off + 0.004), self.torso_ring(0.85, off + 0.02, wmul=1.2)], mat, smooth=True)

    def bikini(self, mat):
        H = self.H
        self.band(0.700, 0.716, 0.006, mat)
        for s in (1, -1):
            p = self.surf(0.727, s * 0.045 * H, -1, -0.012)
            M = self.ring_M(0.727)
            R = M.to_3x3().to_4x4()
            Mc = Matrix.Translation(p) @ R @ Matrix.Rotation(PI / 2, 4, 'X')
            with self.mb.at(matrix=Mc):
                self.mb.sphere((0, 0, 0), 0.044 * H, mat, segs=10, rings=5, scale=(1.0, 0.92, 0.55), cut_below=0.0)
            top = self.surf(0.812, s * 0.03 * H, -1, 0.004)
            back = self.surf(0.80, s * 0.02 * H, 1, 0.004)
            cup_top = p + (self.ring_M(0.727).to_3x3() @ Vector((0, -0.01 * H, 0.03 * H)))
            self.mb.polyline([tuple(cup_top), tuple(top), tuple(back)], 0.005, mat, segs=5)

    def dress(self, mat, frac):
        self.torso_shell(0.60, 0.775, 0.009, mat, hem=0.0, extra_front=0.004)
        self.straps(0.009, mat, a_front=0.771, r=0.007)
        self.skirt(0.605, frac, mat, off=0.012, flare=0.07)

    def hoodie_waist(self, mat):
        H = self.H
        self.band(0.575, 0.615, 0.03, mat)
        self.band(0.585, 0.600, 0.045, mat)
        w, df, db = self.prof(0.59)
        knot = self.surf(0.585, 0.0, -1, 0.05)
        for s in (1, -1):
            side = self.surf(0.598, s * (w - 0.004), -1, 0.035)
            mid = self.surf(0.590, s * w * 0.55, -1, 0.045)
            hang = knot + Vector((s * 0.022 * H, -0.006, -0.08 * H))
            low = knot + Vector((s * 0.03 * H, -0.004, -0.15 * H))
            self.mb.polyline([tuple(side), tuple(mid), tuple(knot), tuple(hang), tuple(low)], 0.021 * H, mat, segs=8)
            self.mb.sphere(tuple(low + Vector((0, 0, -0.01 * H))), 0.024 * H, mat, segs=8, rings=5)
        self.mb.sphere(tuple(knot), 0.03 * H, mat, segs=8, rings=6, scale=(1.3, 0.9, 0.9))
        # the body of the hoodie hanging at the back
        bk = self.surf(0.53, 0.0, 1, 0.035)
        M = self.ring_M(0.53).to_3x3().to_4x4()
        with self.mb.at(matrix=Matrix.Translation(bk) @ M):
            self.mb.sphere((0, 0.01 * H, -0.04 * H), 0.12 * H, mat, segs=12, rings=7, scale=(1.05, 0.22, 0.9))

    def apron(self, mat):
        H = self.H
        rows = []
        for a in (0.73, 0.70, 0.66, 0.62, 0.58, 0.53):
            w, df, db = self.prof(a)
            row = []
            for k in range(7):
                x = (-0.75 + 1.5 * k / 6) * min(w, 0.088 * H)
                row.append(tuple(self.surf(a, x, -1, 0.022)))
            rows.append(row)
        last = rows[-1]
        for drop in (0.10, 0.18):
            rows.append([(p[0] * 1.04, p[1] - 0.01, p[2] - drop * H) for p in last])
        sheet(self.mb, rows[::-1], mat)
        # neck strap and waist tie
        for s in (1, -1):
            p0 = self.surf(0.73, s * 0.75 * 0.088 * H * 0.95, -1, 0.022)
            p1 = self.surf(0.825, s * 0.03 * H, -1, 0.012)
            p2 = self.surf(0.832, s * 0.03 * H, 1, 0.012)
            self.mb.polyline([tuple(p0), tuple(p1), tuple(p2)], 0.006, mat, segs=5)
        self.band(0.60, 0.612, 0.024, mat)

    def hivis(self, word=None):
        mat = 'people.hivis'
        self.torso_shell(0.53, 0.80, 0.034, mat, hem=0.004, gap=0.12)
        self.straps(0.034, mat, a_front=0.796, r=0.016)
        for a in (0.615, 0.685):
            self.mb.loft([self.torso_ring(a, 0.0365), self.torso_ring(a + 0.016, 0.0365)], 'people.reflect', smooth=True)
        if word:
            self.back_text(word, 0.735, 0.036, 'people.black' if True else mat)

    def back_text(self, word, a, off, mat, size=0.075):
        verts, faces = text_mesh(word, size)
        p = self.surf(a, 0.0, 1, off + 0.004)
        M = Matrix.Translation(p) @ self.ring_M(a).to_3x3().to_4x4() @ Matrix.Rotation(PI, 4, 'Z') @ Matrix.Rotation(PI / 2, 4, 'X')
        with self.mb.at(matrix=M):
            self.mb.add(verts, faces, mat)

    def lanyard(self):
        H = self.H
        card = self.surf(0.705, 0.0, -1, 0.018)
        for s in (1, -1):
            p1 = self.surf(0.81, s * 0.035 * H, -1, 0.012)
            p2 = self.surf(0.825, s * 0.025 * H, 1, 0.012)
            self.mb.polyline([tuple(card + Vector((0, 0, 0.05))), tuple(p1), tuple(p2)], 0.005, 'people.lanyard', segs=4)
        M = Matrix.Translation(card) @ self.ring_M(0.705).to_3x3().to_4x4()
        with self.mb.at(matrix=M):
            self.mb.box((0, -0.004, 0.0), (0.07, 0.006, 0.1), 'people.card')

    # -- feet ---------------------------------------------------------------------------------------------------------
    def shoes(self, kind='trainers', mat='people.shoe', sole='people.sole'):
        H = self.H
        for s in (1, -1):
            Mf = self.foot_frame(s)
            with self.mb.at(matrix=Mf):
                if kind == 'sandals':
                    rows = []
                    for y, hw, zb, zt in SHOE:
                        rows.append(ring(Vector((0, y * H, (-0.0415 - 0.035) / 2 * H)), Vector((1, 0, 0)), Vector((0, 0, 1)),
                                         hw * H * 0.95, 0.0035 * H, n=8, ex=4.0))
                    self.mb.loft(rows, sole if sole != 'people.sole' else 'people.sandal', smooth=True, cap_start=True, cap_end=True)
                    for y, hw, zb, zt in ((-0.068, .028, -.035, -.018), (0.0, .023, -.035, .002)):
                        c = Vector((0, y * H, (zb + zt) / 2 * H))
                        r0 = ring(c + Vector((0, 0.008 * H, 0)), Vector((1, 0, 0)), Vector((0, 0, 1)), hw * H, (zt - zb) / 2 * H, n=8, ex=2.6)
                        r1 = ring(c - Vector((0, 0.008 * H, 0)), Vector((1, 0, 0)), Vector((0, 0, 1)), hw * H, (zt - zb) / 2 * H, n=8, ex=2.6)
                        self.mb.loft([r0, r1], 'people.sandal', smooth=True)
                else:
                    rows = []
                    for y, hw, zb, zt in SHOE:
                        c = Vector((0, y * H, (zb + 0.004 + zt) / 2 * H))
                        rows.append(ring(c, Vector((1, 0, 0)), Vector((0, 0, 1)), hw * H, (zt - zb - 0.004) / 2 * H, n=10, ex=2.8))
                    self.mb.loft(rows, mat, smooth=True, cap_start=True, cap_end=True)
                    rows = []
                    for y, hw, zb, zt in SHOE:
                        rows.append(ring(Vector((0, y * H, (zb + 0.0075) * H)), Vector((1, 0, 0)), Vector((0, 0, 1)),
                                         hw * H + 0.004, 0.0075 * H, n=10, ex=4.0))
                    self.mb.loft(rows, sole, smooth=True, cap_start=True, cap_end=True)

    # -- hair and headwear --------------------------------------------------------------------------------------------
    def hair_cap(self, front, side, back, off, mat, n=18, rows=5):
        def edge(t):
            s = math.sin(t)
            return side + (front - side) * max(0.0, -s) + (back - side) * max(0.0, s)
        rings = []
        for j in range(rows, -1, -1):
            k = j / rows
            row = []
            for i in range(n):
                t = 2 * PI * i / n
                z = 0.985 - (0.985 - edge(t)) * k
                hw, df, db, ys = self.head_prof(z)
                hh = self.hh
                c, s = math.cos(t), math.sin(t)
                o = off * (1.0 - 0.35 * k)
                row.append(tuple(self.Hd @ Vector(((hw * hh + o) * c, ys * hh + ((df if s < 0 else db) * hh + o) * s, (z - 0.1) * hh))))
            rings.append(row)
        self.mb.loft(rings, mat, smooth=True, cap_end=True)

    def curtain(self, z_end, off, mat, width=1.0):
        """Long hair hanging behind the head and over the upper back (head frame)."""
        hh, H = self.hh, self.H
        rows = []
        spec = [(0.62, -20, 200, None), (0.40, -12, 192, None), (0.15, 0, 180, None)]
        if z_end < 0.0:
            spec += [(-0.2, 12, 168, (0.36, 0.26, 0.30)), (-0.55, 22, 158, (0.40, 0.40, 0.26))]
        if z_end < -0.6:
            spec += [(z_end, 30, 150, (0.38, 0.55, 0.20))]
        for z, a0, a1, flat in spec:
            row = []
            for i in range(9):
                t = math.radians(a0 + (a1 - a0) * i / 8)
                c, s = math.cos(t), math.sin(t)
                if flat is None:
                    hw, df, db, ys = self.head_prof(z)
                    p = Vector(((hw * hh + off * 1.6) * c * width, ys * hh + ((df if s < 0 else db) * hh + off * 1.6) * s, (z - 0.1) * hh))
                else:
                    rx, cy, ry = flat
                    p = Vector((rx * hh * c * width, cy * hh + ry * hh * s, (z - 0.1) * hh))
                row.append(tuple(self.Hd @ p))
            rows.append(row)
        sheet(self.mb, rows[::-1], mat)

    def hair(self, style, beard=False):
        mat = {'curly': 'people.hair_curly', 'afro': 'people.hair_curly', 'shaved': 'people.hair_shaved'}.get(style, 'people.hair')
        hh = self.hh
        if style == 'short':
            self.hair_cap(0.80, 0.66, 0.33, 0.012, mat)
        elif style == 'shaved':
            self.hair_cap(0.80, 0.64, 0.32, 0.003, mat)
        elif style == 'curly':
            self.hair_cap(0.78, 0.60, 0.30, 0.03, mat)
        elif style == 'afro':
            self.hair_cap(0.78, 0.56, 0.28, 0.055, mat)
        elif style == 'bob':
            self.hair_cap(0.80, 0.30, 0.18, 0.02, mat)
            self.curtain(0.12, 0.014, mat)
        elif style == 'long':
            self.hair_cap(0.80, 0.42, 0.25, 0.014, mat)
            self.curtain(-1.05 if not self.fem else -1.25, 0.012, mat)
        elif style == 'ponytail':
            self.hair_cap(0.80, 0.56, 0.30, 0.010, mat)
            pts = [(0, .36, .60), (0, .50, .46), (0, .56, .18), (0, .55, -.15), (0, .50, -.55)]
            P = [tuple(self.Hd @ Vector((x * hh, y * hh, (z - 0.1) * hh))) for x, y, z in pts]
            chain(self.mb, P, [(.10 * hh, .09 * hh), (.11 * hh, .10 * hh), (.09 * hh, .08 * hh), (.07 * hh, .06 * hh), (.025 * hh, .02 * hh)],
                  mat, n=8, hint=(1, 0, 0), cap1=True)
        elif style == 'bun':
            self.hair_cap(0.80, 0.56, 0.30, 0.010, mat)
            c = self.Hd @ Vector((0, 0.30 * hh, 0.85 * hh))
            self.mb.sphere(tuple(c), 0.17 * hh, mat, segs=10, rings=7)
        if beard:
            # jaw line and chin, below the mouth, up to the ears as sideburns
            cols = []
            for a in range(-190, 11, 20):
                k = abs(math.sin(math.radians(a)))          # 1 at the front, 0 at the sides
                ztop = 0.52 - 0.30 * k
                col_ = [tuple(self.head_pt(ztop + (0.02 - ztop) * j / 3, a, 0.006)) for j in range(4)]
                cols.append(col_)
            rows = [[c[j] for c in cols] for j in range(4)]
            sheet(self.mb, rows, 'people.hair_curly' if style != 'shaved' else 'people.hair_shaved')

    def cap(self, backwards=False):
        hh = self.hh
        self.hair_cap(0.74, 0.68, 0.58, 0.028, 'people.cap', n=16, rows=4)
        z = 0.72
        a0, a1 = (-160, -20) if not backwards else (20, 160)
        inner = [self.Hd.inverted() @ self.head_pt(z, a0 + (a1 - a0) * i / 8, 0.028) for i in range(9)]
        sgn = -1 if not backwards else 1
        outer = [Vector((p.x * 1.08, p.y + sgn * 0.075 * math.sin(math.radians(a0 + (a1 - a0) * i / 8)) ** 2 * sgn * sgn, p.z - 0.012))
                 for i, p in enumerate(inner)]
        with self.mb.at(matrix=self.Hd):
            pts = inner + outer[::-1]
            top = [tuple(p) for p in pts]
            bot = [(p[0], p[1], p[2] - 0.008) for p in top]
            n = len(top)
            faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
            faces += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
            self.mb.add(top + bot, faces if not backwards else faces, 'people.cap')

    def bucket_hat(self):
        hh = self.hh
        _, df, db, ys = self.head_prof(0.7)
        R = max(self.head_prof(0.7)[0], (df + db) / 2) * hh + 0.028
        base = self.Hd @ Vector((0, ys * hh + (db - df) / 2 * hh, 0))
        M = self.Hd.copy()
        M.translation = base
        with self.mb.at(matrix=M):
            z0 = (0.58 - 0.1) * hh
            prof = [(R + 0.065, z0 - 0.035), (R + 0.03, z0 - 0.012), (R + 0.006, z0 + 0.004), (R, z0 + 0.03), (R * 0.95, (0.96 - 0.1) * hh),
                    (R * 0.8, (1.06 - 0.1) * hh), (0.0, (1.08 - 0.1) * hh)]
            self.mb.lathe(prof, (0, 0, 0), 'people.bucket', segs=16)

    def flower_crown(self):
        hh = self.hh
        pts = [self.head_pt(0.80, a, 0.018) for a in range(0, 360, 24)]
        pts.append(pts[0])
        self.mb.polyline([tuple(p) for p in pts], 0.008, 'people.leaves', segs=5)
        for a in range(-170, 0, 22):
            p = self.head_pt(0.81, a, 0.024)
            self.mb.sphere(tuple(p), 0.024, 'people.flowers', segs=8, rings=5, scale=(1.0, 1.0, 0.7))

    def headphones(self):
        hh = self.hh
        pl, pr = self.head_pt(0.55, 0, 0.012), self.head_pt(0.55, 180, 0.012)
        top = self.head_pt(1.0, -90, 0.02)
        mids = [self.head_pt(0.85, 0, 0.022), top, self.head_pt(0.85, 180, 0.022)]
        self.mb.polyline([tuple(pl), tuple(mids[0]), tuple(top), tuple(mids[2]), tuple(pr)], 0.011, 'metal_dark', segs=6)
        for p, s in ((pl, 1), (pr, -1)):
            ax = (self.Hd.to_3x3() @ Vector((s, 0, 0))).normalized()
            self.mb.tube(tuple(p - ax * 0.005), tuple(p + ax * 0.035), 0.045, 'metal_dark', segs=12, caps=True)

    def sunglasses(self):
        rows = []
        for z in (0.69, 0.57):
            rows.append([tuple(self.head_pt(z, a, 0.016)) for a in range(-150, -29, 15)])
        sheet(self.mb, rows, 'people.glasses')
        for a, b in ((-150, 180), (-30, 0)):
            self.mb.tube(tuple(self.head_pt(0.66, a, 0.016)), tuple(self.head_pt(0.62, b, 0.012)), 0.004, 'people.glasses', segs=4)

    # -- accessories --------------------------------------------------------------------------------------------------
    def backpack(self, mat='people.bag'):
        H = self.H
        a = 0.69
        p = self.surf(a, 0.0, 1, 0.07)
        M = Matrix.Translation(p) @ self.ring_M(a).to_3x3().to_4x4()
        with self.mb.at(matrix=M):
            rows = []
            for z, k in ((-0.15, 0.85), (-0.12, 1.0), (0.08, 1.0), (0.15, 0.8), (0.17, 0.4)):
                rows.append(ring(Vector((0, 0.0, z)), Vector((1, 0, 0)), Vector((0, 1, 0)), 0.13 * k, 0.055 * k, n=10, ex=4.0))
            self.mb.loft(rows, mat, smooth=True, cap_start=True, cap_end=True)
            self.mb.box((0, 0.058, -0.06), (0.17, 0.03, 0.11), mat)
        for s in (1, -1):
            q0 = self.surf(0.80, s * 0.06 * H, 1, 0.03)
            q1 = self.surf(0.816, s * 0.075 * H, 1, 0.012)
            q2 = self.surf(0.816, s * 0.08 * H, -1, 0.014)
            q3 = self.surf(0.74, s * 0.085 * H, -1, 0.016)
            q4 = self.surf(0.68, s * 0.095 * H, 0, 0.02)
            self.mb.polyline([tuple(q0), tuple(q1), tuple(q2), tuple(q3), tuple(q4)], 0.011, 'rubber', segs=5)

    def beltbag(self, mat='people.bag'):
        H = self.H
        p = self.surf(0.70, -0.035 * H, -1, 0.045)
        M = Matrix.Translation(p) @ self.ring_M(0.70).to_3x3().to_4x4() @ Matrix.Rotation(0.5, 4, 'Y')
        with self.mb.at(matrix=M):
            rows = []
            for x, k in ((-0.11, 0.5), (-0.09, 1.0), (0.09, 1.0), (0.11, 0.5)):
                rows.append(ring(Vector((x, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)), 0.035 * k, 0.06 * k, n=8, ex=3.0))
            self.mb.loft(rows, mat, smooth=True, cap_start=True, cap_end=True)
        pts = [self.surf(0.815, 0.05 * H, 1, 0.01), self.surf(0.815, 0.06 * H, -1, 0.012), self.surf(0.76, 0.02 * H, -1, 0.02),
               p + Vector((0.0, 0.0, 0.02)), self.surf(0.63, -0.085 * H, -1, 0.02), self.surf(0.64, -0.09 * H, 0, 0.02),
               self.surf(0.70, -0.03 * H, 1, 0.012), self.surf(0.815, 0.05 * H, 1, 0.01)]
        self.mb.polyline([tuple(q) for q in pts], 0.007, 'rubber', segs=5)

    def wristband(self, s, mat='people.band'):
        self.armband(s, 0.895, 0.93, 0.006, mat)

    def necklace(self):
        ring_pts = self.torso_ring(0.815, 0.008, n=14)
        ring_pts.append(ring_pts[0])
        self.mb.polyline(ring_pts, 0.006, 'people.glow', segs=5)

    # -- held things --------------------------------------------------------------------------------------------------
    def cup(self, s):
        c = self.hand_centre(s, True)
        base = c - Vector((0, 0, 0.07))
        self.mb.cyl(tuple(base), 0.034, 0.125, 'people.cup', segs=12, r_top=0.045, caps=True)
        self.mb.disc(tuple(base + Vector((0, 0, 0.105))), 0.042, 'people.beer', segs=12)

    def phone(self, pos, eye, up=Vector((0, 0, 1))):
        M = look_frame(pos, Vector(eye) - Vector(pos), up)
        # the screen looks along local -Y (towards the eyes)
        with self.mb.at(matrix=M):
            self.mb.box((0, 0, 0), (0.074, 0.009, 0.152), 'metal_dark')
            self.mb.box((0, -0.0052, 0), (0.066, 0.002, 0.138), 'emit:#cfe6ff:4')

    def eyes_pos(self):
        return self.head_pt(0.63, -90, 0.0)

    def mic(self, s):
        c = self.hand_centre(s, True)
        mouth = self.head_pt(0.3, -90, 0.03)
        d = (mouth - c).normalized()
        tip = c + d * 0.15
        self.mb.tube(tuple(c - d * 0.04), tuple(tip), 0.017, 'metal_dark', segs=10, caps=True, r_end=0.021)
        self.mb.sphere(tuple(tip + d * 0.018), 0.028, 'steel', segs=10, rings=6)


# ======================================================================================================================
# poses
# ======================================================================================================================
RELAX = (8, 0, 14, 70)
POSES = {
    # standing
    'relaxed': {'arm_l': (7, -10, 12, 80), 'arm_r': (9, 0, 16, 60), 'leg_l': (4, 0, 3, 0), 'leg_r': (2, 0, 3, 0)},
    'relaxed2': {'arm_l': (6, 10, 25, 90), 'arm_r': (8, 0, 10, 40), 'leg_l': (6, 10, 4, 0), 'leg_r': (1, 0, 2, 0), 'shift': -0.012, 'side': -2,
                 'head_yaw': 15},
    'crossed': {'arm_l': (25, 85, 95, 176), 'arm_r': (24, 87, 103, 184), 'leg_l': (4, 0, 3, 0), 'leg_r': (4, 0, 3, 0), 'head_pitch': -3},
    'pockets': {'arm_l': (12, 30, 27, 146), 'arm_r': (12, 30, 27, 146), 'leg_l': (5, 20, 3, 0), 'leg_r': (2, 0, 3, 0), 'shift': 0.01, 'side': 2},
    'cup': {'arm_l': RELAX, 'arm_r': (14, 15, 85, 100), 'fist_r': True, 'hold_r': 'cup', 'leg_l': (4, 0, 3, 0), 'leg_r': (3, 0, 3, 0),
            'head_yaw': -10},
    'phone': {'arm_l': (20, 70, 103, 126), 'arm_r': (20, 70, 103, 126), 'fist_l': True, 'fist_r': True, 'hold': 'phone_look',
              'head_pitch': 28, 'leg_l': (4, 0, 3, 0), 'leg_r': (3, 0, 3, 0)},
    'talk': {'arm_l': (10, 40, 70, 80), 'arm_r': (14, 15, 85, 100), 'fist_r': True, 'hold_r': 'cup', 'leg_l': (5, 0, 4, 0), 'leg_r': (3, 30, 3, 0),
             'head_yaw': 8, 'side': 1.5},
    'point': {'arm_l': (82, 40, 86, 40), 'arm_r': RELAX, 'leg_l': (5, 0, 4, 0), 'leg_r': (5, 0, 4, 0), 'head_yaw': 25, 'twist': 10},
    'behind': {'arm_l': (14, -60, 55, -150), 'arm_r': (14, -60, 55, -150), 'leg_l': (6, 0, 4, 0), 'leg_r': (6, 0, 4, 0)},
    'wide_crossed': {'arm_l': (25, 85, 95, 176), 'arm_r': (24, 87, 103, 184), 'leg_l': (8, 0, 7, 0), 'leg_r': (8, 0, 7, 0)},
    'clasped': {'arm_l': (16, 70, 40, 150), 'arm_r': (16, 70, 40, 150), 'leg_l': (8, 0, 7, 0), 'leg_r': (8, 0, 7, 0)},
    # cheering
    'both_up': {'arm_l': (165, 15, 172, 25), 'arm_r': (165, 15, 172, 25), 'leg_l': (4, 0, 3, 0), 'leg_r': (4, 0, 3, 0), 'head_pitch': -12},
    'v_up': {'arm_l': (150, 5, 158, 5), 'arm_r': (150, 5, 158, 5), 'leg_l': (5, 0, 3, 0), 'leg_r': (3, 0, 3, 0), 'head_pitch': -10, 'side': -1},
    'one_up': {'arm_l': (165, 25, 172, 40), 'arm_r': (10, 0, 30, 80), 'leg_l': (4, 0, 3, 0), 'leg_r': (3, 0, 3, 0), 'head_pitch': -10, 'side': 2},
    'clap': {'arm_l': (160, 40, 130, 170), 'arm_r': (160, 40, 130, 170), 'leg_l': (4, 0, 3, 0), 'leg_r': (4, 0, 3, 0), 'head_pitch': -12},
    'fist': {'arm_l': RELAX, 'arm_r': (140, 60, 172, 60), 'fist_r': True, 'leg_l': (5, 0, 3, 0), 'leg_r': (3, 0, 3, 0), 'head_pitch': -8, 'side': -2},
    'phone_up': {'arm_l': (12, 10, 60, 90), 'arm_r': (138, 82, 162, 90), 'fist_r': True, 'hold_r': 'phone_up', 'leg_l': (4, 0, 3, 0),
                 'leg_r': (4, 0, 3, 0), 'head_pitch': -14},
    'one_up_cup': {'arm_l': (160, 20, 170, 30), 'arm_r': (14, 15, 85, 100), 'fist_r': True, 'hold_r': 'cup', 'leg_l': (4, 0, 3, 0),
                   'leg_r': (4, 0, 3, 0), 'head_pitch': -8},
    # dancing
    'dance1': {'arm_l': (40, 30, 125, 110), 'arm_r': (35, 40, 110, 125), 'fist_l': True, 'fist_r': True, 'leg_l': (3, 0, 3, 0), 'leg_r': (18, 70, 22, -40),
               'shift': 0.018, 'side': -6, 'lean': 6, 'head_pitch': 6, 'head_yaw': -10},
    'dance2': {'arm_l': (162, 15, 172, 10), 'arm_r': (45, 40, 120, 110), 'fist_r': True, 'leg_l': (16, 60, 20, -40), 'leg_r': (3, 0, 3, 0),
               'shift': -0.018, 'side': 5, 'lean': 4, 'head_pitch': -10},
    'dance3': {'arm_l': (110, 30, 150, 60), 'arm_r': (110, 30, 150, 60), 'leg_l': (10, 40, 12, -20), 'leg_r': (6, 0, 4, 0), 'shift': -0.01,
               'side': 3, 'lean': -4, 'head_pitch': -14, 'twist': 12},
    'dance4': {'arm_l': (55, 10, 135, 80), 'arm_r': (30, -20, 90, 60), 'fist_l': True, 'fist_r': True, 'leg_l': (6, 0, 6, 0),
               'leg_r': (22, 80, 30, -30), 'shift': 0.02, 'side': -4, 'lean': 10, 'twist': -15, 'head_pitch': 10},
    # walking (three phases)
    'walkA': {'arm_l': (14, -90, 20, -70), 'arm_r': (16, 95, 34, 95), 'leg_l': (20, 92, 8, 92), 'leg_r': (16, -90, 34, -90), 'lean': 3},
    'walkB': {'arm_l': (6, 30, 12, 80), 'arm_r': (6, -10, 10, 60), 'leg_l': (3, 0, 4, 0), 'leg_r': (14, 90, 40, -90), 'lean': 3},
    'walkC': {'arm_l': (16, 95, 34, 95), 'arm_r': (14, -90, 20, -70), 'leg_l': (16, -90, 34, -90), 'leg_r': (20, 92, 8, 92), 'lean': 3},
    # sitting
    'sit_lap': {'sit': True, 'leg_l': (82, 88, 0, 90), 'leg_r': (82, 92, 0, 90), 'arm_l': (18, 75, 72, 98), 'arm_r': (18, 75, 72, 98), 'lean': 6},
    'sit_cup': {'sit': True, 'leg_l': (82, 80, 0, 90), 'leg_r': (82, 95, 0, 90), 'arm_l': (18, 75, 72, 98), 'arm_r': (18, 20, 80, 95),
                'fist_r': True, 'hold_r': 'cup', 'head_yaw': 15},
    'sit_phone': {'sit': True, 'leg_l': (84, 88, 0, 90), 'leg_r': (84, 92, 0, 90), 'arm_l': (20, 70, 98, 126), 'arm_r': (20, 70, 98, 126),
                  'fist_l': True, 'fist_r': True, 'hold': 'phone_look', 'lean': 10, 'head_pitch': 28},
    'sit_open': {'sit': True, 'leg_l': (80, 60, 0, 70), 'leg_r': (80, 110, 0, 110), 'arm_l': (24, 60, 58, 90), 'arm_r': (10, 20, 30, 60),
                 'lean': -4, 'head_yaw': -12, 'shin_az': 80},
    # work
    'bar': {'arm_l': (14, 60, 84, 95), 'arm_r': (14, 60, 84, 95), 'leg_l': (4, 0, 3, 0), 'leg_r': (4, 0, 3, 0), 'lean': 6, 'head_pitch': 8},
    'bar_cup': {'arm_l': (14, 60, 84, 95), 'arm_r': (20, 40, 100, 90), 'fist_r': True, 'hold_r': 'cup', 'leg_l': (4, 0, 3, 0), 'leg_r': (4, 0, 3, 0),
                'lean': 4},
    'bar_reach': {'arm_l': (40, 80, 75, 95), 'arm_r': (14, 60, 84, 95), 'leg_l': (4, 0, 3, 0), 'leg_r': (10, -80, 6, -80), 'lean': 14},
    'mic': {'arm_l': (160, 20, 170, 20), 'arm_r': (70, 75, 136, 197), 'fist_r': True, 'hold_r': 'mic', 'leg_l': (8, 30, 4, 0), 'leg_r': (6, 0, 4, 0),
            'head_pitch': -8, 'side': 2},
    'mic2': {'arm_l': (40, 0, 60, 40), 'arm_r': (70, 75, 136, 197), 'fist_r': True, 'hold_r': 'mic', 'leg_l': (14, 80, 16, -40), 'leg_r': (5, 0, 4, 0),
             'lean': 8, 'shift': -0.012},
    'dj': {'arm_l': (34, 82, 58, 95), 'arm_r': (34, 82, 58, 95), 'leg_l': (6, 0, 5, 0), 'leg_r': (6, 0, 5, 0), 'lean': 22, 'head_pitch': 22,
           'headphones': True},
}

FAMILY_POSES = {
    'cheer': ['both_up', 'one_up', 'clap', 'phone_up', 'fist', 'v_up', 'one_up_cup', 'both_up', 'phone_up', 'clap'],
    'dance': ['dance1', 'dance2', 'dance3', 'dance4', 'dance1', 'dance2', 'dance3', 'dance4', 'dance2'],
    'stand': ['relaxed', 'crossed', 'pockets', 'cup', 'phone', 'talk', 'relaxed2', 'cup', 'phone', 'relaxed'],
    'walk': ['walkA', 'walkB', 'walkC', 'walkA', 'walkB', 'walkC', 'walkA', 'walkB', 'walkC'],
    'sit': ['sit_lap', 'sit_cup', 'sit_phone', 'sit_open', 'sit_cup', 'sit_lap', 'sit_phone', 'sit_open'],
    'staff': ['relaxed', 'point', 'crossed', 'phone'],
    'security': ['wide_crossed', 'clasped', 'wide_crossed'],
    'medic': ['relaxed', 'crossed', 'behind'],
    'bartender': ['bar', 'bar_cup', 'bar_reach'],
    'performer': ['mic', 'dj', 'mic2'],
}
KIND_FAMILY = {'cheer': 'cheer', 'dance': 'dance', 'stand': 'stand', 'queue': 'stand', 'walk': 'walk', 'sit': 'sit', 'staff': 'staff',
               'security': 'security', 'medic': 'medic', 'bartender': 'bartender', 'performer': 'performer'}

# ======================================================================================================================
# outfits
# ======================================================================================================================
MALE_OUTFITS = ['tee_shorts', 'tank_trunks', 'shirt_cutoffs', 'tee_jeans', 'hawaii_trunks', 'tee_jeans_hoodie', 'tee_shorts', 'polo_shorts']
FEMALE_OUTFITS = ['crop_cutoffs', 'dress', 'bikini_cutoffs', 'tank_skirt', 'tee_shorts_hoodie', 'crop_jeans', 'dress', 'bikini_shirt']
MALE_HAIR = ['short', 'shaved', 'curly', 'short', 'long', 'short', 'bun', 'afro']
FEMALE_HAIR = ['long', 'ponytail', 'bob', 'bun', 'long', 'curly', 'ponytail', 'long']


def make_specs(rng):
    specs = []
    for fam, poses in FAMILY_POSES.items():
        mo = MALE_OUTFITS[:]
        fo = FEMALE_OUTFITS[:]
        mh = MALE_HAIR[:]
        fh = FEMALE_HAIR[:]
        for lst in (mo, fo, mh, fh):
            rng.shuffle(lst)
        for i, pose in enumerate(poses):
            fem = (i % 2 == 1)
            if fam == 'security':
                fem = i == 1
            if fam in ('staff', 'medic', 'bartender', 'performer'):
                fem = i % 2 == 0 if fam != 'performer' else i == 2
            if POSES[pose].get('sit') and False:
                pass
            sp = {'family': fam, 'pose': pose, 'fem': fem, 'i': i}
            sp['H'] = round(rng.uniform(1.59, 1.73) if fem else rng.uniform(1.70, 1.90), 3)
            sp['build'] = round(rng.uniform(0.92, 1.1), 3)
            sp['outfit'] = (fo if fem else mo)[i % 8]
            sp['hair'] = (fh if fem else mh)[i % 8]
            sp['beard'] = (not fem) and rng.random() < 0.35
            sp['acc'] = set()
            civ = fam in ('cheer', 'dance', 'stand', 'walk', 'sit')
            if civ:
                r = rng.random()
                if not fem and r < 0.28:
                    sp['acc'].add('cap_back' if rng.random() < 0.4 else 'cap')
                elif r < 0.40:
                    sp['acc'].add('bucket')
                elif fem and r < 0.62:
                    sp['acc'].add('flowers')
                if rng.random() < 0.12:
                    sp['acc'].add('sunglasses')
                bag = rng.random()
                if bag < 0.22 and not POSES[pose].get('sit'):
                    sp['acc'].add('backpack')
                elif bag < 0.45:
                    sp['acc'].add('beltbag')
                if rng.random() < 0.8:
                    sp['acc'].add('band_l')
                if rng.random() < 0.35:
                    sp['acc'].add('band_r')
                if fam in ('cheer', 'dance') and rng.random() < 0.3:
                    sp['acc'].add('necklace')
            else:
                if sp['hair'] in ('long', 'afro', 'bob') and fam != 'performer':
                    sp['hair'] = 'ponytail' if fem else 'short'
                sp['acc'].add('band_l')
            if fam == 'security':
                sp['hair'] = 'shaved' if not fem else 'ponytail'
            specs.append(sp)
    return specs


def dress_figure(fig, sp):
    o = sp['outfit']
    fam = sp['family']
    fem = sp['fem']
    sit = fig.P.get('sit')
    bare = False
    if fam == 'security':
        fig.tee('people.black', sleeves=0.97, off=0.014, collar=True)
        fig.armband(1, 0.12, 0.2, 0.022, 'people.reflect')
        fig.back_text('SECURITY', 0.735, 0.014, 'people.reflect', size=0.07)
        fig.pants(0.98, 'people.black', off=0.016)
        fig.shoes('trainers', 'people.black', 'rubber')
        return bare
    if fam == 'medic':
        fig.tee('people.medic', sleeves=0.97, off=0.018, collar=True)
        for a in (0.62,):
            fig.band(a, a + 0.018, 0.021, 'people.reflect')
        for s in (1, -1):
            fig.armband(s, 0.30, 0.34, 0.024, 'people.reflect')
        fig.back_text('MEDIC', 0.72, 0.018, 'people.reflect', size=0.09)
        fig.pants(0.98, 'people.medic_pants', off=0.016)
        fig.shoes('trainers', 'people.black', 'rubber')
        if sp['i'] == 0:
            fig.backpack('people.medic')
        return bare
    if fam == 'staff':
        fig.tee('people.crew', sleeves=0.24, collar=True)
        if sp['i'] in (1, 3):
            fig.hivis('STAFF')
        else:
            fig.back_text('STAFF', 0.73, 0.010, 'people.white', size=0.085)
            fig.lanyard()
        if sp['i'] % 2:
            fig.pants(0.98, 'people.denim')
        else:
            fig.pants(0.42, 'people.bottom')
        fig.shoes('trainers')
        return bare
    if fam == 'bartender':
        fig.tee('people.bartee', sleeves=0.2)
        fig.pants(0.98 if sp['i'] != 1 else 0.40, 'people.denim' if sp['i'] != 1 else 'people.bottom')
        fig.apron('people.apron')
        fig.shoes('trainers')
        return bare
    if fam == 'performer':
        if sp['pose'] == 'dj':
            fig.tee('people.top', sleeves=0.22)
            fig.pants(0.98, 'people.denim')
            fig.headphones()
        elif fem:
            fig.crop('people.top2', sleeves=False)
            fig.pants(0.26, 'people.denim', hem=0.02)
        else:
            fig.open_shirt('people.top2')
            fig.tank('people.top')
            fig.pants(0.98, 'people.black')
        fig.shoes('trainers')
        return bare
    # festival-goers
    if o == 'tee_shorts':
        fig.tee('people.top')
        fig.pants(0.40, 'people.bottom')
        fig.shoes('trainers')
    elif o == 'polo_shorts':
        fig.tee('people.top2', collar=True)
        fig.pants(0.44, 'people.bottom')
        fig.shoes('trainers')
    elif o == 'tank_trunks':
        fig.tank('people.top')
        fig.pants(0.22, 'people.swim', hem=0.02)
        fig.shoes('sandals')
        bare = True
    elif o == 'shirt_cutoffs':
        fig.tee('people.top')
        fig.open_shirt('people.top2')
        fig.pants(0.30, 'people.denim', hem=0.018)
        fig.shoes('trainers')
    elif o == 'tee_jeans':
        fig.tee('people.top')
        fig.pants(0.98, 'people.denim')
        fig.shoes('trainers')
    elif o == 'hawaii_trunks':
        fig.open_shirt('people.top2')
        fig.pants(0.24, 'people.swim', hem=0.02)
        fig.shoes('sandals')
        bare = True
    elif o == 'tee_jeans_hoodie':
        fig.tee('people.top')
        fig.pants(0.98, 'people.denim')
        fig.hoodie_waist('people.hoodie')
        fig.shoes('trainers')
    elif o == 'crop_cutoffs':
        fig.crop('people.top', sleeves=sp['i'] % 3 != 0)
        fig.pants(0.17, 'people.denim', a_top=0.60, hem=0.016)
        fig.shoes('trainers')
    elif o == 'dress':
        fig.dress('people.dress', 0.62 if not sit else 0.75)
        fig.shoes('sandals')
        bare = True
    elif o in ('bikini_cutoffs', 'bikini_shirt'):
        fig.bikini('people.bikini')
        fig.pants(0.16, 'people.denim', a_top=0.58, hem=0.016)
        if o == 'bikini_shirt':
            fig.open_shirt('people.top2', off=0.03)
        fig.shoes('sandals')
        bare = True
    elif o == 'tank_skirt':
        fig.tank('people.top')
        fig.skirt(0.60, 0.58 if not sit else 0.7, 'people.bottom', flare=0.05)
        fig.shoes('trainers')
    elif o == 'tee_shorts_hoodie':
        fig.tee('people.top')
        fig.pants(0.26, 'people.bottom')
        fig.hoodie_waist('people.hoodie')
        fig.shoes('trainers')
    elif o == 'crop_jeans':
        fig.crop('people.top')
        fig.pants(0.98, 'people.denim', a_top=0.60)
        fig.shoes('trainers')
    else:
        fig.tee('people.top')
        fig.pants(0.40, 'people.bottom')
        fig.shoes('trainers')
    return bare


def build_proto(sp, name):
    mb = MeshBuilder(name)
    pose = POSES[sp['pose']]
    fig = Figure(mb, sp['H'], sp['fem'], sp['build'], pose)
    # clothes first decide whether the feet show
    tmp = MeshBuilder(name + '_tmp')
    fig.mb = tmp
    bare = dress_figure(fig, sp)
    fig.mb = mb
    fig.body(bare_feet=bare)
    mb.v.extend([])
    # merge the clothes after the body
    base = len(mb.v)
    mb.v.extend(tmp.v)
    for f, m, s in zip(tmp.f, tmp.fm, tmp.fs):
        mb.f.append(tuple(i + base for i in f))
        mb.fm.append(mb._mi(tmp.mats[m]))
        mb.fs.append(s)
    hair = sp['hair']
    acc = sp['acc']
    if 'cap' in acc or 'cap_back' in acc or 'bucket' in acc:
        hair = {'long': 'long', 'ponytail': 'ponytail', 'bob': 'bob'}.get(hair, 'short')
    fig.hair(hair, beard=sp.get('beard', False))
    if 'cap' in acc:
        fig.cap()
    if 'cap_back' in acc:
        fig.cap(backwards=True)
    if 'bucket' in acc:
        fig.bucket_hat()
    if 'flowers' in acc:
        fig.flower_crown()
    if 'sunglasses' in acc:
        fig.sunglasses()
    if pose.get('headphones'):
        pass
    if 'backpack' in acc:
        fig.backpack()
    if 'beltbag' in acc and 'backpack' not in acc:
        fig.beltbag()
    if 'band_l' in acc:
        fig.wristband(1)
    if 'band_r' in acc:
        fig.wristband(-1)
    if 'necklace' in acc:
        fig.necklace()
    # held things
    for s, key in ((1, 'hold_l'), (-1, 'hold_r')):
        h = pose.get(key)
        if h == 'cup':
            fig.cup(s)
        elif h == 'phone_up':
            c = fig.hand_centre(s, True)
            fig.phone(c + Vector((0, 0, 0.07)), fig.eyes_pos())
        elif h == 'mic':
            fig.mic(s)
    if pose.get('hold') == 'phone_look':
        c = (fig.hand_centre(1, True) + fig.hand_centre(-1, True)) / 2 + Vector((0, -0.01, 0.03))
        eye = fig.eyes_pos()
        up = (fig.U.to_3x3() @ Vector((0, -0.3, 1.0))).normalized()
        fig.phone(c, eye, up)
    return mb


# ======================================================================================================================
# placement
# ======================================================================================================================
def _yaw_of(dx, dy):
    return math.atan2(dx, -dy)


class _Density:
    """How many people requests lie within 3 m of a spot (grid hash, constant work per query)."""

    def __init__(self, reqs, cell=3.0):
        self.c = cell
        self.g = {}
        for p in reqs:
            k = (int(math.floor(p['x'] / cell)), int(math.floor(p['y'] / cell)))
            self.g.setdefault(k, []).append((p['x'], p['y']))

    def near(self, X, Y, r=3.0, cap=7):
        i, j = int(math.floor(X / self.c)), int(math.floor(Y / self.c))
        n = 0
        for di in (-1, 0, 1):
            for dj in (-1, 0, 1):
                for x, y in self.g.get((i + di, j + dj), ()):
                    if (x - X) ** 2 + (y - Y) ** 2 < r * r:
                        n += 1
                        if n >= cap:
                            return n
        return n


def ambient(ctx, reqs, n_walk, n_ground, keep_out=None):
    rng = ctx.rng('people:ambient')
    ko = keep_out or (0.0, 0.0, -1.0, -1.0)

    def out_of(X, Y):
        return ko[0] < X < ko[2] and ko[1] < Y < ko[3]
    dens = _Density(reqs)
    out = []
    # walkers along the alleys
    paths = []
    for d in ctx.decor_of('alley'):
        pts = ctx.path_world(d)
        width = d.get('r', 2) * S
        for a, b in zip(pts[:-1], pts[1:]):
            L = math.hypot(b[0] - a[0], b[1] - a[1])
            if L > 1:
                paths.append((a, b, L, width))
    total = sum(p[2] for p in paths) or 1.0
    placed, tries = 0, 0
    while placed < n_walk and tries < n_walk * 6:
        tries += 1
        r = rng.random() * total
        for a, b, L, width in paths:
            if r <= L:
                break
            r -= L
        t = rng.random()
        dx, dy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        nx, ny = -dy, dx
        lat = (rng.random() * 2 - 1) * (width / 2 - 0.9)
        X, Y = a[0] + dx * L * t + nx * lat, a[1] + dy * L * t + ny * lat
        sgn = 1 if rng.random() < 0.5 else -1
        yaw = _yaw_of(dx * sgn, dy * sgn)
        g = rng.choices((1, 2, 3, 4), (0.38, 0.38, 0.17, 0.07))[0]
        if dens.near(X, Y) > 6 or out_of(X, Y):
            continue
        members = []
        for k in range(g):
            # side by side, a third one a little behind
            off = (k - (min(g, 2) - 1) / 2) * 0.62 if k < 2 else ((k - 2.5) * 0.62)
            back = 0.0 if k < 2 else -0.75
            px = X + nx * off + dx * sgn * back + (rng.random() - 0.5) * 0.15
            py = Y + ny * off + dy * sgn * back + (rng.random() - 0.5) * 0.15
            if abs((px - a[0]) * nx + (py - a[1]) * ny) > width / 2 - 0.4:
                continue
            if ctx.is_blocked(px, py, 0.3):
                continue
            members.append(('walk', px, py, yaw + (rng.random() - 0.5) * 0.15))
        for m in members:
            out.append({'kind': m[0], 'x': m[1], 'y': m[2], 'z': 0.0, 'yaw': m[3], 'scale': 0.94 + rng.random() * 0.12})
        placed += len(members)
    walkers = placed
    # standing groups and strollers on the open ground inside the fence
    placed, tries = 0, 0
    lim = HALF - 6.0
    while placed < n_ground and tries < n_ground * 12:
        tries += 1
        X, Y = (rng.random() * 2 - 1) * lim, (rng.random() * 2 - 1) * lim
        if not ctx.inside_ground(X, Y, 4.0) or ctx.is_blocked(X, Y, 2.0) or dens.near(X, Y) > 6 or out_of(X, Y):
            continue
        if rng.random() < 0.72:
            g = rng.randint(3, 6)
            rad = 0.5 + 0.12 * g
            a0 = rng.random() * 2 * PI
            for k in range(g):
                a = a0 + 2 * PI * k / g + (rng.random() - 0.5) * 0.4
                px, py = X + rad * math.cos(a), Y + rad * math.sin(a)
                if ctx.is_blocked(px, py, 0.3):
                    continue
                kind = 'stand' if rng.random() < 0.88 else 'dance'
                out.append({'kind': kind, 'x': px, 'y': py, 'z': 0.0, 'yaw': _yaw_of(-math.cos(a), -math.sin(a)) + (rng.random() - 0.5) * 0.4,
                            'scale': 0.93 + rng.random() * 0.14})
                placed += 1
        else:
            g = 1 if rng.random() < 0.5 else 2
            yaw = rng.random() * 2 * PI
            rx, ry = right_dir(yaw)
            for k in range(g):
                px, py = X + rx * (k - (g - 1) / 2) * 0.62, Y + ry * (k - (g - 1) / 2) * 0.62
                if ctx.is_blocked(px, py, 0.3):
                    continue
                out.append({'kind': 'walk', 'x': px, 'y': py, 'z': 0.0, 'yaw': yaw, 'scale': 0.94 + rng.random() * 0.12})
                placed += 1
    return out, walkers, placed


def thin(reqs, limit, rng):
    """Keeps at most `limit` requests by thinning the crowd kinds (cheer, dance, stand) in proportion."""
    if len(reqs) <= limit:
        return reqs, 0
    crowd = [p for p in reqs if p['kind'] in ('cheer', 'dance', 'stand', 'queue')]
    other = [p for p in reqs if p['kind'] not in ('cheer', 'dance', 'stand', 'queue')]
    keep = max(0, limit - len(other))
    p = keep / max(1, len(crowd))
    kept = [q for q in crowd if rng.random() < p]
    return other + kept, len(reqs) - len(other) - len(kept)


# ======================================================================================================================
# build
# ======================================================================================================================
def build(ctx):
    t0 = time.time()
    register_materials()
    col = ctx.col('People')
    rng = ctx.rng('people')
    specs = make_specs(ctx.rng('people:specs'))
    protos = {}
    fam_protos = {}
    faces = 0
    for sp in specs:
        name = f"person_{sp['family']}_{sp['i']}"
        mb = build_proto(sp, name)
        ob = mb.build(col)
        faces += len(ob.data.polygons)
        protos[name] = (ob, sp)
        fam_protos.setdefault(sp['family'], []).append(name)
    t1 = time.time()

    reqs = list(ctx.people)
    n_req = len(reqs)
    reqs, thinned = thin(reqs, MAX_FIGURES - 1500, ctx.rng('people:thin'))
    room = MAX_FIGURES - len(reqs)
    n_walk = min(AMBIENT_WALKERS, int(room * AMBIENT_WALKERS / (AMBIENT_WALKERS + AMBIENT_GROUND)))
    n_ground = min(AMBIENT_GROUND, room - n_walk)
    demo = ctx.options.get('demo_people')
    ko = (LINEUP_X0 - 8, LINEUP_Y0 - 8, LINEUP_X0 + 40, LINEUP_Y0 + 85) if demo else None
    amb, n_w, n_g = ambient(ctx, reqs, n_walk, n_ground, ko)

    place = {name: [] for name in protos}
    unknown = 0
    for p in reqs + amb:
        kind = p.get('kind')
        fam = KIND_FAMILY.get(kind)
        if fam is None:
            fam = 'stand'
            unknown += 1
        names = fam_protos[fam]
        name = names[rng.randrange(len(names))]
        sc = p.get('scale', 1.0) or 1.0
        z = p.get('z', 0.0)
        if fam == 'sit':
            z -= SEAT * sc
        place[name].append((p['x'], p['y'], z, p.get('yaw', 0.0), sc))

    if demo:
        # a line-up of every proto, one row per family, labelled
        # group A faces south (the camera at bearing 180 sees fronts, at 0 backs), group B shows the right side
        for r, (fam, names) in enumerate(fam_protos.items()):
            for k, name in enumerate(names):
                for X0, yaw in ((LINEUP_X0, 0.0), (LINEUP_X0 + 20.0, PI / 2)):
                    X, Y = X0 + k * 1.2, LINEUP_Y0 + r * 8.0
                    place[name].append((X, Y, 0.0, yaw, 1.0))
                    ctx.text(f'{fam} {k}', (X, Y - 0.75, 0.02), 0.13, 'paint:#111111', upright=False, col='People')

    used = 0
    for name, (ob, sp) in protos.items():
        if place[name]:
            ctx.scatter(f'{name}_inst', ob, place[name], col)
            used += 1
        else:
            bpy.data.objects.remove(ob, do_unlink=True)
    total = sum(len(v) for v in place.values())
    print(f'people: {len(protos)} protos ({faces} faces, {faces // max(1, len(protos))} per figure) in {t1 - t0:.1f} s; '
          f'{n_req} requests{f" (thinned {thinned})" if thinned else ""}, {n_w} ambient walkers, {n_g} on the open ground, '
          f'{total} figures drawn by {used} instancers{f"; {unknown} unknown kinds shown as stand" if unknown else ""}; {time.time() - t0:.1f} s')
