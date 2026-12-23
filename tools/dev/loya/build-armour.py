#!/usr/bin/env python3
"""Bakes the Occupier's MRAP and wheeled APC (made in Magnific, 23 Dec 2026) into assets/scenery/loya-armour.glb for 97o-efc-loya-armour-models.js.

  pip install numpy scipy pillow meshoptimizer
  python3 tools/dev/loya/build-armour.py <folder with mrap-body.glb, mrap-turret.glb, apc-body.glb, apc-turret.glb> assets/scenery/loya-armour.glb

The folder is project files liberation-of-yantis/magnific-models/glb. Each source is one mesh with one 2048 picture and its nose to +x.
Out: per vehicle `<kind>_hull`, `<kind>_base` (the turret, about its ring) and `<kind>_gun` (what tilts, about its pivot), nose to +z, wheels
on y 0, all on one 2048 x 1024 picture; the hull's extras carry the measures the game needs. The wheels are the game's own.
"""
import ctypes
import io
import json
import struct
import sys
import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from meshoptimizer.simplifier import lib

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
SIZE, WHITE = (2048, 1024), 1008  # below WHITE the picture is plain white, for parts that only have a vertex colour


def load(name):
    b = open(f'{SRC}/{name}.glb', 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j, blob = json.loads(b[20:20 + n]), b[28 + n:]
    prim, node = j['meshes'][0]['primitives'][0], j['nodes'][0]

    def get(i):
        a = j['accessors'][i]
        v = j['bufferViews'][a['bufferView']]
        kind = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]
        width = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        return np.frombuffer(blob, kind, a['count'] * width, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, width)

    m = np.array(node.get('matrix', np.eye(4).ravel()), float).reshape(4, 4).T
    at = prim['attributes']
    pos = get(at['POSITION']) @ m[:3, :3].T + m[:3, 3]
    nor = get(at['NORMAL']) @ np.linalg.inv(m[:3, :3])
    tex = j['materials'][prim['material']]['pbrMetallicRoughness']['baseColorTexture']['index']
    v = j['bufferViews'][j['images'][j['textures'][tex]['source']]['bufferView']]
    o = v.get('byteOffset', 0)
    img = Image.open(io.BytesIO(blob[o:o + v['byteLength']])).convert('RGB')
    return pos, nor, get(at['TEXCOORD_0']).astype(float), get(prim['indices']).reshape(-1, 3).astype(np.uint32), img


def pieces(pos, tri):
    """The separate piece every triangle belongs to, and each piece's box"""
    _, w = np.unique(pos.round(4), axis=0, return_inverse=True)
    j = w.ravel()[tri]
    e = np.r_[j[:, :2], j[:, 1:]]
    n, label = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (j.max() + 1,) * 2), directed=False)
    of = label[j[:, 0]]
    box = {k: (pos[tri[of == k]].reshape(-1, 3).min(0), pos[tri[of == k]].reshape(-1, 3).max(0)) for k in np.unique(of)}
    return of, box


def simplify(pos, nor, uv, tri, want):
    if len(tri) <= want:
        return tri
    out, ix, p = np.zeros(tri.size, np.uint32), np.ascontiguousarray(tri.ravel(), np.uint32), np.ascontiguousarray(pos, np.float32)
    extra, weight = np.ascontiguousarray(np.c_[nor, uv], np.float32), np.array([.25, .25, .25, 1.5, 1.5], np.float32)
    # the library itself: the package's own wrapper leaves its argument types undeclared and fails on the numbers
    f, size, real, ptr = lib.meshopt_simplifyWithAttributes, ctypes.c_size_t, ctypes.c_float, ctypes.c_void_p
    f.restype, f.argtypes = size, [ptr, ptr, size, ptr, size, size, ptr, size, ptr, size, ptr, size, real, ctypes.c_uint, ptr]
    n = f(out.ctypes.data, ix.ctypes.data, len(ix), p.ctypes.data, len(p), 12, extra.ctypes.data, 20, weight.ctypes.data, 5, None, want * 3, 0.03, 0, None)
    return out[:n].reshape(-1, 3)


def place(uv, tile):
    x, y, w, h = tile
    return np.c_[(x + 2 + np.clip(uv[:, 0], 0, 1) * (w - 4)) / SIZE[0], (y + 2 + np.clip(uv[:, 1], 0, 1) * (h - 4)) / SIZE[1]]


sheet, parts, extras = Image.new('RGB', SIZE, (255, 255, 255)), {}, {}


def bake(kind, spec):
    B, T = spec['body'], spec['turret']
    s = np.array(B['scale'])
    # the hull: x (nose) to z, the source's z to -x
    pos, nor, uv, tri, img = load(f'{kind}-body')
    of, box = pieces(pos, tri)
    small = [k for k, (a, b) in box.items() if np.max((b - a) * s) < 0.09]  # rivets and scraps
    tri = simplify(pos, nor, uv, tri[~np.isin(of, small)], B['tris'])
    p = (pos - [0, B['ground'], 0]) * s
    n = nor / s
    put(f'{kind}_hull', p, n, place(uv, B['tile']), tri)
    paste(img, B['tile'])
    # the turret, about its ring; the gun about its own pivot
    pos, nor, uv, tri, img = load(f'{kind}-turret')
    of, box = pieces(pos, tri)
    size, ring, pivot = T['scale'], np.array([*T['ring'], 0]), np.array([*T['pivot'], 0])
    small = [k for k, (a, b) in box.items() if np.max(b - a) * size < 0.13]
    gun = [k for k, (a, b) in box.items() if a[0] > T['gun_from'] and b[0] > T['pivot'][0] and abs(a[2] + b[2]) < 0.45 and k not in small]
    paste(img, T['tile'])
    quv = place(uv, T['tile'])
    isgun, keep = np.isin(of, gun), ~np.isin(of, small)
    share = T['tris'] / keep.sum()
    put(f'{kind}_base', (pos - ring) * size, nor, quv, simplify(pos, nor, uv, tri[keep & ~isgun], int((keep & ~isgun).sum() * share)))
    put(f'{kind}_gun', (pos - pivot) * size, nor, quv, simplify(pos, nor, uv, tri[isgun], int(isgun.sum() * share)))
    g = parts[f'{kind}_gun'][0]
    tip = g[g[:, 2] > g[:, 2].max() - 0.05]
    extras[kind] = dict(
        wheels=[round(float(x * s[0]), 3) for x in B['wheels']], half=[round(float(np.ptp(parts[f'{kind}_hull'][0][:, a])) / 2, 3) for a in (2, 0)],
        turretAt=[0, round(float((B['ring'][1] - B['ground']) * s[1]), 3), round(float(B['ring'][0] * s[0]), 3)],
        gunAt=[round(float(tip[:, 0].min() + tip[:, 0].max()) / 2, 3), round(float(pivot[1] - ring[1]) * size, 3), round(float(pivot[0] - ring[0]) * size, 3)], barrel=round(float(g[:, 2].max()), 3),
    )
    g[:, 0] -= extras[kind]['gunAt'][0]


def paste(img, tile):
    """The picture, darker and a little stronger in colour: under the game's sun the paint would wash out beside the half-track's"""
    x, y, w, h = tile
    a = 0.88 * (np.asarray(img.resize((w, h), Image.LANCZOS), np.float32) / 255) ** 1.4
    grey = a.mean(2, keepdims=True)
    sheet.paste(Image.fromarray((np.clip(grey + (a - grey) * 1.35, 0, 1) * 255).astype(np.uint8)), (x, y))


def put(name, p, n, uv, tri):
    used, ix = np.unique(tri, return_inverse=True)
    q = np.c_[-p[used, 2], p[used, 1], p[used, 0]]
    m = np.c_[-n[used, 2], n[used, 1], n[used, 0]]
    m /= np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)
    parts[name] = [q.round(4).astype(np.float32), m, uv[used], ix.reshape(-1, 3)]


for kind, spec in KINDS.items():
    bake(kind, spec)

chunks, views, accs, nodes, meshes, off = [], [], [], [], [], 0


def write(raw, **kw):
    global off
    views.append(dict(buffer=0, byteOffset=off, byteLength=len(raw), **kw))
    chunks.append(raw + b'\0' * (-len(raw) % 4))
    off += len(chunks[-1])
    return len(views) - 1


def acc(a, kind, target, **kw):
    code = {'f': 5126, 'b': 5120, 'H': 5123}[a.dtype.char]
    accs.append(dict(bufferView=write(a.tobytes(), target=target, **({'byteStride': a.strides[0]} if target == 34962 else {})), componentType=code, count=len(a), type=kind, **kw))
    return len(accs) - 1


for name, (p, n, uv, tri) in parts.items():
    nb = np.zeros((len(p), 4), np.int8)
    nb[:, :3] = np.round(n * 127)
    at = dict(POSITION=acc(p, 'VEC3', 34962, min=p.min(0).tolist(), max=p.max(0).tolist()), NORMAL=acc(nb, 'VEC3', 34962, normalized=True),
              TEXCOORD_0=acc(np.round(uv * 65535).astype(np.uint16), 'VEC2', 34962, normalized=True))
    meshes.append(dict(name=name, primitives=[dict(attributes=at, indices=acc(tri.ravel().astype(np.uint16), 'SCALAR', 34963), material=0)]))
    nodes.append(dict(name=name, mesh=len(meshes) - 1))
    kind, part = name.split('_')
    if part == 'hull':
        nodes[-1]['extras'] = extras[kind]
    print(f'{name:10} {len(tri):5} tris {len(p):5} points, {np.ptp(p, 0).round(2)} from {p.min(0).round(2)}')
jpg = io.BytesIO()
sheet.save(jpg, 'JPEG', quality=84)
picture = write(jpg.getvalue())
js = json.dumps(dict(
    asset=dict(version='2.0', generator='LoYa build-armour'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0,
    scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, images=[dict(mimeType='image/jpeg', bufferView=picture)],
    samplers=[dict(wrapS=33071, wrapT=33071)], textures=[dict(source=0, sampler=0)],
    materials=[dict(name='armour', pbrMetallicRoughness=dict(baseColorTexture=dict(index=0)))], accessors=accs, bufferViews=views, buffers=[dict(byteLength=off)],
), separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
b = b''.join(chunks)
open(OUT, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(b)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(b), 0x4E4942) + b)
print(28 + len(js) + len(b), 'bytes, picture', len(jpg.getvalue()), '\n', json.dumps(extras, indent=1))
