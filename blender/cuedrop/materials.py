"""
Cue Drop festival map: the shared material library (procedural, no image files).

READ-ONLY for module authors. Ask for a material by NAME: `materials.get('grass')`, or just pass the name to a MeshBuilder call.

Fixed names
  ground     grass, grass_worn, dirt, sand, sand_wet, gravel, asphalt, concrete, track_mat, road_paint, road_paint_yellow
  water      water, foam
  wood       wood, wood_dark, wood_light, deck
  metal      metal (aluminium truss), metal_dark, steel, chrome, rubber
  cloth      canvas (white tent PVC)
  glass      glass, glass_dark, screen_off
  plants     foliage, foliage_dark, bark
  light      bulb_warm, bulb_cool

Parametric names (colours are '#rrggbb')
  paint:#c0392b            painted metal or board, a little glossy
  matte:#c0392b            flat, rough paint (plaster, chipboard, banners)
  plastic:#1f6fd0          moulded plastic
  metalc:#b8860b           coloured metal (anodised, brass, gold)
  fabric:#2a6f4f           cloth with a weave
  tarp:#e94f37             tent / banner PVC
  tarp_glow:#f2efe6:1.5    tent PVC lit from inside (colour : strength)
  stripes:#ffffff:#c0392b:0.4:90     striped cloth (colour A : colour B : stripe width in m : angle in degrees of the direction
                                     along which the stripes alternate, counter-clockwise from +X; use the thing's rot_z)
  container:#2c5d8a:0      corrugated steel (colour : angle in degrees of the container's long side)
  emit:#ff3d9a:6           a plain glowing surface (colour : strength). Signs 4 to 10, big LED colour washes 6 to 12
  neon:#3de0ff:14          neon tube (colour : strength)
  led:#ff3d9a:#3de0ff:9    LED video wall showing abstract moving shapes in two colours (strength last)
  rand:cars                a paint whose colour differs per INSTANCE (for things drawn with ctx.scatter). Palettes: see PALETTES
  randfabric:tents         the same, as cloth

Your own material: `materials.register('mymodule.thing', fn)` where `fn(nt)` builds the node tree with the `NT` helper below
(start your names with your module name, so two modules never collide). Night scene: anything with an emission strength
above about 20 should be tiny (a bulb), or it burns out the picture.
"""
import math
import warnings

import bpy

from .core import hex_rgb

PALETTES = {
    'cars': ['#e8e8e8', '#111214', '#8d9399', '#4a4f55', '#9a1c1f', '#1f3f7a', '#0e2238', '#c9c2b2', '#2f5d3a', '#d8b43a'],
    'tents': ['#e2572b', '#2b6fb3', '#3f8f4f', '#c23b3b', '#e0b93a', '#7a8088', '#5b3f8c', '#2aa6a6'],
    'festival': ['#ff3d9a', '#3de0ff', '#ffb020', '#7dff6a', '#a177ff', '#ff6b4a'],
    'umbrellas': ['#f4efe6', '#e94f37', '#f6c445', '#2e86ab', '#3bb273', '#f29ca3'],
    'containers': ['#b5422f', '#2c5d8a', '#d9a33b', '#3c6e4f', '#e8e4da', '#4a4f57', '#7b3f8c'],
    'pastel': ['#f7c8d0', '#c8e7f7', '#fbe7a1', '#cdebc5', '#dccdf2', '#f9d2b8'],
    'boats': ['#f2f2ee', '#1f4e79', '#b33a3a', '#e8c468'],
}

# colours shown in Blender's Solid viewport mode for the procedural library materials (rendering does not use them)
VIEWPORT = {
    'grass': '#3f5c26', 'grass_worn': '#56603a', 'dirt': '#5e4a33', 'sand': '#d8c294', 'sand_wet': '#9a855a', 'gravel': '#a09783',
    'asphalt': '#2a2a2c', 'concrete': '#8f8c85', 'track_mat': '#8d8f90', 'road_paint': '#e6e6de', 'road_paint_yellow': '#e0b020',
    'water': '#0c3442', 'foam': '#e9f1f2', 'wood': '#7a5230', 'wood_dark': '#3d2718', 'wood_light': '#be9763', 'deck': '#856240',
    'metal': '#c4c8cc', 'metal_dark': '#17181a', 'steel': '#a2a8ae', 'chrome': '#e6e8ea', 'rubber': '#0d0d0e', 'canvas': '#efece2',
    'glass': '#b9d3da', 'glass_dark': '#4f5f66', 'screen_off': '#050506', 'bulb_warm': '#ffb46b', 'bulb_cool': '#dfeaff',
    'foliage': '#2c4d20', 'foliage_dark': '#1b361e', 'bark': '#40301f',
}

_cache = {}
_registry = {}
_param = {}


def _rgba(c):
    if isinstance(c, str):
        return (*hex_rgb(c), 1.0)
    if isinstance(c, (int, float)):
        return (c, c, c, 1.0)
    c = tuple(c)
    return c if len(c) == 4 else (*c, 1.0)


class NT:
    """A small helper to write shader graphs. Values may be constants ('#hex', floats, tuples) or sockets from other calls."""

    def __init__(self, mat):
        self.mat = mat
        self.t = mat.node_tree
        self.t.nodes.clear()
        self.out = self.t.nodes.new('ShaderNodeOutputMaterial')
        self._info = None

    # -- plumbing -------------------------------------------------------------------------------------------------------
    def put(self, sock, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.t.links.new(v, sock)
        elif isinstance(v, bpy.types.Node):
            self.t.links.new(v.outputs[0], sock)
        elif sock.type == 'RGBA':
            sock.default_value = _rgba(v)
        elif sock.type == 'VECTOR' and isinstance(v, (int, float)):
            sock.default_value = (v, v, v)
        else:
            sock.default_value = v

    def new(self, idname, **kw):
        """A node. Keyword names are input sockets ('Base_Color' means 'Base Color') or, failing that, node properties."""
        n = self.t.nodes.new(idname)
        props = {k: v for k, v in kw.items() if n.inputs.get(k.replace('_', ' ')) is None and n.inputs.get(k) is None}
        for k, v in props.items():
            setattr(n, k, v)
        for k, v in kw.items():
            if k in props:
                continue
            sock = n.inputs.get(k.replace('_', ' ')) or n.inputs.get(k)
            self.put(sock, v)
        return n

    def surface(self, shader):
        self.t.links.new(shader if isinstance(shader, bpy.types.NodeSocket) else shader.outputs[0], self.out.inputs['Surface'])

    # -- inputs ---------------------------------------------------------------------------------------------------------
    def coords(self, scale=1.0, kind='Object', rot_z=0.0, loc=(0.0, 0.0, 0.0)):
        """Texture coordinates in metres ('Object': world metres for a MeshBuilder mesh, local metres for a scattered proto)."""
        tc = self.t.nodes.new('ShaderNodeTexCoord')
        if scale == 1.0 and rot_z == 0.0 and tuple(loc) == (0.0, 0.0, 0.0):
            return tc.outputs[kind]
        mp = self.t.nodes.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = (scale, scale, scale)
        mp.inputs['Rotation'].default_value = (0.0, 0.0, rot_z)
        mp.inputs['Location'].default_value = loc
        self.t.links.new(tc.outputs[kind], mp.inputs['Vector'])
        return mp.outputs['Vector']

    def random(self):
        """A value 0..1 that differs for every object and every scattered instance."""
        if self._info is None:
            self._info = self.t.nodes.new('ShaderNodeObjectInfo')
        return self._info.outputs['Random']

    def xyz(self, vec):
        n = self.new('ShaderNodeSeparateXYZ', Vector=vec)
        return n.outputs['X'], n.outputs['Y'], n.outputs['Z']

    # -- textures (each returns a socket) -------------------------------------------------------------------------------
    def noise(self, vec, scale, detail=5.0, rough=0.55, distortion=0.0, color=False):
        n = self.new('ShaderNodeTexNoise', Vector=vec, Scale=scale, Detail=detail, Roughness=rough, Distortion=distortion)
        return n.outputs['Color' if color else 'Factor']

    def voronoi(self, vec, scale, feature='F1', randomness=1.0, out='Distance'):
        n = self.new('ShaderNodeTexVoronoi', Vector=vec, Scale=scale, Randomness=randomness, feature=feature)
        return n.outputs[out]

    def wave(self, vec, scale, distortion=0.0, detail=2.0, direction='X', profile='SIN', rings=False):
        n = self.new('ShaderNodeTexWave', Vector=vec, Scale=scale, Distortion=distortion, Detail=detail, wave_profile=profile, wave_type='RINGS' if rings else 'BANDS')
        if rings:
            n.rings_direction = direction
        else:
            n.bands_direction = direction
        return n.outputs['Factor']

    def brick(self, vec, scale, c1, c2, mortar, mortar_size=0.02, width=0.5, height=0.25, out='Color'):
        n = self.new('ShaderNodeTexBrick', Vector=vec, Scale=scale, Color1=c1, Color2=c2, Mortar=mortar, Mortar_Size=mortar_size, Brick_Width=width, Row_Height=height)
        return n.outputs[out]

    # -- maths ----------------------------------------------------------------------------------------------------------
    def math(self, op, a, b=None, clamp=False):
        n = self.t.nodes.new('ShaderNodeMath')
        n.operation = op
        n.use_clamp = clamp
        self.put(n.inputs[0], a)
        if b is not None:
            self.put(n.inputs[1], b)
        return n.outputs[0]

    def mix(self, fac, a, b, blend='MIX'):
        """Mixes two colours; `fac` is 0 for all `a`, 1 for all `b`."""
        n = self.t.nodes.new('ShaderNodeMix')
        n.data_type = 'RGBA'
        n.blend_type = blend
        self.put(n.inputs[0], fac)
        self.put(n.inputs[6], a)
        self.put(n.inputs[7], b)
        return n.outputs[2]

    def ramp(self, fac, stops, interp='LINEAR'):
        """A colour ramp: `stops` = [(position 0..1, colour or grey value), ...] in rising order."""
        n = self.t.nodes.new('ShaderNodeValToRGB')
        cr = n.color_ramp
        cr.interpolation = interp
        while len(cr.elements) < len(stops):
            cr.elements.new(0.5)
        for el, (pos, col) in zip(cr.elements, stops):
            el.position = pos
            el.color = _rgba(col)
        self.put(n.inputs[0], fac)
        return n.outputs['Color']

    def pick(self, colors, fac=None):
        """One colour out of a list, chosen by `fac` (default: the per-instance random value)."""
        n = len(colors)
        return self.ramp(self.random() if fac is None else fac, [(i / n, c) for i, c in enumerate(colors)], 'CONSTANT')

    def bump(self, height, strength=0.3, distance=0.02):
        n = self.new('ShaderNodeBump', Height=height, Strength=strength, Distance=distance)
        return n.outputs['Normal']

    # -- shaders --------------------------------------------------------------------------------------------------------
    def pbr(self, color, rough=0.5, metal=0.0, normal=None, **extra):
        """A Principled BSDF wired to the output. `extra` are more Principled inputs, e.g. Coat_Weight=0.4, Emission_Strength=2."""
        n = self.new('ShaderNodeBsdfPrincipled', Base_Color=color, Roughness=rough, Metallic=metal, **extra)
        if not isinstance(color, (bpy.types.NodeSocket, bpy.types.Node)):
            try:
                self.mat.diffuse_color = _rgba(color)   # the colour shown in Blender's Solid viewport mode
            except Exception:
                pass
        if normal is not None:
            self.put(n.inputs['Normal'], normal)
        self.surface(n)
        return n

    def emit(self, color, strength):
        n = self.new('ShaderNodeEmission', Color=color, Strength=strength)
        self.surface(n)
        return n


def _approx(sock, depth=0):
    """A rough single colour for whatever feeds a colour socket (for the Solid viewport only)."""
    if depth > 6:
        return None
    if not sock.is_linked:
        v = sock.default_value
        try:
            return (v[0], v[1], v[2])
        except TypeError:
            return (v, v, v)
    node = sock.links[0].from_node
    kind = node.bl_idname
    if kind == 'ShaderNodeValToRGB':
        els = node.color_ramp.elements
        return tuple(sum(e.color[i] for e in els) / len(els) for i in range(3))
    if kind == 'ShaderNodeMix':
        a, b = _approx(node.inputs[6], depth + 1), _approx(node.inputs[7], depth + 1)
        if a is None or b is None:
            return a or b
        f = 0.5 if node.inputs[0].is_linked else node.inputs[0].default_value
        if node.blend_type == 'MULTIPLY':
            return tuple(a[i] * (1 - f + f * b[i]) for i in range(3))
        return tuple(a[i] * (1 - f) + b[i] * f for i in range(3))
    if kind == 'ShaderNodeTexBrick':
        a, b = _approx(node.inputs['Color1'], depth + 1), _approx(node.inputs['Color2'], depth + 1)
        return tuple((a[i] + b[i]) / 2 for i in range(3)) if a and b else (a or b)
    if kind in ('ShaderNodeHueSaturation', 'ShaderNodeBrightContrast', 'ShaderNodeGamma', 'ShaderNodeInvert', 'ShaderNodeRGBCurve'):
        return _approx(node.inputs['Color'], depth + 1)
    if kind == 'ShaderNodeRGB':
        v = node.outputs[0].default_value
        return (v[0], v[1], v[2])
    return None


def _viewport_guess(mat):
    """The colour to show in the Solid viewport for a material whose colour is procedural, or None."""
    out = next((n for n in mat.node_tree.nodes if n.bl_idname == 'ShaderNodeOutputMaterial'), None)
    if out is None or not out.inputs['Surface'].is_linked:
        return None
    todo, seen = [out.inputs['Surface'].links[0].from_node], set()
    while todo:
        n = todo.pop(0)
        if n.name in seen:
            continue
        seen.add(n.name)
        c = None
        if n.bl_idname == 'ShaderNodeBsdfPrincipled':
            strength = n.inputs['Emission Strength']
            glow = strength.is_linked or strength.default_value > 0.5
            c = _approx(n.inputs['Emission Color'] if glow else n.inputs['Base Color'])
            if glow and (c is None or max(c) < 0.02):
                c = _approx(n.inputs['Base Color'])
        elif n.bl_idname in ('ShaderNodeEmission', 'ShaderNodeBsdfDiffuse', 'ShaderNodeBsdfTransparent'):
            c = _approx(n.inputs['Color'])
        if c is not None:
            return (min(1.0, c[0]), min(1.0, c[1]), min(1.0, c[2]), 1.0)
        for i in n.inputs:
            if i.type == 'SHADER' and i.is_linked:
                todo.append(i.links[0].from_node)
    return None


def register(name, fn):
    """Adds a material of your own: `fn(nt)` receives an NT helper for a fresh material."""
    _registry[name] = fn
    _cache.pop(name, None)


def get(name):
    if name in _cache:
        return _cache[name]
    mat = bpy.data.materials.new(name)
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        mat.use_nodes = True
    nt = NT(mat)
    head, _, rest = name.partition(':')
    try:
        if name in _registry:
            _registry[name](nt)
        elif head in _param and rest:
            _param[head](nt, *rest.split(':'))
        else:
            raise KeyError(name)
    except Exception as ex:  # one bad name must not stop the whole map: show it in screaming magenta and say so
        print(f'WARNING material "{name}" failed ({type(ex).__name__}: {ex}); using the MISSING material')
        nt = NT(mat)
        nt.emit('#ff00ff', 2.0)
    try:
        vc = VIEWPORT.get(name) or next((t for t in rest.split(':') if t.startswith('#')), None)
        if vc:
            mat.diffuse_color = _rgba(vc)
        else:
            guess = _viewport_guess(mat)
            if guess is not None:
                mat.diffuse_color = guess
    except Exception:
        pass
    _cache[name] = mat
    return mat


def lib(name):
    def deco(fn):
        _registry[name] = fn
        return fn
    return deco


def param(name):
    def deco(fn):
        _param[name] = fn
        return fn
    return deco


# ----------------------------------------------------------------------------------------------------------------------
# ground
# ----------------------------------------------------------------------------------------------------------------------
def _grass(nt, worn):
    P = nt.coords()
    patches = nt.noise(P, 0.03, detail=3)
    mid = nt.noise(P, 0.7, detail=5)
    fine = nt.noise(P, 30.0, detail=2)
    green = nt.ramp(mid, [(0.25, '#26401a'), (0.5, '#3f5c26'), (0.8, '#667a33')])
    dry = nt.ramp(patches, [(0.42, 0.0), (0.68, 1.0)])
    col = nt.mix(nt.math('MULTIPLY', dry, 0.55), green, '#8c7f4a')
    if worn > 0:
        bare = nt.ramp(nt.noise(P, 0.18, detail=6, rough=0.7), [(0.5 - worn * 0.35, 1.0), (0.62 - worn * 0.2, 0.0)])
        col = nt.mix(bare, col, nt.ramp(mid, [(0.2, '#4a3a28'), (0.8, '#6d5a40')]))
    col = nt.mix(nt.math('MULTIPLY', fine, 0.25), col, '#1d2b12')
    nt.pbr(col, rough=0.92, normal=nt.bump(fine, 0.5, 0.04))


@lib('grass')
def _m_grass(nt):
    _grass(nt, 0.0)


@lib('grass_worn')
def _m_grass_worn(nt):
    _grass(nt, 1.0)


@lib('dirt')
def _m_dirt(nt):
    P = nt.coords()
    mid = nt.noise(P, 0.5, detail=6, rough=0.65)
    peb = nt.voronoi(P, 22.0)
    col = nt.ramp(mid, [(0.2, '#3f3122'), (0.55, '#5e4a33'), (0.85, '#7b6447')])
    nt.pbr(col, rough=0.95, normal=nt.bump(nt.math('ADD', nt.math('MULTIPLY', peb, 0.5), mid), 0.5, 0.03))


def _sand(nt, wet):
    P = nt.coords()
    big = nt.noise(P, 0.05, detail=3)
    fine = nt.noise(P, 45.0, detail=2)
    ripple = nt.wave(P, 1.6, distortion=4.0, detail=3.0, direction='X')
    col = nt.ramp(big, [(0.3, '#8f7a52' if wet else '#cdb586'), (0.7, '#a48d60' if wet else '#e2cfa3')])
    col = nt.mix(nt.math('MULTIPLY', fine, 0.18), col, '#6f5c3c')
    h = nt.math('ADD', nt.math('MULTIPLY', ripple, 0.6), nt.math('MULTIPLY', fine, 0.4))
    nt.pbr(col, rough=0.35 if wet else 0.93, normal=nt.bump(h, 0.35, 0.05))


@lib('sand')
def _m_sand(nt):
    _sand(nt, False)


@lib('sand_wet')
def _m_sand_wet(nt):
    _sand(nt, True)


@lib('gravel')
def _m_gravel(nt):
    P = nt.coords()
    cells = nt.voronoi(P, 16.0, out='Color')
    dist = nt.voronoi(P, 16.0)
    stain = nt.noise(P, 0.4, detail=4)
    col = nt.mix(0.35, nt.ramp(stain, [(0.3, '#8a8170'), (0.7, '#b3a995')]), cells, 'MULTIPLY')
    nt.pbr(col, rough=0.9, normal=nt.bump(dist, 0.8, 0.03))


@lib('asphalt')
def _m_asphalt(nt):
    P = nt.coords()
    speck = nt.noise(P, 70.0, detail=2)
    stain = nt.noise(P, 0.25, detail=5, rough=0.7)
    col = nt.mix(nt.math('MULTIPLY', speck, 0.5), nt.ramp(stain, [(0.3, '#1b1b1d'), (0.8, '#343437')]), '#4b4b4e')
    nt.pbr(col, rough=nt.ramp(stain, [(0.2, 0.7), (0.8, 0.92)]), normal=nt.bump(speck, 0.35, 0.01))


@lib('concrete')
def _m_concrete(nt):
    P = nt.coords()
    stain = nt.noise(P, 0.6, detail=6, rough=0.7)
    fine = nt.noise(P, 40.0, detail=2)
    col = nt.mix(nt.math('MULTIPLY', fine, 0.2), nt.ramp(stain, [(0.25, '#77756f'), (0.8, '#a9a69d')]), '#5a5852')
    nt.pbr(col, rough=0.85, normal=nt.bump(fine, 0.25, 0.01))


@lib('track_mat')
def _m_track_mat(nt):
    P = nt.coords()
    panels = nt.brick(P, 1.0, '#9a9c9d', '#8d8f90', '#55575a', mortar_size=0.015, width=2.4, height=1.2)
    ribs = nt.wave(P, 26.0, direction='Y')
    nt.pbr(nt.mix(nt.math('MULTIPLY', nt.noise(P, 0.8, detail=4), 0.3), panels, '#5c5548'), rough=0.6, normal=nt.bump(ribs, 0.25, 0.01))


@lib('road_paint')
def _m_road_paint(nt):
    nt.pbr(nt.mix(nt.math('MULTIPLY', nt.noise(nt.coords(), 8.0, detail=4), 0.25), '#e6e6de', '#9b9b93'), rough=0.55)


@lib('road_paint_yellow')
def _m_road_paint_yellow(nt):
    nt.pbr('#e0b020', rough=0.55)


# ----------------------------------------------------------------------------------------------------------------------
# water
# ----------------------------------------------------------------------------------------------------------------------
@lib('water')
def _m_water(nt):
    P = nt.coords()
    swell = nt.wave(P, 0.11, distortion=7.0, detail=4.0, direction='X')
    chop = nt.noise(P, 1.6, detail=6, rough=0.6)
    ripple = nt.noise(P, 5.5, detail=4, rough=0.6)
    h = nt.math('ADD', nt.math('ADD', nt.math('MULTIPLY', swell, 0.3), nt.math('MULTIPLY', chop, 0.45)), nt.math('MULTIPLY', ripple, 0.25))
    nt.pbr(nt.ramp(nt.noise(P, 0.02, detail=2), [(0.3, '#03131b'), (0.8, '#0a2a36')]), rough=0.09, normal=nt.bump(h, 0.3, 0.5), IOR=1.33)


@lib('foam')
def _m_foam(nt):
    nt.pbr('#e9f1f2', rough=0.7, normal=nt.bump(nt.noise(nt.coords(), 9.0, detail=5), 0.5, 0.05))


# ----------------------------------------------------------------------------------------------------------------------
# wood
# ----------------------------------------------------------------------------------------------------------------------
def _wood(nt, dark, light, plank=0.14):
    P = nt.coords()
    grain = nt.noise(nt.coords(scale=1.0), 9.0, detail=6, rough=0.65, distortion=1.2)
    rings = nt.wave(P, 24.0, distortion=6.0, detail=3.0, direction='Z')
    boards = nt.brick(P, 1.0, 0.25, 0.75, 0.0, mortar_size=0.004, width=2.2, height=plank, out='Color')
    v = nt.math('ADD', nt.math('MULTIPLY', grain, 0.45), nt.math('MULTIPLY', rings, 0.2))
    col = nt.mix(v, dark, light)
    col = nt.mix(0.22, col, boards, 'MULTIPLY')
    nt.pbr(col, rough=0.62, normal=nt.bump(nt.math('ADD', rings, nt.math('MULTIPLY', boards, 0.6)), 0.25, 0.006))


@lib('wood')
def _m_wood(nt):
    _wood(nt, '#5b3a1f', '#9a6b3f')


@lib('wood_dark')
def _m_wood_dark(nt):
    _wood(nt, '#2b1b10', '#4f3320')


@lib('wood_light')
def _m_wood_light(nt):
    _wood(nt, '#a67c4b', '#d6b17c')


@lib('deck')
def _m_deck(nt):
    _wood(nt, '#6a4a2c', '#a07a4c', plank=0.12)


# ----------------------------------------------------------------------------------------------------------------------
# metal, rubber, plastic, paint
# ----------------------------------------------------------------------------------------------------------------------
@lib('metal')
def _m_metal(nt):
    P = nt.coords()
    nt.pbr('#c4c8cc', rough=nt.ramp(nt.noise(P, 6.0, detail=4), [(0.3, 0.24), (0.8, 0.42)]), metal=1.0)


@lib('metal_dark')
def _m_metal_dark(nt):
    nt.pbr('#17181a', rough=0.48, metal=0.85)


@lib('steel')
def _m_steel(nt):
    P = nt.coords()
    nt.pbr(nt.ramp(nt.voronoi(P, 60.0, out='Color'), [(0.0, '#8f959b'), (1.0, '#b5bbc0')]), rough=0.45, metal=1.0)


@lib('chrome')
def _m_chrome(nt):
    nt.pbr('#e6e8ea', rough=0.07, metal=1.0)


@lib('rubber')
def _m_rubber(nt):
    nt.pbr('#0d0d0e', rough=0.85)


@param('paint')
def _p_paint(nt, color):
    nt.pbr(color, rough=0.38, Coat_Weight=0.25, Coat_Roughness=0.2)


@param('matte')
def _p_matte(nt, color):
    P = nt.coords()
    nt.pbr(nt.mix(nt.math('MULTIPLY', nt.noise(P, 3.0, detail=5), 0.12), color, '#000000'), rough=0.88)


@param('plastic')
def _p_plastic(nt, color):
    nt.pbr(color, rough=0.35, Specular_IOR_Level=0.6)


@param('metalc')
def _p_metalc(nt, color):
    nt.pbr(color, rough=0.3, metal=1.0)


@param('rand')
def _p_rand(nt, palette):
    nt.pbr(nt.pick(PALETTES[palette]), rough=0.3, Coat_Weight=0.5, Coat_Roughness=0.1)


# ----------------------------------------------------------------------------------------------------------------------
# cloth
# ----------------------------------------------------------------------------------------------------------------------
def _weave(nt):
    P = nt.coords()
    return nt.math('MULTIPLY', nt.wave(P, 900.0, direction='X'), nt.wave(P, 900.0, direction='Z'))


@param('fabric')
def _p_fabric(nt, color):
    P = nt.coords()
    col = nt.mix(nt.math('MULTIPLY', nt.noise(P, 6.0, detail=4), 0.18), color, '#000000')
    nt.pbr(col, rough=0.9, normal=nt.bump(_weave(nt), 0.2, 0.002), Sheen_Weight=0.35)


@param('randfabric')
def _p_randfabric(nt, palette):
    nt.pbr(nt.pick(PALETTES[palette]), rough=0.75, normal=nt.bump(nt.noise(nt.coords(), 14.0, detail=4), 0.25, 0.01), Sheen_Weight=0.3)


def _tarp(nt, color, glow=0.0):
    P = nt.coords()
    wr = nt.noise(P, 2.2, detail=5, rough=0.6, distortion=0.8)
    col = nt.mix(nt.math('MULTIPLY', nt.noise(P, 0.9, detail=4), 0.12), color, '#3a3428')
    extra = {'Emission_Color': col, 'Emission_Strength': glow} if glow > 0 else {}
    nt.pbr(col, rough=0.42, normal=nt.bump(wr, 0.3, 0.03), Sheen_Weight=0.15, **extra)


@param('tarp')
def _p_tarp(nt, color):
    _tarp(nt, color)


@param('tarp_glow')
def _p_tarp_glow(nt, color, strength='1.5'):
    _tarp(nt, color, float(strength))


@lib('canvas')
def _m_canvas(nt):
    _tarp(nt, '#efece2')


@param('stripes')
def _p_stripes(nt, a, b, width='0.4', angle='0'):
    P = nt.coords(rot_z=-math.radians(float(angle)))
    x, _, _ = nt.xyz(P)
    band = nt.math('GREATER_THAN', nt.math('FRACT', nt.math('DIVIDE', x, float(width) * 2.0)), 0.5)
    col = nt.mix(band, a, b)
    nt.pbr(nt.mix(nt.math('MULTIPLY', nt.noise(nt.coords(), 1.5, detail=4), 0.12), col, '#3a3428'), rough=0.6, normal=nt.bump(nt.noise(nt.coords(), 2.5, detail=5), 0.25, 0.02), Sheen_Weight=0.2)


@param('container')
def _p_container(nt, color, angle='0'):
    P = nt.coords(rot_z=-math.radians(float(angle)))
    x, y, _ = nt.xyz(P)
    k = 2.0 * math.pi / 0.28
    h = nt.math('ADD', nt.math('SINE', nt.math('MULTIPLY', x, k)), nt.math('SINE', nt.math('MULTIPLY', y, k)))
    rust = nt.ramp(nt.noise(nt.coords(), 0.8, detail=7, rough=0.75), [(0.62, 0.0), (0.8, 1.0)])
    col = nt.mix(nt.math('MULTIPLY', rust, 0.45), color, '#5a3420')
    nt.pbr(col, rough=0.45, normal=nt.bump(h, 0.55, 0.02), Coat_Weight=0.15)


# ----------------------------------------------------------------------------------------------------------------------
# glass and screens
# ----------------------------------------------------------------------------------------------------------------------
def _glass(nt, tint, see):
    lw = nt.new('ShaderNodeLayerWeight', Blend=0.35)
    tr = nt.new('ShaderNodeBsdfTransparent', Color=tint)
    gl = nt.new('ShaderNodeBsdfPrincipled', Base_Color='#05070a', Roughness=0.03, Specular_IOR_Level=1.0)
    mx = nt.new('ShaderNodeMixShader')
    nt.put(mx.inputs[0], nt.math('ADD', nt.math('MULTIPLY', lw.outputs['Facing'], 0.6), 1.0 - see, clamp=True))
    nt.put(mx.inputs[1], tr.outputs[0])
    nt.put(mx.inputs[2], gl.outputs[0])
    nt.surface(mx)


@lib('glass')
def _m_glass(nt):
    _glass(nt, '#e8f2f4', 0.85)


@lib('glass_dark')
def _m_glass_dark(nt):
    _glass(nt, '#6f8088', 0.5)


@lib('screen_off')
def _m_screen_off(nt):
    nt.pbr('#050506', rough=0.18)


@param('emit')
def _p_emit(nt, color, strength='6'):
    nt.emit(color, float(strength))


@param('neon')
def _p_neon(nt, color, strength='14'):
    nt.emit(nt.mix(0.25, color, '#ffffff'), float(strength))


@param('led')
def _p_led(nt, c1, c2, strength='9'):
    # abstract video content: slow colour clouds broken into big blocks, with dark gaps and a few white-hot areas
    P = nt.coords()
    clouds = nt.noise(P, 0.085, detail=3.0, rough=0.55, distortion=1.4)
    fine = nt.noise(P, 0.42, detail=2.0, rough=0.5)
    blocks = nt.voronoi(P, 0.28, out='Color')
    v = nt.math('ADD', nt.math('MULTIPLY', clouds, 0.8), nt.math('MULTIPLY', fine, 0.2))
    col = nt.ramp(v, [(0.30, '#000000'), (0.41, c1), (0.52, nt_mid(c1, c2)), (0.62, c2), (0.76, '#ffffff')])
    col = nt.mix(0.45, col, blocks, 'MULTIPLY')
    nt.pbr('#020203', rough=0.3, Emission_Color=col, Emission_Strength=float(strength))


def nt_mid(a, b):
    """The colour half-way between two '#rrggbb' colours, as linear RGBA."""
    x, y = _rgba(a), _rgba(b)
    return tuple((x[i] + y[i]) / 2 for i in range(4))


@lib('bulb_warm')
def _m_bulb_warm(nt):
    nt.emit('#ffb46b', 30.0)


@lib('bulb_cool')
def _m_bulb_cool(nt):
    nt.emit('#dfeaff', 30.0)


# ----------------------------------------------------------------------------------------------------------------------
# plants
# ----------------------------------------------------------------------------------------------------------------------
def _foliage(nt, a, b):
    P = nt.coords()
    leaf = nt.noise(P, 5.0, detail=6, rough=0.7)
    col = nt.mix(nt.math('MULTIPLY', nt.random(), 0.35), nt.ramp(leaf, [(0.25, a), (0.8, b)]), '#5d6b1f')
    nt.pbr(col, rough=0.7, normal=nt.bump(nt.voronoi(P, 9.0), 0.9, 0.12), Sheen_Weight=0.3, Subsurface_Weight=0.08)


@lib('foliage')
def _m_foliage(nt):
    _foliage(nt, '#183015', '#3f6a2a')


@lib('foliage_dark')
def _m_foliage_dark(nt):
    _foliage(nt, '#0f2212', '#27492a')


@lib('bark')
def _m_bark(nt):
    P = nt.coords()
    v = nt.wave(P, 7.0, distortion=8.0, detail=4.0, direction='X')
    nt.pbr(nt.mix(v, '#2a1d14', '#57422f'), rough=0.9, normal=nt.bump(v, 0.8, 0.03))


def names():
    """Every fixed name and parametric head, for the swatch board and for tests."""
    return sorted(_registry.keys()), sorted(_param.keys())
