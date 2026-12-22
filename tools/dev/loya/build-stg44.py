#!/usr/bin/env python3
"""Builds the modern StG 44 from Vincent's concept sheets (22 Dec 2026: "build the modern STG44 from the concept art again but at an
exceptional indie low poly quality level") into assets/guns/stg44.glb, read by src/efc/18k-efc-loya-stg44.js.

  pip install bpy numpy
  python3 tools/dev/loya/build-stg44.py assets/guns/stg44.glb [--blend=out.blend]

Black sheet (project files liberation-of-yantis/stg44/): the factory gun. Green sheet: the skeleton stock, finger-groove grip and polymer
magazine. Side-view numbers below are pixels of the black sheet's first drawing (muzzle right); widths are mm. Everything is drawn here in
code: no outside mesh. One GLB node per moving or swappable part."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stg44_kit import *  # noqa: E402,F403

bpy.ops.wm.read_factory_settings(use_empty=True)
NODES, PIV = {}, {}
SIDES = (1, -1)


def put(name, *obs, pivot=None):
    NODES.setdefault(name, []).extend(obs)
    if pivot: PIV[name] = [round(v, 5) for v in pivot]


def side_slot(s, x, px, py, l, h, depth, skew=0.0, **k):
    """Slot on a side face at x mm, centred on (px, py), l along the bore and h high in mm; skew leans it"""
    if skew: poly = [(-l / 2 - skew, h / 2), (l / 2 - skew, h / 2), (l / 2 + skew, -h / 2), (-l / 2 + skew, -h / 2)]
    else: poly = pill(l, h)
    return slot(poly, (s * x * MM, Y(px), Z(py)), (0, 1, 0), (0, 0, 1), (s, 0, 0), depth, **k)


# ---------- receiver ----------
def receiver():
    # upper tube: runs from the end cap to the handguard, a dark groove under it, the bolt tube below the groove
    tube = [(0, 124.5), (7, 125.5), (12.5, 130.5), (15.5, 138), (15.5, 147), (12.2, 155.5)]
    up = section(tube + [(0, 155.5)], 500, 1050.5, 'body')
    low = section([(0, 154), (10.6, 154), (10.6, 167.5), (14.6, 171), (17, 177.5), (17, 187), (14.8, 197), (0, 197)], 500, 790, 'body')
    cut(low, *[side_slot(s, 10.6, 645, 161, 150, 5.2, 3.2, flare=0.4) for s in SIDES])
    put('receiver', up, low)
    band = tube[1:-1]
    ring = [(0, 123.6)] + [(x + 0.7, py - 0.6) for x, py in band] + [(13, 156.4), (0, 156.4)]
    put('receiver', section(ring, 497, 502, 'body', 0.3), section(ring, 565, 567.5, 'black'))
    put('receiver', section([(0, 170), (14.6, 170), (17.6, 177), (17.6, 187.5), (15.2, 197), (0, 197)], 564, 567, 'black'))

    # trigger housing: flat pressed sides with a raised upper strip
    th = prism([(500, 198), (792, 198), (792, 291), (703, 291), (700, 270), (590, 270), (578, 262), (566, 248), (500, 248)], -15, 15, 'shell', 1.3)
    cut(th, *[side_slot(s, 15, 640, 224, 120, 1.1, 0.8, flare=0.3) for s in SIDES])
    put('receiver', th)
    for s in SIDES:
        a, b = sorted((s * 14.5, s * 16.4))
        put('receiver', prism([(728, 209), (790, 209), (790, 245), (740, 245), (728, 236)], a, b, 'shell', 0.6),  # plate round the pivot pin
            prism([(715, 274), (762, 274), (768, 279), (790, 279), (790, 290), (706, 290), (706, 281)], a, b - 0.6 * (s > 0) if s > 0 else b, 'shell', 0.4))
        put('receiver', screw(s, 16, 534, 225, 7.2, 'hex', 'steel', 2.4), screw(s, 17.6, 534, 225, 3.6, 'hex', 'bright', 2.0),
            screw(s, 16.4, 745, 227, 6.0, 'plain', 'steel', 1.4), screw(s, 17.4, 745, 227, 4.2, 'hex', 'bright', 1.8), screw(s, 16.4, 773, 223, 2.9, 'slot', 'steel'),
            screw(s, 15, 680, 259, 2.5, 'hex', 'bright', 1.0), screw(s, 15.6, 775, 279, 3.7, 'slot', 'bright'), screw(s, 15, 712, 262, 1.6, 'plain', 'black', 0.6),
            screw(s, 15, 578, 216, 2.7, 'plain', 'steel', 1.1), box(*sorted((s * 14.6, s * 16)), 580, 610, 207, 212, 'shell', 0.3))
        for k in range(2):  # safe and fire marks
            put('receiver', *[box(*sorted((s * 14.8, s * 15.15)), px, px + 5, 232, 244, 'bright', 0) for px in ((603, 611) if k == 0 else (642, 650))])

    # front receiver and magazine well: side profile cut by a front section, so the shoulders run true
    body = prism([(787, 150), (1050, 150), (1050, 248), (978, 248), (965, 256), (962, 268), (962, 272), (787, 272)], -30, 30, 'shell', 0)
    sec = section([(0, 154), (12, 154), (15.4, 160), (18.6, 172), (19.6, 181), (19.6, 262), (18.6, 272), (0, 272)], 780, 1060, 'shell')
    cut(body, sec, op='INTERSECT'); bevel(body, 0.9 * MM, 34)
    # ejection port on the right: open, the bolt shows in it
    port = [(-31, -8.6), (43, -8.6), (47, -4), (47, 11), (43, 14), (-31, 14), (-35, 10), (-35, -5)]  # mm round (930, 178)
    port = [(a, -b) for a, b in port][::-1]
    cut(body, slot(port, (17.2 * MM, Y(918), Z(178)), (0, 1, 0), (0, 0, 1), (1, 0, 0), 15.5, rim='shell', flare=1.1))
    # cocking slot on the left, in line with the groove
    cut(body, slot(pill(66, 7, 1.2), (-15 * MM, Y(842), Z(164.5)), (0, 1, 0), (0, 0, 1), (-1, 0, 0), 9, rim='shell', flare=0.8))
    for s in SIDES:
        cut(body, side_slot(s, 19.6, 895, 241, 52, 11.5, 1.2, inside='shell', flare=0.9) if s > 0 else side_slot(s, 19.6, 822, 226, 19, 20, 1.4, inside='shell', flare=0.7))
        cut(body, side_slot(s, 19.6, 1027, 234, 15, 3, 1.2))
    put('receiver', body)
    put('receiver', box(19.2, 20.4, 874, 916, 237.5, 244.5, 'shell', 0.5))  # rib inside the pressed panel
    put('receiver', prism([(958, 196), (975, 203), (1046, 203), (1046, 199), (978, 199), (966, 194)], 19.2, 20.3, 'shell', 0.35))
    put('receiver', prism([(850, 196), (978, 196), (990, 203), (1040, 203), (1040, 199), (992, 199), (981, 191.5), (850, 191.5)], -20.4, -19.2, 'shell', 0.35))
    # magazine well: a wider collar below the receiver, flared at the mouth
    ring = []
    for py, x, a, b in ((266, 20.2, 789, 964), (271, 20.9, 789, 965), (296, 20.9, 838, 966), (304, 22.2, 842, 969)):
        ring.append([(p[0] * MM, Y(p[1]), Z(py)) for p in chamfer_loop([(-x, a), (x, a), (x, b), (-x, b)], 0)])
    well = loft(ring, 'shell')
    cut(well, box(-14.6, 14.6, 853.5, 957, 262, 320, 'black', 0)); bevel(well, 0.8 * MM, 30)
    cut(well, *[side_slot(s, 20.9, 850, 283, 27, 9, 0.9, inside='shell', flare=0.6) for s in SIDES], *[side_slot(s, 20.9, 912, 286, 34, 7, 0.7, inside='shell', flare=0.4) for s in SIDES])
    put('receiver', well)
    for s in SIDES:
        put('receiver', *[box(*sorted((s * 19.8, s * 20.7)), 838 + i * 5.2, 841 + i * 5.2, 281.5, 287, 'bright', 0) for i in range(5)])
        put('receiver', *([screw(s, 19.6, 807, 229, 3.7, 'hex', 'bright')] if s > 0 else []), screw(s, 11, 821, 308, 4.6, 'slot', 'bright', 1.6))
    # trigger guard, one piece with the lug that hangs under the well
    guard = [(696, 288), (790, 288), (790, 268), (846, 268), (846, 303), (838, 308), (832, 322), (818, 325), (806, 340), (797, 358), (782, 370), (727, 370), (708, 362), (694, 350), (684, 346), (666, 343), (664, 334), (674, 318), (690, 300)]
    hole = [(716, 303), (728, 298), (782, 298), (793, 306), (797, 318), (795, 338), (783, 353), (771, 357), (735, 357), (717, 350), (704, 336), (702, 322)]
    put('receiver', prism(guard, -8, 8, 'shell', 1.2, [hole]))
    for s in SIDES: put('receiver', prism([(794, 268), (846, 268), (846, 303), (838, 310), (831, 321), (814, 321), (802, 306)], *sorted((s * 7, s * 11.4)), 'shell', 0.9))

    # end cap and the neck of the stock
    def oct(hw, top, bot, c, px): return [(x * MM, Y(px), z) for x, z in chamfer_loop([(-hw, Z(top)), (hw, Z(top)), (hw, Z(bot)), (-hw, Z(bot))], [c * MM] * 4)]
    cap = loft([oct(12.5, 152, 236, 3.4, 438), oct(14, 149, 238, 4, 441), oct(17.5, 141, 245, 5.4, 456), oct(18.4, 137, 247.5, 6, 466), oct(18.4, 129, 249, 6.6, 484), oct(17.9, 126, 248.6, 6.8, 492), oct(15.8, 124.6, 247.6, 7, 501)], 'body')
    put('receiver', bevel(cap, 0.6 * MM, 24))
    put('receiver', loft([oct(18.75, 135.5, 248.2, 6.1, 467), oct(18.75, 134.2, 248.4, 6.1, 470)], 'black'))
    put('receiver', rings([(404, 11.2), (432, 11.2), (434, 13.4), (441, 13.4)], 'steel', 12, at=(0, 194)), box(-4, 4, 408, 436, 168, 176, 'steel', 0.5))
    for s in SIDES: put('receiver', screw(s, 10.6, 420, 194, 3, 'slot', 'bright'))


# ---------- top rail, gas housing ----------
def picatinny(px0, px1, py_top, hw=10.6, gaps=(), r='body', base=True, first=True):
    """Rail along the bore whose teeth are 5.2 mm long every 10 mm"""
    out, pitch, tooth = [], 10 / (S * 1000), 5.2 / (S * 1000)
    h = 5.4
    if base: out.append(section([(0, py_top + h), (6.4, py_top + h), (7.8, py_top + h + 3), (7.8, py_top + h + 10), (0, py_top + h + 10)], px0, px1, r))
    p = px0
    while p + tooth <= px1 + 0.5:
        if not any(a - tooth < p < b for a, b in gaps):
            out.append(section([(0, py_top), (hw - 2, py_top), (hw, py_top + 3), (hw, py_top + 4.6), (hw - 2.6, py_top + h + 1.6), (0, py_top + h + 1.6)], p, p + tooth, r, 0))
            bevel(out[-1], 0.45 * MM, 50)
        p += pitch
    return out


def top():
    put('receiver', section([(0, 111), (8.6, 111), (9.6, 114), (9.6, 127), (0, 127)], 800, 1050.5, 'body', 0.4))
    put('receiver', *picatinny(802, 1052, 104))
    # housing round the gas tube: rounded shoulders, a flat for the rail, a nose cut back at the front
    half = [(0, 112), (9.6, 112), (9.9, 119), (14.4, 125.5), (16.6, 134), (16.6, 151), (14.6, 160), (11.2, 167.5), (0, 167.5)]
    h = section(half, 1049.5, 1354, 'body')
    cut(h, prism([(1329, 100), (1380, 100), (1380, 150), (1351, 128)], -30, 30, 'body', 0))
    bevel(h, 0.8 * MM, 40)
    for s in SIDES:
        n = Vector((s, 0, 0))
        cut(h, *[side_slot(s, 16.6, c, 137.5, 27, 4.2, 5.5, flare=0.7) for c in (1094, 1165, 1236, 1302)], *[side_slot(s, 16.6, c, 151.5, 3, 3, 2, flare=0.2) for c in (1120, 1226, 1325)])
    put('gas', h, *picatinny(1056, 1330, 104, base=False), section([(0, 109.5), (7.8, 109.5), (8.4, 113), (0, 113)], 1050, 1333, 'body'))
    put('gas', rings([(1352, 9.4), (1359, 9.4), (1362, 7.6)], 'steel', 12, at=(0, 146), ch=(1,)), rings([(1360, 6.4), (1378, 6.4), (1380, 5.2)], 'steel', 6, at=(0, 146), rot=0, ch=(1,)),
        rings([(1378, 2.7), (1427, 2.7)], 'bright', 8, at=(0, 146)), rings([(1424, 3.0), (1427, 4.4), (1439, 4.4), (1442.5, 3.0)], 'steel', 10, at=(0, 146), ch=(0, 2)))


# ---------- handguard, barrel, front sight ----------
def octagon(px0, px1, r, d=0.0, top=167.5, bot=248.5):
    return section([(0, top + d / .553), (10.2 - d * .42, top + d / .553), (21.6 - d, 187.5 + d * .75), (21.6 - d, 228.5 - d * .75), (10.2 - d * .42, bot - d / .553), (0, bot - d / .553)], px0, px1, r)


def handguard(name, front):
    k = front - 1660
    o = octagon(1075, front, 'poly')
    cut(o, prism([(front - 27, 150), (front + 30, 150), (front + 30, 246), (front, 240), (front - 6, 226), (front - 22, 186)], -40, 40, 'poly', 0)); bevel(o, 0.9 * MM, 30)
    cut(o, octagon(1062, front + 30, 'black', 2.7))
    nu, nl = Vector((11.06, 0, 11.4)).normalized(), Vector((11.06, 0, -11.4)).normalized()
    for s in SIDES:
        U, L = Vector((s * nu.x, 0, nu.z)), Vector((s * nl.x, 0, nl.z))
        up = [c for c in (1283, 1359, 1435, 1510, 1585) if c < front - 45]; lo = [c for c in (1132, 1208, 1284, 1360, 1436, 1511, 1587) if c < front - 45]
        if name == 'handguard-short': up = up or [1283]
        cut(o, *[slot(pill(29.5, 4.8), (s * 15.9 * MM, Y(c), Z(177.5)), (0, 1, 0), U.cross(Vector((0, 1, 0))), U, 5, rim='poly', flare=0.7) for c in up])
        cut(o, *[slot(pill(27, 4.4), (s * 15.9 * MM, Y(c), Z(238.5)), (0, 1, 0), L.cross(Vector((0, 1, 0))), L, 5, rim='poly', flare=0.7) for c in lo])
        side = [c for c in (1239 + i * 35.6 for i in range(12)) if c < front - 25]
        cut(o, *[side_slot(s, 21.6, c, 209, 6.6, 12.8, 5, skew=2.6, rim='poly', flare=0.7) for c in side])
        # short side rail, its two screws
        a, b = sorted((s * 21.2, s * 23.6))
        put(name, prism([(1101, 193), (1216, 193), (1216, 227), (1101, 227)], a, b, 'body', 0.6))
        for i in range(7): put(name, box(*sorted((s * 23.4, s * 26.6)), 1127 + i * 11, 1132.6 + i * 11, 194.5, 225.5, 'body', 0.4))
        for px in (1110.5, 1207.5): put(name, box(*sorted((s * 23.4, s * 25.6)), px - 7.5, px + 7.5, 194.5, 225.5, 'body', 0.6), screw(s, 25.4, px, 210, 4.0, 'hex', 'steel'))
    tops = [c for c in (1400, 1476, 1552, 1608) if c < front - 42]
    cut(o, *[slot(pill(26 if c < 1600 else 14, 5), (0, Y(c), Z(167.5)), (0, 1, 0), (-1, 0, 0), (0, 0, 1), 5, rim='poly', flare=0.7) for c in tops])
    put(name, o)
    # collar that clamps it to the receiver
    col = section([(0, 164.5), (10.6, 164.5), (22.6, 186.4), (22.6, 229.6), (10.6, 251), (0, 251)], 1050, 1076, 'body'); bevel(col, 1.0 * MM, 30)
    put(name, col, *[screw(s, 22.6, 1062, 207, 3.6, 'hex', 'steel') for s in SIDES], section([(0, 166), (10, 166), (22, 187), (22, 229), (10, 249.5), (0, 249.5)], 1075, 1078, 'black'))
    # rail underneath
    put(name, box(-7.4, 7.4, 1101, 1218, 247, 253.5, 'body', 0.4))
    for i in range(6): put(name, box(-10.4, 10.4, 1101 + i * 21.4, 1111 + i * 21.4, 251.5, 259, 'body', 0.5))


def muzzle_group(barrel, sight, shift):
    m = lambda p: p + shift
    b = rings([(1040, 8.6), (m(1712), 8.6)], 'steel', 14, at=(0, 199)); put(barrel, b)
    end = rings([(m(1760), 8.8), (m(1764), 8.1), (m(1767), 8.1), (m(1768.5), 8.9), (m(1786), 8.9), (m(1790), 7.8)], 'steel', 14, at=(0, 199), ch=(0, 2, 4))
    cut(end, rings([(m(1774), 3.4), (m(1786.5), 3.4), (m(1791), 6.0)], 'black', 10, at=(0, 199))); put(barrel, end)
    # sight tower: block round the barrel, an open A-frame, the hood, the post
    blk = section([(0, 176), (6.2, 176), (10.6, 186), (10.6, 211), (6.2, 219), (0, 219)], m(1710), m(1763), 'steel'); bevel(blk, 0.9 * MM, 30)
    put(sight, blk, box(-11.6, 11.6, m(1712), m(1727), 190, 208, 'steel', 0.6), *[screw(s, 10.4, m(1751), 178.5, 2.4, 'slot', 'bright', 1.0) for s in SIDES])
    put(sight, prism([(m(1710), 180), (m(1710), 172), (m(1717), 150), (m(1726), 109), (m(1763), 109), (m(1763), 180)], -6.4, 6.4, 'steel', 1.0, [[(m(1722), 164), (m(1733.5), 118), (m(1755), 118), (m(1755), 164)]]))
    put(sight, prism([(m(1719), 167), (m(1732), 115), (m(1758), 115), (m(1758), 167)], -1.3, 1.3, 'steel', 0))
    hood = loft([[(x * MM, Y(m(px)), Z(z)) for x, z in chamfer_loop([(-10.6, 60), (10.6, 60), (10.6, 111.5), (-10.6, 111.5)], [7.2, 7.2, 5, 5])] for px in (1726, 1763)], 'steel')
    bevel(hood, 0.9 * MM, 60)
    cut(hood, loft([[(x * MM, Y(m(px)), Z(z)) for x, z in chamfer_loop([(-7.7, 65.5), (7.7, 65.5), (7.7, 106), (-7.7, 106)], [5.4, 5.4, 3.4, 3.4])] for px in (1700, 1790)], 'black'))
    put(sight, hood)
    put(sight, loft([[(x * MM, Y(m(px)), Z(z)) for x, z in ((-2.6, 107), (2.6, 107), (1.7, 99), (0.95, 81), (-0.95, 81), (-1.7, 99))] for px in (1741, 1746)], 'black'))
    put(sight, rings([(m(1760), 2.3), (m(1771), 2.3), (m(1772.5), 1.6)], 'bright', 8, at=(0, 170), ch=(1,)))


# ---------- rear sight ----------
def rear_sight():
    base = prism([(889, 118), (889, 103), (893, 99), (956, 98), (969, 82), (984, 82), (997, 101), (997, 118)], -11.6, 11.6, 'body', 0.8)
    cut(base, box(-6.4, 6.4, 900, 1010, 60, 103, 'black', 0), prism([(880, 60), (962, 60), (962, 90), (950, 97), (880, 97)], -30, 30, 'body', 0))
    put('rearsight', base, *[screw(s, 11.5, px, py, 2.4, 'slot', 'steel', 0.9) for s in SIDES for px, py in ((907, 110), (972, 105))])
    leaf = prism([(887, 80.6), (893, 80.6), (918, 89), (959, 95), (959, 101), (890, 101), (890, 92)], -7.4, 7.4, 'steel', 0.6)
    n = 1.5  # the notch, open at the top, its shoulders level with the front post
    cut(leaf, loft([[(x * MM, Y(px), Z(z)) for x, z in ((-n, 88), (n, 88), (n, 74), (-n, 74))] for px in (870, 1000)], 'black'))
    put('rearsight', leaf)
    for i in range(6): put('rearsight', box(-7.0, 7.0, 921 + i * 6, 923.6 + i * 6, 88.8 + i * 1.0, 94 + i, 'steel', 0))
    for s in SIDES: put('rearsight', rings([(s * 7, 3.6), (s * 10.6, 3.6), (s * 11.2, 2.8)], 'steel', 10, 'x', (899, 91), ch=(1,)))


# ---------- moving parts ----------
def moving():
    # bolt and carrier, seen through the port, one piece with the cocking handle
    b = rings([(800, 8), (906, 8), (906.5, 6.8), (909, 6.8), (909.5, 8), (972, 8)], 'bright', 14, at=(6.4, 178))
    put('charge', b, box(12, 17.6, 872, 893, 189, 192, 'steel', 0.4), prism([(974, 157), (985, 157), (985, 166), (1000, 166), (1004, 172), (1004, 190), (998, 196), (981, 196), (974, 190)], 2, 18.2, 'bright', 0.9))
    put('charge', box(17.8, 18.6, 984, 996, 180, 189, 'steel', 0.3))
    h = (884, 163.5)
    put('charge', rings([(-6, 3.3), (-24, 3.3), (-25.5, 4.4), (-28, 5.3), (-39.5, 6.2), (-41, 5.4)], 'steel', 12, 'x', h, ch=(1, 4)), rings([(-40.6, 3.6), (-41.4, 3.6)], 'black', 8, 'x', h))
    # trigger, selector, magazine catch
    put('trigger', prism([(720, 286), (744, 286), (743, 300), (738, 311), (736, 323), (739, 336), (746, 347), (743, 350.5), (735, 346), (727, 334), (723, 320), (721, 303)], -3.6, 3.6, 'steel', 1.0), pivot=(0, Z(288), -Y(733)))
    for s in SIDES:
        put('selector', rings([(s * 14.6, 4.7), (s * 17, 4.7), (s * 17.8, 3.8)], 'steel', 10, 'x', (627, 237), ch=(1,)),
            prism([(622, 236), (632, 240), (624, 264), (619, 266), (614, 262)], *sorted((s * 16.6, s * 19.2)), 'bright', 0.7), pivot=(0, Z(237), -Y(627)))
    put('catch', cut(prism([(808, 214), (836, 214), (836, 238), (808, 238)], -21.4, -17.5, 'steel', 0.8), slot(pill(8, 6), (-21.4 * MM, Y(822), Z(226)), (0, 1, 0), (0, 0, 1), (-1, 0, 0), 1.2, rim='steel', inside='steel', flare=0.6)), pivot=(0, Z(226), -Y(822)))


# ---------- grips and stocks ----------
def grip():
    g = prism([(588, 268), (702, 268), (702, 304), (684, 318), (672, 335), (666, 350), (636, 440), (634, 452), (641, 464), (631, 474), (548, 431), (556, 415), (590, 352), (606, 330), (612, 310), (606, 288)], -14.4, 14.4, 'poly', 4.4)
    bevel(g, 0.7 * MM, 26)
    panel = [(631, 328), (654, 338), (608, 451), (573, 433)]
    for s in SIDES:
        cut(g, loft([[(s * x * MM, Y(cx + (a - cx) * k), Z(cy + (b - cy) * k)) for a, b in panel] for cx, cy in [(616, 388)] for x, k in ((13.7, 1.0), (14.35, 1.0), (14.45, 1.05), (16, 1.05))], 'poly'))
        bm = new_bm(); A, B, C, D = panel  # diamond grip: low pyramids in rows along the panel
        nv, nu = 12, 4
        def at(u, v, x):
            t = (A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u); q = (D[0] + (C[0] - D[0]) * u, D[1] + (C[1] - D[1]) * u)
            return (s * x * MM, Y(t[0] + (q[0] - t[0]) * v), Z(t[1] + (q[1] - t[1]) * v))
        for i in range(nu):
            for j in range(nv):
                u0, u1, v0, v1 = (i + .1) / nu, (i + .9) / nu, (j + .1) / nv, (j + .9) / nv
                c = [bm.verts.new(at(u, v, 13.6)) for u, v in ((u0, (v0 + v1) / 2), ((u0 + u1) / 2, v0), (u1, (v0 + v1) / 2), ((u0 + u1) / 2, v1))]; t = bm.verts.new(at((u0 + u1) / 2, (v0 + v1) / 2, 14.9))
                for k in range(4): bm.faces.new((c[k], c[(k + 1) % 4], t))
                bm.faces.new(c)
        for f in bm.faces: f.material_index = role('poly', True)
        put('grip', to_obj(bm))
    for i in range(11):  # ribs down the back strap
        t = i / 10; x, y = 596 + (556 - 596) * t, 345 + (419 - 345) * t
        cut(g, prism([(x - 8, y - 7), (x + 5, y - .5), (x + 3.6, y + 2.6), (x - 10, y - 4)], -10.5, 10.5, 'black', 0))
    put('grip', g, prism([(557, 434), (627, 469), (625, 474), (555, 439)], -11.6, 11.6, 'black', 0.4))


def taper(ob, a, b, k):
    """Narrows a piece towards px a (factor k at a, 1 at b)"""
    for v in ob.data.vertices:
        p = v.co.y / S + PX0; t = min(1, max(0, (p - a) / (b - a))); v.co.x *= k + (1 - k) * t
    return ob


def stock():
    st = prism([(405, 158), (384, 157), (300, 174), (285, 174), (270, 169), (236, 155), (128, 155), (110, 162), (110, 398), (134, 400), (152, 396), (392, 273), (405, 266)], -18, 18, 'poly', 5.2)
    bevel(st, 0.8 * MM, 26); taper(st, 405, 230, 0.8)
    for s in SIDES:
        cut(st, slot([(a * S / MM, -b * S / MM) for a, b in ((14, -31), (14, 31), (-8, 31), (-20, 24), (-27, 11), (-27, -11), (-20, -24), (-8, -31))], (s * 18 * MM, Y(222), Z(278)), (0, 1, 0), (0, 0, 1), (s, 0, 0), 8, rim='poly', inside='poly', flare=0.9))
        cut(st, side_slot(s, 18, 179, 193, 52, 9.6, 0.8, inside='poly', flare=0.6))
        put('stock', box(*sorted((s * 4, s * 15.4)), 222, 229, 244, 312, 'steel', 1.0))
    cut(st, *[box(-11, 11, 152 + i * 13, 157 + i * 13, 150, 158.6, 'black', 0) for i in range(6)])
    cut(st, box(-30, 30, 382, 383.6, 150, 159.4, 'black', 0))
    put('stock', st)
    # rubber butt: follows the plate, ribbed
    pad = prism([(126, 158), (109, 158), (101, 165), (95, 179), (93.5, 196), (96, 216), (101, 250), (102.5, 300), (101, 366), (105, 385), (114, 397), (126, 397)], -15.2, 15.2, 'black', 1.6)
    put('stock', pad)
    for i in range(13):
        y = 232 + i * 10.6; put('stock', box(-13.4, 13.4, 98.5 + min(3, i), 104, y, y + 5, 'poly', 0.4))
    for y in (212, 378): put('stock', rings([(104, 4), (95.4 if y < 300 else 101.4, 4)], 'steel', 8, at=(0, y)))


G = lambda ix, iy: (735 - (632 - (ix / 1.28 + 30)) * 1.17, 199 + ((iy / 1.28 + 60) - 255) * 1.17)  # green sheet drawing to black sheet pixels


def stock_skeleton():
    bx = lambda p: [G(*q) for q in p]
    tube = section([(0, 156), (7, 156), (15.4, 166), (16.6, 176), (16.6, 205), (12, 214), (0, 214)], *sorted((G(62, 0)[0], 405)), 'poly'); bevel(tube, 1.2 * MM, 20)
    for s in SIDES: cut(tube, *[side_slot(s, 16.6, G(x, 0)[0], 205 - 5, 28, 4.4, 4, rim='poly', flare=0.6) for x in (130, 325)])
    cut(tube, *[box(-7, 7, 210 + i * 26, 222 + i * 26, 150, 158, 'black', 0) for i in range(7)])
    frame = prism(bx([(66, 256), (415, 256), (418, 308), (365, 314), (298, 374), (140, 492), (128, 498), (62, 498), (48, 470), (44, 300)]), -10.4, 10.4, 'poly', 1.6,
                  [bx([(150, 290), (262, 306), (284, 330), (180, 412), (142, 434), (122, 428), (114, 410), (112, 330), (126, 318), (140, 312)])])
    bevel(frame, 0.6 * MM, 26)
    put('stock-skel', tube, frame)
    for s in SIDES:
        put('stock-skel', prism(bx([(165, 318), (178, 328), (250, 302), (296, 296), (296, 284), (240, 280), (200, 292)]), *sorted((s * 8, s * 11.4)), 'black', 0.9),
            prism(bx([(290, 290), (418, 290), (418, 312), (366, 316), (300, 372), (286, 340)]), *sorted((s * 9, s * 13)), 'poly', 1.0),
            screw(s, 10.2, *G(115, 302), 4.4, 'slot', 'steel'), screw(s, 10.2, *G(105, 478), 4.4, 'hex', 'steel'), screw(s, 11.2, *G(242, 290), 2.4, 'hex', 'bright'), screw(s, 12.8, *G(404, 298), 2.4, 'plain', 'steel'))
    pad = prism(bx([(26, 198), (36, 187), (66, 187), (68, 256), (72, 480), (62, 498), (52, 490), (28, 262)]), -17, 17, 'black', 3); bevel(pad, 0.6 * MM, 26)
    put('stock-skel', pad, *[box(-12, 12, G(38 + i * 1.6, 0)[0] - 9, G(38 + i * 1.6, 0)[0], 190 + i * 16, 197 + i * 16, 'black', 0.4) for i in range(12)])


def grip_grooves():
    pts = [G(*q) for q in [(612, 342), (722, 342), (724, 392), (719, 410), (703, 413), (695, 421), (698, 440), (694, 456), (676, 462), (670, 472), (673, 492), (668, 506), (652, 511), (646, 520), (651, 545), (657, 568), (642, 579), (538, 540), (540, 522), (566, 465), (597, 412), (614, 385)]]
    pts = [(x + 14, 262 if i < 2 else y - 8) for i, (x, y) in enumerate(pts)]
    g = prism(pts, -15, 15, 'poly', 4.2); bevel(g, 0.7 * MM, 26)
    for i in range(12):
        t = i / 11; a, b = G(590 - 44 * t, 424 + 88 * t); a, b = a + 14, b - 8; cut(g, prism([(a - 9, b - 6), (a + 6, b + .4), (a + 4.6, b + 3.2), (a - 10, b - 3)], -10.5, 10.5, 'black', 0))
    put('grip-groove', g)
    for s in SIDES:
        for x, y in ((676, 428), (654, 482), (640, 536)): put('grip-groove', prism([(G(x + dx, y + dy)[0] + 14, G(x + dx, y + dy)[1] - 8) for dx, dy in ((-34, -9), (-18, -19), (14, -17), (20, 0), (8, 16), (-20, 18), (-35, 7))], *sorted((s * 13.6, s * 15.7)), 'poly', 0.9))


# ---------- magazines ----------
ARC = [(262, 903.5, 0.0), (304, 904, 1.5), (340, 907, 4), (372, 911.5, 6.5), (404, 917, 9.5), (436, 924, 12.5), (468, 932, 15.5), (500, 941.5, 18.5), (524, 950, 20)]


def mag_ring(py, px, a, hw, d, c, dz=0.0):
    ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a)); out = []
    for x, u in chamfer_loop([(-hw, -d / 2), (hw, -d / 2), (hw, d / 2), (-hw, d / 2)], c):
        out.append((x * MM, Y(px) + (u * ca - dz * sa) * MM, Z(py) + (u * sa + dz * ca) * MM))
    return out


def cartridges(name):
    for i, x in enumerate((-3.2, 3.2)):
        z = 257 + i * 9
        ob = join(rings([(874, 5.0), (877, 5.0), (878, 4.4), (879.5, 4.4), (881, 5.2), (929, 5.2), (935, 4.3), (941, 4.2)], 'brass', 10, at=(x, z), ch=(2,)), rings([(941, 4.0), (950, 3.5), (956, 2.4), (960, 0.9)], 'copper', 10, at=(x, z)))
        put(name, turn(ob, Matrix.Translation((0, -Y(903), -Z(262))) @ Matrix.Translation((0, Y(903), Z(262)))))


def mag_steel(name, extra=0):
    arc = list(ARC)
    if extra:
        py, px, a = arc[-1]
        for i in range(extra): py, px, a = py + 29, px + 29 * math.tan(math.radians(a + 1.5)), a + 3; arc.append((py, px, a))
    body = loft([mag_ring(*q, 12.6, 53.5, 2.6) for q in arc], 'mag'); bevel(body, 0.5 * MM, 30)
    put(name, body)
    py, px, a = arc[-1]
    put(name, bevel(loft([mag_ring(py, px, a, 14.6, 58.5, 3, dz) for dz in (1.5, -6.5)], 'mag'), 0.8 * MM, 40))
    put(name, loft([mag_ring(py, px, a, 9, 40, 2, dz) for dz in (-6.0, -7.4)], 'mag'))
    cup = loft([mag_ring(*q, 13.5, 54.6, 2.8) for q in arc[:2]] + [mag_ring(312, 904.5, 2, 13.5, 54.6, 2.8)], 'mag'); put(name, bevel(cup, 0.4 * MM, 40))
    def along(i0, i1, u0, u1, x0, x1, r='mag'):  # a strip that follows the curve
        rs = []
        for q in arc[i0:i1 + 1]:
            ca, sa = math.cos(math.radians(q[2])), math.sin(math.radians(q[2]))
            rs.append([(x * MM, Y(q[1]) + u * ca * MM, Z(q[0]) + u * sa * MM) for x, u in ((x0, u0), (x1, u0 + .8), (x1, u1 - .8), (x0, u1))])
        return loft(rs, r, edge=range(99))
    last = len(arc) - 1
    for s in SIDES:
        put(name, along(2, last, 11, 14.6, s * 12.2, s * 13.8), along(2, last, 17.5, 19.6, s * 12.2, s * 13.4), along(1, last, -24.6, -22, s * 12.2, s * 13.2))
        for i in range(4 + (2 if extra else 0)):  # four pressed bars leaning with the curve
            t = 412 + i * 24; j = max(k for k in range(len(arc)) if arc[k][0] <= t); q0, q1 = arc[j], arc[min(j + 1, last)]; f = (t - q0[0]) / max(1, q1[0] - q0[0]); f = min(f, 1)
            c, an = q0[1] + (q1[1] - q0[1]) * f, math.radians(q0[2] + (q1[2] - q0[2]) * f); bar = []
            for x, k in ((12.4, 1.0), (13.5, 0.82)):
                bar.append([(s * x * MM, Y(c) + (u * math.cos(an) - v * math.sin(an) - 5.5) * MM, Z(t) + (u * math.sin(an) + v * math.cos(an)) * MM) for u, v in ((-13 * k, -1.9 * k), (13 * k, -1.9 * k), (13 * k, 1.9 * k), (-13 * k, 1.9 * k))])
            put(name, loft(bar, 'mag', edge=(0,)))
        put(name, *[screw(s, 13.2, px, 309, 3.4, 'plain', 'steel', 0.7) for px in (887, 929)])
    cartridges(name)


def mag_polymer(name='mag-poly'):
    arc = [(262, 903.5, 0), (304, 904, 1.5), (345, 907, 5), (386, 914, 8), (427, 923, 10.5), (468, 933, 12), (512, 945, 13)]
    body = loft([mag_ring(*q, 11.6, 53, 2.4) for q in arc], 'black'); put(name, bevel(body, 0.4 * MM, 30))
    for a, b, x in ((0, 1, 12.6),): put(name, bevel(loft([mag_ring(*arc[a], x, 54, 2.6), mag_ring(*arc[b], x, 54, 2.6), mag_ring(314, 904.6, 2, x, 54, 2.6)], 'black'), 0.4 * MM, 40))
    def mid(t):
        j = max(k for k in range(len(arc)) if arc[k][0] <= t); q0, q1 = arc[j], arc[min(j + 1, len(arc) - 1)]; f = min(1, (t - q0[0]) / max(1, q1[0] - q0[0])); return (t, q0[1] + (q1[1] - q0[1]) * f, q0[2] + (q1[2] - q0[2]) * f)
    for t in (322, 361, 400, 439, 478): put(name, bevel(loft([mag_ring(*mid(t), 13.4, 55.6, 2.8, dz) for dz in (2.2, -2.2)], 'black'), 0.7 * MM, 40))  # frames of the waffle
    def along(u0, u1, x0, x1):
        rs = []
        for t in (322, 361, 400, 439, 478, 510):
            _, px, a = mid(t); ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a)); rs.append([(x * MM, Y(px) + u * ca * MM, Z(t) + u * sa * MM) for x, u in ((x0, u0), (x1, u0 + .7), (x1, u1 - .7), (x0, u1))])
        return loft(rs, 'black', edge=range(99))
    for s in SIDES: put(name, *[along(u, u + w, s * 11.2, s * 13.1) for u, w in ((-26, 4), (-3, 3.6), (21, 4))])
    put(name, bevel(loft([mag_ring(*mid(452), 13.9, 56.2, 2.9, dz) for dz in (4.2, -4.2)], 'red'), 0.3 * MM, 40))  # the red tape of the concept
    put(name, bevel(loft([mag_ring(*arc[-1], 14.4, 58, 3, dz) for dz in (3, -8)], 'black'), 1.0 * MM, 40))
    cartridges(name)


receiver(); top(); rear_sight(); moving(); grip(); stock(); stock_skeleton(); grip_grooves()
handguard('handguard', 1660); handguard('handguard-short', 1500)
muzzle_group('barrel', 'frontsight', 0); muzzle_group('barrel-short', 'frontsight-short', -160)
mag_steel('mag'); mag_steel('mag-40', 4); mag_polymer()

parts = {}
for n, obs in NODES.items():
    P, R = zip(*[tris(o) for o in obs]); parts[n] = (np.concatenate(P), np.concatenate(R))
BASE = ['receiver', 'gas', 'handguard', 'barrel', 'frontsight', 'grip', 'rearsight']
SEES = {n: [b for b in BASE if b != n] + ['stock'] for n in BASE}
SEES.update({'stock': ['receiver'], 'stock-skel': ['receiver'], 'grip-groove': ['receiver'], 'handguard-short': ['receiver', 'gas', 'barrel-short'], 'barrel-short': ['handguard-short', 'gas'], 'frontsight-short': ['barrel-short'],
             'charge': ['receiver'], 'trigger': ['receiver'], 'selector': ['receiver'], 'catch': ['receiver']})
ao = shade(parts, SEES)
for n, (P, R) in parts.items():
    print(f'{n:18} {len(P):6} triangles  x {P[...,0].min()*1000:7.1f} {P[...,0].max()*1000:7.1f}  z(game) {-P[...,1].max()*1000:7.1f} {-P[...,1].min()*1000:7.1f}  y {P[...,2].min()*1000:7.1f} {P[...,2].max()*1000:7.1f}')
print('factory gun', sum(len(parts[n][0]) for n in BASE + ['stock', 'charge', 'trigger', 'selector', 'catch', 'mag']), 'triangles')
out = next((a for a in sys.argv[1:] if not a.startswith('--')), 'assets/guns/stg44.glb')
write_glb(out, parts, ao, PIV); print(out, os.path.getsize(out) // 1024, 'KB')
