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
    // the easy start of a campaign (op.early): in for its raids, out again for the next one, never in a Quick raid or over the developer's choice
    EFC.loya.test = true; EFC_LOYA_RAID.test = true;
    const go = (x) => { const op = { id: 'e', op: 'checkpoint', map: 'roadblock', seed: 7, rebel: { id: 'player', name: 'Ana', perks: {} }, allies: [{ id: 'mila', name: 'Mila', class: 'marksman', level: 1 }], ...x }; efcCall('loya:start', { op, rebel: op.rebel }); return now(); };
    o.early = [go({ early: 0 }), go({ early: 1 }), go({ early: 2 })]; o.after = go({ early: null }); o.quick = go({ early: 0, quick: true });
    Settings.efcOdds = 'harder'; row[4](); o.dev = go({ early: 0 }); Settings.efcOdds = 'ship'; row[4]();
    return o;
  });
  ok(r.set === 'ship' && r.start === '[0.8,4,[0,2,3,5,6],[0,0,1,1,2]]', 'the game ships with its own numbers', r.start);
  ok(r.cls === 'dev', 'the row is for developers only');
  ok(r.easier.startsWith('[0.65,6,') && r.key_easier === 'easier', 'easier', r.easier);
  ok(r.harder.startsWith('[0.95,3,') && r.key_harder === 'harder', 'harder', r.harder);
  ok(r.early[0] === '[0.5,8,[0,0,1,2,2],[0,0,0,0,0]]' && r.early[1] === '[0.65,6,[0,1,2,3,4],[0,0,0,0,0]]' && r.early[2] === r.early[1], 'the first three raids are easier', r.early);
  ok(r.after === r.start && r.quick === r.start && r.dev === r.harder, 'and only those');
  ok(r.ship === r.start && r.key_ship === null, 'and back to the shipped numbers');
} finally { await browser.close(); }
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
