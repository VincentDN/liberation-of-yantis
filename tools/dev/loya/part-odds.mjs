// U63: how often a raid holds an attachment: every container of each map and six bodies, rolled 250 times with the built game's own tables.
// node tools/dev/loya/part-odds.mjs [map,map...]   (all sixteen maps: about a minute and a half)
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';
const maps = (process.argv[2] || 'claudov,convoy,elatos,embruns,floreal,foret,givre,lotissement,meltem,outpost,river,roadblock,sable,simoun,tephra,village').split(',');
const browser = await launchEfcBrowser(['--mute-audio']), queue = maps.slice(), per = {}; let info;
await Promise.all([0, 1, 2].map(async () => {
  for (let map; (map = queue.shift());) {
    const { page } = await openGame({ browser, settings: { map, mode: 'raid' } });
    const r = await page.evaluate((map) => {
      if (!MAPS.some((m) => m.id === map)) return { bad: MAPS.map((m) => m.id) };
      EFC.loya.test = true; EFC_LOYA_RAID.test = true;
      const op = { id: 's', region: 'oros', op: 'checkpoint', map, night: false, seed: 42, rebel: { id: 'player', name: 'L', perks: {} }, allies: [] };
      efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({});
      const fit = {}, goes = (gun, id) => (fit[id] ??= !!efcCall('weaponmods:fit', gun, id)), tables = {}; for (const m of efcCall('map:data').containers) { const t = m.table || m.kind; tables[t] = (tables[t] || 0) + 1; }
      const isPart = (it) => EFC_ITEMS[it.id].kind === 'part' || !!EFC_MOD_PARTS[it.id], ids = {}, N = 250, rng = efcRng(7), gun = { id: 'w_ak47', n: 1, mag: 30, res: 0 };
      let all = 0, any = 0, fits = 0; const from = {};
      for (let i = 0; i < N; i++) {
        let n = 0, f = 0; const add = (t, L) => { for (const it of L) { const P = [it, ...(it.mods?.parts || []).map((id) => ({ id }))].filter(isPart); for (const p of P) { n++; ids[p.id] = (ids[p.id] || 0) + 1; from[t] = (from[t] || 0) + 1 / N; if (goes(gun, p.id)) f = 1; } } };
        for (const [t, k] of Object.entries(tables)) for (let j = 0; j < k; j++) add(t, efcCall('loot:roll', t, rng));
        for (let j = 0; j < 6; j++) add('body', efcCall('loot:roll', 'warden', rng, { weapon: 'ak47' }));
        all += n; any += n > 0; fits += f;
      }
      return { tables, all: all / N, any: any / N, fits: fits / N, from, ids: Object.fromEntries(Object.entries(ids).map(([k, v]) => [k, v / N])), parts: efcCall('weaponmods:parts').map((d) => [d.id, d.name, d.value]) };
    }, map);
    await page.context().close(); if (r.bad) { console.log(map, 'unknown; maps are', r.bad.join(' ')); continue; }
    per[map] = r; info = r.parts;
    console.log(`${map.padEnd(12)} ${JSON.stringify(r.tables)}  parts a raid ${r.all.toFixed(2)}, at least one ${Math.round(r.any * 100)}%, one that fits an AKMS ${Math.round(r.fits * 100)}%  from ${Object.entries(r.from).map(([k, v]) => k + ' ' + v.toFixed(2)).join(', ')}`);
  }
}));
await browser.close();
const M = Object.values(per), mean = info.map(([id, name, value]) => [name, value, M.reduce((a, r) => a + (r.ids[id] || 0), 0) / M.length]).sort((a, b) => a[2] - b[2]);
console.log(`${info.length} parts; found nowhere: ${mean.filter((m) => !m[2]).map((m) => m[0]).join(', ') || 'none'}`);
console.log('rarest: ' + mean.slice(0, 8).map((m) => `${m[0]} (${m[1]}) 1 in ${Math.round(1 / m[2])} raids`).join('; '));
console.log('commonest: ' + mean.slice(-5).map((m) => `${m[0]} (${m[1]}) 1 in ${Math.round(1 / m[2])} raids`).join('; '));
