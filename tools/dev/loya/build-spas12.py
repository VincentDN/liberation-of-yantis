#!/usr/bin/env python3
"""Builds the SPAS-12 (Vincent, 23 Dec 2026: "The whole list" of missing models) into assets/guns/spas12.glb, read by
src/efc/18o-efc-loya-spas12.js. Until then the gun wore the Remington 870's model.

  pip install bpy numpy
  python3 tools/dev/loya/build-spas12.py assets/guns/spas12.glb

Drawn here in code with the StG 44's kit, proportions read off photographs of the real gun: no outside mesh, and no photograph is in the
repository. Side-view numbers are pixels of a right-side picture 2000 px wide (muzzle right, stock unfolded, 1.041 m over all); widths are
mm. One GLB node per piece that moves, or that another part replaces."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stg44_kit as K  # noqa: E402

K.S, K.PX0, K.PY0, K.BORE = 0.0005366, 660.0, 90.0, 0.041
K.EDGES_OWN = True
K.ROLES[:] = ['body', 'shield', 'poly', 'steel', 'bright', 'black']
from stg44_kit import *  # noqa: E402,F403

bpy.ops.wm.read_factory_settings(use_empty=True)
NODES, PIV = {}, {}
SIDES = (1, -1)
TUBE = 145.5  # row of the magazine tube's axis
SIGHT = 33  # row of the sight line


def put(name, *obs, pivot=None):
    NODES.setdefault(name, []).extend(obs)
    if pivot: PIV[name] = [round(v, 5) for v in pivot]


def side_box(s, x0, x1, *rest, **k): return box(*sorted((s * x0, s * x1)), *rest, **k)
def side_prism(s, pts, x0, x1, *rest, **k): return prism(pts, *sorted((s * x0, s * x1)), *rest, **k)


def side_slot(s, x, u0, u1, v0, v1, depth, corner=None, **k):
    """Slot on a side face at x mm between two columns and two rows"""
    return slot(pill((u1 - u0) * K.S * 1000, (v1 - v0) * K.S * 1000, corner), (s * x * MM, Y((u0 + u1) / 2), Z((v0 + v1) / 2)), (0, 1, 0), (0, 0, 1), (s, 0, 0), depth, **k)


def halves(rows, r):
    """Loft along the bore through mirrored half sections: [(column, [(x mm, row)...])]"""
    out = []
    for px, half in rows:
        pts = [(x, v) for x, v in half] + [(-x, v) for x, v in reversed(half) if x > 0.01]
        out.append([(x * MM, Y(px), Z(v)) for x, v in pts])
    return loft(out, r)


def hoop(path, rad, r, n=8):
    """Round bar bent in the side view: [(column, row)], radius mm"""
    P = [Vector((0, Y(u), Z(v))) for u, v in path]; out = []
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); up = Vector((1, 0, 0)).cross(d)
        out.append([p + (Vector((1, 0, 0)) * math.cos((k + .5) / n * math.tau) + up * math.sin((k + .5) / n * math.tau)) * rad * MM for k in range(n)])
    return loft(out, r)


def disc(u, v, rad, n=12): return [(u + rad * math.cos((i + .5) / n * math.tau), v + rad * math.sin((i + .5) / n * math.tau)) for i in range(n)]


# ---------- receiver, trigger group, grip ----------
def receiver():
    b = section([(0, 60), (9, 60.5), (14.5, 66), (17.5, 79), (17.5, 158), (14.5, 172), (0, 172)], 600, 994, 'body')
    cut(b, prism([(607, 70), (633, 59), (996, 59), (996, 173), (637, 173)], -30, 30, 'body', 0), op='INTERSECT'); bevel(b, 0.7 * MM, 35)
    # ejection port on the right, open over the shoulder, and the slot its handle runs back in
    cut(b, prism([(822, 84), (829, 74), (840, 69), (942, 69), (953, 74), (960, 84), (960, 108), (822, 108)], 7.5, 30, 'black', 0))
    cut(b, side_slot(1, 17.5, 726, 836, 98.5, 113, 7, 3, flare=0.5))
    cut(b, slot(pill(56, 21, 3), (0, Y(900), Z(172)), (0, 1, 0), (1, 0, 0), (0, 0, -1), 7, flare=0.8))  # loading port underneath
    put('receiver', b)
    put('receiver', prism([(944, 171), (994, 171), (994, 181), (964, 181)], -13, 13, 'body', 0.8))
    for s in SIDES:
        for u in (664, 754): put('receiver', screw(s, 17.4, u, 151, 2.1, 'dome', 'steel', 0.9))
    put('receiver', side_prism(1, [(956, 150), (963, 142), (980, 142), (987, 150), (980, 158), (963, 158)], 17, 18.8, 'steel', 0.5))  # bolt release
    put('receiver', screw(-1, 17.4, 932, 145, 4.8, 'dome', 'steel', 1.6))
    # trigger housing: guard and plate in one, the safety lever along its right
    put('receiver', prism([(639, 171), (813, 171), (814, 186), (806, 203), (747, 221), (736, 233), (720, 243), (706, 246), (690, 243), (672, 236), (653, 231)], -7.5, 7.5, 'body', 0.8,
                          [[(658, 184), (668, 178), (726, 178), (736, 187), (740, 202), (736, 217), (724, 231), (706, 238.5), (690, 236), (662, 225), (656, 208)]]))
    put('receiver', side_prism(1, [(785, 173), (793, 170), (832, 171), (848, 176), (847, 181), (830, 186), (793, 187), (785, 184)], 7, 18.5, 'body', 1.0), screw(1, 7.5, 777, 188, 2.2, 'dome', 'bright', 0.8))
    put('trigger', prism([(663, 176), (683, 176), (677, 194), (676, 210), (682, 228), (673, 225), (666, 211), (662, 194)], -3.4, 3.4, 'steel', 0.7), pivot=(0, Z(178), -Y(672)))
    # grip: one moulding with the back of the receiver
    g = prism([(637, 172), (612, 67.5), (600, 71), (524, 91), (506, 99), (500, 112), (500, 150), (507, 168), (526, 188), (546, 204), (552, 220), (547, 238), (528, 266), (505, 305), (491, 335), (487, 352), (490, 372), (500, 385), (515, 390),
               (588, 391), (598, 385), (597, 374), (592, 362), (596, 330), (606, 295), (622, 262), (638, 241), (654, 231)], -15.8, 15.8, 'poly', 0)
    bevel(g, 3.4 * MM, 20)
    for s in SIDES:
        for u0, u1, v in ((568, 612, 245), (552, 601, 266.5), (535, 591, 288), (523, 583, 310), (512, 578, 332), (506, 575, 353)): cut(g, side_slot(s, 15.8, u0, u1, v - 1.6, v + 1.6, 1.0, 0.4, rim='poly', inside='poly', flare=0.4))
        put('receiver', screw(s, 15.7, 598, 208, 3.0, 'plain', 'steel', 0.6), screw(s, 15.7, 544, 343, 3.0, 'plain', 'steel', 0.6))
    put('receiver', g)
    put('receiver', prism([(530, 92), (535, 78), (545, 68), (557, 64.5), (569, 68), (579, 78), (582, 84), (570, 90)], -2.2, 2.2, 'steel', 0.5, [[(540, 86), (544, 77), (551, 71), (557, 70), (564, 72), (571, 79), (566, 84)]]))
    # the bolt: a rounded steel block in the port, its handle out to the right
    bo = halves([(u, [(0, 70), (9, 70), (13.6, 77), (15.6, 86), (15.6, 107), (0, 107)]) for u in (823, 959)], 'bright'); bevel(bo, 0.5 * MM, 35)
    cut(bo, side_slot(1, 15.6, 824, 958, 95, 98, 1.0, 0.2, rim='bright', inside='steel', flare=0.3), side_slot(1, 15.6, 892, 932, 101, 107, 2.2, 1.2, rim='bright', flare=0.3))
    put('bolt', bo, rings([(12, 2.8), (21, 2.8), (23, 3.9), (33, 3.9), (34.5, 2.8)], 'bright', 8, 'x', (918, 105), ch=(3,)))


# ---------- heat shield round barrel and tube, rear sight ----------
def shield():
    def ring(top, r=21.5, low=122): return [(0, top), (12.5, top + 0.4), (18.5, top + 4.5), (r, top + 11), (r, low), (0, low)]
    a = halves([(990, ring(50)), (1190, ring(50)), (1234, ring(62)), (1603, ring(62))], 'shield')
    cut(a, slot(pill(33, 27, 6), (0, Y(1603), Z(92)), (1, 0, 0), (0, 0, 1), (0, 1, 0), 7, rim='shield', flare=0.5)); bevel(a, 0.8 * MM, 30)
    low = section([(0, 116), (21.5, 116), (21.5, 178), (17.5, 187.5), (0, 187.5)], 990, 1330, 'shield', 0.8)
    for s in SIDES:
        for u0, u1 in ((1015, 1077), (1086, 1147), (1158, 1218), (1229, 1289), (1299, 1359), (1370, 1430), (1440, 1500), (1511, 1570)): cut(a, side_slot(s, 21.5, u0, u1, 75.4, 86 if u1 < 1200 else 84.6, 6, 2, rim='shield', flare=0.4))
        for u0, u1, v in ((1053, 1112, 133), (1124, 1184, 133), (1018, 1077, 151.5), (1089, 1147, 151.5), (1158, 1217, 151.5), (1053, 1112, 170), (1124, 1184, 170)): cut(low, side_slot(s, 21.5, u0, u1, v - 5, v + 5, 6, 2, rim='shield', flare=0.4))
        cut(a, side_slot(s, 21.5, 1003, 1240, 93, 119, 0.8, 1, rim='shield', inside='shield', flare=0.6))
        for i in range(5): cut(a, slot(pill(33, 4.4, 1.5), (s * (4.0 if i % 2 else 9.0) * MM, Y(1282 + i * 58), Z(62.1)), (0, 1, 0), (1, 0, 0), (0, 0, 1), 6, rim='shield', flare=0.4))
        cut(a, slot(pill(33, 4.4, 1.5), (s * 7 * MM, Y(1142), Z(50.1)), (0, 1, 0), (1, 0, 0), (0, 0, 1), 6, rim='shield', flare=0.4))
    put('shield', a, low, box(-5, 5, 1568, 1590, 55.5, 64, 'steel', 1.0))
    # rear sight: a tall blade with a deep square notch on its base (5 px lower than the real one: its ears would hide too much)
    put('irons', box(-5.5, 5.5, 1052, 1089, 43.5, 51, 'steel', 0.7))
    blade = prism([(1042, 51), (1045, 23), (1048, 19.5), (1054, 19.5), (1056, 27), (1063, 36), (1063, 51)], -8.5, 8.5, 'black', 0)
    cut(blade, box(-3.2, 3.2, 1030, 1080, 0, 43, 'black', 0)); put('irons', bevel(blade, 0.5 * MM, 35))
    put('irons', rings([(7, 3), (11, 3), (11.8, 2.2)], 'steel', 8, 'x', (1074, 47)))


# ---------- barrel, magazine tube, front sight ----------
def barrel():
    put('barrel', rings([(1585, 9.3), (1897, 9.0)], 'steel', 12, at=(0, 90)))
    nut = rings([(1893, 10.6), (1896, 11.6), (1905, 11.6), (1908, 11.0), (1912, 11.6), (1944, 11.6), (1947, 10.9), (1965, 10.9), (1969, 10.2)], 'shield', 12, at=(0, 90), ch=(0, 2, 5, 7))
    cut(nut, rings([(1930, 9.0), (1990, 9.0)], 'black', 12, at=(0, 90))); put('barrel', nut)
    put('barrel', rings([(1320, 11.6), (1950, 11.6), (1958, 10.4)], 'steel', 12, at=(0, TUBE), ch=(1,)), rings([(1957, 2.2), (1958.6, 2.2)], 'black', 8, at=(0, TUBE)))
    put('barrel', rings([(1600, 13.4), (1654, 13.4), (1656, 14.2), (1666, 14.2), (1669, 13.2), (1673, 14.2), (1685, 14.2), (1687, 13)], 'steel', 14, at=(0, TUBE), ch=(1, 3, 4, 6)))
    put('barrel', rings([(1688, 14), (1690, 15.4), (1698, 15.4), (1702, 13.6), (1714, 13.2), (1717, 12)], 'shield', 12, at=(0, TUBE), ch=(0, 2, 4)))
    put('barrel', prism([(1688, 170), (1699, 170), (1699, 184), (1696, 190), (1691, 190), (1688, 184)], -3, 3, 'steel', 0.6))
    # front sight: a ramp and a tall blade
    put('post', prism([(1806, 78), (1808, 72), (1836, 69), (1880, 69), (1883, 78)], -4.6, 4.6, 'steel', 0.7), prism([(1838, 72), (1846, 62), (1848, SIGHT), (1871, SIGHT), (1879, 72)], -2.2, 2.2, 'steel', 0))


# ---------- the sliding forend ----------
def pump():
    f = section([(0, 84), (23.5, 84), (26.4, 90), (27, 104), (27, 150), (24.5, 184), (18, 206), (10, 220), (0, 220)], 1170, 1680, 'poly')
    cut(f, prism([(1196, 88), (1606, 88), (1649, 113), (1652, 150), (1674, 173), (1672, 207), (1600, 207), (1545, 216), (1470, 217), (1425, 209), (1385, 200), (1212, 200), (1202, 206), (1192, 213), (1181, 212), (1176, 200), (1176, 121),
                  (1190, 117), (1196, 104)], -40, 40, 'poly', 0), op='INTERSECT'); bevel(f, 1.2 * MM, 26)
    cut(f, box(-22, 22, 1560, 1700, 60, 122, 'black', 0), rings([(1560, 16.5), (1700, 16.5)], 'black', 12, at=(0, TUBE)))  # open round barrel and tube at the front
    for s in SIDES:
        for u in (1224, 1246, 1268, 1291, 1315, 1338, 1360, 1383, 1404, 1426, 1448, 1470, 1492, 1515): cut(f, side_box(s, 25.4, 30, u - 2.2, u + 2.2, 80, 176, 'poly', ch=0))
        cut(f, side_slot(s, 25, 1622, 1634, 174, 186, 6, 1.8, rim='poly', flare=0.3))
    put('pump', f)


# ---------- the folding stock, opened: two pressed plates, a butt plate and the arm hook ----------
def stock():
    outline = [(80, 153), (310, 153), (345, 146), (575, 75), (592, 71), (607, 78), (616, 93), (615, 110), (602, 126), (505, 158), (335, 213), (305, 218), (80, 218)]
    for s in SIDES:
        put('stock', side_prism(s, outline, 18.4, 21, 'shield', 0.5, [disc(u, 188, 17, 10) for u in (142, 192, 242, 292)]))
        rib = side_prism(s, [(332, 186), (339, 169), (356, 161), (560, 97), (566, 108), (556, 128), (505, 145), (356, 194), (340, 197)], 20.6, 22.2, 'shield', 0.7); put('stock', rib)
        put('stock', rings([(s * 20.5, 14.6), (s * 22.4, 14.6), (s * 23.2, 13.4)], 'shield', 12, 'x', (588, 100), ch=(1,)), screw(s, 23, 588, 100, 7.2, 'hex', 'bright', 2.0), screw(s, 21.8, 527, 125, 3.6, 'dome', 'bright', 1.2))
    put('stock', prism([(84, 213), (306, 213), (335, 208), (500, 155), (501, 160), (336, 214), (306, 219), (84, 219)], -19, 19, 'shield', 0))
    put('stock', prism([(31, 168), (36, 164), (94, 164), (96, 170), (104, 252), (104, 338), (100, 343), (42, 343), (34, 336)], -18.2, 18.2, 'shield', 1.8))
    for s in SIDES: put('stock', screw(s, 18.2, 54, 182, 3.4, 'dome', 'steel', 1.2), screw(s, 18.2, 53, 208, 2.8, 'dome', 'bright', 1.2), screw(s, 18.2, 82, 180, 2.6, 'dome', 'steel', 1.0))
    put('stock', hoop([(70, 338), (70, 372), (80, 402), (103, 424), (136, 437), (175, 441), (214, 434), (250, 416), (278, 390), (295, 358), (301, 328), (301, 297)], 6.6, 'shield'))


receiver(); shield(); barrel(); pump(); stock()

parts = {}
for n, obs in NODES.items():
    P, R = zip(*[tris(o) for o in obs]); parts[n] = (np.concatenate(P), np.concatenate(R))
SEES = {n: [b for b in parts if b not in (n, 'pump', 'bolt')] for n in parts}
ao = shade(parts, SEES)
for n, (P, R) in parts.items():
    print(f'{n:10} {len(P):6} triangles  x {P[...,0].min()*1000:7.1f} {P[...,0].max()*1000:7.1f}  z(game) {-P[...,1].max()*1000:7.1f} {-P[...,1].min()*1000:7.1f}  y {P[...,2].min()*1000:7.1f} {P[...,2].max()*1000:7.1f}')
print('gun', sum(len(P) for P, _ in parts.values()), 'triangles')
out = next((a for a in sys.argv[1:] if not a.startswith('--')), 'assets/guns/spas12.glb')
write_glb(out, parts, ao, PIV, step=2.5e-5); print(out, os.path.getsize(out) // 1024, 'KB')
