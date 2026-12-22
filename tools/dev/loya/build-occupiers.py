#!/usr/bin/env python3
"""Bakes the two pilot occupiers (Vincent, 22 Dec 2026: "I want the Occupiers to look like this", after his own concept art) from their
generated source models into one small GLB that src/efc/93i-efc-loya-occupiers.js reads: assets/characters/loya-occupiers.glb.

  python3 -I tools/dev/loya/build-occupiers.py SOURCE_DIR assets/characters/loya-occupiers.glb

SOURCE_DIR holds pg-body.glb, pg-head.glb (the grenadier) and fj-body.glb, fj-head.glb (the night jumper): Tripo P2, made in Magnific from our
own model sheets; kept in the project files under liberation-of-yantis/occupier-restyle/source/, too heavy for the repo. Same method as the
militia's body (build-partisan.py, whose functions it uses): split into parts, drop the body's own head and gloves (the rifle hands are the
engine's), bake the texture into vertex colours, move the A-pose onto the engine's rest pose with its bone weights, two levels of detail.
Nothing is recoloured in the game except the red bands, which are the recognition bands (region 'tag')."""
import importlib.util
import os
import sys

import numpy as np

_s = importlib.util.spec_from_file_location('build_partisan', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build-partisan.py'))
bp = importlib.util.module_from_spec(_s); _s.loader.exec_module(bp)
S3, NB, B, REG = bp.S3, bp.NB, bp.B, bp.REG
CLOTH, LEATHER, HARD, METAL, TAG, GLOW = REG['wool'], REG['boot'], REG['skin'], REG['metal'], REG['tag'], 14  # 14: added by 93i
bp.torso = lambda p: p * [.94, 1, 1] + [0, .9, -.004]

# Per soldier: joints of the source A-pose, and what its connected pieces are
WHO = {
    'grenadier': dict(
        src='pg', Q={'sh': (.205, .465, .020), 'el': (.372, .285, .008), 'wr': (.556, .108, -.088), 'hi': (.105, .03, -.012), 'kn': (.132, -.41, -.004), 'an': (.163, -.8235, .026)},
        trousers=[5], coat=[0], drop=[31, 29, 30, 28, 27], hands=[], arm=[], soft=[35], hard=[26, 32, 42], metal=[],
        head=dict(k=.415, t=(0, .6925, -.018), hard=[0, 1, 15, 12, 2, 11, 8, 13, 10], lens=[14, 9], bright=[]), tune={(6, 51, 43, 9): 1.35}),
    'jumper': dict(
        src='fj', Q={'sh': (.205, .455, .006), 'el': (.385, .300, .000), 'wr': (.556, .122, -.096), 'hi': (.100, .03, -.028), 'kn': (.130, -.43, -.004), 'an': (.158, -.8235, .022)},
        trousers=[11, 6, 87], coat=[1], drop=[58, 60], hands=[0, 115], arm=[3, 111, 2, 114, 4, 113], soft=[19, 28, 32, 13, 75, 47, 16, 71, 29, 30, 31, 27], hard=[15, 77, 2, 114, 7, 102], metal=[],
        head=dict(k=.385, t=(0, .7075, -.083), hard=[0, 1, 22, 14, 12, 17, 16, 21, 10, 15, 19], lens=[], bright=[11, 20], tune={(0, 1, 22): .66}), tune={(15, 77, 2, 114): .62}),
}


def own(col):
    """stored square-rooted; the reader (efcLoyaPartRead) then darkens a piece's own colours by a power of 1.7, as for the militia"""
    return np.sqrt(np.clip(col, 0, 1))


def tuned(col, lab, cfg):
    """parts whose paint came out lighter or darker than the concept art, by factor"""
    for ids, k in cfg.get('tune', {}).items(): col = np.where(np.isin(lab, ids)[:, None, None], col * k, col)
    return col


def is_red(mid):
    return (mid[:, 0] > .28) & (mid[:, 0] > mid[:, 1] * 1.7) & (mid[:, 0] > mid[:, 2] * 1.7)


def coat(p):
    """jacket weights; under the armpit a line down between sleeve and flank keeps the flank off the arm (these jackets are wider than the militia's)"""
    s = (np.abs(p[:, 0]) - .2) * .93 + (p[:, 1] - .32) * .36
    k = 1 - S3(.37, .30, p[:, 1]) * (1 - S3(-.022, .022, s))
    w = bp.weights(p, 'body', fore=.108) * k[:, None] + bp.weights(p, 'leg') * (1 - k)[:, None]
    f = .75 * S3(.05, -.02, p[:, 1]) * S3(.15, .09, np.abs(p[:, 0])) * S3(-.05, -.10, p[:, 2])  # the groin flap hangs from the belt: thighs only nudge it
    w *= (1 - f)[:, None]; w[:, B['PEL']] += f
    return w


def body(cfg):
    bp.Q = cfg['Q']; Q = cfg['Q']; P, W, lab, col, mid = bp.load(cfg['src'] + '-body')
    ctr = {i: P[np.unique(W[lab == i])].mean(0) for i in np.unique(lab)}
    out = [i for i, c in ctr.items() if c[1] > .6 or i in cfg['drop'] or i in cfg['hands']]; keep = ~np.isin(lab, out)
    c = P[W].mean(1)
    for s in (-1, 1):  # a sewn-on glove ends at the wrist
        q = bp.side(Q, s); fx = q['wr'] - q['el']; L = np.linalg.norm(fx); keep &= ~((c[:, 0] * s > .4) & ((c - q['el']) @ (fx / L) > L + .04))
    W, lab, col, mid = W[keep], lab[keep], col[keep], mid[keep]
    # the generator left thin spikes hanging from two of the grenadier's pouches
    if cfg['src'] == 'pg':
        for i in (43, 9):
            v = np.unique(W[lab == i]); low = P[v, 1] < .045; good = v[~low]
            for a in v[low]: P[a] = P[good[np.argmin(((P[good] - P[a]) ** 2 * [1, .05, 1]).sum(1))]]
        ok = np.linalg.norm(np.cross(P[W[:, 1]] - P[W[:, 0]], P[W[:, 2]] - P[W[:, 0]]), axis=1) > 1e-9; W, lab, col, mid = W[ok], lab[ok], col[ok], mid[ok]
    c = P[W].mean(1)
    # boots point straight ahead at rest (every pose adds its own turn), blended out above the ankle
    legs = np.isin(lab, cfg['trousers'])
    for s in (-1, 1):
        v = np.unique(W[legs]); v = v[(P[v, 0] * s > 0) & (P[v, 1] < -.62)]; o = np.array(Q['an']) * [s, 1, 1]; q = P[v] - o
        sole = q[q[:, 1] < -.05][:, [0, 2]]; d = np.linalg.svd(sole - sole.mean(0), full_matrices=False)[2][0]; d = d * -np.sign(d[1])
        a = np.arctan2(d[0], -d[1]); print('  boot toe-out removed', np.degrees(a).round(1)); a = a * S3(-.64, -.74, P[v, 1]); C, S = np.cos(a), np.sin(a)
        P[v] = np.c_[C * q[:, 0] + S * q[:, 2], q[:, 1], -S * q[:, 0] + C * q[:, 2]] + o
    c = P[W].mean(1)
    reg = np.full(len(W), CLOTH); reg[(legs & (c[:, 1] < -.70)) | np.isin(lab, cfg['trousers'][1:])] = LEATHER; reg[np.isin(lab, cfg['hard'])] = HARD
    red = is_red(mid); reg[red] = TAG; reg = bp.smooth_labels(W, lab, reg, 1)
    col = np.where((reg == TAG)[:, None, None], .9, col)
    w = np.zeros((len(P), NB)); w[:, 0] = 1; hung = {}
    for i in np.unique(lab):
        f = lab == i; v = np.unique(W[f])
        if i in cfg['trousers']:
            w[v] = bp.weights(P[v], 'leg'); b = np.unique(W[f & (c[:, 1] < -.66)]); w[b] = bp.weights(P[b], 'boot')
        elif i in cfg['coat']: w[v] = coat(P[v])
        elif i in cfg['arm']: w[v] = bp.weights(P[v] if i not in cfg['hard'] else P[v].mean(0)[None], 'body')
        elif i in cfg['soft']: w[v] = bp.weights(P[v], 'leg')
        else: w[v] = bp.weights(P[v].mean(0)[None], 'leg')  # pouches, pads, fittings: one rigid piece
    legpart = legs | (np.array([ctr[i][1] for i in lab]) < -.3)
    return P, W, own(tuned(col, lab, cfg)), reg, w, legpart


def head(cfg):
    h = cfg['head']; P, W, lab, col, mid = bp.load(cfg['src'] + '-head'); col = tuned(col, lab, h)
    reg = np.full(len(W), CLOTH); reg[np.isin(lab, h['hard'])] = HARD; reg[np.isin(lab, h['lens'])] = REG['eye']; reg[np.isin(lab, h['bright'])] = GLOW
    # no bare skin: what shows between goggles and scarf is a dark hood
    skin = (reg == CLOTH) & (mid[:, 0] > mid[:, 2] * 1.35) & (mid[:, 0] > mid[:, 1] * 1.12); print('  skin facets to hood', skin.sum())
    lum = col[skin].mean(2, keepdims=True); col[skin] = np.array([.022, .024, .026]) * np.clip(lum / max(np.median(lum), 1e-4) if skin.any() else 1, .5, 1.6)
    c = P[W].mean(1)
    if h['bright']:  # goggles for the dark: clean pale lenses, big outer pair and small inner pair
        col[reg == GLOW] = [.72, .80, .82]
        pale = (reg != GLOW) & (mid.min(1) > .4) & (c[:, 2] < -.25); col[pale] = [.02, .022, .025]  # painted glints inside the big tubes
        a = np.arange(12) / 12 * 2 * np.pi
        for x in (-.148, .148):  # a clean disc in each instead
            n = len(P); P = np.r_[P, np.c_[x + .031 * np.cos(a), .062 + .031 * np.sin(a), np.full(12, -.399)]]
            f = np.array([[n, n + i + 1, n + i] for i in range(1, 11)]); W = np.r_[W, f]; reg = np.r_[reg, np.full(10, GLOW)]; col = np.r_[col, np.full((10, 3, 3), 1.) * [.72, .80, .82]]
    q = P * h['k'] + np.array(h['t']) + [0, .9, -.004]; y = q[:, 1]; w = np.zeros((len(P), NB))
    a, nk = S3(1.47, 1.54, y), S3(1.40, 1.48, y)
    w[:, B['HEA']] = a; w[:, B['NEC']] = (1 - a) * (.25 + .6 * nk); w[:, B['CHE']] = (1 - a) * (.75 - .6 * nk)
    e = own(col); e[reg == REG['eye']] = np.sqrt(col[reg == REG['eye']])
    return q, W, e, reg, w


def simplify(P, F, C, R, W, keep):
    """still in the A-pose, arms well off the trunk: in the rest pose a sleeve would pick up the weights of a pouch it nearly touches"""
    used, inv = np.unique(F, return_inverse=True)
    return (P[used], inv.reshape(-1, 3), C, R, W[used]) if keep >= 1 else bp.simplify(P[used], inv.reshape(-1, 3), C, R, W[used], keep)


def main():
    out = {}
    HI = dict(legs=1, body=1, head=.72); LO = dict(legs=.22, body=.13, head=.11)
    for name, cfg in WHO.items():
        print(name); P, F, C, R, W, legs = body(cfg)
        for part, p in dict(legs=(P, F[legs], C[legs], R[legs], W), body=(P, F[~legs], C[~legs], R[~legs], W), head=head(cfg)).items():
            for lod, keep, deg in (('hi', HI[part], 38), ('lo', LO[part], 60)):
                q, f, c, r, w = simplify(*p, keep); out[f'{name}-{part}-{lod}'] = bp.pack_mesh(q if part == 'head' else bp.pose(q, w), f, c, r, w, deg=deg)
    bp.write(out)


if __name__ == '__main__':
    main()
