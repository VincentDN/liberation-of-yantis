"""LoYa W96: the pictures inside a .glb as WebP (quality 95) in place of PNG: about a seventh of the size, no difference on screen. Rewrites the
file in assets/ (the PNG version stays in git history). Every browser the game runs in reads them. Needs Pillow; run by hand, not by build.py.
Usage: python3 tools/glb_webp.py assets/characters/loya-rebel-head.glb ..."""
import io, json, struct, sys

from PIL import Image

for f in sys.argv[1:]:
    data = open(f, "rb").read()
    n = struct.unpack_from("<I", data, 12)[0]
    j, body = json.loads(data[20:20 + n]), data[28 + n:]
    views = [body[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]] for v in j["bufferViews"]]
    for im in j.get("images", []):
        if im.get("mimeType") != "image/png":
            continue
        out = io.BytesIO()
        Image.open(io.BytesIO(views[im["bufferView"]])).save(out, "webp", quality=95, method=6)
        views[im["bufferView"]], im["mimeType"] = out.getvalue(), "image/webp"
    packed = b""
    for v, b in zip(j["bufferViews"], views):
        packed += b"\0" * (-len(packed) % 4)
        v["byteOffset"], v["byteLength"] = len(packed), len(b)
        packed += b
    packed += b"\0" * (-len(packed) % 4)
    j["buffers"][0]["byteLength"] = len(packed)
    head = json.dumps(j, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    new = struct.pack("<4sII", b"glTF", 2, 28 + len(head) + len(packed)) + struct.pack("<I4s", len(head), b"JSON") + head + struct.pack("<I4s", len(packed), b"BIN\0") + packed
    with open(f, "wb") as o:
        o.write(new)
    print(f"{f}: {len(data)} -> {len(new)} bytes")
