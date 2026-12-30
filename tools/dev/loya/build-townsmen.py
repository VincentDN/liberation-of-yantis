#!/usr/bin/env python3
"""Bakes the townsmen (23 Dec 2026: heads and clothes of their own, no longer the militia man reshaped) into one GLB that
src/efc/93o-efc-loya-townsmen.js reads: assets/characters/loya-townsmen.glb.

  python3 -I tools/dev/loya/build-townsmen.py SOURCE_DIR assets/characters/loya-townsmen.glb

SOURCE_DIR holds three heads (mold, mheavy, myoung), two outfits (mvest, mcoat) and bhead.glb of the wardrobe, whose eyes say where a head
sits (Tripo P2, made in Magnific from our own model sheets; kept in the project files under liberation-of-yantis/magnific-models/glb/ as
head-old-man, head-heavy-man, head-young-man, body-waistcoat, body-long-coat; bhead is in townswomen/source/).
Regions, weights, pose and packing are those of build-partisan.py, the rest follows build-townswomen.py:
  - heads: hair, brows, moustache and beard take the person's hair colour in the game; the back of the eyes goes
  - outfits: the figure's own head goes, its bare hands stay and hang from the forearm; the waistcoat's sash and the coat's scarf take the
    look's scarf colour; the long coat follows both thighs from the waist down, as the women's skirt does"""
import importlib.util
import os

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('townswomen', os.path.join(HERE, 'build-townswomen.py'))
tw = importlib.util.module_from_spec(spec); spec.loader.exec_module(tw)
bw, bp, B, REG, S3, NB = tw.bw, tw.bp, tw.B, tw.REG, tw.S3, tw.NB
# source heads: scale, eyeballs, lashes, hair pieces (brows and moustache too); one: the piece that is face and hair at once
HEADS = {
    'mold': dict(k=.285, eyes=[5, 7], lash=[4, 8], hair=[1, 2, 3, 6], skin=0),
    'mheavy': dict(k=.290, eyes=[1, 2], lash=[], hair=[], skin=0, one=True),
    'myoung': dict(k=.310, eyes=[3, 4], lash=[], hair=[0, 2, 5], skin=1),
}
# source outfits: joints (y = 0 at the engine's 0.9 m)
BODIES = {
    'mvest': dict(sh=(.170, .505, .035), el=(.298, .265, .052), wr=(.405, .045, .012), hi=(.105, .03, .015), kn=(.130, -.42, .030), an=(.150, -.8235, .045)),
    'mcoat': dict(sh=(.170, .505, .020), el=(.300, .270, .028), wr=(.420, .030, .008), hi=(.100, .03, .015), kn=(.115, -.42, .035), an=(.130, -.8235, .048)),
}


def skin_col(col, k):
    q = col[k]; col[k] = bw.SKIN * np.clip(q / np.median(q.reshape(-1, 3), 0), .25, 1.6) ** .85


def build_head(name, man):
    H = HEADS[name]; P, W, lab, col, mid = bp.load(name); own = P; src = tw.eye_centre(name, H['eyes'])
    P = (P - [0, src[1], src[2]]) * H['k'] + [0, man[1] + .008, man[2] + .002]
    c, lum, reg = own[W].mean(1), mid.sum(1), np.full(len(W), REG['skin'])
    n = np.cross(P[W[:, 1]] - P[W[:, 0]], P[W[:, 2]] - P[W[:, 0]]); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
    if H.get('one'):  # hair, brows and beard are paint on the face: the large dark patches; lids, nostrils and the line of the mouth are small ones
        f, g = tw.patches(W, (lab == H['skin']) & (lum < .92), len(P)); area = np.bincount(g, np.linalg.norm(np.cross(own[W[f, 1]] - own[W[f, 0]], own[W[f, 2]] - own[W[f, 0]]), axis=1) / 2)
        reg[f[area[g] > .002]] = REG['hair']; reg[(lab == H['skin']) & (lum < 1.12) & (c[:, 1] < -.155) & (c[:, 1] > -.40) & (c[:, 2] < -.12)] = REG['hair']; m = lab == H['skin']; reg[m] = bp.smooth_labels(W, lab, reg, 1)[m]
    for key, r in (('eyes', 'eye'), ('lash', 'leather'), ('hair', 'hair')): reg[np.isin(lab, H[key])] = REG[r]
    skin_col(col, reg == REG['skin']); k = reg == REG['eye']; col[k] = col[k] * .65 + col[k].mean(2, keepdims=True) * .3  # (the raid's warm sun turns brown eyes red)
    k = reg == REG['hair']; lm = col[k].mean(2, keepdims=True); col[k] = .1 * np.clip(lm / np.median(lm), .45, 2.2) ** .8  # a shade: the game gives the colour
    k = reg == REG['leather']; col[k] = np.clip(col[k], 0, .012)
    keep = ~(np.isin(lab, H['eyes']) & (n[:, 2] > -.15)); W, col, reg = W[keep], col[keep], reg[keep]
    P, W, col, reg = bw.used(P, W, col, reg); print(name, 'y', P[:, 1].min().round(3), P[:, 1].max().round(3), 'z', P[:, 2].min().round(3), P[:, 2].max().round(3), np.bincount(reg, minlength=14))
    return P, W, bp.encode(col, reg), reg, bw.head_w(P)


def bare_chest(P, W, lab, col, mid):
    """the open collar shows a chest, which the source lacks: a small sheet of skin just behind the shirt and waistcoat"""
    v = P[np.unique(W[np.isin(lab, [6, 11])])]; v = v[v[:, 2] < -.02]; X, Y = np.linspace(-.075, .075, 7), np.linspace(.40, .625, 8)
    def z(x, y):
        near = v[np.hypot(v[:, 0] - x, v[:, 1] - y) < .06]; return near[:, 2].mean() + .012
    q = np.array([[x, y, z(x, y)] for y in Y for x in X]); q[:, 2] += (q[:, 0] / .075) ** 2 * .02; n, a = len(X), len(P)
    f = np.array([t for j in range(len(Y) - 1) for i in range(n - 1) for o in [a + j * n + i] for t in ((o, o + n, o + 1), (o + 1, o + n, o + n + 1))])
    skin = np.median(col[np.isin(lab, [0, 24])].reshape(-1, 3), 0); paint = np.median(mid[np.isin(lab, [0, 24])], 0)
    return np.r_[P, q], np.r_[W, f], np.r_[lab, np.full(len(f), 24)], np.r_[col, np.tile(skin, (len(f), 3, 1))], np.r_[mid, np.tile(paint, (len(f), 1))]


def build_body(name):
    P, W, lab, col, mid = bp.load(name)
    if name == 'mvest': P, W, lab, col, mid = bare_chest(P, W, lab, col, mid)
    own = P[W].mean(1); y = own[:, 1]; reg = np.full(len(W), REG['shirt']); one = lab == 0
    if name == 'mvest':
        keep = ~np.isin(lab, [10, 12, 13, 18, 19, 20]); knobs, legs, coat = [14, 15, 16, 17], [3], []
        for ids, r in (([1, 2, 11, 22, 23], 'wool'), ([5, 7, 8, 9], 'neck'), (legs, 'pants'), ([4, 21], 'boot'), ([0, 24], 'skin'), (knobs, 'leather')): reg[np.isin(lab, ids)] = REG[r]
    else:
        bare = one & (mid[:, 0] - mid[:, 2] > .13); head = one & ((y > .68) | (bare & (y > .5))); hand = bare & (y < .12) & (np.abs(own[:, 0]) > .3)
        reg[hand] = REG['skin']; reg[one & (y < -.60)] = REG['boot']; reg[one] = bp.smooth_labels(W, lab, reg)[one]
        knobs, legs, coat = [7, 8, 9, 10, 11], [3], [0, 1, 2, 14, 15]
        for ids, r in ((legs, 'pants'), ([5], 'neck'), (knobs, 'leather')): reg[np.isin(lab, ids)] = REG[r]
        keep = ~np.isin(lab, [4, 6, 12, 13]) & ~head & ~((lab == 3) & (y > -.30))  # (the trousers under the coat are never seen)
    skin_col(col, reg == REG['skin'])
    up = P[:, 1] > .505; P[up, 1] = .505 + (P[up, 1] - .505) * .52  # the source figure's neck is longer than the engine's rest pose
    J0, Q0 = dict(bp.J), dict(bp.Q); bp.Q.update(BODIES[name])
    boot = reg == REG['boot']; w = np.zeros((len(P), NB)); w[:, 0] = 1
    for kind, m in (('body', ~boot & ~np.isin(lab, legs)), ('leg', np.isin(lab, legs)), ('boot', boot)):
        v = np.unique(W[m & keep])
        if len(v): w[v] = bp.weights(P[v], kind, .085 if coat and kind == 'body' else None)
    skirt = np.zeros(len(P), bool)
    if coat:  # from the waist down one cloth: each half goes with its own thigh, softly shared in the middle
        skirt[np.unique(W[np.isin(lab, coat) & (reg == REG['shirt']) & keep])] = True; arm = w[:, [B[a + s] for a in ('UA', 'EL', 'FA', 'TW', 'SHH') for s in 'LR']].sum(1)
        skirt &= (P[:, 1] < .22) & (arm < .02) & (np.abs(P[:, 0]) < .30)
        yy = P[skirt, 1] + .9; d = S3(1.0, .74, yy) * .9; r = S3(-.20, .20, P[skirt, 0]); s = np.zeros((skirt.sum(), NB)); hi = S3(1.00, 1.10, yy)
        s[:, B['SPI']] = hi * (1 - d); s[:, B['PEL']] = (1 - hi) * (1 - d); low = S3(.62, .42, yy) * .7  # below the knee it hangs along the shin: swung with the thigh alone the hem flew up and showed the leg
        for a, q in (('L', 1 - r), ('R', r)): s[:, B['TH' + a]] = d * q * (1 - low); s[:, B['SH' + a]] = d * q * low
        w[skirt] = s
    for i in knobs:  # buttons ride on the trunk
        v = np.unique(W[lab == i]); w[v] = bp.weights(P[v].mean(0)[None] * [0, 1, 1], 'leg')[0]
    out = bp.pose(P, w); out[skirt] = bp.torso(P[skirt])
    bp.J.clear(); bp.J.update(J0); bp.Q.clear(); bp.Q.update(Q0)
    e = bp.encode(col, reg); print(name, np.bincount(reg[keep], minlength=14)); return bw.used(out, W[keep], e[keep], reg[keep]) + (w[np.unique(W[keep])],)


KEEP = {REG['eye']: .16, REG['leather']: .3}
if __name__ == '__main__':
    man, parts, out = tw.eye_centre('bhead', [2, 15], bw.HK, bw.HT), {}, {}
    for h in HEADS: parts['head-' + h] = build_head(h, man)
    for b in BODIES: parts['body-' + b] = build_body(b)
    for k, p in parts.items():
        hi = {r: KEEP.get(r, .97) for r in range(14)}; lo = {r: .04 if r == REG['eye'] else .12 if r == REG['leather'] else .24 if k == 'body-mcoat' else .2 for r in range(14)}
        out[k + '-hi'] = bp.pack_mesh(*bp.simplify(*p, hi), deg=38); out[k + '-lo'] = bp.pack_mesh(*bp.simplify(*p, lo), deg=60)
    bp.write(out)
