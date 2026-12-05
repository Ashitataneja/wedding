"""Remove leftover background trapped inside a figure (gaps between arms and
body, between legs) that the edge flood fill in process_assets.py cannot reach.
Only large, flat, near-white patches are removed, plus their pale fringe.
    python3 scripts/fix_enclosed_bg.py E3_dance_1 E3_dance_2 E3_dance_3
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

for name in sys.argv[1:]:
    path = f'public/img/{name}.webp'
    a = np.array(Image.open(path).convert('RGBA'))
    rgb = a[..., :3].astype(int)
    al = a[..., 3]
    flat_white = (rgb.min(-1) > 238) & ((rgb.max(-1) - rgb.min(-1)) < 14) & (al > 200)
    lab, n = ndimage.label(flat_white)
    sizes = ndimage.sum(flat_white, lab, range(1, n + 1))
    hole = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 800])
    pale = (rgb.min(-1) > 200) & ((rgb.max(-1) - rgb.min(-1)) < 30)
    for _ in range(3):  # take the anti-aliased fringe too
        hole = hole | (ndimage.binary_dilation(hole) & pale)
    a[..., 3][hole] = 0
    Image.fromarray(a).save(path, 'WEBP', quality=90, method=6)
    print(name, 'removed', int(hole.sum()), 'px')
