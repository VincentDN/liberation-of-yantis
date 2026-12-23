"""Hard-surface kit for tools/dev/loya/build-stg44.py: shapes drawn in pixels of the concept sheet, chamfers, slots, shading, GLB.

Frame while building: Blender metres, x right, y towards the muzzle, z up. The GLB is written in the game's gun frame (x right, y up, -z muzzle).
Every face carries a role (its colour family in the game) and a tint: 1 on flats, brighter on chamfers, so edges read without a texture.
Every piece is flat shaded; the vertex colour holds tint times ambient occlusion."""
import json
import math
import random
import struct

import bpy
import bmesh  # after bpy, which brings it
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

S, PX0, PY0, BORE = 0.000553, 723.0, 199.0, 0.047  # metres per sheet pixel, the pixel at the gun's origin, the bore's pixel row and height
ROLES = ['body', 'shell', 'poly', 'steel', 'bright', 'mag', 'black', 'brass', 'red', 'copper']
MM = 0.001
EDGES_OWN = False  # True: a chamfer keeps the role of the piece it is on (build-pkm.py); False: it takes the first role, as on the StG 44


def Y(px): return (px - PX0) * S
def Z(py): return BORE + (PY0 - py) * S
def role(name, edge=False): return ROLES.index(name) * 2 + (1 if edge else 0)


# ---------- meshes ----------
def new_bm(): return bmesh.new()


def to_obj(bm):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free()
    for i in range(len(ROLES) * 2):
        name = f'{ROLES[i // 2]}{"_e" if i % 2 else ""}'
        me.materials.append(bpy.data.materials.get(name) or bpy.data.materials.new(name))
    ob = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(ob)
    return ob


def loft(rings, r, caps=True, edge=None):
    """Closed rings of 3D points, same count each; edge: indices of the spans that count as chamfers"""
    bm = new_bm(); vs = [[bm.verts.new(p) for p in ring] for ring in rings]; n = len(rings[0])
    for a in range(len(vs) - 1):
        for i in range(n):
            f = bm.faces.new((vs[a][i], vs[a][(i + 1) % n], vs[a + 1][(i + 1) % n], vs[a + 1][i]))
            f.material_index = role(r, bool(edge and a in edge))
    if caps:
        for ring in (vs[0], vs[-1]): bm.faces.new(ring).material_index = role(r)
    return to_obj(bm)


def chamfer_loop(pts, c):
    """Polygon corners cut by c (one value, or one per corner)"""
    out, n = [], len(pts)
    for i, p in enumerate(pts):
        k = c[i] if isinstance(c, (list, tuple)) else c
        if not k: out.append(tuple(p)); continue
        for q in (pts[i - 1], pts[(i + 1) % n]):
            d = math.dist(p, q); t = min(k / d, 0.46); out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return out


def bevel(ob, w, angle=28, mat=None, seg=1):
    """Chamfer every sharp edge; the new faces take the edge tint of the role they touch"""
    if not w: return ob
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(0.6), verts=bm.verts, edges=bm.edges, delimit={'MATERIAL'})
    es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(angle)]
    old = set(bm.faces); base = {}
    for f in bm.faces: base[f.index] = f.material_index
    res = bmesh.ops.bevel(bm, geom=es, offset=w, offset_type='OFFSET', segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True, loop_slide=True, material=-1 if EDGES_OWN else 0)
    for f in res['faces']: f.material_index |= 1
    bm.to_mesh(ob.data); bm.free(); return ob


def prism(pts, x0, x1, r, ch=0.8, holes=(), px=True, angle=28):
    """Side profile (sheet pixels) pushed from x0 to x1 (mm)"""
    P = [(Y(a), Z(b)) for a, b in pts] if px else pts
    ob = loft([[(x * MM, y, z) for y, z in P] for x in (x0, x1)], r)
    for h in holes:
        H = [(Y(a), Z(b)) for a, b in h] if px else h
        cut(ob, loft([[(x * MM, y, z) for y, z in H] for x in (x0 - 5, x1 + 5)], r))
    return bevel(ob, ch * MM, angle)


def section(half, px0, px1, r, ch=0.0, ends=None):
    """Cross section given as its right half [(x mm, sheet py)] from top to bottom, mirrored, run along the bore"""
    pts = [(x * MM, Z(py)) for x, py in half] + [(-x * MM, Z(py)) for x, py in reversed(half) if x > 0.01]
    ob = loft([[(x, Y(p), z) for x, z in pts] for p in (px0, px1)], r)
    return bevel(ob, ch * MM, 60) if ch else ob


def rings(spec, r, n=12, axis='y', at=(0, 0), rot=0.5, ch=()):
    """Turned part: [(position, radius mm)] along an axis. axis y: position is a sheet px, at = (x mm, py); axis x: position mm, at = (px, py)"""
    out = []
    for p, rad in spec:
        ring = []
        for i in range(n):
            a = (i + rot) / n * math.tau; u, v = math.cos(a) * rad * MM, math.sin(a) * rad * MM
            ring.append((at[0] * MM + u, Y(p), Z(at[1]) + v) if axis == 'y' else (p * MM, Y(at[0]) + u, Z(at[1]) + v) if axis == 'x' else (at[0] * MM + u, Y(at[1]) + v, p * MM))
        out.append(ring)
    return loft(out, r, edge=ch)


def box(x0, x1, px0, px1, py0, py1, r, ch=0.5):
    return prism([(px0, py0), (px1, py0), (px1, py1), (px0, py1)], x0, x1, r, ch)


def volume(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data); v = bm.calc_volume(signed=True); bm.free(); return v


def tidy(ob):
    """Drops the slivers a boolean leaves behind (they make the next one fail); returns how many edges are open"""
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=3e-6); bmesh.ops.dissolve_degenerate(bm, dist=3e-6, edges=bm.edges)
    n = sum(not e.is_manifold for e in bm.edges); bm.to_mesh(ob.data); bm.free(); return n


def cut(ob, *cutters, op='DIFFERENCE'):
    """Boolean, checked: when a solver leaves holes, adds the cutter or takes away more than the cutter's volume, the next one does it"""
    for c in cutters:
        open0, keep, before, best = tidy(ob), ob.data, abs(volume(ob)), None
        for solver, off in (('MANIFOLD', 0), ('EXACT', 0), ('EXACT', 1.3e-5), ('EXACT', -2.1e-5), ('FLOAT', 0.7e-5)):
            ob.data = keep.copy(); c.location = (off, off * 1.7, off * 0.6); bpy.context.view_layer.update()
            m = ob.modifiers.new('b', 'BOOLEAN'); m.operation = op; m.solver = solver; m.object = c
            apply(ob); holes, gone = tidy(ob), before - abs(volume(ob))
            ok = len(ob.data.polygons) and gone > -1e-13 and (op != 'DIFFERENCE' or gone <= abs(volume(c)) * 1.02)
            if ok and (best is None or holes < best[0]): best = (holes, ob.data)
            if ok and holes <= open0: break
        if best: ob.data = best[1]
        if not best or best[0] > open0: print('cut left', best and best[0], 'open edges, was', open0)
        bpy.data.objects.remove(c, do_unlink=True)
    return ob


def apply(ob):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); ob.data = me


def join(*obs):
    bm = bmesh.new()
    for o in obs: bm.from_mesh(o.data)
    return_ob = to_obj_keep(bm)
    for o in obs: bpy.data.objects.remove(o, do_unlink=True)
    return return_ob


def to_obj_keep(bm):
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free()
    for i in range(len(ROLES) * 2): me.materials.append(bpy.data.materials[f'{ROLES[i // 2]}{"_e" if i % 2 else ""}'])
    ob = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(ob); return ob


def turn(ob, M):
    ob.data.transform(M); return ob


def slot(poly, origin, u, v, n, depth, rim='body', inside='black', flare=0.6, floor=True):
    """Cutter for a slot in a flat: poly in mm on the plane (origin, u, v), n points out of the surface. Its rim flares, which leaves a lit chamfer"""
    O, U, V, N = Vector(origin), Vector(u).normalized(), Vector(v).normalized(), Vector(n).normalized()
    cx = sum(p[0] for p in poly) / len(poly); cy = sum(p[1] for p in poly) / len(poly)
    def grow(k):
        out = []
        for a, b in poly:
            d = math.hypot(a - cx, b - cy) or 1; hx, hy = (a - cx), (b - cy)
            out.append((a + math.copysign(k, hx) * (abs(hx) > .1), b + math.copysign(k, hy) * (abs(hy) > .1)))
        return out
    lay = [(-depth, 0.0), (-flare, 0.0), (0.0, flare), (3.0, flare)]
    R = [[O + U * (a * MM) + V * (b * MM) + N * (h * MM) for a, b in grow(k)] for h, k in lay]
    bm = new_bm(); vs = [[bm.verts.new(p) for p in ring] for ring in R]; m = len(poly)
    for a in range(3):
        for i in range(m): bm.faces.new((vs[a][i], vs[a][(i + 1) % m], vs[a + 1][(i + 1) % m], vs[a + 1][i])).material_index = role(rim, True) if a == 1 else role(inside)
    for ring in (vs[0], vs[-1]): bm.faces.new(ring).material_index = role(inside)
    return to_obj(bm)


def pill(l, h, c=None):
    """Slot outline with cut corners, mm, centred"""
    c = h * 0.32 if c is None else c; a, b = l / 2, h / 2
    return [(-a + c, -b), (a - c, -b), (a, -b + c), (a, b - c), (a - c, b), (-a + c, b), (-a, b - c), (-a, -b + c)]


def screw(side, x, px, py, r, kind='hex', role_='bright', h=1.4):
    """Pin or screw head on a side face at x mm; kind: hex (hex socket), slot, dome, plain"""
    s = 1 if side > 0 else -1; n = 8
    ob = rings([(s * (x - 1), r), (s * (x + h * 0.55), r), (s * (x + h), r * 0.78)], role_, n, 'x', (px, py), ch=(1,))
    if kind == 'hex': cut(ob, rings([(s * (x + h * 0.2), r * 0.42), (s * (x + h + 2), r * 0.42)], 'black', 6, 'x', (px, py)))
    if kind == 'slot': cut(ob, box(*sorted((s * (x + h * 0.35), s * (x + h + 2))), px - r * 2.2, px + r * 2.2, py - r * 0.32, py + r * 0.32, 'black', 0))
    return ob


# ---------- shading and export ----------
def tris(ob):
    """positions (n,3,3), roles, tints; degenerate faces dropped"""
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.triangulate(bm, faces=bm.faces, quad_method='BEAUTY', ngon_method='BEAUTY')
    P, R = [], []
    for f in bm.faces:
        if f.calc_area() < 2e-9: continue
        P.append([tuple(v.co) for v in f.verts]); R.append(f.material_index)
    bm.free(); return np.array(P).reshape(-1, 3, 3), np.array(R, int)


def shade(parts, blockers, rays=40, reach=0.03, floor=0.42, seed=7):
    """Ambient occlusion per triangle corner. parts {name: (P, R)}; blockers {name: [names seen by it]}"""
    rnd = random.Random(seed); dirs = []
    for i in range(rays):
        z = math.sqrt((i + 0.5) / rays); a = i * 2.39996; s = math.sqrt(1 - z * z); dirs.append((s * math.cos(a), s * math.sin(a), z))
    out = {}
    for name, (P, R) in parts.items():
        V = np.concatenate([parts[b][0] for b in dict.fromkeys([name] + blockers.get(name, [])) if b in parts]).reshape(-1, 3)
        tree = BVHTree.FromPolygons([tuple(p) for p in V], [(i, i + 1, i + 2) for i in range(0, len(V), 3)])
        A = np.ones((len(P), 3)); memo = {}
        for t, tri in enumerate(P):
            a, b, c = map(Vector, tri); n = (b - a).cross(c - a).normalized(); m = (a + b + c) / 3
            q = n.to_track_quat('Z', 'Y')
            for k, p in enumerate((a, b, c)):
                key = (round(p.x, 5), round(p.y, 5), round(p.z, 5), round(n.x, 1), round(n.y, 1), round(n.z, 1))
                if key not in memo:
                    d = (m - p); o = p + d.normalized() * min(0.0012, d.length * 0.4) + n * 0.0002; hit = 0.0
                    for w in dirs:
                        h = tree.ray_cast(o, q @ Vector(w), reach)
                        if h[0] is not None: hit += 1 - 0.55 * h[3] / reach
                    memo[key] = floor + (1 - floor) * (1 - hit / rays) ** 1.25
                A[t, k] = memo[key]
        out[name] = A
    return out


def write_glb(path, parts, ao, pivots, step=2e-5):
    """One node per part, one primitive per role: int16 positions in steps of 0.02 mm (node scale; reach 0.65 m, a longer gun needs a larger step), int8 normals, 8-bit colours"""
    nodes, meshes, acc, views, blob, mats = [], [], [], [], bytearray(), {}
    def view(data, target):
        while len(blob) % 4: blob.append(0)
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data), 'target': target}); blob.extend(data); return len(views) - 1
    for name, (P, R) in parts.items():
        G = np.stack([P[..., 0], P[..., 2], -P[..., 1]], -1)  # to the gun frame
        n = np.cross(G[:, 1] - G[:, 0], G[:, 2] - G[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-20
        prims = []
        for r in sorted(set(R // 2)):
            I = np.where(R // 2 == r)[0]
            pos = np.round(G[I] / step).astype(np.int16).reshape(-1, 3); nor = np.repeat(np.round(n[I] * 127).astype(np.int8), 3, 0)
            c = np.clip(ao[name][I] * np.where(R[I] % 2, 1.0, 0.5)[:, None], 0, 1).reshape(-1)  # flats at half, chamfers at full: the material is twice as bright
            col = np.round(c * 255).astype(np.uint8)
            key = np.concatenate([pos, nor.astype(np.int16), col[:, None].astype(np.int16)], 1)
            u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
            k = len(u); pp = np.zeros((k, 4), np.int16); pp[:, :3] = pos[first]; nn = np.zeros((k, 4), np.int8); nn[:, :3] = nor[first]
            cc = np.full((k, 4), 255, np.uint8); cc[:, :3] = col[first][:, None]
            a0 = len(acc)
            acc.append({'bufferView': view(pp.tobytes(), 34962), 'componentType': 5122, 'count': k, 'type': 'VEC3', 'min': pp[:, :3].min(0).tolist(), 'max': pp[:, :3].max(0).tolist()}); views[-1]['byteStride'] = 8
            acc.append({'bufferView': view(nn.tobytes(), 34962), 'componentType': 5120, 'normalized': True, 'count': k, 'type': 'VEC3'}); views[-1]['byteStride'] = 4
            acc.append({'bufferView': view(cc.tobytes(), 34962), 'componentType': 5121, 'normalized': True, 'count': k, 'type': 'VEC4'})
            wide = k > 65535
            acc.append({'bufferView': view(inv.astype(np.uint32 if wide else np.uint16).tobytes(), 34963), 'componentType': 5125 if wide else 5123, 'count': len(inv), 'type': 'SCALAR'})
            m = mats.setdefault(ROLES[r], len(mats))
            prims.append({'attributes': {'POSITION': a0, 'NORMAL': a0 + 1, 'COLOR_0': a0 + 2}, 'indices': a0 + 3, 'material': m})
        nodes.append({'name': name, 'mesh': len(meshes), 'scale': [step] * 3, 'extras': {'pivot': pivots.get(name)}}); meshes.append({'name': name, 'primitives': prims})
    while len(blob) % 4: blob.append(0)
    doc = {'asset': {'version': '2.0', 'generator': 'stg44_kit.py'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'],
           'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}],
           'materials': [{'name': k} for k in mats]}
    j = json.dumps(doc, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(blob))); f.write(struct.pack('<II', len(j), 0x4E4F534A) + j); f.write(struct.pack('<II', len(blob), 0x004E4942) + bytes(blob))
