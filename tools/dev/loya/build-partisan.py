#!/usr/bin/env python3
"""Bakes the island partisan (militia option 4, Vincent 21 Dec 2026) from its three generated source models into one small GLB that
src/efc/93g-efc-loya-partisan.js reads: assets/characters/loya-partisan.glb.

  python3 -I tools/dev/loya/build-partisan.py SOURCE_DIR assets/characters/loya-partisan.glb

SOURCE_DIR holds body.glb, head.glb and pack.glb (Tripo P2, made in Magnific from our own concept sheet; kept in the project files under
liberation-of-yantis/militia-redesign/source/, too heavy for the repo). What it does:
  - reads each model, splits it into its separate garments (connected pieces) and drops the body's own head and hands
  - gives every face a region (jacket, trousers, rig, leather...) and bakes the texture into vertex colours: no texture ships.
    Regions the player can recolour store the shade relative to that garment's typical colour; the others store their colour
  - moves the A-pose body onto the engine's rest pose (soldierRest, 06g-body.js) and writes the engine's bone weights
  - replaces the torn painted armband by a clean band cut from the sleeve
  - writes a full and a reduced level of detail per piece
Needs numpy, scipy, pillow, trimesh, networkx, shapely, fast_simplification, meshoptimizer."""
import json
import struct
import sys

import numpy as np
import trimesh
import fast_simplification
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

SRC, OUT = sys.argv[1:3]
# engine bones (SB in 06g-body.js) and rest joints (soldierRestJoints)
B = dict(PEL=0, SPI=1, CHE=2, NEC=3, HEA=4, UAL=5, ELL=6, FAL=7, TWL=8, UAR=10, ELR=11, FAR=12, TWR=13, THL=15, KNL=16, SHL=17, FTL=18,
         TOL=19, THR=20, KNR=21, SHR=22, FTR=23, TOR=24, HPL=25, HPR=26, SHHL=27, SHHR=28)
NB = 31
# regions: ids shared with EFC_LOYA_PART_REGIONS in 93g; the first six are tinted by a cosmetic, the rest keep their own colour
REG = dict(shirt=0, pants=1, neck=2, hat=3, rig=4, pack=5, leather=6, metal=7, boot=8, skin=9, eye=10, hair=11, wool=12, tag=13)
TINTED = 6
S3 = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def load(name, size=2048):
    m = trimesh.util.concatenate(list(trimesh.load(f'{SRC}/{name}.glb', force='scene').dump()))
    V = np.asarray(m.vertices)[:, [2, 1, 0]] * [1, 1, -1]  # facing +x to facing -z (the engine's front)
    F, U = np.asarray(m.faces), np.asarray(m.visual.uv)
    im = np.asarray(m.visual.material.baseColorTexture.convert('RGB').resize((size, size), 4)).astype(np.float32) / 255
    k, inv = np.unique(np.round(V * 2e4).astype(int), axis=0, return_inverse=True)
    inv = inv.ravel()
    P = np.zeros((len(k), 3)); P[inv] = V
    W = inv[F]
    ok = (W[:, 0] != W[:, 1]) & (W[:, 1] != W[:, 2]) & (W[:, 0] != W[:, 2])
    W, U = W[ok], U[F[ok]]
    e = np.r_[W[:, :2], W[:, 1:], W[:, [2, 0]]]
    lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(k),) * 2), False)[1][W[:, 0]]

    def smp(u):
        x = np.clip((u[..., 0] % 1) * size, 0, size - 1).astype(int); y = np.clip((1 - u[..., 1] % 1) * size, 0, size - 1).astype(int)
        return im[y, x]
    mid = U.mean(1, keepdims=True)
    # corner colours a little inside the face (never the neighbour's texels), median of three samples each
    corner = np.median(np.stack([smp(U * t + mid * (1 - t)) for t in (0.45, 0.6, 0.75)]), 0)
    return P, W, lab, corner ** 2.2, np.median(np.stack([smp(mid[:, 0]), *(smp(U * .5 + mid * .5).transpose(1, 0, 2))]), 0)


def smooth_labels(W, lab, reg, rounds=3):
    """majority vote with the edge neighbours, so a garment's border has no stray facets"""
    tm = trimesh.Trimesh(np.zeros((W.max() + 1, 3)), W, process=False)
    A = tm.face_adjacency
    for _ in range(rounds):
        votes = np.zeros((len(W), 14)); votes[np.arange(len(W)), reg] += 1.01
        np.add.at(votes, A[:, 0], np.eye(14)[reg[A[:, 1]]]); np.add.at(votes, A[:, 1], np.eye(14)[reg[A[:, 0]]])
        reg = votes.argmax(1)
    return reg


def rot(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    v, c = np.cross(a, b), a @ b
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)


# ---------- joints: engine rest pose (metres) and where they sit in the source body ----------
J = {'sh': (.162, 1.405, .012), 'el': (.2493, 1.149, -.0927), 'wr': (.2969, 1.0432, -.3309), 'hi': (.088, .93, 0), 'kn': (.092, .5008, -.0258), 'an': (.095, .0765, 0)}
Q = {'sh': (.205, .505, .060), 'el': (.332, .285, .070), 'wr': (.428, .055, -.012), 'hi': (.105, .030, .015), 'kn': (.157, -.42, .038), 'an': (.165, -.8235, .075)}
side = lambda D, s: {k: np.array(v) * [s, 1, 1] for k, v in D.items()}
torso = lambda p: p * [.94, 1, 1] + [0, .9, -.030]


def chain(d, n, joints, w):
    """engine's chainW: weight passes from bone a over a helper m to b around each joint; joints: (centre, half width, m, b)"""
    for s, h, m, b in joints:
        t = S3(s - h, s + h, d)
        src = w[:, n].copy()
        if m is None: w[:, n] = src * (1 - t); w[:, b] += src * t
        else:
            up, dn = np.clip(1 - 2 * t, 0, 1), np.clip(2 * t - 1, 0, 1)
            w[:, n] = src * up; w[:, b] += src * dn; w[:, m] += src * (1 - up - dn)
        n = b


def weights(p, kind, fore=None):
    """engine bone weights of body points in the source pose; kind: body, leg, boot, arm band; fore: a forearm's reach from its axis
    (wide coats, whose hem comes as far out as the elbow)"""
    w = np.zeros((len(p), NB)); y = p[:, 1] + .9
    a, b = S3(1.035 - .06, 1.035 + .06, y), S3(1.2 - .075, 1.2 + .075, y)
    w[:, B['PEL']] = 1 - a; w[:, B['SPI']] = a * (1 - b); w[:, B['CHE']] = a * b
    nk = .3 * S3(1.5, 1.58, y) * (np.abs(p[:, 0]) < .12); w[:, B['NEC']] = w[:, B['CHE']] * nk; w[:, B['CHE']] *= 1 - nk
    for s, k in ((-1, 'L'), (1, 'R')):
        j, x = side(Q, s), p[:, 0] * s
        if kind in ('body', 'arm'):
            ax = j['el'] - j['sh']; L1 = np.linalg.norm(ax); ax = ax / L1
            fx = j['wr'] - j['el']; L2 = np.linalg.norm(fx); fx = fx / L2
            d1 = (p - j['sh']) @ ax; d2 = (p - j['el']) @ fx
            r = np.linalg.norm(p - j['sh'] - np.clip(d1, -1, L1)[:, None] * ax, axis=1)
            # on the arm: outside a line from the armpit up over the shoulder, and near the arm's axis (the flank under it is not)
            ax = np.linalg.norm(p - j['el'] - d2[:, None] * fx, axis=1); low = ((x > .24) if fore is None else ((x > .2) & (ax < fore)) | ((x > .285) & (ax < fore + .06))) * 1.
            on = S3(-.06, .09, d1) * np.where(d2 > .02, low, S3(.155, .08, r) if kind == 'body' else 1.)
            if kind == 'arm': on = (x > 0) * 1.
            v = np.zeros((len(p), NB)); up = np.clip(1.6 * on - .6, 0, 1)
            hs = on - up
            v[:, B['UA' + k]] = up; v[:, B['SHH' + k]] = np.maximum(0, hs)
            d = np.where(d2 > 0, L1 + d2, np.minimum(d1, L1)); d = np.where(np.abs(d2) < .06, L1 + (d2 + np.minimum(d1 - L1, 0) * (d2 < 0)) * 1., d)
            chain(d, B['UA' + k], [(L1, .05, B['EL' + k], B['FA' + k])], v)
            t = np.clip(d2 / L2, 0, 1); f = v[:, B['FA' + k]].copy(); v[:, B['FA' + k]] = f * (1 - t); v[:, B['TW' + k]] += f * t
            w = w * (1 - on)[:, None] + v
        # legs: trousers and the jacket's skirt follow the thigh with the same weights, so cloth never crosses cloth
        sd = S3(-.035, .035, x) if kind != 'boot' else (x > 0) * 1.
        if kind in ('leg', 'boot'): sd = np.where(p[:, 1] < -.105, (x > 0) * 1., S3(-.05, .05, x))  # one seat down to the crotch, two legs under it
        ax = j['kn'] - j['hi']; L1 = np.linalg.norm(ax); ax = ax / L1; fx = j['an'] - j['kn']; L2 = np.linalg.norm(fx); fx = fx / L2
        d1, d2 = (p - j['hi']) @ ax, (p - j['kn']) @ fx
        arm_free = np.clip(w[:, [B['PEL'], B['SPI']]].sum(1), 0, 1)
        t = S3(-.075, .095, d1) * sd * arm_free
        up = np.clip(2 * t - 1, 0, 1); hp = t - up
        v = np.zeros((len(p), NB)); v[:, B['TH' + k]] = up; v[:, B['HP' + k]] = hp
        d = np.where(d2 > -.08, L1 + d2, d1)
        chain(d, B['TH' + k], [(L1, .06, B['KN' + k], B['SH' + k])], v)
        if kind == 'boot':
            f = S3(-.735, -.80, p[:, 1]); v2 = np.zeros_like(v); q = p - j['an']
            toe = S3(-.095, -.150, q[:, 2]); v2[:, B['FT' + k]] = 1 - toe; v2[:, B['TO' + k]] = toe
            on = (x > 0)[:, None]; w = np.where(on, v * (1 - f)[:, None] + v2 * f[:, None], w)
        else: w[:, [B['PEL'], B['SPI']]] *= (1 - np.where(arm_free > 0, t / np.maximum(arm_free, 1e-6), 0))[:, None]; w += v
    return w / w.sum(1, keepdims=True)


def pose(p, w):
    """A-pose body point to the engine's rest pose: each bone carries its segment, blended by the weights"""
    out = torso(p) * w[:, [B['PEL'], B['SPI'], B['CHE'], B['NEC'], B['HEA']]].sum(1)[:, None]
    for s, k in ((-1, 'L'), (1, 'R')):
        q, j = side(Q, s), side(J, s)

        def seg(a, b, pre=np.eye(3)):
            sa, sb, da, db = q[a], q[b], j[a], j[b]
            if b == 'wr': db = da + (db - da) * .985
            R = rot(pre @ (sb - sa), db - da) @ pre; n = (sb - sa) / np.linalg.norm(sb - sa); st = np.linalg.norm(db - da) / np.linalg.norm(sb - sa)
            f = lambda x: (x - sa + ((x - sa) @ n)[:, None] * n * (st - 1)) @ R.T + da
            return f, R
        ua, Ra = seg('sh', 'el'); fa, _ = seg('el', 'wr', Ra); th, Rt = seg('hi', 'kn'); sh, _ = seg('kn', 'an', Rt)
        half = lambda f, g: (lambda x: (f(x) + g(x)) / 2)
        foot = lambda x: x - q['an'] + j['an']
        for f, bs in ((ua, ['UA']), (fa, ['FA', 'TW']), (half(ua, fa), ['EL']), (half(torso, ua), ['SHH']), (th, ['TH']), (sh, ['SH']), (half(th, sh), ['KN']), (half(torso, th), ['HP']), (foot, ['FT', 'TO'])):
            out += f(p) * w[:, [B[b + k] for b in bs]].sum(1)[:, None]
    return out


def crease_normals(P, F, deg=38):
    """corner normals: smooth over soft bends, hard over creases (the low-poly read)"""
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); u = n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
    by = [[] for _ in range(len(P))]
    for f, t in enumerate(F):
        for v in t: by[v].append(f)
    c, N = np.cos(np.radians(deg)), np.zeros((len(F), 3, 3))
    for v, fs in enumerate(by):
        if not fs: continue
        fs = np.array(fs); ok = u[fs] @ u[fs].T > c
        for i, f in enumerate(fs): N[f, F[f] == v] = n[fs[ok[i]]].sum(0) if ok[i].any() else u[f]
    return N / np.maximum(np.linalg.norm(N, axis=2), 1e-12)[..., None]


def pack_mesh(P, F, col, reg, w, deg=38):
    """corners to an indexed mesh; corners of one spot, region and crease side share a vertex when their colours are close"""
    N = crease_normals(P, F, deg); n8 = np.round(N * 127).astype(int).reshape(-1, 3)
    c8 = np.clip(np.round(col.reshape(-1, 3) * 255), 0, 255).astype(int)
    vi, r = F.ravel(), np.repeat(reg, 3)
    key = np.c_[vi, n8 // 6, r]; _, g = np.unique(key, axis=0, return_inverse=True); g = g.ravel()
    order, new, verts, idx = np.argsort(g, kind='stable'), {}, [], np.zeros(len(vi), int)
    for k in order:
        lst = new.setdefault(g[k], [])
        for e in lst:
            if np.abs(verts[e][1] / verts[e][2] - c8[k]).max() < 16: verts[e][1] += c8[k]; verts[e][2] += 1; idx[k] = e; break
        else: lst.append(len(verts)); idx[k] = len(verts); verts.append([k, c8[k].astype(float), 1])
    ks = np.array([v[0] for v in verts]); C = np.array([v[1] / v[2] for v in verts])
    top = np.argsort(-w, axis=1)[:, :4]; tw = np.take_along_axis(w, top, 1); tw /= tw.sum(1, keepdims=True)
    q = np.round(tw * 255).astype(int); q[:, 0] += 255 - q.sum(1); top[q == 0] = 0
    return dict(P=P[vi[ks]].astype('<f4'), N=np.c_[n8[ks], np.zeros(len(ks), int)].astype('i1'), C=np.c_[np.round(C), r[ks]].astype('u1'),
                J=top[vi[ks]].astype('u1'), W=q[vi[ks]].astype('u1'), I=idx.reshape(-1, 3), K=vi[ks])


def encode(col, reg):
    """linear colour to the stored 0..1: tinted regions as shade / typical colour (0 to 4), the others as they are; both square-rooted"""
    out = np.sqrt(np.clip(col, 0, 1))
    for r in range(TINTED):
        m = reg == r
        if not m.any(): continue
        typ = np.median(col[m].reshape(-1, 3), 0); q = col[m] / np.maximum(typ, 1e-4)
        print('  region', [k for k, v in REG.items() if v == r][0], 'typical sRGB', '#%02x%02x%02x' % tuple((typ ** (1 / 2.2) * 255).astype(int)), m.sum(), 'faces')
        lum = (q @ [.3, .59, .11])[..., None]
        out[m] = np.sqrt(np.clip((lum + (q - lum) * .6) ** .85, .12, 3.9) / 4)  # calmer hue shifts and shading than the paint
    return out


def far(P, F, reg, w, want, hold=(), pin=None):
    """the far version of a piece: the whole surface at once, so garment borders move together and nothing tears open. Only original corners
    survive, each with its own weights (as a mix of neighbours a sleeve would stretch when the arm moves); every copy of a corner has the same
    ones. hold: regions that stay as they are; pin: points that stay (where the next piece begins). Returns the points, the faces, each face's region and the weights"""
    import ctypes
    from meshoptimizer.simplifier import lib
    _, first, spot = np.unique(np.round(P * 5000).astype(int), axis=0, return_index=True, return_inverse=True); spot = spot.ravel(); W = np.zeros((len(first), w.shape[1]))
    np.add.at(W, spot, w); W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    f = spot[F]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); f, r = f[ok], reg[ok]
    k, ix = np.unique(f.ravel() * 64 + np.repeat(r, 3), return_inverse=True); at, kr = k // 64, k % 64  # a corner per spot and region
    pos, bones = np.ascontiguousarray(P[first][at], np.float32), np.argsort(-W.sum(0))[:31]; bones = bones[W[:, bones].sum(0) > 0]
    extra, much = np.ascontiguousarray(W[at][:, bones], np.float32), np.full(len(bones), .12, np.float32)
    lock = np.isin(at, at[np.isin(kr, hold)] if pin is None else np.r_[at[np.isin(kr, hold)], spot[pin]]).astype(np.uint8); ix = np.ascontiguousarray(ix.ravel(), np.uint32); out = np.zeros(len(ix), np.uint32)
    fn, size, real, ptr = lib.meshopt_simplifyWithAttributes, ctypes.c_size_t, ctypes.c_float, ctypes.c_void_p
    fn.restype, fn.argtypes = size, [ptr, ptr, size, ptr, size, size, ptr, size, ptr, size, ptr, size, real, ctypes.c_uint, ptr]
    n = fn(out.ctypes.data, ix.ctypes.data, len(ix), pos.ctypes.data, len(pos), 12, extra.ctypes.data, 4 * len(bones), much.ctypes.data, len(bones), lock.ctypes.data, want * 3, 1., 8, None)  # (8: loose bits too small to see go)
    g = out[:n].reshape(-1, 3); q = P[first]; u, i = np.unique(at[g], return_inverse=True)
    return q[u], i.reshape(-1, 3), kr[g[:, 0]], W[u]


def simplify(P, F, col, reg, w, keep):
    """fewer faces, region by region (garment borders stay put); colours from the nearest original facet of the region"""
    if (max(keep.values()) if isinstance(keep, dict) else keep) < .6:
        share = np.array([keep[r] for r in reg]).mean() if isinstance(keep, dict) else keep
        q, g, R, W = far(P, F, reg, w, int(len(F) * share)); C = np.zeros((len(g), 3, 3))
        for r in np.unique(R): m = R == r; o = F[reg == r]; near = cKDTree(P[o].mean(1)).query(q[g[m]].mean(1), min(3, len(o)))[1].reshape(m.sum(), -1); C[m] = col[reg == r].mean(1)[near].mean(1)[:, None]
        return q, g, C, R, W
    Ps, Fs, Cs, Rs, n = [], [], [], [], 0
    for r in np.unique(reg):
        f = F[reg == r]; used, inv = np.unique(f, return_inverse=True); q, g = P[used], inv.reshape(-1, 3)
        target = max(8, int(len(g) * keep[r] if isinstance(keep, dict) else len(g) * keep))
        if len(g) > 24 and target < .9 * len(g):  # (for a few facets less, a garment's edge would shrink away from the next one)
            a, b = fast_simplification.simplify(q.astype(np.float32), g.astype(np.int32), target_count=target, agg=4)
            if len(b): q, g = a.astype(float), b
        fc = col[reg == r].mean(1); near = cKDTree(P[f].mean(1)).query(q[g].mean(1), 3)[1]
        Ps.append(q); Fs.append(g + n); Cs.append(np.repeat(fc[near].mean(1)[:, None], 3, 1)); Rs.append(np.full(len(g), r)); n += len(q)
    q = np.concatenate(Ps); near = cKDTree(P).query(q)[1]
    return q, np.concatenate(Fs), np.concatenate(Cs), np.concatenate(Rs), w[near]



def armband(P, W, D0=.112, D1=.176, out=.007):
    """clean recognition band: a straight ring around his left upper arm, just outside the sleeve's widest point per direction. It rides on
    the upper arm alone (the sleeve's own weights fan out to the armpit and would tear its edges). P, W: the sleeve in the source pose"""
    ax = np.array(side(Q, -1)['el']) - side(Q, -1)['sh']; ax /= np.linalg.norm(ax); o = side(Q, -1)['sh']
    u = np.cross(ax, [0, 0, 1.]); u /= np.linalg.norm(u); v = np.cross(ax, u); NS = 16
    f = P[W]; f = np.concatenate([f[:, 0] * i + f[:, 1] * k + f[:, 2] * (1 - i - k) for i in np.linspace(0, 1, 9) for k in np.linspace(0, 1 - i, 9)]) - o
    dd = f @ ax; f = f[(dd > D0 - .01) & (dd < D1 + .01)]; f = f - (f @ ax)[:, None] * ax; f = f[np.linalg.norm(f, axis=1) < .105]
    ctr = (f.min(0) + f.max(0)) / 2; f = f - ctr; th, r = np.arctan2(f @ v, f @ u), np.linalg.norm(f, axis=1); t = np.arange(NS) / NS * 2 * np.pi
    off = [np.abs((th - x + np.pi) % (2 * np.pi) - np.pi) for x in t]; R = np.array([np.max(r[o < max(np.pi / NS, o.min() + .05)]) for o in off])
    R = np.maximum(R, (np.roll(R, 1) + 2 * R + np.roll(R, -1)) / 4) + out; e = np.cos(t)[:, None] * u + np.sin(t)[:, None] * v
    bP = np.concatenate([o + ctr + ax * d + e * (R - q)[:, None] for d, q in ((D0, .014), (D0, 0), (D1, 0), (D1, .014))])
    bF = np.array([x for k in range(3) for i in range(NS) for a, b, c1, d1 in [(k * NS + i, k * NS + (i + 1) % NS, (k + 1) * NS + i, (k + 1) * NS + (i + 1) % NS)] for x in ((a, c1, b), (b, c1, d1))])
    g = np.cross(bP[bF[:, 1]] - bP[bF[:, 0]], bP[bF[:, 2]] - bP[bF[:, 0]])[2 * NS]
    if g @ e[0] < 0: bF = bF[:, ::-1]
    bw = np.zeros((len(bP), NB)); bw[:, B['UAL']] = 1; bP = pose(bP, bw); print('  armband radius', R.min().round(3), R.max().round(3))
    return bP, bF, bw


# ---------- body ----------
def build_body():
    P, W, lab, col, mid = load('body')
    keep = ~np.isin(lab, [19, 13, 20, 22, 23, 27, 24, 0, 43]); W, lab, col, mid = W[keep], lab[keep], col[keep], mid[keep]
    # the sculpted boots toe out; the engine's rest boots point straight ahead and every pose adds its own turn: straighten them
    for l in (34, 3):
        v = np.unique(W[lab == l]); s = np.sign(P[v, 0].mean()); o = np.array(Q['an']) * [s, 1, 1]; q = P[v] - o
        sole = q[q[:, 1] < -.03][:, [0, 2]]; d = np.linalg.svd(sole - sole.mean(0), full_matrices=False)[2][0]; d = d * -np.sign(d[1])
        a = np.arctan2(d[0], -d[1]); print('  boot toe-out removed', np.degrees(a).round(1)); C, S = np.cos(a), np.sin(a)
        P[v] = np.c_[C * q[:, 0] + S * q[:, 2], q[:, 1], -S * q[:, 0] + C * q[:, 2]] + o
    c, reg = P[W].mean(1), np.full(len(W), REG['rig'])
    br, gr = mid[:, 2] / np.maximum(mid[:, 0], .02), mid[:, 1] / np.maximum(mid[:, 0], .02)
    j = lab == 1
    reg[j] = REG['shirt']
    vest = j & (c[:, 2] < -.045) & (np.abs(c[:, 0]) < .185) & (c[:, 1] > .135) & (c[:, 1] < .50) & ((br > .60) | (gr < .80)); reg[vest] = REG['rig']
    reg[j] = smooth_labels(W, lab, reg)[j]
    for k in (42, 2): col[lab == k] = np.median(col[lab == k].reshape(-1, 3), 0) * (.9 + .2 * np.random.RandomState(k).rand((lab == k).sum(), 1, 1))
    reg[lab == 4] = REG['pants']; reg[np.isin(lab, [34, 3])] = REG['boot']; reg[np.isin(lab, [42, 2, 21])] = REG['wool']
    reg[np.isin(lab, [5, 37])] = REG['shirt']; reg[np.isin(lab, [17, 36, 6, 10, 29, 32, 21 + 1000])] = REG['leather']
    reg[np.isin(lab, [40, 41, 14, 33, 16, 32])] = REG['metal']
    # the painted armband becomes plain sleeve again
    ax = np.array(side(Q, -1)['el']) - side(Q, -1)['sh']; ax /= np.linalg.norm(ax); d = (c - side(Q, -1)['sh']) @ ax
    green = j & (mid[:, 1] > mid[:, 0] * 1.04) & (mid[:, 1] > mid[:, 2] * 1.3) & (c[:, 0] < -.17) & (d > .02) & (d < .24)
    typ = np.median(col[(reg == 0) & ~green].reshape(-1, 3), 0); green |= j & (c[:, 0] < -.17) & (d > .06) & (d < .20)  # (its shadows too)
    typ = np.median(col[j & (np.abs(c[:, 0]) > .20) & ~green & (c[:, 1] > .2)].reshape(-1, 3), 0); col[green] = typ * (.85 + .3 * np.random.RandomState(2).rand(green.sum(), 1, 1))
    kinds = {'leg': [4], 'boot': [34, 3]}; w = np.zeros((len(P), NB)); w[:, 0] = 1
    kd = np.full(len(W), 'body', object)
    for k, ids in kinds.items(): kd[np.isin(lab, ids)] = k
    for k in ('body', 'leg', 'boot'):
        v = np.unique(W[kd == k]); w[v] = weights(P[v], k)
    v = np.unique(W[np.isin(lab, [17, 36, 6, 10, 29, 28, 11, 21])]); w[v] = weights(P[v], 'leg')  # straps stay on the trunk, off the arms
    for i in np.unique(lab):  # pouches, buckles and small fittings move as one rigid piece
        v = np.unique(W[lab == i])
        if i not in (1, 4, 34, 3, 42, 2, 17, 36, 6, 10, 29, 28, 11, 5, 37, 21): w[v] = weights(P[v].mean(0)[None] * [1, 1, 1], 'leg')[0]
    p0 = pose(P, w); bP, bF, bw = armband(P, W[j])
    n = len(P); P = np.r_[p0, bP]; w = np.r_[w, bw]; W = np.r_[W, bF + n]; reg = np.r_[reg, np.full(len(bF), REG['tag'])]; col = np.r_[col, np.ones((len(bF), 3, 3))]
    kd = np.r_[kd, np.full(len(bF), 'body', object)]
    return P, W, encode(col, reg), reg, w, np.isin(kd, ['leg', 'boot'])


HEAD_K, HEAD_T = .345, np.array([0, 1.574, -.022])


def build_head():
    P, W, lab, col, mid = load('head')
    c, reg = P[W].mean(1), np.full(len(W), REG['hat'])
    reg[lab == 1] = REG['tag']; col[lab == 1] = 1; reg[lab == 7] = REG['neck']; reg[np.isin(lab, [6, 11])] = REG['eye']; reg[np.isin(lab, [8, 12])] = REG['hair']
    reg[np.isin(lab, [3, 4, 14, 15, 10])] = REG['metal']; reg[np.isin(lab, [5, 13])] = REG['skin']
    m, lum = lab == 2, mid.sum(1)
    # the face cover ends at its modelled rim (measured height around the head: highest over the nose)
    az = np.degrees(np.abs(np.arctan2(c[:, 0], -c[:, 2])))
    cover = m & (P[W][:, :, 1].max(1) < np.interp(az, [0, 25, 45, 65, 85, 110, 140], [.090, .083, .071, .064, .059, .054, .051]))
    reg[m] = np.where(lum[m] < .30, REG['hair'], REG['skin']); reg[m] = smooth_labels(W, lab, reg)[m]
    # cheek facets just under the rim, behind the cloth, are skin: patches of 'cover' that never reach below it
    f = np.flatnonzero(cover); e = np.r_[W[f][:, :2], W[f][:, 1:]]; g = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(P),) * 2), False)[1][W[f][:, 0]]
    for i in np.unique(g):
        if P[W[f[g == i]]][:, :, 1].min() > 0: cover[f[g == i]] = False
    reg[m & ~cover & (reg != REG['hair']) & (c[:, 1] < .10) & (c[:, 2] < 0)] = REG['skin']; reg[cover] = REG['neck']
    # the painted skin sits in the hat's baked shadow: back to daylight, its modelling kept
    k = reg == REG['skin']; q = col[k]; lm = q.mean(2, keepdims=True); col[k] = np.array([.27, .145, .090]) * np.clip(lm / np.median(lm), .35, 1.7) ** .8
    k = reg == REG['eye']; col[k] = np.clip(col[k] * 4, 0, .5)
    # a few slack facets span from the cover's rim to the temples in front of the finer skin: out
    ar = np.linalg.norm(np.cross(P[W[:, 1]] - P[W[:, 0]], P[W[:, 2]] - P[W[:, 0]]), axis=1) / 2
    flap = m & (reg == REG['skin']) & (az > 45) & (az < 100) & (c[:, 1] < .115) & (ar > 1.7e-3); print('  temple flaps', flap.sum())
    W, lab, col, reg = W[~flap], lab[~flap], col[~flap], reg[~flap]
    v = np.unique(W[lab == 1]); P[v] = P[v] * [1.03, 1, 1.03]  # the band lies on the crown, not in it
    q = P * HEAD_K + HEAD_T; w = np.zeros((len(P), NB)); y = q[:, 1]
    h, nk = S3(1.49, 1.55, y), S3(1.42, 1.50, y)
    w[:, B['HEA']] = h; w[:, B['NEC']] = (1 - h) * (.25 + .6 * nk); w[:, B['CHE']] = (1 - h) * (.75 - .6 * nk)
    e = encode(col, reg)
    return q, W, e, reg, w, np.isin(lab, [0, 1, 3, 4, 14, 15, 9, 10])


def build_pack():
    P, W, lab, col, mid = load('pack')
    reg = np.full(len(W), REG['pack']); c = P[W].mean(1)
    reg[np.isin(lab, [11, 14, 13, 18, 19, 21, 24, 0, 3, 26])] = REG['metal']; reg[np.isin(lab, [12, 17, 9, 8, 16, 20, 15, 4, 25, 1, 27])] = REG['leather']; reg[lab == 6] = REG['wool']
    k = .9; q = P * [-k, k, -k] + [0, 1.30, .262]
    w = np.zeros((len(P), NB)); w[:, B['CHE']] = 1
    return q, W, encode(col, reg), reg, w


def write(meshes):
    blob, views, acc, js = b'', [], [], []

    def add(a, ct, typ, target, stride=None, norm=False, mm=False):
        nonlocal blob
        blob += b'\0' * (-len(blob) % 4); v = dict(buffer=0, byteOffset=len(blob), byteLength=a.nbytes, target=target)
        if stride: v['byteStride'] = stride
        views.append(v); blob += a.tobytes(); d = dict(bufferView=len(views) - 1, componentType=ct, count=len(a), type=typ)
        if norm: d['normalized'] = True
        if mm: d['min'], d['max'] = a.min(0).tolist(), a.max(0).tolist()
        acc.append(d); return len(acc) - 1
    for name, m in meshes.items():
        at = dict(POSITION=add(m['P'], 5126, 'VEC3', 34962, mm=True), NORMAL=add(m['N'], 5120, 'VEC3', 34962, 4, True), COLOR_0=add(m['C'], 5121, 'VEC4', 34962, 4, True),
                  JOINTS_0=add(m['J'], 5121, 'VEC4', 34962, 4), WEIGHTS_0=add(m['W'], 5121, 'VEC4', 34962, 4, True))
        for k, d in enumerate(m.get('D', [])): at[f'_FIT{k + 1}'] = add(np.c_[np.round(d * 1e4), np.zeros(len(d))].astype('<i2'), 5122, 'VEC3', 34962, 8)  # moves to other fits, 0.1 mm
        big = len(m['P']) > 65535; ix = add(m['I'].ravel().astype('<u4' if big else '<u2'), 5125 if big else 5123, 'SCALAR', 34963)
        js.append(dict(name=name, primitives=[dict(attributes=at, indices=ix)]))
        print(f"{name:10} {len(m['I']):6} triangles {len(m['P']):6} vertices")
    g = dict(asset=dict(version='2.0', generator='LoYa build-partisan.py'), scene=0, scenes=[dict(nodes=list(range(len(js))))], nodes=[dict(mesh=i, name=m['name']) for i, m in enumerate(js)],
             meshes=js, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(blob) + (-len(blob) % 4))])
    blob += b'\0' * (-len(blob) % 4); t = json.dumps(g, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    with open(OUT, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(blob)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(blob), b'BIN\0') + blob)



def main():
    out = {}
    P, F, C, R, W, legs = build_body(); parts = {'legs': (P, F[legs], C[legs], R[legs], W), 'body': (P, F[~legs], C[~legs], R[~legs], W)}
    P, F, C, R, W, hat = build_head(); parts['head'] = (P, F[~hat], C[~hat], R[~hat], W); parts['hat'] = (P, F[hat], C[hat], R[hat], W)
    parts['pack'] = build_pack()
    LO = {'legs': .45, 'body': .27, 'head': .16, 'hat': .2, 'pack': .22}
    for k, p in parts.items():
        out[k + '-hi'] = pack_mesh(*p); out[k + '-lo'] = pack_mesh(*simplify(*p, LO[k]), deg=60)
    write(out)


if __name__ == '__main__':
    main()
