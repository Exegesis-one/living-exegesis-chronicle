#!/usr/bin/env python3
"""Turn one elevation image of a section of the Earth into the grid native-earth.ts reads.
  python3 scripts/earth-convert.py IN OUT --name Johnstown --bbox -79.06 40.22 -78.78 40.44 [--range LO HI] [--size 192]
IN: a float GeoTIFF already cut to the bbox (metres), or a 16-bit/8-bit heightmap PNG (needs --range: metres at black and at white).
For two USGS tiles, merge and clip first (gdal_merge/gdalwarp -te), then pass the result here."""
import sys, json, argparse, numpy as np
from PIL import Image
ap = argparse.ArgumentParser(); ap.add_argument('inp'); ap.add_argument('out'); ap.add_argument('--name', default='section')
ap.add_argument('--bbox', nargs=4, type=float); ap.add_argument('--range', nargs=2, type=float); ap.add_argument('--size', type=int, default=192)
a = ap.parse_args(); im = Image.open(a.inp)
if im.mode in ('F', 'I', 'I;16', 'I;16B'):
    arr = np.asarray(im, dtype=np.float64)
    if a.range:
        mx = 65535.0 if im.mode.startswith('I;16') else max(1.0, arr.max()); arr = a.range[0] + arr / mx * (a.range[1] - a.range[0])
else:
    if not a.range: sys.exit('a plain image needs --range LOW HIGH (metres at black and white)')
    g = np.asarray(im.convert('L'), dtype=np.float64) / 255.0; arr = a.range[0] + g * (a.range[1] - a.range[0])
arr = np.where(np.isfinite(arr) & (arr > -1000), arr, np.nan)
if np.isnan(arr).any(): arr = np.where(np.isnan(arr), np.nanmin(arr), arr)
r = np.asarray(Image.fromarray(arr.astype(np.float32), 'F').resize((a.size, a.size), Image.BILINEAR))
json.dump({'name': a.name, 'w': a.size, 'h': a.size, 'bbox': a.bbox, 'metres': [round(float(v), 1) for v in r.ravel()]}, open(a.out, 'w'), separators=(',', ':'))
print(f'{a.out}: {a.size}x{a.size}, {r.min():.0f}..{r.max():.0f} m')
