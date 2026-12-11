// LoYa difficulty (A3, A4): presets Easy..Skynet and the custom AI sliders in Settings drive botDiff(); elites play one step above.
// node tools/dev/efc/test-loya-difficulty.mjs [shot.png]  (needs dist/: python3 build.py)
import { openGame } from './harness.mjs';
const shot = process.argv[2];
const { browser, page, errors } = await openGame({ w: 1280, h: 720 });
const fail = [];
const ok = (c, m) => { if (!c) fail.push(m); };
const r = await page.evaluate(() => {
  const out = {};
  out.names = DIFF.map((d) => d.name);
  out.start = Settings.efcAiPreset;
  const solo = { efcElite: false }, elite = { efcElite: true };
  const pick = (v) => { Settings.efcAiPreset = v; efcAiPresetPick(); };
  pick('0'); out.easy = botDiff(solo).react[0];
  pick('3'); out.sky = botDiff(solo).err; out.skyElite = botDiff(elite).name;
  pick('2'); out.dad = botDiff(solo).name;
  out.dadEliteRaid = efcRaidMode() ? botDiff(elite).name : 'n/a (not raid)';
  // custom: halve damage, one aimer
  Settings.efcAi_dmg = 0.5; Settings.efcAi_tokens = 1; efcAiSliderMoved();
  const c = botDiff(solo); out.custom = { name: c.name, dmg: c.dmg, tokens: c.tokens, flinch: c.flinch, react: c.react };
  out.preset = Settings.efcAiPreset;
  out.customEliteDmg = (() => { const sv = efcRaidMode; return EFC_AI.elite.dmg; })();
  efcAiReset(); out.reset = { preset: Settings.efcAiPreset, dmg: botDiff(solo).dmg };
  out.saved = JSON.parse(localStorage.getItem('dc_settings')).efcAiPreset;
  return out;
});
console.log(JSON.stringify(r));
ok(r.names.join() === 'Easy,Casual,Gamer Dad,Skynet', 'names ' + r.names);
ok(r.start === '1', 'preset from Settings.difficulty');
ok(r.easy === 0.45, 'easy react');
ok(r.sky === 0.035 && r.skyElite === 'Skynet', 'skynet row');
ok(r.dad === 'Gamer Dad', 'gamer dad');
ok(r.custom.name === 'Custom' && r.custom.dmg === 0.5 && r.custom.tokens === 1 && r.custom.flinch === 0.7, 'custom row');
ok(Math.abs(r.custom.react[1] / r.custom.react[0] - 0.3 / 0.16) < 1e-9, 'react pair keeps its spread');
ok(Math.abs(r.customEliteDmg - 0.65) < 1e-9, 'custom elite one step up (dmg 0.5 + 0.15)');
ok(r.preset === 'custom' && r.reset.preset === '2' && r.reset.dmg === 1, 'reset to preset');
ok(r.saved === '2', 'saved');
// the Settings screen shows the group
await page.evaluate(() => uiGo('options'));
await page.waitForTimeout(400);
const ui = await page.evaluate(() => {
  const root = document.getElementById('optMenu');
  return { head: [...root.querySelectorAll('h4.og')].map((h) => h.textContent)[0], sliders: root.querySelectorAll('input[type=range]').length, seg: [...root.querySelectorAll('.seg')][0]?.textContent };
});
console.log(JSON.stringify(ui));
ok(ui.head === 'Enemy AI', 'group heading first');
ok(/Easy.*Casual.*Gamer Dad.*Skynet.*Custom/.test(ui.seg || ''), 'preset picker');
if (shot) await page.screenshot({ path: shot });
ok(!errors.length, 'errors: ' + errors.join('\n'));
await browser.close();
if (fail.length) { console.error('FAIL\n' + fail.join('\n')); process.exit(1); }
console.log('loya difficulty ok');
