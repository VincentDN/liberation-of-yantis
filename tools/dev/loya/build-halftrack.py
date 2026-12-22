#!/usr/bin/env python3
"""Bakes the Occupier half-track (Vincent, 22 Dec 2026) from our own scripted model into one small GLB that
src/efc/97h-efc-loya-halftrack.js reads: assets/scenery/loya-halftrack.glb.

  python3 -I tools/dev/loya/build-halftrack.py SOURCE.glb assets/scenery/loya-halftrack.glb

SOURCE.glb is the November 2026 half-track with a 30 mm turret (57,000 triangles, three 2K texture sets; project files,
liberation-of-yantis/halftrack/source/). What it does:
  - drops rivets, bolts and wire-thin bits, simplifies the wheels, rebuilds a track link from plain boxes
  - turns the textures into a palette number per face; the old markings (cross, number, slogan) are gone
  - builds the turret anew after Vincent's concept painting (Puma-style: low angled cheeks, 30 mm in a perforated sleeve)
  - paints one small camouflage texture after the same painting: red-brown, olive and sand, with sand and brown dots;
    97h lays it on the painted faces, everything else stays a flat colour
  - adds the Occupier's red side plates with a black bar of the wheeled APC
  - turns the model nose to +z (as efcLmApcParts) and leaves each moving part around its own pivot, x = its axle or hinge
Vertex colour: r = palette number (PAL below, EFC_HT_PAL in 97h), g = shade (128 = 1).
Needs numpy, scipy, pillow, fast_simplification, mapbox_earcut."""
import io
import json
import struct
import sys

import mapbox_earcut
import numpy as np
import fast_simplification
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import ConvexHull
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

SRC, OUT = sys.argv[1:3]
PAL = dict(hull=0, dark=1, tyre=2, red=3, glass=4, canvas=5, lamp=6, steel=7, hub=8, gun=9)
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
mark = lambda s, m, p, flat: p == PAL['red'] or (flat and s[1] < .8 and abs(m[2]) > .4 and p != PAL['glass'] and p != PAL['hull'])
roll = lambda s, m: 1.8 < s[0] < 2.1 and s[1] < .3 and abs(m[2]) > .9 and m[1] > 2.2  # canvas rolls on the roof: not in the painting
hull = part('body', .15, lambda s, m, p, flat: roll(s, m) or (m[1] > 1.4 and m[0] < 1 and mark(s, m, p, flat)))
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


# ---------- Turret, after the concept painting: about its ring, +z ahead, +x left ----------
def solid(points, pal):
    """Convex block round the points"""
    P = np.array(points, float)
    H = ConvexHull(P)
    t = P[H.simplices]
    flip = np.einsum('ij,ij->i', np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), H.equations[:, :3]) < 0
    t[flip] = t[flip][:, ::-1]
    return t, np.full(len(t), PAL[pal]), np.full(len(t), 128)


def tube(r0, r1, a, b, pal, n=8):
    """Closed cylinder or cone from a to b"""
    a, b = np.array(a, float), np.array(b, float)
    d = (b - a) / np.linalg.norm(b - a)
    u = np.cross(d, [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0])
    u /= np.linalg.norm(u)
    w = np.cross(d, u)
    ring = [np.cos(t) * u + np.sin(t) * w for t in (np.arange(n) + .5) * 2 * np.pi / n]
    return solid([a + r * r0 for r in ring] + [b + r * r1 for r in ring], pal)


def both(f):
    """The part on both sides (s = 1 left, -1 right)"""
    return join(f(1), f(-1))


def plate(outline, holes, x, side, pal):
    """Flat plate in the z-y plane at x, looking to side, with round holes (z, y, r) right through"""
    rings = [np.array(outline, float)] + [np.array([(z + r * np.cos(t), y + r * np.sin(t)) for t in (np.arange(8) + .5) * np.pi / 4]) for z, y, r in holes]
    P = np.concatenate(rings)
    f = mapbox_earcut.triangulate_float64(P, np.cumsum([len(r) for r in rings])).reshape(-1, 3)
    t = np.c_[np.full(len(P), x), P[:, 1], P[:, 0]][f]
    n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])[:, 0]
    t[n * side < 0] = t[n * side < 0][:, ::-1]
    return t, np.full(len(t), PAL[pal]), np.full(len(t), 128)


def cheek(s):  # tucked in below, widest halfway, sloping in to the gun's slot; a fin rises behind
    q = lambda *P: [(x * s, y, z) for x, y, z in P]
    return join(
        solid(q((.2, 0, .8), (.55, 0, .86), (.84, 0, .3), (.86, 0, -.5), (.6, 0, -.85), (.2, 0, -.85), (.22, .2, 1.08), (.64, .2, 1.02), (1.03, .22, .34), (1.05, .24, -.52), (.76, .22, -.95),
                (.24, .44, .62), (.56, .46, .5), (.8, .46, .1), (.82, .46, -.55), (.24, .46, -.9)), 'hull'),
        solid(q((.34, .44, .22), (.8, .45, .1), (.9, .38, -.5), (.76, .36, -.92), (.32, .44, -.9), (.62, .92, -.42), (.42, .95, -.36), (.42, .92, -.78), (.62, .88, -.74)), 'hull'),
        *[tube(.075, .075, (s * (.5 + .1 * i), .53 + .035 * (i % 2), .2 - .06 * i), (s * (.6 + .15 * i), .72 + .035 * (i % 2), .5 - .1 * i), 'dark', 7) for i in range(3)],  # smoke launchers
        *[tube(.07, .07, (s * (.72 + .05 * i), .62 - .06 * i, -.98 - .13 * i), (s * (.98 + .05 * i), .84 - .06 * i, -.86 - .13 * i), 'dark', 7) for i in range(3)],
        box((.34, .32, .46), (s * .74, .42, -1.24), 'steel'), box((.36, .04, .48), (s * .74, .6, -1.24), 'dark'))


turret = join(
    tube(.9, .9, (0, -.04, 0), (0, .03, 0), 'dark', 14), both(cheek),
    solid([(x, y, z) for x in (-.25, .25) for y, z in ((0, .8), (0, -.85), (.24, .95), (.3, -.85))], 'hull'),  # floor of the slot
    solid([(x * w, y, z) for x in (-1, 1) for w, y, z in ((.5, .2, -.8), (.56, .24, -1.6), (.5, .74, -.8), (.56, .7, -1.6), (.44, .82, -1.0), (.46, .8, -1.5))], 'hull'),  # bustle
    box((.8, .05, .06), (0, .86, -1.5), 'dark'), box((.3, .22, .1), (.2, .46, -1.65), 'dark'), box((.3, .22, .1), (-.2, .46, -1.65), 'dark'),
    box((.17, .26, .2), (.36, .58, .52), 'hull'), box((.12, .15, .02), (.36, .6, .625), 'glass'),  # the small sight beside the gun
    tube(.035, .03, (.46, .76, -1.3), (.46, 1.0, -1.3), 'dark', 6), tube(.012, .005, (.46, 1.0, -1.3), (.49, 2.75, -1.42), 'dark', 4),
    tube(.022, .02, (-.46, .76, -1.3), (-.46, .9, -1.3), 'dark', 6), tube(.01, .005, (-.46, .9, -1.3), (-.48, 2.1, -1.38), 'dark', 4))
# the commander's sight over the slot, about its own post
sight = join(tube(.09, .08, (0, 0, 0), (0, .1, 0), 'dark'), solid([(x, y, z) for x in (-.15, .15) for y, z in ((.1, .16), (.1, -.14), (.17, -.22), (.38, -.2), (.43, -.1), (.43, .16))], 'hull'),
             box((.24, .25, .03), (0, .27, .165), 'dark'), box((.15, .16, .02), (0, .27, .182), 'glass'))
# mantlet: a rounded box on the trunnions; then the sleeve with its row of holes, the barrel and the brake, which recoil
gun = join(solid([(x * w, y, z) for x in (-1, 1) for w, y, z in ((.19, -.2, -.5), (.19, .2, -.5), (.21, -.22, .1), (.21, .22, .1), (.17, -.19, .42), (.17, .19, .42), (.12, .27, -.4), (.12, .28, .1))], 'gun'),
           box((.44, .1, .28), (0, .06, -.02), 'hull'))
SL = (.36, 2.02)  # the sleeve's length; its height and width shrink ahead
top, bot, wide = (lambda z: .19 - .1 * (z - SL[0]) / 1.66), (lambda z: -.21 + .13 * (z - SL[0]) / 1.66), .06
holes = [(.62 + .19 * i - .006 * i * i, .004 + .003 * i, .078 - .0065 * i) for i in range(8)]
side = [(SL[0], bot(SL[0])), (SL[1], bot(SL[1])), (SL[1], top(SL[1])), (SL[0], top(SL[0]))]
shell = lambda s: join(plate(side, holes, s * wide, s, 'gun'), plate(side, holes, s * (wide - .02), -s, 'dark'))
strip = lambda f, y: solid([(x, f(z) + d, z) for x in (-wide, wide) for z in SL for d in (0, y)], 'gun')
barrel = join(both(shell), strip(top, .02), strip(bot, -.02), box((.12, .19, .03), (0, .005, SL[1]), 'gun'), box((.12, .42, .03), (0, -.01, SL[0]), 'gun'),
              tube(.024, .024, (0, .01, .4), (0, .01, 2.0), 'dark', 6), tube(.07, .055, (0, .01, 2.0), (0, .01, 2.16), 'gun'), tube(.042, .038, (0, .01, 2.14), (0, .01, 2.62), 'dark'),
              tube(.055, .055, (0, .01, 2.3), (0, .01, 2.36), 'dark'), tube(.06, .068, (0, .01, 2.58), (0, .01, 2.7), 'dark'), tube(.05, .05, (0, .01, 2.7), (0, .01, 2.76), 'dark'), tube(.068, .066, (0, .01, 2.76), (0, .01, 2.88), 'dark'))


# ---------- Camouflage: 7.4 m by 3.7 m, runs on lengthwise; a white strip along v = 1 for unpainted faces ----------
def camo(w=1536, h=768, metres=7.4, seed=11):
    rnd = np.random.default_rng(seed)
    k = w / metres

    def field(size, stretch):
        f = gaussian_filter(rnd.standard_normal((h, w)), (size * k, size * stretch * k), mode=('reflect', 'wrap'))
        f += .35 * gaussian_filter(rnd.standard_normal((h, w)), (size * k * .3, size * k * .36), mode=('reflect', 'wrap')) * f.std() / .03 * .03
        return f
    brown, green, sand = (np.array(c, float) for c in ((0x3d, 0x22, 0x18), (0x2f, 0x31, 0x20), (0x5e, 0x4d, 0x33)))
    fs, fg = field(.125, 1.6), field(.15, 1.5)
    soft = lambda f, q: np.clip((f - np.quantile(f, q)) / (f.std() * .09) + .5, 0, 1)[..., None]
    img = brown + (green - brown) * soft(fg, .66)
    s = soft(fs, .78)
    img = img + (sand - img) * s
    on = s[..., 0] > .5
    done = []
    for _ in range(9000):  # dots: sand on the dark colours, brown on sand; loose, never touching
        x, y, r = rnd.uniform(0, w), rnd.uniform(0, h), rnd.choice([.016, .022, .03, .038], p=[.2, .35, .3, .15]) * k
        if len(done) and min((min(abs(x - a), w - abs(x - a)) ** 2 + (y - b) ** 2) ** .5 for a, b in done) < rnd.uniform(.11, .3) * k:
            continue
        done.append((x, y))
        q = r * rnd.uniform(.75, 1)
        gx, gy = np.arange(int(x - r) - 2, int(x + r) + 4), np.arange(max(0, int(y - r) - 2), min(h, int(y + r) + 4))
        m = np.clip((1 - np.hypot((gx - x)[None] / r, (gy - y)[:, None] / q)) * r, 0, 1)[..., None]
        spot = np.ix_(gy, gx % w)
        img[spot] += ((brown if on[int(y), int(x)] else sand * 1.15) - img[spot]) * m
        if len(done) > 620:
            break
    img *= 1 + .05 * gaussian_filter(rnd.standard_normal((h, w)), 9, mode='wrap')[..., None] * 9  # worn, uneven paint
    img[int(h * .97):] = 255
    out = io.BytesIO()
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(out, 'JPEG', quality=86, subsampling=0)
    return out.getvalue()


V = {n: np.array(NODE[n]['translation']) @ TURN.T for n in NODE if 'translation' in NODE[n]}
wheel = disc('wheell', 0, lambda r, x: 'tyre' if r > .42 else 'hub' if r > .16 else 'dark', .16)
x0 = wheel[0][..., 0].max()
wheel = join(wheel, tube(.36, .2, (x0 - .2, 0, 0), (x0 - .1, 0, 0), 'hub', 12), tube(.13, .1, (x0 - .1, 0, 0), (x0 - .03, 0, 0), 'steel', 8))  # the dished hub of the painting
road = disc('wheell1', 110, lambda r, x: 'tyre' if r > .24 else 'hub', .2)
sprocket = disc('sprocketl', 110, lambda r, x: 'dark' if r > .2 else 'steel', .3)
idler = disc('idlerl', 100, lambda r, x: 'dark' if r > .2 else 'steel', .2)
roller = disc('rollerl1', 44, lambda r, x: 'dark', .05)
link = join(box((.44, .03, .125), (0, 0, 0), 'dark'), box((.44, .025, .035), (0, -.022, .045), 'steel'), box((.05, .06, .05), (0, .04, 0), 'steel'))

# Track loops: link centres (y, z) in order and each link's slope, one side (the other is the same)
loop = np.array([V[f'linkl{i:02d}'] for i in range(73)])[:, 1:]
PARTS = dict(hull=hull, ramp=part('ramp', .15), hatch=part('hatch_driver', .1), turret=turret, sight=sight, gun=gun, barrel=barrel,
             wheel=wheel, road=road, sprocket=sprocket, idler=idler, roller=roller, link=link)
f3 = lambda v: [round(float(x), 4) for x in v]
extras = dict(
    ramp=f3(V['ramp']), hatches=[f3(V['hatch_driver']), f3(V['hatch_commander'])], turret=f3(V['turret']), sight=[.2, .74, -.1], gun=[0, .5, .3],
    muzzle=2.88, wheel=f3(V['steerl'] + V['wheell'] * 1.0), axle=f3(V['steerl']), road=[f3(V[f'wheell{i}']) for i in range(1, 5)], sprocket=f3(V['sprocketl']),
    idler=f3(V['idlerl']), rollers=[f3(V['rollerl1']), f3(V['rollerl2'])], trackX=round(float(V['linkl00'][0]), 4), loop=[f3(p) for p in loop],
    seats=[f3(V[f'seat{i}']) for i in range(1, 9)], exhaust=f3(V['fx_exhaust']),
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
jpg = camo()
views.append(dict(buffer=0, byteOffset=off, byteLength=len(jpg)))
chunks.append(jpg + b'\0' * (-len(jpg) % 4))
off += len(chunks[-1])
for m in meshes:
    m['primitives'][0]['material'] = 0
js = json.dumps(dict(asset=dict(version='2.0', generator='LoYa build-halftrack'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes,
                     meshes=meshes, images=[dict(mimeType='image/jpeg', bufferView=len(views) - 1)], samplers=[dict(wrapS=10497, wrapT=33071)], textures=[dict(source=0, sampler=0)],
                     materials=[dict(name='camo', pbrMetallicRoughness=dict(baseColorTexture=dict(index=0)))], accessors=accs, bufferViews=views, buffers=[dict(byteLength=off)]), separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
b = b''.join(chunks)
open(OUT, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(b)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(b), 0x4E4942) + b)
print('total', total, 'triangles,', 28 + len(js) + len(b), 'bytes; muzzle', extras['muzzle'])
