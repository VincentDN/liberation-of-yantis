#!/usr/bin/env python3
"""Bakes the first-person gloved hand (Vincent, 21 Dec 2026: "no more cube hand and cylinder fingers") into
src/efc/76g-efc-loya-hands-data.js: one left hand, mirrored in game for the right.

  python3 -I tools/dev/loya/build-hands.py [preview.png]

Source: src-hands/webxr-generic-hand-left.glb, the generic hand of the WebXR input profiles (MIT), a sculpted low-poly human hand.
engine-hand-rest.json: the 16 bones of handBones(1) in their construction pose (06f-hands.js), 4x4 column-major.
What it does: thickens the bare hand into a work glove with a padded knuckle ridge, carries it onto the engine's own finger bones (so
every pose, the grasp solver and the reloads keep working), writes the engine's bone weights, bakes a soft occlusion per vertex and
paints the glove panels (knuckle pad, finger backs, palm patch, fingertips, seams) into one small texture. Needs numpy, scipy, pillow."""
import base64
import io
import json
import os
import struct
import sys

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(HERE, 'src-hands'), os.path.join(HERE, '../../../src/efc/76g-efc-loya-hands-data.js')
TEX = 512
norm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
S3 = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
AX = lambda P: np.stack([-P[..., 2], -P[..., 0], P[..., 1]], -1)  # source axes to the engine's: -z fingers, +y back of the hand, +x thumb


def read_glb(path):
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j, bb = json.loads(b[20:20 + n]), b[28 + n:]
    size = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
    comp = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

    def acc(i):
        a = j['accessors'][i]
        v, t, c = j['bufferViews'][a['bufferView']], size[a['componentType']], comp[a['type']]
        assert 'byteStride' not in v or v['byteStride'] == np.dtype(t).itemsize * c
        return np.frombuffer(bb, t, a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], c)
    return j, acc


j, acc = read_glb(os.path.join(SRC, 'webxr-generic-hand-left.glb'))
prim = j['meshes'][0]['primitives'][0]
at = prim['attributes']
P, U = AX(acc(at['POSITION']).astype(float)), acc(at['TEXCOORD_0']).astype(float)
JI, JW, I = acc(at['JOINTS_0']).astype(int), acc(at['WEIGHTS_0']).astype(float), acc(prim['indices']).reshape(-1, 3).astype(int)
skin = j['skins'][0]
names = [j['nodes'][n]['name'] for n in skin['joints']]
ibm = acc(skin['inverseBindMatrices']).reshape(-1, 4, 4).astype(float).transpose(0, 2, 1)
J = {n: AX(np.linalg.inv(ibm[k])[:3, 3]) for k, n in enumerate(names)}
REST = np.array(json.load(open(os.path.join(SRC, 'engine-hand-rest.json')))).reshape(-1, 4, 4).transpose(0, 2, 1)

# drop the flat cap that closes the wrist
fn = norm(np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]))
I = I[~((fn[:, 2] > 0.9) & (P[I].mean(1)[:, 2] > P[:, 2].max() - 0.004))]

# welded vertices (the UV cut splits them): normals and occlusion must agree across the seam
_, weld = np.unique(np.round(P * 2e4).astype(int), axis=0, return_inverse=True)
weld = weld.ravel()


def normals(V):
    f = np.cross(V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]])
    n = np.zeros((weld.max() + 1, 3))
    for k in range(3):
        np.add.at(n, weld[I[:, k]], f)
    return norm(n)[weld]


# ---- digits: for each vertex its digit (0..3 fingers, 4 thumb, -1 palm) and the distance along it
FN = ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger']
chain = [[J[f'{f}-phalanx-{p}'] for p in ('proximal', 'intermediate', 'distal')] + [J[f + '-tip']] for f in FN]
chain.append([J['thumb-metacarpal'], J['thumb-phalanx-proximal'], J['thumb-phalanx-distal'], J['thumb-tip']])
W = np.zeros((len(P), 16))  # engine weights: 0 palm, 1..12 fingers, 13..15 thumb
for k in range(4):
    for s, n in enumerate(names):
        m = JI[:, k] == s
        if not m.any():
            continue
        b = 0
        for f, fn_ in enumerate(FN):
            if n.startswith(fn_):
                b = 0 if 'metacarpal' in n else 1 + f * 3 + (0 if 'proximal' in n else 1 if 'intermediate' in n else 2)
        if n.startswith('thumb'):
            b = 13 if 'metacarpal' in n else 14 if 'proximal' in n else 15
        W[m, b] += JW[m, k]
W /= W.sum(1, keepdims=True)

# ---- the bare hand becomes a glove: thicker everywhere, a padded ridge across the knuckles, a pad on each finger back
N0 = normals(P)
th = np.full(len(P), 0.0017)
back = S3(0.25, 0.65, N0[:, 1])
kn = np.array([c[0] for c in chain[:4]])
kz = np.interp(P[:, 0], kn[::-1, 0], kn[::-1, 2])  # z of the knuckle line under each vertex
ridge = np.exp(-(((P[:, 2] - kz - 0.001) / 0.0085) ** 2)) * back * S3(0.2, 0.6, W[:, :13].sum(1))
bump = np.max([np.exp(-(((P[:, 0] - k[0]) / 0.0075) ** 2)) for k in kn], 0)
th += ridge * (0.0014 + 0.0016 * bump)
th += 0.0006 * S3(0.02, 0.045, P[:, 2])  # looser towards the cuff
P1 = P + N0 * th[:, None]


def frame(o, d, up):  # columns x, y, z (z against the bone), origin o
    z = -norm(d)
    y = norm(up - z * (up @ z))
    M = np.eye(4)
    M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = np.cross(y, z), y, z, o
    return M


# the thumb's nail side: the thin axis of its last phalanx
tv = P[W[:, 15] > 0.9]
td = norm(chain[4][3] - chain[4][2])
q = (tv - tv.mean(0)) - np.outer((tv - tv.mean(0)) @ td, td)
nail = np.linalg.svd(q, full_matrices=False)[2][1]
nail = nail if nail @ np.array([0.9, 0.4, 0.15]) > 0 else -nail
G = np.zeros((16, 4, 4))
for f in range(5):
    up = nail if f == 4 else np.array([0, 1.0, 0])
    for k in range(3):
        b = (13 if f == 4 else 1 + f * 3) + k
        S = frame(chain[f][k], chain[f][k + 1] - chain[f][k], up)
        if k < 2:
            want = -REST[b + 1][:3, 3] @ REST[b][:3, 2] + REST[b][:3, 3] @ REST[b][:3, 2]
            have = np.linalg.norm(chain[f][k + 1] - chain[f][k])
        else:
            want = [0.0225, 0.0235, 0.0225, 0.0205, 0.0250][f]
            m = W[:, b] > 0.5
            have = -((P1[m] - S[:3, 3]) @ S[:3, 2]).min()
        G[b] = REST[b] @ np.diag([1, 1, want / have, 1]) @ np.linalg.inv(S)
# the palm: carried so its four knuckles land on the engine's, the wrist a little longer
A, Bk = np.array([c[0] for c in chain[:4]]), np.array([REST[1 + f * 3][:3, 3] for f in range(4)])
sx = np.ptp(Bk[:, 0]) / np.ptp(A[:, 0])
sz = 1.09
G[0] = np.diag([sx, 1, sz, 1.0])
G[0][:3, 3] = Bk.mean(0) - A.mean(0) * [sx, 1, sz]
H = np.concatenate([P1, np.ones((len(P), 1))], 1)
V = np.einsum('vb,bij,vj->vi', W, G, H)[:, :3]
N = normals(V)

# ---- occlusion per vertex (rays against the hand itself, half-closed as built)
rng = np.random.default_rng(5)
D = norm(rng.normal(size=(72, 3)))
uniq = np.unique(weld, return_index=True)[1]
a, e1, e2 = V[I[:, 0]], V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]]
occ, wt = np.zeros(len(uniq)), np.zeros(len(uniq))
O = V[uniq] + N[uniq] * 0.0006
for d in D:
    c = N[uniq] @ d
    front = np.where(c > 0.05)[0]
    pv = np.cross(d, e2)
    det = np.einsum('ij,ij->i', e1, pv)
    det = np.where(np.abs(det) < 1e-14, 1e-14, det)
    T = O[front][:, None] - a[None]
    u = np.einsum('fti,ti->ft', T, pv) / det
    qv = np.cross(T, e1[None])
    v, t = (qv @ d) / det, np.einsum('fti,ti->ft', qv, e2) / det
    hit = ((u >= 0) & (v >= 0) & (u + v <= 1) & (t > 1e-5) & (t < 0.035)).any(1)
    occ[front] += hit * c[front]
    wt[front] += c[front]
ao = 1 - 0.75 * (occ / np.maximum(wt, 1e-6))
AO = ao[np.searchsorted(np.sort(np.unique(weld)), weld)]

# ---- texture: panels by place on the glove; vertices interpolated over the triangles in UV space
img = np.zeros((TEX, TEX, 3))
cover = np.zeros((TEX, TEX), bool)
along, digit = np.full(len(P), -1.0), np.full(len(P), -1)
sumf = np.stack([W[:, 1 + f * 3:4 + f * 3].sum(1) for f in range(4)] + [W[:, 14] + W[:, 15]], 1)
fields = np.concatenate([P, N0, sumf, (P[:, 2] - kz)[:, None]], 1)
buf = np.zeros((TEX, TEX, fields.shape[1]))
for t in I:
    uv = U[t] * TEX
    lo, hi = np.floor(uv.min(0)).astype(int) - 1, np.ceil(uv.max(0)).astype(int) + 1
    x, y = np.meshgrid(np.arange(max(lo[0], 0), min(hi[0], TEX)), np.arange(max(lo[1], 0), min(hi[1], TEX)))
    M = np.linalg.inv(np.stack([uv[1] - uv[0], uv[2] - uv[0]], 1) + np.eye(2) * 1e-9)
    b = (np.stack([x + 0.5, y + 0.5], -1) - uv[0]) @ M.T
    w = np.stack([1 - b.sum(-1), b[..., 0], b[..., 1]], -1)
    m = (w > -0.02).all(-1)
    buf[y[m], x[m]] = w[m] @ fields[t]
    cover[y[m], x[m]] = True
p, n = buf[..., :3], norm(buf[..., 3:6])
sf, dk = buf[..., 6:11], buf[..., 11]
f = sf.argmax(-1)
on = np.take_along_axis(sf, f[..., None], -1)[..., 0]
s, r = np.full(on.shape, 9.0), np.zeros(on.shape)
tipd = np.full(on.shape, 9.0)
crease = np.zeros(on.shape)
for g in range(5):
    m = f == g
    c = chain[g]
    ax = norm(c[3] - c[1])
    ln = (p[m] - c[1]) @ ax
    tipd[m] = (P @ ax)[sumf[:, g] > 0.9].max() - p[m] @ ax
    for q_ in (c[1], c[2]) if g < 4 else (c[2],):
        dl = (p[m] - q_) @ ax
        crease[m] = np.maximum(crease[m], np.exp(-((dl / 0.0011) ** 2)) + np.exp(-(((np.abs(dl) - 0.0032) / 0.0009) ** 2)) * 0.6)
dors = n[..., 1]
palm = dors < -0.12
edge = lambda d, w: np.exp(-((d / w) ** 2))
stitch = np.zeros(on.shape)
leather, suede, pad, tip = [np.array(c) / 255 for c in ((90, 73, 49), (65, 55, 43), (35, 31, 28), (50, 42, 34))]
col = np.where(palm[..., None], suede, leather)
# knuckle pad: one band across the back, straight edges
half = 0.0095
kp = (np.abs(dk - 0.0005) < half) & (dors > 0.3) & (sf[..., 4] < 0.3)
col[kp] = pad
stitch = np.maximum(stitch, edge(np.abs(dk - 0.0005) - half - 0.0022, 0.0006) * (dors > 0.3) * (sf[..., 4] < 0.3))
# guards on the first finger bones, darker fingertips
s1 = np.full(on.shape, 9.0)
for g in range(4):
    m = (f == g) & (on > 0.5)
    c = chain[g]
    ax = norm(c[1] - c[0])
    ln = ((p[m] - c[0]) @ ax) / np.linalg.norm(c[1] - c[0])
    k = np.zeros(on.shape, bool)
    k[m] = (ln > 0.46) & (ln < 0.86)
    col[k & (dors > 0.45)] = pad
cap = (on > 0.6) & (tipd < 0.0165)
col[cap] = tip
stitch = np.maximum(stitch, edge(tipd - 0.0185, 0.0006) * (on > 0.6))
# palm patch in the darkest suede, thumb web to heel
pp = palm & (sf.max(-1) < 0.35) & (p[..., 2] < 0.03) & (dors < -0.5)
col[pp] = suede * 0.8
# seams along the sides, creases over the joints
seam = edge(dors + 0.12, 0.07) * (np.abs(n[..., 2]) < 0.8)
col *= (1 - 0.45 * seam)[..., None]
col *= (1 - 0.30 * np.clip(crease, 0, 1) * (np.abs(dors) > 0.2))[..., None]
dash = (np.sin((p[..., 0] * 1.0 + p[..., 2] * 0.35) * 2100) > -0.35)
col = col * (1 - (stitch * dash * 0.75)[..., None]) + np.array([214, 196, 160]) / 255 * (stitch * dash * 0.75)[..., None]
# worn, slightly mottled leather
nz = np.asarray(Image.fromarray((rng.random((40, 40)) * 255).astype('u1')).resize((TEX, TEX), Image.BICUBIC), float) / 255
nf = np.asarray(Image.fromarray((rng.random((200, 200)) * 255).astype('u1')).resize((TEX, TEX), Image.BICUBIC), float) / 255
col *= (0.9 + 0.13 * nz + 0.07 * nf)[..., None]
img = Image.fromarray((np.clip(col, 0, 1) * 255).astype('u1'))
# spill the colours past the island edges so no background bleeds into the seams
g = np.asarray(img).astype(float)
g[~cover] = 0
cv = cover.astype(float)
for _ in range(10):
    ac = sum(np.roll(cv, sh, ax_) for sh in (1, -1) for ax_ in (0, 1))
    gc = sum(np.roll(g, sh, ax_) for sh in (1, -1) for ax_ in (0, 1))
    m = (cv == 0) & (ac > 0)
    g[m] = gc[m] / ac[m][:, None]
    cv[m] = 1
g[cv == 0] = np.array(leather) * 255 * 0.8
bio = io.BytesIO()
Image.fromarray(g.astype('u1')).save(bio, 'WEBP', quality=88, method=6)

# ---- weights: the four strongest
order = np.argsort(-W, 1)[:, :4]
w4 = np.take_along_axis(W, order, 1)
w4 /= w4.sum(1, keepdims=True)
b64 = lambda x: base64.b64encode(x.tobytes()).decode()
data = dict(count=len(V), p=b64(np.round(V * 1e5).astype('<i2')), uv=b64(np.round(U * 65535).astype('<u2')), si=b64(order.astype('u1')),
            sw=b64(np.round(w4 * 255).astype('u1')), ao=b64(np.round(AO * 255).astype('u1')), idx=b64(I.astype('<u2')),
            tex='data:image/webp;base64,' + base64.b64encode(bio.getvalue()).decode())
with open(OUT, 'w') as o:
    o.write('/* Generated by tools/dev/loya/build-hands.py, do not edit: the first-person glove (source: WebXR generic hand, MIT, see NOTICE.md).\n'
            '   Left hand on the engine\'s 16 hand bones: p 1e-5 m, uv 1/65535, bone indices and weights, occlusion, triangles, texture. */\n')
    o.write('const EFC_LOYA_HAND_DATA = ' + json.dumps(data, separators=(',', ':')) + ';\n')
print('vertices', len(V), 'triangles', len(I), 'texture', len(bio.getvalue()), 'file', os.path.getsize(OUT), 'palm scale x', round(sx, 3), 'box', V.min(0).round(4), V.max(0).round(4))
if len(sys.argv) > 1:
    Image.fromarray(g.astype('u1')).resize((1024, 1024)).save(sys.argv[1])
