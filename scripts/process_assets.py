"""Turn the raw Figma exports into named, web-ready WebP files.

Usage:  python3 scripts/process_assets.py <folder with img001.png ... img129.png>

The Figma images are opaque: parts sit on a flat light-grey (#F4F4F4) or a
baked-in grey checkerboard. For kind "part" we remove every neutral grey/white
area that touches the image edge (the dark outlines stop the fill), then trim.
"""
import json, sys, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1]
OUT = os.path.join(ROOT, "public", "img")
REF = os.path.join(ROOT, "design-ref")
os.makedirs(OUT, exist_ok=True)
os.makedirs(REF, exist_ok=True)

amap = {k: v for k, v in json.load(open(os.path.join(ROOT, "scripts", "asset-map.json"))).items() if not k.startswith("_")}


def load(n):
    return Image.open(os.path.join(SRC, f"img{n:03d}.png")).convert("RGBA")


def cut(im, inner=0):
    a = np.asarray(im).astype(np.int16)
    rgb = a[..., :3]
    spread = rgb.max(-1) - rgb.min(-1)
    neutral = (spread <= 12) & (rgb.min(-1) >= 125)
    lab, _ = ndimage.label(neutral)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, edge[edge > 0])
    if inner:
        # also clear enclosed grey areas (checkerboard inside the mandap, inside of the postmark ring)
        sizes = ndimage.sum(neutral, lab, index=np.arange(lab.max() + 1))
        bg |= np.isin(lab, np.nonzero(sizes >= inner)[0][1:])
    bg = ndimage.binary_dilation(bg, iterations=1)  # eat the grey anti-alias halo
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    out = np.asarray(im).copy()
    out[..., 3] = np.asarray(Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(0.6)))
    return Image.fromarray(out)


def bbox(im):
    return im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()


def fit(im, m):
    w, h = im.size
    s = min(1.0, m / max(w, h))
    return im.resize((round(w * s), round(h * s)), Image.LANCZOS) if s < 1 else im


# pass 1: cut parts, find group boxes
cutimgs, groups = {}, {}
for name, d in amap.items():
    if d["kind"] != "part":
        continue
    c = cut(load(d["img"]), d.get("inner", 0))
    cutimgs[name] = c
    b = bbox(c)
    g = d.get("group", name)
    if g in groups:
        o = groups[g]
        b = (min(o[0], b[0]), min(o[1], b[1]), max(o[2], b[2]), max(o[3], b[3]))
    groups[g] = b

report = []
for name, d in amap.items():
    if d["kind"] == "ref":
        fit(load(d["img"]).convert("RGB"), 800).save(os.path.join(REF, name + ".jpg"), quality=80)
        continue
    if d["kind"] == "scene":
        im = fit(load(d["img"]).convert("RGB"), d.get("max", 1600))
        im.save(os.path.join(OUT, name + ".webp"), quality=82, method=6)
    else:
        im = cutimgs[name].crop(groups[d.get("group", name)])
        im = fit(im, d.get("max", 800))
        im.save(os.path.join(OUT, name + ".webp"), quality=85, method=6)
    report.append((name, im.size, os.path.getsize(os.path.join(OUT, name + ".webp")) // 1024))

# single petals cut from the S01_petals cluster, for the falling-petal effect
pet = fit(cutimgs["S01_petals"].crop(groups["S01_petals"]), 800)
a = np.asarray(pet)[..., 3] > 40
lab, n = ndimage.label(a)
rects = []
for sl in ndimage.find_objects(lab):
    y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
    if (x1 - x0) * (y1 - y0) > 150:
        rects.append([x0, y0, x1 - x0, y1 - y0])
pet.save(os.path.join(OUT, "S01_petal_sheet.webp"), quality=88, method=6)
json.dump(rects, open(os.path.join(ROOT, "src", "petal-rects.json"), "w"))
print("petals:", len(rects))

with open(os.path.join(ROOT, "src", "asset-sizes.json"), "w") as f:
    json.dump({n: [s[0], s[1]] for n, s, _ in report}, f, indent=0)
for r in report:
    print(f"{r[0]:28s} {r[1][0]:5d}x{r[1][1]:<5d} {r[2]:4d} KB")
