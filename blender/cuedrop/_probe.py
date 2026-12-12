"""
A self-test of the shared core, not part of the map: every MeshBuilder primitive, every library material as a swatch,
text, lights and scattered instances, at the middle of the ground. Run:
  Blender --background --factory-startup --python blender/build.py -- --modules _probe --time day --look 50,50,60,30,200 --out blender/renders/_probe.png
It also prints checks (do the primitives face outwards, do scattered instances land where they should).
"""
import math

import bpy

from . import materials
from .core import MeshBuilder, PI


def _outward(mb_fn, name, centre):
    """Share of faces of a convex primitive whose normal points away from its centre."""
    mb = MeshBuilder(name)
    mb_fn(mb)
    me = bpy.data.meshes.new(name)
    me.from_pydata(mb.v, [], mb.f)
    me.update()
    from mathutils import Vector
    c = Vector(centre)
    good = sum(1 for p in me.polygons if p.area > 1e-9 and (p.center - c).dot(p.normal) > 0)
    total = sum(1 for p in me.polygons if p.area > 1e-9)
    bpy.data.meshes.remove(me)
    return good, total


def build(ctx):
    col = ctx.col('Probe')
    checks = {
        'box': (lambda mb: mb.box((0, 0, 1), (2, 3, 2), 'concrete', rot_z=0.4), (0, 0, 1)),
        'cyl': (lambda mb: mb.cyl((0, 0, 0), 1, 2, 'concrete'), (0, 0, 1)),
        'cone': (lambda mb: mb.cyl((0, 0, 0), 1, 2, 'concrete', r_top=0.0), (0, 0, 0.7)),
        'tube': (lambda mb: mb.tube((0, 0, 0), (3, 2, 1), 0.5, 'concrete', caps=True), (1.5, 1, 0.5)),
        'sphere': (lambda mb: mb.sphere((0, 0, 0), 1, 'concrete'), (0, 0, 0)),
        'dome': (lambda mb: mb.sphere((0, 0, 0), 1, 'concrete', cut_below=0.0), (0, 0, 0.2)),
        'lathe': (lambda mb: mb.lathe([(1, 0), (1.2, 1), (0.4, 2)], (0, 0, 0), 'concrete'), (0, 0, 1)),
        'prism': (lambda mb: mb.prism([(0, 0), (2, 0), (2, 1), (0, 1)], 0, 1, 'concrete'), (1, 0.5, 0.5)),
    }
    for name, (fn, centre) in checks.items():
        good, total = _outward(fn, name, centre)
        print(f'CHECK normals {name:7s} {good}/{total} outward {"ok" if good == total else "WRONG"}')
    for axis in 'ZYX':
        mb = MeshBuilder('t')
        mb.torus((0, 0, 0), 3, 0.5, 'concrete', axis=axis)
        me = bpy.data.meshes.new('t')
        me.from_pydata(mb.v, [], mb.f)
        me.update()
        from mathutils import Vector
        good = 0
        for p in me.polygons:
            c = p.center
            ring = {'Z': Vector((c.x, c.y, 0)), 'Y': Vector((c.x, 0, c.z)), 'X': Vector((0, c.y, c.z))}[axis]
            ring = ring.normalized() * 3
            good += (c - ring).dot(p.normal) > 0
        print(f'CHECK normals torus{axis} {good}/{len(me.polygons)} outward {"ok" if good == len(me.polygons) else "WRONG"}')
        bpy.data.meshes.remove(me)

    # the ground and a row of primitives
    mb = ctx.builder('probe_shapes')
    mb.plane((0, 0, 0), (120, 80), 'grass_worn')
    mb.ribbon([(-50, -30), (-10, -26), (30, -32), (55, -24)], 3.0, 0.02, 'asphalt', thickness=0.04)
    mb.box_base((-30, 8, 0), (3, 2, 2.5), 'container:#2c5d8a:0')
    mb.cyl((-24, 8, 0), 1.0, 3.0, 'paint:#c0392b')
    mb.cyl((-20, 8, 0), 1.2, 2.5, 'tarp:#e94f37', r_top=0.0)
    mb.sphere((-16, 8, 1.2), 1.2, 'chrome')
    mb.sphere((-12, 8, 0), 1.6, 'glass', cut_below=0.0)
    mb.lathe([(0.6, 0), (0.9, 1.0), (0.3, 2.2), (0.5, 2.6)], (-8, 8, 0), 'metalc:#b8860b')
    mb.torus((-3, 8, 0), 1.8, 0.15, 'neon:#3de0ff:14', arc=PI, axis='Y')
    mb.prism([(1, 6), (4, 6), (4.5, 9), (2.5, 10.5), (0.5, 9)], 0, 1.5, 'wood')
    mb.truss((6, 8, 0), (6, 8, 6), 0.5, 'metal')
    mb.truss((6, 8, 6), (16, 8, 6), 0.5, 'metal')
    mb.truss((16, 8, 0), (16, 8, 6), 0.5, 'metal')
    mb.box((11, 8, 3.2), (8, 0.2, 4.2), 'led:#ff3d9a:#3de0ff:9')
    with mb.at(22, 8, 0, rot_z=0.5):
        mb.box_base((0, 0, 0), (4, 3, 2.4), 'wood_light')
        mb.box((0, -1.9, 2.6), (4.6, 1.4, 0.06), 'stripes:#ffffff:#c0392b:0.4:29')
    mb.polyline([(-30, 2, 3), (-20, 2, 2.4), (-10, 2, 3)], 0.02, 'rubber')
    for i in range(9):
        mb.sphere((-30 + i * 2.5, 2, 2.9 - 0.5 * math.sin(i / 8 * PI)), 0.07, 'bulb_warm', segs=8, rings=5)
    mb.build(col)

    # every fixed material, and one of each parametric kind, as a swatch board
    fixed, _ = materials.names()
    extra = ['paint:#c0392b', 'matte:#c0392b', 'plastic:#1f6fd0', 'metalc:#b8860b', 'fabric:#2a6f4f', 'tarp:#e94f37', 'tarp_glow:#f2efe6:1.5',
             'stripes:#ffffff:#c0392b:0.4:0', 'container:#2c5d8a:0', 'emit:#ff3d9a:6', 'neon:#3de0ff:14', 'led:#ff3d9a:#3de0ff:9', 'rand:cars', 'randfabric:tents']
    sw = ctx.builder('probe_swatches')
    for i, name in enumerate(fixed + extra):
        x = -42 + (i % 15) * 6.0
        y = -6 - (i // 15) * 7.0
        sw.sphere((x, y, 1.4), 1.4, name, segs=24, rings=14)
        sw.box_base((x + 2.4, y, 0), (1.6, 1.6, 1.6), name)
        ctx.text(name.split(':')[0][:12], (x + 0.8, y - 2.6, 0.02), 0.75, 'paint:#111111', upright=False)
    sw.build(col)

    # scattered instances: a row of little cars with their own colours, turned 30 degrees each
    car = ctx.builder('probe_car')
    car.box_base((0, 0, 0.25), (1.8, 4.2, 0.9), 'rand:cars')
    car.box_base((0, 0.2, 1.15), (1.6, 2.2, 0.6), 'glass_dark')
    proto = car.build(col)
    inst = ctx.scatter('probe_cars', proto, [(-40 + i * 6.0, 24.0, 0.0, i * PI / 6, 1.0 + 0.1 * (i % 3)) for i in range(12)], col)
    dg = bpy.context.evaluated_depsgraph_get()
    seen, originals, randoms = [], 0, set()
    for it in dg.object_instances:
        if it.object.name == proto.name:
            if it.is_instance:
                seen.append(it.matrix_world.copy())
                randoms.add(it.random_id)
            else:
                originals += 1
    if seen:
        m1 = seen[1]
        from mathutils import Vector
        xaxis = (m1.to_3x3() @ Vector((1, 0, 0))).normalized()
        print(f'CHECK scatter instances {len(seen)} (want 12), original drawn as itself {originals} time(s), distinct random ids {len(randoms)}')
        print(f'CHECK scatter second copy at {tuple(round(v, 2) for v in m1.translation)} (want (-34.0, 24.0, 0.0)), its X axis {tuple(round(v, 3) for v in xaxis)} (want (0.866, 0.5, 0.0)), scale {m1.to_scale().x:.2f} (want 1.10)')
    else:
        print('CHECK scatter WRONG: no instances found')

    ctx.text('CUE DROP', (0, 14, 6.5), 2.2, 'neon:#ff3d9a:14', rot_z=0.0)
    ctx.spot('probe_spot', (11, 2, 9), (11, 8, 0), 4000, color=(1.0, 0.3, 0.7), angle_deg=30)
    ctx.point_light('probe_lamp', (-20, 0, 4), 800, color=(1.0, 0.75, 0.5))
    ctx.block_box(22, 8, 4, 3, 0.5)
    ctx.crowd_area(0, -2, PI, 30, 10, 120, seed='probe')
    print(f'CHECK crowd requests {len(ctx.people)} (want 120)')
    # materials that fell back to MISSING show up as a WARNING line above
