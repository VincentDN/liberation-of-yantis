// LoYa loading screens (roadmap S16): one tip list on both pages, no eyebrow, the place's title and line, a tip, and the title's
// font already loaded when the map loading screen shows (no fallback font, then a swap). node tools/dev/efc/test-loya-loading.mjs
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { openGame, REPO } from './harness.mjs';
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const tipsOf = (f) => JSON.parse(readFileSync(path.join(REPO, f), 'utf8').match(/<script id="loyaTips" type="application\/json">(.*?)<\/script>/)[1]);
const shell = tipsOf('shell.html'), island = tipsOf('island.html');
ok(shell.length >= 10 && JSON.stringify(shell) === JSON.stringify(island), `shell.html and island.html share the same ${shell.length} tips`);
for (const f of ['shell.html', 'island.html']) ok(/rel="preload" href="assets\/fonts\/barlow-condensed\/BarlowCondensed-Bold\.woff2"/.test(readFileSync(path.join(REPO, f), 'utf8')), f + ' preloads the title font');

const { browser, page, errors } = await openGame({ settings: { map: 'claudov' }, w: 1280, h: 720, noMap: true });
const boot = await page.evaluate(() => ({ tip: document.getElementById('loadTip').textContent, title: document.querySelector('#loading .ld-title').textContent }));
ok(boot.title === 'Liberation of Yantis' && shell.includes(boot.tip), `start screen: "${boot.title}", tip "${boot.tip}"`);
for (const [map, title, line] of [['claudov', 'Claudov', 'The original map.'], ['range', 'Tutorial & Firing Range', 'Neuralfox']]) {
  const r = await page.evaluate(async ([map]) => {
    if (map === 'range') efcRangeRegister();
    let seen = null;
    const mo = new MutationObserver(() => {
      const ml = document.getElementById('matchload');
      if (!seen && !ml.classList.contains('hidden')) seen = { fontReady: document.fonts.check('700 40px "Barlow Condensed"'), family: getComputedStyle(document.getElementById('mlName')).fontFamily };
    });
    mo.observe(document.getElementById('matchload'), { attributes: true });
    const F = { map, raid: true }; UI.flow = F;
    const done = menuLoading(F);
    await new Promise((r) => setTimeout(r, 300));
    const out = { ...seen, name: document.getElementById('mlName').textContent, desc: document.getElementById('mlDesc').textContent, tip: document.getElementById('mlTip').textContent,
      eyebrow: getComputedStyle(document.getElementById('mlMode')).display, upper: getComputedStyle(document.getElementById('mlName')).textTransform };
    mo.disconnect(); await done.catch(() => null); UI.flow = null; document.getElementById('matchload').classList.add('hidden');
    return out;
  }, [map]);
  ok(r.name === title && r.desc.includes(line), `${map}: title "${r.name}", line "${r.desc}"`);
  ok(shell.includes(r.tip), `${map}: tip "${r.tip}"`);
  ok(r.eyebrow === 'none' && r.upper === 'uppercase' && /Barlow Condensed/.test(r.family), `${map}: no eyebrow, tall capitals in ${r.family}`);
  ok(r.fontReady === true, `${map}: the title font was loaded when the screen showed`);
}
await browser.close();
if (errors.length) { console.error(errors.slice(0, 10).join('\n')); failed++; }
console.log(failed ? `${failed} failed` : 'loading screens ok');
process.exit(failed ? 1 : 0);
