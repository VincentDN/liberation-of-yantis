#!/usr/bin/env python3
"""Bakes the Occupier half-track (Vincent, 22 Dec 2026) from our own scripted model into one small GLB that
src/efc/97h-efc-loya-halftrack.js reads: assets/scenery/loya-halftrack.glb.

  python3 -I tools/dev/loya/build-halftrack.py SOURCE.glb assets/scenery/loya-halftrack.glb

SOURCE.glb is the November 2026 half-track with a 30 mm turret (57,000 triangles, three 2K texture sets; project files,
liberation-of-yantis/halftrack/source/). What it does:
  - drops rivets, bolts and wire-thin bits, simplifies the wheels, rebuilds a track link from plain boxes
  - bakes the textures into a palette number per face: no texture ships, and the old markings (cross, number, slogan) are gone
  - adds the Occupier's red side plates with a black bar and the red turret band of the wheeled APC
  - turns the model nose to +z (as efcLmApcParts) and leaves each moving part around its own pivot, x = its axle or hinge
Vertex colour: r = palette number (PAL below, EFC_HT_PAL in 97h), g = shade (128 = 1).
Needs numpy, scipy, pillow, fast_simplification."""
import io
import json
import struct
import sys

import numpy as np
import fast_simplification
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

SRC, OUT = sys.argv[1:3]
PAL = dict(hull=0, dark=1, tyre=2, red=3, glass=4, canvas=5, lamp=6, steel=7)
blob = open(SRC, 'rb').read()
jl = struct.unpack_from('<I', blob, 12)[0]
J = json.loads(blob[20:20 + jl])
BIN = blob[28 + jl:]
NODE = {n['name']: n for n in J['nodes'] if 'name' in n}
# source (+x nose, +y up, +z right) to game (+z nose, +y up, -x right)
TURN = np.array([[0, 0, -1], [0, 1, 0], [1, 0, 0]], float)


def view(i):
    v = J['bufferViews'][i]
    o = v.get('byteOffset', 0)
    return BIN[o:o + v['byteLength']]


def acc(i):
    a = J['accessors'][i]
    t = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[a['componentType']]
    k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    return np.frombuffer(view(a['bufferView']), t, a['count'] * k, a.get('byteOffset', 0)).reshape(-1, k)


def quat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


TEX = {}


def texture(mat):
    if mat not in TEX:
        i = J['textures'][J['materials'][mat]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
        TEX[mat] = np.asarray(Image.open(io.BytesIO(view(J['images'][i]['bufferView']))).convert('RGB')).astype(float)
    return TEX[mat]


# sample points inside a face: enough that a marking never wins the median of a panel
BARY = np.array([(a, b, 1 - a - b) for a in np.linspace(.08, .84, 9) for b in np.linspace(.08, .84, 9) if a + b < .93])


def classify(rgb):
    r, g, b = rgb.T
    mx, mn = rgb.max(1), rgb.min(1)
    sat = (mx - mn) / np.maximum(mx, 1)
    out = np.full(len(rgb), PAL['hull'])
    grey = sat < .3
    out[grey] = PAL['canvas']
    out[grey & (mx < 62)] = PAL['dark']
    out[grey & (mx > 165)] = PAL['lamp']
    out[(b > r * 1.2) & (b > g)] = PAL['glass']
    out[(r > 150) & (r > 2 * g)] = PAL['red']
    return out


def load(name):
    """Welded vertices (source axes, rest rotation applied, pivot at 0), faces, palette, connected piece of each face"""
    n = NODE[name]
    p = J['meshes'][n['mesh']]['primitives'][0]
    P, F, U = acc(p['attributes']['POSITION']).astype(float), acc(p['indices']).reshape(-1, 3).astype(int), acc(p['attributes']['TEXCOORD_0'])
    im = texture(p['material'])
    h, w = im.shape[:2]
    uv = np.einsum('sk,fkc->fsc', BARY, U[F])
    rgb = np.median(im[np.clip((uv[..., 1] % 1 * h).astype(int), 0, h - 1), np.clip((uv[..., 0] % 1 * w).astype(int), 0, w - 1)], axis=1)
    k, inv = np.unique(np.round(P * 1e4).astype(int), axis=0, return_inverse=True)
    F = inv.ravel()[F]
    ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])
    F, rgb = F[ok], rgb[ok]
    e = np.r_[F[:, :2], F[:, 1:]]
    lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(k),) * 2), False)[1][F[:, 0]]
    return k / 1e4 @ quat(n.get('rotation', [0, 0, 0, 1])).T, F, classify(rgb), lab


def span(V, F, lab, c):
    return np.ptp(V[np.unique(F[lab == c])], axis=0)


def thin(P):
    return np.linalg.svd(P - P.mean(0), compute_uv=False)[-1] / np.sqrt(len(P)) < .006


def part(name, small=.13, drop=None):
    """A hard-surface part as triangles [n, 3, 3] in game axes, with palette and shade; pieces smaller than `small` go"""
    V, F, pal, lab = load(name)
    tri, col, sh = [], [], []
    for c in np.unique(lab):
        q, s = lab == c, span(V, F, lab, c)
        mid = V[np.unique(F[q])].mean(0)
        if np.linalg.norm(s) < small or (drop and drop(s, mid, np.bincount(pal[q]).argmax(), thin(V[np.unique(F[q])]))):
            continue
        tri.append(V[F[q]] @ TURN.T)
        col.append(pal[q])
        # a panel is a touch lighter or darker than its neighbour (fixed by its place)
        sh.append(np.full(q.sum(), 128 + int(round(7 * np.sin(mid @ [12.9, 78.2, 37.7])))))
    return np.concatenate(tri), np.concatenate(col), np.concatenate(sh)


def box(size, at, pal, rot=None):
    c = np.array([(x, y, z) for x in (-.5, .5) for y in (-.5, .5) for z in (-.5, .5)]) * size
    q = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    f = np.array([t for a, b, d, e in q for t in ((a, b, d), (a, d, e))])
    c = (c if rot is None else c @ rot.T) + at
    return c[f], np.full(12, PAL[pal]), np.full(12, 128)


def disc(name, faces, pal_of, small):
    """A wheel: its largest pieces, simplified to `faces` (0: as it is); pal_of(radius, |x|) gives the palette of a face"""
    V, F, _, lab = load(name)
    tri = []
    for c in np.unique(lab):
        q = lab == c
        if np.linalg.norm(span(V, F, lab, c)) < small:
            continue
        u, f = np.unique(F[q], return_inverse=True)
        f = f.reshape(-1, 3)
        if faces and len(f) > 200:
            v, f = fast_simplification.simplify(V[u].astype(np.float32), f.astype(np.int32), target_count=faces, agg=2)
        else:
            v = V[u]
        tri.append(np.asarray(v, float)[f] @ TURN.T)
    tri = np.concatenate(tri)
    m = tri.mean(1)
    return tri, np.array([PAL[pal_of(np.hypot(y, z), abs(x))] for x, y, z in m]), np.full(len(tri), 128)


def join(*parts):
    return tuple(np.concatenate(x) for x in zip(*parts))


# the old number, cross and slogan are flat pieces laid on the plates
mark = lambda s, m, p, flat: p == PAL['red'] or (flat and abs(m[2]) > .4 and p != PAL['glass'] and p != PAL['hull'])
whip = lambda s, m: s[0] > 2.5 and s[1] > 2 and s[2] < 1  # the bent whip aerial over the bonnet
hull = part('body', .15, lambda s, m, p, flat: whip(s, m) or (m[1] > 1.4 and m[0] < 1 and mark(s, m, p, flat)))
hull[1][(hull[1] == PAL['red']) & (hull[0].mean(1)[:, 1] > 1.4)] = PAL['hull']  # last specks of the number
# red side plates with a black bar, lying on the cabin's sloping side (where the old cross was)
base = hull[0]
C = base.mean(1)
N = np.cross(hull[0][:, 1] - hull[0][:, 0], hull[0][:, 2] - hull[0][:, 0])
A = np.linalg.norm(N, axis=1) / 2
N /= np.maximum(2 * A, 1e-9)[:, None]
for sx in (-1, 1):
    near = (C[:, 0] * sx > .8) & (abs(C[:, 1] - 1.85) < .45) & (abs(C[:, 2] + .6) < 1.2) & (N[:, 0] * sx > .6) & (abs(N[:, 2]) < .2)
    n = (N[near] * A[near, None]).sum(0)
    n /= np.linalg.norm(n)
    up = np.cross([0, 0, 1.], n) * sx
    up *= np.sign(up[1])
    R = np.stack([n, up, np.cross(n, up)], 1)  # a proper rotation, or the box would be inside out
    d = np.max(base[near].reshape(-1, 3) @ n)
    at = np.array([0, 1.74, -.6])
    at[0] = (d - at @ n) / n[0]
    hull = join(hull, box((.03, .3, .8), at, 'red', R), box((.045, .3, .18), at, 'dark', R))
turret = part('turret', .13, mark)
c = turret[0].mean(1)
turret[1][(c[:, 1] < .1) & (np.hypot(c[:, 0], c[:, 2]) > .72)] = PAL['red']  # the red band, on the turret ring
sight = part('sight', .05)
gun = part('gun', .06)
V = {n: np.array(NODE[n]['translation']) @ TURN.T for n in NODE if 'translation' in NODE[n]}
wheel = disc('wheell', 0, lambda r, x: 'tyre' if r > .42 else 'steel' if r > .16 else 'dark', .16)
road = disc('wheell1', 110, lambda r, x: 'tyre' if r > .24 else 'steel', .2)
sprocket = disc('sprocketl', 110, lambda r, x: 'dark' if r > .2 else 'steel', .3)
idler = disc('idlerl', 100, lambda r, x: 'dark' if r > .2 else 'steel', .2)
roller = disc('rollerl1', 44, lambda r, x: 'dark', .05)
link = join(box((.44, .03, .125), (0, 0, 0), 'dark'), box((.44, .025, .035), (0, -.022, .045), 'steel'), box((.05, .06, .05), (0, .04, 0), 'steel'))

# Track loops: link centres (y, z) in order and each link's slope, one side (the other is the same)
loop = np.array([V[f'linkl{i:02d}'] for i in range(73)])[:, 1:]
PARTS = dict(hull=hull, ramp=part('ramp', .15), hatch=part('hatch_driver', .1), turret=turret, sight=sight, gun=gun, barrel=part('gun_barrel', .1),
             wheel=wheel, road=road, sprocket=sprocket, idler=idler, roller=roller, link=link)
f3 = lambda v: [round(float(x), 4) for x in v]
extras = dict(
    ramp=f3(V['ramp']), hatches=[f3(V['hatch_driver']), f3(V['hatch_commander'])], turret=f3(V['turret']), sight=f3(V['sight']), gun=f3(V['gun']),
    muzzle=0, wheel=f3(V['steerl'] + V['wheell'] * 1.0), axle=f3(V['steerl']), road=[f3(V[f'wheell{i}']) for i in range(1, 5)], sprocket=f3(V['sprocketl']),
    idler=f3(V['idlerl']), rollers=[f3(V['rollerl1']), f3(V['rollerl2'])], trackX=round(float(V['linkl00'][0]), 4), loop=[f3(p) for p in loop],
    seats=[f3(V[f'seat{i}']) for i in range(1, 9)], exhaust=f3(V['fx_exhaust']), smoke=[f3(V['fx_smoke_l']), f3(V['fx_smoke_r'])],
)

chunks, views, accs, nodes, meshes, off = [], [], [], [], [], 0


def put(a, kind, target, **kw):
    global off
    raw = a.tobytes()
    raw += b'\0' * (-len(raw) % 4)
    views.append(dict(buffer=0, byteOffset=off, byteLength=len(raw), target=target))
    accs.append(dict(bufferView=len(views) - 1, componentType={'f': 5126, 'B': 5121, 'H': 5123}[a.dtype.char], count=len(a) if kind != 'SCALAR' else a.size, type=kind, **kw))
    chunks.append(raw)
    off += len(raw)
    return len(accs) - 1


total = 0
for name, (tri, pal, sh) in PARTS.items():
    if name == 'barrel':  # rest rotation leaves the bore along the gun's own axis
        extras['muzzle'] = round(float(tri[..., 2].max()), 4)
    v = np.c_[np.round(tri.reshape(-1, 3), 4), np.repeat(pal, 3), np.repeat(sh, 3)]
    u, ix = np.unique(v, axis=0, return_inverse=True)
    pos = u[:, :3].astype(np.float32)
    c = np.zeros((len(u), 4), np.uint8)
    c[:, 0], c[:, 1], c[:, 3] = u[:, 3], u[:, 4], 255
    at = dict(POSITION=put(pos, 'VEC3', 34962, min=pos.min(0).tolist(), max=pos.max(0).tolist()), COLOR_0=put(c, 'VEC4', 34962, normalized=True))
    meshes.append(dict(name=name, primitives=[dict(attributes=at, indices=put(ix.ravel().astype(np.uint16), 'SCALAR', 34963))]))
    nodes.append(dict(name=name, mesh=len(meshes) - 1))
    count = {'hatch': 2, 'wheel': 2, 'road': 8, 'sprocket': 2, 'idler': 2, 'roller': 4, 'link': 146}.get(name, 1)
    total += count * len(tri)
    print(f'{name:9} {len(tri):5} tris x{count:<4} {np.ptp(tri.reshape(-1, 3), 0).round(2)}')
nodes[0]['extras'] = extras
js = json.dumps(dict(asset=dict(version='2.0', generator='LoYa build-halftrack'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes,
                     meshes=meshes, accessors=accs, bufferViews=views, buffers=[dict(byteLength=off)]), separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
b = b''.join(chunks)
open(OUT, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(b)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(b), 0x4E4942) + b)
print('total', total, 'triangles,', 28 + len(js) + len(b), 'bytes; muzzle', extras['muzzle'])
