"""
stages_main: the three big stages of Beach, Please! and their arenas.

  Scena 1  'Beach, Please! Stage'  layout 24,79, faces north   pink #ff3d9a  (classic roof on six towers)
  Scena 2  'Essence Stage'         layout 88,18, faces sw      cyan #3de0ff  (medium roof on four towers)
  Scena 3  'Nibiru Arena'          layout 55,81, faces north   amber #ffb020 (science-fiction arch portal, the planet)
  plus the two VIP decks by Nibiru (decor 'vip-nibiru-1', 'vip-nibiru-2').

Every stage is built in its own local frame (front = -Y, the crowd stands at -Y). The deck front edge lies 2 m in front
of the layout point (local y = -2), the deck runs back from there, backstage lies behind it (+Y), front-of-house,
delay towers and the crowd lie in front (-Y).
"""
import math

import bpy
from mathutils import Matrix, Vector

from . import materials
from .core import PI, MeshBuilder, hex_rgb, local_to_world, rot2, yaw_towards

COL = 'StagesMain'
LCOL = 'StagesMainLights'
PINK, CYAN, AMBER, VIOLET, WHITE, GREEN = '#ff3d9a', '#3de0ff', '#ffb020', '#9a5cff', '#eef2ff', '#7dff6a'

SKIRT = 'fabric:#0b0b0c'
FLOOR = 'matte:#161618'
BLACK = 'metal_dark'
GRILLE = 'fabric:#151517'
TRUSS = 'metal'
TUBE = 'steel'

BEAM_STRENGTH = (1.5, 0.8, 0.3)


# ----------------------------------------------------------------------------------------------------------------------
# materials of this module
# ----------------------------------------------------------------------------------------------------------------------
def _beam_name(color, k):
    return f'stages_main.beam:{color}:{k}'


def _register_materials():
    for color in (PINK, CYAN, AMBER, VIOLET, WHITE, GREEN, '#1b6dff'):
        for k, s in enumerate(BEAM_STRENGTH):
            def fn(nt, color=color, s=s):
                lw = nt.new('ShaderNodeLayerWeight', Blend=0.5)
                f = nt.math('SUBTRACT', 1.0, lw.outputs['Facing'], clamp=True)
                f = nt.math('POWER', f, 1.6)
                em = nt.new('ShaderNodeEmission', Color=nt.mix(0.25, color, '#ffffff'), Strength=nt.math('MULTIPLY', f, s))
                tr = nt.new('ShaderNodeBsdfTransparent', Color='#ffffff')
                add = nt.new('ShaderNodeAddShader')
                nt.t.links.new(tr.outputs[0], add.inputs[0])
                nt.t.links.new(em.outputs[0], add.inputs[1])
                nt.surface(add)
            materials.register(_beam_name(color, k), fn)

    def planet(nt):
        P = nt.coords()
        _, _, z = nt.xyz(P)
        warp = nt.noise(P, 0.3, detail=6, rough=0.6, distortion=2.0)
        bands = nt.math('SINE', nt.math('ADD', nt.math('MULTIPLY', z, 1.7), nt.math('MULTIPLY', warp, 5.0)))
        v = nt.math('ADD', nt.math('MULTIPLY', bands, 0.3), 0.5)
        v = nt.math('ADD', v, nt.math('MULTIPLY', nt.math('SUBTRACT', nt.noise(P, 1.4, detail=5), 0.5), 0.35))
        col = nt.ramp(v, [(0.12, '#12041f'), (0.38, '#5a22c0'), (0.6, '#ff7a12'), (0.86, '#ffe3a6')])
        lw = nt.new('ShaderNodeLayerWeight', Blend=0.25)
        col = nt.mix(lw.outputs['Fresnel'], col, '#d4b0ff')
        nt.pbr('#06040a', rough=0.5, Emission_Color=col, Emission_Strength=5.0)
    materials.register('stages_main.planet', planet)

    def bus_window(nt):
        P = nt.coords()
        lit = nt.ramp(nt.noise(P, 0.6, detail=1), [(0.48, 0.0), (0.52, 1.0)], 'CONSTANT')
        nt.pbr('#06080a', rough=0.05, Emission_Color='#ffc890', Emission_Strength=nt.math('MULTIPLY', lit, 2.5))
    materials.register('stages_main.bus_window', bus_window)


# ----------------------------------------------------------------------------------------------------------------------
# frames and footprints
# ----------------------------------------------------------------------------------------------------------------------
class Frame:
    """A stage's local frame: world point (X, Y), rot_z = yaw, front = local -Y."""

    def __init__(self, X, Y, yaw):
        self.X, self.Y, self.yaw = X, Y, yaw

    def w(self, lx, ly, z=0.0):
        x, y = local_to_world(self.X, self.Y, self.yaw, lx, ly)
        return (x, y, z)

    def d(self, dx, dy, dz):
        x, y = rot2(dx, dy, self.yaw)
        return (x, y, dz)

    def builder(self, name):
        mb = MeshBuilder(name)
        mb._m[0] = Matrix.Translation((self.X, self.Y, 0.0)) @ Matrix.Rotation(self.yaw, 4, 'Z')
        return mb

    def block(self, ctx, x0, y0, x1, y1, cell=4.0):
        """Blocks a local rectangle with a grid of overlapping circles."""
        nx = max(1, int(math.ceil((x1 - x0) / cell)))
        ny = max(1, int(math.ceil((y1 - y0) / cell)))
        sx, sy = (x1 - x0) / nx, (y1 - y0) / ny
        r = 0.72 * max(sx, sy)
        for i in range(nx):
            for j in range(ny):
                X, Y, _ = self.w(x0 + (i + 0.5) * sx, y0 + (j + 0.5) * sy)
                ctx.block_circle(X, Y, r)

    def person(self, ctx, kind, lx, ly, z=0.0, rot=0.0, scale=1.0):
        X, Y, _ = self.w(lx, ly)
        ctx.add_person(kind, X, Y, self.yaw + rot, z=z, scale=scale)


def sign(ctx, body, loc, size, mat, rot_z, max_w=None, extrude=0.1, font_name='black'):
    """Lit 3D letters, scaled down to `max_w` metres wide when they would be wider."""
    ob = ctx.text(body, loc, size, mat, rot_z=rot_z, extrude=extrude, col=COL, font_name=font_name)
    if max_w:
        bpy.context.view_layer.update()
        w = ob.dimensions.x
        if w > max_w:
            f = max_w / w
            ob.scale = (f, f, f)
    return ob


def _build(mb, ctx, flags=None):
    ob = mb.build(ctx.col(COL))
    if ob is not None and flags == 'camera_only':
        ob.visible_diffuse = False
        ob.visible_glossy = False
        ob.visible_transmission = False
        ob.visible_volume_scatter = False
        ob.visible_shadow = False
    return ob


# ----------------------------------------------------------------------------------------------------------------------
# kit: structure
# ----------------------------------------------------------------------------------------------------------------------
def tower(mb, x, y, h, size=0.6, ballast=True, out=1.0):
    """A ground-supported truss tower with base plate, sleeve block and two caged water-ballast tanks."""
    mb.box_base((x, y, 0.05), (1.6, 1.6, 0.08), TUBE)
    mb.truss((x, y, 0.13), (x, y, h), size, TRUSS, chord=0.03, lace=0.016)
    mb.box((x, y, h - 1.2), (size + 0.26, size + 0.26, 0.7), BLACK)
    mb.box((x, y, h - 0.75), (size + 0.1, size + 0.1, 0.12), TUBE)
    if ballast:
        for s in (-1, 1):
            cx = x + s * 1.9 * out
            mb.box_base((cx, y, 0.05), (1.05, 1.25, 0.15), BLACK)
            mb.box_base((cx, y, 0.2), (0.98, 1.18, 1.0), 'plastic:#e4e2da')
            mb.cyl((cx, y, 1.2), 0.18, 0.08, 'plastic:#f0eee6', segs=10)
            for dx in (-0.52, 0.52):
                for dy in (-0.62, 0.62):
                    mb.tube((cx + dx, y + dy, 0.2), (cx + dx, y + dy, 1.22), 0.018, TUBE, segs=4)
            for z in (0.7, 1.22):
                mb.polyline([(cx - 0.52, y - 0.62, z), (cx + 0.52, y - 0.62, z), (cx + 0.52, y + 0.62, z), (cx - 0.52, y + 0.62, z), (cx - 0.52, y - 0.62, z)], 0.016, TUBE, segs=4)
            mb.tube((x + s * 0.8, y, 0.2), (cx - s * 0.55, y, 0.2), 0.04, TUBE, segs=6)


def hoist(mb, x, y, z_bottom, z_top):
    """A chain hoist: motor body under the top point, chain down to the load."""
    mb.box((x, y, z_top - 0.45), (0.32, 0.28, 0.5), BLACK)
    mb.tube((x, y, z_top - 0.2), (x, y, z_top), 0.03, TUBE, segs=4)
    mb.tube((x, y, z_bottom), (x, y, z_top - 0.7), 0.016, TUBE, segs=4)


def deck(mb, x0, x1, y0, y1, H, top=FLOOR, edge=None):
    cx, cy, sx, sy = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0
    mb.box_base((cx, cy, 0.05), (sx, sy, H - 0.17), SKIRT)
    mb.box_base((cx, cy, H - 0.12), (sx + 0.06, sy + 0.06, 0.12), top)
    if edge:
        mb.box((cx, y0 - 0.04, H - 0.05), (sx, 0.03, 0.04), edge)


def stairs(mb, x, y, rot, H, width=1.6, rails=True, mat='matte:#26272a'):
    """A flight of solid steps: bottom step at local (0, 0), rising towards local -Y up to height H."""
    n = max(2, int(math.ceil(H / 0.19)))
    rise, tread = H / n, 0.28
    with mb.at(x, y, 0, rot_z=rot):
        for i in range(n):
            mb.box_base((0, -(i + 0.5) * tread, 0.05), (width, tread, (i + 1) * rise - 0.05), mat)
            mb.box((0, -(i + 0.04) * tread - 0.01, (i + 1) * rise - 0.015), (width, 0.035, 0.03), 'paint:#d9b52a')
        if rails:
            run = n * tread
            for s in (-1, 1):
                xs = s * (width / 2 + 0.04)
                mb.tube((xs, 0.0, 1.0), (xs, -run, H + 1.0), 0.025, TUBE, segs=6)
                mb.tube((xs, 0.0, 0.05), (xs, 0.0, 1.0), 0.025, TUBE, segs=6)
                mb.tube((xs, -run, H), (xs, -run, H + 1.0), 0.025, TUBE, segs=6)
                mb.tube((xs, -run / 2, H / 2 + 0.05), (xs, -run / 2, H / 2 + 1.0), 0.025, TUBE, segs=6)


def ramp(mb, x, y, rot, H, length, width=2.6):
    """A ramp from the ground at local (0, 0) up to height H at local (0, -length)."""
    with mb.at(x, y, 0, rot_z=rot):
        w = width / 2
        top = [(-w, 0, 0.06), (w, 0, 0.06), (w, -length, H), (-w, -length, H)]
        mb.add(top, [(0, 1, 2, 3)], 'track_mat')
        mb.add([(-w, 0, 0.05), (-w, -length, 0.05), (-w, -length, H), (w, 0, 0.05), (w, -length, 0.05), (w, -length, H)], [(0, 1, 2), (5, 4, 3)], 'matte:#26272a')
        mb.add([(-w, -length, 0.05), (w, -length, 0.05), (w, -length, H), (-w, -length, H)], [(0, 1, 2, 3)], 'matte:#26272a')
        for s in (-1, 1):
            xs = s * (w + 0.05)
            mb.tube((xs, 0, 1.0), (xs, -length, H + 1.0), 0.025, TUBE, segs=6)
            for t in (0.0, 0.33, 0.66, 1.0):
                mb.tube((xs, -length * t, 0.06 + (H - 0.06) * t), (xs, -length * t, 1.0 + (H) * t), 0.022, TUBE, segs=4)


def barrier(mb, a, b, h=1.15):
    """A run of crowd barrier from a to b (local 2D); the crowd side is to the RIGHT of a->b (the frame's -Y for a +X run)."""
    ax, ay = a
    bx, by = b
    L = math.hypot(bx - ax, by - ay)
    if L < 0.2:
        return
    rot = math.atan2(by - ay, bx - ax)
    with mb.at((ax + bx) / 2, (ay + by) / 2, 0, rot_z=rot):
        mb.box_base((0, 0, 0.05), (L, 0.05, h - 0.05), 'metal')
        mb.tube((-L / 2, 0, h + 0.03), (L / 2, 0, h + 0.03), 0.035, 'metal', segs=6)
        mb.box_base((0, -0.5, 0.05), (L, 0.9, 0.035), TUBE)
        n = max(1, int(round(L / 1.0)))
        for i in range(n + 1):
            x = -L / 2 + L * i / n
            mb.box_base((x, 0.06, 0.05), (0.05, 0.08, h), TUBE)
            mb.tube((x, 0.06, h - 0.12), (x, 0.8, 0.09), 0.02, TUBE, segs=4)
            mb.box_base((x, 0.55, 0.05), (0.08, 0.6, 0.04), TUBE)


def fence(mb, a, b):
    """Temporary fence panels with black privacy scrim and concrete feet from a to b (local 2D)."""
    ax, ay = a
    bx, by = b
    L = math.hypot(bx - ax, by - ay)
    if L < 0.5:
        return
    rot = math.atan2(by - ay, bx - ax)
    n = max(1, int(math.ceil(L / 3.5)))
    pl = L / n
    with mb.at(ax, ay, 0, rot_z=rot):
        mb.box_base((L / 2, 0, 0.16), (L, 0.012, 1.78), 'fabric:#0e0f10')
        mb.tube((0, 0.03, 2.0), (L, 0.03, 2.0), 0.021, TUBE, segs=5)
        mb.tube((0, 0.03, 0.14), (L, 0.03, 0.14), 0.021, TUBE, segs=5)
        for i in range(n + 1):
            x = i * pl
            mb.tube((x, 0.03, 0.12), (x, 0.03, 2.02), 0.022, TUBE, segs=5)
            mb.box_base((x, 0.03, 0.0), (0.62, 0.22, 0.14), 'concrete')


# ----------------------------------------------------------------------------------------------------------------------
# kit: audio and lights
# ----------------------------------------------------------------------------------------------------------------------
LA_SPLAY = [1.0, 0.5, 0.5, 1.0, 1.0, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0]


def line_array(mb, top, n, rot=0.0, box=(1.34, 0.56, 0.42), chain=1.0):
    """A J-curved hang of `n` line-array boxes below `top`, front -Y (turned by `rot`)."""
    with mb.at(top[0], top[1], top[2], rot_z=rot):
        bw, bd, bh = box
        mb.box((0, bd / 2, 0.06), (bw + 0.16, bd + 0.3, 0.1), TUBE)
        for sx in (-0.45, 0.45):
            mb.tube((sx, bd / 2, 0.11), (sx, bd / 2, chain), 0.016, TUBE, segs=4)
            mb.box((sx, bd / 2, chain - 0.25), (0.3, 0.26, 0.45), BLACK)
        ang = 0.0
        p = Vector((0.0, 0.0, 0.0))
        for i in range(n):
            ang += LA_SPLAY[min(i, len(LA_SPLAY) - 1)]
            R = Matrix.Rotation(math.radians(ang), 4, 'X')
            with mb.at(matrix=Matrix.Translation(p) @ R):
                mb.box((0, bd / 2, -bh / 2), (bw, bd, bh - 0.01), BLACK)
                mb.box((0, -0.006, -bh / 2), (bw - 0.1, 0.02, bh - 0.07), GRILLE)
                for sx in (-1, 1):
                    mb.box((sx * (bw / 2 + 0.02), bd * 0.6, -bh / 2), (0.04, bd * 0.6, bh - 0.04), TUBE)
            p = p + (R.to_3x3() @ Vector((0.0, 0.0, -bh)))


def sub(mb, x, y, z=0.05, rot=0.0):
    with mb.at(x, y, z, rot_z=rot):
        mb.box_base((0, 0, 0), (1.18, 0.98, 0.62), BLACK)
        mb.box_base((0, -0.495, 0.04), (1.08, 0.02, 0.54), GRILLE)
        mb.box_base((0, 0, 0.62), (1.18, 0.98, 0.01), TUBE)


def wedge(mb, x, y, z, rot=0.0):
    """A floor monitor; its sloped face looks towards local +Y (at the performer) when rot = 0."""
    with mb.at(x, y, z, rot_z=rot):
        v = [(-0.32, -0.25, 0), (0.32, -0.25, 0), (0.32, 0.25, 0), (-0.32, 0.25, 0), (-0.32, -0.25, 0.38), (0.32, -0.25, 0.38), (0.32, 0.25, 0.12), (-0.32, 0.25, 0.12)]
        mb.add(v, [(3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7), (4, 5, 6, 7)], BLACK)
        mb.add([(0.29, 0.255, 0.02), (-0.29, 0.255, 0.02), (-0.29, 0.255, 0.1), (0.29, 0.255, 0.1)], [(0, 1, 2, 3)], GRILLE)
        mb.add([(-0.28, -0.22, 0.375), (0.28, -0.22, 0.375), (0.28, 0.22, 0.135), (-0.28, 0.22, 0.135)], [(0, 1, 2, 3)], GRILLE)


def moving_head(mb, pos, aim, lens, hang=True):
    """A moving-head fixture: base on the truss, yoke, head pointing along `aim` (local), emissive lens."""
    x, y, z = pos
    s = -1.0 if hang else 1.0
    bz = z + s * 0.1
    mb.box((x, y, bz), (0.44, 0.34, 0.2), BLACK)
    cz = z + s * 0.48
    for dx in (-0.22, 0.22):
        mb.box((x + dx, y, (bz + cz) / 2 + s * 0.05), (0.05, 0.14, abs(cz - bz) + 0.1), BLACK)
    d = Vector(aim).normalized()
    c = Vector((x, y, cz))
    mb.tube(tuple(c - d * 0.22), tuple(c + d * 0.17), 0.16, BLACK, segs=10, caps=True)
    mb.tube(tuple(c + d * 0.17), tuple(c + d * 0.2), 0.125, lens, segs=10, caps=True)


def blinder(mb, x, y, z, lens, rot=0.0):
    with mb.at(x, y, z, rot_z=rot):
        mb.box((0, 0, 0), (0.62, 0.16, 0.62), BLACK)
        for dx in (-0.15, 0.15):
            for dz in (-0.15, 0.15):
                mb.tube((dx, -0.08, dz), (dx, -0.1, dz), 0.11, lens, segs=10, caps=True)
        mb.tube((-0.33, 0.0, 0.0), (0.33, 0.0, 0.0), 0.02, TUBE, segs=4)


def strobe(mb, x, y, z, lens, rot=0.0):
    with mb.at(x, y, z, rot_z=rot):
        mb.box((0, 0, 0), (0.72, 0.22, 0.26), BLACK)
        mb.box((0, -0.115, 0), (0.6, 0.02, 0.14), lens)


def screen(mb, x0, x1, y, z0, z1, led, frame=True):
    """An LED screen facing local -Y, with a black back and a truss-like frame."""
    cx, w, h = (x0 + x1) / 2, x1 - x0, z1 - z0
    mb.quad((x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1), led)
    mb.box((cx, y + 0.2, (z0 + z1) / 2), (w, 0.38, h), BLACK)
    if frame:
        mb.box((cx, y + 0.1, z1 + 0.12), (w + 0.4, 0.5, 0.24), BLACK)
        mb.box((cx, y + 0.1, z0 - 0.1), (w + 0.4, 0.5, 0.2), BLACK)
        for x in (x0 - 0.12, x1 + 0.12):
            mb.box((x, y + 0.1, (z0 + z1) / 2), (0.24, 0.5, h + 0.4), BLACK)


def beam(ctx, F, eb, name, pos, aim, color, power, angle=6.0, length=60.0, lamp=True, cone=True):
    """A stage beam: a real spot lamp (night) and an emissive cone so it reads even without haze. pos/aim are local."""
    if not ctx.night:
        return
    d = Vector(aim).normalized()
    p = Vector(pos)
    if lamp:
        ctx.spot(name, F.w(p.x, p.y, p.z), F.w(*(p + d * 40.0).xy, (p + d * 40.0).z), power, color=hex_rgb(color),
                 angle_deg=angle, blend=0.18, radius=0.1, col=LCOL)
    if cone:
        half = math.radians(angle) * 0.5
        cuts = (0.0, 0.22, 0.5, 1.0)
        for k in range(3):
            a = p + d * (0.3 + length * cuts[k])
            b = p + d * (0.3 + length * cuts[k + 1])
            ra = 0.13 + length * cuts[k] * math.tan(half)
            rb = 0.13 + length * cuts[k + 1] * math.tan(half)
            eb.tube(tuple(a), tuple(b), ra, _beam_name(color, k), segs=12, r_end=rb, smooth=True)


def laser(eb, p0, p1, color, r=0.035):
    eb.tube(p0, p1, r, f'neon:{color}:12', segs=5)


# ----------------------------------------------------------------------------------------------------------------------
# kit: set pieces
# ----------------------------------------------------------------------------------------------------------------------
def dj_riser(mb, x, y, H, c1, c2, night):
    """A DJ riser with an LED facade, the booth table, players, a mixer and a laptop."""
    mb.box_base((x, y, H), (7.0, 3.4, 1.0), 'matte:#121214')
    mb.quad((x - 3.4, y - 1.71, H + 0.05), (x + 3.4, y - 1.71, H + 0.05), (x + 3.4, y - 1.71, H + 0.95), (x - 3.4, y - 1.71, H + 0.95), f'led:{c1}:{c2}:6')
    zt = H + 1.0
    mb.box_base((x, y - 0.6, zt), (3.0, 0.9, 0.98), 'matte:#0d0d0f')
    mb.quad((x - 1.48, y - 1.056, zt + 0.05), (x + 1.48, y - 1.056, zt + 0.05), (x + 1.48, y - 1.056, zt + 0.93), (x - 1.48, y - 1.056, zt + 0.93), f'led:{c2}:{c1}:5')
    top = zt + 0.98
    for dx in (-1.05, -0.4, 0.35, 1.05):
        w = 0.45 if dx not in (-0.4,) else 0.38
        mb.box_base((x + dx, y - 0.55, top), (w, 0.5, 0.1), BLACK)
        mb.box((x + dx, y - 0.55, top + 0.105), (w - 0.06, 0.2, 0.01), 'emit:#9fd8ff:4' if night else 'screen_off')
    mb.box_base((x + 0.0, y - 0.3, top), (0.34, 0.24, 0.02), 'metal')
    mb.add([(x - 0.15, y - 0.2, top + 0.02), (x + 0.15, y - 0.2, top + 0.02), (x + 0.15, y - 0.1, top + 0.24), (x - 0.15, y - 0.1, top + 0.24)], [(0, 1, 2, 3)], 'emit:#e8f0ff:3' if night else 'screen_off')
    with mb.at(0, 0, H):
        stairs(mb, x + 2.6, y + 1.7 + 6 * 0.28, 0.0, 1.0, width=1.0, rails=False)


def drum_kit(mb, x, y, H):
    mb.box_base((x, y, H), (3.2, 3.0, 0.5), 'matte:#121214')
    z = H + 0.5
    mb.tube((x, y - 0.4, z + 0.3), (x, y - 0.85, z + 0.3), 0.28, 'paint:#1b1b1e', segs=16, caps=True)
    mb.tube((x, y - 0.855, z + 0.3), (x, y - 0.86, z + 0.3), 0.26, 'canvas', segs=16, caps=True)
    for dx, dy, r, hh in ((-0.35, -0.25, 0.16, 0.7), (0.3, -0.25, 0.18, 0.7), (0.6, 0.05, 0.22, 0.45), (-0.55, 0.1, 0.18, 0.62)):
        mb.tube((x + dx, y + dy, z), (x + dx, y + dy, z + hh - 0.15), 0.015, TUBE, segs=4)
        mb.cyl((x + dx, y + dy, z + hh - 0.2), r, 0.22, 'paint:#1b1b1e', segs=14)
        mb.cyl((x + dx, y + dy, z + hh + 0.02), r - 0.01, 0.005, 'canvas', segs=14)
    for dx, dy, hh, r in ((-0.85, -0.4, 1.1, 0.24), (0.9, -0.45, 1.25, 0.28), (-0.7, 0.35, 1.35, 0.25), (0.95, 0.3, 1.15, 0.3)):
        mb.tube((x + dx, y + dy, z), (x + dx, y + dy, z + hh), 0.015, TUBE, segs=4)
        mb.cyl((x + dx, y + dy, z + hh), r, 0.012, 'metalc:#c9a227', segs=16, r_top=r * 0.15)
    mb.cyl((x, y + 0.45, z), 0.17, 0.55, BLACK, segs=10)
    for dx in (-1.0, 1.0):
        mb.box_base((x + dx * 1.2, y + 1.0, z), (0.7, 0.4, 0.9), BLACK)
        mb.box_base((x + dx * 1.2, y + 0.79, z + 0.05), (0.6, 0.02, 0.8), GRILLE)


def keys(mb, x, y, z, night):
    for dx in (-0.5, 0.5):
        mb.tube((x + dx, y - 0.2, z), (x + dx, y + 0.2, z + 0.8), 0.02, TUBE, segs=4)
        mb.tube((x + dx, y + 0.2, z), (x + dx, y - 0.2, z + 0.8), 0.02, TUBE, segs=4)
    mb.box_base((x, y, z + 0.8), (1.35, 0.4, 0.12), BLACK)
    mb.box((x, y - 0.1, z + 0.93), (1.2, 0.15, 0.015), 'paint:#f2f2ee')


def amp_stack(mb, x, y, z):
    mb.box_base((x, y, z), (0.78, 0.38, 0.78), BLACK)
    mb.box_base((x, y, z + 0.8), (0.78, 0.38, 0.78), BLACK)
    mb.box_base((x, y, z + 1.6), (0.72, 0.3, 0.28), BLACK)
    mb.box_base((x, y - 0.195, z + 0.05), (0.7, 0.02, 1.48), GRILLE)


def mic_stand(mb, x, y, z):
    mb.cyl((x, y, z), 0.14, 0.02, BLACK, segs=10)
    mb.tube((x, y, z + 0.02), (x, y, z + 1.45), 0.012, BLACK, segs=4)
    mb.tube((x, y, z + 1.45), (x, y - 0.25, z + 1.55), 0.012, BLACK, segs=4)
    mb.tube((x, y - 0.25, z + 1.55), (x, y - 0.38, z + 1.57), 0.025, 'chrome', segs=6, caps=True)


def flight_cases(mb, rng, x0, x1, y0, y1, n):
    for _ in range(n):
        w = rng.choice((0.6, 0.8, 1.2, 1.2, 0.6))
        d = rng.choice((0.6, 0.6, 0.8))
        h = rng.choice((0.7, 0.9, 1.1, 1.2))
        x = rng.uniform(x0, x1)
        y = rng.uniform(y0, y1)
        r = rng.choice((0.0, PI / 2)) + rng.uniform(-0.15, 0.15)
        with mb.at(x, y, 0.05, rot_z=r):
            mb.box_base((0, 0, 0.0), (w * 0.9, d * 0.9, 0.12), 'rubber')
            mb.box_base((0, 0, 0.12), (w, d, h), BLACK)
            mb.box_base((0, 0, 0.12), (w + 0.02, d + 0.02, 0.04), 'metal')
            mb.box_base((0, 0, 0.1 + h * 0.62), (w + 0.02, d + 0.02, 0.035), 'metal')
            mb.box_base((0, 0, 0.1 + h), (w + 0.02, d + 0.02, 0.04), 'metal')


def cable_run(mb, pts, n=3, z=0.06):
    for k in range(n):
        off = (k - (n - 1) / 2) * 0.09
        path = []
        for i, (x, y) in enumerate(pts):
            if 0 < i < len(pts) - 1:
                path.append((x + off, y + off * 0.5, z + 0.005 * k))
            else:
                path.append((x + off, y, z + 0.005 * k))
        mb.polyline(path, 0.03, 'rubber', segs=5)


# ----------------------------------------------------------------------------------------------------------------------
# kit: backstage vehicles and cabins
# ----------------------------------------------------------------------------------------------------------------------
def wheel(mb, x, y, r=0.5, w=0.32):
    s = 1 if y > 0 else -1
    mb.tube((x, y, r), (x, y + s * w, r), r, 'rubber', segs=14, caps=True)
    mb.tube((x, y + s * w, r), (x, y + s * (w + 0.01), r), r * 0.55, TUBE, segs=10, caps=True)


def container(mb, x, y, rot, world_angle, color, L=6.06, night=False):
    ang = int(round(math.degrees(world_angle))) % 180
    mat = f'container:{color}:{ang}'
    with mb.at(x, y, 0, rot_z=rot):
        mb.box_base((0, 0, 0.05), (L, 2.44, 2.59), mat)
        for sx in (-1, 1):
            for sy in (-1, 1):
                for z in (0.05, 2.46):
                    mb.box_base((sx * (L / 2 - 0.09), sy * 1.13, z), (0.2, 0.2, 0.18), BLACK)
        for dy in (-0.9, -0.35, 0.35, 0.9):
            mb.tube((L / 2 + 0.04, dy, 0.25), (L / 2 + 0.04, dy, 2.45), 0.024, TUBE, segs=5)
        mb.box((L / 2 + 0.02, 0, 1.35), (0.02, 0.03, 2.3), BLACK)


def cabin(mb, x, y, rot, night, color='paint:#e8e7e1'):
    """A 6 m site cabin (artist dressing room), door and windows on its local -Y side, lit inside at night."""
    win = 'emit:#ffd7a0:3' if night else 'glass_dark'
    with mb.at(x, y, 0, rot_z=rot):
        for dx in (-2.6, 0, 2.6):
            for dy in (-0.9, 0.9):
                mb.box_base((dx, dy, 0.05), (0.4, 0.4, 0.25), 'concrete')
        mb.box_base((0, 0, 0.3), (6.0, 2.4, 2.55), color)
        mb.box_base((0, 0, 2.85), (6.1, 2.5, 0.12), 'paint:#c9c8c2')
        for dx in (-1.8, 1.6):
            mb.box((dx, -1.215, 1.75), (1.2, 0.04, 0.85), win)
            mb.box((dx, -1.235, 1.75), (1.3, 0.02, 0.06), 'paint:#9a9a95')
        mb.box((-0.1, -1.215, 1.38), (0.92, 0.04, 2.05), 'paint:#5e646b')
        mb.box((0.25, -1.26, 1.3), (0.12, 0.05, 0.03), 'chrome')
        mb.box((3.0, 0, 1.6), (0.04, 0.9, 0.7), win)
        for i in range(2):
            mb.box_base((-0.1, -1.45 - i * 0.28, 0.05), (1.1, 0.3, 0.27 * (2 - i)), TUBE)
        mb.box_base((2.2, 1.45, 1.6), (0.8, 0.35, 0.6), 'paint:#d7d7d2')
        mb.box((-0.1, -1.3, 2.55), (0.3, 0.12, 0.1), 'emit:#fff1d6:8' if night else 'plastic:#eeeeee')


def truck(mb, x, y, rot, night, trailer='tarp:#2a2e34', cab='paint:#e6e6e2'):
    """An articulated truck, cab towards local +X."""
    with mb.at(x, y, 0, rot_z=rot):
        mb.box_base((-1.3, 0, 1.25), (13.6, 2.55, 2.75), trailer)
        mb.box_base((-1.3, 0, 1.18), (13.6, 2.58, 0.1), 'paint:#3a3d42')
        mb.box_base((-1.6, 0, 0.9), (12.8, 1.0, 0.3), BLACK)
        for wx in (-7.0, -5.7, -4.4):
            for s in (-1, 1):
                wheel(mb, wx, s * 1.0, 0.5, 0.3)
        for s in (-1, 1):
            mb.tube((3.6, s * 0.9, 0.05), (3.6, s * 0.9, 1.2), 0.07, TUBE, segs=6)
        mb.box_base((6.7, 0, 0.6), (5.4, 1.0, 0.45), BLACK)
        mb.box_base((7.6, 0, 1.0), (2.3, 2.5, 2.75), cab)
        mb.box((8.76, 0, 2.6), (0.04, 2.2, 1.0), 'glass_dark')
        for s in (-1, 1):
            mb.box((7.9, s * 1.255, 2.55), (1.0, 0.02, 0.8), 'glass_dark')
            mb.box((8.77, s * 0.95, 1.25), (0.03, 0.35, 0.18), 'emit:#fff3dc:4' if night else 'chrome')
            wheel(mb, 7.8, s * 1.0, 0.52, 0.32)
            wheel(mb, 5.3, s * 1.0, 0.52, 0.32)
        mb.box_base((8.75, 0, 0.35), (0.12, 2.45, 0.55), BLACK)


def tour_bus(mb, x, y, rot, night, color='paint:#141619'):
    """A tour bus, front towards local +X."""
    with mb.at(x, y, 0, rot_z=rot):
        mb.box_base((0, 0, 0.35), (13.7, 2.55, 3.55), color)
        mb.box((0.3, 0, 2.55), (12.2, 2.57, 1.0), 'stages_main.bus_window' if night else 'glass_dark')
        mb.box((6.86, 0, 2.2), (0.04, 2.35, 1.9), 'glass_dark')
        mb.box((6.2, -1.285, 1.4), (1.0, 0.02, 2.0), 'glass_dark')
        for wx in (-5.2, -4.0, 4.9):
            for s in (-1, 1):
                wheel(mb, wx, s * 0.98, 0.52, 0.3)
        for s in (-1, 1):
            mb.box((6.87, s * 1.0, 0.75), (0.03, 0.3, 0.14), 'emit:#fff3dc:4' if night else 'chrome')
            mb.box((-6.87, s * 1.0, 1.0), (0.03, 0.25, 0.25), 'emit:#ff2a1a:4' if night else 'plastic:#8a1010')
            mb.tube((6.6, s * 1.28, 2.6), (7.0, s * 1.45, 2.5), 0.03, BLACK, segs=4)


def van(mb, x, y, rot, night):
    with mb.at(x, y, 0, rot_z=rot):
        mb.box_base((0, 0, 0.35), (5.2, 2.05, 2.25), 'paint:#ecece8')
        mb.box((2.0, 0, 1.9), (1.2, 2.07, 0.8), 'glass_dark')
        mb.box((2.61, 0, 1.9), (0.02, 1.8, 0.8), 'glass_dark')
        for wx in (-1.7, 1.7):
            for s in (-1, 1):
                wheel(mb, wx, s * 0.82, 0.36, 0.24)
        for s in (-1, 1):
            mb.box((2.62, s * 0.75, 0.9), (0.03, 0.25, 0.12), 'emit:#fff3dc:4' if night else 'chrome')


def generator(mb, x, y, rot, night):
    with mb.at(x, y, 0, rot_z=rot):
        mb.box_base((0, 0, 0.05), (6.0, 2.4, 0.2), BLACK)
        mb.box_base((0, 0, 0.25), (5.9, 2.35, 2.35), 'paint:#d8d5ca')
        for sx in (-2.2, -1.0, 1.0, 2.2):
            mb.box((sx, -1.185, 1.5), (0.9, 0.02, 1.2), 'matte:#2b2c2e')
        mb.cyl((2.2, 0.5, 2.6), 0.12, 0.9, TUBE, segs=8)
        mb.cyl((2.2, 0.5, 3.48), 0.15, 0.1, BLACK, segs=8)
        mb.box_base((-3.6, -0.2, 0.05), (0.9, 0.7, 1.3), 'paint:#e0b020')
        mb.box((-3.6, -0.56, 1.0), (0.5, 0.02, 0.3), 'emit:#7dff6a:4' if night else 'plastic:#2a8a2a')
        mb.box((0.0, -1.2, 2.3), (0.2, 0.05, 0.1), 'emit:#ff9a3a:6' if night else 'plastic:#c07020')


def light_tower(ctx, mb, F, lx, ly, rot, name, aim_local=None, power=6000):
    with mb.at(lx, ly, 0, rot_z=rot):
        mb.box_base((0, 0, 0.35), (2.6, 1.4, 1.2), 'paint:#e0b020')
        for s in (-1, 1):
            wheel(mb, 0, s * 0.72, 0.35, 0.2)
            mb.tube((s * 1.2, s * 0.7, 0.35), (s * 2.0, s * 1.6, 0.06), 0.05, TUBE, segs=5)
        mb.tube((0.6, 0, 1.55), (0.6, 0, 8.0), 0.07, TUBE, segs=8)
        mb.box((0.6, 0, 8.1), (1.8, 0.12, 0.12), TUBE)
        for dx in (-0.65, -0.22, 0.22, 0.65):
            mb.box((0.6 + dx, -0.12, 8.25), (0.36, 0.14, 0.3), BLACK)
            mb.box((0.6 + dx, -0.2, 8.25), (0.3, 0.02, 0.24), 'emit:#f4f1e8:10' if ctx.night else 'glass')
    if ctx.night:
        wx, wy = rot2(0.6, -0.2, rot)
        p = (lx + wx, ly + wy, 8.2)
        t = aim_local or (lx + rot2(0, -10, rot)[0], ly + rot2(0, -10, rot)[1])
        ctx.spot(name, F.w(p[0], p[1], p[2]), F.w(t[0], t[1], 0.0), power, color=(1.0, 0.93, 0.8), angle_deg=75, blend=0.6, radius=0.4, col=LCOL)


def gazebo(mb, x, y, rot, night, roof='tarp:#1c1d20'):
    with mb.at(x, y, 0, rot_z=rot):
        for sx in (-1.5, 1.5):
            for sy in (-1.5, 1.5):
                mb.tube((sx, sy, 0.05), (sx, sy, 2.3), 0.03, TUBE, segs=6)
        v = [(-1.6, -1.6, 2.3), (1.6, -1.6, 2.3), (1.6, 1.6, 2.3), (-1.6, 1.6, 2.3), (0, 0, 3.1)]
        mb.add(v, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], roof)
        for (a, b) in (((-1.6, -1.6), (1.6, -1.6)), ((1.6, -1.6), (1.6, 1.6)), ((1.6, 1.6), (-1.6, 1.6)), ((-1.6, 1.6), (-1.6, -1.6))):
            mb.quad((a[0], a[1], 2.05), (b[0], b[1], 2.05), (b[0], b[1], 2.3), (a[0], a[1], 2.3), roof)
        mb.box_base((0, 0.3, 0.75), (1.8, 0.75, 0.04), 'plastic:#efefea')
        for sx in (-0.8, 0.8):
            for sy in (0.0, 0.6):
                mb.tube((sx, sy, 0.05), (sx, sy, 0.75), 0.02, TUBE, segs=4)
        mb.box_base((-0.3, 0.35, 0.79), (0.35, 0.25, 0.02), BLACK)
        mb.add([(-0.47, 0.47, 0.81), (-0.13, 0.47, 0.81), (-0.13, 0.5, 1.05), (-0.47, 0.5, 1.05)], [(0, 1, 2, 3)], 'emit:#dbe8ff:3' if night else 'screen_off')


# ----------------------------------------------------------------------------------------------------------------------
# front of house, delay towers, camera platforms
# ----------------------------------------------------------------------------------------------------------------------
def foh_tower(ctx, mb, F, ly, color, H, tag):
    """Two-level scaffold mix tower on the centre line, `ly` in front of the stage; its own front looks at the stage."""
    night = ctx.night
    z1, z2, zr = 1.0, 3.8, 6.5
    xs = (-4.5, -1.5, 1.5, 4.5)
    ys = (-3.5, 3.5)
    with mb.at(0, ly, 0, rot_z=PI):
        for x in xs:
            for y in ys:
                mb.box_base((x, y, 0.05), (0.18, 0.18, 0.04), TUBE)
                mb.tube((x, y, 0.09), (x, y, zr), 0.03, TUBE, segs=6)
        rect = [(-4.5, -3.5), (4.5, -3.5), (4.5, 3.5), (-4.5, 3.5), (-4.5, -3.5)]
        for z in (0.45, z1, z2, zr):
            mb.polyline([(x, y, z) for x, y in rect], 0.028, TUBE, segs=6)
        for x0, x1 in ((-4.5, -1.5), (1.5, 4.5)):
            for y in ys:
                mb.tube((x0, y, 0.45), (x1, y, z1), 0.024, TUBE, segs=4)
                mb.tube((x0, y, z1), (x1, y, z2), 0.024, TUBE, segs=4)
        for x in (-4.5, 4.5):
            mb.tube((x, -3.5, z1), (x, 3.5, z2), 0.024, TUBE, segs=4)
        mb.box_base((0, 0, z1 - 0.08), (9.2, 7.2, 0.08), 'wood_dark')
        mb.box_base((0, 0, z2 - 0.08), (9.2, 7.2, 0.08), 'wood_dark')
        # skirt round the lower level, scrims on the upper level sides and back
        mb.box_base((0, -3.56, 0.05), (9.1, 0.02, z1 - 0.13), 'fabric:#0d0d0f')
        mb.box_base((0, 3.56, 0.05), (9.1, 0.02, z1 - 0.13), 'fabric:#0d0d0f')
        for x in (-4.56, 4.56):
            mb.box_base((x, 0, 0.05), (0.02, 7.1, z1 - 0.13), 'fabric:#0d0d0f')
            mb.box_base((x, 0, z2), (0.02, 7.1, zr - z2 - 0.1), 'fabric:#0d0d0f')
        mb.box_base((0, 3.56, z2), (9.1, 0.02, zr - z2 - 0.1), 'fabric:#0d0d0f')
        # roof with a lit fascia towards the stage
        v = [(-4.9, -3.9, zr + 0.05), (4.9, -3.9, zr + 0.05), (4.9, 3.9, zr + 0.05), (-4.9, 3.9, zr + 0.05), (-4.9, 0, zr + 0.8), (4.9, 0, zr + 0.8)]
        mb.add(v, [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)], 'tarp:#18191c')
        mb.box((0, -3.95, zr - 0.1), (9.8, 0.05, 0.5), 'matte:#111113')
        mb.tube((-4.9, -4.0, zr - 0.33), (4.9, -4.0, zr - 0.33), 0.04, f'neon:{color}:10', segs=6)
        mb.tube((-4.9, 4.0, zr - 0.33), (4.9, 4.0, zr - 0.33), 0.04, f'neon:{color}:10', segs=6)
        # upper level railing at the front
        mb.tube((-4.5, -3.5, z2 + 1.0), (4.5, -3.5, z2 + 1.0), 0.025, TUBE, segs=6)
        mb.tube((-4.5, -3.5, z2 + 0.5), (4.5, -3.5, z2 + 0.5), 0.025, TUBE, segs=6)
        # lower level: sound and light desks facing the stage, racks behind
        for dx, scr in ((-2.0, '#8fd0ff'), (1.8, '#ffb36b')):
            mb.box_base((dx, -2.2, z1), (2.6, 1.0, 0.82), BLACK)
            mb.add([(dx - 1.25, -1.72, z1 + 0.83), (dx + 1.25, -1.72, z1 + 0.83), (dx + 1.25, -2.6, z1 + 0.95), (dx - 1.25, -2.6, z1 + 0.95)], [(0, 1, 2, 3)], 'matte:#202124')
            for k in (-0.8, 0.0, 0.8):
                mb.add([(dx + k - 0.32, -2.66, z1 + 0.97), (dx + k + 0.32, -2.66, z1 + 0.97), (dx + k + 0.32, -2.72, z1 + 1.4), (dx + k - 0.32, -2.72, z1 + 1.4)], [(3, 2, 1, 0)], f'emit:{scr}:5' if night else 'screen_off')
                mb.box((dx + k, -2.76, z1 + 1.18), (0.66, 0.04, 0.47), BLACK)
            mb.box((dx, -1.9, z1 + 0.88), (2.2, 0.3, 0.012), f'emit:{scr}:3' if night else 'matte:#333333')
        for dx in (-3.6, -2.6, 2.8, 3.8):
            mb.box_base((dx, 2.6, z1), (0.6, 0.8, 1.4), BLACK)
            mb.box((dx, 2.19, z1 + 1.1), (0.4, 0.02, 0.03), 'emit:#3dff6a:5' if night else 'plastic:#2a8a2a')
        # upper level: two follow spots on tripods aimed at the stage
        for dx in (-2.4, 2.4):
            for k in range(3):
                a = 2 * PI * k / 3
                mb.tube((dx + 0.5 * math.cos(a), -2.4 + 0.5 * math.sin(a), z2), (dx, -2.4, z2 + 1.1), 0.02, TUBE, segs=4)
            mb.tube((dx, -1.7, z2 + 1.3), (dx, -3.0, z2 + 1.25), 0.2, 'paint:#1b1c1f', segs=12, caps=True)
            mb.tube((dx, -3.0, z2 + 1.25), (dx, -3.04, z2 + 1.25), 0.16, 'emit:#fff4e0:24' if night else 'glass_dark', segs=12, caps=True)
        # stairs at the back, a ladder to the upper level
        stairs(mb, 3.0, 5.4, 0.0, z1, width=1.2)
        for dx in (-3.6, -3.1):
            mb.tube((dx, 3.2, z1), (dx, 3.2, z2 + 1.0), 0.025, TUBE, segs=5)
        for i in range(9):
            mb.tube((-3.6, 3.2, z1 + 0.3 * (i + 1)), (-3.1, 3.2, z1 + 0.3 * (i + 1)), 0.018, TUBE, segs=4)
        # barrier round it, crowd side outwards
        b = [(-6.2, -5.2), (6.2, -5.2), (6.2, 7.6), (-6.2, 7.6)]
        for i in range(4):
            barrier(mb, b[i], b[(i + 1) % 4])
        cable_run(mb, [(0.5, -3.4), (0.5, -9.0)], n=2)
    F.block(ctx, -6.6, ly - 8.0, 6.6, ly + 5.6, cell=3.5)
    # crew and lights
    for fx, fy, z, kind in ((-2.0, -1.2, z1, 'staff'), (1.8, -1.2, z1, 'staff'), (-0.6, -1.3, z1, 'staff'), (-2.4, -1.4, z2, 'staff'), (2.4, -1.4, z2, 'staff'), (5.4, -6.0, 0.0, 'security'), (-5.4, -6.0, 0.0, 'security')):
        F.person(ctx, kind, -fx, ly - fy, z=z, rot=PI if kind != 'security' else 0.0)
    if night:
        ctx.point_light(f'{tag}_foh_work', F.w(0, ly - 1.0, z2 - 0.35), 400, color=(1.0, 0.8, 0.6), radius=0.3, col=LCOL)
        for dx in (-2.4, 2.4):
            src = F.w(-dx, ly + 3.04, z2 + 1.25)
            tgt = F.w(dx * 1.2, 2.0, H + 1.3)
            ctx.spot(f'{tag}_follow{int(dx > 0)}', src, tgt, 250000, color=(1.0, 0.95, 0.88), angle_deg=2.6, blend=0.35, radius=0.05, col=LCOL)


def foh_tent(ctx, mb, F, ly, color, H, tag):
    """A pop-up front-of-house tent with desks (medium stage)."""
    night = ctx.night
    with mb.at(0, ly, 0, rot_z=PI):
        mb.box_base((0, 0, 0.05), (6.0, 5.0, 0.3), 'wood_dark')
        for sx in (-3, 3):
            for sy in (-2.5, 2.5):
                mb.tube((sx, sy, 0.35), (sx, sy, 2.7), 0.035, TUBE, segs=6)
        v = [(-3.1, -2.6, 2.7), (3.1, -2.6, 2.7), (3.1, 2.6, 2.7), (-3.1, 2.6, 2.7), (-1.5, 0, 3.6), (1.5, 0, 3.6)]
        mb.add(v, [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)], 'tarp:#141517')
        for y in (-2.62, 2.62):
            mb.box((0, y, 2.5), (6.2, 0.03, 0.4), 'matte:#111113')
        mb.tube((-3.1, -2.66, 2.32), (3.1, -2.66, 2.32), 0.035, f'neon:{color}:10', segs=6)
        for side in (-3.04, 3.04):
            mb.box_base((side, 0, 0.35), (0.02, 5.0, 2.3), 'fabric:#101113')
        mb.box_base((0, 2.54, 0.35), (6.0, 0.02, 2.3), 'fabric:#101113')
        for dx, scr in ((-1.3, '#8fd0ff'), (1.3, '#9ff0ff')):
            mb.box_base((dx, -1.4, 0.35), (2.2, 0.9, 0.82), BLACK)
            for k in (-0.6, 0.6):
                mb.add([(dx + k - 0.3, -1.85, 1.18), (dx + k + 0.3, -1.85, 1.18), (dx + k + 0.3, -1.9, 1.58), (dx + k - 0.3, -1.9, 1.58)], [(3, 2, 1, 0)], f'emit:{scr}:5' if night else 'screen_off')
        b = [(-4.4, -4.0), (4.4, -4.0), (4.4, 4.0), (-4.4, 4.0)]
        for i in range(4):
            barrier(mb, b[i], b[(i + 1) % 4])
    F.block(ctx, -4.8, ly - 4.4, 4.8, ly + 4.4, cell=3.0)
    for fx in (-1.3, 1.3):
        F.person(ctx, 'staff', -fx, ly + 0.6, z=0.35, rot=PI)
    if night:
        ctx.point_light(f'{tag}_foh_work', F.w(0, ly, 2.4), 300, color=(1.0, 0.8, 0.6), radius=0.3, col=LCOL)


def delay_tower(ctx, mb, F, lx, ly, h=11.0, n=6):
    tower(mb, lx, ly, h, size=0.5, ballast=True)
    mb.truss((lx, ly - 0.3, h - 0.4), (lx, ly - 2.0, h - 0.4), 0.4, TRUSS, chord=0.025, lace=0.014)
    line_array(mb, (lx, ly - 2.2, h - 0.65), n, chain=0.5)
    b = [(lx - 3.6, ly - 3.4), (lx + 3.6, ly - 3.4), (lx + 3.6, ly + 2.4), (lx - 3.6, ly + 2.4)]
    for i in range(4):
        barrier(mb, b[i], b[(i + 1) % 4])
    F.block(ctx, lx - 4.0, ly - 3.8, lx + 4.0, ly + 2.8, cell=3.0)


def camera_platform(ctx, mb, F, lx, ly, night):
    h = 2.4
    with mb.at(lx, ly, 0):
        for sx in (-1.25, 1.25):
            for sy in (-1.25, 1.25):
                mb.tube((sx, sy, 0.05), (sx, sy, h + 1.0), 0.03, TUBE, segs=6)
                mb.box_base((sx, sy, 0.05), (0.18, 0.18, 0.04), TUBE)
        mb.tube((-1.25, -1.25, 0.6), (1.25, 1.25, h - 0.1), 0.024, TUBE, segs=4)
        mb.tube((1.25, -1.25, 0.6), (-1.25, 1.25, h - 0.1), 0.024, TUBE, segs=4)
        mb.box_base((0, 0, h - 0.08), (2.7, 2.7, 0.08), 'wood_dark')
        mb.polyline([(-1.25, -1.25, h + 1.0), (1.25, -1.25, h + 1.0), (1.25, 1.25, h + 1.0), (-1.25, 1.25, h + 1.0)], 0.025, TUBE, segs=5)
        # camera on a tripod, looking at the stage (local +Y of the stage frame)
        for k in range(3):
            a = 2 * PI * k / 3
            mb.tube((0.45 * math.cos(a), 0.45 * math.sin(a), h), (0, 0, h + 1.2), 0.018, BLACK, segs=4)
        mb.box((0, 0.1, h + 1.35), (0.32, 0.6, 0.34), BLACK)
        mb.tube((0, 0.4, h + 1.38), (0, 0.85, h + 1.38), 0.11, BLACK, segs=10, caps=True)
        mb.box((0.25, -0.15, h + 1.45), (0.18, 0.02, 0.12), 'emit:#9fd8ff:3' if night else 'screen_off')
        mb.box((0, 0.2, h + 1.56), (0.05, 0.05, 0.05), 'emit:#ff2020:12' if night else 'plastic:#aa1010')
        b = [(-2.2, -2.2), (2.2, -2.2), (2.2, 2.2), (-2.2, 2.2)]
        for i in range(4):
            barrier(mb, b[i], b[(i + 1) % 4])
        for dx in (-0.25, 0.25):
            mb.tube((dx, -1.3, 0.05), (dx, -1.3, h + 1.0), 0.022, TUBE, segs=4)
        for i in range(int(h / 0.3)):
            mb.tube((-0.25, -1.3, 0.3 * (i + 1)), (0.25, -1.3, 0.3 * (i + 1)), 0.016, TUBE, segs=4)
    F.block(ctx, lx - 2.6, ly - 2.6, lx + 2.6, ly + 2.6, cell=2.6)
    F.person(ctx, 'staff', lx, ly - 0.3, z=h, rot=PI)


# ----------------------------------------------------------------------------------------------------------------------
# backstage compounds
# ----------------------------------------------------------------------------------------------------------------------
def compound(ctx, mb, F, x0, x1, y0, y1, gate, open_front, tag, rng, big=True):
    """A fenced backstage compound behind a stage. `gate` = (xa, xb) on the back fence; `open_front` = (xa, xb) left open
    where the stage meets the compound."""
    night = ctx.night
    fence(mb, (x0, y0), (open_front[0], y0))
    fence(mb, (open_front[1], y0), (x1, y0))
    fence(mb, (x0, y0), (x0, y1))
    fence(mb, (x1, y0), (x1, y1))
    fence(mb, (x0, y1), (gate[0], y1))
    fence(mb, (gate[1], y1), (x1, y1))
    gx = (gate[0] + gate[1]) / 2
    gw = gate[1] - gate[0]
    for s in (-1, 1):
        mb.truss((gx + s * (gw / 2 + 0.2), y1, 0.05), (gx + s * (gw / 2 + 0.2), y1, 4.2), 0.3, TRUSS, chord=0.022, lace=0.013)
        hx = gx + s * gw / 2
        mb.polyline([(hx, y1, 0.1), (hx, y1 - 2.4, 0.1), (hx, y1 - 2.4, 2.0), (hx, y1, 2.0)], 0.025, TUBE, segs=5)
    mb.truss((gx - gw / 2 - 0.35, y1, 4.35), (gx + gw / 2 + 0.35, y1, 4.35), 0.3, TRUSS, chord=0.022, lace=0.013)
    mb.box((gx, y1 + 0.05, 3.55), (4.6, 0.06, 0.9), 'matte:#101012')
    X, Y, _ = F.w(gx, y1 + 0.12)
    ctx.text('BACKSTAGE', (X, Y, 3.25), 0.62, 'emit:#f2f2f2:6' if night else 'paint:#f2f2f2', rot_z=F.yaw + PI, extrude=0.02, col=COL, font_name='condensed')
    F.person(ctx, 'security', gx - gw / 2 - 1.0, y1 + 1.2, rot=PI)
    F.person(ctx, 'security', gx + gw / 2 + 1.0, y1 + 1.2, rot=PI)
    F.block(ctx, x0 - 0.5, y0 - 0.5, x1 + 0.5, y1 + 0.5, cell=5.0)


def backstage_big(ctx, mb, F, tag, x0, x1, y0, y1, rng, H, open_half):
    night = ctx.night
    compound(ctx, mb, F, x0, x1, y0, y1, gate=(8.0, 16.0), open_front=(-open_half, open_half), tag=tag, rng=rng)
    # artist cabins along the left fence, doors facing in
    for i, y in enumerate((y0 + 6.5, y0 + 14.0, y0 + 21.5, y0 + 29.0)):
        cabin(mb, x0 + 3.0, y, PI / 2, night)
        F.person(ctx, 'stand', x0 + 5.6, y + rng.uniform(-1.5, 1.5), rot=rng.uniform(-1, 1))
    # containers along the right fence
    for i, (y, L, c) in enumerate(((y0 + 5.0, 6.06, '#2c5d8a'), (y0 + 12.5, 6.06, '#b5422f'), (y0 + 25.0, 12.19, '#4a4f57'))):
        container(mb, x1 - 2.6, y, PI / 2, F.yaw + PI / 2, c, L=L, night=night)
    # production gazebo, trucks, buses, generators
    gazebo(mb, 9.0, y0 + 7.5, 0.0, night)
    F.person(ctx, 'staff', 9.0, y0 + 8.4, rot=0.0)
    F.person(ctx, 'staff', 8.2, y0 + 7.0, rot=0.6)
    truck(mb, x0 + 16.0, y0 + 25.0, PI / 2, night)
    truck(mb, x0 + 25.0, y0 + 26.0, PI / 2, night, trailer='paint:#e9e9e6')
    tour_bus(mb, x1 - 21.0, y0 + 24.0, -PI / 2, night)
    tour_bus(mb, x1 - 13.5, y0 + 24.5, -PI / 2, night, color='paint:#e8e6df')
    generator(mb, x0 + 10.0, y1 - 3.0, 0.0, night)
    generator(mb, x0 + 18.0, y1 - 3.0, 0.0, night)
    mb.box_base((x0 + 4.0, y1 - 3.0, 0.05), (2.6, 1.6, 1.4), 'paint:#3f6a3a')
    cable_run(mb, [(x0 + 10.0, y1 - 4.3), (x0 + 10.0, y0 + 2.5), (-8.0, y0 + 1.0), (-8.0, y0 - 2.6)], n=3)
    cable_run(mb, [(x0 + 18.0, y1 - 4.3), (-6.0, y0 + 4.0), (-6.0, y0 - 2.6)], n=2)
    flight_cases(mb, rng, -12.0, -1.0, y0 + 1.5, y0 + 8.0, 22)
    flight_cases(mb, rng, 11.0, 15.0, y0 - 1.5, y0 + 2.5, 8)
    light_tower(ctx, mb, F, -2.0, y0 + 18.0, PI, f'{tag}_lt1')
    light_tower(ctx, mb, F, x1 - 8.0, y1 - 4.0, 0.3, f'{tag}_lt2')
    for p in ((-4.0, y0 + 3.0, 0.3), (-9.5, y0 + 6.0, -1.2), (2.5, y0 + 10.0, 2.0), (12.0, y0 + 14.0, 1.0), (x0 + 21.0, y0 + 14.5, 0.0), (x1 - 17.0, y0 + 33.0, 2.8)):
        F.person(ctx, 'staff', p[0], p[1], rot=p[2])
    for p in ((x0 + 5.8, y0 + 18.0, 1.5), (x0 + 6.3, y0 + 18.8, -1.8), (x1 - 20.0, y0 + 35.0, 0.2)):
        F.person(ctx, 'stand', p[0], p[1], rot=p[2])


def backstage_small(ctx, mb, F, tag, x0, x1, y0, y1, rng):
    night = ctx.night
    compound(ctx, mb, F, x0, x1, y0, y1, gate=(4.0, 10.0), open_front=(-11.0, 11.0), tag=tag, rng=rng)
    cabin(mb, x0 + 3.0, y0 + 6.0, PI / 2, night)
    cabin(mb, x0 + 3.0, y0 + 13.5, PI / 2, night)
    container(mb, x1 - 2.6, y0 + 5.0, PI / 2, F.yaw + PI / 2, '#3c6e4f', night=night)
    container(mb, x1 - 2.6, y0 + 12.5, PI / 2, F.yaw + PI / 2, '#d9a33b', night=night)
    van(mb, -6.5, y0 + 12.0, PI / 2, night)
    generator(mb, 0.0, y1 - 2.6, 0.0, night)
    cable_run(mb, [(-3.2, y1 - 3.9), (-3.2, y0 + 1.0), (-5.0, y0 - 2.6)], n=2)
    flight_cases(mb, rng, -10.0, -5.0, y0 + 1.0, y0 + 6.0, 12)
    gazebo(mb, 10.5, y0 + 6.0, 0.0, night)
    light_tower(ctx, mb, F, x1 - 6.0, y1 - 3.0, 0.4, f'{tag}_lt1')
    for p in ((-7.0, y0 + 3.0, 0.4), (10.5, y0 + 6.8, 0.0), (x0 + 5.6, y0 + 9.0, 1.2), (1.0, y0 + 3.5, -2.0)):
        F.person(ctx, 'staff', p[0], p[1], rot=p[2])


# ----------------------------------------------------------------------------------------------------------------------
# a classic stage (Scena 1, Scena 2): deck, roof on truss towers, PA wings, LED wall, lighting rig
# ----------------------------------------------------------------------------------------------------------------------
def classic_stage(ctx, key, cfg):
    p = ctx.point(key)
    X, Y = ctx.world(p)
    yaw = ctx.yaw(p)
    F = Frame(X, Y, yaw)
    tag = cfg['tag']
    night = ctx.night
    rng = ctx.rng(f'stages_main:{tag}')
    c1, c2 = cfg['colors']
    W, D, H, wing = cfg['W'], cfg['D'], cfg['H'], cfg['wing']
    y_front, y_back = -2.0, -2.0 + D
    tx = W + 1.3
    rz = cfg['roof_z']
    wx = cfg['wing_x']

    st = F.builder(f'{tag}_structure')
    se = F.builder(f'{tag}_set')
    pa = F.builder(f'{tag}_pa')
    fx = F.builder(f'{tag}_fixtures')
    fo = F.builder(f'{tag}_front')
    bk = F.builder(f'{tag}_backstage')
    eb = F.builder(f'{tag}_beams')

    # ---- decks
    deck(se, -W, W, y_front, y_back, H, edge=f'emit:{c1}:6')
    for s in (-1, 1):
        a, b = sorted((s * W, s * (W + wing)))
        deck(se, a, b, y_front, y_front + cfg['wing_depth'], H)
    stairs(se, -W + 6.0, y_back + 3.6, 0.0, H)
    stairs(se, W - 6.0, y_back + 3.6, 0.0, H)
    ramp(se, 5.0, y_back + H * 6.0, 0.0, H, H * 6.0)

    # ---- towers and roof grid
    tys = cfg['tower_y']
    for s in (-1, 1):
        for ty in tys:
            tower(st, s * tx, ty, rz + 0.6, out=1.0)
    for ty in tys:
        st.truss((-tx, ty, rz), (tx, ty, rz), 0.6, TRUSS, chord=0.03, lace=0.016)
    for lx in (-tx, -W / 2.6, W / 2.6, tx):
        st.truss((lx, tys[0], rz), (lx, tys[-1], rz), 0.6, TRUSS, chord=0.03, lace=0.016)
    # roof membrane (gable along the depth) and the black back wall
    ridge = rz + cfg['ridge']
    ym = (tys[0] + tys[-1]) / 2
    e = tx + 0.8
    v = [(-e, tys[0] - 0.3, rz + 0.32), (e, tys[0] - 0.3, rz + 0.32), (e, ym, ridge), (-e, ym, ridge), (-e, tys[-1] + 0.6, rz + 0.32), (e, tys[-1] + 0.6, rz + 0.32)]
    st.add(v, [(0, 1, 2, 3), (3, 2, 5, 4), (0, 3, 4), (1, 5, 2)], 'tarp:#1b1c20')
    st.box((0, y_back + 0.25, (H + rz) / 2), (2 * tx, 0.06, rz - H), 'fabric:#0a0a0b')
    # side scrims at the back half of the stage
    for s in (-1, 1):
        st.box((s * (tx + 0.35), (tys[-2] + tys[-1]) / 2 + 0.5, (H + rz) / 2), (0.05, (tys[-1] - tys[-2]) - 0.6, rz - H - 0.6), 'fabric:#0a0a0b')

    # ---- PA wings: wing towers, wing truss, main hangs, out-fills, side screens
    for s in (-1, 1):
        for wy in (tys[0], tys[0] + cfg['wing_depth'] - 1.6):
            tower(st, s * wx, wy, cfg['wing_z'] + 0.6)
        for wy in (tys[0], tys[0] + cfg['wing_depth'] - 1.6):
            st.truss((s * tx, wy, cfg['wing_z']), (s * wx, wy, cfg['wing_z']), 0.6, TRUSS, chord=0.03, lace=0.016)
        st.truss((s * wx, tys[0], cfg['wing_z']), (s * wx, tys[0] + cfg['wing_depth'] - 1.6, cfg['wing_z']), 0.6, TRUSS, chord=0.03, lace=0.016)
        line_array(pa, (s * (tx + 1.9), tys[0] - 0.9, cfg['wing_z'] - 0.9), cfg['la_n'], chain=0.6)
        if cfg.get('outfill'):
            line_array(pa, (s * (wx + 1.3), tys[0] - 0.4, cfg['wing_z'] - 0.9), cfg['outfill'], rot=s * 0.45, chain=0.6)
        if cfg.get('side_screen'):
            sw, z0, z1 = cfg['side_screen']
            cxs = s * (tx + 1.9 + 0.8 + sw / 2 + 0.3)
            screen(se, cxs - sw / 2, cxs + sw / 2, tys[0] - 0.6, z0, z1, f'led:{c1}:{c2}:8')
            for xx in (cxs - sw / 2 + 0.6, cxs + sw / 2 - 0.6):
                st.tube((xx, tys[0] - 0.4, z1 + 0.24), (xx, tys[0] - 0.4, cfg['wing_z'] - 0.3), 0.016, TUBE, segs=4)
        # wing crew position: monitor desk
        mx = s * (W + wing * 0.55)
        se.box_base((mx, y_front + cfg['wing_depth'] - 3.0, H), (1.8, 0.9, 0.85), BLACK)
        se.add([(mx - 0.85, y_front + cfg['wing_depth'] - 3.4, H + 0.86), (mx + 0.85, y_front + cfg['wing_depth'] - 3.4, H + 0.86), (mx + 0.85, y_front + cfg['wing_depth'] - 3.42, H + 1.25), (mx - 0.85, y_front + cfg['wing_depth'] - 3.42, H + 1.25)], [(3, 2, 1, 0)], 'emit:#8fd0ff:4' if night else 'screen_off')
        F.person(ctx, 'staff', mx, y_front + cfg['wing_depth'] - 2.1, z=H, rot=PI + s * 0.4)

    # subs along the front, front fills on top
    n_sub = cfg['subs']
    span = W - 1.0
    for i in range(n_sub):
        x = -span + (2 * span) * (i + 0.5) / n_sub
        if abs(x) < 1.4:
            continue
        sub(pa, x, y_front - 0.6, 0.05)
        sub(pa, x, y_front - 0.6, 0.68)
        if i % 4 == 1:
            pa.box_base((x, y_front - 0.7, 1.31), (0.55, 0.4, 0.32), BLACK)
            pa.box_base((x, y_front - 0.905, 1.34), (0.48, 0.02, 0.26), GRILLE)

    # ---- LED wall and its frame truss
    lw, lz0, lz1, ly_led = cfg['led']
    screen(se, -lw, lw, ly_led, lz0, lz1, f'led:{c1}:{c2}:9')
    st.truss((-lw - 0.6, ly_led + 0.6, lz1 + 0.6), (lw + 0.6, ly_led + 0.6, lz1 + 0.6), 0.5, TRUSS, chord=0.025, lace=0.014)
    for lx in (-lw * 0.66, 0.0, lw * 0.66):
        hoist(st, lx, ly_led + 0.6, lz1 + 0.85, rz - 0.3)

    # ---- set: DJ riser, drums, keys, amps, wedges, mics
    dj_riser(se, 0.0, cfg['riser_y'], H, c1, c2, night)
    if cfg.get('band', True):
        drum_kit(se, -W * 0.42, cfg['riser_y'] + 1.5, H)
        keys(se, W * 0.42, cfg['riser_y'] + 1.0, H, night)
        amp_stack(se, -W * 0.62, cfg['riser_y'] + 2.5, H)
        amp_stack(se, W * 0.6, cfg['riser_y'] + 2.5, H)
    for x in (-W * 0.55, -W * 0.3, -3.0, 3.0, W * 0.3, W * 0.55):
        wedge(se, x, y_front + 0.6, H)
    for x in (-W * 0.3, 0.0, W * 0.3):
        mic_stand(se, x, y_front + 1.6, H)
    cable_run(se, [(-W * 0.3, y_front + 1.6), (-W * 0.25, cfg['riser_y'] - 1.0), (-2.0, cfg['riser_y'] - 1.8)], n=1, z=H + 0.03)
    cable_run(se, [(W * 0.3, y_front + 1.6), (W * 0.2, cfg['riser_y'] - 1.5)], n=1, z=H + 0.03)

    # ---- lighting trusses with moving heads, blinders, strobes
    heads = []
    for t, (ly, z, half, n) in enumerate(cfg['trusses']):
        st.truss((-half, ly, z), (half, ly, z), 0.5, TRUSS, chord=0.025, lace=0.014)
        for lx in (-half * 0.8, 0.0, half * 0.8):
            hoist(st, lx, ly, z + 0.25, rz - 0.3)
        for i in range(n):
            lx = -half + 0.8 + (2 * half - 1.6) * i / max(1, n - 1)
            heads.append((t, lx, ly, z - 0.25))
        if t == 0:
            for i in range(cfg['blinders']):
                lx = -half + 2.0 + (2 * half - 4.0) * (i + 0.5) / cfg['blinders']
                blinder(fx, lx, ly - 0.45, z, 'emit:#ffcf8a:10' if night else 'glass_dark')
        if t == 1:
            for i in range(cfg['strobes']):
                lx = -half + 2.0 + (2 * half - 4.0) * (i + 0.5) / cfg['strobes']
                strobe(fx, lx, ly - 0.4, z + 0.15, 'emit:#f4f8ff:12' if night else 'glass')
    palette = [c1, c2, WHITE]
    spot_i = 0
    for k, (t, lx, ly, z) in enumerate(heads):
        col = palette[(k + t) % 3]
        if t <= 1 and (k % 3 != 2):
            # crowd beam: forwards and down, fanned
            tgt = (lx * 1.6 + rng.uniform(-8, 8), -cfg['crowd_reach'] * rng.uniform(0.35, 1.0), 0.0)
            aim = (tgt[0] - lx, tgt[1] - ly, tgt[2] - z)
            lamp = spot_i < cfg['crowd_spots']
            if lamp:
                spot_i += 1
            beam(ctx, F, eb, f'{tag}_crowd{k}', (lx, ly, z - 0.5), aim, col, cfg['crowd_power'], angle=7.0, length=math.sqrt(sum(a * a for a in aim)) * 0.95, lamp=lamp, cone=night)
        else:
            aim = (rng.uniform(-0.4, 0.4), rng.uniform(-0.8, 0.1), -1.0)
        moving_head(fx, (lx, ly, z), aim, f'emit:{col}:20' if night else 'glass_dark', hang=True)
    # sky beams: fixtures standing on top of the wing trusses and the front truss ends
    sky = []
    for s in (-1, 1):
        for i in range(cfg['sky_per_side']):
            lx = s * (W * 0.82 + (wx - W * 0.82) * i / max(1, cfg['sky_per_side'] - 1))
            sky.append((lx, tys[0] - 0.05, cfg['wing_z'] + 0.3 if abs(lx) > tx + 0.5 else rz + 0.3))
    for k, (lx, ly, z) in enumerate(sky):
        col = palette[k % 3]
        side = 1 if lx > 0 else -1
        aim = (side * rng.uniform(0.05, 0.6), -rng.uniform(0.25, 0.9), 1.0)
        moving_head(fx, (lx, ly, z), aim, f'emit:{col}:22' if night else 'glass_dark', hang=False)
        beam(ctx, F, eb, f'{tag}_sky{k}', (lx, ly, z + 0.5), aim, col, cfg['sky_power'], angle=4.0, length=cfg['sky_len'], lamp=True)
    # floor fixtures on the deck lip, beams up through the front
    nf = cfg['floor_heads']
    for i in range(nf):
        lx = -W + 2.5 + (2 * W - 5.0) * i / max(1, nf - 1)
        col = palette[i % 2]
        aim = (lx * 0.012 + rng.uniform(-0.25, 0.25), -0.35 - rng.uniform(0, 0.3), 1.0)
        moving_head(se, (lx, y_front + 0.5, H), aim, f'emit:{col}:22' if night else 'glass_dark', hang=False)
        beam(ctx, F, eb, f'{tag}_floor{i}', (lx, y_front + 0.5, H + 0.5), aim, col, 0, angle=3.5, length=cfg['sky_len'] * 0.8, lamp=False)
    # lasers from the front truss centre
    if night:
        src = (0.0, tys[0] - 0.6, cfg['trusses'][0][1] - 0.6)
        fx.box(src, (0.5, 0.4, 0.3), BLACK)
        for i in range(cfg['lasers']):
            a = -0.75 + 1.5 * i / max(1, cfg['lasers'] - 1)
            L = 110.0
            end = (src[0] + math.sin(a) * L, src[1] - math.cos(a) * L, src[2] + rng.uniform(-6.0, 2.0))
            laser(eb, (src[0], src[1] - 0.25, src[2]), end, cfg['laser_color'])
    # washes on the performers
    if night:
        for i, lx in enumerate((-W * 0.35, W * 0.35)):
            src = F.w(lx, cfg['trusses'][1][0], cfg['trusses'][1][1] - 0.6)
            ctx.spot(f'{tag}_wash{i}', src, F.w(lx * 0.4, y_front + 2.5, H), cfg['wash_power'], color=hex_rgb(c1 if i else c2), angle_deg=32, blend=0.5, radius=0.2, col=LCOL)
        ctx.spot(f'{tag}_wash_dj', F.w(0, cfg['trusses'][-1][0], cfg['trusses'][-1][1] - 0.6), F.w(0, cfg['riser_y'], H + 1.0), cfg['wash_power'] * 0.6, color=(1.0, 0.9, 0.95), angle_deg=22, blend=0.5, radius=0.2, col=LCOL)

    # ---- name in lit letters above the roof front
    sx = cfg['sign_half']
    st.truss((-sx, tys[0] - 0.55, rz + 0.62), (sx, tys[0] - 0.55, rz + 0.62), 0.3, TRUSS, chord=0.02, lace=0.012)
    for lx in (-sx, -sx / 2, 0, sx / 2, sx):
        st.tube((lx, tys[0] - 0.55, rz + 0.3), (lx, tys[0] - 0.55, rz + 0.5), 0.03, TUBE, segs=4)
    Xs, Ys, _ = F.w(0, tys[0] - 0.85)
    sign(ctx, p['name'], (Xs, Ys, rz + 0.95), cfg['sign_size'], f'neon:{c1}:12' if night else f'paint:{c1}', yaw, max_w=2 * sx + 1.0, extrude=0.18)

    # ---- barrier and pit
    bx = W + wing + 1.5
    yb = y_front - 5.0
    barrier(fo, (-bx, yb), (bx, yb))
    barrier(fo, (-bx, y_front), (-bx, yb))
    barrier(fo, (bx, yb), (bx, y_front))
    F.block(ctx, -bx - 0.6, y_front - 5.9, bx + 0.6, y_back + 1.0, cell=4.0)
    for s in (-1, 1):
        F.block(ctx, s * tx - 3.2, tys[0] - 1.0, s * tx + 3.2, tys[-1] + 1.0, cell=3.0)
        F.block(ctx, min(s * wx, s * (wx + 2.2)) - 1.4, tys[0] - 1.2, max(s * wx, s * (wx + 2.2)) + 1.4, tys[0] + cfg['wing_depth'], cell=3.0)
    F.block(ctx, 2.6, y_back, 7.4, y_back + H * 6.0 + 0.5, cell=2.5)
    nsec = int((2 * bx) / cfg['sec_step'])
    for i in range(nsec):
        lx = -bx + 1.5 + (2 * bx - 3.0) * i / max(1, nsec - 1)
        F.person(ctx, 'security', lx + rng.uniform(-0.4, 0.4), yb + 1.3, rot=rng.uniform(-0.3, 0.3))
    for s in (-1, 1):
        F.person(ctx, 'staff', s * (W - 1.0), y_front - 1.6, rot=PI + s * 0.5)

    # ---- performers
    for (lx, ly, z) in cfg['performers']:
        F.person(ctx, 'performer', lx, ly, z=H + z, rot=rng.uniform(-0.25, 0.25))

    # ---- front of house, delay towers, camera platforms
    if cfg['foh'] == 'tower':
        foh_tower(ctx, fo, F, y_front - cfg['foh_dist'], c1, H, tag)
    else:
        foh_tent(ctx, fo, F, y_front - cfg['foh_dist'], c1, H, tag)
    for (lx, ly) in cfg.get('delays', ()):
        delay_tower(ctx, fo, F, lx, ly)
    for (lx, ly) in cfg.get('cams', ()):
        camera_platform(ctx, fo, F, lx, ly, night)

    # ---- backstage
    bx0, bx1, by0, by1 = cfg['back']
    if cfg['backstage'] == 'big':
        backstage_big(ctx, bk, F, tag, bx0, bx1, by0, by1, rng, H, cfg['open_half'])
    else:
        backstage_small(ctx, bk, F, tag, bx0, bx1, by0, by1, rng)

    for mb in (st, se, pa, fx, fo, bk):
        _build(mb, ctx)
    _build(eb, ctx, 'camera_only')

    # ---- the crowd, after every structure is blocked
    cx, cy, _ = F.w(0.0, y_front - 7.0)
    n = ctx.crowd_area(cx, cy, yaw + PI, cfg['crowd_w'], cfg['crowd_d'], cfg['crowd_n'], seed=f'stages_main:{tag}:crowd',
                       mix={'cheer': 0.6, 'dance': 0.25, 'stand': 0.15})
    print(f'[stages_main] {tag}: crowd {n} of {cfg["crowd_n"]}')
    return F


S1 = dict(
    tag='S1', colors=(PINK, CYAN), W=22.0, D=22.0, H=2.2, wing=9.0, wing_depth=12.0, roof_z=24.0, ridge=2.6,
    tower_y=(-1.2, 9.6, 20.4), wing_x=32.6, wing_z=21.4, la_n=14, outfill=9, side_screen=(5.4, 5.2, 15.4), subs=34,
    led=(17.0, 3.6, 16.6, 16.4), riser_y=9.0,
    trusses=[(0.6, 19.6, 21.0, 12), (5.2, 18.6, 21.0, 12), (10.0, 18.9, 19.0, 10), (13.8, 19.6, 18.0, 10)],
    blinders=8, strobes=6, crowd_reach=75.0, crowd_spots=16, crowd_power=150000, sky_per_side=7, sky_power=200000,
    sky_len=75.0, floor_heads=10, lasers=14, laser_color=GREEN, wash_power=40000,
    sign_half=18.0, sign_size=3.0,
    performers=[(0.0, 9.3, 1.0), (-6.0, 1.6, 0.0), (6.5, 2.2, 0.0), (-9.2, 10.5, 0.5), (9.2, 10.0, 0.0)],
    foh='tower', foh_dist=45.0, delays=[(-24.0, -76.0), (24.0, -76.0)], cams=[(14.0, -30.0)], sec_step=4.0,
    backstage='big', back=(-40.0, 40.0, 23.5, 70.0), open_half=18.0,
    crowd_w=85.0, crowd_d=86.0, crowd_n=6000,
)

S2 = dict(
    tag='S2', colors=(CYAN, '#1b6dff'), W=16.0, D=14.0, H=1.8, wing=5.0, wing_depth=8.0, roof_z=14.0, ridge=1.6,
    tower_y=(-1.2, 5.6, 12.4), wing_x=21.6, wing_z=13.4, la_n=10, outfill=0, side_screen=None, subs=22,
    led=(10.0, 2.7, 9.7, 9.6), riser_y=5.4, band=False,
    trusses=[(0.8, 11.6, 15.0, 10), (4.4, 11.2, 15.0, 10)],
    blinders=6, strobes=4, crowd_reach=50.0, crowd_spots=8, crowd_power=90000, sky_per_side=3, sky_power=150000,
    sky_len=55.0, floor_heads=6, lasers=8, laser_color=CYAN, wash_power=22000,
    sign_half=11.0, sign_size=2.1,
    performers=[(0.0, 5.7, 1.0), (-4.0, 1.6, 0.0), (5.0, 2.0, 0.0)],
    foh='tent', foh_dist=30.0, delays=[], cams=[], sec_step=4.0,
    backstage='small', back=(-21.0, 21.0, 15.0, 34.0),
    crowd_w=50.0, crowd_d=55.0, crowd_n=2500,
)


# ----------------------------------------------------------------------------------------------------------------------
# Scena 3: Nibiru Arena, a portal of elliptic arch trusses, the planet above the LED wall
# ----------------------------------------------------------------------------------------------------------------------
def _ell(a, b, t):
    return a * math.cos(t), b * math.sin(t)


def _ell_n(a, b, t):
    nx, nz = math.cos(t) / a, math.sin(t) / b
    ln = math.hypot(nx, nz)
    return nx / ln, nz / ln


def nibiru_stage(ctx):
    p = ctx.point('Scenă 3')
    X, Y = ctx.world(p)
    yaw = ctx.yaw(p)
    F = Frame(X, Y, yaw)
    tag = 'S3'
    night = ctx.night
    rng = ctx.rng('stages_main:S3')
    W, D, H = 25.0, 20.0, 2.2
    y_front, y_back = -2.0, 18.0
    A, B = 30.0, 29.0
    arch_y = (-1.6, 5.0, 11.6, 18.4)
    NSEG = 26

    st = F.builder('S3_structure')
    se = F.builder('S3_set')
    pa = F.builder('S3_pa')
    fx = F.builder('S3_fixtures')
    fo = F.builder('S3_front')
    bk = F.builder('S3_backstage')
    eb = F.builder('S3_beams')
    ne = F.builder('S3_neon')

    # ---- decks
    deck(se, -W, W, y_front, y_back, H, edge=f'emit:{AMBER}:6')
    for s in (-1, 1):
        a, b = sorted((s * W, s * (W + 4.6)))
        deck(se, a, b, y_front, 9.0, H)
    stairs(se, -W + 6.0, y_back + 3.6, 0.0, H)
    stairs(se, W - 6.0, y_back + 3.6, 0.0, H)
    ramp(se, 5.0, y_back + H * 6.0, 0.0, H, H * 6.0)

    # ---- the arches
    ts = [PI * i / NSEG for i in range(NSEG + 1)]
    for k, ay in enumerate(arch_y):
        pts = [(x, ay, z) for x, z in (_ell(A, B, t) for t in ts)]
        pts[0] = (A, ay, 0.4)
        pts[-1] = (-A, ay, 0.4)
        for a_, b_ in zip(pts[:-1], pts[1:]):
            st.truss(a_, b_, 0.7, TRUSS, chord=0.032, lace=0.017, bay=0.9)
        for s in (-1, 1):
            st.box_base((s * A, ay, 0.05), (2.4, 2.4, 0.35), 'concrete')
            st.box_base((s * A, ay, 0.4), (1.2, 1.2, 0.08), TUBE)
    # purlins between the arches every few segments
    for i in (2, 5, 8, 11, 13, 15, 18, 21, 24):
        x, z = _ell(A, B, ts[i])
        nx, nz = _ell_n(A, B, ts[i])
        st.truss((x + nx * 0.2, arch_y[0], z + nz * 0.2), (x + nx * 0.2, arch_y[-1], z + nz * 0.2), 0.4, TRUSS, chord=0.024, lace=0.013)
    # the curved roof skin from the second arch back, offset above the trusses
    skin = []
    for t in ts:
        x, z = _ell(A + 0.6, B + 0.6, t)
        skin.append((x, z))
    y0, y1 = arch_y[1] - 0.4, arch_y[-1] + 0.6
    for i in range(1, NSEG - 1):
        (x0, z0), (x1, z1) = skin[i], skin[i + 1]
        st.quad((x0, y0, z0), (x1, y0, z1), (x1, y1, z1), (x0, y1, z0), 'tarp:#120e17')
    # the first bay (between arch 1 and 2) stays open so the portal reads from the front; a black back wall closes the arch
    wall = [(x, y_back + 0.1, max(0.05, z)) for x, z in (_ell(A - 0.6, B - 0.6, t) for t in ts)]
    st.poly(list(reversed(wall)), 'fabric:#09080b')

    # LED strips outlining the arches (amber outer portal, violet inner rings)
    for k, ay in enumerate(arch_y):
        col = AMBER if k % 2 == 0 else VIOLET
        for off in ((-0.45, -0.4), (0.45, -0.4)) if k == 0 else ((-0.45, -0.4),):
            r_off, y_off = off
            path = []
            for t in [PI * i / 60 for i in range(61)]:
                x, z = _ell(A, B, t)
                nx, nz = _ell_n(A, B, t)
                path.append((x + nx * r_off, ay + y_off, max(0.5, z + nz * r_off)))
            ne.polyline(path, 0.06 if k == 0 else 0.045, f'neon:{col}:{14 if k == 0 else 11}', segs=6)

    # ---- the planet Nibiru and its rings above the LED wall
    pc = (0.0, 12.8, 20.6)
    se.sphere(pc, 5.0, 'stages_main.planet', segs=48, rings=28)
    for R, r, col, tilt, spin in ((7.4, 0.11, VIOLET, 0.34, 0.22), (8.5, 0.06, AMBER, 0.38, 0.18)):
        M = Matrix.Translation(pc) @ Matrix.Rotation(spin, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X')
        with ne.at(matrix=M):
            ne.torus((0, 0, 0), R, r, f'neon:{col}:13', segs=72, rsegs=8)
    st.tube((0.0, pc[1], pc[2] + 4.9), (0.0, pc[1], B - 0.4), 0.02, TUBE, segs=4)
    for s in (-1, 1):
        x, z = _ell(A, B, PI * (13 - s * 2) / 26)
        st.tube((s * 2.6, pc[1], pc[2] + 4.2), (x, pc[1], z - 0.3), 0.02, TUBE, segs=4)

    # ---- LED wall, side screens
    screen(se, -15.0, 15.0, 15.4, 3.6, 14.4, f'led:{AMBER}:{VIOLET}:9')
    for s in (-1, 1):
        cx = s * 20.0
        with se.at(cx, 9.0, 0, rot_z=-s * 0.3):
            screen(se, -2.4, 2.4, 0.0, 4.0, 12.0, f'led:{VIOLET}:{AMBER}:8')
            se.box_base((0, 0.2, 0.05), (1.4, 1.0, 3.9), BLACK)

    # ---- PA hung from the front arch, subs, front fills
    for s in (-1, 1):
        lx = s * 24.2
        z_top = _ell(A, B, math.acos(lx / A))[1] - 0.8
        line_array(pa, (lx, arch_y[0] - 0.6, z_top), 14, chain=0.6)
        line_array(pa, (s * 27.2, arch_y[0] - 0.4, _ell(A, B, math.acos(s * 27.2 / A))[1] - 1.0), 7, rot=s * 0.45, chain=0.4)
    for i in range(30):
        x = -W + 1.0 + (2 * W - 2.0) * (i + 0.5) / 30
        if abs(x) < 1.4:
            continue
        sub(pa, x, y_front - 0.6, 0.05)
        sub(pa, x, y_front - 0.6, 0.68)
        if i % 4 == 1:
            pa.box_base((x, y_front - 0.7, 1.31), (0.55, 0.4, 0.32), BLACK)

    # ---- set
    dj_riser(se, 0.0, 8.0, H, AMBER, VIOLET, night)
    drum_kit(se, -11.0, 10.0, H)
    keys(se, 11.0, 9.5, H, night)
    amp_stack(se, -15.5, 11.5, H)
    for x in (-13.0, -7.0, -3.0, 3.0, 7.0, 13.0):
        wedge(se, x, y_front + 0.6, H)
    for x in (-7.0, 0.0, 7.0):
        mic_stand(se, x, y_front + 1.6, H)

    # ---- lighting: two hung trusses under the arches, ladders, fixtures along the portal
    palette = [AMBER, VIOLET, WHITE]
    heads = []
    for t, (ly, z, half, n) in enumerate(((arch_y[0] + 0.4, 17.6, 19.0, 12), (arch_y[1] - 0.2, 19.4, 19.0, 12))):
        st.truss((-half, ly, z), (half, ly, z), 0.5, TRUSS, chord=0.025, lace=0.014)
        for lx in (-half * 0.85, -half * 0.3, half * 0.3, half * 0.85):
            zt = _ell(A, B, math.acos(lx / A))[1] - 0.4
            hoist(st, lx, ly, z + 0.25, zt)
        for i in range(n):
            lx = -half + 0.8 + (2 * half - 1.6) * i / (n - 1)
            heads.append((t, lx, ly, z - 0.25))
        if t == 0:
            for i in range(8):
                lx = -half + 2.0 + (2 * half - 4.0) * (i + 0.5) / 8
                blinder(fx, lx, ly - 0.45, z, 'emit:#ffcf8a:10' if night else 'glass_dark')
        else:
            for i in range(6):
                lx = -half + 2.0 + (2 * half - 4.0) * (i + 0.5) / 6
                strobe(fx, lx, ly - 0.4, z + 0.15, 'emit:#f4f8ff:12' if night else 'glass')
    spot_i = 0
    for k, (t, lx, ly, z) in enumerate(heads):
        col = palette[(k + t) % 3]
        if k % 3 != 2:
            tgt = (lx * 1.7 + rng.uniform(-8, 8), -70.0 * rng.uniform(0.35, 1.0), 0.0)
            aim = (tgt[0] - lx, tgt[1] - ly, tgt[2] - z)
            lamp = spot_i < 14
            spot_i += lamp
            beam(ctx, F, eb, f'S3_crowd{k}', (lx, ly, z - 0.5), aim, col, 150000, angle=7.0, length=math.sqrt(sum(a * a for a in aim)) * 0.95, lamp=lamp, cone=night)
        else:
            aim = (rng.uniform(-0.4, 0.4), rng.uniform(-0.8, 0.1), -1.0)
        moving_head(fx, (lx, ly, z), aim, f'emit:{col}:20' if night else 'glass_dark', hang=True)
    # ladders at the sides with heads
    for s in (-1, 1):
        lx = s * 23.0
        st.truss((lx, 6.5, H + 0.1), (lx, 6.5, 14.0), 0.4, TRUSS, chord=0.024, lace=0.013)
        for j in range(4):
            z = H + 2.5 + j * 2.8
            moving_head(fx, (lx - s * 0.3, 6.5, z), (-s * 1.0, -0.6, 0.1), f'emit:{palette[j % 2]}:18' if night else 'glass_dark', hang=False)
    # portal fixtures standing on the front arch, beams out and up
    n_portal = 11
    for i in range(n_portal):
        t = PI * (0.08 + 0.84 * i / (n_portal - 1))
        x, z = _ell(A, B, t)
        nx, nz = _ell_n(A, B, t)
        base = (x + nx * 0.4, arch_y[0] - 0.1, z + nz * 0.4)
        aim = (nx * 0.9 + rng.uniform(-0.15, 0.15), -0.7 - rng.uniform(0, 0.4), nz * 0.9 + 0.35)
        col = palette[i % 2] if i != n_portal // 2 else WHITE
        fx.box((base[0], base[1], base[2]), (0.5, 0.4, 0.2), BLACK)
        moving_head(fx, (base[0], base[1], base[2] + 0.1), aim, f'emit:{col}:22' if night else 'glass_dark', hang=False)
        beam(ctx, F, eb, f'S3_sky{i}', (base[0], base[1], base[2] + 0.6), aim, col, 200000, angle=4.0, length=80.0, lamp=True)
    for i in range(10):
        lx = -W + 2.5 + (2 * W - 5.0) * i / 9
        col = palette[i % 2]
        aim = (lx * 0.012 + rng.uniform(-0.25, 0.25), -0.35 - rng.uniform(0, 0.3), 1.0)
        moving_head(se, (lx, y_front + 0.5, H), aim, f'emit:{col}:22' if night else 'glass_dark', hang=False)
        beam(ctx, F, eb, f'S3_floor{i}', (lx, y_front + 0.5, H + 0.5), aim, col, 0, angle=3.5, length=60.0, lamp=False)
    if night:
        for i in range(12):
            a = -0.7 + 1.4 * i / 11
            src = (pc[0] + math.sin(a) * 2.0, pc[1] - 4.6, pc[2] - 1.0)
            end = (src[0] + math.sin(a) * 110.0, src[1] - math.cos(a) * 110.0, src[2] + rng.uniform(-12.0, -4.0))
            laser(eb, src, end, AMBER if i % 2 else VIOLET)
        for i, lx in enumerate((-9.0, 9.0)):
            ctx.spot(f'S3_wash{i}', F.w(lx, arch_y[1] - 0.2, 18.6), F.w(lx * 0.4, y_front + 2.5, H), 40000, color=hex_rgb(AMBER if i else VIOLET), angle_deg=32, blend=0.5, radius=0.2, col=LCOL)

    # ---- name above the crown of the portal
    sx = 10.5
    st.truss((-sx, arch_y[0] - 0.4, B + 0.9), (sx, arch_y[0] - 0.4, B + 0.9), 0.3, TRUSS, chord=0.02, lace=0.012)
    for lx in (-sx, -sx * 0.5, 0.0, sx * 0.5, sx):
        z0 = _ell(A, B, math.acos(lx / A))[1] + 0.3
        st.tube((lx, arch_y[0] - 0.4, z0), (lx, arch_y[0] - 0.4, B + 0.75), 0.035, TUBE, segs=5)
    Xs, Ys, _ = F.w(0, arch_y[0] - 0.75)
    sign(ctx, p['name'], (Xs, Ys, B + 1.25), 3.0, f'neon:{AMBER}:12' if night else f'paint:{AMBER}', yaw, max_w=2 * sx + 1.0, extrude=0.18)

    # ---- barrier, pit, security, performers
    bx = W + 6.5
    yb = y_front - 5.0
    barrier(fo, (-bx, yb), (bx, yb))
    barrier(fo, (-bx, y_front), (-bx, yb))
    barrier(fo, (bx, yb), (bx, y_front))
    F.block(ctx, -bx - 0.6, y_front - 5.9, bx + 0.6, y_back + 1.0, cell=4.0)
    for s in (-1, 1):
        F.block(ctx, s * A - 2.0, arch_y[0] - 1.5, s * A + 2.0, arch_y[-1] + 1.5, cell=2.5)
    F.block(ctx, 2.6, y_back, 7.4, y_back + H * 6.0 + 0.5, cell=2.5)
    for i in range(16):
        lx = -bx + 1.5 + (2 * bx - 3.0) * i / 15
        F.person(ctx, 'security', lx + rng.uniform(-0.4, 0.4), yb + 1.3, rot=rng.uniform(-0.3, 0.3))
    for (lx, ly, z) in ((0.0, 8.3, 1.0), (-5.0, 1.8, 0.0), (5.5, 2.0, 0.0), (-11.0, 10.4, 0.5), (11.0, 9.9, 0.0)):
        F.person(ctx, 'performer', lx, ly, z=H + z, rot=rng.uniform(-0.25, 0.25))
    for s in (-1, 1):
        F.person(ctx, 'staff', s * 27.0, 4.0, z=H, rot=PI + s * 0.5)

    # ---- front of house, delays, camera
    foh_tower(ctx, fo, F, y_front - 45.0, AMBER, H, tag)
    for lx in (-22.0, 22.0):
        delay_tower(ctx, fo, F, lx, -70.0)
    camera_platform(ctx, fo, F, 12.0, -24.0, night)

    # ---- backstage (kept clear of Bloc sanitar 7 to the west)
    backstage_big(ctx, bk, F, tag, -34.0, 25.0, 23.5, 62.0, rng, H, 21.0)

    for mb in (st, se, pa, fx, fo, bk):
        _build(mb, ctx)
    _build(ne, ctx)
    _build(eb, ctx, 'camera_only')
    return F


# ----------------------------------------------------------------------------------------------------------------------
# VIP decks by Nibiru
# ----------------------------------------------------------------------------------------------------------------------
def vip_deck(ctx, d, X, Y, yaw, tag):
    """A raised VIP viewing deck, 16 x 10 m, 3 m up; its front (-Y) looks at the stage."""
    F = Frame(X, Y, yaw)
    night = ctx.night
    rng = ctx.rng(f'stages_main:{tag}')
    mb = F.builder(f'{tag}_deck')
    Z = 3.0
    hx, hy = 8.0, 5.0
    # scaffold under the deck
    xs = [-hx + 0.2 + i * (2 * hx - 0.4) / 6 for i in range(7)]
    ys = [-hy + 0.2 + j * (2 * hy - 0.4) / 3 for j in range(4)]
    for x in xs:
        for y in ys:
            mb.box_base((x, y, 0.05), (0.2, 0.2, 0.04), TUBE)
            mb.tube((x, y, 0.09), (x, y, Z - 0.2), 0.03, TUBE, segs=6)
    for z in (0.5, Z - 0.25):
        mb.polyline([(-hx + 0.2, -hy + 0.2, z), (hx - 0.2, -hy + 0.2, z), (hx - 0.2, hy - 0.2, z), (-hx + 0.2, hy - 0.2, z), (-hx + 0.2, -hy + 0.2, z)], 0.026, TUBE, segs=5)
    for x0, x1 in zip(xs[:-1], xs[1:]):
        for y in (ys[0], ys[-1]):
            mb.tube((x0, y, 0.5), (x1, y, Z - 0.25), 0.022, TUBE, segs=4)
    mb.box_base((0, 0, Z - 0.2), (2 * hx, 2 * hy, 0.2), 'deck')
    mb.box_base((0, -hy - 0.01, Z - 0.6), (2 * hx + 0.02, 0.02, 0.42), 'matte:#151517')
    for s in (-1, 1):
        mb.box_base((s * (hx + 0.01), 0, Z - 0.6), (0.02, 2 * hy, 0.42), 'matte:#151517')
    mb.box((0, -hy - 0.03, Z - 0.62), (2 * hx, 0.02, 0.03), 'emit:#ffb46b:8' if night else 'plastic:#eeeeee')
    # glass balustrade, front and sides; rail at the back
    for (a, b) in (((-hx, -hy), (hx, -hy)), ((hx, -hy), (hx, hy)), ((-hx, hy), (-hx, -hy))):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        n = int(round(L / 1.6))
        for i in range(n):
            t0, t1 = i / n, (i + 1) / n
            p0 = (a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0)
            p1 = (a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1)
            if a[0] == hx and p0[1] > -1.4 and p0[1] < 0.6:
                continue
            mb.quad((p0[0], p0[1], Z + 0.08), (p1[0], p1[1], Z + 0.08), (p1[0], p1[1], Z + 1.0), (p0[0], p0[1], Z + 1.0), 'glass')
            mb.tube((p0[0], p0[1], Z), (p0[0], p0[1], Z + 1.08), 0.03, 'chrome', segs=6)
        mb.tube((a[0], a[1], Z + 1.08), (b[0], b[1], Z + 1.08), 0.035, 'chrome', segs=6)
    mb.tube((-hx, hy, Z + 1.05), (hx, hy, Z + 1.05), 0.03, 'chrome', segs=6)
    mb.tube((-hx, hy, Z + 0.55), (hx, hy, Z + 0.55), 0.025, 'chrome', segs=6)
    for x in (-hx, -hx / 2, 0, hx / 2, hx):
        mb.tube((x, hy, Z), (x, hy, Z + 1.05), 0.03, 'chrome', segs=6)
    # landing and stairs on the right side, going down towards the back
    mb.box_base((hx + 0.85, -0.4, Z - 0.2), (1.7, 2.0, 0.2), 'deck')
    for x in (hx + 0.1, hx + 1.6):
        for y in (-1.3, 0.5):
            mb.tube((x, y, 0.05), (x, y, Z - 0.2), 0.03, TUBE, segs=6)
    stairs(mb, hx + 0.85, 0.6 + 16 * 0.28, 0.0, Z, width=1.5)
    mb.tube((hx + 1.7, -1.4, Z + 1.05), (hx + 1.7, 0.6, Z + 1.05), 0.03, 'chrome', segs=6)
    mb.tube((hx, -1.4, Z + 1.05), (hx + 1.7, -1.4, Z + 1.05), 0.03, 'chrome', segs=6)
    # bar counter at the back left, back bar with bottles
    bxc, byc = -4.4, 3.4
    mb.box_base((bxc, byc, Z), (4.2, 0.7, 1.05), 'wood_dark')
    mb.box_base((bxc, byc, Z + 1.05), (4.4, 0.8, 0.05), 'matte:#e8e3d8')
    mb.box((bxc, byc - 0.36, Z + 0.95), (4.1, 0.02, 0.04), 'emit:#ffb46b:8' if night else 'plastic:#eeeeee')
    mb.box_base((bxc, hy - 0.35, Z), (4.0, 0.45, 1.9), 'wood_dark')
    mb.box((bxc, hy - 0.58, Z + 1.45), (3.8, 0.02, 0.8), 'emit:#ffcf8a:4' if night else 'matte:#d6c8a8')
    for shelf in (Z + 1.15, Z + 1.55):
        mb.box_base((bxc, hy - 0.7, shelf - 0.03), (3.8, 0.25, 0.03), 'glass')
        for i in range(14):
            bx_ = bxc - 1.8 + i * 0.27
            mb.cyl((bx_, hy - 0.7, shelf), 0.035, 0.24, rng.choice(('glass_dark', 'plastic:#2a6f3a', 'plastic:#7a1f1f', 'glass')), segs=8)
            mb.cyl((bx_, hy - 0.7, shelf + 0.24), 0.012, 0.08, 'glass_dark', segs=6)
    mb.box_base((bxc + 1.6, hy - 0.4, Z), (0.6, 0.55, 0.9), 'metal')
    # lounge sofas round low tables
    sofa = 'fabric:#e9e1d2'
    for (sx, sy, r) in ((-4.5, -2.6, 0.0), (0.2, -2.6, 0.0), (4.6, -2.0, 0.0)):
        with mb.at(sx, sy, Z, rot_z=r):
            mb.box_base((0, 0.55, 0), (2.4, 0.85, 0.42), sofa)
            mb.box_base((0, 0.92, 0.42), (2.4, 0.2, 0.4), sofa)
            for s in (-1, 1):
                mb.box_base((s * 1.15, 0.55, 0.42), (0.18, 0.85, 0.2), sofa)
            for s in (-0.6, 0.6):
                mb.box_base((s, 0.8, 0.42), (0.5, 0.15, 0.38), 'fabric:#c98a3a')
            mb.box_base((0, -0.35, 0), (1.1, 0.6, 0.38), 'wood_dark')
            mb.cyl((0.2, -0.3, 0.38), 0.05, 0.12, 'emit:#ffb46b:6' if night else 'glass', segs=8)
            mb.cyl((-0.25, -0.4, 0.38), 0.035, 0.14, 'glass', segs=8)
    # high tables
    for (tx_, ty_) in ((-6.8, 0.4), (-3.2, 0.6), (0.4, 0.8), (3.8, 0.9), (6.6, 2.8), (-0.6, 3.6)):
        mb.cyl((tx_, ty_, Z), 0.25, 0.03, TUBE, segs=12)
        mb.tube((tx_, ty_, Z + 0.03), (tx_, ty_, Z + 1.08), 0.035, TUBE, segs=6)
        mb.cyl((tx_, ty_, Z + 1.08), 0.36, 0.03, 'wood_light', segs=16)
        mb.cyl((tx_ + 0.1, ty_, Z + 1.11), 0.035, 0.15, 'glass', segs=8)
    # posts with festoon lights
    posts = [(-hx + 0.3, -hy + 0.3), (0.0, -hy + 0.3), (hx - 0.3, -hy + 0.3), (-hx + 0.3, hy - 0.3), (0.0, hy - 0.3), (hx - 0.3, hy - 0.3)]
    for (px, py) in posts:
        mb.tube((px, py, Z), (px, py, Z + 4.2), 0.04, 'metal_dark', segs=8)
    bulbs = 'bulb_warm' if night else 'glass'
    for (a, b) in ((posts[0], posts[4]), (posts[1], posts[3]), (posts[1], posts[5]), (posts[2], posts[4]), (posts[0], posts[2]), (posts[3], posts[5])):
        pts = []
        n = 14
        for i in range(n + 1):
            t = i / n
            x = a[0] + (b[0] - a[0]) * t
            y = a[1] + (b[1] - a[1]) * t
            z = Z + 4.1 - 0.7 * math.sin(PI * t)
            pts.append((x, y, z))
        mb.polyline(pts, 0.012, 'rubber', segs=4)
        for q in pts[1:-1]:
            mb.sphere((q[0], q[1], q[2] - 0.08), 0.05, bulbs, segs=8, rings=5)
    # VIP sign at the back, facing the way in
    mb.box((0, hy + 0.05, Z + 3.4), (4.4, 0.1, 1.5), 'matte:#121214')
    Xs, Ys, _ = F.w(0, hy + 0.12)
    ctx.text(d['label'], (Xs, Ys, Z + 2.85), 1.1, f'neon:{AMBER}:12' if night else f'paint:{AMBER}', rot_z=yaw + PI, extrude=0.06, col=COL, font_name='black')
    mb.box((0, hy + 0.05, Z + 4.17), (4.4, 0.12, 0.05), 'emit:#ffb46b:8' if night else 'paint:#ffb020')
    _build(mb, ctx)
    # footprint, lamps, people
    F.block(ctx, -hx - 0.4, -hy - 0.4, hx + 2.2, hy + 0.4 + 0.0, cell=3.0)
    F.block(ctx, hx - 0.2, 0.0, hx + 2.0, 0.6 + 16 * 0.28 + 0.6, cell=1.6)
    if night:
        ctx.point_light(f'{tag}_lamp1', F.w(-3.5, 0.0, Z + 3.6), 2200, color=(1.0, 0.72, 0.45), radius=0.4, col=LCOL)
        ctx.point_light(f'{tag}_lamp2', F.w(3.5, 0.0, Z + 3.6), 2200, color=(1.0, 0.72, 0.45), radius=0.4, col=LCOL)
        ctx.spot(f'{tag}_stairs', F.w(hx + 0.85, -0.4, Z + 3.0), F.w(hx + 0.85, 3.0, 0.0), 2500, color=(1.0, 0.75, 0.5), angle_deg=60, blend=0.5, radius=0.2, col=LCOL)
    for (sx, sy, r) in ((-4.5, -2.6, 0.0), (0.2, -2.6, 0.0), (4.6, -2.0, 0.0)):
        for dx in (-0.7, 0.0, 0.7):
            if rng.random() < 0.8:
                F.person(ctx, 'sit', sx + dx, sy + 0.45, z=Z + 0.45, rot=0.0)
    for (tx_, ty_) in ((-6.8, 0.4), (-3.2, 0.6), (0.4, 0.8), (3.8, 0.9), (6.6, 2.8), (-0.6, 3.6)):
        for a in (0.0, 2.3, 4.2)[:rng.choice((2, 3))]:
            F.person(ctx, 'stand', tx_ + 0.6 * math.sin(a), ty_ - 0.6 * math.cos(a), z=Z, rot=a + PI + rng.uniform(-0.3, 0.3))
    for i in range(6):
        F.person(ctx, 'stand', -6.5 + i * 2.6 + rng.uniform(-0.3, 0.3), -hy + 0.6, z=Z, rot=rng.uniform(-0.4, 0.4))
    F.person(ctx, 'bartender', bxc - 0.8, byc + 0.6, z=Z, rot=0.0)
    F.person(ctx, 'bartender', bxc + 0.9, byc + 0.6, z=Z, rot=0.0)
    F.person(ctx, 'stand', bxc - 0.5, byc - 0.75, z=Z, rot=PI)
    F.person(ctx, 'stand', bxc + 0.7, byc - 0.8, z=Z, rot=PI + 0.3)
    F.person(ctx, 'security', hx + 0.85, 0.6 + 16 * 0.28 + 1.0, rot=PI)


def vip_decks(ctx, stage_F):
    tgt = stage_F.w(0.0, 0.0)
    # VIP 1 at its layout point
    d1 = ctx.decor_id('vip-nibiru-1')
    X1, Y1 = ctx.world(d1)
    vip_deck(ctx, d1, X1, Y1, yaw_towards(X1, Y1, tgt[0], tgt[1]), 'VIP1')
    # VIP 2: its layout point lies 5 m from Bar 4, so the deck stands just east of the bar's plot
    d2 = ctx.decor_id('vip-nibiru-2')
    X2, Y2 = ctx.world(d2)
    bar = ctx.world(ctx.point('Bar 4'))
    X2, Y2 = bar[0] + 15.0, Y2 + 2.0
    vip_deck(ctx, d2, X2, Y2, yaw_towards(X2, Y2, tgt[0], tgt[1]), 'VIP2')


# ----------------------------------------------------------------------------------------------------------------------
def _debug_ground(ctx):
    """When this module is rendered without the terrain module, a plain ground so the shots are readable."""
    mods = [m.strip() for m in str(ctx.options.get('modules', '')).split(',') if m.strip()]
    if mods and 'terrain' not in mods:
        mb = MeshBuilder('stages_main_debug_ground')
        mb.plane((0, 0, 0), (500, 500), 'grass_worn')
        mb.build(ctx.col('StagesMainDebug'))


def build(ctx):
    _register_materials()
    _debug_ground(ctx)
    classic_stage(ctx, 'Scenă 1', S1)
    classic_stage(ctx, 'Scenă 2', S2)
    F3 = nibiru_stage(ctx)
    vip_decks(ctx, F3)
    # Scena 3 crowd after the VIP decks are blocked
    cx, cy, _ = F3.w(0.0, -9.0)
    n = ctx.crowd_area(cx, cy, F3.yaw + PI, 76.0, 78.0, 5500, seed='stages_main:S3:crowd', mix={'cheer': 0.6, 'dance': 0.25, 'stand': 0.15})
    print(f'[stages_main] S3: crowd {n} of 5500')
    print(f'[stages_main] lamps {sum(1 for o in ctx.lights if o.users_collection and o.users_collection[0].name == LCOL)}')
