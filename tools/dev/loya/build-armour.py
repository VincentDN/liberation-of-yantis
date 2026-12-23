#!/usr/bin/env python3
"""Bakes the Occupier's MRAP, wheeled APC and helicopter (made in Magnific, 23 Dec 2026) into assets/scenery/loya-armour.glb for 97o-efc-loya-armour-models.js.

  pip install numpy scipy pillow meshoptimizer
  python3 tools/dev/loya/build-armour.py <folder with mrap-body.glb, mrap-turret.glb, apc-body.glb, apc-turret.glb, gunship.glb> assets/scenery/loya-armour.glb

The folder is project files liberation-of-yantis/magnific-models/glb. Each source is one mesh with one 2048 picture and its nose to +x.
Out: per vehicle `<kind>_hull`, `<kind>_base` (the turret, about its ring) and `<kind>_gun` (what tilts, about its pivot), nose to +z, wheels
on y 0, and `heli` (nose to -z, mast at the origin, like the engine's), all on one 2048 x 1536 picture; the hull's extras carry the measures the game needs. The wheels are the game's own.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from magnific_kit import Sheet, load, pieces, simplify  # noqa: E402

SRC, OUT = sys.argv[1:3]
# scale: metres per source unit along, up and across. ground: source height of the road. wheels: arch centres along the hull (source units).
# ring: the turret ring on the roof (source x, y). tris: triangles to keep. tile: x, y, w, h on the picture.
KINDS = dict(
    mrap=dict(
        body=dict(scale=(1.15, 1.04, 1.08), ground=-1.63 / 1.04, wheels=(-1.757, 1.55), ring=(-0.79, 1.2), tris=5200, tile=(0, 0, 1024, 688)),
        turret=dict(scale=1.5, ring=(-0.365, -0.4), pivot=(0.12, -0.055), gun_from=-0.04, tris=2200, tile=(0, 688, 1024, 320)),
    ),
    apc=dict(
        body=dict(scale=(0.934, 0.86, 0.86), ground=-1.54 / 0.86, wheels=(-2.784, -1.481, 1.13, 2.386), ring=(-0.345, 1.19), tris=5200, tile=(1024, 0, 1024, 688)),
        turret=dict(scale=0.95, ring=(-0.67, -0.75), pivot=(0.4, 0.1), gun_from=0.29, tris=2400, tile=(1024, 688, 1024, 320)),
    ),
)
HELI = dict(scale=5.1, mast=(.035, .02), tris=6500, tile=(0, 1024, 1024, 496))
S = Sheet((2048, 1536))

def bake(kind, spec):
    B, T = spec['body'], spec['turret']
    s = np.array(B['scale'])
    # the hull: x (nose) to z, the source's z to -x
    pos, nor, uv, tri, img = load(f'{SRC}/{kind}-body.glb')
    of, box = pieces(pos, tri)
    small = [k for k, (a, b) in box.items() if np.max((b - a) * s) < 0.09]  # rivets and scraps
    tri = simplify(pos, nor, uv, tri[~np.isin(of, small)], B['tris'])
    p = (pos - [0, B['ground'], 0]) * s
    n = nor / s
    S.put(f'{kind}_hull', p, n, S.place(uv, B['tile']), tri)
    S.paste(img, B['tile'])
    # the turret, about its ring; the gun about its own pivot
    pos, nor, uv, tri, img = load(f'{SRC}/{kind}-turret.glb')
    of, box = pieces(pos, tri)
    size, ring, pivot = T['scale'], np.array([*T['ring'], 0]), np.array([*T['pivot'], 0])
    small = [k for k, (a, b) in box.items() if np.max(b - a) * size < 0.13]
    gun = [k for k, (a, b) in box.items() if a[0] > T['gun_from'] and b[0] > T['pivot'][0] and abs(a[2] + b[2]) < 0.45 and k not in small]
    S.paste(img, T['tile'])
    quv = S.place(uv, T['tile'])
    isgun, keep = np.isin(of, gun), ~np.isin(of, small)
    share = T['tris'] / keep.sum()
    S.put(f'{kind}_base', (pos - ring) * size, nor, quv, simplify(pos, nor, uv, tri[keep & ~isgun], int((keep & ~isgun).sum() * share)))
    S.put(f'{kind}_gun', (pos - pivot) * size, nor, quv, simplify(pos, nor, uv, tri[isgun], int(isgun.sum() * share)))
    g = S.parts[f'{kind}_gun'][0]
    tip = g[g[:, 2] > g[:, 2].max() - 0.05]
    S.extras[f'{kind}_hull'] = dict(
        wheels=[round(float(x * s[0]), 3) for x in B['wheels']], half=[round(float(np.ptp(S.parts[f'{kind}_hull'][0][:, a])) / 2, 3) for a in (2, 0)],
        turretAt=[0, round(float((B['ring'][1] - B['ground']) * s[1]), 3), round(float(B['ring'][0] * s[0]), 3)],
        gunAt=[round(float(tip[:, 0].min() + tip[:, 0].max()) / 2, 3), round(float(pivot[1] - ring[1]) * size, 3), round(float(pivot[0] - ring[0]) * size, 3)], barrel=round(float(g[:, 2].max()), 3),
    )
    g[:, 0] -= S.extras[f'{kind}_hull']['gunAt'][0]


def bake_heli():
    pos, nor, uv, tri, img = load(f'{SRC}/gunship.glb')
    of, box = pieces(pos, tri)
    k = HELI['scale']
    small = [i for i, (a, b) in box.items() if np.max(b - a) * k < 0.16 or (a[1] > .34 and a[0] > -.2 and b[0] < .2)]  # rivets, and the mast: the game's own turns
    tri = simplify(pos, nor, uv, tri[~np.isin(of, small)], HELI['tris'])
    S.put('heli', (pos - [*HELI['mast'], 0]) * k, nor, S.place(uv, HELI['tile']), tri, nose=-1)
    S.paste(img, HELI['tile'])


for kind, spec in KINDS.items():
    bake(kind, spec)
bake_heli()
S.write(OUT, 'LoYa build-armour')
