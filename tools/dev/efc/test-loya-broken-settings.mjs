// LoYa: a broken value in the saved settings never stops the game from starting (24 Dec 2026). A NaN is saved as null, and one null where a slider's
// number belongs stopped every start from then on. Every setting at once gets a value of the wrong kind; the menu must open, the settings screen
// must draw, and after a null (the damage that really happens) every number is a number again. Values that only changed their form ("2" for 2) are the player's own and stay.
import assert from 'node:assert/strict';
import { launchEfcBrowser, openGame } from './harness.mjs';

const browser = await launchEfcBrowser(['--mute-audio']);
const start = (saved) => openGame({ browser, noMap: true, init: `if (!window.opener) localStorage.setItem('dc_settings', ${JSON.stringify(JSON.stringify(saved))});` });
const kinds = (page) => page.evaluate(() => { uiOpen('options', ['main']); return Object.fromEntries(Object.entries(Settings).map(([k, v]) => [k, v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v === 'number' && !Number.isFinite(v) ? 'NaN' : typeof v])); });
try {
  const a = await start({ sv: 10 }), want = await kinds(a.page);
  assert.deepEqual(a.errors, []); await a.page.close();
  const number = Object.keys(want).filter((k) => want[k] === 'number');
  assert.ok(number.length > 20, 'the settings are read');
  for (const bad of [null, 'x', {}, []]) {
    const { page, errors } = await start(Object.fromEntries(Object.keys(want).map((k) => [k, bad]))), got = await kinds(page);
    assert.deepEqual(errors, [], 'no error with ' + JSON.stringify(bad));
    if (bad === null) for (const k of number) assert.equal(got[k], 'number', `${k} saved as ${JSON.stringify(bad)}`);
    await page.close();
  }
  const { page, errors } = await start({ sv: 10, sens: 1.7, fpsMax: 60, difficulty: '1', volume: null, efcAi_mem: null, invertY: true });
  const kept = await page.evaluate(() => [Settings.sens, Settings.fpsMax, Settings.difficulty, Settings.volume, Settings.efcAi_mem > 0, Settings.invertY]);
  assert.deepEqual(errors, []); assert.deepEqual(kept, [1.7, '60', 1, 0.8, true, true], 'good values stay');
  console.log('BROKEN SETTINGS OK: ' + Object.keys(want).length + ' settings, four kinds of damage, the game starts');
} finally { await browser.close(); }
