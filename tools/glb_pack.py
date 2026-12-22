"""LoYa W96: the bodies' models packed for the way down (occupiers, wardrobe, militia, townswomen). Nothing is dropped: every face, corner,
colour and bone weight arrives. Two things gzip cannot do by itself are done here, on the copies build.py writes to dist/:
  1. triangles are put in walking order (each next one touches the last) and the vertices numbered as they are first met;
  2. each triangle corner is then written as how far it lies behind the newest vertex so far (0 = the next new one), low bytes and high
     bytes apart. That is mostly zeros and small numbers, a quarter of the weight of the plain list.
Places are rounded to a quarter of a millimetre on a person. The file keeps its size and layout; asset.extras.efcIdx = 1 tells the game to
put the corners back (efcGlbUnpack, 00b-efc-lazy.js). Usage: python3 tools/glb_pack.py file.glb ...   says what it would save."""
import array, gzip, json, struct, sys

from glb_light import lighten

COMPONENT = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}
SIZE = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def _walk(tris, count):
    """The triangles' numbers, each next one sharing a vertex with one just written"""
    at = [[] for _ in range(count)]
    for i in range(len(tris) - 1, -1, -1):  # the earliest at the end, taken first
        for v in tris[i]:
            at[v].append(i)
    done, out, stack, first = bytearray(len(tris)), [], [], 0
    while len(out) < len(tris):
        i = None
        while stack and i is None:
            near = at[stack[-1]]
            while near and done[near[-1]]:
                near.pop()
            if near:
                i = near[-1]
            else:
                stack.pop()
        if i is None:
            while done[first]:
                first += 1
            i = first
        done[i] = 1
        out.append(i)
        stack.extend(tris[i])
    return out


def pack(data):
    """The .glb file `data` (bytes), packed; an AssertionError when it is not built the way this needs"""
    data = lighten(data, coarser=4)
    n = struct.unpack_from("<I", data, 12)[0]
    j, body = json.loads(data[20:20 + n]), bytearray(data[20 + n + 8:])
    acc, views, seen = j["accessors"], j["bufferViews"], set()

    def place(i):
        a, v = acc[i], views[acc[i]["bufferView"]]
        w = COMPONENT[a["componentType"]] * SIZE[a["type"]]
        assert a["bufferView"] not in seen and "sparse" not in a, "every list needs bytes of its own"
        seen.add(a["bufferView"])
        return v.get("byteOffset", 0) + a.get("byteOffset", 0), v.get("byteStride") or w, w, a["count"]

    for m in j["meshes"]:
        for p in m["primitives"]:
            assert p.get("mode", 4) == 4 and not p.get("targets") and acc[p["indices"]]["componentType"] == 5123
            io, _, _, ic = place(p["indices"])
            idx = struct.unpack_from(f"<{ic}H", body, io)
            count = acc[p["attributes"]["POSITION"]]["count"]
            tris = [idx[k:k + 3] for k in range(0, ic, 3)]
            new, old, out, top = [-1] * count, [], array.array("H"), 0
            for i in _walk(tris, count):
                for v in tris[i]:
                    if new[v] < 0:
                        new[v] = len(old)
                        old.append(v)
                    out.append(top - new[v])
                    top = max(top, new[v] + 1)
            old += [v for v in range(count) if new[v] < 0]
            body[io:io + ic] = bytes(x & 255 for x in out)
            body[io + ic:io + 2 * ic] = bytes(x >> 8 for x in out)
            for a in p["attributes"].values():
                o, st, w, c = place(a)
                assert c == count
                src = bytes(body[o:o + (c - 1) * st + w])
                for k, v in enumerate(old):
                    body[o + k * st:o + k * st + w] = src[v * st:v * st + w]
    j["asset"].setdefault("extras", {})["efcIdx"] = 1
    head = json.dumps(j, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    return struct.pack("<4sIII4s", b"glTF", 2, 28 + len(head) + len(body), len(head), b"JSON") + head + struct.pack("<I4s", len(body), b"BIN\0") + bytes(body)


if __name__ == "__main__":
    for f in sys.argv[1:]:
        a = open(f, "rb").read()
        print(f"{f}: gzip {len(gzip.compress(a)) / 1e6:.2f} -> {len(gzip.compress(pack(a))) / 1e6:.2f} MB")
