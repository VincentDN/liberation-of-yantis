// LoYa: the moving scenes outside a raid get less sharp, not slower, on a weak graphics card (89u-efc-loya-sharp.js, island/map/sharpness.js).
// Pretend cards: the time of a picture follows from the scale. Both copies of the rule must decide the same; then the real workbench follows it.
import assert from 'node:assert/strict';
import { launchEfcBrowser, openGame } from './harness.mjs';
import { createSharpness } from '../../../island/map/sharpness.js';

const CARDS = { // ms a picture at scale k
  strong: () => 16.7, weak: (k) => Math.max(16.7, 24 * k * k), 'very weak': (k) => Math.max(16.7, 90 * k * k),
  'slow processor': () => 30, 'both slow': (k) => Math.max(22, 40 * k * k), '50 Hz screen': () => 20, 'strong, with stalls while loading': (k, i) => (i % 40 < 3 ? 400 : 16.7), '144 Hz': () => 6.9,
};
const WANT = { strong: 1, weak: 0.8, 'very weak': 0.5, 'slow processor': 1, '50 Hz screen': 1, 'strong, with stalls while loading': 1, '144 Hz': 1 };
const { browser, page, errors } = await openGame({ browser: await launchEfcBrowser(['--mute-audio']), noMap: true, w: 640, h: 360, settings: { dynres: true } });
try {
  for (const [name, card] of Object.entries(CARDS)) {
    const next = createSharpness(); let k = 1; for (let i = 0; i < 900; i++) k = next(card(k, i));
    const game = await page.evaluate(([src]) => { EFC_SHARP.test = true; const card = eval(src), next = efcSharp(); let k = 1, t = 1000; next(t); for (let i = 0; i < 900; i++) k = next((t += card(k, i))); return k; }, [String(card)]);
    assert.ok(Math.abs(game - k) < 1e-9, `${name}: the island says ${k}, the game ${game}`);
    if (name in WANT) assert.equal(+k.toFixed(3), WANT[name], name); else assert.ok(k > 0.6 && k < 0.85, `${name}: ${k}`); // it stops where less sharpness no longer helps
  }
  assert.equal(await page.evaluate(() => { Settings.dynres = false; const next = efcSharp(); let k = 1, t = 1000; for (let i = 0; i < 300; i++) k = next((t += 60)); Settings.dynres = true; return k; }), 1, 'the player\'s switch');
  // the real 3D workbench: this software renderer is a very weak card
  const r = await page.evaluate(async () => {
    const st = efcStash(); st.loadout.slots.primary = efcItemNorm({ id: 'w_ak47', n: 1 }); efcStashSave(); uiOpen('hideout', ['main']); EFC_SHARP.pictures = 6; efcCall('weaponmods:open', 'primary');
    const t0 = performance.now(); while ((EFC_B3.scale ?? 1) === 1 && performance.now() - t0 < 60000) await new Promise((ok) => setTimeout(ok, 200));
    const c = EFC_B3.r.domElement, out = { scale: EFC_B3.scale, w: c.width, box: c.clientWidth, dpr: Math.min(devicePixelRatio, 2) }; EFC_BENCH.dialog.close(); return out;
  });
  assert.ok(r.scale < 1, 'the workbench gives up sharpness'); assert.ok(Math.abs(r.w - r.box * r.dpr * r.scale) <= 1, 'its picture follows: ' + JSON.stringify(r)); assert.ok(r.box > 200, 'and still fills its place');
  assert.deepEqual(errors, []);
  console.log('SHARPNESS OK: ' + Object.keys(CARDS).length + ' pretend cards, island and game agree, the workbench at ' + r.scale.toFixed(2));
} finally { await browser.close(); }
