// The large test battles of the developer menu (99z, 99za, 99zb): every one starts with the soldiers it promises, both sides fight, nothing of the
// campaign, stash or weapon progress changes on disk or in the page, and every way out leads back to the list. node test-loya-battles.mjs [battle ids or 'win']
import { openGame } from './harness.mjs';
const only = process.argv.slice(2), SIZE = process.env.SIZE || 'heavy', SECS = +(process.env.SECS || 70);
const campaign = { version: 1, day: 9, allies: 3, band: { fighters: { player: { name: 'Lead', level: 4, perks: { slowmo: 1 }, cosmetics: { hat: 'beanie' } }, mila: { name: 'Mila', class: 'marksman' } } }, stash: { ammo: 3 } };
const { browser, page, errors } = await openGame({ noMap: true, w: 640, h: 360, init: `try{localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(campaign))}); localStorage.setItem('loya-missing-voice','2'); localStorage.setItem('loya-left','{"opId":"waits"}'); localStorage.setItem('loya-result','{"opId":"waits","xp":5}')}catch(e){}` });
let bad = 0; const ok = (c, t, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + t, c ? '' : x); if (!c) bad++; };
await page.evaluate(() => {
  efcCall('stash:setFreeKit', false); LOCK.fallback = true;
  window.DISK = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!/dc_settings|dc_gpu|loya-dev|loya-volume|dc_perf/.test(k)) o[k] = localStorage.getItem(k); } return JSON.stringify(Object.entries(o).sort()); };
  window.PAGE = () => JSON.stringify([efcCall('stash:get'), ARS.wxp, ARS.k, ARS.h, ARS.px, ARS.ch, ARS.chMaps, EFC_ALLY.volunteers, Settings.map, EFC.loya.op, EFC_LOYA_RAID.op]);
  window.RUN = (s) => { for (let i = 0; i < s * 30 && MATCH.state === 'playing' && !EFC_LOYA_RAID.result; i++) matchTick(1 / 30, false); };
  window.LIVE = () => efcBattleFoes().length;
  arsSave(); EFC_DEV.taps = 0;
});
const before = await page.evaluate(() => ({ disk: DISK(), page: PAGE(), bots: entities.length }));
const same = async (t) => { const now = await page.evaluate(() => ({ disk: DISK(), page: PAGE() })); ok(now.disk === before.disk, t + ': nothing on disk changed', now.disk.slice(0, 600)); ok(now.page === before.page, t + ': nothing in the page changed', now.page.slice(0, 900) + '\n' + before.page.slice(0, 900)); };
// the menu: seven taps, then the list
await page.evaluate(() => { for (let i = 0; i < 7; i++) $('efcBuild').click(); });
const list = await page.evaluate(() => ({ open: $('efcDevMenu').open, ids: [...document.querySelectorAll('#efcBattles [data-battle]')].map((b) => b.dataset.battle), wide: $('efcDevMenu').scrollWidth <= $('efcDevMenu').clientWidth }));
ok(list.open && list.ids.length === 6 && list.wide, 'seven taps open the list of six battles', JSON.stringify(list));
let first = true;
for (const id of only.length ? only.filter((x) => x !== 'win') : list.ids) {
  if (first) await page.evaluate(([id, size]) => { document.querySelector(`#efcBattles [data-size="${size}"]`).click(); document.querySelector(`#efcBattles [data-battle="${id}"]`).click(); }, [id, SIZE]);
  else await page.evaluate(([id, size]) => { $('efcDevMenu').close(); efcBattleStart(id, size); }, [id, SIZE]);
  await page.waitForFunction(() => MATCH.state === 'playing', null, { timeout: 600000, polling: 300 });
  const s = await page.evaluate(() => {
    const op = EFC_LOYA_RAID.op, S = efcBattleSize(), r = { map: MAPL.id, foes: EFC_DEF.on ? EFC_DEF.men - S.men + S.foes : LIVE() + EFC_AMB.held.length, want: S.foes, rebels: EFC_ALLY.on.filter((b) => b.alive && !b.off).length, wantR: 4 + S.more, squads: EFC_BATTLE_FIGHT.squads.length, armour: !!EFC_ARM.V || !!EFC_DEF.car || !!(EFC_AMB.veh && EFC_AMB.veh.apc), gun: curW().def.key, res: EFC.inv.slots.primary && EFC.inv.slots.primary.mods, bag: EFC.inv.bag.map((i) => i.id + 'x' + i.n), near: Math.min(...efcBattleFoes().map((b) => b.pos.distanceTo(PL.ent.pos))), tier: efcRespTier(), perks: efcCall('loya:perkRank', 'slowmo'), way: op.defend ? 'defence' : op.op };
    r.apart = EFC_ALLY.on.filter((b, i) => EFC_ALLY.on.some((o, j) => j > i && o.pos.distanceTo(b.pos) < 0.4)).length;
    if (window.EFC_BATTLE_SHOT) return r; return r;
  });
  console.log(id, JSON.stringify(s));
  ok(Math.abs(s.foes - s.want) <= 1 && s.rebels === s.wantR, `${id}: ${s.wantR} rebels with you against ${s.want}`, JSON.stringify(s)); ok(s.tier === 3, `${id}: the late game's response`);
  if (process.env.SHOT) { await page.evaluate(() => { window.__raf = 1; for (let i = 0; i < 2; i++) { updateShadows(); updatePostFx(); renderFrame(0); } }); await page.screenshot({ path: `${process.env.SHOT}/${id}-start.jpg`, type: 'jpeg', quality: 85, timeout: 300000 }); }
  // (the squads set off after 20 s and the first Occupier falls 45 to 70 s in, once not in 110 s on GitHub: up to 110 s longer when none has yet)
  const f = await page.evaluate((secs) => {
    const t0 = performance.now(), ms = []; EFC_DEV.health = true; PL.ent.alive = true; const start = EFC_ALLY.on.map((b) => b.pos.clone()); let peak = 0, field = 0;
    if (efcConvoyMap()) { EFC_AMB.goAt = 0; }
    for (let i = 0; (i < secs * 30 || (!EFC_BATTLE_FIGHT.fallen && i < (secs + 110) * 30)) && MATCH.state === 'playing' && !EFC_LOYA_RAID.result; i++) { const a = performance.now(); matchTick(1 / 30, false); ms.push(performance.now() - a); if (i % 30 === 0) { field = Math.max(field, LIVE()); peak = Math.max(peak, entities.filter((e) => e.alive && !e.off).length); } }
    ms.sort((a, b) => a - b);
    return { t: MATCH.time | 0, field, cap: efcBattleMen() || EFC_DEF.men, go: EFC_BATTLE_FIGHT.go, fallen: EFC_BATTLE_FIGHT.fallen, rebelsDown: EFC_ALLY.on.filter((b) => !b.alive).length, moved: EFC_ALLY.on.filter((b, i) => b.efcAlly.from && b.pos.distanceTo(start[i]) > 8).length, foes: LIVE(), come: EFC_DEF.on ? efcDefLeft() : efcBattleToCome(), esc: efcCall('esc:level'), peak, tick: { mean: +(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(1), p95: +ms[Math.floor(ms.length * 0.95)].toFixed(1), max: +ms[ms.length - 1].toFixed(1) }, line: [...document.querySelectorAll('#efcObj div, #efcAmbObj div')].map((d) => d.textContent) };
  }, id === 'marezha' ? SECS + 60 : id === 'column' ? SECS + 20 : SECS);
  console.log(id, 'fight', JSON.stringify(f));
  ok(f.field <= f.cap, `${id}: never more of them at once than the size says`, JSON.stringify(f));
  ok(f.fallen > 0, `${id}: the squads fight without you`, JSON.stringify(f));
  if (process.env.SHOT) { await page.evaluate(() => { for (let i = 0; i < 2; i++) { updateShadows(); updatePostFx(); renderFrame(0); } }); await page.screenshot({ path: `${process.env.SHOT}/${id}-fight.jpg`, type: 'jpeg', quality: 85, timeout: 300000 }); }
  await page.evaluate(() => { EFC_DEV.health = false; });
  if (first) { // killed, the summary, the same again; then out by the pause menu
    await page.evaluate(() => { EFC.cfg.downedOff = true; for (let i = 0; i < 40 && !EFC_LOYA_RAID.result; i++) { PL.ent.protT = 0; applyDamage(PL.ent, 9999, entities.find((b) => b.squad === 'w'), 'test'); for (let k = 0; k < 60 && !EFC_LOYA_RAID.result; k++) matchTick(1 / 30, false); } });
    const sum = await page.evaluate(() => ({ s: !!EFC_SUM.s, again: $('efcSumAgain').textContent, other: $('efcSumHide').textContent, shown: !$('efcSumHide').classList.contains('hidden'), t: $('efcSum').innerText }));
    ok(sum.s && sum.again === 'Fight again' && sum.other === 'Choose another battle' && sum.shown, 'the summary offers the same battle and the list', JSON.stringify(sum)); console.log(sum.t.replace(/\s+/g, ' '));
    const t0 = Date.now(); await page.evaluate(() => $('efcSumAgain').click());
    await page.waitForFunction(() => MATCH.state === 'playing' && !EFC_SUM.s && MATCH.time < 60, null, { timeout: 600000, polling: 300 }); console.log('again after', Date.now() - t0, 'ms');
    ok(await page.evaluate((id) => EFC_BATTLE.on && EFC_LOYA_RAID.op.battle === id && EFC_LOYA_RAID.op.volunteers.length === EFC_ALLY.on.length - 4, id), 'the same battle runs again');
    ok(await page.evaluate(() => { const a = EFC_BATTLE_FIGHT.squads.flatMap((q) => q.men), n = efcAllyOrder({ type: 'hold' }, null); return n === 4 && a.every((b) => !b.efcAlly.own) && efcAllyOrder({ type: 'follow' }, [a[0]]) === 1 && a[0].efcAlly.own === true; }), 'Everyone means your four; one you point at is yours');
    await page.evaluate(() => { pauseGame(); efcQuitAsk(); }); console.log(await page.evaluate(() => $('efcQuitWhy').textContent));
  } else await page.evaluate(() => { pauseGame(); efcQuitAsk(); });
  await page.evaluate(() => $('efcQuitGo').click()); await page.waitForTimeout(400);
  const out = await page.evaluate(() => ({ url: location.pathname.split('/').pop(), state: MATCH.state, open: $('efcDevMenu').open, on: EFC_BATTLE.on, bots: entities.length, screen: UI.screen }));
  ok(/^(index.html)?$/.test(out.url) && out.state === 'menu' && out.open && !out.on && out.bots <= before.bots, `${id}: leaving opens the list, and the added soldiers are gone`, JSON.stringify([out, before.bots]));
  await same(id); first = false;
}
// a won one ends by itself
if (!only.length || only.includes('win')) {
  await page.evaluate(() => { $('efcDevMenu').close(); efcBattleStart('suburbs', 'heavy'); }); await page.waitForFunction(() => MATCH.state === 'playing', null, { timeout: 600000, polling: 300 });
  const w = await page.evaluate(() => { EFC_DEV.health = true; for (let i = 0; i < 400 && !EFC_LOYA_RAID.result; i++) { for (const b of efcBattleFoes()) { b.protT = 0; applyDamage(b, 9999, PL.ent, 'test'); } RUN(1); } EFC_DEV.health = false; return { title: $('efcSumTitle').textContent, down: EFC_BATTLE_FIGHT.fallen, t: MATCH.time | 0, sum: !!EFC_SUM.s }; });
  ok(w.sum && w.title === 'Battle won' && w.down >= 40, 'with everybody down the battle is won and ends', JSON.stringify(w));
  await page.evaluate(() => $('efcSumHide').click()); await page.waitForTimeout(400); await same('after a win');
}
// afterwards the game writes again, and a Quick raid is an ordinary one
ok(await page.evaluate(() => { localStorage.setItem('loya-probe', '1'); const r = localStorage.getItem('loya-probe') === '1'; localStorage.removeItem('loya-probe'); return r && localStorage.getItem('loya-probe') === null; }), 'storage works again after a battle');
ok(!errors.length, 'no errors', errors.slice(0, 4).join('\n')); console.log(bad ? bad + ' FAILED' : 'battles ok'); await browser.close(); process.exit(bad ? 1 : 0);
