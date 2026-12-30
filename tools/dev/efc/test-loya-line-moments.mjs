// LoYa U25: when a line may be said (98c, 98p, 50b, 45b). Allies do not shout what another just shouted, three at once, or the same call twice; a friend
// going down is always called; a conversation fits the place, the weather and the two who have it; of three posts missed in one moment
// only the call in front is written, and with nobody left alive only Actual talks. Whole raids: tools/dev/loya/line-log.mjs. Headless and muted.
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const browser = await launchEfcBrowser(['--mute-audio']), { page, errors } = await openGame({ browser, settings: { map: 'claudov' } });
try {
  const r = await page.evaluate(() => {
    window.requestAnimationFrame = () => 0; EFC.loya.test = true; EFC_LOYA_RAID.test = true; const B = EFC_BANTER, out = {};
    const op = { id: 'u25', region: 'korfos', place: 'Khorava', op: 'checkpoint', map: 'claudov', night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies: ['mila', 'dragan', 'petar', 'ivana'].map((id) => ({ id, name: id[0].toUpperCase() + id.slice(1), class: 'insurgent', level: 2 })) };
    efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({}); for (let i = 0; i < 10; i++) matchTick(1 / 30, false);
    const A = EFC_ALLY.on, T0 = MATCH.time, fresh = () => { efcBanterClear(); B.said.clear(); B.heard.clear(); B.kinds.clear(); B.log = []; }, at = (t) => { MATCH.time = T0 + t; };
    // three see the enemy in one moment, and again seconds later
    fresh(); at(0); out.contact = A.map((b) => efcBanterBark(b, 'contact', 15)); at(1); out.soon = efcBanterBark(A[1], 'contact', 15);
    // a minute of everybody shouting everything
    fresh(); let most = 0; const kinds = ['kill', 'hurt', 'reload', 'pinned', 'contact']; for (let i = 0; i < 1800; i++) { at(i / 30); efcBanterBark(pick(A), pick(kinds), 3); most = Math.max(most, B.voices.filter((v) => MATCH.time < v.until).length); }
    const L = B.log; out.most = most; out.lines = L.length; out.twice = L.filter((l, i) => L.slice(0, i).some((o) => o.text === l.text && l.t - o.t < 11.9)).length; out.kinds = new Set(L.map((l) => l.key)).size;
    out.down = efcBanterBark(A[0], 'mateDown', 2, 'Petar'); // whoever is talking
    // a gun without a magazine
    fresh(); const gun = A[0].weapon; A[0].weapon = { ...gun, tube: true }; out.tube = []; for (let i = 0; i < 60; i++) { at(i * 13); efcBanterBark(A[0], 'reload', 1); } out.tube = [...new Set(B.log.map((l) => l.text))]; A[0].weapon = gun;
    // an answer in the middle: the conversation waits for it
    fresh(); at(0); B.convo = { lines: EFC_BANTER_LINES.MILITIA[0], i: 1, who: [A[0], A[1]], at: MATCH.time }; efcBanterSay(A[0], 'Holding.', 'ack', 0); out.waits = B.convo.at > MATCH.time + 2; efcBanterClear();
    // conversations: every one is still said somewhere, none where it is not true
    const map = Settings.map, wx = efcWxNow, by = (n) => A.find((b) => b.efcAlly.id === n), seen = new Set(), bad = [];
    for (const [m, sky, place, who] of [['claudov', 'clear', 'Yantov', ['dragan', 'petar']], ['simoun', 'rain', 'Khorava', ['dragan', 'petar']], ['simoun', 'clear', 'Myrtia', ['petar', 'mila']], ['roadblock', 'clear', 'Khorava', ['dragan', 'petar']]]) {
      Settings.map = m; efcWxNow = () => sky; EFC_LOYA_RAID.op.place = place; const w = who.map(by); // eslint-disable-line no-global-assign
      for (let i = 0; i < 200; i++) { const c = efcBanterCard(w), t = c && c.map((l) => l[1]).join(' '); if (!t) { bad.push('nothing'); break; } seen.add(t);
        if (t.includes(place) || (m === 'claudov' && /thyme|up here|Yantov|that tower/.test(t)) || (m === 'simoun' && /that tower/.test(t)) || (sky === 'rain' && /[Cc]icadas/.test(t)) || (who[1] === 'mila' && /a man who smells|farm boys/.test(t))) bad.push(`${m} ${sky} ${place}: ${t.slice(0, 60)}`); }
    }
    Settings.map = map; efcWxNow = wx; out.bad = bad.slice(0, 4); out.unsaid = EFC_BANTER_LINES.MILITIA.length - seen.size; // eslint-disable-line no-global-assign
    // the war: not "they are back in Khorava" while standing in it
    EFC_LOYA_RAID.op.place = 'Velekha'; EFC_LOYA_RAID.op.war = { lost: [{ name: 'Velekha' }], freed: [{ name: 'Marezha', days: 2 }] };
    out.here = efcWarFacts([]).filter((f) => f.on === 'lost' || f.on === 'freed').map((f) => [f.on, f.fact.here]); out.lost = EFC_WAR_LINES.filter((l) => l.on === 'lost' && l.if({ here: true })).length; EFC_LOYA_RAID.op.war = null; EFC_LOYA_RAID.op.place = 'Khorava';
    // the Wardens: two in a row never in the same words
    const w = entities.filter((e) => e.alive && !e.off && e.squad === 'w'), words = []; efcOn('bark', (b) => words.push(b.line)); w.forEach((e) => e.pos.copy(PL.ent.pos)); for (let i = 0; i < 20; i++) { at(900 + i); efcBark(w[i % w.length], 'suppress', { actionWarning: true }); } out.words = [words.length, words.filter((t, i) => i && t === words[i - 1]).length];
    // the radio: three posts missed in the same moment
    A.forEach((b) => { b.off = true; }); PL.ent.pos.set(0, 60, 0); const C = EFC_RADIO_CHATTER, show = efcRadioShow; let net = [];
    const lost = (n) => { efcRadioUiHide(); efcRadioChatterReset(); C.log = []; net = []; for (let i = 0; i < n; i++) efcEmit('radio:lostContact', { post: i, call: EFC_CALLSIGNS[i], at: MATCH.time, pos: [12, 0, -34] }); for (let i = 0; i < 30 * 45; i++) { MATCH.time += 1 / 30; for (const f of EFC.hooks.tick) if (/efcRadioQueue/.test(String(f))) f(1 / 30); } return { ids: C.log.map((x) => x.id), net: net.slice(), last: EFC_RADIO_EXCHANGES[C.log.at(-1).id].length, all: C.log.flatMap((x) => EFC_RADIO_EXCHANGES[x.id]) }; };
    efcRadioShow = (t, s) => { net.push({ t: MATCH.time, text: t }); show(t, s); }; // eslint-disable-line no-global-assign
    out.three = lost(3); w.forEach((e) => { e.alive = false; }); out.none = []; for (let n = 1; n <= 4; n++) out.none.push(lost(n));
    lost(3); efcRadioDeal(4); out.again = efcRadioExchange(4, { call: 'Echo' }).lines.map((l) => l.bank);
    return out;
  });
  assert.deepEqual(r.contact, [true, false, false, false], 'one call for one enemy'); assert.equal(r.soon, false);
  assert.ok(r.most <= 2, `${r.most} allies at once`); assert.equal(r.twice, 0, 'the same words within 12 s'); assert.ok(r.lines > 8 && r.kinds >= 4, `they still shout: ${r.lines}`); assert.equal(r.down, true, 'a friend down is always called');
  assert.ok(r.tube.length && !r.tube.some((t) => /mag/i.test(t)), r.tube.join()); assert.equal(r.waits, true);
  assert.deepEqual([r.bad, r.unsaid], [[], 0]); assert.deepEqual([r.here, r.lost], [[['freed', false], ['lost', true]], 0]);
  assert.deepEqual(r.words, [20, 0], 'two Wardens in a row in the same words');
  const T = r.three; assert.deepEqual(T.ids.map((x) => x.slice(0, 2)), ['s1', 's2', 's3']); assert.equal(T.net.length, T.last, 'the most urgent call, whole, and none of the others: ' + JSON.stringify(T.net)); assert.ok(T.net.every((l, i) => !i || l.t - T.net[i - 1].t > 1), 'one line after another ' + JSON.stringify(T.net));
  for (const n of r.none) for (const l of n.net) assert.ok(/We lost contact/.test(l.text) || n.all.some(([who, t]) => who === 'actual' && t.split('[area]')[0] === l.text.slice(0, t.split('[area]')[0].length)), 'nobody is left to say: ' + l.text);
  assert.deepEqual(r.again, ['radio_call_echo'], 'Actual does not say the same call twice'); assert.ok(r.none.every((n) => n.net.length)); assert.deepEqual(errors, []); console.log('line moments ok', JSON.stringify({ lines: r.lines, radio: T.ids, alone: r.none.map((n) => n.net.map((l) => l.text)) }));
} finally { await browser.close(); }
process.exit(0);
