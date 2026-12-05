"""Replace the ragged cream halo around the sangeet bulbs with a smooth warm glow.

The halo is everything light that can be reached from the image edge without
crossing a dark outline. It is removed; lit bulbs get a soft radial glow
painted behind them instead. Run after process_assets.py:
    python3 scripts/fix_bulb_glow.py
"""
import numpy as np
from PIL import Image
from scipy import ndimage

def fix(name, glow):
    path = f'public/img/{name}.webp'
    a = np.array(Image.open(path).convert('RGBA')).astype(np.float32)
    rgb, al = a[..., :3], a[..., 3]
    dark = (rgb.max(-1) < 110) & (al > 60)
    open_ = ~dark
    lab, _ = ndimage.label(open_)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    outside = np.isin(lab, list(edge))
    halo = outside & (al > 0)
    a[..., 3][halo] = 0
    # bulb interiors: enclosed light regions of a reasonable size
    inner = open_ & ~outside & (al > 200)
    ilab, n = ndimage.label(inner)
    sizes = ndimage.sum(inner, ilab, range(1, n + 1))
    h, w = al.shape
    out = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    if glow:
        g = np.zeros((h, w), np.float32)
        yy, xx = np.mgrid[0:h, 0:w]
        for i, s in enumerate(sizes, 1):
            if s < 150:
                continue
            cy, cx = ndimage.center_of_mass(inner, ilab, i)
            r = np.sqrt(s / np.pi) * 3.0
            d = np.sqrt((yy - cy) ** 2 + (xx - cx) ** 2) / r
            g = np.maximum(g, np.clip(1 - d, 0, 1) ** 1.8)
        layer = np.zeros((h, w, 4), np.uint8)
        layer[..., 0], layer[..., 1], layer[..., 2] = 255, 200, 90
        layer[..., 3] = (g * 200).astype(np.uint8)
        base = Image.fromarray(layer)
        base.alpha_composite(out)
        out = base
    out.save(path, 'WEBP', quality=90, method=6)
    print(name, 'halo px removed', int(halo.sum()), 'bulbs', int((sizes >= 150).sum()))

fix('E3_lights_on', True)
fix('E3_lights_off', False)
