// LoYa S52 (Vincent 11 Dec 2026, audio only; 50b-efc-radio-chatter.js, 50-efc-ui-radio.js): every lost-contact call moves the enemy
// net one stage up (capped at 4) and plays one exchange of that stage, dealt so none repeats before the others; stages 1 and 2 open
// with the callsign call; [area] becomes the place nearest the lost post; each line gets its caption in turn; a long quiet spell
// brings one holding exchange; the chatter resets with the raid. With the S52 takes packed, every line has its voice bank.
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 960, h: 540 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; Settings.mode = 'raid'; });
  await startSolo(page);
  await simRun(page, 0.5);
  await page.evaluate(async () => { initAudio(); if (typeof sfxGate === 'function') sfxGate(true); await sfxLoad('barks'); });
  const r = await page.evaluate(() => {
    const C = EFC_RADIO_CHATTER, R = EFC_RADIO_UI, step = (n) => { for (let i = 0; i < n; i++) matchTick(1 / 30, false); };
    C.log = []; R.log = [];
    const beeps = []; const play0 = sfxPlay; sfxPlay = (id, ...a) => { if (/^radio_(key|on)/.test(id)) beeps.push(id); return play0(id, ...a); }; // eslint-disable-line no-global-assign
    const calls = [];
    for (let i = 0; i < 6; i++) {
      R.queue.length = 0;
      efcEmit('radio:lostContact', { post: i, call: EFC_CALLSIGNS[i], at: MATCH.time, pos: [12, 0, -34] });
      const ex = C.log.at(-1), sound = R.log.at(-1); calls.push({ stage: ex.stage, id: ex.id, queued: R.queue.length, secs: sound.secs,
        ins: beeps.filter((b) => b === 'radio_key_in').length, outs: beeps.filter((b) => b === 'radio_key_out').length });
      beeps.length = 0;
      step(30 * 16);
    }
    const shown = R.log.filter((x) => x.exchange).length;
    beeps.length = 0; efcListenFoley(true); efcListenFoley(false); const listenBeeps = beeps.join(',');
    // a deck of 4 deals all 4 before repeating
    efcRadioChatterReset(); const deck = new Set(); for (let i = 0; i < 4; i++) deck.add(efcRadioDeal(3));
    const area = (C.area = efcRadioArea([12, 0, -34]), efcRadioExchange(3).lines.map((l) => l.text).join(' | '));
    const first = efcRadioExchange(1, { call: 'Echo' }).lines[0];
    // holding exchange after a quiet spell
    efcRadioChatterReset(); C.lost = 2; C.last = MATCH.time - C.quiet - 1; C.log = []; step(2);
    const hold = C.log.map((x) => x.stage).join(',') + ' ' + C.held;
    const banks = Object.entries(EFC_RADIO_EXCHANGES).flatMap(([id, ls]) => ls.map((_, i) => `radio_${id}_${i + 1}`));
    const missing = banks.filter((b) => !sfxHas(b));
    efcEmit('raid:over', {}); const reset = C.lost;
    return { calls, listenBeeps, takes: [SFX.bank.get('radio_key_in').length, SFX.bank.get('radio_key_out').length], shown, deck: deck.size, area, first, hold, banks: banks.length, missing, reset };
  });
  assert.deepEqual(r.calls.map((c) => c.stage), [1, 2, 3, 4, 4, 4], 'one stage up per lost squad, capped at 4 ' + JSON.stringify(r.calls));
  assert.ok(r.calls.slice(0, 4).every((c, i) => c.id.startsWith('s' + (i + 1))), 'each stage plays its own exchanges ' + JSON.stringify(r.calls));
  assert.notEqual(r.calls[3].id, r.calls[4].id, 'no repeat in a row');
  assert.ok(r.calls.every((c) => c.queued >= 2), 'every line of an exchange gets a caption ' + JSON.stringify(r.calls));
  assert.equal(r.shown, 6);
  assert.ok(r.calls.every((c) => c.ins === c.queued && c.outs === c.queued), 'every line keys up and lets go: in and out beeps ' + JSON.stringify(r.calls));
  assert.equal(r.listenBeeps, 'radio_key_in,radio_key_out', 'listening: the in sound on, the out sound off');
  assert.deepEqual(r.takes, [1, 1], 'one in sound and one out sound');
  assert.ok(r.calls.every((c) => c.secs > 3), 'every exchange plays its voices ' + JSON.stringify(r.calls));
  assert.equal(r.deck, 4, 'a stage deals all its exchanges before repeating');
  assert.ok(!r.area.includes('[area]'), r.area);
  assert.equal(r.first.bank, 'radio_call_echo', 'stages 1 and 2 open with the callsign call');
  assert.equal(r.hold, 'hold true', 'one holding exchange after a quiet spell');
  assert.equal(r.banks, 46);
  assert.deepEqual(r.missing, [], 'every S52 line has its voice bank');
  assert.equal(r.reset, 0, 'the chatter resets with the raid');
  assert.deepEqual(errors, []);
  console.log('radio chatter ok', JSON.stringify({ calls: r.calls.map((c) => c.id), area: r.area }));
} finally { await browser.close(); }
