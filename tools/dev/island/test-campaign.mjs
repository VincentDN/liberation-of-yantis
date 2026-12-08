// Headless rules test for the island campaign (no browser): regions, operations and maps, loya-op / loya-result, perks, columns, win, lose.
import assert from 'node:assert/strict';
import { newCampaign, targets, operations, moveBand, endTurn, launch, applyResult, applyLooks, REGIONS, region, choosePerk, perkPoints, treat } from '../../../island/campaign.js';
import { giveXp } from '../../../island/campaign-rebels.js';

const t = (name, fn) => { try { fn(); console.log('ok', name); } catch (e) { console.error('FAIL', name, '\n', e); process.exitCode = 1; } };
const extract = (c, o, extra = {}) => { const op = launch(c, o, null); applyResult(c, { opId: op.id, outcome: 'extracted', kills: 2, xp: 40, items: [], ...extra }); return op; };

t('8 regions, two-way roads, every Occupier region has ops and a Claudov map', () => {
  assert.equal(REGIONS.length, 8);
  for (const r of REGIONS) for (const l of r.links) assert.ok(region(l).links.includes(r.id));
  for (const r of REGIONS) if (!r.start) { assert.ok(r.ops.length >= 2); assert.ok(['claudov', 'sable', 'simoun'].includes(r.map)); }
});

t('new campaign: camp only; the band strikes neighbours; loya-op has the bridge shape', () => {
  const c = newCampaign(5);
  assert.deepEqual(targets(c).sort(), ['agia-marina', 'korfos']);
  const op = launch(c, operations(c)[0], 'r2', true);
  assert.deepEqual(Object.keys(op).sort(), ['column', 'id', 'map', 'night', 'op', 'rebel', 'region', 'seed'].sort());
  assert.equal(op.night, true);
  assert.equal(op.rebel.id, 'r2');
  assert.deepEqual(op.rebel.perks, { steady: 0, mule: 0, tough: 0, slowmo: 0 });
  assert.equal(applyResult(c, { opId: 'other', outcome: 'extracted' }), false);
});

t('three checkpoint extractions free Agia Marina (recruit); freeing Claudov wins', () => {
  const c = newCampaign(1);
  const cp = () => operations(c).find((o) => o.region === 'agia-marina' && o.op === 'checkpoint');
  for (let i = 0; i < 3; i++) extract(c, cp());
  assert.equal(c.regions['agia-marina'].owner, 'resistance');
  assert.equal(c.rebels.length, 5);
  c.band = 'korfos'; c.columns = [];
  for (let i = 0; i < 3; i++) extract(c, operations(c).find((o) => o.region === 'claudov' && o.op === 'checkpoint'));
  assert.equal(c.result, 'liberated');
});

t('killed: wounded 2 turns (1 after the turn ends), cannot launch, supplies treat', () => {
  const c = newCampaign(1);
  const op = launch(c, operations(c)[0], 'r1');
  applyResult(c, { opId: op.id, outcome: 'killed', kills: 0, xp: 0 });
  assert.equal(c.rebels[0].wounded, 1);
  assert.throws(() => launch(c, operations(c)[0], 'r1'));
  c.supplies = 3;
  assert.ok(treat(c, 'r1'));
  assert.equal(c.rebels[0].wounded, 0);
});

t('band moves one road a turn', () => {
  const c = newCampaign(1);
  assert.equal(moveBand(c, 'claudov'), false);
  assert.ok(moveBand(c, 'korfos'));
  assert.equal(moveBand(c, 'claudov'), false);
  endTurn(c);
  assert.ok(moveBand(c, 'claudov'));
});

t('slow-mo: 2 points a rank, 3 ranks; level 10 buys everything', () => {
  const r = newCampaign(1).rebels[0];
  giveXp(r, 100);
  assert.equal(choosePerk(r, 'slowmo'), false);
  giveXp(r, 150);
  assert.ok(choosePerk(r, 'slowmo'));
  giveXp(r, 99999);
  assert.ok(choosePerk(r, 'slowmo') && choosePerk(r, 'slowmo') && !choosePerk(r, 'slowmo'));
  assert.ok(choosePerk(r, 'steady') && choosePerk(r, 'mule') && choosePerk(r, 'tough'));
  assert.equal(perkPoints(r), 0);
});

t('columns leave Claudov, retake a free region, overrun an empty camp; moves are listed', () => {
  const c = newCampaign(3);
  c.regions.korfos = { owner: 'resistance', control: 0 };
  c.turn = 3;
  endTurn(c);
  assert.equal(c.columns.length, 1);
  endTurn(c);
  assert.deepEqual(c.moves.map((m) => [m.from, m.to]), [['claudov', 'korfos']]);
  assert.equal(c.regions.korfos.owner, 'occupier');
  c.band = 'agia-marina';
  c.columns = [{ id: 'x', at: 'korfos', to: 'oros-camp', strength: 2 }];
  endTurn(c);
  assert.equal(c.result, 'overrun');
});

t('column ambush destroys it and leaves wrecks; looks fold into the roster', () => {
  const c = newCampaign(3);
  c.columns = [{ id: 'b', at: 'korfos', to: 'oros-camp', strength: 1 }];
  const amb = operations(c).find((o) => o.op === 'column');
  extract(c, amb);
  assert.equal(c.columns.length, 0);
  assert.ok(c.marks.some((m) => m.kind === 'ambush'));
  applyLooks(c, { r1: { bandana: 2, hat: 1 } });
  assert.deepEqual(c.rebels[0].cosmetics, { bandana: 2, hat: 1 });
});
