/* A picture of its own for every gun part (U18): all parts drawn as in the stash; no two the same unless the game gives both the same model (the 75-round drums), none the plain stand-in, each fills its square.
   Run after python3 build.py: node tools/dev/efc/test-loya-part-thumbs.mjs [sheet.png: a contact sheet of them all] */
import { openGame } from './harness.mjs';
const { browser, page, errors } = await openGame({ w: 1600, h: 1400, noMap: true });
let bad = 0;
try {
  await page.waitForFunction(() => EFC_LOYA_AK.state === 'ready' && EFC_PKM.parts && EFC_STG44.parts && EFC_SAK.parts && EFC_RPKC_GLB.parts && !Object.values(EFC_GLBGUN.state).includes('loading'), null, { timeout: 60000 });
  const r = await page.evaluate(async () => {
    const L = [], pend = [], cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d', { willReadFrequently: true });
    for (const p of efcCall('weaponmods:parts')) {
      const t0 = performance.now(), mod = efcThumbPartModel(p), own = !!mod; let tris = 0; if (mod) mod.traverse((m) => { if (m.isMesh) tris += (m.geometry.index || m.geometry.attributes.position).count / 3; }); delete EFC_TH.url[p.id + '|row']; const url = efcThumbRender(p.id, 'row'), ms = performance.now() - t0;
      const im = new Image(); im.src = url; await im.decode(); x.clearRect(0, 0, 32, 32); x.drawImage(im, 0, 0, 32, 32); const d = x.getImageData(0, 0, 32, 32).data; let n = 0, lum = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 30) { n++; lum += d[i - 3] + d[i - 2] + d[i - 1]; }
      L.push({ id: p.id, name: p.name, gun: EFC_TH_PART.from[p.id], own, tris, url, ms, fill: n / 1024, lum: n ? lum / n / 3 : 0, px: Array.from(d) });
    }
    const same = []; for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) { let s = 0; for (let k = 0; k < 4096; k++) s += Math.abs(L[i].px[k] - L[j].px[k]); s /= 4096; if (s < 0.5 && L[i].tris !== L[j].tris) same.push([L[i].id, L[i].name, L[j].id, L[j].name, +s.toFixed(2)]); }
    document.body.innerHTML = '<div style="position:fixed;inset:0;background:#14170f;color:#eee;font:11px sans-serif;display:grid;grid-template-columns:repeat(13,1fr);gap:4px;z-index:99;overflow:hidden">' + L.map((l) => `<div><img src="${l.url}" style="width:100px;height:100px;display:block">${l.name}</div>`).join('') + '</div>';
    return { same, L: L.map(({ px, url, ...l }) => l) };
  });
  for (const l of r.L) if (!l.own || l.fill < 0.045 || l.lum < 30) { bad++; console.log('FAIL', JSON.stringify(l)); }
  for (const s of r.same) { bad++; console.log('FAIL same picture', s.join(' | ')); }
  if (errors.length) { bad++; console.log('FAIL', errors.slice(0, 2)); }
  console.log(`${r.L.length} parts, slowest picture ${Math.round(Math.max(...r.L.map((l) => l.ms)))} ms (${r.L.reduce((a, b) => (b.ms > a.ms ? b : a)).id})`);
  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
  console.log(bad ? `part pictures: ${bad} fault(s)` : 'part pictures ok');
} finally { await browser.close(); }
process.exit(bad ? 1 : 0);
