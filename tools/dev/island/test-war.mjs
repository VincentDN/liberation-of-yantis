// Raids decide the war (W1 to W3), island side: clearing the target frees a place, leaving early is a raid that keeps the loot, stolen guns
// reach the campaign stash once and promote a fighter, the dead leave the garrison smaller, a defence is decided by held or fallen, and a
// result or a save from before the change still counts as it did. The rules run in the island page on its own modules; the last part goes
// through the real page. Usage: python3 build.py; node tools/dev/island/test-war.mjs [dist]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2] || 'dist', KEY = 'loya-campaign-v1';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const U = `http://localhost:${srv.address().port}`;
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const errs = [], gunOf = id => ({id, name: 'M4A1', kind: 'weapon', cat: 'ar', value: 4500});
const ready = pg => pg.waitForFunction(k => window.PARP_MAP?.campaign && localStorage.getItem(k), KEY, {timeout: 90000});
try {
  const pg = await b.newPage({viewport: {width: 1280, height: 720}}); pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(`${U}/island.html#new`, {timeout: 90000}); await ready(pg);
  const out = await pg.evaluate(async () => {
    const [B, E, C, I, T, P] = await Promise.all(['loya/bridge.js', 'shared/campaign/encounter.js', 'shared/campaign/contacts.js', 'map/island.js', 'band/troops.js', 'convoy/progression.js'].map(m => import('pp/' + m)));
    const base = JSON.parse(localStorage.getItem('loya-campaign-v1')), S = Object.fromEntries(I.SETTLEMENTS.map(s => [s.id, s]));
    const gun = (id, cat, name = id) => ({id, name, kind: 'weapon', cat, value: 4900});
    /** One operation on `id` with this result, settled as the map settles it. */
    function fight(id, result, {c = structuredClone(base), intent = 'capture', source = null, edit = null} = {}) {
      const src = source || (S[id] ? C.settlementSource(S[id], c) : C.sourceFor(c, id)), e = C.encounterFor(c, id, src);
      if (e.variant.settlement) e.variant.settlement.intent = intent;
      E.deploy(c, {...e, at: S[id] ? {x: S[id].x, z: S[id].z} : {x: 0, z: 0}});
      const op = B.opFor(c), d = structuredClone(c.deployment), stash = {...c.stash};
      if (edit) edit(c);
      localStorage.setItem('loya-result', JSON.stringify({opId: d.id, kills: 0, xp: 10, carriedValue: 0, items: [], ...result}));
      B.takeResult(c); E.settle(c); const lines = C.readResults(c, {[id]: S[id]?.name || id}); const said = B.reportLine(B.takeReport());
      localStorage.removeItem('loya-result');
      return {c, op, lines, said, stash, owner: c.world.settlements[id]?.owner || S[id]?.faction, now: c.world.settlements[id], won: Object.values(c.record).reduce((n, r) => n + r.won, 0), wounded: d.fighters.filter(f => c.band.fighters[f].wounded).length, lead: c.band.fighters[d.fighters[0]], gone: C.isGone(c, id)};
    }
    const left = {outcome: 'extracted', objective: {done: false}}, done = {outcome: 'extracted', objective: {done: true}}, R = {};
    const pick = r => ({owner: r.owner, garrison: r.now?.garrison, militia: r.now?.militia, won: r.won, wounded: r.wounded, gone: r.gone, heat: r.c.world.heat, lines: r.lines, said: r.said, stash: r.c.stash, goods: r.c.goods, before: r.stash, op: r.op});
    const spoils = [gun('w_ak47', 'ar'), gun('w_ak47', 'ar'), gun('w_m4', 'ar'), gun('w_glock18', 'pistol'), {id: 'armor_t2', name: 'x', kind: 'armor', value: 9000}, {id: 'part_x', name: 'Hex suppressor', kind: 'attachment', value: 1}, {id: 'loot_chrono', name: "Ship's chronometer", kind: 'loot', value: 11000}, {id: 'ammo_rifle', name: 'Rifle rounds', kind: 'ammo', value: 8}];
    R.raid = pick(fight('myrtia', {...left, kills: 5, losses: 10, spoils}));
    R.free = pick(fight('myrtia', {...done, losses: 6}));
    R.old = pick(fight('myrtia', {outcome: 'extracted'}));
    R.dead = pick(fight('myrtia', {outcome: 'killed', objective: {done: true}, losses: 8, spoils}));
    // a lost raid wounds the lead and the allies who went in; the rest never left
    R.lostWith = pick(fight('myrtia', {outcome: 'killed', allies: {mila: {down: false, kills: 1}}})); R.lateWith = pick(fight('myrtia', {outcome: 'timeout', allies: {mila: {down: true, kills: 0}}}));
    R.away = pick(fight('korfos-checkpoint', left));
    R.post = pick(fight('korfos-checkpoint', done));
    R.patrol = pick(fight('orion-patrol', done));
    R.convoyLeft = pick(fight('supply-convoy', left));
    R.convoy = pick(fight('supply-convoy', done));
    R.supply = pick(fight('myrtia', {...done, spoils}, {intent: 'raid'}));
    // ground down over two raids, then the next encounter shows the smaller garrison
    const one = fight('myrtia', {...left, losses: 5}).c, two = fight('myrtia', {...left, losses: 5}, {c: one}).c;
    R.ground = C.settlementSource(S.myrtia, two).strength; R.groundOp = pick(fight('myrtia', left, {c: two})).op;
    // an old deployment, launched before the update: no settlement record, no weather
    R.oldDeploy = pick(fight('myrtia', {outcome: 'extracted'}, {edit: c => { delete c.deployment.variant; delete c.deployment.enemy; }}));
    // a defence: the place by held or fallen, the lead by how they came out
    const defend = result => {
      const c = structuredClone(base); c.world.settlements['agia-marina'] = {owner: 'resistance', garrison: 0, militia: 0, counterAt: 1};
      c.world.counterattacks = {'agia-marina': {id: 'retake-agia-marina', target: 'agia-marina', from: 'fort-orion', strength: 17, x: 0, z: 0, state: 'besieging', arrived: 0}};
      const r = fight('retake-agia-marina', result, {c, source: C.ACTIONS && {name: 'x', kind: 'counterattack', level: 'hilltop', strength: 17, target: 'agia-marina'}});
      return {owner: c.world.settlements['agia-marina'].owner, strength: r.op.strength, men: r.op.men, lead: r.lead.wounded ? r.lead.healIn : 0};
    };
    R.held = defend({outcome: 'extracted', defence: 'held'}); R.heldDead = defend({outcome: 'killed', defence: 'held'});
    R.fallen = defend({outcome: 'extracted', defence: 'fallen'}); R.plain = defend({outcome: 'extracted'}); R.plainDead = defend({outcome: 'killed'});
    // the promise: one stolen rifle, one promotion, and the rifle is used up
    const c = structuredClone(base); c.stash = {}; const f = Object.keys(c.band.fighters)[1]; Object.assign(c.band.fighters[f], {class: 'volunteer', xp: 500});
    const sq = () => ({classes: {[f]: c.band.fighters[f].class}, xp: {[f]: 500}, stash: c.stash});
    R.promote = [P.canPromote(sq(), f, 'fighter')]; fight('myrtia', {...left, spoils: [gun('w_sks', 'ar')]}, {c}); R.promote.push(P.canPromote(sq(), f, 'fighter'), c.stash);
    R.weather = [...new Set(Array.from({length: 60}, (_, i) => { const k = structuredClone(base); k.seed = i * 97 + 1; return pick(fight('myrtia', left, {c: k})).op.weather; }))].sort();
    return R;
  });
  if (process.env.VERBOSE) console.log(JSON.stringify(out, null, 1));
  const gained = (r, g) => (r.stash[g] || 0) - (r.before[g] || 0);
  assert.equal(out.raid.owner, 'invader'); assert.equal(out.raid.won, out.away.won); assert.equal(out.raid.wounded, 0);
  assert.equal(out.raid.garrison + out.raid.militia, 16 - 10); assert.ok(out.raid.heat >= 10);
  assert.deepEqual(['ak74', 'ak74m', 'plates', 'suppressor'].map(g => gained(out.raid, g)), [2, 1, 1, 1]);
  assert.equal(Object.values(out.raid.stash).reduce((a, n) => a + n, 0) - Object.values(out.raid.before).reduce((a, n) => a + n, 0), 5, 'each thing once');
  assert.deepEqual(out.raid.goods.slice(-1).map(g => [g.name, g.price]), [["Ship's chronometer", 110000]]);
  assert.match(out.raid.lines.join(), /raided, and it still stands/); assert.match(out.raid.said, /Taken for the band: 2 AKMS, 1 M4A1 \(Railed AKMS\)/);
  assert.equal(out.free.owner, 'resistance'); assert.equal(out.free.won, out.raid.won + 1); assert.equal(out.old.owner, 'resistance');
  assert.equal(out.dead.owner, 'invader'); assert.equal(out.dead.garrison + out.dead.militia, 8); assert.equal(gained(out.dead, 'ak74'), 0); assert.ok(out.dead.wounded > 1);
  assert.equal(out.lostWith.wounded, 2); assert.equal(out.lateWith.wounded, 2);
  assert.equal(out.away.gone, false); assert.equal(out.away.heat, 0 + (out.post.heat - 10)); assert.equal(out.post.gone, true);
  assert.equal(gained(out.convoyLeft, 'ak74'), 0); assert.equal(gained(out.convoy, 'ak74'), 4);
  assert.equal(out.supply.owner, 'invader'); assert.equal(out.supply.won, out.free.won); assert.equal(gained(out.supply, 'ak74'), 2);
  assert.equal(out.ground, 6); assert.equal(out.groundOp.men, 6); assert.ok(out.groundOp.force <= out.raid.op.force);
  assert.equal(out.raid.op.men, 16); assert.equal(out.raid.op.strength, 16); assert.equal(out.raid.op.target, 'Myrtia'); assert.equal(out.raid.op.intent, 'capture'); assert.equal(out.post.op.men, 12); assert.equal(out.post.op.strength, 12);
  assert.deepEqual([out.patrol.op.op, out.patrol.op.patrol, out.patrol.op.men, out.patrol.gone, out.post.op.op, out.post.op.patrol], ['ambush', true, 24, true, 'checkpoint', false]); // W69: the Orion patrol is ambushed, a checkpoint is not
  assert.equal(out.oldDeploy.owner, 'resistance');
  assert.deepEqual(out.held, {owner: 'resistance', strength: 17, men: null, lead: 0}); assert.equal(out.heldDead.owner, 'resistance'); assert.equal(out.heldDead.lead, 48);
  assert.equal(out.fallen.owner, 'invader'); assert.equal(out.fallen.lead, 0); assert.equal(out.plain.owner, 'resistance'); assert.equal(out.plainDead.owner, 'invader');
  assert.equal(!!out.promote[0], false); assert.equal(!!out.promote[1], true);
  assert.deepEqual(out.weather, ['clear', 'fog', 'rain']);

  // the real page: an early exit comes back, is booked once, and a reload does not book it again
  const {save, was, id} = await pg.evaluate(async k => {
    const c = JSON.parse(localStorage.getItem(k)), [E, C, I] = await Promise.all(['shared/campaign/encounter.js', 'shared/campaign/contacts.js', 'map/island.js'].map(x => import('pp/' + x)));
    const s = I.byId('myrtia'); c.world.openingSeen = true; c.world.party = {x: s.x, z: s.z};
    E.deploy(c, {...C.encounterFor(c, 'myrtia', C.settlementSource(s, c)), at: {x: s.x, z: s.z}}); c.deployment.entered = true; // as the map does when it opens the game page
    return {save: c, was: c.stash.ak74m || 0, id: c.deployment.id};
  }, KEY);
  const cx = await b.newContext(), p2 = await cx.newPage(); p2.on('pageerror', e => errs.push(e.message));
  await p2.addInitScript(([k, c, r]) => {
    if (sessionStorage.getItem('in')) return;
    sessionStorage.setItem('in', 1); localStorage.setItem(k, JSON.stringify(c)); localStorage.setItem('loya-result', JSON.stringify(r));
  }, [KEY, save, {opId: id, outcome: 'extracted', kills: 2, xp: 90, items: ['w_m4'], losses: 3, objective: {done: false}, spoils: [gunOf('w_m4')]}]);
  for (let i = 0; i < 2; i++) {
    if (i) await p2.reload({timeout: 90000}); else await p2.goto(`${U}/island.html`, {timeout: 90000});
    await ready(p2); await p2.waitForFunction(k => !JSON.parse(localStorage.getItem(k)).deployment, KEY, {timeout: 120000});
    const r = await p2.evaluate(k => { const c = JSON.parse(localStorage.getItem(k)); return {n: c.stash.ak74m || 0, left: c.world.settlements.myrtia, res: localStorage.getItem('loya-result'), ledger: c.ledger}; }, KEY);
    assert.equal(r.n, was + 1); assert.equal(r.left.garrison + r.left.militia, 13); assert.notEqual(r.left.owner, 'resistance'); assert.equal(r.res, null);
    assert.ok(JSON.stringify(r.ledger).includes('ak74m'), 'the ledger knows where the rifle came from');
  }
  assert.deepEqual(errs, []);
  console.log('island war rules: ok');
} finally { await b.close(); srv.close(); }
