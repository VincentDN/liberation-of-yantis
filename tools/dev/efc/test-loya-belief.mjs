// LoYa Yantis belief hooks on the game page (Card G28):
// Checked test-music.mjs, test-loya-radio-chatter.mjs, and test-loya-operator.mjs first; none cover these hooks.
// Hook 12 (remember line on execution white screen) is covered by G07 (test-loya-exec-horror.mjs) and skipped here.
// Checks:
// (a) hook 2: dying in a raid starts the lament Lai-lo Yantis (EFC_MUSIC.deathAnthem = 'radio-lailo-a', not anthem A),
//     fading in on death and fading out / stopping on leave,
// (b) hook 4: all 46 lines of docs/audio/c52/plan.json match EFC_RADIO_EXCHANGES 1-to-1 (including the 6 Yantis hook-4 lines)
//     and decode cleanly to English through the radio UI while holding Digit1,
// (c) hook 8: Edit rebel shows each militia cosmetic's exact origin line in #efcLoOrigin (and empty outside Edit rebel),
// (d) no page errors.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, simRun, launchEfcBrowser, REPO } from './harness.mjs';

const normApos = (s) => String(s || '').replace(/\u2019/g, "'");
const plan = JSON.parse(fs.readFileSync(path.join(REPO, 'docs/audio/c52/plan.json'), 'utf8'));
const HOOK4_KEYS = [
  ['s1b', 3],
  ['s3d', 1],
  ['s4c', 1],
  ['hold_a', 2],
  ['hold_b', 1],
  ['hold_b', 2],
];

const browser = await launchEfcBrowser(['--mute-audio', '--autoplay-policy=no-user-gesture-required']);
const { page, errors } = await openGame({ browser, w: 480, h: 270, settings: { map: 'claudov', mode: 'raid' } });
try {
  // (a) Hook 2: death lament Lai-lo Yantis fades in on death and out on leave.
  await page.evaluate(() => {
    window.__origRaf = window.requestAnimationFrame;
    window.requestAnimationFrame = () => 0;
    GPUX.halt = true;
    Settings.music = 0.6;
    Settings.volume = 1;
    initAudio();
    EFCM.calls.length = 0;
  });
  await startSolo(page);
  await simRun(page, 2, 'PL.ent.health = 100;');
  const anthemCfg = await page.evaluate(() => EFC_MUSIC.deathAnthem);
  assert.equal(anthemCfg, 'radio-lailo-a', 'deathAnthem is the lament Lai-lo Yantis, not radio-yantis-a');

  await page.evaluate(() => {
    const b = entities.find((e) => !e.isPlayer && e.alive);
    applyDamage(PL.ent, 500, b, 'test', false);
    applyDamage(PL.ent, 500, b, 'test', false);
  });
  await page.waitForFunction(() => EFCM.anthem && EFCM.anthem.vol > 0.01, null, { timeout: 15000, polling: 100 });
  const diedAnthem = await page.evaluate(() => {
    window.__diedAnthem = EFCM.anthem;
    return {
      id: EFCM.anthemId,
      url: EFCM.anthem.url,
      playing: EFCM.anthem.playing,
      vol: EFCM.anthem.vol,
      logged: EFCM.calls.some((c) => c.what === 'anthem' && c.id === 'radio-lailo-a'),
    };
  });
  assert.equal(diedAnthem.id, 'radio-lailo-a', 'lament track started on death');
  assert.match(diedAnthem.url, /radio-lailo-a\.[0-9a-f]+\.ogg$/, 'lament URL points to radio-lailo-a');
  assert.equal(diedAnthem.playing, true, 'lament audio element playing');
  assert.ok(diedAnthem.vol > 0.01, `lament faded in (${diedAnthem.vol})`);
  assert.equal(diedAnthem.logged, true, 'anthem start logged');

  const stopStart = await page.evaluate(() => {
    efcCall('raid:leave');
    return {
      anthemCleared: EFCM.anthem === null,
      stopLogged: EFCM.calls.some((c) => c.what === 'anthemStop' && c.id === 'radio-lailo-a'),
    };
  });
  assert.equal(stopStart.anthemCleared, true, 'EFCM.anthem cleared on leave');
  assert.equal(stopStart.stopLogged, true, 'anthemStop logged on leave');
  const stoppedState = await page.evaluate(() => new Promise((resolve) => {
    const samples = [];
    const t0 = performance.now();
    const deadline = Date.now() + 35000;
    const poll = () => {
      const A = window.__diedAnthem;
      samples.push(+A.vol.toFixed(4));
      if (!A.playing || A.dead || Date.now() >= deadline) { // (not on a near-zero volume: the stop comes a step after it)
        resolve({ dead: !!A.dead, playing: !!A.playing, vol: A.vol, elapsedMs: Math.round(performance.now() - t0), samples });
        return;
      }
      setTimeout(poll, 100);
    };
    poll();
  }));
  assert.ok(stoppedState.dead || !stoppedState.playing, `anthem stopped after fade-out: ${JSON.stringify(stoppedState)}`);
  assert.ok(stoppedState.vol <= 0.001, `anthem volume faded to zero: ${JSON.stringify(stoppedState)}`);
  assert.ok(stoppedState.vol < diedAnthem.vol, `anthem volume decreased from ${diedAnthem.vol}: ${JSON.stringify(stoppedState)}`);

  // (b) Hook 4: all 46 S52 radio chatter plan lines match EFC_RADIO_EXCHANGES and decode cleanly.
  await page.evaluate(() => { GPUX.halt = true; Settings.efcBarkCaptions = true; });
  await startSolo(page);
  await simRun(page, 0.5, 'PL.ent.protT = 999;');

  const exchangeData = await page.evaluate(() => {
    EFC_RADIO_CHATTER.area = efcRadioArea([12, 0, -34]);
    return {
      area: EFC_RADIO_CHATTER.area,
      exchanges: EFC_RADIO_EXCHANGES,
    };
  });
  assert.equal(plan.length, 46, 'plan.json has 46 lines');
  const planById = new Map();
  for (const [id, lineNum, who, en] of plan) {
    if (!planById.has(id)) planById.set(id, []);
    planById.get(id).push({ lineNum, who, en });
  }
  const exKeys = Object.keys(exchangeData.exchanges).sort();
  const planKeys = [...planById.keys()].sort();
  assert.deepEqual(exKeys, planKeys, 'EFC_RADIO_EXCHANGES keys match plan.json 1-to-1');
  for (const id of exKeys) {
    const pRows = planById.get(id).sort((a, b) => a.lineNum - b.lineNum);
    const eRows = exchangeData.exchanges[id];
    assert.equal(eRows.length, pRows.length, `${id}: line count matches plan.json`);
    for (let i = 0; i < pRows.length; i++) {
      assert.equal(eRows[i][0], pRows[i].who, `${id}#${i + 1}: speaker matches plan.json`);
      assert.equal(normApos(eRows[i][1]), normApos(pRows[i].en), `${id}#${i + 1}: English text matches plan.json`);
    }
  }
  for (const [id, lineNum] of HOOK4_KEYS) {
    const pRow = planById.get(id)?.find((r) => r.lineNum === lineNum);
    assert.ok(pRow, `hook-4 key ${id}#${lineNum} exists in plan.json`);
    assert.equal(normApos(exchangeData.exchanges[id][lineNum - 1][1]), normApos(pRow.en), `hook-4 ${id}#${lineNum} matches`);
  }

  const expandedLines = plan.map(([id, lineNum, , en]) => ({
    label: `${id}#${lineNum}`,
    expected: normApos(en.split('[area]').join(exchangeData.area)),
  }));
  await page.keyboard.down('Digit1');
  const listenOn = await page.evaluate(() => new Promise((resolve) => {
    setTimeout(() => resolve(efcListenOn()), EFC_LISTEN.hold * 1000 + 80);
  }));
  assert.equal(listenOn, true, 'holding Digit1 past hold threshold enables listen mode');
  const decodedLines = await page.evaluate((items) => {
    PL.ent.protT = 999;
    const maxTicks = Math.ceil((EFC_RADIO_UI.decodeSecs + 0.5) * 30);
    return items.map(({ label, expected }) => {
      for (const l of EFC_RADIO_UI.lines) l.el.remove();
      EFC_RADIO_UI.lines.length = 0;
      efcEmit('radio:intercept', { text: expected, secs: 0 });
      let done = false;
      for (let i = 0; i < maxTicks; i++) {
        matchTick(1 / 30, false);
        if (EFC_RADIO_UI.lines[0]?.y.done) { done = true; break; }
      }
      const el = document.querySelector('#efcRadio .efcr-full .efcr-ln');
      const impCount = el ? el.querySelectorAll('.efc-imp').length : -1;
      const text = el ? el.textContent : '';
      return { label, expected, done, impCount, text };
    });
  }, expandedLines);
  await page.keyboard.up('Digit1');

  assert.equal(decodedLines.length, 46, 'decoded all 46 plan lines');
  for (const row of decodedLines) {
    assert.equal(row.done, true, `${row.label}: decoded cleanly`);
    assert.equal(row.impCount, 0, `${row.label}: zero Imperial spans left`);
    assert.equal(normApos(row.text), row.expected, `${row.label}: decoded text matches plan.json`);
  }

  // (c) Hook 8: every militia cosmetic with an origin shows that exact line in Edit rebel.
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    GPUX.halt = false;
    window.requestAnimationFrame = window.__origRaf;
    endMatch();
    toMenu('main');
    efcEmit('loya:op', {
      id: 'belief-op', region: 'north-coast', op: 'raid-depot', map: 'simoun', night: false, seed: 1,
      rebel: { id: 'r2', name: 'Mila', level: 2 },
    });
  });
  await page.waitForFunction(() => UI.screen === 'loyaop', null, { timeout: 15000, polling: 100 });
  assert.equal(await page.evaluate(() => document.getElementById('efcLoOrigin')?.textContent || ''), '', '#efcLoOrigin empty outside Edit rebel');

  await page.click('#efcLoActs [data-lo="rebel"]');
  const originMeta = await page.evaluate(() => {
    const C = EFC_LOYA_COSMETICS;
    const expectedIds = [];
    for (const s of C.slots) {
      for (const it of C[s]) {
        if (it.origin) expectedIds.push(`${s}:${it.id}`);
      }
    }
    return {
      slots: C.slots.map((s) => [s, C[s].length]),
      expectedIds,
    };
  });
  assert.ok(originMeta.expectedIds.length > 0, 'cosmetics catalog has origin lines');

  const seenOrigins = new Set();
  for (const [slot, count] of originMeta.slots) {
    for (let i = 0; i < count; i++) {
      await page.click(`.efc-lo-step[data-lo="next"][data-slot="${slot}"]`);
      const stepInfo = await page.evaluate((s) => {
        const C = EFC_LOYA_COSMETICS;
        const item = C[s][efcLoyaIndex(s, EFC_LOYA_OP.look[s])];
        return {
          id: `${s}:${item.id}`,
          origin: item.origin || '',
          shown: document.getElementById('efcLoOrigin')?.textContent || '',
        };
      }, slot);
      if (stepInfo.origin) {
        assert.equal(stepInfo.shown, stepInfo.origin, `${stepInfo.id}: #efcLoOrigin matches exact origin`);
        seenOrigins.add(stepInfo.id);
      }
    }
  }
  assert.equal(seenOrigins.size, originMeta.expectedIds.length, `verified all ${originMeta.expectedIds.length} cosmetic origins`);

  await page.click('#efcLoActs [data-lo="done"]');
  assert.equal(await page.evaluate(() => document.getElementById('efcLoOrigin')?.textContent || ''), '', '#efcLoOrigin cleared after Done');

  // (d) No page errors.
  assert.deepEqual(errors, []);
  console.log('belief hooks ok', JSON.stringify({
    deathAnthem: diedAnthem.id,
    planLinesDecoded: decodedLines.length,
    cosmeticOrigins: seenOrigins.size,
  }));
} finally {
  await browser.close();
}
