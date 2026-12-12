"""Procedural festival stage lights, drawn by us: dark sky, moving beams, haze, bokeh, a drawn crowd silhouette. Writes raw RGB frames to stdout."""
import sys, math
import numpy as np

W, H, FPS, SECS = 1280, 720, 30, 6
variant = int(sys.argv[1])
rng = np.random.default_rng(variant * 7 + 1)
PALETTES = [
    [(0, 184, 235), (255, 43, 214), (255, 179, 71)],
    [(255, 179, 71), (235, 47, 51), (255, 236, 200)],
    [(120, 90, 255), (0, 220, 200), (255, 255, 255)],
    [(44, 153, 214), (248, 250, 252), (255, 43, 214)],
]
pal = [np.array(c, dtype=np.float32) / 255 for c in PALETTES[variant % 4]]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
# crowd silhouette: a row of heads and raised hands along the bottom
crowd = np.zeros((H, W), np.float32)
base = H - 70
for i in range(70):
    cx = rng.uniform(0, W); r = rng.uniform(16, 30); cy = base + rng.uniform(-10, 20)
    crowd = np.maximum(crowd, ((xx - cx) ** 2 + (yy - cy) ** 2 < r * r).astype(np.float32))
    if rng.random() < 0.25:
        hx = cx + rng.uniform(-20, 20)
        crowd = np.maximum(crowd, ((np.abs(xx - hx) < 6) & (yy > cy - rng.uniform(60, 120)) & (yy < cy)).astype(np.float32))
crowd = np.maximum(crowd, (yy > base + 10).astype(np.float32))
bokeh = [(rng.uniform(0, W), rng.uniform(0, H * 0.7), rng.uniform(4, 14), rng.integers(0, 3), rng.uniform(0, 6.28)) for _ in range(40)]
beams = [(rng.uniform(0.1, 0.9) * W, rng.uniform(0.5, 1.5), rng.uniform(0, 6.28), i % 3) for i in range(6)]
out = sys.stdout.buffer
for f in range(FPS * SECS):
    t = f / FPS
    img = np.zeros((H, W, 3), np.float32)
    img += np.array([0.02, 0.025, 0.06]) * (1 - yy / H)[..., None]
    pulse = 0.65 + 0.35 * math.sin(t * 2 * math.pi * 2.0)  # 120 bpm
    for (bx, sp, ph, ci) in beams:
        ang = math.sin(t * sp + ph) * 0.6
        ox, oy = bx, H - 40
        dx, dy = xx - ox, oy - yy
        a = np.arctan2(dx, np.maximum(dy, 1e-3)) - ang
        cone = np.exp(-(a / 0.06) ** 2) * (dy > 0) * np.clip(1 - dy / (H * 1.1), 0, 1)
        img += cone[..., None] * pal[ci] * 0.55 * pulse
    for (x, y, r, ci, ph) in bokeh:
        d2 = (xx - x) ** 2 + (yy - y) ** 2
        img += (np.exp(-d2 / (2 * r * r)) * (0.25 + 0.25 * math.sin(t * 3 + ph)))[..., None] * pal[ci]
    haze = 0.04 * (1 + np.sin(xx / 90 + t) * np.cos(yy / 70 - t * 0.7))
    img += haze[..., None] * pal[0]
    img *= (1 - crowd)[..., None]
    img = np.clip(img, 0, 1) ** 0.85
    out.write((img * 255).astype(np.uint8).tobytes())
