/* The engine's own gun and outfit pictures (89r) are not drawn at the title, on the operator screen or in a raid, and still are once a screen that
   shows them opens.  node tools/dev/efc/test-loya-old-thumbs.mjs */
import { openGame } from './harness.mjs';
const { browser, page, errors } = await openGame({ w: 960, h: 540, settings: { map: 'claudov' } });
const r = await page.evaluate(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), n = () => Object.keys(VTHUMB.img).length, out = {}; await wait(2500); out.title = [n(), VTHUMB.queue.length, EFC_OLDTHUMB.asked];
  EFC.loya.test = true; EFC_LOYA_RAID.test = true; const op = { id: 'o', op: 'depot', seed: 5, region: 'kastro', map: 'claudov', rebel: { id: 'player', name: 'Ana', level: 1, perks: {} }, allies: [] }; EFC.loya.op = op; efcEmit('loya:op', op);
  for (let i = 0; i < 100 && UI.screen !== 'loyaop'; i++) await wait(100); await wait(1500); out.operator = [UI.screen, n()];
  uiOpen('classes', ['main']); for (let i = 0; i < 100 && n() < 4; i++) await wait(100); out.classes = n(); await wait(300);
  out.shown = [...document.querySelectorAll('#scr-classes img[data-thumb]')].every((i) => i.src.startsWith('data:image/webp')); return out;
});
await browser.close(); console.log(JSON.stringify(r), errors.slice(0, 2));
const ok = r.title[0] === 0 && r.title[1] === 0 && r.title[2] && r.operator[0] === 'loyaop' && r.operator[1] === 0 && r.classes >= 4 && r.shown && !errors.length;
console.log(ok ? 'ok' : 'FAILED'); process.exit(ok ? 0 : 1);
