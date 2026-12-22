"""LoYa W96: the same model, lighter to download. Kept as it is: the format, every vertex, face, bone, colour and picture, so nothing that
reads the file changes. What changes: 32-bit floats carry far more digits than anybody sees, and those digits are noise that gzip (GitHub
Pages packs .glb files) cannot shrink. They are rounded to a step that is a power of two, so their last bytes are zero:
  positions, morphs: 1/32768 of the model's longest side (a person: 0.06 mm steps); normals, tangents: 1/1024; texture coordinates:
  1/16384 (a quarter of a texel at 4096); bone turns 1/32768, moves and scales 1/65536.
Vertices that shared a place still share it. The sources in assets/ stay exact: build.py runs this on the copies in dist/.
Usage: python3 tools/glb_light.py file.glb ...   says what it would save."""
import gzip, json, math, struct, sys

SIZE = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def _roles(j):
    out = {}
    for m in j.get("meshes", []):
        for p in m["primitives"]:
            for group in [p["attributes"], *p.get("targets", [])]:
                for k, a in group.items():
                    out.setdefault(a, set()).add(k.split("_")[0])
    for an in j.get("animations", []):
        for c in an["channels"]:
            out.setdefault(an["samplers"][c["sampler"]]["output"], set()).add("anim:" + c["target"]["path"])
    return out


def lighten(data, coarser=1):
    """The .glb file `data` (bytes) with its floats rounded; the same bytes back when there is nothing to round."""
    if data[:4] != b"glTF" or struct.unpack_from("<I", data, 4)[0] != 2:
        return data
    n = struct.unpack_from("<I", data, 12)[0]
    j = json.loads(data[20:20 + n])
    if 20 + n + 8 > len(data):
        return data
    base, out = 20 + n + 8, bytearray(data)
    acc, views, roles = j.get("accessors", []), j.get("bufferViews", []), _roles(j)
    sides = [b - a for i, r in roles.items() if r == {"POSITION"} and acc[i]["componentType"] == 5126 and "min" in acc[i] for a, b in zip(acc[i]["min"], acc[i]["max"])]
    if not sides or max(sides) <= 0:
        return data
    place = 2.0 ** (15 - math.ceil(math.log2(max(sides)))) / coarser
    steps = {"POSITION": place, "NORMAL": 1024.0, "TANGENT": 1024.0, "TEXCOORD": 16384.0, "anim:rotation": 32768.0, "anim:translation": 65536.0, "anim:scale": 65536.0}
    for i, r in roles.items():
        a = acc[i]
        if a["componentType"] != 5126 or len(r) != 1 or next(iter(r)) not in steps or "bufferView" not in a or "sparse" in a:
            continue
        k, v, w = steps[next(iter(r))], views[a["bufferView"]], SIZE[a["type"]]
        at, stride = base + v.get("byteOffset", 0) + a.get("byteOffset", 0), v.get("byteStride") or 4 * w
        for e in range(a["count"]):
            o = at + e * stride
            struct.pack_into(f"<{w}f", out, o, *(round(x * k) / k + 0.0 for x in struct.unpack_from(f"<{w}f", out, o)))
    return bytes(out)


if __name__ == "__main__":
    for f in sys.argv[1:]:
        a = open(f, "rb").read()
        b = lighten(a)
        assert len(a) == len(b)
        print(f"{f}: gzip {len(gzip.compress(a)) / 1e6:.2f} -> {len(gzip.compress(b)) / 1e6:.2f} MB")
