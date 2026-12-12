"""
Cue Drop festival map: the LIGHTING module. Runs last.

Owns the sky (night blue hour with stars, moon and the town glow; a late-afternoon sky by day), the moonlight / sun,
haze volumes over the stages (so the stage beams show as shafts), lamp posts along every alley, festoon lines along the
two promenades, light towers at the roundabouts and the two entrances, sky tracers and one firework burst, the named
cameras and the final image look (AgX, light bloom in the compositor).

Test switches (environment variables, for this module's own previews only; the real build never sets them):
  CUEDROP_LIGHTING_TESTGROUND=1   lays a stand-in ground, alleys and stage blocks when the other modules are absent
  CUEDROP_LIGHTING_NOBLOOM=1      leaves the compositor out (to compare with and without bloom)
"""
import math
import os
import warnings

import bpy
from mathutils import Vector

from . import materials
from .core import S, HALF, PI, to_world, front_dir, right_dir, local_to_world, rot2, FACING

COL = 'Lighting'

# warm white of the path lamps, cool white of the floodlights (linear RGB)
WARM = (1.0, 0.80, 0.58)
COOL = (0.82, 0.90, 1.0)

# where the moon is (compass bearing in degrees, elevation in degrees): over the sea, east-south-east
MOON_BEARING, MOON_ELEV = 112.0, 30.0
# where the sun is by day (late afternoon, west-south-west)
SUN_BEARING, SUN_ELEV = 250.0, 17.0
# bearing of the town glow (Costinesti lies south-south-east of the ground)
TOWN_BEARING = 165.0

HAZE = {  # stage size -> (width, depth, height) of the haze box
    'mare': (120.0, 150.0, 45.0),
    'medie': (80.0, 90.0, 35.0),
}
HAZE_SMALL = (40.0, 45.0, 20.0)


def _bearing_dir(bearing_deg, elev_deg=0.0):
    """Unit vector towards a compass bearing (0 = north = +Y, 90 = east = +X) at an elevation."""
    b, e = math.radians(bearing_deg), math.radians(elev_deg)
    return Vector((math.sin(b) * math.cos(e), math.cos(b) * math.cos(e), math.sin(e)))


# ----------------------------------------------------------------------------------------------------------------------
# materials of this module
# ----------------------------------------------------------------------------------------------------------------------
def _register_materials():
    def lamp_lens(nt):
        # the LED panel under a lamp head: warm, glowing, a little brighter in the middle
        nt.emit('#ffc890', 14.0)

    def flood_lens(nt):
        nt.emit('#e8f0ff', 18.0)

    def galvanised(nt):
        P = nt.coords()
        n = nt.noise(P, 3.0, detail=5)
        col = nt.ramp(n, [(0.3, '#7d8287'), (0.75, '#a3a8ac')])
        nt.pbr(col, rough=nt.ramp(nt.noise(P, 11.0, detail=3), [(0.3, 0.32), (0.8, 0.55)]), metal=0.9)

    def tracer(nt):
        # a faint beam into the sky: glowing in the middle of the cone, fading along it (object Z = along the beam)
        tc = nt.t.nodes.new('ShaderNodeTexCoord')
        z = nt.xyz(tc.outputs['Object'])[2]
        along = nt.math('POWER', nt.math('SUBTRACT', 1.0, nt.math('DIVIDE', z, 420.0), clamp=True), 1.6)
        lw = nt.new('ShaderNodeLayerWeight', Blend=0.5)
        core_ = nt.math('POWER', lw.outputs['Facing'], 3.0)
        edge = nt.math('SUBTRACT', 1.0, core_, clamp=True)
        k = nt.math('MULTIPLY', nt.math('MULTIPLY', along, edge), float(os.environ.get('CUEDROP_TRACER', 0.04)))
        em = nt.new('ShaderNodeEmission', Color='#cfe4ff', Strength=k)
        tr = nt.new('ShaderNodeBsdfTransparent', Color='#ffffff')
        add = nt.new('ShaderNodeAddShader')
        nt.put(add.inputs[0], tr.outputs[0])
        nt.put(add.inputs[1], em.outputs[0])
        nt.surface(add)

    def haze(nt):
        # homogeneous haze: no surface, a thin scattering volume (forward scattering, so beams read from the crowd)
        vs = nt.new('ShaderNodeVolumeScatter', Color='#d9dde6', Density=HAZE_DENSITY, Anisotropy=0.45)
        nt.t.links.new(vs.outputs[0], nt.out.inputs['Volume'])

    def firework(color, strength):
        def fn(nt):
            nt.emit(color, strength)
        return fn

    materials.register('lighting.lamp_lens', lamp_lens)
    materials.register('lighting.flood_lens', flood_lens)
    materials.register('lighting.galvanised', galvanised)
    materials.register('lighting.tracer', tracer)
    materials.register('lighting.haze', haze)
    materials.register('lighting.fw_gold', firework('#ffc46b', 16.0))
    materials.register('lighting.fw_pink', firework('#ff4fb0', 14.0))
    materials.register('lighting.fw_white', firework('#fff4e0', 24.0))


HAZE_DENSITY = 0.0015


# ----------------------------------------------------------------------------------------------------------------------
# world, moon, sun
# ----------------------------------------------------------------------------------------------------------------------
class _W:
    """Tiny helper for world node graphs."""

    def __init__(self, nt):
        self.t = nt

    def n(self, idname, **props):
        node = self.t.nodes.new(idname)
        for k, v in props.items():
            setattr(node, k, v)
        return node

    def link(self, a, b):
        self.t.links.new(a, b)

    def set(self, sock, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.t.links.new(v, sock)
        elif sock.type == 'RGBA':
            sock.default_value = (*v[:3], 1.0)
        elif sock.type == 'VECTOR':
            sock.default_value = v
        else:
            sock.default_value = v

    def math(self, op, a, b=None, clamp=False):
        m = self.n('ShaderNodeMath', operation=op, use_clamp=clamp)
        self.set(m.inputs[0], a)
        if b is not None:
            self.set(m.inputs[1], b)
        return m.outputs[0]

    def vmath(self, op, a, b=None):
        m = self.n('ShaderNodeVectorMath', operation=op)
        self.set(m.inputs[0], a)
        if b is not None:
            self.set(m.inputs[1], b)
        return m.outputs['Value'] if op in ('DOT_PRODUCT', 'LENGTH', 'DISTANCE') else m.outputs['Vector']

    def mixc(self, fac, a, b, blend='MIX'):
        m = self.n('ShaderNodeMix', data_type='RGBA', blend_type=blend)
        self.set(m.inputs[0], fac)
        self.set(m.inputs[6], a)
        self.set(m.inputs[7], b)
        return m.outputs[2]

    def scale(self, col, f):
        """colour * scalar (as a vector op)."""
        m = self.n('ShaderNodeVectorMath', operation='SCALE')
        self.set(m.inputs[0], col)
        self.set(m.inputs['Scale'], f)
        return m.outputs['Vector']

    def add(self, a, b):
        return self.vmath('ADD', a, b)


def _night_world(sc):
    world = bpy.data.worlds.new('CueDrop_NightSky')
    sc.world = world
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    w = _W(nt)
    tc = w.n('ShaderNodeTexCoord')
    D = w.vmath('NORMALIZE', tc.outputs['Generated'])
    sep = w.n('ShaderNodeSeparateXYZ')
    w.link(D, sep.inputs[0])
    z = sep.outputs['Z']
    zc = w.math('MAXIMUM', z, 0.0)

    # blue-hour gradient: deep at the zenith, lighter towards the horizon
    hor = w.math('POWER', w.math('SUBTRACT', 1.0, zc, clamp=True), 4.0)
    zenith, horizon = (0.0040, 0.0068, 0.0190), (0.0150, 0.0225, 0.0460)
    sky = w.mixc(hor, zenith, horizon)
    # the band just over the horizon (within ~14 degrees), used by the warm glows
    band = w.math('POWER', w.math('SUBTRACT', 1.0, w.math('DIVIDE', zc, 0.25), clamp=True), 2.0)

    # the west, where the sun set an hour ago: warmer and a little lighter
    west = w.vmath('DOT_PRODUCT', D, (-1.0, 0.0, 0.0))
    westk = w.math('MULTIPLY', w.math('POWER', w.math('MAXIMUM', west, 0.0), 2.5), band)
    sky = w.add(sky, w.scale((0.070, 0.030, 0.012), westk))
    # a broader, cooler lift above the west horizon (the last light high up)
    westhi = w.math('MULTIPLY', w.math('POWER', w.math('MAXIMUM', west, 0.0), 1.5), w.math('POWER', w.math('SUBTRACT', 1.0, w.math('DIVIDE', zc, 0.6), clamp=True), 2.0))
    sky = w.add(sky, w.scale((0.010, 0.008, 0.012), westhi))

    # the glow of the town to the south (sodium orange, low on the horizon)
    td = _bearing_dir(TOWN_BEARING)
    town = w.vmath('DOT_PRODUCT', D, tuple(td))
    townk = w.math('MULTIPLY', w.math('POWER', w.math('MAXIMUM', town, 0.0), 6.0), w.math('POWER', band, 1.6))
    sky = w.add(sky, w.scale((0.065, 0.028, 0.008), townk))

    # stars: tiny points from a 3D Voronoi on the view direction, only some cells lit, fading near the horizon
    vor = w.n('ShaderNodeTexVoronoi', feature='F1')
    w.link(D, vor.inputs['Vector'])
    vor.inputs['Scale'].default_value = 120.0
    vor.inputs['Randomness'].default_value = 1.0
    dist = vor.outputs['Distance']
    cellc = w.n('ShaderNodeSeparateColor')
    w.link(vor.outputs['Color'], cellc.inputs[0])
    keep = w.math('GREATER_THAN', cellc.outputs[0], 0.965)           # ~20 % of the cells hold a star
    bright = w.math('POWER', cellc.outputs[1], 4.0)                    # most faint, a few bright
    dot = w.math('SUBTRACT', 1.0, w.math('DIVIDE', dist, 0.045), clamp=True)
    dot = w.math('POWER', dot, 2.0)
    starfade = w.math('SUBTRACT', 1.0, w.math('DIVIDE', w.math('SUBTRACT', 0.22, zc), 0.18), clamp=True)
    stars = w.math('MULTIPLY', w.math('MULTIPLY', w.math('MULTIPLY', keep, dot), w.math('ADD', 0.08, bright)), starfade)
    stars = w.math('MULTIPLY', stars, 16.0)
    sky = w.add(sky, w.scale((0.85, 0.9, 1.0), stars))

    # the moon: a small bright disc with a soft halo around it
    md = _bearing_dir(MOON_BEARING, MOON_ELEV)
    mdot = w.vmath('DOT_PRODUCT', D, tuple(md))
    disc = w.math('GREATER_THAN', mdot, math.cos(math.radians(0.75)))
    # a little shading on the disc (maria) so it does not look like a flat dot
    mnoise = w.n('ShaderNodeTexNoise')
    w.link(D, mnoise.inputs['Vector'])
    mnoise.inputs['Scale'].default_value = 900.0
    mnoise.inputs['Detail'].default_value = 3.0
    shade = w.math('ADD', 0.72, w.math('MULTIPLY', mnoise.outputs['Fac'], 0.4))
    sky = w.add(sky, w.scale((1.0, 0.97, 0.90), w.math('MULTIPLY', w.math('MULTIPLY', disc, shade), 9.0)))
    halo = w.math('POWER', w.math('MAXIMUM', mdot, 0.0), 900.0)
    halo2 = w.math('POWER', w.math('MAXIMUM', mdot, 0.0), 40.0)
    sky = w.add(sky, w.scale((0.20, 0.24, 0.32), w.math('ADD', w.math('MULTIPLY', halo, 0.35), w.math('MULTIPLY', halo2, 0.035))))

    # below the horizon: the dark land / sea seen past the edge of the map
    below = w.math('LESS_THAN', z, 0.0)
    final = w.mixc(below, sky, (0.0030, 0.0042, 0.0080))

    bg = w.n('ShaderNodeBackground')
    w.link(final, bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 1.0
    try:
        world.cycles_visibility.scatter = False   # the sky does not light the haze either
    except Exception as ex:
        print('NOTE lighting: world scatter visibility not set:', ex)
    out = w.n('ShaderNodeOutputWorld')
    w.link(bg.outputs[0], out.inputs['Surface'])
    return world


def _day_world(sc):
    world = bpy.data.worlds.new('CueDrop_DaySky')
    sc.world = world
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    sky = nt.nodes.new('ShaderNodeTexSky')
    for t in ('MULTIPLE_SCATTERING', 'SINGLE_SCATTERING', 'HOSEK_WILKIE'):
        try:
            sky.sky_type = t
            break
        except Exception:
            continue
    try:
        sky.sun_disc = False
        sky.sun_elevation = math.radians(SUN_ELEV)
        # Blender's sky: sun_rotation 0 puts the sun towards +Y (north)? measured from +X? We set it from the bearing and
        # checked it by rendering (see the day renders): rotation is counter-clockwise from +Y... compass bearing b
        # (clockwise from north) maps to rotation = -b, shifted by 90 degrees because the sky measures from +X.
        sky.sun_rotation = math.radians((90.0 - SUN_BEARING) % 360.0)
        sky.altitude = 50.0
        sky.air_density = 1.0
        sky.aerosol_density = 1.6
    except Exception as ex:
        print('NOTE lighting: sky texture setting failed:', ex)
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = 0.22
    nt.links.new(sky.outputs['Color'], bg.inputs['Color'])
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(bg.outputs[0], out.inputs['Surface'])
    return world


def _sun_lamp(ctx, name, bearing, elev, energy, color, angle_deg):
    ld = bpy.data.lights.new(name, 'SUN')
    ld.energy = energy
    ld.color = color
    ld.angle = math.radians(angle_deg)
    ob = bpy.data.objects.new(name, ld)
    d = _bearing_dir(bearing, elev)                  # towards the sun / moon
    ob.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()   # the lamp shines along its -Z, i.e. away from d
    ob.location = tuple(d * 400.0)
    try:
        ob.visible_volume_scatter = False     # the haze is lit by the stage lights only, not by the moon / sun
    except Exception:
        pass
    ctx.col(COL).objects.link(ob)
    return ob


# ----------------------------------------------------------------------------------------------------------------------
# render settings and the look
# ----------------------------------------------------------------------------------------------------------------------
def _no_haze(ob):
    """Path lamps, floods and festoons must not light the stage haze (only the stage beams should)."""
    try:
        ob.visible_volume_scatter = False
    except Exception:
        pass
    return ob


def _render_settings(ctx, sc):
    cy = sc.cycles
    for attr, val in (('use_light_tree', True), ('volume_step_rate', 2.0), ('volume_max_steps', 256), ('volume_bounces', 1)):
        try:
            setattr(cy, attr, val)
        except Exception:
            pass
    try:
        cy.filter_width = 1.2
    except Exception:
        try:
            sc.render.filter_size = 1.2
        except Exception:
            pass
    try:
        sc.view_settings.view_transform = 'AgX'
    except Exception:
        pass
    sc.view_settings.exposure = 0.0
    if ctx.night:
        # Punchy deepens the dark sky and keeps the coloured lights saturated
        for look in (os.environ.get('CUEDROP_LOOK', 'AgX - Base Contrast'), 'AgX - Medium High Contrast', 'None'):
            try:
                sc.view_settings.look = look
                break
            except Exception:
                continue
    else:
        try:
            sc.view_settings.look = 'AgX - Medium High Contrast'
        except Exception:
            pass
        sc.view_settings.exposure = -0.4


def _compositor(ctx, sc):
    if os.environ.get('CUEDROP_LIGHTING_NOBLOOM'):
        print('lighting: compositor bloom left out (CUEDROP_LIGHTING_NOBLOOM)')
        return
    try:
        ng = bpy.data.node_groups.new('CueDrop_Look', 'CompositorNodeTree')
        ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
        rl = ng.nodes.new('CompositorNodeRLayers')
        rl.scene = sc
        gl = ng.nodes.new('CompositorNodeGlare')
        vals = {'Type': 'Bloom', 'Quality': 'High', 'Threshold': 1.6 if ctx.night else 4.0, 'Smoothness': 0.3,
                'Strength': 0.22 if ctx.night else 0.08, 'Saturation': 1.0, 'Size': 0.55}
        for k, v in vals.items():
            s = gl.inputs.get(k)
            if s is not None:
                try:
                    s.default_value = v
                except Exception as ex:
                    print(f'NOTE lighting: glare input {k} not set ({ex})')
        out = ng.nodes.new('NodeGroupOutput')
        ng.links.new(rl.outputs['Image'], gl.inputs['Image'])
        ng.links.new(gl.outputs[0], out.inputs[0])
        sc.compositing_node_group = ng
        try:
            sc.render.use_compositing = True
        except Exception:
            pass
    except Exception as ex:
        print('NOTE lighting: compositor bloom skipped:', type(ex).__name__, ex)


# ----------------------------------------------------------------------------------------------------------------------
# haze
# ----------------------------------------------------------------------------------------------------------------------
def _haze(ctx):
    mb = ctx.builder('lighting_haze')
    n = 0
    for p in ctx.of_kind('scena'):
        X, Y = ctx.world(p)
        yaw = ctx.yaw(p)
        w, d, h = HAZE.get(p.get('size'), HAZE_SMALL)
        back = 22.0 if w > 60 else 10.0           # how far the box reaches behind the stage point
        with mb.at(X, Y, 0.0, rot_z=yaw):
            # the crowd is in front of the stage (local -Y)
            mb.box((0.0, back - d / 2, h / 2 - 1.0), (w, d, h + 2.0), 'lighting.haze')
        n += 1
    ob = mb.build(ctx.col(COL))
    if ob is not None:
        ob.visible_shadow = False   # the haze must not darken the ground under it
        ob.display_type = 'BOUNDS'  # in the viewport the haze box is only an outline (it renders as before)
    return n


# ----------------------------------------------------------------------------------------------------------------------
# lamp posts along the alleys
# ----------------------------------------------------------------------------------------------------------------------
def _post_proto(mb, arm_dir):
    """A 7 m street lamp at the local origin, its arm reaching towards local +X * arm_dir (towards the path)."""
    s = arm_dir
    mb.box_base((0, 0, 0.0), (0.55, 0.55, 0.12), 'concrete')                       # footing
    mb.box_base((0, 0, 0.12), (0.32, 0.32, 0.02), 'lighting.galvanised')           # base plate
    for bx, by in ((-0.12, -0.12), (0.12, -0.12), (0.12, 0.12), (-0.12, 0.12)):    # anchor nuts
        mb.cyl((bx, by, 0.14), 0.022, 0.04, 'steel', segs=6)
    mb.cyl((0, 0, 0.14), 0.095, 6.7, 'lighting.galvanised', segs=12, r_top=0.06)   # tapered pole
    mb.box((0, -0.088, 0.9), (0.09, 0.03, 0.32), 'lighting.galvanised')            # access hatch
    mb.cyl((0, 0, 6.84), 0.07, 0.06, 'lighting.galvanised', segs=12)               # top cap
    # outreach arm, rising a little towards the head
    pts = [(0.0, 0.0, 6.55), (s * 0.45, 0.0, 6.78), (s * 1.05, 0.0, 6.9), (s * 1.45, 0.0, 6.92)]
    mb.polyline(pts, 0.035, 'lighting.galvanised', segs=8)
    # LED head: a flat slanted housing with a glowing panel underneath
    hx = s * 1.75
    mb.box((hx, 0.0, 6.92), (0.72, 0.30, 0.09), 'metal_dark')
    mb.box((hx, 0.0, 6.985), (0.66, 0.26, 0.04), 'metal_dark')
    mb.box((hx, 0.0, 6.872), (0.58, 0.22, 0.012), 'lighting.lamp_lens')


def _banner(mb, color):
    """A vertical festival banner on two short arms, on the side of the pole away from the path (local -X)."""
    for z in (3.2, 5.0):
        mb.tube((0, 0, z), (-0.62, 0, z), 0.018, 'lighting.galvanised', segs=6)
    mb.box((-0.36, 0.0, 4.1), (0.52, 0.025, 1.8), f'tarp:{color}')


def _alley_posts(ctx, col):
    """Lamp posts along every alley: every ~24 m, alternating sides, just off the paving."""
    posts = []          # (X, Y, rot_z, lamp_xyz)
    for d in ctx.decor_of('alley'):
        pts = ctx.path_world(d)
        half = d.get('r', 2) * S / 2
        off = half + 1.1
        rnd = ctx.rng('posts:' + d['id'])
        side = 1
        carry = 8.0 + rnd.random() * 6.0   # distance to the first post from the path start
        for a, b in zip(pts[:-1], pts[1:]):
            ax, ay = a
            bx, by = b
            L = math.hypot(bx - ax, by - ay)
            if L < 1e-6:
                continue
            ux, uy = (bx - ax) / L, (by - ay) / L
            nx, ny = -uy, ux
            s = carry
            while s < L:
                placed = False
                for shift in (0.0, 3.0, -3.0, 6.0, -6.0):
                    t = s + shift
                    if t < 0 or t > L:
                        continue
                    for sd in (side, -side):
                        X = ax + ux * t + nx * off * sd
                        Y = ay + uy * t + ny * off * sd
                        if not ctx.inside_ground(X, Y, 3.0):
                            continue
                        if ctx.alley_clearance(X, Y) < 0.6:
                            continue
                        if ctx.is_blocked(X, Y, 0.8):
                            continue
                        if any((X - q[0]) ** 2 + (Y - q[1]) ** 2 < 14.0 ** 2 for q in posts):
                            continue
                        # the arm reaches towards the path: local +X must point to -n*sd
                        rot = math.atan2(-ny * sd, -nx * sd)
                        posts.append((X, Y, rot, sd))
                        placed = True
                        break
                    if placed:
                        break
                side = -side
                s += 22.0 + rnd.random() * 5.0
            carry = s - L
    mb = ctx.builder('lighting_posts')
    banner_cols = ['#ff3d9a', '#3de0ff', '#ffb020', '#7d5cff']
    lamps = []
    if os.environ.get('CUEDROP_LIGHTING_LIST'):
        for X, Y, rot, sd in posts:
            print(f'POST layout {X / S + 50:.2f},{50 - Y / S:.2f}')
    for i, (X, Y, rot, sd) in enumerate(posts):
        with mb.at(X, Y, 0.0, rot_z=rot):
            _post_proto(mb, 1.0)
            if i % 3 == 0:
                _banner(mb, banner_cols[(i // 3) % len(banner_cols)])
        hx, hy = local_to_world(X, Y, rot, 1.75, 0.0)
        lamps.append((hx, hy, 6.84))
        ctx.block_circle(X, Y, 0.45)
    mb.build(col)
    return lamps


# ----------------------------------------------------------------------------------------------------------------------
# festoon lines along the two promenades
# ----------------------------------------------------------------------------------------------------------------------
def _festoons(ctx, col):
    mb = ctx.builder('lighting_festoons')
    lamp_spots = []
    count_bulbs = 0
    for pid in ('promenada-nord', 'promenada-est'):
        try:
            d = ctx.decor_id(pid)
        except StopIteration:
            continue
        pts = ctx.path_world(d)
        half = d.get('r', 2) * S / 2
        off = half + 0.6
        # walk the whole path, a pole pair every ~13 m, the cable zig-zagging across the walk from one side to the other
        poles = []
        sd = 1
        for a, b in zip(pts[:-1], pts[1:]):
            ax, ay = a
            bx, by = b
            L = math.hypot(bx - ax, by - ay)
            ux, uy = (bx - ax) / L, (by - ay) / L
            nx, ny = -uy, ux
            n = max(1, int(round(L / 13.0)))
            for k in range(n + (1 if b is pts[-1] else 0)):
                t = L * k / n
                ok = False
                for side in (sd, -sd):      # zig-zag across the walk; where one side is taken, stay on the other
                    X = ax + ux * t + nx * off * side
                    Y = ay + uy * t + ny * off * side
                    ok = ctx.inside_ground(X, Y, 2.5) and not ctx.is_blocked(X, Y, 0.3) and ctx.alley_clearance(X, Y) > 0.1
                    if ok:
                        break
                poles.append((X, Y, ok))
                sd = -sd
        # poles
        for X, Y, ok in poles:
            if not ok:
                continue
            mb.box_base((X, Y, 0.0), (0.4, 0.4, 0.25), 'concrete')
            mb.cyl((X, Y, 0.25), 0.06, 4.85, 'wood_dark', segs=8)
            mb.cyl((X, Y, 5.1), 0.075, 0.05, 'metal_dark', segs=8)
            ctx.block_circle(X, Y, 0.35)
        # cables between consecutive good poles, with a bulb every metre
        for (x0, y0, ok0), (x1, y1, ok1) in zip(poles[:-1], poles[1:]):
            if not (ok0 and ok1):
                continue
            L = math.hypot(x1 - x0, y1 - y0)
            if L > 22.0:
                continue
            nseg = max(4, int(L / 1.0))
            sag = 0.55 + 0.02 * L
            cable = []
            for i in range(nseg + 1):
                t = i / nseg
                cable.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 5.05 - sag * 4 * t * (1 - t)))
            mb.polyline(cable, 0.012, 'rubber', segs=4)
            for i in range(1, nseg):
                cx, cy, cz = cable[i]
                mb.cyl((cx, cy, cz - 0.09), 0.016, 0.09, 'rubber', segs=6, caps=False)     # socket drop
                mb.sphere((cx, cy, cz - 0.15), 0.048, 'bulb_warm', segs=8, rings=5)
                count_bulbs += 1
            # a little real light under some spans so people and paving get the warm tint
            if len(lamp_spots) == 0 or min(math.hypot(x0 - p[0], y0 - p[1]) for p in lamp_spots) > 38.0:
                lamp_spots.append(((x0 + x1) / 2, (y0 + y1) / 2, 4.2))
    mb.build(col)
    return lamp_spots, count_bulbs


# ----------------------------------------------------------------------------------------------------------------------
# light towers
# ----------------------------------------------------------------------------------------------------------------------
def _tower(mb, X, Y, rot, heads=6):
    """A 16 m truss light mast on a ballasted base with a ring of floodlights at the top; its front is local -Y."""
    with mb.at(X, Y, 0.0, rot_z=rot):
        # ballast: four concrete blocks and a steel base frame
        for bx, by in ((-0.95, -0.95), (0.95, -0.95), (0.95, 0.95), (-0.95, 0.95)):
            mb.box_base((bx, by, 0.0), (1.2, 1.2, 0.6), 'concrete')
        mb.box_base((0, 0, 0.6), (2.0, 2.0, 0.14), 'metal_dark')
        mb.box_base((0, 0, 0.74), (0.7, 0.7, 0.04), 'steel')
        mb.truss((0, 0, 0.78), (0, 0, 15.6), 0.5, 'metal', chord=0.028, lace=0.013)
        # guy cables to the corners of the base frame
        for gx, gy in ((-1.7, -1.7), (1.7, -1.7), (1.7, 1.7), (-1.7, 1.7)):
            mb.tube((gx * 0.15, gy * 0.15, 9.0), (gx, gy, 0.74), 0.008, 'steel', segs=4)
            mb.cyl((gx, gy, 0.6), 0.05, 0.14, 'steel', segs=6)
        # generator / control box at the foot
        mb.box_base((0.0, -1.75, 0.0), (1.4, 0.8, 1.1), 'paint:#d8d4c8')
        mb.box_base((0.0, -2.16, 0.45), (0.9, 0.02, 0.4), 'metal_dark')
        mb.cyl((0.45, -1.6, 1.1), 0.05, 0.45, 'metal_dark', segs=8)
        # crown: a square frame with the flood heads hanging off it
        mb.box((0, 0, 15.75), (2.4, 2.4, 0.08), 'metal')
        for a in range(4):
            ang = a * PI / 2
            cx, cy = rot2(0.0, -1.2, ang)
            mb.box((cx, cy, 15.75), (2.4 if a % 2 == 0 else 0.08, 2.4 if a % 2 == 1 else 0.08, 0.2), 'metal')
        mb.cyl((0, 0, 15.6), 0.06, 1.6, 'metal_dark', segs=8)               # lightning rod
        for k in range(heads):
            ang = 2 * PI * k / heads + PI / heads
            hx, hy = rot2(0.0, -1.25, ang)
            with mb.at(hx, hy, 15.2, rot_z=ang):
                mb.box((0, 0, 0.35), (0.06, 0.06, 0.4), 'metal_dark')                # hanger
                # a flood head tilted down by ~35 degrees: built from slices so its glass looks out and down
                c, s = math.cos(math.radians(35)), math.sin(math.radians(35))
                hw, hd, hh = 0.34, 0.16, 0.26
                body = []
                for dx in (-hw, hw):
                    for dy, dz in ((-hd, -hh), (hd, -hh), (hd, hh), (-hd, hh)):
                        # rotate (dy, dz) about the local X axis so the glass (-Y face) points out and down
                        ry = dy * c - dz * s
                        rz = dy * s + dz * c
                        body.append((dx, ry - 0.2, rz))
                mb.add(body, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3)], 'metal_dark')
                mb.add([body[3], body[7], body[4], body[0]], [(0, 1, 2, 3)], 'lighting.flood_lens')


def _towers(ctx, col):
    mb = ctx.builder('lighting_towers')
    spots = []
    wanted = [ctx.world(d) for d in ctx.decor_of('roundabout')]
    gate_spots = []
    for key in ('Poartă 1', 'Poartă 3'):
        try:
            p = ctx.point(key)
            gate_spots.append(ctx.world(p))
        except StopIteration:
            pass
    placed = []
    for i, (cx, cy) in enumerate(wanted + gate_spots):
        is_gate = i >= len(wanted)
        best = None
        # look for a free spot just outside the roundabout ring / just inside the entrance
        r0 = (3.0 * S + 3.5) if not is_gate else 14.0
        for rr in (r0, r0 + 4, r0 + 8, r0 + 12, r0 + 18):
            for k in range(24):
                a = 2 * PI * k / 24 + 0.13 * i
                X, Y = cx + rr * math.cos(a), cy + rr * math.sin(a)
                if not ctx.inside_ground(X, Y, 6.0):
                    continue
                if ctx.alley_clearance(X, Y) < 2.5 or ctx.is_blocked(X, Y, 2.6):
                    continue
                best = (X, Y)
                break
            if best:
                break
        if best is None:
            print(f'NOTE lighting: no free place for the light tower near ({cx:.0f}, {cy:.0f})')
            continue
        X, Y = best
        rot = math.atan2(-(cx - X), (cy - Y)) if (abs(cx - X) + abs(cy - Y)) > 1 else 0.0
        _tower(mb, X, Y, rot)
        ctx.block_circle(X, Y, 2.3)
        placed.append((X, Y))
        # two real floods: one at the roundabout / gate, one along the way
        aim0 = (cx, cy, 0.0)
        fx, fy = (cx - X), (cy - Y)
        ln = math.hypot(fx, fy) or 1.0
        aim1 = (X + (-fy / ln) * 26.0 + fx / ln * 8, Y + (fx / ln) * 26.0 + fy / ln * 8, 0.0)
        spots.append(((X, Y, 15.0), aim0))
        spots.append(((X, Y, 15.0), aim1))
    mb.build(col)
    return spots, placed


# ----------------------------------------------------------------------------------------------------------------------
# sky tracers and the firework
# ----------------------------------------------------------------------------------------------------------------------
def _tracers(ctx, col):
    made = 0
    specs = []
    for key, cols in (('Scenă 1', 3), ('Scenă 3', 2)):
        try:
            p = ctx.point(key)
        except StopIteration:
            continue
        X, Y = ctx.world(p)
        yaw = ctx.yaw(p)
        for k in range(cols):
            lx = (k - (cols - 1) / 2) * 16.0
            bx, by = local_to_world(X, Y, yaw, lx, 14.0)
            tilt = math.radians(9 + 5 * k)
            lean = (k - (cols - 1) / 2) * 0.22
            specs.append((bx, by, 24.0, yaw + PI + lean, tilt))
    for i, (bx, by, bz, heading, tilt) in enumerate(specs[:4]):
        mb = ctx.builder(f'lighting_tracer_{i + 1}')
        mb.cyl((0, 0, 0), 0.25, 420.0, 'lighting.tracer', segs=16, r_top=5.0, caps=False)
        ob = mb.build(col)
        if ob is None:
            continue
        ob.location = (bx, by, bz)
        # lean the beam back (away from the crowd) by `tilt`, about the horizontal axis across the heading
        ob.rotation_euler = (tilt, 0.0, heading)
        ob.visible_shadow = False
        ob.visible_diffuse = False
        ob.visible_glossy = False
        made += 1
    return made


def _firework(ctx, col):
    try:
        p = ctx.point('Scenă 1')
    except StopIteration:
        return 0
    X, Y = ctx.world(p)
    yaw = ctx.yaw(p)
    cx, cy = local_to_world(X, Y, yaw, 10.0, 30.0)    # a little behind the stage
    cz = 200.0
    rnd = ctx.rng('firework')
    mb = ctx.builder('lighting_firework')
    n = 0
    golden = PI * (3 - math.sqrt(5))
    N = 70
    for i in range(N):
        # even directions on a sphere (Fibonacci), a little jitter
        zf = 1 - 2 * (i + 0.5) / N
        r = math.sqrt(max(0.0, 1 - zf * zf))
        th = golden * i + rnd.random() * 0.2
        dx, dy, dz = r * math.cos(th), r * math.sin(th), zf
        R = 24.0 + rnd.random() * 5.0
        start = 0.35 + rnd.random() * 0.15
        pts = []
        for k in range(6):
            t = start + (1.0 - start) * k / 5
            drop = 7.0 * t * t                              # the trails bend down as they fall
            pts.append((cx + dx * R * t, cy + dy * R * t, cz + dz * R * t - drop))
        mat = 'lighting.fw_gold' if i % 3 else 'lighting.fw_pink'
        for a, b in zip(pts[:-1], pts[1:]):
            mb.tube(a, b, 0.16, mat, segs=5)
        mb.sphere(pts[-1], 0.55, 'lighting.fw_white', segs=8, rings=5)
        n += 1
    ob = mb.build(col)
    if ob is not None:
        ob.visible_shadow = False
    return n


# ----------------------------------------------------------------------------------------------------------------------
# cameras
# ----------------------------------------------------------------------------------------------------------------------
def _cameras(ctx):
    W = ctx.world
    s1 = ctx.point('Scenă 1')
    s2 = ctx.point('Scenă 2')
    s3 = ctx.point('Scenă 3')
    X1, Y1 = W(s1)
    X2, Y2 = W(s2)
    X3, Y3 = W(s3)

    # the whole ground from the south-west, about 350 m up, the sea along the right edge
    ctx.camera('aerial', (-200.0, -540.0, 350.0), (30.0, 20.0, -20.0), lens=28.0)

    # straight down from 900 m, north up, orthographic so it lines up with the app's top view
    cam = ctx.camera('plan', (0.0, 0.0, 900.0), (0.0, 0.0, 0.0), lens=35.0)
    cam.rotation_euler = (0.0, 0.0, 0.0)
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 960.0
    cam.data.clip_end = 2000.0

    # in the crowd of the Beach, Please! Stage (front looks north): 50 m out, 3 m up, wide
    f1 = front_dir(ctx.yaw(s1))
    r1 = right_dir(ctx.yaw(s1))
    # 34 m out and 15 m to the side: clear of the mixing tower (45 m out on the centre line) and of the camera platform
    ctx.camera('main_stage', (X1 + f1[0] * 34 - r1[0] * 15, Y1 + f1[1] * 34 - r1[1] * 15, 3.3), (X1 + r1[0] * 2, Y1 + r1[1] * 2, 10.0), lens=19.0)

    # Nibiru Arena from its crowd
    f3 = front_dir(ctx.yaw(s3))
    r3 = right_dir(ctx.yaw(s3))
    # from the west half of the crowd: the Nibiru Merch Store stands in the east half, 30 m in front of the stage
    ctx.camera('nibiru', (X3 + f3[0] * 36 + r3[0] * 17, Y3 + f3[1] * 36 + r3[1] * 17, 3.0), (X3, Y3, 10.0), lens=20.0)

    # Essence Stage in three-quarter view from 12 m up
    y2 = ctx.yaw(s2)
    fx, fy = front_dir(y2 + math.radians(38))
    ctx.camera('essence', (X2 + fx * 55, Y2 + fy * 55, 12.0), (X2, Y2, 7.0), lens=30.0)

    # Food Corner, eye level, between the two rows of stalls, looking east down the court
    ra = ctx.point('Stand 1')
    rb = ctx.point('Stand 6')
    re_ = ctx.point('Stand 5')
    _, ya = W(ra)
    _, yb = W(rb)
    xs, _ = W(ra)
    xe, _ = W(re_)
    ym = (ya + yb) / 2
    ctx.camera('food_court', (xs - 9.0, ym + 0.6, 1.7), (xe + 10.0, ym - 0.4, 2.2), lens=24.0)

    # Bar 2, eye level, shallow depth of field
    b2 = ctx.point('Bar 7')   # a bar that stands on its layout point (Bar 2 is moved off the alley by bars_shops)
    Xb, Yb = W(b2)
    yb2 = ctx.yaw(b2)
    bf = front_dir(yb2)
    br = right_dir(yb2)
    ctx.camera('bar', (Xb + bf[0] * 15.0 + br[0] * 6.0, Yb + bf[1] * 15.0 + br[1] * 6.0, 1.7), (Xb, Yb, 2.0), lens=30.0, dof=2.8)

    # the north-west entrance from outside (west of the fence), along the queue
    g1 = ctx.point('Poartă 1')
    Xg, Yg = W(g1)
    ctx.camera('entrance', (Xg - 22.0, Yg - 52.0, 3.2), (Xg + 2.0, Yg - 18.0, 2.4), lens=28.0)

    # along the promenada-nord from 3 m up, looking east
    pn = ctx.decor_id('promenada-nord')
    pts = ctx.path_world(pn)
    (ax, ay), (bx, by) = pts[0], pts[-1]
    ctx.camera('promenade', (ax + 8.0, ay - 2.0, 3.0), (ax + 95.0, ay - 0.5, 2.6), lens=26.0)

    # looking up at the ferris wheel, the ground behind it
    fw = ctx.decor_id('ferris')
    Xf, Yf = W(fw)
    ctx.camera('ferris', (Xf + 26.0, Yf - 24.0, 1.8), (Xf - 2.0, Yf + 2.0, 17.0), lens=22.0)

    # from the sea, 6 m up, the sand, the fence and the festival lights behind
    ctx.camera('beach', (HALF + 95.0, -15.0, 6.0), (HALF - 40.0, 10.0, 7.0), lens=26.0)

    # 60 m up in three-quarter view over the centre: Food Corner, domes, Lidl Tower
    ctx.camera('drone_low', (150.0, -90.0, 62.0), (30.0, 70.0, 0.0), lens=26.0)


# ----------------------------------------------------------------------------------------------------------------------
# stand-in ground for this module's own tests
# ----------------------------------------------------------------------------------------------------------------------
def _test_ground(ctx):
    col = ctx.col('LightingTestGround')
    mb = ctx.builder('lighting_testground')
    mb.plane((0, 0, 0), (1400, 1400), 'grass_worn')
    sea = ctx.decor_id('sea')
    X0, Y0, X1, Y1 = ctx.rect_world(sea)
    mb.plane(((X0 + X1) / 2 + 200, (Y0 + Y1) / 2, 0.02), (X1 - X0 + 400, Y1 - Y0 + 300), 'water')
    for d in ctx.decor_of('alley'):
        mb.ribbon(ctx.path_world(d), d.get('r', 2) * S, 0.02, 'concrete', thickness=0.04)
    for d in ctx.decor_of('roundabout'):
        X, Y = ctx.world(d)
        mb.disc((X, Y, 0.07), d['r'] * S, 'concrete')
    # the fence line
    for (a, b) in (((-HALF, -HALF), (HALF, -HALF)), ((HALF, -HALF), (HALF, HALF)), ((HALF, HALF), (-HALF, HALF)), ((-HALF, HALF), (-HALF, -HALF))):
        mb.ribbon([a, b], 0.1, 0.0, 'metal', thickness=2.0)
    # stage blocks with a lit screen and a few beams
    for p in ctx.of_kind('scena'):
        X, Y = ctx.world(p)
        yaw = ctx.yaw(p)
        big = p.get('size') == 'mare'
        w = 40 if big else 16
        with mb.at(X, Y, 0, rot_z=yaw):
            mb.box_base((0, 4, 0), (w, 14, 2.0), 'metal_dark')
            mb.box_base((0, 10, 2.0), (w, 2, 18 if big else 8), 'metal_dark')
            mb.box((0, 8.9, 10 if big else 5), (w * 0.6, 0.2, 9 if big else 4), 'led:#ff3d9a:#3de0ff:9')
        for k in range(6 if big else 2):
            lx = (k - (5 if big else 1) / 2) * (w / 6)
            sx, sy = local_to_world(X, Y, yaw, lx, 6.0)
            tx, ty = local_to_world(X, Y, yaw, lx * 1.6, -45.0)
            ctx.spot(f'test_beam_{p["key"]}_{k}', (sx, sy, 20 if big else 9), (tx, ty, 0.0), 150000 if big else 40000, color=(0.6, 0.3, 1.0) if k % 2 else (0.2, 0.8, 1.0), angle_deg=4.0, blend=0.2, radius=0.05, col='LightingTestGround')
    mb.build(col)


# ----------------------------------------------------------------------------------------------------------------------
def build(ctx):
    sc = bpy.context.scene
    col = ctx.col(COL)
    _register_materials()
    if os.environ.get('CUEDROP_LIGHTING_TESTGROUND'):
        _test_ground(ctx)

    _render_settings(ctx, sc)
    lamps_before = len(ctx.lights)

    if ctx.night:
        _night_world(sc)
        _sun_lamp(ctx, 'lighting_moon', MOON_BEARING, MOON_ELEV, float(os.environ.get('CUEDROP_MOON', 0.15)), (0.60, 0.70, 1.0), 2.5)
    else:
        _day_world(sc)
        _sun_lamp(ctx, 'lighting_sun', SUN_BEARING, SUN_ELEV, 4.2, (1.0, 0.86, 0.70), 1.2)

    n_haze = _haze(ctx) if ctx.night else 0

    lamps = _alley_posts(ctx, col)
    fest_spots, n_bulbs = _festoons(ctx, col)
    tower_spots, towers = _towers(ctx, col)

    if ctx.night:
        budget = 150 - (len(ctx.lights) - lamps_before)
        step = 1 if len(lamps) + len(tower_spots) + len(fest_spots) <= budget else 2
        for i, (x, y, z) in enumerate(lamps):
            if i % step == 0:
                _no_haze(ctx.spot(f'lighting_post_{i}', (x, y, z - 0.08), (x, y, 0.0), 6500, color=WARM, angle_deg=128.0, blend=0.75, radius=0.25, col=COL))
        for i, (loc, aim) in enumerate(tower_spots):
            _no_haze(ctx.spot(f'lighting_tower_{i}', loc, aim, 38000, color=COOL, angle_deg=62.0, blend=0.55, radius=0.6, col=COL))
        for i, (x, y, z) in enumerate(fest_spots):
            _no_haze(ctx.point_light(f'lighting_festoon_{i}', (x, y, z), 1800, color=(1.0, 0.70, 0.42), radius=1.5, col=COL))
        n_tr = _tracers(ctx, col)
        n_fw = _firework(ctx, col)
    else:
        n_tr = n_fw = 0

    _cameras(ctx)
    _compositor(ctx, sc)
    print(f'lighting: posts {len(lamps)}, festoon bulbs {n_bulbs}, towers {len(towers)}, haze boxes {n_haze}, tracers {n_tr}, '
          f'firework streaks {n_fw}, real lamps of this module {len(ctx.lights) - lamps_before}')
