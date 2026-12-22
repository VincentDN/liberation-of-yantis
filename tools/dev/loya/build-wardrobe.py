#!/usr/bin/env python3
"""Bakes the militia's wardrobe (Vincent, 21 Dec 2026: hats and scarves fitted to the new head, differently shaped jackets, chest rigs and
packs) into one GLB that src/efc/93h-efc-loya-wardrobe.js reads: assets/characters/loya-wardrobe.glb.

  python3 -I tools/dev/loya/build-wardrobe.py SOURCE_DIR assets/characters/loya-wardrobe.glb

SOURCE_DIR holds the models of build-partisan.py plus bhead, beanie, wrap, scarf, jfield, jsmock, jvest, jcoat, rband, rchest, pcrate, pday
and pduffel (Tripo P2, made in Magnific from our own concept sheets; kept in the project files under
liberation-of-yantis/militia-redesign/source/). Regions, weights, pose and packing are those of build-partisan.py. On top of that:
  - the bare head sits where the first sculpted head sits; every hat and cover is pushed clear of its measured hull
  - a head piece 'scalp' holds the crown on its own, so a hat replaces it instead of fighting it
  - the recon hood and its mantle are built from measurements alone (wardrobe_hood.py)
  - every chest rig is wrapped onto each jacket's measured torso; one mesh carries the other jackets' shapes as offsets (_J1, _J2...)"""
import importlib.util
import os
import sys

import numpy as np
from scipy.spatial import cKDTree

spec = importlib.util.spec_from_file_location('partisan', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build-partisan.py'))
bp = importlib.util.module_from_spec(spec); spec.loader.exec_module(bp)
spec = importlib.util.spec_from_file_location('wardrobe_hood', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wardrobe_hood.py'))
wh = importlib.util.module_from_spec(spec); spec.loader.exec_module(wh)
B, REG, S3, NB = bp.B, bp.REG, bp.S3, bp.NB
SKIN = np.array([.30, .165, .105])
Q0 = dict(bp.Q)
ARMS = {'smock': dict(sh=(.205, .505, .025), el=(.332, .285, .010), wr=(.428, .055, -.048)), 'coat': dict(el=(.332, .285, .048), wr=(.428, .055, -.030))}  # source figures that hold their arms a little further forward
JACKETS = ['field', 'smock', 'vest', 'coat']


def used(P, W, col, reg):
    v, inv = np.unique(W, return_inverse=True)
    return P[v], inv.reshape(-1, 3), col, reg


# ---------- hull: outermost distance of a mesh from a centre, per direction ----------
def dense(P, W, n=6):
    f = P[W]
    return np.concatenate([f[:, 0] * i + f[:, 1] * k + f[:, 2] * (1 - i - k) for i in np.linspace(0, 1, n) for k in np.linspace(0, 1 - i, max(2, int(n * (1 - i)) + 1))])


class Hull:
    def __init__(self, pts, c, spread=.10):
        q = pts - c; self.p, self.c, self.r = pts, np.asarray(c), np.linalg.norm(q, axis=1); self.t = cKDTree(q / self.r[:, None]); self.s = spread

    def at(self, p, how=np.max, spread=None, far=True):
        """per point: the hull's distance in its direction; far False: 0 where the hull has no surface there"""
        q = p - self.c; d = q / np.maximum(np.linalg.norm(q, axis=1), 1e-9)[:, None]; near = self.t.query_ball_point(d, spread or self.s)
        one = self.t.query(d)[1]
        return np.array([how(self.r[n]) if n else (self.r[o] if far else 0) for n, o in zip(near, one)])


def outside(p, hull, gap, near=.045, soft=.09):
    """a cloth piece moved out along its directions until its inner side clears the hull by gap; its own thickness and folds stay"""
    q = p - hull.c; r = np.linalg.norm(q, axis=1); d = q / np.maximum(r, 1e-9)[:, None]
    need = np.maximum(0, hull.at(p, spread=near, far=False) + gap - Hull(p, hull.c).at(p, np.min, near))
    ns = cKDTree(d).query_ball_point(d, soft); push = np.array([max(need[n].mean(), .75 * need[n].max()) for n in ns])
    push = np.array([push[n].mean() for n in ns])  # (no steps between neighbours)
    return p + d * push[:, None]


def ring(pts, az, y, gap):
    """a closed ring round the head at height y per azimuth, 'gap' outside the measured points (the nearest height where there are none)"""
    gap = np.broadcast_to(gap, len(az))
    d = pts - HC; a = np.arctan2(d[:, 0], -d[:, 2]); r = np.linalg.norm(d[:, [0, 2]], axis=1)
    R = np.zeros(len(az))
    for i, (x, h) in enumerate(zip(az, y)):
        k = np.abs((a - x + np.pi) % (2 * np.pi) - np.pi) < .16; dy = np.abs(pts[k, 1] - h); R[i] = r[k][dy < max(.008, dy.min() + .003)].max() + gap[i]
    return np.stack([HC[0] + np.sin(az) * R, y, HC[2] - np.cos(az) * R], 1)


def tube(n, rows, P, c):
    """triangles of 'rows' rings of n points, facing away from c"""
    W = np.array([x for r in range(rows - 1) for i in range(n) for a, b, e, d in [(r * n + i, r * n + (i + 1) % n, r * n + n + i, r * n + n + (i + 1) % n)] for x in ((a, b, e), (b, d, e))])
    g = np.cross(P[W[:, 1]] - P[W[:, 0]], P[W[:, 2]] - P[W[:, 0]])
    return W[:, ::-1] if (g * (P[W].mean(1) - c)).sum() < 0 else W


# ---------- head ----------
HK, HT = .318, np.array([0, 1.585, -.045])
HC = np.array([0, 1.625, -.035])


def head_w(q, stiff=0.):
    w = np.zeros((len(q), NB)); y = q[:, 1] + stiff; h, nk = S3(1.49, 1.55, y), S3(1.42, 1.50, y)
    w[:, B['HEA']] = h; w[:, B['NEC']] = (1 - h) * (.25 + .6 * nk); w[:, B['CHE']] = (1 - h) * (.75 - .6 * nk)
    return w


def rim(p):
    """height of the scalp's lower edge: under every hat's rim (forehead, temples, nape)"""
    az = np.degrees(np.abs(np.arctan2(p[..., 0], -(p[..., 2] - HC[2]))))
    return np.interp(az, [0, 40, 90, 140, 180], [1.690, 1.690, 1.678, 1.662, 1.655])


def build_face(parts):
    P, W, lab, col, mid = bp.load('bhead')
    k = np.isin(lab, [0, 1, 2, 11, 15]); W, lab, col, mid = W[k], lab[k], col[k], mid[k]
    P = P * HK + HT; c, reg, lum = P[W].mean(1), np.full(len(W), REG['skin']), mid.sum(1)
    reg[np.isin(lab, [1, 11])] = REG['hair']; reg[np.isin(lab, [2, 15])] = REG['eye']
    m = lab == 0; hair = m & (lum < 1.15) & ((c[:, 1] > 1.60) | (c[:, 2] > .0)) & ~((c[:, 2] < -.10) & (c[:, 1] < 1.68)); reg[hair] = REG['hair']
    reg[m] = bp.smooth_labels(W, lab, reg)[m]
    k = reg == REG['skin']; q = col[k]; typ = np.median(q.reshape(-1, 3), 0); col[k] = SKIN * np.clip(q / typ, .25, 1.6) ** .85
    k = reg == REG['hair']; col[k] = np.clip(col[k], .008, .06)
    # the crown under any hat is its own piece: cut along the rim by whole facets, both sides share the border corners
    top = (P[W][:, :, 1] > rim(P[W])).all(1) & (lab == 0)
    col = bp.encode(col, reg); w = head_w(P)
    # so are the jaw and neck, which the face cover hides
    az = np.degrees(np.abs(np.arctan2(P[W][:, :, 0], -P[W][:, :, 2]))); jaw = (P[W][:, :, 1] < bp.HEAD_T[1] + bp.HEAD_K * np.interp(az, [0, 25, 45, 65, 85, 110, 140], [.055, .05, .04, .03, .028, .024, .02])).all(1) & (lab == 0)
    rest = ~top & ~jaw; parts['jaw'] = (P, W[jaw], col[jaw], reg[jaw], w)
    parts['face'] = (P, W[rest], col[rest], reg[rest], w); parts['scalp'] = (P, W[top], col[top], reg[top], w)
    skin = lab == 0; cut = lambda k: Hull(dense(P, W[skin & ~k]), HC)
    return cut(skin & False), cut(top), cut(jaw)  # the whole head, without the crown (hats), without the jaw (cover)


def fit_hat(name, k, t, hull, region, gap=.004, turn=0.):
    P, W, lab, col, mid = bp.load(name)
    a = np.radians(turn); R = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
    P = outside((P @ R.T) * k + t, hull, gap); reg = np.full(len(W), REG[region])
    return P, W, lab, col, reg


def build_headwear(parts, hull, brow, cheek):
    P, W, lab, col, reg = fit_hat('beanie', np.array([.69, .68, .73]), np.array([0, 1.698, -.030]), brow, 'hat')
    parts['beanie'] = (P, W, bp.encode(col, reg), reg, head_w(P, 1))
    P, W, lab, col, reg = fit_hat('wrap', np.array([.93, .95, .97]), np.array([0, 1.671, -.022]), brow, 'hat')
    parts['wrap'] = (P, W, bp.encode(col, reg), reg, head_w(P, 1))
    # headband: a folded strip round the forehead, dipping at the back, with the wrap's knot
    n, Y = 28, [(-.017, .002), (-.012, .007), (0, .0085), (.012, .007), (.017, .002)]
    az = np.arange(n) / n * 2 * np.pi; yc = 1.678 - .030 * S3(.9, 2.6, np.minimum(az, 2 * np.pi - az))
    bP = np.concatenate([ring(hull.p, az, yc + dy, o) for dy, o in Y]); bW = tube(n, len(Y), bP, HC)
    bC = np.full((len(bW), 3, 3), .2) * (.85 + .3 * np.random.RandomState(3).rand(len(bW), 1, 1))
    kP, kW, kl, kc, _ = bp.load('wrap'); knot = kl != np.bincount(kl).argmax(); kP, kW, kc, _ = used(kP, kW[knot], kc[knot], None)
    back = bP[2 * n + n // 2]; kP = (kP - [kP[:, 0].mean(), kP[:, 1].max(), kP[:, 2].min()]) * .95 + back + [0, .014, -.004]
    P, W, col = np.r_[bP, kP], np.r_[bW, kW + len(bP)], np.r_[bC, np.full(kc.shape, 1.) * .2 * (kc / np.median(kc))]; reg = np.full(len(W), REG['hat'])
    parts['band'] = (P, W, bp.encode(col, reg), reg, head_w(P, 1))
    # the boonie made with the first head, eased over the bare one (that first head keeps its own)
    P0, W0, col0, reg0, w, hat = bp.build_head(); P, W, col, reg = used(P0, W0[hat], col0[hat], reg0[hat]); P = outside(P, brow, .004); parts['boonie'] = (P, W, col, reg, head_w(P, 1))
    # face cover: the first head's own, on the bare head
    k = reg0 == REG['neck']; P, W, col, reg = used(P0, W0[k], col0[k], reg0[k]); P = outside(P, cheek, .004); parts['mask'] = (P, W, col, reg, head_w(P))


def build_neck(parts, hull, torso):
    # shemagh: a wound ring over the collar with a short point (Vincent, 11 Dec: no bib, the rig carries the chest)
    P, W, lab, col, mid = bp.load('scarf'); P = P * [.86, .86, .86]; low = P[:, 1] < -.02; P[low, 1] = -.02 + (P[low, 1] + .02) * .55
    P = P + [0, 1.482, -.030]; reg = np.full(len(W), REG['neck']); w = head_w(P, -.02)
    parts['scarf'] = (P, W, bp.encode(col, reg), reg, w)
    # gaiter: a snug knitted tube from the collar up to the jaw
    n, R = 18, [(1.418, .006), (1.442, .007), (1.466, .006), (1.490, .0065), (1.510, .005), (1.516, .001)]
    az = np.arange(n) / n * 2 * np.pi; rs = np.random.RandomState(5); f = np.cos(az)
    neck = hull.p[(hull.p[:, 1] < 1.50) | (hull.p[:, 2] > -.07)]; neck = neck[neck[:, 2] > -.115]  # (not the chin)
    rows = [ring(neck, az, y - .016 * f, g + (.003 * np.sin(az * 5 + i * 2.1) + .002 * np.sin(az * 3 - i)) * (0 < i < 5)) for i, (y, g) in enumerate(R)]
    P = np.concatenate(rows); W = tube(n, len(R), P, [0, 1.47, -.03])
    col = .2 * (.8 + .4 * rs.rand(len(W), 1, 1)) * np.ones((len(W), 3, 3)); reg = np.full(len(W), REG['neck'])
    parts['gaiter'] = (P, W, bp.encode(col, reg), reg, head_w(P, -.01))


# ---------- jackets (source pose until bp.pose) ----------
def build_jacket(name):
    """one jacket's sleeves and trunk: hands, head, hat, trousers and boots of the source figure dropped, colours sorted into regions"""
    P, W, lab, col, mid = bp.load('j' + name); bp.Q.update({**Q0, **ARMS.get(name, {})})
    if name == 'field': P = P * (.9 / .875)  # (its sheet was cropped a little tighter: same figure height as the others)
    c, lum = P[W].mean(1), mid.sum(1); gr, br = mid[:, 1] / np.maximum(mid[:, 0], .01), mid[:, 2] / np.maximum(mid[:, 0], .01)
    big = lab == np.bincount(lab).argmax(); brown, cream = gr < .60, (br > .755) & (lum > .7); reg = np.full(len(W), REG['shirt'])
    face = (c[:, 1] > .60) & ((np.hypot(c[:, 0] / .092, (c[:, 2] + .012) / .118) < 1) | (brown & (np.abs(c[:, 0]) < .13)) | ((np.abs(c[:, 0]) < .07) & (c[:, 2] < .0)))  # the source figure's own head and wrap
    if name == 'field':
        keep = np.isin(lab, [1, 26]) & ~((lab == 26) & (c[:, 1] > .63)); reg[lab == 26] = REG['wool']
    elif name == 'smock':
        laces = np.isin(lab, [4, 5, 8, 10, 11, 14, 17, 18]); keep = laces | (big & (c[:, 1] < .70) & ~face)
        reg[big & brown] = REG['wool']; reg[laces] = REG['leather']
    elif name == 'vest':
        big = lab == 0; fit = np.isin(lab, [3, 17, 11, 12, 13, 14]); keep = fit | (big & ~face & (c[:, 1] < .73))
        arm = big & (np.abs(c[:, 0]) > .26); reg[big & cream] = REG['wool']; reg[arm & ~cream & (c[:, 1] < .30)] = REG['skin']; col[np.isin(lab, [3, 17])] = np.median(col[big & ~brown & ~cream].reshape(-1, 3), 0) * .7; reg[big & brown & ~arm] = REG['wool']
        reg[np.isin(lab, [11, 12, 13, 14])] = REG['metal']
    else:
        # sheepskin: collar and lapels by colour, cuffs and hem by place (their folds are painted as dark as the leather)
        keep = big & (c[:, 1] > -.062) & ~((c[:, 1] < .012) & ~((br > .52) & (lum > .55))) & ~face & (c[:, 1] < .78); d = np.zeros(len(c))
        for s in (-1, 1): j = bp.side(bp.Q, s); fx = j['wr'] - j['el']; d = np.maximum(d, (c[:, 0] * s > .27) * ((c - j['el']) @ fx) / (fx @ fx))
        trim = np.where((c[:, 1] > .35) & (np.abs(c[:, 0]) < .2), (br > .70) & (lum > .5), (c[:, 1] < .012) | (d > .67)); reg[big & trim] = REG['wool']
    reg[big] = bp.smooth_labels(W, lab, reg)[big]
    for s in (-1, 1):  # hands off; bare forearms end under the engine's gloves
        j = bp.side(bp.Q, s); fx = j['wr'] - j['el']; L = np.linalg.norm(fx); d = (c - j['el']) @ fx / L; keep &= ~((c[:, 0] * s > .2) & (((d > L * .6) & (gr < .86)) | (d > L * 1.03) if name == 'smock' else (d > L * 1.02) & (brown | (name == 'vest'))))
    if name == 'vest':
        k = reg == REG['skin']; q = col[k]; col[k] = SKIN * np.clip(q / np.median(q.reshape(-1, 3), 0), .25, 1.6) ** .85
    P, W, col, reg = used(P, W[keep], col[keep], reg[keep]); w = bp.weights(P, 'body', .15 if name == 'smock' else .125); tri = add_band(name, (P, W, col, reg, w)); bp.Q.update(Q0)
    return (P, W, col, reg, w), tri


def add_band(name, J):
    P, W, col, reg, w = J; D = {'vest': (.060, .118)}.get(name, (.112, .176)); arm = (P[W][:, :, 0].mean(1) < (-.15 if name == 'vest' else -.17)) & (w[:, [B['UAR'], B['UAL'], B['ELR'], B['ELL'], B['TWR'], B['TWL']]].sum(1)[W].min(1) > .55) & (reg != REG['skin'])
    j = bp.side(bp.Q, -1); ax = (j['el'] - j['sh']) / np.linalg.norm(j['el'] - j['sh']); e = P[W] - j['sh']; arm &= np.linalg.norm(e - (e @ ax)[..., None] * ax, axis=2).max(1) < .108  # the sleeve only, not the armpit
    bP, bF, bw = bp.armband(P, W[arm], *D)
    return (np.r_[bp.pose(P, w), bP], np.r_[W, bF + len(P)], bp.encode(np.r_[col, np.ones((len(bF), 3, 3))], np.r_[reg, np.full(len(bF), REG['tag'])]),
            np.r_[reg, np.full(len(bF), REG['tag'])], np.r_[w, bw])


# ---------- chest rigs ----------
TC = np.array([0, .36, .02])


def torso_hull(J, name):
    """the jacket's trunk as the straps feel it: no sleeves, no collar or hood (straps run under those)"""
    P, W, col, reg, w = J; f = P[W]; c = f.mean(1); arm = w[:, [B[b + s] for b in ('UA', 'EL', 'FA', 'TW') for s in 'LR']].sum(1)[W].max(1)
    k = (arm < .35) & ~((np.abs(c[:, 0]) < .13) & (c[:, 1] > .55)) & (c[:, 1] > .0)
    if name == 'smock': k &= ~((c[:, 1] > .48) & (c[:, 2] > .05) & (np.abs(c[:, 0]) < .17))
    return Hull(dense(P, W[k], 8), TC)


def wrap_on(p, W, lab, hull, gap, rigid):
    """a rig drawn onto a trunk: every point keeps its height above the rig's own inner side; pouches and fittings move as one piece"""
    q = p - TC; r = np.linalg.norm(q, axis=1); d = q / r[:, None]; own = Hull(p, TC).at(p, np.min, .13)
    H = hull.at(p, lambda x: np.percentile(x, 92), .09); t = cKDTree(d); ns = t.query_ball_point(d, .10); H = np.array([H[n].mean() for n in ns]); own = np.array([own[n].mean() for n in ns])
    H = np.maximum(H, hull.at(p, np.max, .035) - .004)
    move = d * (H + gap - own)[:, None]; out = p + move
    for i in np.intersect1d(rigid, lab):
        v = np.unique(W[lab == i]); out[v] = p[v] + move[v].mean(0)
    return out


def build_rigs(parts, J, hulls):
    src, worn = {}, {j: [] for j in JACKETS}
    P, W, lab, col, mid = bp.load('rband'); reg = np.full(len(W), REG['leather']); g = np.asarray(mid); size = np.bincount(lab)
    reg[np.isin(lab, [25, 29])] = REG['metal']
    small = (size[lab] < 150) & (P[W].mean(1)[:, 1] > -.12); reg[small & (g[:, 1] > g[:, 0] * .45) & (g.sum(1) > .16)] = REG['metal']  # brass in leather loops
    src['bandolier'] = (P * [1.30, 1.36, 1.22] + [0, .372, .012], W, lab, col, reg, [i for i in range(lab.max() + 1) if i not in (3, 7, 5)], .004)
    P, W, lab, col, mid = bp.load('rchest'); c = P[W].mean(1); k = ~np.isin(lab, [9, 13]) & ~((lab == 3) & (c[:, 1] < -.118) & (c[:, 2] > .0)); W, lab, col, mid = W[k], lab[k], col[k], mid[k]; reg = np.full(len(W), REG['rig'])
    y = P[W].mean(1)[:, 1]; reg[np.isin(lab, [1, 2, 4, 7, 12, 16, 17, 20]) | ((lab == 3) & (y > .038))] = REG['leather']; reg[np.isin(lab, [6, 18, 5, 10, 14])] = REG['metal']; reg[np.isin(lab, [6, 18])] = REG['metal']
    src['chest'] = (P * [1.20, 1.20, 1.16] + [0, .385, .012], W, lab, col, reg, [i for i in range(lab.max() + 1) if i not in (2, 3)], .005)
    P, W, lab, col, mid = bp.load('body'); br, gr = mid[:, 2] / np.maximum(mid[:, 0], .02), mid[:, 1] / np.maximum(mid[:, 0], .02); c = P[W].mean(1); one = lab == 1
    reg = np.where(one, REG['shirt'], REG['rig']); vest = one & (c[:, 2] < -.045) & (np.abs(c[:, 0]) < .185) & (c[:, 1] > .135) & (c[:, 1] < .50) & ((br > .60) | (gr < .80)); reg[vest] = REG['rig']
    reg[one] = bp.smooth_labels(W, lab, reg)[one]; reg[np.isin(lab, [17, 36, 6, 10, 29, 32])] = REG['leather']; reg[np.isin(lab, [40, 41, 14, 33, 16, 32])] = REG['metal']
    k = ~np.isin(lab, [19, 13, 20, 22, 23, 27, 24, 0, 43, 4, 34, 3, 42, 2, 21, 5, 37]) & ~(one & (reg != REG['rig'])); W, lab, col, reg = W[k], lab[k], col[k], reg[k]
    src['vest'] = (P, W, lab, col, reg, [i for i in np.unique(lab) if i not in (1, 17, 36, 6, 10, 29, 28, 11)], .005)
    for name, (P, W, lab, col, reg, rigid, gap) in src.items():
        v, inv = np.unique(W, return_inverse=True); P, W = P[v], inv.reshape(-1, 3); shapes = []
        for j in JACKETS:
            q = wrap_on(P, W, lab, hulls[j], gap + (.012 if j == 'coat' else 0), rigid)
            if j == JACKETS[0]:
                w = bp.weights(q, 'leg')
                for i in np.intersect1d(rigid, lab): u = np.unique(W[lab == i]); w[u] = bp.weights(q[u].mean(0)[None], 'leg')[0]
            shapes.append(bp.pose(q, w)); worn[j].append((q, W))
        parts['rig-' + name] = (shapes[0], W, bp.encode(col, reg), reg, w, np.stack([s - shapes[0] for s in shapes[1:]]))
    return worn


# ---------- packs: against the back of the plain jacket (the engine adds each jacket's own thickness) ----------
BACK = .136


def build_packs(parts):
    wood = {'crate': ([2, 3], [0, 31], range(35)), 'day': ([], [2, 21, 0 + 99], [12, 13, 7, 8, 17, 18, 10, 9]), 'duffel': ([1], [5, 11, 8, 13], [2, 3, 4, 6, 7, 9, 10, 12])}
    for name, k, y in (('crate', 1.08, 1.255), ('day', .90, 1.265), ('duffel', .92, 1.265)):
        P, W, lab, col, mid = bp.load('p' + name); wool, metal, own = wood[name]; reg = np.full(len(W), REG['pack'])
        reg[np.isin(lab, list(own))] = REG['leather']; reg[np.isin(lab, wool)] = REG['pack'] if name == 'crate' else REG['wool']; reg[np.isin(lab, metal)] = REG['metal']
        if name == 'day':
            reg[np.isin(lab, [1, 2, 3, 4, 20, 21, 22, 23])] = REG['metal']  # canteens
            k2 = ~np.isin(lab, [10, 11, 12, 7, 17, 14, 16]); W, lab, col, reg = W[k2], lab[k2], col[k2], reg[k2]  # (the strap painted on both faces: outer one stays)
        P, W, col, reg = used(P, W, col, reg); q = P * [-k, k, -k]; q = q + [0, y, BACK - np.percentile(q[:, 2], 1)]
        w = np.zeros((len(q), NB)); w[:, B['CHE']] = 1; parts['pack-' + name] = (q, W, bp.encode(col, reg), reg, w)


def main():
    parts = {}; whole, brow, cheek = build_face(parts); build_headwear(parts, whole, brow, cheek); build_neck(parts, whole, None)
    J = {}
    for n in JACKETS: J[n], parts['jacket-' + n] = build_jacket(n)
    hulls = {n: torso_hull(J[n], n) for n in JACKETS}
    worn = build_rigs(parts, J, hulls); build_packs(parts)
    hood = wh.build(sys.modules[__name__], bp, J, worn, parts, whole.p); parts['hood-hi'], parts['hood-lo'] = hood['hi'], hood['lo']  # (made in both levels of detail)
    for n in JACKETS:  # where each jacket's back is: the engine moves the packs by the difference (EFC_LOYA_WARDROBE.back)
        q = parts['jacket-' + n][0]; m = (np.abs(q[:, 0]) < .13) & (q[:, 1] > 1.0) & (q[:, 1] < 1.52); print(f'  back of {n}: {np.percentile(q[m, 2], 97):.3f}')
    return parts


def level(p, keep, deg):
    """one level of detail as an indexed mesh; a rig's moves to the other jackets follow its vertices"""
    q = p[:5] if keep == 1 else bp.simplify(*p[:5], keep); m = bp.pack_mesh(*q, deg=deg)
    if len(p) > 5:
        d, near = cKDTree(p[0]).query(q[0][m['K']], 3); k = 1 / (d + 1e-4); k /= k.sum(1, keepdims=True); m['D'] = [(o[near] * k[..., None]).sum(1) for o in p[5]]
    return m


if __name__ == '__main__':
    out = {}
    for k, p in main().items():
        if k.startswith('hood'): out[k] = level(p, 1, 9); continue
        out[k + '-hi'] = level(p, 1, 38); out[k + '-lo'] = level(p, 1 if k in ('gaiter', 'scalp') else .2 if k.startswith(('face', 'rig', 'pack')) else .27, 60)
    bp.write(out)
