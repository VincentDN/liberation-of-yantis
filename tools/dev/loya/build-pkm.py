#!/usr/bin/env python3
"""Builds the PKM machine gun (Vincent, 23 Dec 2026: "The whole list" of missing models) into assets/guns/pkm.glb, read by
src/efc/18n-efc-loya-pkm.js.

  pip install bpy numpy
  python3 tools/dev/loya/build-pkm.py assets/guns/pkm.glb [--blend=out.blend]

Drawn after our own generated sheet (project files liberation-of-yantis/magnific-models/sheets/pkm-2.png). Side-view numbers are its first
drawing (muzzle right), cut out from pixel (40, 25) and enlarged three times; widths are mm. Everything is drawn here in code with the
StG 44's kit: no outside mesh. One GLB node per piece that moves in the game."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stg44_kit as K  # noqa: E402

K.S, K.PX0, K.PY0, K.BORE = 0.00043, 967.0, 222.0, 0.058
K.EDGES_OWN = True
K.ROLES[:] = ['body', 'steel', 'bright', 'black', 'wood', 'box', 'boxdark', 'brass', 'copper']
from stg44_kit import *  # noqa: E402,F403

bpy.ops.wm.read_factory_settings(use_empty=True)
NODES, PIV = {}, {}
SIDES = (1, -1)


def put(name, *obs, pivot=None):
    NODES.setdefault(name, []).extend(obs)
    if pivot: PIV[name] = [round(v, 5) for v in pivot]


def side_box(s, x0, x1, *rest, **k): return box(*sorted((s * x0, s * x1)), *rest, **k)


def side_slot(s, x, u0, u1, v0, v1, depth, corner=None, **k):
    """Slot on a side face at x mm between two sheet columns and two rows"""
    return slot(pill((u1 - u0) * K.S * 1000, (v1 - v0) * K.S * 1000, corner), (s * x * MM, Y((u0 + u1) / 2), Z((v0 + v1) / 2)), (0, 1, 0), (0, 0, 1), (s, 0, 0), depth, **k)


def plan(ob, half, r):
    """Trims a piece to an outline seen from above: [(sheet column, half width mm)] from butt to muzzle"""
    pts = [(x * MM, Y(u)) for u, x in half] + [(-x * MM, Y(u)) for u, x in reversed(half)]
    return cut(ob, loft([[(x, y, z) for x, y in pts] for z in (-0.3, 0.3)], r), op='INTERSECT')


def bar(points, r, n=8, squash=1.0):
    """Round bar through free points: [(x mm, column, row, radius mm)]"""
    P = [Vector((x * MM, Y(u), Z(v))) for x, u, v, _ in points]; d = (P[-1] - P[0]).normalized()
    side = d.cross(Vector((0, 0, 1))).normalized(); up = side.cross(d); out = []
    for p, (_, _, _, rad) in zip(P, points):
        out.append([p + (side * math.cos((i + .5) / n * math.tau) * squash + up * math.sin((i + .5) / n * math.tau)) * rad * MM for i in range(n)])
    return loft(out, r)


# ---------- receiver ----------
def receiver():
    body = section([(0, 231), (21, 231), (23, 236), (23, 343), (20, 350), (0, 350)], 735, 1436, 'body', 0.7)
    cut(body, side_slot(1, 23, 828, 1196, 279, 301, 4.5, 2.4, flare=0.7))  # the charging handle runs in it
    cut(body, side_slot(-1, 23, 742, 772, 262, 300, 0.9, 2, inside='body', flare=0.5))
    put('receiver', body)
    put('receiver', side_box(1, 22, 24.2, 832, 1160, 264, 270, 'body', ch=0.4), side_box(1, 22, 24.2, 832, 1160, 309, 315, 'body', ch=0.4))
    # case cover on the left with its hinge
    put('receiver', side_box(-1, 22, 24.4, 1030, 1258, 256, 314, 'body', ch=0.7), side_box(-1, 23, 25.6, 1046, 1240, 252, 260, 'steel', ch=0.5), side_box(-1, 23, 25.4, 1232, 1262, 268, 302, 'steel', ch=0.6))
    for s in SIDES:
        for u, v in ((795, 255), (795, 326), (1527, 248), (1527, 310)): put('receiver', screw(s, 23 if u < 1400 else 25, u, v, 4.0, 'dome', 'steel', 1.8))
    put('receiver', screw(1, 23, 1118, 250, 4.6, 'dome', 'steel', 2.2))
    # front trunnion, the barrel's block and the plates that carry the gas tube
    put('receiver', section([(0, 224), (22, 224), (25, 231), (25, 336), (22, 343), (0, 343)], 1430, 1561, 'body', 0.7))
    put('receiver', section([(0, 183), (14, 183), (18, 192), (18, 228), (0, 228)], 1466, 1560, 'body', 0.7))
    put('receiver', prism([(1558, 265), (1788, 265), (1806, 280), (1806, 316), (1788, 330), (1558, 330)], -14.5, 14.5, 'body', 1.0))
    for s in SIDES: put('receiver', screw(s, 14.5, 1645, 296, 7.6, 'hex', 'steel', 1.8))
    put('receiver', prism([(1416, 342), (1448, 342), (1444, 357), (1420, 357)], -8, 8, 'steel', 0.6))
    # trigger housing and guard
    put('receiver', prism([(935, 346), (1118, 346), (1108, 374), (1088, 380), (946, 380)], -9.5, 9.5, 'body', 0.8))
    put('receiver', prism([(938, 374), (1088, 374), (1088, 434), (1062, 459), (964, 459), (938, 430)], -6.5, 6.5, 'steel', 0.5, [[(947, 382), (1079, 382), (1079, 430), (1058, 450), (968, 450), (947, 426)]]))
    put('receiver', screw(-1, 9.5, 1040, 362, 4.2, 'slot', 'steel', 1.6), side_box(-1, 9, 12.6, 1000, 1036, 356, 367, 'steel', ch=0.6))  # safety lever
    # guides of the belt on the right, floor of the tray, open port on the left
    for u0, u1 in ((1226, 1243), (1420, 1437)): put('receiver', prism([(u0, 214), (u1, 214), (u1, 350), (u0, 350)], 21, 41, 'body', 0.8))
    put('receiver', side_box(1, 21, 24.6, 1240, 1422, 214, 350, 'black', ch=0))
    put('receiver', box(-37, 43, 1226, 1437, 207, 217, 'body', 0.6))
    put('receiver', side_box(-1, 21, 36, 1232, 1262, 216, 262, 'body', ch=0.8), side_box(-1, 21, 36, 1404, 1434, 216, 262, 'body', ch=0.8))
    put('trigger', prism([(966, 376), (990, 376), (988, 398), (996, 418), (1010, 434), (1003, 440), (986, 428), (974, 408)], -3, 3, 'bright', 0.6), pivot=(0, Z(376), -Y(978)))
    # charging handle: a pin with a round knob
    put('bolt', rings([(20, 5.2), (30, 5.2), (31, 7.6), (44, 7.6), (46, 5.6)], 'bright', 10, 'x', (1181, 290), ch=(1, 3)), side_box(1, 19, 24.6, 1160, 1200, 281, 299, 'steel', ch=0.5))


# ---------- top cover with the rear sight; it swings open about a pin at its front ----------
def cover():
    side = [(738, 233), (738, 212), (748, 200), (806, 150), (1076, 150), (1112, 127), (1262, 127), (1274, 120), (1376, 120), (1442, 134), (1474, 156), (1474, 224), (1436, 233)]
    c = prism(side, -30, 30, 'body', 0)
    cut(c, section([(0, 110), (13, 110), (13, 126), (17.5, 150), (21.6, 168), (21.6, 240), (0, 240)], 700, 1500, 'body'), op='INTERSECT'); bevel(c, 0.9 * MM, 24)
    put('cover', c)
    for s in SIDES:
        put('cover', side_box(s, 21, 23, 802, 1072, 204, 218, 'body', ch=0.8))
        put('cover', prism([(1078, 214), (1204, 180), (1228, 180), (1228, 226), (1078, 226)], *sorted((s * 21, s * 22.8)), 'body', 0.7))
        put('cover', screw(s, 17, 1448, 196, 4.4, 'dome', 'steel', 7))
    # feed block: a closed lip on the right, a framed window on the left
    r = box(18, 43, 1228, 1436, 147, 206, 'body', 1.4); cut(r, side_slot(1, 43, 1244, 1420, 161, 196, 1.2, 1.2, inside='body', flare=0.9)); put('cover', r)
    l = box(-37, -18, 1228, 1412, 146, 206, 'body', 1.4); cut(l, side_slot(-1, 37, 1250, 1390, 160, 196, 9, 1.2, flare=0.9)); put('cover', l)
    put('cover', box(-12, 12, 1292, 1352, 113, 124, 'body', 1.2), box(-9, 9, 1128, 1142, 118, 130, 'steel', 0.8))
    put('cover', prism([(742, 196), (752, 176), (768, 182), (764, 204), (748, 214)], -11, 11, 'steel', 0.8))  # latch
    # rear sight: base, ramp and leaf, slider, notch at its front end with the windage knob
    put('cover', prism([(926, 152), (926, 127), (948, 122), (1068, 122), (1092, 146), (1092, 152)], -9, 9, 'steel', 0.7))
    put('cover', prism([(926, 122), (940, 119), (1096, 104), (1096, 113), (940, 129), (926, 131)], -5.6, 5.6, 'steel', 0.4))
    put('cover', box(-8.6, 8.6, 1022, 1046, 102, 126, 'steel', 0.8))
    for s in SIDES: put('cover', prism([(1084, 106), (1100, 106), (1100, SIGHT), (1092, SIGHT)], *sorted((s * 1.75, s * 8.2)), 'black', 0))
    put('cover', box(-8.2, 8.2, 1084, 1100, SIGHT + 9, 114, 'black', 0), rings([(7, 3.2), (12.5, 3.2), (13.4, 2.4)], 'bright', 8, 'x', (1068, 110)))
    PIV['cover'] = [0, round(Z(200), 5), round(-Y(1456), 5)]


SIGHT = 88  # row of the sight line


# ---------- barrel, gas tube, front sight, carrying handle, bipod ----------
def barrel():
    put('barrel', rings([(1556, 13.6), (1562, 14.6), (1658, 14.6), (1664, 13.4), (2150, 12.4), (2230, 12.2)], 'body', 10, at=(0, 222), ch=(0, 2)))
    put('barrel', rings([(2222, 14), (2226, 15.4), (2276, 15.4), (2281, 13.6)], 'body', 10, at=(0, 222), ch=(0, 2)))
    put('barrel', rings([(2274, 11.2), (2590, 9.6)], 'steel', 10, at=(0, 222)))
    # gas block hanging from the collar, regulator, gas tube
    put('barrel', prism([(2226, 226), (2278, 226), (2272, 262), (2256, 288), (2252, 312), (2236, 329), (2208, 324), (2206, 268), (2222, 262)], -9, 9, 'body', 1.2))
    put('barrel', rings([(1800, 8.8), (2060, 8.8)], 'steel', 10, at=(0, 296)), rings([(2056, 9.6), (2060, 10.6), (2112, 10.6), (2116, 9.6)], 'body', 10, at=(0, 294), ch=(0, 2)),
        rings([(2114, 9.4), (2128, 9.4), (2130, 10.6), (2184, 10.6), (2190, 12), (2216, 12)], 'body', 10, at=(0, 294), ch=(1, 3)))
    # front sight and flash hider
    put('barrel', rings([(2576, 10.4), (2580, 11.6), (2654, 11.6), (2658, 10.6)], 'body', 10, at=(0, 222), ch=(0, 2)))
    put('barrel', prism([(2578, 206), (2580, 180), (2612, 106), (2652, 106), (2652, 206)], -4.2, 4.2, 'body', 0.8, [[(2597, 182), (2604, 148), (2640, 148), (2640, 182)]]))
    hood = rings([(2612, 7.6), (2652, 7.6)], 'body', 12, at=(0, SIGHT + 1)); cut(hood, rings([(2600, 6.0), (2664, 6.0)], 'black', 12, at=(0, SIGHT + 1))); put('barrel', bevel(hood, 0.3 * MM, 40))
    put('barrel', prism([(2628, SIGHT), (2636, SIGHT), (2636, 106), (2628, 106)], -1.6, 1.6, 'black', 0))
    fh = rings([(2652, 9.6), (2658, 10.6), (2698, 10.6), (2702, 11.6), (2800, 11.0), (2805, 10.2)], 'steel', 10, at=(0, 222), ch=(0, 2, 4))
    cut(fh, rings([(2700, 5), (2830, 5)], 'black', 10, at=(0, 222)))
    for a in range(5):  # five long slits
        t = (a / 5 + 0.05) * math.tau; n = Vector((math.sin(t), 0, math.cos(t))); v = n.cross(Vector((0, 1, 0)))
        o = n * 11.1 * MM + Vector((0, Y(2751), K.BORE)); cut(fh, slot(pill(34, 3.4, 1), o, (0, 1, 0), v, n, 9, rim='steel', flare=0.4))
    put('barrel', fh)
    # carrying handle, folded down to the left so that the sights stay free (the drawing has it higher)
    put('handle', loft([[(x * MM, Y(u), Z(v)) for x, u, v in q] for q in (
        [(-6, 1590, 192), (-6, 1662, 192), (-6, 1662, 206), (-6, 1590, 206)], [(-22, 1578, 174), (-22, 1640, 174), (-22, 1640, 187), (-22, 1578, 187)],
        [(-46, 1552, 153), (-46, 1586, 153), (-46, 1586, 165), (-46, 1552, 165)], [(-57, 1550, 145), (-57, 1576, 145), (-57, 1576, 157), (-57, 1550, 157)])], 'steel'))
    put('handle', rings([(1582, 14.8), (1586, 15.8), (1650, 15.8), (1654, 14.8)], 'steel', 10, at=(0, 222), ch=(0, 2)))
    put('handle', bar([(-56, 1354, 138, 7.5), (-56, 1360, 138, 11.6), (-56, 1380, 138, 12.6), (-56, 1440, 144, 11), (-56, 1500, 148, 11.6), (-56, 1552, 150, 12.6), (-56, 1574, 151, 11.8), (-56, 1580, 151, 8)], 'wood', 10))


def bipod():
    put('bipod', prism([(2062, 312), (2112, 312), (2114, 356), (2060, 356)], -8.5, 8.5, 'body', 0.9), prism([(2048, 355), (2120, 355), (2126, 361), (2126, 385), (2118, 391), (2048, 391)], -24.5, 24.5, 'body', 1.2),
        box(-6, 6, 2068, 2102, 388, 404, 'steel', 1))
    for s in SIDES:
        x = s * 16.5
        put('bipod', bar([(x, 1580, 385, 9.4), (x, 1850, 380, 9.4), (x, 1857, 379.5, 8)], 'body', 8), bar([(x, 1850, 378, 6.6), (x, 2052, 375, 6.6)], 'steel', 8), screw(s, 24.5, 2098, 372, 3.4, 'plain', 'bright', 1.2))
        put('bipod', prism([(1566, 340), (1576, 336), (1582, 344), (1582, 430), (1576, 437), (1566, 434)], x - 11, x + 11, 'steel', 1.2))


# ---------- wood ----------
def furniture():
    st = prism([(56, 222), (76, 204), (515, 203), (566, 232), (738, 235), (738, 352), (562, 355), (528, 362), (440, 490), (405, 490), (350, 446), (187, 446), (118, 505), (60, 503)], -19, 19, 'wood', 0,
               [[(190, 254), (428, 254), (462, 292), (412, 372), (184, 372), (152, 346), (152, 288)]])
    plan(st, [(20, 19), (440, 19), (520, 16), (660, 15), (742, 20)], 'wood'); put('stock', bevel(st, 3.6 * MM, 30))
    put('stock', prism([(34, 216), (42, 186), (64, 170), (76, 174), (80, 188), (140, 190), (156, 204), (80, 207), (62, 224), (64, 500), (50, 488), (46, 420)], -19.4, 19.4, 'steel', 1.2))
    for s in SIDES: put('stock', prism([(56, 437), (112, 437), (122, 448), (122, 466), (112, 476), (56, 476)], *sorted((s * 17, s * 20)), 'steel', 0.8))
    put('stock', prism([(640, 230), (737, 230), (737, 240), (640, 240)], -9, 9, 'steel', 0.8))
    gr = prism([(778, 349), (936, 349), (940, 408), (906, 425), (862, 580), (866, 612), (828, 629), (746, 602), (737, 568), (796, 405), (780, 372)], -15.5, 15.5, 'wood', 0)
    put('grip', bevel(gr, 4.6 * MM, 22))


# ---------- belt box and belt ----------
X0, X1 = -34, 50  # the box hangs a little to the right, under the belt


def belt_box():
    put('mag', box(X0 + 1.2, X1 - 1.2, 1232, 1432, 436, 648, 'box', 1.4), box(X0, X1, 1227, 1437, 366, 441, 'box', 1.6), box(X0 + 0.6, X1 - 0.6, 1230, 1434, 645, 680, 'boxdark', 0.8),
        prism([(1233, 678), (1431, 678), (1431, 700), (1420, 712), (1244, 712), (1233, 700)], X0 + 1, X1 - 1, 'boxdark', 1.2))
    put('mag', box(-15, 15, 1258, 1402, 351, 368, 'steel', 0.8))
    for s, x in ((1, X1), (-1, -X0)):
        put('mag', side_box(s, x - 2, x + 1.0, 1243, 1421, 388, 394, 'box', ch=0.5))
        put('mag', side_box(s, x - 2.2, x + 0.9, 1304, 1356, 440, 536, 'box', ch=0.6), side_box(s, x - 2, x + 2.6, 1302, 1358, 534, 560, 'box', ch=1), side_box(s, x - 2, x + 0.1, 1304, 1356, 560, 615, 'boxdark', ch=0.5))
        for u in (1240, 1404): put('mag', side_box(s, x - 2.2, x - 0.2, u, u + 20, 452, 640, 'box', ch=0.7))


def belt():
    """Rounds from the box up the guides and in under the cover, with their links; 7.62x54R lies along the bore, bullet forward"""
    path = [(30, 366), (31.4, 339), (32, 312), (32, 285), (31.6, 258), (31, 231)]
    for x, v in path:
        put('belt', rings([(1250, 6.6), (1254, 6.6), (1254.5, 5.9), (1352, 5.5), (1366, 4.2), (1378, 4.1)], 'brass', 8, at=(x, v), ch=(4,)), rings([(1376, 3.9), (1398, 3.0), (1416, 0.7)], 'copper', 8, at=(x, v)))
        for u in (1284, 1326): put('belt', rings([(u, 6.5), (u + 12, 6.5)], 'steel', 8, at=(x, v)))
    for (x0, v0), (x1, v1) in zip(path, path[1:]):
        for u in (1286, 1328): put('belt', prism([(u, v0), (u + 8, v0), (u + 8, v1), (u, v1)], (x0 + x1) / 2 - 1.6, (x0 + x1) / 2 + 1.6, 'steel', 0))


receiver(); cover(); barrel(); bipod(); furniture(); belt_box(); belt()

parts = {}
for n, obs in NODES.items():
    P, R = zip(*[tris(o) for o in obs]); parts[n] = (np.concatenate(P), np.concatenate(R))
SEES = {n: [b for b in parts if b not in (n, 'mag', 'belt')] for n in parts}
SEES['mag'] = ['receiver']; SEES['belt'] = ['receiver', 'cover', 'mag']
ao = shade(parts, SEES)
for n, (P, R) in parts.items():
    print(f'{n:10} {len(P):6} triangles  x {P[...,0].min()*1000:7.1f} {P[...,0].max()*1000:7.1f}  z(game) {-P[...,1].max()*1000:7.1f} {-P[...,1].min()*1000:7.1f}  y {P[...,2].min()*1000:7.1f} {P[...,2].max()*1000:7.1f}')
print('gun', sum(len(P) for P, _ in parts.values()), 'triangles')
out = next((a for a in sys.argv[1:] if not a.startswith('--')), 'assets/guns/pkm.glb')
write_glb(out, parts, ao, PIV, step=2.5e-5); print(out, os.path.getsize(out) // 1024, 'KB')
