/* LoYa: the green seahorse on the flags of a place that is yours, in a raid: a town, an outpost or your camp while you defend it, and the
   home you walk through (Vincent, 22 Dec 2026: green Yantis seahorse flags everywhere once it is free). The picture is the island's own flag
   (island/assets/textures/yantis-flag.png, tools/dev/island/bake-flag.mjs), so both pages fly the same one. It is drawn once per map on one
   canvas: the flag at the top left, a tall wall banner on the right. Until the picture has loaded, or in a build without the island page,
   the cloth is plain green. Used by efcLcFlag (94d), the square's flag (98d) and the camp's banners (98f). */
const EFC_SHF = { url: 'island/assets/textures/yantis-flag.png', green: '#0e4f47', im: null, flag: [416, 256], banner: [240, 512] };
function efcShfDraw(w, h, paint) {
  const S = EFC_SHF, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = S.green; g.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.flipY = false;
  if (!S.im) { S.im = new Image(); S.im.src = S.url; }
  const put = () => { paint(g, S.im); t.needsUpdate = true; };
  if (S.im.complete && S.im.naturalWidth) put(); else S.im.addEventListener('load', put, { once: true });
  return t;
}
/* The map's cloth material, made the first time a flag of ours is hung on it and freed with the map (freeMaterials, 02c) */
function efcShfMat() {
  if (!MAT.efcSeahorse) {
    const [w, h] = EFC_SHF.flag, [bw, bh] = EFC_SHF.banner;
    TEX.efcSeahorse = { normal: null, map: efcShfDraw(w + bw, bh, (g, im) => { g.drawImage(im, 0, 0, w, h); g.drawImage(im, 113, 0, 190, h, w + 4, 80, bw - 8, ((bw - 8) * h) / 190); }) };
    MAT.efcSeahorse = worldMat({ tex: 'efcSeahorse', rough: 0.9, env: 0.3, macro: 0.1, scale: 1, noNormal: true, side: THREE.DoubleSide });
  }
  return 'efcSeahorse';
}
/* A flag on a pole: the cloth just declared (clothPiece, its uv in metres: L long, H high) shows the whole flag */
function efcShfFlagUv(L, H) {
  const f = FABRICS[FABRICS.length - 1], [w, h] = EFC_SHF.flag, [bw, bh] = EFC_SHF.banner;
  f.uv = f.uv.map(([u, v]) => [(u / L) * (w / (w + bw)), (1 - v / H) * (h / bh)]);
}
/* A banner's front, w wide and h long, hanging from y = 0 at depth z in the maker's own axes */
function efcShfBanner(M, w, h, z) {
  const k = efcShfMat(), B = M.buf(k, 0, -h / 2, z), u0 = EFC_SHF.flag[0] / (EFC_SHF.flag[0] + EFC_SHF.banner[0]), at = (x, y, u, v) => M.v(B, x, y, z, 0, 0, 1, u, v);
  M.save().color([1, 1, 1]); M.quadI(B, at(-w / 2, -h, u0, 1), at(w / 2, -h, 1, 1), at(w / 2, 0, 1, 0), at(-w / 2, 0, u0, 0)); M.restore();
}
