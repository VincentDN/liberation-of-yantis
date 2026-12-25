/* LoYa: the raid's surface photos, sky and light come down while the player picks his kit. They are 2 to 8 MB of files, and were only asked for once Ready up
   was pressed: on a first visit the loading stood still for them. The operator screen knows the map, so they are fetched there, at the browser's lowest
   priority, one second after the screen opens. Nothing is decoded or drawn: the loading finds the files on the disk
   (sw.js, or the browser's own cache). Players who asked their browser to save data are left alone. EFC_AHEAD.off = true: the old way. */
const EFC_AHEAD = { off: false, wait: 1000, asked: new Set(), timer: 0 };
/* The files a map's loading will ask for (09a-loading.js, 02z-load.js, 01-core.js) */
function efcAheadKeys(def) {
  const P = def.skyPhoto, lo = P && 'sky_' + P.key + '_lo', A = def.atmo;
  return [A && A.hdri && !ENV_CACHE.has(A.hdri) ? 'hdri_' + A.hdri : '', P ? (RQ.q.lean && TEX_PACKS[lo] ? lo : 'sky_' + P.key) : '', 'fx_usure', 'mecha', 'mechadark', ...(def.textures || [])].filter((k) => TEX_PACKS[k]);
}
function efcAheadFetch() {
  const A = EFC_AHEAD, op = EFC_LOYA_OP.op, c = navigator.connection; if (A.off || UI.screen !== 'loyaop' || !op || !op.map || location.protocol === 'file:' || (c && c.saveData)) return;
  const def = MAP_DEFS[op.map]; if (!def || (MAPL.id === op.map && MAPL.state === 'ready')) return;
  for (const k of efcAheadKeys(def)) {
    if (A.asked.has(k)) continue; A.asked.add(k);
    const l = document.createElement('link'); l.rel = 'prefetch'; l.as = 'script'; l.href = TEX_PACKS[k]; document.head.appendChild(l);
  }
}
const efcAheadSoon = () => { clearTimeout(EFC_AHEAD.timer); EFC_AHEAD.timer = setTimeout(efcAheadFetch, EFC_AHEAD.wait); };
efcOn('ui:screen', (name) => { if (name === 'loyaop') efcAheadSoon(); });
efcOn('loya:op', efcAheadSoon);
