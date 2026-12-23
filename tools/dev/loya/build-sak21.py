"""The SAK-21 for the game (18m-efc-loya-sak21.js), from "Low-Poly SAK-21" by TastyTony (CC BY 4.0,
https://sketchfab.com/3d-models/low-poly-sak-21-a63b9da9df36450e88a777c4e6110380).
The file's skeleton is read out at rest, its two attachments (the reflex sight and the vertical grip) are left out, and what remains is cut
into its loose pieces and put together again as one node per piece the workbench or an animation handles, in gun metres (muzzle -z), one
material per role. Nothing is redrawn: every face is the author's.

    python3 tools/dev/loya/build-sak21.py low-poly_sak-21.glb assets/guns/sak21.glb        (needs numpy)
"""
import json, struct, sys
import numpy as np

S, OY, OZ = 0.19, -0.035, -0.0746  # metres per file unit; the grip lands on the M4's hand place, the bore at y 0.047
ATTACHMENTS = {'Cube.001', 'Cylinder.001'}  # reflex sight, vertical grip: whole nodes of the file
ROLE = {'Material.014': 'black', 'Material.012': 'black', 'bullet': 'copper', 'casing': 'brass', 'Material.015': 'cover', 'material_0': 'metal',
        'Material.011': 'lower', 'Material.016': 'grip'}
# loose pieces by the middle of their box in the file's units [x, y, z], and the node they go to; what is not listed is the body
PIECES = {
    'handguard': [(0.99, 0.51, 0), (0.73, 0.32, 0), (0.59, 0.37, 0)],
    'barrel': [(1.29, 0.43, 0)],
    'muzzle': [(2.24, 0.43, 0)],
    'bolt': [(0.32, 0.43, 0), (0.42, 0.49, 0.14), (0.11, 0.53, 0)],
    'trigger': [(-0.44, 0.145, 0)],
    'grip': [(-0.71, -0.12, 0)],
    'stock': [(-1.09, 0.355, 0), (-1.07, 0.354, -0.07), (-1.04, 0.345, -0.015), (-2.25, 0.12, 0), (-1.66, 0.41, 0), (-2.21, 0.12, 0),
              (-1.905, 0.43, 0), (-1.43, 0.43, 0), (-1.67, 0.43, 0), (-2.14, 0.125, 0)],
}
TYPES = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
WIDTH = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def local(node):
    if 'matrix' in node: return np.array(node['matrix']).reshape(4, 4).T
    x, y, z, w = node.get('rotation', [0, 0, 0, 1])
    m = np.eye(4)
    m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                          [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(node.get('scale', [1, 1, 1]))
    m[:3, 3] = node.get('translation', [0, 0, 0])
    return m


def read(path):
    """Every mesh of the file at rest: material name, bone of each vertex, places, normals, faces; attachments left out"""
    raw = open(path, 'rb').read()
    n = struct.unpack_from('<I', raw, 12)[0]
    j, data = json.loads(raw[20:20 + n]), raw[28 + n:]

    def acc(i):
        a = j['accessors'][i]
        v, t, w = j['bufferViews'][a['bufferView']], np.dtype(TYPES[a['componentType']]), WIDTH[a['type']]
        at, stride = v.get('byteOffset', 0) + a.get('byteOffset', 0), v.get('byteStride') or t.itemsize * w
        return np.array([np.frombuffer(data, t, w, at + k * stride) for k in range(a['count'])])
    world = {}

    def walk(i, parent, out):
        node = j['nodes'][i]
        out = out or node.get('name') in ATTACHMENTS
        world[i] = (parent @ local(node), out)
        for c in node.get('children', []): walk(c, world[i][0], out)
    for r in j['scenes'][j.get('scene', 0)]['nodes']: walk(r, np.eye(4), False)
    for i, node in enumerate(j['nodes']):
        if 'mesh' not in node or world[i][1]: continue
        for p in j['meshes'][node['mesh']]['primitives']:
            A, skin = p['attributes'], j['skins'][node['skin']]
            bind = acc(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
            bones = np.array([world[q][0] @ bind[k] for k, q in enumerate(skin['joints'])])
            J, W = acc(A['JOINTS_0']).astype(int), acc(A['WEIGHTS_0'])
            M = (bones[J] * W[..., None, None]).sum(1)
            P = np.einsum('nij,nj->ni', M, np.c_[acc(A['POSITION']), np.ones(len(J))])[:, :3]
            N = np.einsum('nij,nj->ni', np.linalg.inv(M[:, :3, :3]).transpose(0, 2, 1), acc(A['NORMAL']))
            names = [j['nodes'][q]['name'] for q in skin['joints']]
            yield j['materials'][p['material']]['name'], [names[b] for b in J[np.arange(len(J)), W.argmax(1)]], P, N / np.linalg.norm(N, axis=1)[:, None], acc(p['indices']).reshape(-1, 3).astype(int)


def loose(P, F):
    """Faces of each connected piece (vertices in the same place count as one)"""
    seen = {}
    weld = np.array([seen.setdefault(tuple(p), len(seen)) for p in np.round(P, 5)])
    up = list(range(len(seen)))

    def root(a):
        while up[a] != a: a = up[a]
        return a
    for a, b, c in weld[F]: up[root(b)] = root(a); up[root(c)] = root(a)
    label = np.array([root(a) for a in weld[F[:, 0]]])
    return [F[label == k] for k in np.unique(label)]


def main(src, dst):
    nodes, left = {}, {(name, at) for name, ats in PIECES.items() for at in ats}
    for mat, bone, P, N, F in read(src):
        for f in loose(P, F):
            used = np.unique(f)
            mid = (P[used].min(0) + P[used].max(0)) / 2
            hit = next((q for q in left if np.abs(mid - q[1]).max() < 0.012), None)
            left.discard(hit)
            name, role = hit[0] if hit else 'body', ROLE[mat]
            if bone[used[0]] in ('mag_02', 'bullet_03', 'bullets_04'): name = 'mag'; role = 'mag' if role == 'black' else role
            back = np.zeros(len(P), int); back[used] = np.arange(len(used))
            nodes.setdefault(name, {}).setdefault(role, []).append((P[used], N[used], back[f]))
    if left: raise SystemExit(f'pieces not found: {sorted(left)}')
    j = {'asset': {'version': '2.0', 'generator': 'tools/dev/loya/build-sak21.py', 'extras': {'title': 'Low-Poly SAK-21, attachments taken off, cut into workbench parts',
         'author': 'TastyTony (https://sketchfab.com/TastyTony)', 'license': 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)',
         'source': 'https://sketchfab.com/3d-models/low-poly-sak-21-a63b9da9df36450e88a777c4e6110380'}},
         'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'materials': [], 'accessors': [], 'bufferViews': [], 'buffers': [{}]}
    blob, mats, total = bytearray(), {}, 0

    def put(a, target, kind, **extra):
        j['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': a.nbytes, 'target': target})
        blob.extend(a.tobytes() + b'\0' * (-a.nbytes % 4))
        j['accessors'].append({'bufferView': len(j['bufferViews']) - 1, 'componentType': 5126 if a.dtype.kind == 'f' else 5123, 'count': a.size if kind == 'SCALAR' else len(a), 'type': kind, **extra})
        return len(j['accessors']) - 1
    for name in sorted(nodes):
        prims = []
        for role, parts in sorted(nodes[name].items()):
            P, N = np.concatenate([p for p, _, _ in parts]), np.concatenate([q for _, q, _ in parts])
            at = np.cumsum([0] + [len(p) for p, _, _ in parts])
            F = np.concatenate([f + a for (_, _, f), a in zip(parts, at)])
            P = np.c_[P[:, 2] * S, P[:, 1] * S + OY, -P[:, 0] * S + OZ].astype('<f4')
            N = np.c_[N[:, 2], N[:, 1], -N[:, 0]].astype('<f4')
            total += len(F)
            if role not in mats: mats[role] = len(mats); j['materials'].append({'name': role})
            prims.append({'attributes': {'POSITION': put(P, 34962, 'VEC3', min=P.min(0).tolist(), max=P.max(0).tolist()), 'NORMAL': put(N, 34962, 'VEC3')},
                          'indices': put(F.astype('<u2').ravel(), 34963, 'SCALAR'), 'material': mats[role]})
            print(f'{name:10} {role:7} {len(F):5} faces', P.min(0).round(4).tolist(), P.max(0).round(4).tolist())
        j['meshes'].append({'primitives': prims})
        j['nodes'].append({'name': name, 'mesh': len(j['meshes']) - 1}); j['scenes'][0]['nodes'].append(len(j['nodes']) - 1)
    j['buffers'][0]['byteLength'] = len(blob)
    head = json.dumps(j, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
    open(dst, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(head) + len(blob)) + struct.pack('<I4s', len(head), b'JSON') + head + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
    print(total, 'faces')


if __name__ == '__main__': main(*sys.argv[1:3])
