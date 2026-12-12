"""
Orbit Nibiru: builds the festival map INSIDE an open Blender, one module at a time, through the MCP bridge
(no mouse, no keyboard, no window focus). The headless harness (build.py) stays the way to render.

From the bridge:
    import sys; sys.path.insert(0, '<project>/blender'); import live, importlib; importlib.reload(live)
    live.start()                 # a new scene 'Orbit Nibiru'; the scene that was open is left untouched
    live.add('terrain')          # build one module; live.add('terrain') again rebuilds just that module
    live.view(...)               # aim the 3D viewport
    live.checkpoint('01-teren')  # save a copy under blender/checkpoints/ without renaming the open file
"""
import importlib
import math
import os
import sys
import time
import traceback

import bpy
from mathutils import Euler

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

SCENE = 'Orbit Nibiru'
ORDER = ['terrain', 'surroundings', 'stages_main', 'stages_small', 'food', 'bars_shops', 'services', 'rides', 'domes_sport', 'people', 'lighting']
NS = bpy.app.driver_namespace


def _win():
    return bpy.context.window or bpy.context.window_manager.windows[0]


def _alive(ob):
    try:
        ob.name
        return True
    except ReferenceError:
        return False


def _state():
    return NS.get('orbit_state')


def start(time_of_day='night', reset=False):
    """Makes the scene and the shared build context. The user's own scene is not touched."""
    from cuedrop import core, materials
    importlib.reload(core)
    importlib.reload(materials)
    win = _win()
    old = bpy.data.scenes.get(SCENE)
    if old is not None:
        if not reset:
            return {'ok': False, 'why': 'scene exists; pass reset=True to rebuild it from nothing'}
        for ob in list(old.collection.all_objects):
            bpy.data.objects.remove(ob, do_unlink=True)
        for col in list(old.collection.children_recursive):
            bpy.data.collections.remove(col)
        scn = old
    else:
        scn = bpy.data.scenes.new(SCENE)
    win.scene = scn
    scn.render.engine = 'CYCLES'
    scn.unit_settings.system = 'METRIC'
    with bpy.context.temp_override(window=win, scene=scn):
        ctx = core.Ctx(core.load_layout(), time=time_of_day, options={'live': True})
    if ctx.root.name not in scn.collection.children:
        for s in bpy.data.scenes:
            if ctx.root.name in s.collection.children:
                s.collection.children.unlink(ctx.root)
        scn.collection.children.link(ctx.root)
    ctx.root.name = 'Orbit Nibiru'
    ctx.preblock()
    NS['orbit_state'] = {'ctx': ctx, 'scene': scn, 'mods': {}, 'preblocks': len(ctx.blocks)}
    view()
    return {'ok': True, 'scene': scn.name, 'layout_points': len(ctx.points), 'decor': len(ctx.decor)}


def _remove(name):
    st = _state()
    rec = st['mods'].pop(name, None)
    if not rec:
        return
    ctx = st['ctx']
    names = set(rec['objects'])
    ctx.lights[:] = [l for l in ctx.lights if _alive(l) and l.name not in names]
    for ob_name in rec['objects']:
        ob = bpy.data.objects.get(ob_name)
        if ob is not None:
            bpy.data.objects.remove(ob, do_unlink=True)
    ctx.people[:] = [p for p in ctx.people if p.get('_mod') != name]
    gone = set(rec['block_ids'])
    ctx.blocks[:] = [b for b in ctx.blocks if id(b) not in gone]
    ctx._grid, ctx._grid_n = {}, 0
    for cam in rec['cameras']:
        ctx.cameras.pop(cam, None)


def add(name):
    """Builds (or rebuilds) one module in the open scene. Returns what it made."""
    st = _state()
    if st is None:
        return {'ok': False, 'why': 'call live.start() first'}
    ctx, scn, win = st['ctx'], st['scene'], _win()
    _remove(name)
    before_objs = set(o.name for o in bpy.data.objects)
    before_blocks = set(id(b) for b in ctx.blocks)
    n_people = len(ctx.people)
    before_cams = set(ctx.cameras)
    t = time.time()
    try:
        from cuedrop import materials  # noqa: F401
        mod = importlib.import_module(f'cuedrop.{name}')
        mod = importlib.reload(mod)
        with bpy.context.temp_override(window=win, scene=scn):
            mod.build(ctx)
        ok, err = True, ''
    except Exception:
        ok, err = False, traceback.format_exc()[-1500:]
    for p in ctx.people[n_people:]:
        p['_mod'] = name
    made = [o.name for o in bpy.data.objects if o.name not in before_objs]
    st['mods'][name] = {'objects': made, 'block_ids': [id(b) for b in ctx.blocks if id(b) not in before_blocks], 'cameras': [c for c in ctx.cameras if c not in before_cams]}
    faces = sum(len(bpy.data.objects[n].data.polygons) for n in made if bpy.data.objects[n].type == 'MESH')
    return {'ok': ok, 'module': name, 'seconds': round(time.time() - t, 2), 'objects': len(made), 'faces': faces,
            'people_asked': len(ctx.people) - n_people, 'people_total': len(ctx.people), 'lights_total': len(ctx.lights), 'error': err}


def view(target=(0.0, 0.0, 0.0), dist=640.0, pitch=56.0, heading=205.0, lens=35.0):
    """Aims every 3D viewport: looks at `target` from `dist` metres, `pitch` degrees from straight down, the viewer standing at compass `heading` from it."""
    win = _win()
    n = 0
    for area in win.screen.areas:
        if area.type != 'VIEW_3D':
            continue
        sp = area.spaces.active
        sp.shading.type = 'SOLID'
        sp.shading.color_type = 'MATERIAL'
        sp.shading.light = 'STUDIO'
        sp.shading.show_cavity = True
        sp.clip_start, sp.clip_end = 1.0, 8000.0
        sp.lens = lens
        sp.overlay.show_floor = False
        sp.overlay.show_axis_x = sp.overlay.show_axis_y = False
        sp.overlay.show_relationship_lines = False
        r3d = sp.region_3d
        if r3d is not None:
            r3d.view_perspective = 'PERSP'
            r3d.view_location = target
            r3d.view_distance = dist
            # the viewer stands at compass bearing `heading` from the target: 180 = south of it, looking north
            r3d.view_rotation = Euler((math.radians(pitch), 0.0, math.radians(180.0 - heading)), 'XYZ').to_quaternion()
        area.tag_redraw()
        n += 1
    return {'viewports': n}


def look_at_layout(x, z, dist=120.0, pitch=62.0, heading=200.0):
    from cuedrop import core
    X, Y = core.to_world(x, z)
    return view((X, Y, 2.0), dist, pitch, heading)


def checkpoint(name):
    """Saves a copy of the open file under blender/checkpoints/ (the open file keeps its own name and state)."""
    path = os.path.join(HERE, 'checkpoints', f'orbit-nibiru-{name}.blend')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with bpy.context.temp_override(window=_win()):
        bpy.ops.wm.save_as_mainfile(filepath=path, copy=True, check_existing=False)
    return {'saved': path, 'mb': round(os.path.getsize(path) / 1e6, 1)}


def status():
    st = _state()
    if st is None:
        return {'started': False}
    ctx = st['ctx']
    kinds = {}
    for p in ctx.people:
        kinds[p['kind']] = kinds.get(p['kind'], 0) + 1
    return {'started': True, 'scene': st['scene'].name, 'modules': {k: len(v['objects']) for k, v in st['mods'].items()},
            'objects': len(st['scene'].collection.all_objects), 'people_requests': len(ctx.people), 'kinds': kinds,
            'lights': len(ctx.lights), 'cameras': sorted(ctx.cameras)}
