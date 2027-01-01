// The easier and harder raid numbers (99zzc, U41): off as the game ships, the developer row puts them in and takes them out again, and they last a reload.
import { openGame, launchEfcBrowser } from './harness.mjs';
const browser = await launchEfcBrowser(); let bad = 0;
const ok = (c, m, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + m, x); if (!c) bad++; };
try {
  const { page } = await openGame(browser);
  const r = await page.evaluate(() => {
    const now = () => JSON.stringify([EFC.cfg.aiDmg, EFC.cfg.execWindow, EFC_ALLY.foes, EFC_ALLY.esc]);
    const row = OPT_TABS.flatMap((t) => t[1] || []).find((x) => x[1] === 'efcOdds'), o = { start: now(), cls: row && row[5], set: Settings.efcOdds };
    for (const k of ['easier', 'harder', 'ship']) { Settings.efcOdds = k; row[4](); o[k] = now(); o['key_' + k] = localStorage.getItem('loya-odds'); }
    return o;
  });
  ok(r.set === 'ship' && r.start === '[0.8,4,[0,2,3,5,6],[0,0,1,1,2]]', 'the game ships with its own numbers', r.start);
  ok(r.cls === 'dev', 'the row is for developers only');
  ok(r.easier.startsWith('[0.65,6,') && r.key_easier === 'easier', 'easier', r.easier);
  ok(r.harder.startsWith('[0.95,3,') && r.key_harder === 'harder', 'harder', r.harder);
  ok(r.ship === r.start && r.key_ship === null, 'and back to the shipped numbers');
} finally { await browser.close(); }
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
