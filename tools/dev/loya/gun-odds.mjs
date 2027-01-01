// FG2 (docs/loya/GUNS.md): which guns a raid holds. Every container of each map, rolled 200 times with the built game's own tables, and what the men of
// each response carry, drawn 400 times. Fails when a gun that is gone (18s) turns up anywhere. node tools/dev/loya/gun-odds.mjs [map,map...]
import { openGame } from '../efc/harness.mjs';
const { browser, page } = await openGame({ args: ['--mute-audio'] });
const maps = process.argv[2] ? process.argv[2].split(',') : await page.evaluate(() => Object.keys(MAP_DEFS).filter((m) => MAP_DEFS[m].efc && MAP_DEFS[m].efc.containers));
const per = {}; let bad = 0, men = null;
for (const map of maps) {
  {
    const r = await page.evaluate(([map, draw]) => {
      const tables = {}, N = 200, rng = efcRng(11), n = {}, gone = new Set(), ok = new Set(['w_ak47', 'w_stg44', 'w_mp5', 'w_ppsh41', 'w_vector', 'w_mosin', 'w_m82', 'w_pkm', 'w_rem870', 'w_m9', 'w_revolver']);
      for (const m of MAP_DEFS[map].efc.containers) { const t = m.table || m.kind; tables[t] = (tables[t] || 0) + 1; }
      const see = (it) => { const d = efcItemDef(it.id); if (!d || d.kind !== 'weapon') return null; if (!ok.has(it.id)) gone.add(it.id); return efcItemTitle(it); };
      for (let i = 0; i < N; i++) for (const [t, k] of Object.entries(tables)) for (let j = 0; j < k; j++) for (const it of efcCall('loot:roll', t, rng)) { const g = see(it); if (g) n[g] = (n[g] || 0) + 1 / N; }
      const men = !draw ? null : [0, 1, 2, 3, 'elite'].map((t) => { // through the body he leaves, so the gun and its parts are the real ones
        const c = {}; for (let i = 0; i < 400; i++) { const k = efcPickW(rng, t === 'elite' ? EFC_ARMS_ELITE : EFC_ARMS_BY[t])[1], def = efcArmDef(k), it = efcCall('loot:roll', 'warden', rng, { weapon: def.key, mag: 3 }).find((x) => efcItemDef(x.id).kind === 'weapon'), g = it && see(it);
          if (!it || (efcCall('weaponmods:definition', it) || WEAPONS[it.id.slice(2)]) !== def || it.mag !== 3) gone.add('body of ' + k); c[g] = (c[g] || 0) + 1 / 4; } return [t, c]; });
      return { tables, n, gone: [...gone], men };
    }, [map, map === maps[0]]);
    per[map] = r; men = r.men || men; if (r.gone.length) bad++;
    console.log(`${map.padEnd(12)} guns in containers ${Object.values(r.n).reduce((a, b) => a + b, 0).toFixed(1)}  ${Object.entries(r.n).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')}${r.gone.length ? '  GONE OR WRONG: ' + r.gone.join(' ') : ''}`);
  }
}
await browser.close();
const all = {}; for (const r of Object.values(per)) for (const [k, v] of Object.entries(r.n)) all[k] = (all[k] || 0) + v / maps.length;
console.log(`average raid ${Object.values(all).reduce((a, b) => a + b, 0).toFixed(1)}: ${Object.entries(all).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v >= 0.4 ? v.toFixed(1) : '1 in ' + Math.round(1 / v)}`).join(', ')}`);
for (const [t, c] of men || []) console.log(`${t === 'elite' ? 'elite post' : 'response ' + t}: ${Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(0)}%`).join(', ')}`);
process.exit(bad ? 1 : 0);
