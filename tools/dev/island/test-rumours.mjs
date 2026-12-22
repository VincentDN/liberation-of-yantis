// Rumours that can be true (GREATEST.md W81, island/loya/rumours.js), no browser: each kind is told only while the thing behind it is going on,
// never what the band knows for certain already, with no place named but a town whose mood it is, and no numbers; one a day, the same for the
// same save, never the same line two days running; none once the island is free. Then a month of a real world, and an older save.
// Usage: node tools/dev/island/test-rumours.mjs
import './pp.mjs';
import assert from 'node:assert/strict';
const { newCampaign, normalize } = await import('pp/shared/campaign/state.js'), { createWorld } = await import('pp/shared/campaign/world.js');
const { rumour, journalEntry } = await import('pp/shared/campaign/journal.js'), { rumoursIn, rumourOf, RUMOUR } = await import('pp/loya/rumours.js');
const { SETTLEMENTS, PARTY_SPOTS: SPOTS } = await import('pp/map/island.js');

const base = (more = {}) => { const c = newCampaign({ id: 'r', seed: 7 }); c.world.clock = { day: 6, hour: 9, speed: 0 }; c.world.heat = 0; Object.assign(c.world, more); return c; };
const abouts = (c) => rumoursIn(c).map((r) => r.about), has = (c, k) => abouts(c).includes(k), of = (c, k) => rumoursIn(c).find((r) => r.about === k)?.lines || [];
const now = 6 * 24 + 9, gone = (id, day, hour) => ({ id, state: 'destroyed', day, hour });

{ // a quiet start: only the trucks that really drive
  assert.deepEqual(abouts(base()), ['convoy']);
}
{ // a column: heard while it forms, not long before, and not once it marches (the band has its orders by then)
  const c = base({ settlements: { 'agia-marina': { owner: 'resistance', taken: 5, counterAt: now + RUMOUR.column - 1 } } }); assert.ok(has(c, 'column'));
  c.world.settlements['agia-marina'].counterAt = now + RUMOUR.column + 5; assert.ok(!has(c, 'column'));
  c.world.settlements['agia-marina'].counterAt = now; c.world.counterattacks = { 'agia-marina': { id: 'retake-agia-marina', target: 'agia-marina', state: 'marching' } }; assert.ok(!has(c, 'column'));
}
{ // the search for the camp: before the band is told, not in the days of grace, not once he knows
  const h = (x) => base({ campHunt: { state: 'looking', clues: RUMOUR.clues, told: 0, read: 0, quiet: 0, ...x } });
  assert.ok(has(h({}), 'camp')); assert.ok(!has(h({ clues: 5 }), 'camp')); assert.ok(!has(h({ quiet: now + 9 }), 'camp')); assert.ok(!has(h({ state: 'marching', by: 'raiders' }), 'camp'));
}
{ // hunters out, a beaten convoy loading again, its own kind of truck
  assert.ok(has(base({ heat: 30 }), 'hunters')); assert.ok(!has(base({ heat: 30, parties: [gone('raiders', 6, 1), gone('orion-hunters', 6, 1)] }), 'hunters'));
  const c = base({ parties: [gone('fuel-convoy', 5, 1)] }); assert.ok(has(c, 'loading')); assert.ok(!of(c, 'convoy').some((t) => /fuel/.test(t))); assert.ok(of(base(), 'convoy').some((t) => /fuel/.test(t)));
  assert.ok(!has(base({ parties: [gone('fuel-convoy', 6, 8)] }), 'loading'), 'just beaten');
  assert.deepEqual(abouts(base({ parties: ['fuel-convoy', 'supply-convoy', 'armoured-column'].map((id) => gone(id, 6, 8)) })), ['quiet']);
}
{ // moods, by the town's true name, and by who holds it
  const mood = (id, v, more = {}) => base({ settlements: { [id]: { ...more, mood: { v, at: now } } } });
  for (const [v, re] of [[5, /Myrtia they say nobody/], [30, /Myrtia go home before dark/], [65, /Myrtia leaves a lamp/], [80, /Myrtia are digging/]]) assert.ok(of(mood('myrtia', v), 'mood').some((t) => re.test(t)), String(re));
  assert.ok(!has(mood('myrtia', 50), 'mood')); assert.ok(of(mood('agia-marina', 65, { owner: 'resistance' }), 'mood').every((t) => /Marezha/.test(t) && !/lamp|Occupier/.test(t)));
}
const free = base({ heat: 60, settlements: Object.fromEntries(SETTLEMENTS.filter((s) => s.faction === 'invader').map((s) => [s.id, { owner: 'resistance' }])) });
assert.deepEqual(rumoursIn(free), []); assert.equal(rumour(free), false, 'the island is free'); assert.equal(free.log.some((e) => e.kind === 'rumour'), false);

{ // a month of a real world with a band that stays away: one a day, vague, varied, and the same again from the same save
  const HOMES = { raiders: SPOTS.raiders, 'orion-hunters': SPOTS.column }, run = () => {
    let c = newCampaign({ id: 'm', seed: 11 }); c.world.party = { x: 160, z: -200, route: null }; c.world.heat = 25; c.world.settlements.myrtia = { mood: { v: 65, at: 0 } };
    const L = [], seen = new Set(); let w = createWorld(c, { hunters: HOMES });
    for (let i = 0; i < 60; i++) { w.skip(12); if (i % 10 === 9) { c = normalize(JSON.parse(JSON.stringify(c))); w = createWorld(c, { hunters: HOMES }); } for (const e of c.log) if (e.kind === 'rumour' && !seen.has(e.seq)) { seen.add(e.seq); L.push(e); } }
    return L;
  }, a = run();
  for (const e of a.slice(0, 12)) console.log(`  day ${e.day} (${e.about}) ${e.text}`);
  assert.ok(a.length >= 28 && new Set(a.map((e) => e.day)).size === a.length, `${a.length} in 30 days`); assert.deepEqual(run().map((e) => e.text), a.map((e) => e.text));
  assert.ok(new Set(a.map((e) => e.text)).size >= 8 && new Set(a.map((e) => e.about)).size >= 3); assert.ok(a.every((e, i) => !i || e.text !== a[i - 1].text));
  const names = SETTLEMENTS.flatMap((s) => [s.name, s.held]).filter(Boolean);
  for (const e of a) { assert.ok(!/undefined|null|[{}\d]/.test(e.text), e.text); if (e.about !== 'mood') assert.ok(!names.some((n) => e.text.includes(n)), e.text); }
  assert.deepEqual(journalEntry(a[0]).source, 'Rumour · unconfirmed');
}
{ // an older save: its last rumour has no `about`
  const c = base(); c.log.push({ kind: 'rumour', day: 5, hour: 8, seq: 1, text: 'Travellers report military trucks on the main roads. Their destination is unknown.' });
  assert.ok(rumourOf(c).text !== c.log.at(-1).text); assert.equal(rumour(c), true); assert.equal(rumour(c), false, 'one a day');
}
console.log('ok'); process.exit(0);
