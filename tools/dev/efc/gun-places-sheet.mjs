// The same build in every place it is drawn (U15): at the workbench, on somebody near, small on screen and far, and its picture in the stash. Each gun as it
// leaves the factory and in a full build. Prints how far each place is from the workbench: outline, mean colour, share of patches of another colour.
// EFC_TEST_URL=http://127.0.0.1:8000/index.html node tools/dev/efc/gun-places-sheet.mjs <out dir> [guns] [--builds=ak_holo.ak_rk1,...]
import fs from 'node:fs';
import path from 'node:path';
import { openGame } from './harness.mjs';

const args = process.argv.slice(2), own = args.find((a) => a.startsWith('--builds='))?.slice(9).split(','), [out = '.', only] = args.filter((a) => !a.startsWith('--'));
fs.mkdirSync(out, { recursive: true });
const { browser, page, errors } = await openGame({ w: 640, h: 360, noMap: true });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; efcLazyStart('sheet'); });
  await page.waitForFunction(() => EFC_LAZY.ready && !Object.values(EFC_GLBGUN.state).includes('loading'), null, { timeout: 90000, polling: 200 });
  await page.addScriptTag({ content: fs.readFileSync(new URL('./gun-places.js', import.meta.url), 'utf8') + '\nwindow.PLACES = PLACES;' });
  const guns = only ? only.split(',') : await page.evaluate(() => EFC_LOYA_MOD_GUNS.filter((g) => WEAPONS[g]));
  for (let i = 0; i < guns.length; i += 6) {
    const r = await page.evaluate(async ([guns, own]) => {
      const P = PLACES, rows = []; P.init();
      for (const gun of guns) {
        const item = { id: 'w_' + gun, n: 1 }, slots = {}; for (const d of efcCall('weaponmods:parts')) if (efcCall('weaponmods:fit', item, d.id)) (slots[ATT[d.part.key].slot] ||= []).push(d.id);
        const full = Object.values(slots).map((l) => l[l.length - 1]);
        for (const parts of own ? own.map((b) => b.split('.').map((k) => 'part_' + k)) : [[], full]) rows.push({ gun, it: parts.length ? efcModApply(item, parts, 'stock') : item, parts });
      }
      const cols = 5, W = P.W, H = P.H, sheet = document.createElement('canvas'), x = sheet.getContext('2d'), log = []; sheet.width = W * cols; sheet.height = H * rows.length; x.fillStyle = '#8c9094'; x.fillRect(0, 0, sheet.width, sheet.height);
      for (const [j, { gun, it, parts }] of rows.entries()) {
        const key = efcModDef(it).key, z = P.z(key), L = [P.bench(key), P.world(key, 'hi'), P.world(key, 0), P.world(key, 1)], S = L.map((g) => P.shot(g, z)), row = { key };
        L.forEach((g, i) => { P.shot(g, z, 0x8c9094); x.drawImage(P.cv, i * W, j * H); if (i) row[['', 'near', 'small', 'far'][i]] = P.diff(S[0], S[i]); });
        const id = typeof efcThumbId === 'function' ? efcThumbId(it) : it.id, im = new Image(); im.src = efcThumbRender(id, 'slot'); await im.decode(); x.drawImage(im, 4 * W + 20, j * H + 15);
        x.fillStyle = '#111'; x.font = '15px sans-serif'; x.fillText(gun + ' ' + parts.map((p) => p.slice(5)).join(' '), 6, j * H + 16); log.push(row);
      }
      return { url: sheet.toDataURL('image/jpeg', 0.9), log };
    }, [guns.slice(i, i + 6), own]);
    fs.writeFileSync(path.join(out, 'places-' + String(i / 6 + 1).padStart(2, '0') + '.jpg'), Buffer.from(r.url.split(',')[1], 'base64'));
    for (const l of r.log) console.log(l.key.padEnd(20), ...['near', 'small', 'far'].map((k) => k + ' ' + l[k].shape + ' ' + l[k].a + ' > ' + l[k].b + ' off ' + l[k].off + ' |'));
  }
  if (errors.length) console.log(errors.slice(0, 5).join('\n'));
} finally { await browser.close(); }
