"""Self-test: every sign font with Romanian letters. Not part of the map."""
from .core import FONTS


def build(ctx):
    mb = ctx.builder('fonts_ground')
    mb.plane((0, 0, 0), (60, 40), 'concrete')
    mb.build(ctx.col('Probe'))
    for i, name in enumerate(list(FONTS) + ['builtin']):
        ctx.text(f'{name}: Scenă Ștrand țărm ÎNTÂMPLARE âî ȘȚĂ 0123', (0, 14 - i * 3.6, 0.05), 1.6, 'paint:#111111', upright=False, font_name=name)
    print('CHECK blocks after preblock:', len(ctx.blocks), ' blocked at Bar 2?', ctx.is_blocked(*ctx.world(ctx.point('Bar 2'))), ' blocked at empty (50,5)?', ctx.is_blocked(*__import__('cuedrop.core', fromlist=['to_world']).to_world(50, 5)))
