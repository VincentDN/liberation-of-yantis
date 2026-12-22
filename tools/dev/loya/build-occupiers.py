#!/usr/bin/env python3
"""Bakes the ten occupiers (Vincent, 22 Dec 2026: "I want the Occupiers to look like this", after his own concept art, then "make sure they all
have distinct Stahlmhelm variations and helmet attachments") from their generated source models into assets/characters/loya-occupiers.glb,
which src/efc/93i-efc-loya-occupiers.js reads.

  python3 -I tools/dev/loya/build-occupiers.py SOURCE_DIR assets/characters/loya-occupiers.glb [id ...]

SOURCE_DIR holds <id>-body.glb and <id>-head.glb: Tripo P2, made in Magnific from our own model sheets; kept in the project files under
liberation-of-yantis/occupier-restyle/source/v2/, too heavy for the repo. Same method as the militia's body (build-partisan.py, whose
functions it uses): drop the body's own head and gloves (the rifle hands are the engine's), bake the texture into vertex colours, move the
A-pose onto the engine's rest pose with its bone weights, two levels of detail. The joints are measured on each body, so another soldier
needs only a line in WHO. The red bands are the recognition bands (region 'tag'); nothing else is recoloured in the game.
With ids after the output only those are baked (into a file with only them, for a quick look)."""
import importlib.util
import os
import sys

import numpy as np

ONLY = sys.argv[3:]; sys.argv = sys.argv[:3]
_s = importlib.util.spec_from_file_location('build_partisan', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build-partisan.py'))
bp = importlib.util.module_from_spec(_s); _s.loader.exec_module(bp)
S3, NB, B, REG = bp.S3, bp.NB, bp.B, bp.REG
CLOTH, LEATHER, HARD, METAL, TAG, GLOW = REG['wool'], REG['boot'], REG['skin'], REG['metal'], REG['tag'], 14  # 14: added by 93i

# k, top: head size (metres for the whole bust) and where its top sits over the ground minus .9; dz, dy: nudge of the head. cut: the body's own neck
# ends here. hem: how far down a coat's skirt reaches (its two halves then follow both thighs softly). hard: the outfit is plated all over.
# x, s: narrower / smaller source. arms: how far along the arm elbow and wrist sit. drop: parts left out. glow: test for the lamps and lenses that shine. tune: brightness of body and head.
WHO = {
    'grenadier': dict(k=.425, hem=0, hard=.33, tune=(1, 1), trunk=.90),
    'jumper': dict(k=.405, top=.905, hem=0, tune=(1, .8), drop=[58, 60], glow='white'),
    'assault': dict(k=.42, tune=(1, 1), glow='lamp', scrap=True),
    'sentry': dict(k=.43, hem=-.27, dome=True, tune=(1, 1)),
    'smg': dict(k=.44, top=.89, cut=.55, tune=(1, .7)),
    'harbour': dict(k=.44, hem=-.20, matte=(.05, .0, 1), glow='lamp', tune=(1, 1)),
    'imperial': dict(k=.43, top=.92, hem=-.26, steel=.25, matte=(.12, .0, 1), tune=(1, .85)),
    'marksman': dict(k=.45, top=.935, hem=-.14, drop=[7], glow='red', tune=(1, 1)),
    'riot': dict(k=.45, s=.9, x=.94, hard=.0, trunk=1, arms=(.37, .61), matte=(.05, -.4, .12), tune=(.75, .8)),
    'sniper': dict(k=.43, cut=.56, loose=.33, tune=(1, 1)),
}


def samples(P, W, n=200000):
    t = P[W]; r = np.random.RandomState(0); a = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1)
    i = r.choice(len(t), n, p=a / a.sum()); u = r.rand(n, 2); f = u.sum(1) > 1; u[f] = 1 - u[f]
    return t[i, 0] + u[:, :1] * (t[i, 1] - t[i, 0]) + u[:, 1:] * (t[i, 2] - t[i, 0])


def middle(q): return (np.percentile(q, 3, 0) + np.percentile(q, 97, 0)) / 2


def joints(P, W, riot, arms):
    """where shoulder, elbow, wrist, hip, knee and ankle sit in this A-pose: from slices across arm and leg (offsets checked on the two pilots).
    Also moves the soldier so that he stands over his ankles"""
    p = samples(P, W); p[:, 0] = np.abs(p[:, 0]); d, e, o = np.array([.74, -.67, 0]), np.array([.67, .74, 0]), np.array([.2, .47, 0])
    k, h = (p - o) @ d, (p - o) @ e
    arm = lambda a: middle(p[(np.abs(k - a) < .012) & (p[:, 0] > .22) & (np.abs(h) < .16)])
    leg = lambda y: middle(p[(np.abs(p[:, 1] - y) < .012) & (p[:, 0] < .33)])
    dz = .027 - leg(-.72)[2]; P[:, 2] += dz; z = np.array([0, 0, dz])
    Q = dict(sh=np.array([.205, .46, arm(.1)[2] - .004]) + z, el=arm(arms[0]) + [-.01, .003, -.016] + z, wr=arm(arms[1]) + [0, -.008, -.003] + z,
             hi=np.array([.103, .03, -.018]), kn=np.r_[leg(-.42)[0], -.42, 0], an=np.r_[leg(-.72)[0] + .002, -.8235, .024])
    if riot: Q['sh'][0] = .235; Q['hi'], Q['kn'] = np.array([.12, .02, -.018]), np.r_[leg(-.47)[0], -.47, 0]
    print('  joints', {a: tuple(b.round(3)) for a, b in Q.items()}, 'moved', dz.round(3))
    return {a: tuple(b) for a, b in Q.items()}, dz


def own(col):
    """stored square-rooted; the reader (efcLoyaPartRead) then darkens a piece's own colours by a power of 1.7, as for the militia"""
    return np.sqrt(np.clip(col, 0, 1))


def is_red(mid):
    return (mid[:, 0] > .28) & (mid[:, 0] > mid[:, 1] * 1.7) & (mid[:, 0] > mid[:, 2] * 1.7)


def leg(p, hem):
    """trunk and leg weights; a long coat's skirt, and the thighs under it, share one soft blend between both legs, so cloth never crosses cloth"""
    w = bp.weights(p, 'leg')
    if not hem: return w
    r, l = p.copy(), p.copy(); r[:, 0] = np.maximum(p[:, 0], .07); l[:, 0] = np.minimum(p[:, 0], -.07); g = S3(-.12, .12, p[:, 0])[:, None]
    t = (S3(.03, -.06, p[:, 1]) * S3(hem - .10, hem - .01, p[:, 1]))[:, None]
    return w * (1 - t) + (bp.weights(r, 'leg') * g + bp.weights(l, 'leg') * (1 - g)) * t


def coat(p, hem=0):
    """jacket weights; under the armpit a line down between sleeve and flank keeps the flank off the arm (these jackets are wider than the militia's)"""
    s = (np.abs(p[:, 0]) - .2) * .93 + (p[:, 1] - .32) * .36
    k = 1 - S3(.37, .30, p[:, 1]) * (1 - S3(-.022, .022, s))
    w = bp.weights(p, 'body', fore=.108) * k[:, None] + leg(p, hem) * (1 - k)[:, None]
    f = 0 if hem else .75 * S3(.05, -.02, p[:, 1]) * S3(-.30, -.20, p[:, 1]) * S3(.15, .09, np.abs(p[:, 0])) * S3(-.10, -.15, p[:, 2])  # a groin flap hangs from the belt: thighs only nudge it
    f = np.broadcast_to(f, len(p)); w *= (1 - f)[:, None]; w[:, B['PEL']] += f
    return w


def body(name, cfg):
    P, W, lab, col, mid = bp.load(name + '-body'); s = cfg.get('s', 1); P = P * [s * cfg.get('x', 1), s, s]
    Q, dz = joints(P, W, s != 1, cfg.get('arms', (.26, .5))); bp.Q = Q; hem = cfg.get('hem', 0); cut = cfg.get('cut', .585)
    n = np.bincount(lab); lo = np.array([P[W[lab == i]].reshape(-1, 3).min(0) for i in range(len(n))]); hi = np.array([P[W[lab == i]].reshape(-1, 3).max(0) for i in range(len(n))])
    ctr = np.array([P[np.unique(W[lab == i])].mean(0) for i in range(len(n))]); ext = (hi - lo).max(1)
    big = (n > 400) & (ext > .28); c = P[W].mean(1)
    gone = ((ctr[:, 1] > .6) & ~(big & (lo[:, 1] < .3))) | np.isin(np.arange(len(n)), cfg.get('drop', []))
    keep = ~gone[lab] & ~(big[lab] & (P[W][:, :, 1].min(1) > cut) & (np.abs(c[:, 0]) < .27))
    own_head = samples(P, W[~keep], 60000)
    for sd in (-1, 1):  # a sewn-on glove ends at the wrist
        q = bp.side(Q, sd); fx = q['wr'] - q['el']; L = np.linalg.norm(fx); keep &= ~((c[:, 0] * sd > .4) & ((c - q['el']) @ (fx / L) > L + .04))
    W, lab, col, mid = W[keep], lab[keep], col[keep], mid[keep]; c = P[W].mean(1)
    # boots point straight ahead at rest (every pose adds its own turn), blended out above the ankle
    for sd in (-1, 1):
        v = np.unique(W); v = v[(P[v, 0] * sd > 0) & (P[v, 1] < -.62)]; o = np.array(Q['an']) * [sd, 1, 1]; q = P[v] - o
        sole = q[q[:, 1] < -.05][:, [0, 2]]; d = np.linalg.svd(sole - sole.mean(0), full_matrices=False)[2][0]; d = d * -np.sign(d[1])
        a = np.arctan2(d[0], -d[1]); print('  boot toe-out removed', np.degrees(a).round(1)); a = a * S3(-.64, -.74, P[v, 1]); C, S = np.cos(a), np.sin(a)
        P[v] = np.c_[C * q[:, 0] + S * q[:, 2], q[:, 1], -S * q[:, 0] + C * q[:, 2]] + o
    c = P[W].mean(1); lum = mid.mean(1); sat = mid.max(1) - mid.min(1)
    reg = np.full(len(W), CLOTH); reg[(c[:, 1] < -.70)] = LEATHER
    if 'hard' in cfg: reg[(lum > cfg['hard']) & (c[:, 1] > -.70)] = HARD
    if 'steel' in cfg: reg[(lum > cfg['steel']) & (sat < .05)] = METAL
    red = is_red(mid) & (c[:, 1] > .1) & (np.abs(c[:, 0]) > .18); reg[red] = TAG; reg = bp.smooth_labels(W, lab, reg, 2)
    col = np.where((reg == TAG)[:, None, None], .9, col)
    w = np.zeros((len(P), NB)); w[:, 0] = 1
    for i in np.unique(lab):
        f = lab == i; v = np.unique(W[f]); boot = lo[i, 1] < -.7
        if big[i] or boot:
            wide = hi[i, 0] > .27 or lo[i, 0] < -.27  # sleeves and jackets; harnesses and collars stay off the arms
            w[v] = coat(P[v], hem) if wide else leg(P[v], hem)
            b = np.unique(W[f & (c[:, 1] < -.66)])
            if len(b): w[b] = bp.weights(P[b], 'boot')
        elif hi[i, 0] - lo[i, 0] > .25: w[v] = leg(P[v], hem)
        else: w[v] = coat(ctr[i][None], hem)  # pouches, pads, plates, rivets: one rigid piece
    # rivets, studs and buckles sit on larger pieces: they move exactly as the point under them does
    F = np.where(ext[lab] > .1)[0]; T = P[W[F]]
    for i in np.where((ext < .05) & (n > 0))[0]:
        v = np.unique(W[lab == i])
        if not len(v): continue
        near = np.argsort(np.linalg.norm(T.mean(1) - ctr[i], axis=1))[:400]; q = bp.trimesh.triangles.closest_point(T[near], np.tile(ctr[i], (len(near), 1)))
        d = np.linalg.norm(q - ctr[i], axis=1); k = d.argmin()
        if d[k] < .03: w[v] = np.clip(bp.trimesh.triangles.points_to_barycentric(T[near[k]][None], q[k][None])[0], 0, 1) @ w[W[F[near[k]]]]
    legs = np.where(big[lab], c[:, 1] < -.06, ctr[lab, 1] < -.3)
    return P, W, own(col * cfg['tune'][0]), reg, w, legs, own_head


def head(name, cfg, was):
    P, W, lab, col, mid = bp.load(name + '-head'); u = 1 / np.ptp(P[:, 1]); P = P * u; k = cfg['k']; c = P[W].mean(1)
    # over the ears the new helmet sits where the body's own was
    band = lambda q, a, b: middle(q[(q[:, 1] > a) & (q[:, 1] < b)])[2]
    top = cfg.get('top', .9); t = np.array([0, top - .5 * k + cfg.get('dy', 0), 0]); y0 = t[1] + .1 * k; ps = samples(P, W, 60000)
    t[2] = np.clip(band(was, y0 - .03, y0 + .05) - k * band(ps, .0, .2), -.05, .05) + cfg.get('dz', 0); print('  head at', t.round(3))
    lum, sat = mid.mean(1), mid.max(1) - mid.min(1); n = np.bincount(lab)
    reg = np.where(np.bincount(lab, c[:, 1]) / np.maximum(n, 1) > .02, HARD, CLOTH)[lab]  # whole pieces: a surface split in two would crack when simplified
    g = cfg.get('glow')
    if g:
        on = dict(white=(mid.min(1) > .55) & (c[:, 2] < -.3), red=(mid[:, 0] > .55) & (sat > .4) & (c[:, 2] < -.3), lamp=(lum > .45) & (c[:, 2] < -.18) & (c[:, 1] > .12))[g]
        print('  shining facets', on.sum()); reg[on] = GLOW; col[on] = dict(white=[.72, .80, .82], red=[.95, .03, .03], lamp=[.85, .78, .6])[g]
    if 'matte' in cfg:  # painted highlights of glossy steel or a visor (limit, from, to): the game's own light does that
        m = (reg != GLOW) & (sat < .12) & (c[:, 1] > cfg['matte'][1]) & (c[:, 1] < cfg['matte'][2]); l = col[m].mean(2, keepdims=True); col[m] *= np.minimum(1, cfg['matte'][0] / np.maximum(l, 1e-4))
    keep = np.ones(len(W), bool)
    if cfg.get('scrap'):  # a loose dark sliver beside the scarf
        keep &= ~((c[:, 1] < -.15) & (c[:, 0] > .22) & (lum < .16)); print('  slivers', (~keep).sum())
    if 'loose' in cfg:  # single leaves that hang in the air
        far = np.array([np.abs(c[lab == i, 0]).mean() > cfg['loose'] and (lab == i).sum() < 60 for i in range(lab.max() + 1)]); keep &= ~far[lab]; print('  loose leaves', far.sum())
    W, reg, col, c = W[keep], reg[keep], col[keep], c[keep]
    if cfg.get('dome'):  # the net's meshes were left open: the helmet's crown under them
        f = ps[(ps[:, 1] > .12)]; o = np.array([0, .12, middle(f)[2]]); r = np.array([np.percentile(np.abs(f[:, 0]), 90), np.percentile(f[:, 1], 99.5) - .12, np.percentile(np.abs(f[:, 2] - o[2]), 88)]) * .93
        A, H = 20, 6; a, h = np.meshgrid(np.arange(A) / A * 2 * np.pi, np.arange(H) / H * np.pi / 2); q = np.c_[(np.cos(h) * np.cos(a)).ravel(), np.sin(h).ravel(), (np.cos(h) * np.sin(a)).ravel()]
        q = np.r_[q, [[0, 1, 0]]] * r + o; n0 = len(P); at = lambda i, j: n0 + i * A + j % A
        F = np.array([x for i in range(H - 1) for j in range(A) for x in ((at(i, j), at(i + 1, j), at(i, j + 1)), (at(i, j + 1), at(i + 1, j), at(i + 1, j + 1)))] + [(at(H - 1, j), n0 + H * A, at(H - 1, j + 1)) for j in range(A)])
        P = np.r_[P, q]; W = np.r_[W, F]; reg = np.r_[reg, np.full(len(F), HARD)]; col = np.r_[col, np.full((len(F), 3, 3), 1.) * [.026, .030, .018]]
    q = P * k + t + [0, .9, -.004]; y = q[:, 1]; w = np.zeros((len(P), NB))
    a, nk = S3(1.47, 1.54, y), S3(1.40, 1.48, y)
    w[:, B['HEA']] = a; w[:, B['NEC']] = (1 - a) * (.25 + .6 * nk); w[:, B['CHE']] = (1 - a) * (.75 - .6 * nk)
    return q, W, own(col * np.where(reg == GLOW, 1, cfg['tune'][1])[:, None, None]), reg, w


def simplify(P, F, C, R, W, keep):
    """still in the A-pose, arms well off the trunk: in the rest pose a sleeve would pick up the weights of a pouch it nearly touches"""
    used, inv = np.unique(F, return_inverse=True)
    return (P[used], inv.reshape(-1, 3), C, R, W[used]) if keep >= 1 else bp.simplify(P[used], inv.reshape(-1, 3), C, R, W[used], keep)


def main():
    out = {}; LO = dict(legs=700, body=1000, head=650)  # triangles per piece far away
    for name, cfg in WHO.items():
        if ONLY and name not in ONLY: continue
        bp.torso = lambda p, x=cfg.get('trunk', .94): p * [x, 1, 1] + [0, .9, -.004]
        print(name); P, F, C, R, W, legs, was = body(name, cfg)
        for part, p in dict(legs=(P, F[legs], C[legs], R[legs], W), body=(P, F[~legs], C[~legs], R[~legs], W), head=head(name, cfg, was)).items():
            for lod, keep, deg in (('hi', 1, 38), ('lo', LO[part] / len(p[1]), 60)):
                q, f, c, r, w = simplify(*p, keep); out[f'{name}-{part}-{lod}'] = bp.pack_mesh(q if part == 'head' else bp.pose(q, w), f, c, r, w, deg=deg)
    bp.write(out)


if __name__ == '__main__':
    main()
