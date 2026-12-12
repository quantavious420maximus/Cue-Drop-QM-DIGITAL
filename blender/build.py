"""
Builds the Cue Drop festival map in Blender 5.1 and (optionally) renders it. Headless:

  /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python blender/build.py -- [options]

Options
  --modules a,b,c     which modules to build, in the fixed order below (default: every module file that exists)
  --time night|day    'night' is the hero look; 'day' is flat daylight for checking shapes (default night)
  --look x,z,dist,height[,bearing[,target_h]]
                      a camera looking at layout point (x, z in 0..100) from `dist` metres away and `height` metres up.
                      `bearing` is where the CAMERA stands, as a compass bearing from the target: 0 = north of it (looking
                      south), 90 = east, 180 = south (looking north), 270 = west. Default 180. `target_h` = height looked at.
                      May be given several times (shots are named look1, look2, ...).
  --cam a,b           render through cameras the lighting module made (ctx.camera names)
  --lens 35           focal length for --look cameras
  --out path.png      where to write the picture; use {cam} in the name when there are several shots
  --res 1280x720      --samples 48
  --save path.blend   save the scene
  --demo-people       add sample people requests (to try the people module alone)
  --strict            stop at the first module that fails (default: report it, go on, exit with code 1 at the end)
"""
import argparse
import importlib
import math
import os
import sys
import time
import traceback
import warnings

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from cuedrop import core  # noqa: E402

# the build order: the ground first, people after everything that asks for them, lighting and cameras last
MODULES = ['terrain', 'surroundings', 'stages_main', 'stages_small', 'food', 'bars_shops', 'services', 'rides', 'domes_sport', 'people', 'lighting']


def parse():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    p = argparse.ArgumentParser(prog='build.py')
    p.add_argument('--modules', default='')
    p.add_argument('--time', default='night', choices=['night', 'day'])
    p.add_argument('--look', action='append', default=[])
    p.add_argument('--cam', default='')
    p.add_argument('--lens', type=float, default=35.0)
    p.add_argument('--out', default='')
    p.add_argument('--res', default='1280x720')
    p.add_argument('--samples', type=int, default=48)
    p.add_argument('--save', default='')
    p.add_argument('--demo-people', action='store_true')
    p.add_argument('--strict', action='store_true')
    return p.parse_args(argv)


def reset_scene():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.lights, bpy.data.cameras, bpy.data.materials, bpy.data.curves):
        for block in list(coll):
            if block.users == 0:
                coll.remove(block)


def setup_render(sc):
    sc.render.engine = 'CYCLES'
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type = 'METAL'
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == 'METAL'
        sc.cycles.device = 'GPU'
    except Exception as ex:
        print('NOTE: GPU rendering not set up, using the CPU:', ex)
    cy = sc.cycles
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.02
    cy.use_denoising = True
    try:
        cy.denoiser = 'OPENIMAGEDENOISE'
    except Exception:
        pass
    cy.max_bounces = 6
    cy.diffuse_bounces = 3
    cy.glossy_bounces = 4
    cy.transmission_bounces = 6
    cy.volume_bounces = 1
    cy.transparent_max_bounces = 12
    cy.sample_clamp_indirect = 8.0
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    try:
        sc.view_settings.view_transform = 'AgX'
    except Exception:
        try:
            sc.view_settings.view_transform = 'Filmic'
        except Exception:
            pass
    sc.render.image_settings.file_format = 'PNG'
    sc.render.film_transparent = False


def world_color(sc, color, strength):
    world = sc.world or bpy.data.worlds.new('World')
    sc.world = world
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs['Color'].default_value = (*color, 1.0)
    bg.inputs['Strength'].default_value = strength
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(bg.outputs[0], out.inputs['Surface'])


def default_lighting(ctx):
    """Plain light for trying a module alone. The lighting module replaces all of this in the full map."""
    sc = bpy.context.scene
    if ctx.night:
        world_color(sc, (0.010, 0.018, 0.045), 1.0)
        moon = bpy.data.lights.new('default_moon', 'SUN')
        moon.energy = 0.08
        moon.color = (0.62, 0.72, 1.0)
        moon.angle = math.radians(1.5)
        ob = bpy.data.objects.new('default_moon', moon)
        ob.rotation_euler = (math.radians(55), 0.0, math.radians(140))
        ctx.col('DefaultLight').objects.link(ob)
        sc.view_settings.exposure = 0.0
    else:
        world_color(sc, (0.55, 0.72, 1.0), 1.0)
        sun = bpy.data.lights.new('default_sun', 'SUN')
        sun.energy = 4.0
        sun.color = (1.0, 0.95, 0.86)
        sun.angle = math.radians(2.0)
        ob = bpy.data.objects.new('default_sun', sun)
        ob.rotation_euler = (math.radians(52), 0.0, math.radians(215))
        ctx.col('DefaultLight').objects.link(ob)
        sc.view_settings.exposure = -0.6


def look_camera(ctx, name, spec, lens):
    v = [float(t) for t in spec.split(',')]
    x, z, dist, height = v[:4]
    bearing = math.radians(v[4] if len(v) > 4 else 180.0)
    target_h = v[5] if len(v) > 5 else 2.0
    X, Y = core.to_world(x, z)
    loc = (X + dist * math.sin(bearing), Y + dist * math.cos(bearing), height)
    return ctx.camera(name, loc, (X, Y, target_h), lens=lens)


def demo_people(ctx):
    n = ctx.crowd_area(0.0, 0.0, core.PI, 26.0, 18.0, 320, seed='demo', mix={'cheer': 0.6, 'dance': 0.25, 'stand': 0.15})
    ctx.queue(22.0, 4.0, 0.0, 9, seed='demo')
    for i, kind in enumerate(core.PEOPLE_KINDS):
        ctx.add_person(kind, -18.0 + i * 1.4, -4.0, 0.0, z=0.45 if kind == 'sit' else 0.0)
    for i in range(24):
        a = i / 24 * 2 * core.PI
        ctx.add_person('walk', 30.0 + 6 * math.cos(a), -10.0 + 6 * math.sin(a), a)
    print(f'demo people: {n} in the crowd, {len(ctx.people)} requests in all')


def stats(ctx):
    print('---- scene ----')
    total_f = 0
    for col in ctx.root.children:
        faces = sum(len(o.data.polygons) for o in col.objects if o.type == 'MESH')
        total_f += faces
        if col.objects:
            print(f'  {col.name:16s} objects {len(col.objects):5d}   faces {faces:9d}')
    kinds = {}
    for p in ctx.people:
        kinds[p['kind']] = kinds.get(p['kind'], 0) + 1
    print(f'  faces in meshes {total_f}   lights {len(ctx.lights)}   people requests {len(ctx.people)} {kinds}')
    print(f'  cameras {sorted(ctx.cameras)}')


def main():
    args = parse()
    t0 = time.time()
    sc = bpy.context.scene
    reset_scene()
    setup_render(sc)
    ctx = core.Ctx(core.load_layout(), time=args.time, options=vars(args))
    ctx.preblock()

    wanted = [m.strip() for m in args.modules.split(',') if m.strip()]
    order = [m for m in MODULES if m in wanted] + [m for m in wanted if m not in MODULES] if wanted else [m for m in MODULES if os.path.exists(os.path.join(HERE, 'cuedrop', m + '.py'))]
    if args.demo_people:
        demo_people(ctx)
    failed = []
    for name in order:
        t = time.time()
        try:
            mod = importlib.import_module(f'cuedrop.{name}')
            mod.build(ctx)
            print(f'[module] {name:14s} ok   {time.time() - t:6.1f} s')
        except Exception:
            failed.append(name)
            print(f'[module] {name:14s} FAILED')
            traceback.print_exc()
            if args.strict:
                sys.exit(1)
    if 'lighting' not in order or 'lighting' in failed:
        default_lighting(ctx)

    shots = []
    for i, spec in enumerate(args.look):
        shots.append(look_camera(ctx, f'look{i + 1}', spec, args.lens).name[4:])
    for name in [c.strip() for c in args.cam.split(',') if c.strip()]:
        if name in ctx.cameras:
            shots.append(name)
        else:
            print(f'WARNING: no camera named {name}; have {sorted(ctx.cameras)}')
    if not shots and args.out:
        shots.append(look_camera(ctx, 'overview', '50,50,560,340,205,0', 28.0).name[4:])
    stats(ctx)
    print(f'build time {time.time() - t0:.1f} s')

    if args.save:
        os.makedirs(os.path.dirname(os.path.abspath(args.save)), exist_ok=True)
        if shots:
            sc.camera = ctx.cameras[shots[0]]
        try:  # open the saved file on the camera, in a coloured Solid view that stays fast with the whole map
            for scr in bpy.data.screens:
                for area in scr.areas:
                    if area.type == 'VIEW_3D':
                        sp = area.spaces.active
                        sp.shading.type = 'SOLID'
                        sp.shading.color_type = 'MATERIAL'
                        sp.clip_start, sp.clip_end = 0.5, 6000.0
                        sp.overlay.show_floor = False
                        sp.overlay.show_axis_x = sp.overlay.show_axis_y = False
                        if sp.region_3d is not None:
                            sp.region_3d.view_perspective = 'CAMERA'
        except Exception as ex:
            print('NOTE: viewport not prepared:', ex)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args.save))
        print('saved', os.path.abspath(args.save))

    if args.out:
        w, h = (int(t) for t in args.res.lower().split('x'))
        sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
        sc.cycles.samples = args.samples
        for name in shots:
            sc.camera = ctx.cameras[name]
            path = os.path.abspath(args.out.replace('{cam}', name) if '{cam}' in args.out else (args.out if len(shots) == 1 else args.out.replace('.png', f'_{name}.png')))
            os.makedirs(os.path.dirname(path), exist_ok=True)
            sc.render.filepath = path
            t = time.time()
            bpy.ops.render.render(write_still=True)
            print(f'rendered {path}  ({time.time() - t:.1f} s)')
    if failed:
        print('FAILED MODULES:', failed)
        sys.exit(1)


main()
