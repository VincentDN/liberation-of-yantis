#!/usr/bin/env python3
"""Bakes the townswomen (22 Dec 2026: a head and a build of their own, no longer the militia man reshaped) into one GLB that
src/efc/93m-efc-loya-townswomen.js reads: assets/characters/loya-townswomen.glb.

  python3 -I tools/dev/loya/build-townswomen.py SOURCE_DIR assets/characters/loya-townswomen.glb

SOURCE_DIR holds four heads (wbun, wbob, wscarf, wold), two outfits (wskirt, wcoat) and bhead.glb of the wardrobe, whose eyes say where a head
sits (Tripo P2, made in Magnific from our own concept sheets; kept in the project files under liberation-of-yantis/townswomen/source/).
Regions, weights, pose and packing are those of build-partisan.py. On top of that:
  - heads: hair, brows, scarf and skin apart, so the game can colour them; the back of the eyes and the inside of the mouth go
  - outfits: the figure's own head goes, its bare hands stay and hang from the forearm (a townswoman carries no rifle)
  - a long skirt follows the thighs of both legs and never folds round one of them"""
import importlib.util
import os
import sys

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('wardrobe', os.path.join(HERE, 'build-wardrobe.py'))
bw = importlib.util.module_from_spec(spec); spec.loader.exec_module(bw)
bp, B, REG, S3, NB = bw.bp, bw.B, bw.REG, bw.S3, bw.NB
SKIN = {'wold': np.array([.27, .155, .105])}
# source heads: eyes, chin (height), eyeballs, lashes, brows, scarf or hair pieces, what is dropped
HEADS = {
    'wbun': dict(eye=.10, chin=-.265, eyes=[1, 2], lash=[], brow=[], hair=[], cloth=[], drop=[]),
    'wbob': dict(eye=.075, chin=-.245, eyes=[4, 5], lash=[3, 7], brow=[2, 6], hair=[0], cloth=[], drop=[]),
    'wscarf': dict(eye=.105, chin=-.245, eyes=[5, 15], lash=[4, 6, 8, 9, 10, 11, 12, 17, 18, 19, 20, 21, 22, 23], brow=[3, 16], hair=[1], cloth=[0, 7, 13, 14], drop=[]),
    'wold': dict(eye=.025, chin=-.315, eyes=[3, 33], lash=[], brow=[], hair=[], cloth=[0, 2, 21], drop=[k for k in range(4, 33) if k != 21]),
}
FACE = .118  # eyes to chin, metres (the figure is scaled down as a whole afterwards: EFC_PEOPLE size)
# source outfits: scale and sole height, joints in the scaled figure (y = 0 at the engine's 0.9 m)
BODIES = {
    'wskirt': dict(k=1.085, sole=-.825, Q=dict(sh=(.150, .505, .008), el=(.258, .312, .006), wr=(.362, .122, -.010), hi=(.105, .03, .015), kn=(.130, -.42, .036), an=(.140, -.8235, .040))),
    'wcoat': dict(k=1.06, sole=-.85, Q=dict(sh=(.152, .505, .030), el=(.268, .309, .037), wr=(.376, .108, .014), hi=(.095, .03, .015), kn=(.113, -.42, .036), an=(.120, -.8235, .042))),
}


def eye_centre(name, ids, k=1, t=0):
    P, W, lab, _, _ = bp.load(name); return (P[np.unique(W[np.isin(lab, ids)])] * k + t).mean(0)


def patches(W, m, n):
    """connected patches of the faces m: their numbers per face"""
    f = np.flatnonzero(m); e = np.r_[W[f][:, :2], W[f][:, 1:]]
    return f, connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n,) * 2), False)[1][W[f][:, 0]]


def add_brows(part, donor):
    """a head whose brows are only paint (lost at this facet size) takes the modelled ones of another, laid on its own forehead"""
    P, W, e, reg, w = part; q, f, qe, qr, qw = donor; k = np.isin(np.arange(len(f)), donor_brows(q, f, qr)); q, f, qe, qr = bw.used(q, f[k], qe[k], qr[k])
    skin = bw.dense(P, W[reg == REG['skin']], 8); skin = skin[skin[:, 2] < -.06]
    q[:, 0] *= .86
    for s in (-1, 1):
        v = np.flatnonzero(q[:, 0] * s > 0); near = [skin[np.hypot(*(skin[:, :2] - x[:2]).T) < .008][:, 2].min() for x in q[v]]; bins = np.round(q[v, 0] / .006); back = {b: q[v][bins == b][:, 2].max() for b in np.unique(bins)}
        inner = np.clip((.045 - np.abs(q[v, 0])) / .035, 0, 1); q[v, 1] += .001 + inner * .006  # raised at the nose: calm, not cross
        q[v, 2] += np.array(near) - np.array([back[b] for b in bins]) + .001
    return np.r_[P, q], np.r_[W, f + len(P)], np.r_[e, qe], np.r_[reg, qr], np.r_[w, bw.head_w(q, 1)]


def donor_brows(P, W, reg):
    """the two small pieces of hair over the eyes"""
    f, g = patches(W, reg == REG['hair'], len(P)); return np.concatenate([f[g == i] for i in np.unique(g) if P[W[f[g == i]]][:, :, 1].max() < 1.675 and P[W[f[g == i]]][:, :, 2].max() < -.09])


def build_head(name, man):
    H = HEADS[name]; P, W, lab, col, mid = bp.load(name); k = ~np.isin(lab, H['drop']); W, lab, col, mid = W[k], lab[k], col[k], mid[k]
    scale = FACE / (H['eye'] - H['chin']); src = eye_centre(name, H['eyes']); own = P
    P = (P - [0, src[1], src[2]]) * scale + [0, man[1] + .012, man[2] + .004]
    c, lum, reg = own[W].mean(1), mid.sum(1), np.full(len(W), REG['skin'])
    n = np.cross(P[W[:, 1]] - P[W[:, 0]], P[W[:, 2]] - P[W[:, 0]]); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
    if name == 'wbun':  # hair and face are one piece: hair is the dark patch that reaches the crown, lashes are the low part of the small ones over the eyes (the brows come from add_brows)
        dark = (lab == 0) & (lum < .95); f, g = patches(W, dark, len(P)); top = np.full(g.max() + 1, -1.); np.maximum.at(top, g, own[W[f]][:, :, 1].max(1)); crown = top[g] > .35; reg[f[crown]] = REG['hair']
        brow = ~crown & (c[f, 2] < -.1) & (c[f, 1] > H['eye'] - .06) & (P[W[f]].mean(1)[:, 1] < man[1] + .0195) & (np.abs(P[W[f]].mean(1)[:, 0]) > .022); reg[f[brow]] = REG['leather']; lid = f[~crown & (c[f, 2] < -.1) & (c[f, 1] > H['eye'] - .06) & ~brow]; col[lid] = np.median(col[(lab == 0) & (lum > 1.2)].reshape(-1, 3), 0); reg[(lab == 0) & (c[:, 2] > .1) & (c[:, 1] > -.12) & (lum < 1.2)] = REG['hair']
    if name == 'wold':  # grey: no redder than it is blue
        grey = (lab == 1) & (mid[:, 0] - mid[:, 2] < .10); reg[grey & (c[:, 1] > H['eye'] + .03)] = REG['hair']
    m = lab == (1 if name in ('wold', 'wbob') else 2 if name == 'wscarf' else 0); sm = bp.smooth_labels(W, lab, reg, 2); reg[m] = sm[m]
    for key, r in (('eyes', 'eye'), ('lash', 'leather'), ('brow', 'hair'), ('hair', 'hair'), ('cloth', 'neck')): reg[np.isin(lab, H[key])] = REG[r]
    k = reg == REG['skin']; q = col[k]; typ = np.median(q.reshape(-1, 3), 0); col[k] = SKIN.get(name, bw.SKIN) * np.clip(q / typ, .25, 1.6) ** .85
    k = reg == REG['hair']; lm = col[k].mean(2, keepdims=True); col[k] = .1 * np.clip(lm / np.median(lm), .45, 2.2) ** .8  # a shade: the game gives the colour
    k = reg == REG['leather']; col[k] = np.clip(col[k], 0, .012)
    keep = ~(np.isin(lab, H['eyes']) & (n[:, 2] > -.15)) & ~((own[W][:, :, 1].max(1) < -.40) & (own[W][:, :, 2].min(1) < -.2) & (reg == REG['skin'])); W, col, reg = W[keep], col[keep], reg[keep]
    P, W, col, reg = bw.used(P, W, col, reg); print(name, 'scale', round(scale, 3), 'y', P[:, 1].min().round(3), P[:, 1].max().round(3), 'z', P[:, 2].min().round(3), P[:, 2].max().round(3), np.bincount(reg, minlength=14))
    if name == 'wbob': P = (P - man) * [.92, .94, .92] + man  # all that hair made it the largest head in the street
    if name == 'wold':  # a finer jaw and nose, thinner brows
        x, y, z = P.T; low = S3(man[1] - .03, man[1] - .10, y) * S3(-.02, -.07, z); nose = S3(.026, .012, np.abs(x)) * S3(man[1] - .06, man[1] - .045, y) * S3(man[1] + .01, man[1] - .01, y)
        base = np.quantile(z[(np.abs(x) < .03) & (y > man[1] + .02) & (y < man[1] + .05)], .1); P = np.c_[x * (1 - .14 * low), y, np.where(z < base, z + nose * (base - z) * .4, z)]
    return P, W, bp.encode(col, reg), reg, bw.head_w(P, .02 if H['cloth'] else 0)


def build_body(name):
    D = BODIES[name]; P, W, lab, col, mid = bp.load(name); own = P[W].mean(1); reg = np.full(len(W), REG['shirt'])
    P = (P - [0, D['sole'], 0]) * D['k'] - [0, .9, 0]; c = P[W].mean(1); y = own[:, 1]
    if name == 'wskirt':
        keep = ~np.isin(lab, [4, 5, 6, 7, 8, 16, 17]); one, hands, boots, legs, knobs = lab == 1, [0, 20], [2, 19], [3, 18], range(9, 16)
        low = one & (mid[:, 0] > mid[:, 2] * 1.02) & (y < .22); reg[low] = REG['pants']; reg[np.isin(lab, legs)] = REG['wool']
    else:
        keep = ~np.isin(lab, [2, 4, 6, 7, 15, 16]); one, hands, boots, legs, knobs = lab == 1, [0, 17], [], [], [8, 9, 10, 11, 12, 13, 14]
        low = one & (y < -.035) & (np.abs(own[:, 0]) < .3) & (mid[:, 1] < mid[:, 2] * 1.16); reg[low | (one & (y < -.12))] = REG['pants']; reg[one & (y < -.68)] = REG['boot']
        reg[lab == 3] = REG['leather']; reg[lab == 5] = REG['neck']
    if name == 'wskirt': keep &= ~(np.isin(lab, legs) & (c[:, 1] > -.45))  # her knees are never seen, and in a stride they came through the skirt
    sm = bp.smooth_labels(W, lab, reg); reg[one] = sm[one]
    reg[np.isin(lab, hands)] = REG['skin']; reg[np.isin(lab, boots)] = REG['boot']; reg[np.isin(lab, list(knobs))] = REG['metal']
    if name == 'wcoat':  # the top of the trousers, under the hem: all of it trousers, and none of the coat's light paint on it
        reg[one & (y > -.2) & (y < -.02) & (own[:, 2] > -.128) & (own[:, 2] < .10) & (np.abs(own[:, 0]) < .115)] = REG['pants']
        k = reg == REG['pants']; typ = np.median(col[k].reshape(-1, 3), 0); col[k] = typ * np.clip(col[k].mean(2, keepdims=True) / typ.mean(), .7, 1.3)
    k = reg == REG['skin']; q = col[k]; col[k] = bw.SKIN * np.clip(q / np.median(q.reshape(-1, 3), 0), .25, 1.6) ** .85
    # the source figure has a longer neck than the engine's rest pose: collar and shoulder line come down to it
    up = P[:, 1] > .505; P[up, 1] = .505 + (P[up, 1] - .505) * .52
    J0, Q0 = dict(bp.J), dict(bp.Q); bp.Q.update(D['Q']); bp.J.update(sh=(.150, 1.400, .012), el=(.243, 1.149, -.0927))
    kd = np.full(len(W), 'body', object); kd[reg == REG['pants']] = 'leg' if name == 'wcoat' else 'skirt'; kd[np.isin(reg, [REG['boot']]) | np.isin(lab, legs)] = 'boot'
    w = np.zeros((len(P), NB)); w[:, 0] = 1
    v = np.unique(W[keep]); w[v] = bp.weights(P[v], 'body', .10)
    for kind in ('leg', 'boot'):
        v = np.unique(W[(kd == kind) & keep])
        if len(v): w[v] = bp.weights(P[v], kind)
    skirt = np.zeros(len(P), bool)
    if name == 'wskirt':  # from the waist down one cloth: each half goes with its own thigh, softly shared in the middle
        skirt[np.unique(W[(kd == 'skirt')])] = True; arm = w[:, [B[a + s] for a in ('UA', 'EL', 'FA', 'TW', 'SHH') for s in 'LR']].sum(1); skirt |= np.isin(np.arange(len(P)), np.unique(W[one])) & (P[:, 1] < .22) & (arm < .02)
        yy = P[skirt, 1] + .9; d = S3(1.0, .74, yy) * .9; r = S3(-.24, .24, P[skirt, 0]); s = np.zeros((skirt.sum(), NB)); up = S3(1.00, 1.10, yy)
        s[:, B['SPI']] = up * (1 - d); s[:, B['PEL']] = (1 - up) * (1 - d); low = S3(.62, .42, yy) * .7  # below the knee it hangs along the shin: swung with the thigh alone the hem flew up and showed the leg
        for a, q in (('L', 1 - r), ('R', r)): s[:, B['TH' + a]] = d * q * (1 - low); s[:, B['SH' + a]] = d * q * low
        w[skirt] = s
    for ids in [[i] for i in knobs] + ([[3]] if name == 'wcoat' else []):  # buttons and belt ride on the trunk
        v = np.unique(W[np.isin(lab, ids)]); w[v] = bp.weights(P[v] * [0, 1, 1], 'leg') if len(ids) and ids[0] == 3 else bp.weights(P[v].mean(0)[None] * [0, 1, 1], 'leg')[0]
    out = bp.pose(P, w); out[skirt] = bp.torso(P[skirt])
    bp.J.clear(); bp.J.update(J0); bp.Q.clear(); bp.Q.update(Q0)
    for h in hands:  # the source's hands are a man's size
        v = np.unique(W[lab == h]); top = out[v][out[v][:, 1] > np.quantile(out[v][:, 1], .9)].mean(0); out[v] = (out[v] - top) * .86 + top
    e = bp.encode(col, reg); print(name, np.bincount(reg[keep], minlength=14)); return bw.used(out, W[keep], e[keep], reg[keep]) + (w[np.unique(W[keep])],)


def main():
    man = eye_centre('bhead', [2, 15], bw.HK, bw.HT); parts = {}
    for n in HEADS: parts['head-' + n] = build_head(n, man)
    parts['head-wbun'] = add_brows(parts['head-wbun'], parts['head-wscarf'])
    for n in BODIES: parts['body-' + n] = build_body(n)
    return parts


KEEP = {REG['eye']: .5, REG['leather']: .45, REG['metal']: .12}
if __name__ == '__main__':
    out = {}
    for k, p in main().items():
        hi = {r: KEEP.get(r, .97) for r in range(14)}; lo = {r: .12 if r == REG['metal'] else .2 for r in range(14)}
        if k == 'body-wcoat': hi[REG['leather']] = 1
        out[k + '-hi'] = bp.pack_mesh(*bp.simplify(*p, hi), deg=38); out[k + '-lo'] = bp.pack_mesh(*bp.simplify(*p, lo), deg=60)
    bp.write(out)
