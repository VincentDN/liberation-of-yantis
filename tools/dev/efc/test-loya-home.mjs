// The camp you walk through (98i, 98j, 98k, GREATEST.md W16): #camp opens it in the evening with the fighters of the save by name, the
// wounded in bed, the seat of somebody who died lately empty and the names on the beam; empty hands, nothing hostile, nothing can hurt or be
// spent; only walking, talking and leaving have keys; M goes home at once; the save and the stash are as they were, and the map is itself again.
// Headless, muted. python3 build.py; node tools/dev/efc/test-loya-home.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openGame, launchEfcBrowser } from './harness.mjs';
import { homeSave } from './loya-home-save.mjs';
const save = homeSave(), browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, hash: '#camp=Oros%20Camp', noMap: true, settings: { map: 'simoun' }, init: `if (!localStorage.getItem('loya-campaign-v1')) localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(save))}); window.EFC_TEST = true;` });
const step = (s) => page.evaluate((s) => { for (let i = 0; i < s * 30; i++) matchTick(1 / 30, false); }, s);
const key = (code, type = 'keydown') => page.evaluate(([code, type]) => document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true })), [code, type]);
try {
  await page.waitForFunction(() => MATCH.state === 'playing' && EFC_HOME.on && efcRaidLive(), null, { timeout: 300000, polling: 200 });
  await page.evaluate(() => { EFC.loya.test = true; window.requestAnimationFrame = () => 0; window.STORE = () => JSON.stringify(Object.keys(localStorage).filter((k) => !/settings|dc_gpu|war-said/.test(k)).sort().map((k) => [k, localStorage.getItem(k)])); window.BEFORE = STORE(); });
  await step(1);
  const a = await page.evaluate(() => {
    const L = EFC_FOLK.list, head = (e) => e.model.J[J_HEAD].y - e.pos.y;
    return {
      map: MAPL.id, op: EFC_LOYA_RAID.op, names: L.map((e) => e.name).sort(), beds: L.filter((e) => e.bed).map((e) => [e.name, +head(e).toFixed(2)]), sit: L.filter((e) => e.by).map((e) => +head(e).toFixed(2)), guitar: L.filter((e) => e.pose === 'guitar').length,
      empty: EFC_FOLK.empty.map((s) => L.some((e) => e.pos.x === s.x && e.pos.z === s.z)), byFire: L.filter((e) => e.by).length, beam: EFC_FOLK.beam[1].userData.names.map((n) => n[0]), green: EFC_CAMP.flags,
      foes: entities.filter((e) => e.alive && !e.isPlayer).length, boxes: (efcCall('world:list') || []).length, sky: MAP_DEFS.elatos.skyPhoto.key, packs: L.filter((e) => SKINS[e.model.lod.skin].loya.backpack.shape !== 'none').length, at: PL.ent.pos.toArray(),
      gun: VM.lower, hud: getComputedStyle(document.querySelector('#hud > *')).visibility, inv: (efcCall('inv:all', EFC.inv) || []).length, song: EFC_FIRE.song && EFC_FIRE.song.id, settings: [Settings.map, Settings.mode],
    };
  });
  assert.deepEqual([a.map, a.op, a.foes, a.boxes, a.inv], ['elatos', null, 0, 0, 0]);
  assert.deepEqual(a.names, Object.entries(save.band.fighters).filter(([id]) => id !== 'player').map(([, f]) => f.name).sort(), 'everybody but you, by name');
  assert.deepEqual(a.beds.map((b) => b[0]).sort(), ['Josip', 'Lena', 'Sara']); for (const [n, y] of a.beds) assert.ok(y > 0.5 && y < 0.95, `${n} lies in the lower bunk (${y})`);
  for (const y of a.sit) assert.ok(y > 0.95 && y < 1.35, `sitting (${y})`);
  assert.equal(a.guitar, 1); assert.deepEqual(a.empty, [false], 'the seat of whoever died lately (Vera, day 11) is empty; Yannis, day 5, is mourned long enough');
  assert.deepEqual(a.beam, ['Yannis', 'Vera']); assert.ok(a.green > 3, 'green cloth'); assert.equal(a.packs, 0, 'no rucksacks at home');
  assert.equal(a.sky, 'qwantani_dusk_2'); assert.ok(a.gun > 0.97, 'empty hands'); assert.equal(a.hud, 'hidden'); assert.match(a.song, /^folk-/); assert.deepEqual(a.settings, ['simoun', 'raid'], 'your own map stays in the settings');


  // what you did shows (98l): the guns in the stash by kind and model, a cloth for each place freed, a loaf for two meals; and other saves
  const y = await page.evaluate(() => {
    const c = EFC_FOLK.c, w = (o) => ({ world: { clock: { day: 12 }, settlements: {} }, ...o });
    return {
      guns: EFC_YARD.guns.map((g) => g.id), cloth: EFC_YARD.cloths.map((o) => o.userData.name), loaves: EFC_YARD.loaves, free: efcYardFreed(c), meals: efcYardMeals(c), noModel: Object.values(EFC_YARD.kinds).filter((id) => (efcItemDef(id) || {}).kind !== 'weapon'),
      up: EFC_YARD.guns.map((q) => { const b = new THREE.Box3().setFromObject(q.g, true); return [b.min.y - gy0(EFC_YARD.rack.x, 24), b.max.y - b.min.y, b.max.x - b.min.x]; }), places: Object.fromEntries(Object.entries(EFC_YARD.places)),
      none: [efcYardGuns(null), efcYardFreed(null), efcYardMeals(null)], many: efcYardGuns(w({ stash: { ak74: 400, svd: 1, pkm: 9, medkit: 50 } })), lost: efcYardFreed(w({ world: { clock: { day: 3 }, settlements: { korfos: { owner: 'invader' }, vrisi: { owner: 'invader' } } } })), stale: efcYardMeals(w({ world: { clock: { day: 20 }, settlements: { vrisi: { provisions: { week: 1, food: 0 } } } } })),
    };
  });
  assert.equal(y.guns.length, 12); for (const id of ['w_ak47', 'w_ak74m', 'w_mp5', 'w_svd', 'w_mosin']) assert.ok(y.guns.includes(id), `${id} stands in the rack: ${y.guns}`);
  for (const [lo, h, w] of y.up) assert.ok(lo > 0.05 && lo < 0.3 && h > 0.35 && h < 1.5 && w < 0.45, `upright on the plank: ${lo}, ${h}, ${w}`);
  assert.deepEqual(y.cloth.sort(), ['Khorava', 'Marezha', 'Myrtia']); assert.deepEqual([y.meals, y.loaves], [15, 8]); assert.deepEqual(y.noModel, []);
  assert.deepEqual(y.none, [[], [], 8], 'no campaign: Lithia and Vrisi feed the founders'); assert.equal(y.many.length, 12); assert.ok(y.many.includes('w_svd'), 'every kind is there'); assert.deepEqual(y.lost, []); assert.equal(y.stale, 8, 'a new week');
  const isle = [...readFileSync(new URL('../../../island/map/island.js', import.meta.url), 'utf8').split('export const SETTLEMENTS')[1].split('];')[0].matchAll(/id: '([\w-]+)',\s*name: '(\w[\w ]*)'[^}]*?kind: '(\w+)',\s*faction: '(\w+)'/g)].filter((m) => m[3] !== 'camp');
  assert.deepEqual(y.places, Object.fromEntries(isle.map((m) => [m[1], [m[2], m[4]]])), 'the island has the same places');

  // walking works, the gun keys do nothing
  await key('KeyW'); await step(2); await key('KeyW', 'keyup');
  for (const k of ['KeyG', 'Digit1', 'Digit2', 'Tab', 'KeyR', 'KeyV', 'KeyT', 'KeyQ', 'KeyI', 'KeyB', 'KeyY', 'KeyX', 'KeyN']) { await key(k); await step(0.1); await key(k, 'keyup'); }
  const b = await page.evaluate((from) => ({ d: Math.hypot(PL.ent.pos.x - from[0], PL.ent.pos.z - from[2]), busy: !!efcCall('ui:busy'), nade: PL.nadeState, state: MATCH.state, gun: VM.lower, hp: efcFilter('damage', 50, PL.ent, null, null, false) }), a.at);
  assert.ok(b.d > 4, `walked ${b.d} m`); assert.deepEqual([b.busy, b.nade, b.state, b.hp], [false, null, 'playing', 0]); assert.ok(b.gun > 0.97);

  // look at Lena: her name and home; F, and she says something true; two by the fire talk when you come near
  const c = await page.evaluate(() => {
    const L = EFC_FOLK.list, e = L.find((q) => q.name === 'Lena'), look = (p) => { const q = PL.ent.pos; PL.yaw = Math.atan2(-(p.x - q.x), -(p.z - q.z)); PL.pitch = Math.atan2(p.y - q.y - 1.62, Math.hypot(p.x - q.x, p.z - q.z)); };
    PL.ent.pos.copy(efcDefFloor(28.6, 20.2)); for (let i = 0; i < 10; i++) { look(e.model.J[J_CHE]); matchTick(1 / 30, true); }
    const prompt = document.querySelector('.efc-home-p.show')?.textContent; efcBanterClear(); EFC_BANTER.log = [];
    document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', bubbles: true })); matchTick(1 / 30, true); const said = EFC_BANTER.log.slice(); EFC_BANTER.log = [];
    const lines = L.flatMap((q) => efcFolkLines(q).map((t) => [q.name, t]));
    PL.ent.pos.copy(efcDefFloor(9.4, 13.6)); for (let i = 0; i < 30 * 30; i++) matchTick(1 / 30, false);
    return { prompt, said, lines, self: L.map((q) => efcFolkSelf(q)), chat: EFC_BANTER.log };
  });
  assert.equal(c.prompt, 'FLena from Vrisi'); assert.deepEqual(c.said.map((s) => [s.who, s.text]), [['Lena from Vrisi', 'Two more days on my back.']]);
  { const own = c.self.flat(); assert.ok(c.self.every((l) => l.length >= 3), 'everybody has lines of their own'); assert.equal(new Set(own).size, own.length, 'and no two people share one: ' + own.join(' | ')); }
  assert.ok(c.lines.some(([, t]) => /Vera/.test(t)) && !c.lines.some(([, t]) => /Yannis|undefined|NaN/.test(t)), JSON.stringify(c.lines));
  assert.ok(c.lines.some(([, t]) => t === 'Patrols in the hills again. Closer.'), 'the watch at the gate has heard it');
  assert.ok(c.chat.length >= 2 && new Set(c.chat.map((x) => x.who)).size === 2, `two people talk by the fire: ${JSON.stringify(c.chat)}`);

  // M: home at once, nothing changed, and the ridge is itself again for a raid
  await key('KeyM');
  const d = await page.evaluate(async () => {
    const r = { went: EFC_HOME.went, state: MATCH.state, on: EFC_HOME.on, folk: EFC_FOLK.list.length, diff: JSON.parse(STORE()).filter(([k, v]) => !JSON.parse(BEFORE).some(([a, b]) => a === k && b === v)).map((x) => x.join('=').slice(0, 300)), body: document.body.classList.contains('efc-home'), left: scene.children.filter((o) => /^camp /.test(o.name)).length, ready: mapReady('elatos') };
    await mapEnsure('elatos'); return { ...r, sky: MAP_DEFS.elatos.skyPhoto.key, ins: MAP_DEFS.elatos.efc.extracts.length, built: EFC_HOME.built, green: EFC_CAMP.flags };
  });
  assert.deepEqual([d.went, d.state, d.on, d.folk, d.body, d.left, d.ready], ['island', 'menu', false, 0, false, 0, false]);
  assert.deepEqual(d.diff, [], 'the save and the stash are as they were');
  assert.equal(d.sky, 'kloofendal_misty_morning'); assert.ok(d.ins > 0 && !d.built); assert.equal(d.green, 0, 'the Occupier banners are back');
  assert.deepEqual(errors, []);
  console.log('test-loya-home ok');
} finally { await browser.close(); }
