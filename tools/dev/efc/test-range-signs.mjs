// Range signs (card G06): the Tutorial & Firing Range uses English hideout/range labels in the Yantis script instead of Riposte's
// French PORT_SIGNS / portDecalAtlas words, while Yantov Harbour (embruns) and Claudov keep building their own atlases (English harbour words since card G22).
// Headless and muted: node tools/dev/efc/test-range-signs.mjs ; SHOT_DIR=dir writes two range wall screenshots.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';

const shotDir = process.env.SHOT_DIR || '';
const FRENCH = /CRI[ÉE]E|KERV[ÉE]NEC|CAF[ÉE]|GLACE|MAREYAGE|EXP[ÉE]DITIONS|COOP[ÉE]RATIVE|MARITIME|CAPITAINERIE|POISSONNERIE|VENTES|ACHETEUR|INTERDIT|MAR[ÉE]ES|PORTUAIRE|F[ÊE]TE|PARDON|B[ÉE]N[ÉE]DICTION|\bBZH\b/i;

const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, hash: '#range', noMap: true, w: 1280, h: 720, settings: { map: 'claudov', mode: 'raid' } });
page.setDefaultTimeout(90000);
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });

  const check = await page.evaluate(() => {
    const spy = (fn) => {
      const C = CanvasRenderingContext2D.prototype, orig = C.fillText, seen = [];
      C.fillText = function (t, ...a) { seen.push({ text: String(t), font: this.font }); return orig.call(this, t, ...a); };
      try { fn(); } finally { C.fillText = orig; }
      return seen;
    };
    const rangeSeen = spy(() => MAP_DEFS.range.kit());
    const restored = PORT_SIGNS[0][2];
    const harbourSeen = spy(() => MAP_DEFS.embruns.kit());
    const claudovSeen = spy(() => MAP_DEFS.claudov.kit());
    const rangeSignTable = EFC_RANGE_SIGNS.map((r) => r[2]);
    return { rangeSeen, restored, harbourSeen, claudovSeen, rangeSignTable };
  });

  // 1. Range signs table & drawn text contain zero French PORT_SIGNS / decal words
  for (const label of check.rangeSignTable) assert.doesNotMatch(label, FRENCH, 'French word in EFC_RANGE_SIGNS: ' + label);
  for (const d of check.rangeSeen) {
    assert.doesNotMatch(d.text, FRENCH, 'French word drawn in range kit(): ' + d.text);
    if (d.text.trim()) assert.match(d.font, /EFC Yantis/, 'range sign text did not use EFC Yantis font: ' + JSON.stringify(d));
  }
  const rangeTexts = check.rangeSeen.map((d) => d.text);
  for (const want of ['FIRING', 'RANGE', 'ARMOURY', 'NO SMOKING']) {
    assert.ok(rangeTexts.some((t) => t.includes(want)), 'missing expected English range sign word: ' + want);
  }

  // 2. PORT_SIGNS restored intact after range kit()
  assert.match(check.restored, /CRIÉE/, 'PORT_SIGNS[0] was not restored after range kit(): ' + check.restored);

  // 3. Yantov Harbour (embruns) and Claudov keep their own port atlases, in English
  const hTexts = check.harbourSeen.map((d) => d.text);
  assert.ok(hTexts.some((t) => t.includes('HARBOUR CAFE')) && hTexts.some((t) => t.includes('FISH')), 'embruns atlas changed: ' + JSON.stringify(hTexts.slice(0, 12)));
  const cTexts = check.claudovSeen.map((d) => d.text);
  assert.ok(cTexts.some((t) => t.includes('HARBOUR MASTER')) && cTexts.some((t) => t.includes('FISHMONGER')) && !cTexts.some((t) => t.includes('ARMOURY')), 'claudov atlas is not the port one: ' + JSON.stringify(cTexts.slice(0, 12)));
  for (const t of cTexts) assert.doesNotMatch(t.replace('HARBOUR CAFE', ''), FRENCH, 'French word drawn in claudov kit(): ' + t);

  // 4. Optional range wall screenshots
  if (shotDir) {
    fs.mkdirSync(shotDir, { recursive: true });
    await page.evaluate(() => {
      PL.ent.pos.set(-3, gy0(-3, 8), 8); PL.yaw = -Math.PI / 2; PL.pitch = 0.08;
      for (let i = 0; i < 40; i++) { if (typeof efcWallFrame === 'function') efcWallFrame(0.05); }
      if (typeof renderFrame === 'function') renderFrame(0.016);
    });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(shotDir, '2026-12-20_signs-1.png') });
    await page.evaluate(() => {
      PL.ent.pos.set(0, gy0(0, 12), 12); PL.yaw = 0; PL.pitch = 0.06;
      for (let i = 0; i < 40; i++) { if (typeof efcWallFrame === 'function') efcWallFrame(0.05); }
      if (typeof renderFrame === 'function') renderFrame(0.016);
    });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(shotDir, '2026-12-20_signs-2.png') });
  }

  assert.deepEqual(errors, []);
  console.log('test-range-signs ok');
} finally { await browser.close(); }
