"""A plain stand-in ground for previews made before the terrain module exists. Not part of the map."""


def build(ctx):
    mb = ctx.builder('preview_ground')
    mb.plane((0, 0, -0.01), (3000, 3000), 'grass')
    mb.plane((0, 0, 0.0), (500, 500), 'grass_worn')
    mb.build(ctx.col('PreviewGround'))
