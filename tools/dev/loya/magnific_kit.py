"""Shared by build-armour.py and build-village-props.py: reads the models made in Magnific (one mesh, one picture, nose to +x), and writes many
parts on one picture as a small GLB. Needs numpy, scipy, pillow and meshoptimizer."""
import ctypes
import io
import json
import struct

import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from meshoptimizer.simplifier import lib


def load(path):
    """Points, normals, uv, triangles and picture of a model"""
    b = open(path, 'rb').read()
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


def simplify(pos, nor, uv, tri, want, error=0.03):
    """Fewer triangles, keeping the picture and the edges in place"""
    if len(tri) <= want:
        return tri
    out, ix, p = np.zeros(tri.size, np.uint32), np.ascontiguousarray(tri.ravel(), np.uint32), np.ascontiguousarray(pos, np.float32)
    extra, weight = np.ascontiguousarray(np.c_[nor, uv], np.float32), np.array([.25, .25, .25, 1.5, 1.5], np.float32)
    # the library itself: the package's own wrapper leaves its argument types undeclared and fails on the numbers
    f, size, real, ptr = lib.meshopt_simplifyWithAttributes, ctypes.c_size_t, ctypes.c_float, ctypes.c_void_p
    f.restype, f.argtypes = size, [ptr, ptr, size, ptr, size, size, ptr, size, ptr, size, ptr, size, real, ctypes.c_uint, ptr]
    n = f(out.ctypes.data, ix.ctypes.data, len(ix), p.ctypes.data, len(p), 12, extra.ctypes.data, 20, weight.ctypes.data, 5, None, want * 3, error, 0, None)
    return out[:n].reshape(-1, 3)


class Sheet:
    """The parts and their one picture. white: from this row down the picture is plain white, for parts that only have a vertex colour"""

    def __init__(self, size, dark=0.88, power=1.4, colour=1.35):
        self.size, self.grade = size, (dark, power, colour)
        self.img, self.parts, self.extras = Image.new('RGB', size, (255, 255, 255)), {}, {}

    def place(self, uv, tile):
        x, y, w, h = tile
        return np.c_[(x + 2 + np.clip(uv[:, 0], 0, 1) * (w - 4)) / self.size[0], (y + 2 + np.clip(uv[:, 1], 0, 1) * (h - 4)) / self.size[1]]

    def paste(self, img, tile):
        """The picture, darker and a little stronger in colour: under the game's sun the paint would wash out"""
        x, y, w, h = tile
        dark, power, colour = self.grade
        a = dark * (np.asarray(img.resize((w, h), Image.LANCZOS), np.float32) / 255) ** power
        grey = a.mean(2, keepdims=True)
        self.img.paste(Image.fromarray((np.clip(grey + (a - grey) * colour, 0, 1) * 255).astype(np.uint8)), (x, y))

    def put(self, name, p, n, uv, tri, nose=1):
        """One part; the source's nose (+x) goes to +z, or to -z with nose=-1"""
        used, ix = np.unique(tri, return_inverse=True)
        q = np.c_[-p[used, 2] * nose, p[used, 1], p[used, 0] * nose]
        m = np.c_[-n[used, 2] * nose, n[used, 1], n[used, 0] * nose]
        m /= np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)
        self.parts[name] = [q.round(4).astype(np.float32), m, uv[used], ix.reshape(-1, 3)]

    def write(self, out, generator, quality=84):
        chunks, views, accs, nodes, meshes = [], [], [], [], []

        def view(raw, **kw):
            views.append(dict(buffer=0, byteOffset=sum(map(len, chunks)), byteLength=len(raw), **kw))
            chunks.append(raw + b'\0' * (-len(raw) % 4))
            return len(views) - 1

        def acc(a, kind, target, **kw):
            code = {'f': 5126, 'b': 5120, 'H': 5123}[a.dtype.char]
            accs.append(dict(bufferView=view(a.tobytes(), target=target, **({'byteStride': a.strides[0]} if target == 34962 else {})), componentType=code, count=len(a), type=kind, **kw))
            return len(accs) - 1

        for name, (p, n, uv, tri) in self.parts.items():
            nb = np.zeros((len(p), 4), np.int8)
            nb[:, :3] = np.round(n * 127)
            at = dict(POSITION=acc(p, 'VEC3', 34962, min=p.min(0).tolist(), max=p.max(0).tolist()), NORMAL=acc(nb, 'VEC3', 34962, normalized=True),
                      TEXCOORD_0=acc(np.round(uv * 65535).astype(np.uint16), 'VEC2', 34962, normalized=True))
            meshes.append(dict(name=name, primitives=[dict(attributes=at, indices=acc(tri.ravel().astype(np.uint16), 'SCALAR', 34963), material=0)]))
            nodes.append(dict(name=name, mesh=len(meshes) - 1))
            if name in self.extras:
                nodes[-1]['extras'] = self.extras[name]
            print(f'{name:14} {len(tri):5} tris {len(p):5} points, {np.ptp(p, 0).round(2)} from {p.min(0).round(2)}')
        jpg = io.BytesIO()
        self.img.save(jpg, 'JPEG', quality=quality)
        picture = view(jpg.getvalue())
        b = b''.join(chunks)
        js = json.dumps(dict(
            asset=dict(version='2.0', generator=generator), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0,
            scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, images=[dict(mimeType='image/jpeg', bufferView=picture)],
            samplers=[dict(wrapS=33071, wrapT=33071)], textures=[dict(source=0, sampler=0)],
            materials=[dict(name='sheet', pbrMetallicRoughness=dict(baseColorTexture=dict(index=0)))], accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(b))],
        ), separators=(',', ':')).encode()
        js += b' ' * (-len(js) % 4)
        open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(b)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(b), 0x4E4942) + b)
        print(28 + len(js) + len(b), 'bytes, picture', len(jpg.getvalue()))
