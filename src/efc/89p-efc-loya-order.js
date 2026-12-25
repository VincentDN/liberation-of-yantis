/* LoYa: the same drawing in a better order, for the processor and the graphics driver. EFC_ORDER.off = true: the old way (for comparing).
   - Shadow maps: men and things came mixed, and each kind needs another program (89 changes of program a picture in the Suburbs with men about, now 61).
     Bodies now go first, then the rest by kind. A shadow map keeps the nearest thing whatever the order, so it is the same map.
   - Grass and plants that men push aside: dozens of small pieces of that texture were sent to the graphics card at every picture. At Low and
     Medium they go every other picture, all at once. High sends them as before. While the raid eases off (89n) the grass itself only moves every other
     picture: it is sent then, and every other time of those from the second step on. */
const EFC_ORDER = { off: false, kinds: new Map(), n: 0 };
const efcOrderShadow0 = efcSceneShadow;
efcSceneShadow = function (far, put) { // eslint-disable-line no-func-assign
  const bag = efcOrderShadow0(far, put), list = bag.children, K = EFC_ORDER.kinds; if (EFC_ORDER.off || list.length < 3) return bag;
  for (const l of K.values()) l.length = 0;
  for (const m of list) { // (a depth material of its own; else the common one, whose program changes with the bones and copies)
    const d = m.customDepthMaterial, M = m.material, k = (d ? d.id : M && M.side ? -M.side : 0) * 4 + (m.isSkinnedMesh ? 1 : m.isInstancedMesh ? 2 : 0); let l = K.get(k);
    if (!l) K.set(k, (l = [])); l.push(m);
  }
  let n = 0; for (const body of [true, false]) for (const [k, l] of K) { if (!l.length) K.delete(k); else if (!!l[0].isSkinnedMesh === body) for (const m of l) list[n++] = m; }
  return bag;
};
const efcOrderBend0 = bendFlush;
bendFlush = function () { // eslint-disable-line no-func-assign
  const every = EFC_ORDER.off || RQ.tier === 'high' ? 1 : EFC_EASE.now.bend > 1 && EFC_EASE.step < 2 ? 1 : 2;
  if (++EFC_ORDER.n % every) return; // (the pieces that changed stay on the list)
  efcOrderBend0();
};
