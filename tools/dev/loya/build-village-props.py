#!/usr/bin/env python3
"""Bakes the village things made in Magnific (23 Dec 2026: tractor, pickup, statue, donkey, goat, dog, hen) into assets/scenery/loya-village.glb
for src/efc/94j-efc-loya-village-props.js: one part each, standing on y 0, nose to +z, all on one 2048 x 1280 picture.

  pip install numpy scipy pillow meshoptimizer
  python3 tools/dev/loya/build-village-props.py <project files>/liberation-of-yantis/magnific-models/glb assets/scenery/loya-village.glb
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from magnific_kit import Sheet, load, pieces, simplify  # noqa: E402

SRC, OUT = sys.argv[1:3]
# size: metres along the given axis (0 nose to tail, 1 height); fit: that size again per axis (the drawing was too wide and tall); tris: triangles to keep; tile: x, y, w, h on the picture
PROPS = dict(
    tractor=dict(size=3.5, axis=0, tris=4600, tile=(0, 0, 768, 768)),
    pickup=dict(size=4.5, axis=0, fit=(1, .86, .79), tris=4600, tile=(768, 0, 768, 768)),
    statue=dict(size=4.2, axis=1, tris=5000, tile=(1536, 0, 512, 768)),
    donkey=dict(size=1.5, axis=1, tris=2200, tile=(0, 768, 512, 512)),
    goat=dict(size=.98, axis=1, tris=1700, tile=(512, 768, 512, 512)),
    dog=dict(size=.74, axis=1, tris=1700, tile=(1024, 768, 512, 512)),
    hen=dict(size=.4, axis=1, tris=900, tile=(1536, 768, 512, 512)),
)
S = Sheet((2048, 1280), dark=.92, power=1.3, colour=1.2)
for name, d in PROPS.items():
    pos, nor, uv, tri, img = load(f'{SRC}/{name}.glb')
    k = d['size'] / np.ptp(pos[:, d['axis']])
    of, box = pieces(pos, tri)
    tri = tri[~np.isin(of, [i for i, (a, b) in box.items() if np.max(b - a) * k < .012 * d['size']])]  # scraps
    tri = simplify(pos, nor, uv, tri, d['tris'])
    lo, hi = pos.min(0), pos.max(0)
    S.put(name, (pos - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * k * d.get('fit', 1), nor / d.get('fit', 1), S.place(uv, d['tile']), tri)
    S.paste(img, d['tile'])
S.write(OUT, 'LoYa build-village-props')
