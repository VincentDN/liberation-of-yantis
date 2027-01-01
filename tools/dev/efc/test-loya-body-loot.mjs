// LoYa raid: every Warden body carries at least one health item and the gun he fought with (Vincent, 11 Dec 2026).
// Kills every Warden of a raid through applyDamage (plain, elite, Marksman, shield) plus one with the execution pistol drawn.
import { openGame } from './harness.mjs';

const fails = [], ok = (c, m, i) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (i !== undefined ? ' ' + JSON.stringify(i) : '')); if (!c) fails.push(m); };
const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
const r = await page.evaluate(() => {
  EFC.loya.test = true; EFC_LOYA_RAID.test = true;
  if (MATCH.state !== 'menu') toMenu('main');
  efcCall('loya:start', { op: { id: 'bl', map: 'claudov', op: 'depot', seed: 11, rebel: { name: 'Teo' } } });
  LOCK.fallback = true; startMatch({});
  for (let i = 0; i < 30; i++) matchTick(1 / 30, false);
  const bodies = [], real = EFC.services['world:body'];
  efcProvide('world:body', (p, items, name) => { bodies.push({ items, name }); return real && real(p, items, name); });
  const me = PL.ent, ws = entities.filter((e) => e.squad === 'w' && e.alive && !e.off), out = [];
  ws.forEach((w, i) => {
    let gun = w.weapon.key;
    if (i === 0) { // dies with the execution pistol out: the body still drops his long gun
      w.efcExec = { saved: { weapon: w.weapon, arms: w.arms } }; w.weapon = WEAPONS.m9; w.arms = makeArms([WEAPONS.m9], 1);
    }
    const rounds = (i === 0 ? w.efcExec.saved.arms : w.arms).slots[0].mag = i % 3;
    const n = bodies.length;
    applyDamage(w, 9999, me, 'test', true, new V3(0, 0, -1));
    const b = bodies[n];
    out.push({ name: w.name, elite: !!w.efcElite, mk: !!w.efcMarksman, gun, rounds, dead: !w.alive, parts: gun.split('~').slice(1).join('.').split('.').filter((k) => k && !k.startsWith('paint_')).sort().join(),
      guns: b ? b.items.filter((x) => x.id.startsWith('w_')).map((x) => [x.id, x.mag, !!x.mods, ((x.mods || {}).parts || []).map((k) => k.slice(5)).sort().join()]) : null,
      med: b ? b.items.filter((x) => efcItemDef(x.id).kind === 'med').map((x) => x.id) : null });
    if (i === 0) w.efcExec = null;
  });
  return out;
});
console.log(JSON.stringify(r));
ok(r.length >= 4 && r.every((x) => x.dead), 'every Warden of the raid killed (' + r.length + ')');
ok(r.every((x) => x.med && x.med.length >= 1), 'every body carries at least one health item');
ok(r.every((x) => x.guns && x.guns.length === 1 && x.guns[0][0] === 'w_' + x.gun.split('~')[0] && x.guns[0][3] === x.parts), 'every body drops the gun its Warden fought with', r.filter((x) => !(x.guns && x.guns[0] && x.guns[0][0] === 'w_' + x.gun.split('~')[0] && x.guns[0][3] === x.parts)));
ok(r.every((x) => x.guns && x.guns[0][1] === x.rounds ), 'with his parts on it and the rounds left in it');
ok(r[0].guns && r[0].guns[0][0] !== 'w_m9', 'a Warden killed with the execution pistol drawn drops his long gun');
console.log('elites: ' + r.filter((x) => x.elite).length + ', marksman: ' + r.filter((x) => x.mk).length);
ok(!errors.length, 'no page errors', errors.slice(0, 3));
await browser.close();
console.log(fails.length ? 'FAILED ' + fails.length : 'ALL PASS');
process.exit(fails.length ? 1 : 0);
