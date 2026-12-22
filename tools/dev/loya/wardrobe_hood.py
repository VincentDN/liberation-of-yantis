"""The recon hood of the militia's wardrobe (Vincent, 22 Dec 2026: "the same recon hood", "that webbed netting", from the key art): a deep
faceted hood, a mantle over the shoulders, webbing straps netted over both shoulders, two toggle cords and the Yantis seahorse on a patch.

Built from measurements, with no source model. build-wardrobe.py calls build(): the mantle is a shell round each jacket with every rig on it, so
nothing worn under it comes through; one mesh carries the other jackets' shapes as offsets, like the rigs. It ends above the recognition band."""
import os

import numpy as np
import trimesh
from PIL import Image
from scipy.spatial import cKDTree

FLAG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../island/assets/textures/yantis-flag.png')
C = np.array([0, .44, .015])        # what the mantle is measured from (source pose)
A = np.array([0, 1.470, -.045])     # the hood's sections fan out from the neck here (engine pose)
WEB, TEAL, PALE, CORD, BRASS = [np.array(c) for c in ((.150, .118, .062), (.018, .085, .078), (.52, .56, .52), (.075, .045, .026), (.36, .25, .09))]
rad = np.radians


def under(p):
    """what the engine leaves out below the hood (efcLoyaWardUnder in 93h, engine pose): collars, the smock's own hood, the tops of the straps"""
    return (p[:, 1] > np.where(p[:, 2] > 0, 1.40, 1.44)) & (np.hypot(p[:, 0], p[:, 2] + .035) < .215)


def grid(nr, nc, closed):
    """two triangles per cell of nr x nc points"""
    n = nc if closed else nc - 1
    return np.array([t for r in range(nr - 1) for i in range(n) for a, b, c, d in [(r * nc + i, r * nc + (i + 1) % nc, (r + 1) * nc + i, (r + 1) * nc + (i + 1) % nc)] for t in ((a, b, c), (b, d, c))])


def facing(P, W, c):
    """the same triangles, turned to face away from c"""
    f = P[W]; g = np.cross(f[:, 1] - f[:, 0], f[:, 2] - f[:, 0])
    return W[:, ::-1] if (g * (f.mean(1) - c)).sum() < 0 else W


def shades(n, seed, lo=.80, hi=1.22):
    return .2 * np.random.RandomState(seed).uniform(lo, hi, (n, 1, 1)) * np.ones((n, 3, 3))


class Bag:
    """pieces collected into one mesh"""
    def __init__(self): self.P, self.W, self.c, self.r, self.w, self.n = [], [], [], [], [], 0

    def add(self, P, W, col, reg, w):
        self.P.append(P); self.W.append(np.asarray(W) + self.n); self.n += len(P); self.w.append(w)
        self.c.append(np.broadcast_to(col, (len(W), 3, 3)) if np.ndim(col) < 3 else col); self.r.append(np.full(len(W), reg))


class Mantle:
    """points on the mantle by azimuth (degrees, 0 = front, + = his right) and t (0 = neck, 1 = hem)"""
    def __init__(self, G): self.G, (self.nt, self.na) = G, G.shape[:2]

    def at(self, az, t, G=None):
        G = self.G if G is None else G; x = (np.asarray(az, float) % 360) / 360 * self.na; y = np.clip(np.asarray(t, float), 0, 1) * (self.nt - 1)
        i, j = np.floor(x).astype(int) % self.na, np.minimum(np.floor(y).astype(int), self.nt - 2); u, v = (x - np.floor(x))[..., None], (y - j)[..., None]; k = (i + 1) % self.na
        a, b, c, d = G[j, i], G[j, k], G[j + 1, i], G[j + 1, k]
        return np.where(u + v <= 1, a + u * (b - a) + v * (c - a), d + (1 - u) * (c - d) + (1 - v) * (b - d))

    def frame(self, az, t):
        p = self.at(az, t); du, dv = self.at(np.asarray(az) + 4, t) - self.at(np.asarray(az) - 4, t), self.at(az, np.asarray(t) + .06) - self.at(az, np.asarray(t) - .06)
        n = np.cross(du, dv); n /= np.linalg.norm(n, axis=-1, keepdims=True); n *= np.sign((n * (p - C)).sum(-1, keepdims=True))
        return p, n


def mantle(bw, bp, J, rigs, neck, name, na, nt):
    """the mantle's shell over one jacket and the rigs worn on it, in the source pose"""
    az = np.arange(na) / na * 2 * np.pi; deg = np.degrees(np.minimum(az, 2 * np.pi - az)); s, c = np.sin(az), np.cos(az)
    hull = bw.Hull(np.concatenate([bw.dense(P, W[~under(bp.torso(P))[W].all(1)], n) for n, P, W in [(5, J[0], J[1])] + [(3, *g) for g in rigs]]), C)
    # hem: a point on the chest, over the straps; on the arms it stops above the recognition band (the waistcoat's sits higher)
    arm = 15 if name == 'vest' else 6
    hem = rad(np.interp(deg, [0, 22, 48, 72, 95, 118, 145, 180], [-27, -23, -9, arm, arm, arm - 2, -10, -16]))
    top = bw.ring(neck, az, np.full(na, 1.474), .012); top = (top - [0, .9, -.030]) / [.94, 1, 1]
    q = top - C; r0 = np.linalg.norm(q, axis=1); e0 = np.arcsin(q[:, 1] / r0); T = np.linspace(0, 1, nt)[:, None]
    E = e0 + (hem - e0) * T; D = np.stack([np.cos(E) * s, np.sin(E), -np.cos(E) * c], 2)
    R = hull.at((C + D * .3).reshape(-1, 3), lambda x: np.percentile(x, 99), .12).reshape(nt, na) + (.018 if name == 'coat' else .011); R[0] = r0
    for _ in range(3):  # cloth spans the hollows
        S = (np.roll(R, 1, 1) + np.roll(R, -1, 1) + 2 * R) / 4; S[1:-1] = (S[:-2] + 2 * S[1:-1] + S[2:]) / 4; R[1:] = np.maximum(R, S)[1:]
    rs = np.random.RandomState(11); R[1:] += rs.uniform(0, .006, R[1:].shape) * np.linspace(.4, 1, nt - 1)[:, None]; R[-1] += .004
    G = C + D * R[..., None]
    if name == 'coat': G[1:, :, 1] = np.minimum(G[1:, :, 1], .637 - .18 * (np.hypot(G[1:, :, 0], G[1:, :, 2]) - .09))  # (its thick collar doesn't lift the shoulders)
    return G


def strap(bag, M, WG, az, t, half, up, reg, col, pose, lo):
    """a strip of webbing laid along a path on the mantle"""
    p, n = M.frame(az, t); d = np.gradient(p, axis=0); s = np.cross(d, n); s /= np.linalg.norm(s, axis=1, keepdims=True); w = M.at(az, t, WG)
    rows = [p - s * half + n * up, p + s * half + n * up] if lo else [p - s * half - n * .003, p - s * half * .92 + n * up, p + s * half * .92 + n * up, p + s * half - n * .003]
    P = np.concatenate(rows); W = facing(P, grid(len(rows), len(p), False), C)
    bag.add(pose(P, np.tile(w, (len(rows), 1))), W, col * np.random.RandomState(len(bag.P)).uniform(.82, 1.16, (len(W), 1, 1)) * np.ones((len(W), 3, 3)), reg, np.tile(w, (len(rows), 1)))


def seahorse(points=64):
    """the arms on the flag as a flat shape, about 1 high, centred: outline followed from the flag's own picture"""
    import shapely.geometry as sg
    from shapely.ops import unary_union
    im = np.asarray(Image.open(FLAG).convert('L').resize((104, 64), 4)).astype(float); m = im > 128; cells = [sg.box(x, -y - 1, x + 1.02, -y + .02) for y, x in zip(*np.nonzero(m))]
    g = unary_union(cells).buffer(.7).buffer(-.7); g = max(g.geoms, key=lambda q: q.area) if g.geom_type == 'MultiPolygon' else g
    g = sg.Polygon(g.exterior, [h for h in g.interiors if sg.Polygon(h).area > 12]); tol = .4
    while len(g.simplify(tol).exterior.coords) > points: tol += .1
    V, F = trimesh.creation.triangulate_polygon(g.simplify(tol), engine='earcut'); V = V[:, :2]; lo, hi = V.min(0), V.max(0)
    return (V - (lo + hi) / 2) / (hi - lo)[1], np.asarray(F)


def hood(bag, bw, bp, head, lo, throat):
    """the hood: arches fanned from the brow over the crown to the nape, with a dark lining"""
    phi = [-33, -14, 12, 42, 75, 108] if lo else [-33, -22, -8, 10, 30, 51, 74, 96, 118]; m = 8 if lo else 14; q = head - A; r = np.hypot(q[:, 1], q[:, 2]); an = np.degrees(np.arctan2(q[:, 2], q[:, 1]))
    th = np.linspace(-1, 1, m + 1); rs = np.random.RandomState(7); S = []
    for i, f in enumerate(phi):
        k = (np.abs(an - f) < 9) & (np.abs(q[:, 0]) < .05); H = (r[k].max() if k.any() else .2) + np.interp(f, [10, 35, 80, 118], [.040, .050, .036, .030]); H = np.interp(f, [-33, -22, -8, 10], [.302, .322, .338, max(H, .345)]) if f <= 10 else H
        k = (np.abs(an - f) < 14) & (r > .08); wd = (np.abs(q[k, 0]).max() if k.any() else .09) + .024; wd = max(wd, np.interp(f, [-33, -10, 40, 118], [.106, .120, .122, .098]))
        a = th * np.pi / 2; x = np.sign(a) * wd * np.abs(np.sin(a)) ** .80; v = H * np.abs(np.cos(a)) ** .86; v[m // 2] += .012 * (f > -30)
        x = x * (.80 + .20 * bp.S3(0, .38, v / H)); fwd = np.interp(f, [-33, 20], [.040, 0]) * np.sin(np.pi * np.clip(v / H, 0, 1))
        P = A + np.stack([x, v * np.cos(rad(f)), v * np.sin(rad(f)) - fwd], 1)
        if i: P += rs.uniform(-.0065, .0065, P.shape) * bp.S3(-.05, .45, v / H)[:, None]
        # the lower part drapes over the collar and lands on the mantle
        P[:, 1] -= .030 * (1 - bp.S3(0, .3, v / H)); d = P - [0, 0, -.035]; ang = np.arctan2(d[:, 0], -d[:, 2]) % (2 * np.pi); ro = np.hypot(d[:, 0], d[:, 2])
        want = np.interp(ang, np.linspace(0, 2 * np.pi, len(throat) + 1), np.r_[throat, throat[0]]) + .016; g = np.where(v / H < .5, 1 + np.maximum(0, want / np.maximum(ro, .02) - 1) * (1 - bp.S3(1.49, 1.58, P[:, 1])), 1)
        P[:, 0] *= g; P[:, 2] = -.035 + d[:, 2] * g; S.append(P)
    S = np.array(S); k = (1 - bp.S3(1.52, 1.66, S[1:-1, :, 1]))[..., None]
    for _ in range(3): S[1:-1] += k * ((S[:-2] + S[2:]) / 2 - S[1:-1])  # soft folds where the arches run together
    n, c = len(S), np.array([0, 1.60, -.04]); inn = S + (c - S) / np.linalg.norm(c - S, axis=2, keepdims=True) * .012
    lip = S[:1] + [0, 0, -.004] + (S[:1] - c) * [.02, .02, 0]  # a rolled edge round the face
    P = np.concatenate([lip, S]).reshape(-1, 3); W = facing(P, grid(n + 1, m + 1, False), c); bag.add(P, W, shades(len(W), 2), bp.REG['hat'], hood_w(bw, P))
    n = max(3, n // 2); P = np.concatenate([lip, inn[:n]]).reshape(-1, 3); W = facing(P, grid(n + 1, m + 1, False), c)[:, ::-1]; bag.add(P, W, shades(len(W), 3) * .34, bp.REG['hat'], hood_w(bw, P))


hood_w = lambda bw, P: bw.head_w(P, -.015)


def assemble(bw, bp, G, WG, head, lo):
    bag, M, pose, (nt, na), R = Bag(), Mantle(G), bp.pose, G.shape[:2], bp.REG; WM = WG
    ring = pose(G[0], WM[0]); hood(bag, bw, bp, head, lo, np.hypot(ring[:, 0], ring[:, 2] + .035))
    # mantle, with the hem folded in
    P = np.concatenate([G, G[-1:] + (C - G[-1:]) * [.09, .02, .09]]).reshape(-1, 3); w = np.concatenate([WM, WM[-1:]]).reshape(-1, WM.shape[2])
    W = facing(P[:nt * na], grid(nt, na, True), C); bag.add(pose(P, w), W, shades(len(W), 4), R['hat'], w)
    W = grid(2, na, True) + (nt - 1) * na; W = W if (np.cross(P[W[:, 1]] - P[W[:, 0]], P[W[:, 2]] - P[W[:, 0]])[:, 1].sum() < 0) else W[:, ::-1]; bag.add(pose(P, w), W, shades(len(W), 5) * .5, R['hat'], w)
    # a stand collar round the throat
    top = pose(G[0], WM[0]); az = np.arange(na) / na * 2 * np.pi; f = .5 + .5 * np.cos(az); up = top + np.stack([0 * f, .020 + .016 * f, 0 * f], 1) + (top - [0, 1.47, -.04]) * [.06, 0, .06]
    inn = up + ([0, 1.47, -.04] - up) * [.10, 0, .10]; P = np.concatenate([top, up, inn, inn - [0, .03, 0]]); W = facing(P[:2 * na], grid(2, na, True), [0, 1.47, -.04]); W = np.r_[W, W + na, W + 2 * na]
    W[2 * na:4 * na] = facing(P, W[2 * na:4 * na], [0, 1.3, -.04]); W[4 * na:] = facing(P, W[4 * na:], [0, 1.47, -.04])[:, ::-1]; bag.add(P, W, shades(len(W), 6), R['hat'], np.tile(WM[0], (4, 1)))
    # netting: straps from the neck over the shoulder, crossed by straps round it
    k = 6 if lo else 13
    for s in (-1, 1):
        for a in (46, 62, 78, 94, 110, 126): t = np.linspace(.16, 1, k); strap(bag, M, WM, s * (a + 9 * (t - .5)), t, .0068, .0042, R['wool'], WEB, pose, lo)
        for h in (.30, .48, .66, .83, .975): a = np.linspace(40, 133, k + 2); strap(bag, M, WM, s * a, h + .05 * np.sin(rad(a * 2 - 80)) * (h < .9), .0068, .0064, R['wool'], WEB, pose, lo)
    # patch: a shield with the seahorse, on his left (the side of the recognition band)
    a0, t0 = -29., .66; p, n = M.frame(a0, t0); up = np.array([0, 1., 0]); up -= n * (up @ n); up /= np.linalg.norm(up); rt = np.cross(up, n); w0 = M.at(a0, t0, WM)
    sh = np.array([(-.5, .5), (0, .56), (.5, .5), (.5, -.05), (.32, -.36), (0, -.6), (-.32, -.36), (-.5, -.05)]) * [.046, .054]
    put = lambda V, h: p + V[:, :1] * rt + V[:, 1:] * up + n * h
    flat = lambda V, F, h, col, reg: bag.add(pose(put(V, h), np.tile(w0, (len(V), 1))), facing(put(V, h), F, C), col, reg, np.tile(w0, (len(V), 1)))
    fan = lambda b, m: np.array([(b, b + i, b + i + 1) for i in range(1, m - 1)])
    q = np.concatenate([put(sh * 1.05, -.004), put(sh, .008)]); W = np.r_[facing(q, grid(2, 8, True), p - n * .01), facing(q, fan(8, 8), C)]; bag.add(pose(q, np.tile(w0, (16, 1))), W, TEAL, R['wool'], np.tile(w0, (16, 1)))
    V, F = seahorse(26 if lo else 64); flat(V * .044 + [0, .001], F, .0092, PALE, R['wool'])
    # two cords with a toggle and a brass tip
    if not lo:
        for s in (-1, 1):
            t = np.linspace(.03, .50, 7); a = s * (13 + 5 * t); p, n = M.frame(a, t); d = np.gradient(p, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); b = np.cross(d, n); w = M.at(a, t, WM)

            def rod(i0, i1, r, col, reg, ext=0.):
                e0, e1 = p[i0] + n[i0] * (r + .001), p[i1] + n[i1] * (r + .001) + d[i1] * ext; o = [(b[i0] * x + n[i0] * y) * r for x, y in ((1, 0), (.5, .87), (-.5, .87), (-1, 0), (-.5, -.87), (.5, -.87))]
                q = np.concatenate([[e0 + v for v in o], [e1 + v for v in o]]); W = np.r_[facing(q, grid(2, 6, True), (e0 + e1) / 2), facing(q, fan(6, 6), e0), facing(q, fan(0, 6), e1)]
                ww = np.tile(w[i0], (12, 1)); bag.add(pose(q, ww), W, col, reg, ww)
            for i in range(5): rod(i, i + 1, .0028, CORD, R['leather'])
            rod(3, 4, .0072, CORD * 1.7, R['leather']); rod(5, 6, .0042, BRASS, R['metal'], .004)
    return np.concatenate(bag.P), np.concatenate(bag.W), np.concatenate(bag.c), np.concatenate(bag.r), np.concatenate(bag.w)


def build(bw, bp, J, rigs, parts, head):
    """J: jackets (source pose); rigs: jacket -> [(points, triangles)] in the source pose. Returns both levels of detail as wardrobe parts"""
    neck = np.concatenate([bw.dense(parts[k][0], parts[k][1], 4) for k in ('mask', 'gaiter')]); neck = neck[(neck[:, 1] > 1.44) & (neck[:, 1] < 1.51) & (neck[:, 2] > -.125)]
    out = {}
    for lod, na, nt in (('hi', 40, 8), ('lo', 24, 5)):
        G = [mantle(bw, bp, J[n], rigs[n], neck, n, na, nt) for n in bw.JACKETS]
        P, W, w = J['field'][0], J['field'][1], J['field'][4]; u = np.unique(W); d, i = cKDTree(P[u]).query(G[0].reshape(-1, 3), 12); k = 1 / (d + .01); WG = ((w[u][i] * k[..., None]).sum(1) / k.sum(1, keepdims=True)).reshape(nt, na, -1)
        for _ in range(2): S = (np.roll(WG, 1, 1) + np.roll(WG, -1, 1) + 2 * WG) / 4; S[1:-1] = (S[:-2] + 2 * S[1:-1] + S[2:]) / 4; WG = S
        for b in ('PEL', 'SPI'): WG[..., bp.B['CHE']] += WG[..., bp.B[b]]; WG[..., bp.B[b]] = 0
        for b in ('L', 'R'):  # the mantle ends above the elbow
            for q in ('EL', 'FA', 'TW'): WG[..., bp.B['UA' + b]] += WG[..., bp.B[q + b]]; WG[..., bp.B[q + b]] = 0
        fits = [assemble(bw, bp, g, WG, head, lod == 'lo') for g in G]; P, W, col, reg, w = fits[0]
        out[lod] = (P, W, bp.encode(col, reg), reg, w, np.stack([f[0] - P for f in fits[1:]]))
    return out
