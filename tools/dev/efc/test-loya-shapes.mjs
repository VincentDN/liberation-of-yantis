// LoYa: every soldier has the same fields in the same order for the whole raid (89v-efc-loya-shapes.js), which is what keeps reading them quick.
// Plays two large battles without drawing and names every field that came or went after a man was made. Run after python3 build.py: node tools/dev/efc/test-loya-shapes.mjs [battle ...]
import { openGame, launchEfcBrowser } from './harness.mjs';
const ids = process.argv.slice(2); if (!ids.length) ids.push('suburbs', 'crossroads');
let bad = 0; const ok = (v, t, x = '') => { console.log(v ? 'ok  ' : 'FAIL', t, v ? '' : JSON.stringify(x)); if (!v) bad++; };
await Promise.all(ids.map(async (id) => {
  const { browser, page, errors } = await openGame({ noMap: true, browser: await launchEfcBrowser(['--mute-audio']), w: 320, h: 180, settings: { quality: 'low', dynres: false } });
  try {
    await page.evaluate((id) => { Math.random = efcRng(7); LOCK.fallback = true; EFC_CORE2.on = false; EFC_BATTLE_FIGHT.wait = 3; efcBattleStart(id, 'large'); }, id);
    await page.waitForFunction(() => MATCH.state === 'playing', null, { timeout: 300000, polling: 300 });
    const r = await page.evaluate(() => {
      window.requestAnimationFrame = () => 1; EFC_DEV.health = true; if (efcConvoyMap()) EFC_AMB.goAt = 0;
      const me = PL.ent; let T = performance.now();
      for (let i = 0; i < 1800 && MATCH.state === 'playing'; i++) {
        matchTick(1 / 30, false);
        if (i % 60 === 0) { const f = efcBattleFoes().find((b) => b.alive); if (f) me.pos.copy(f.pos).x += 6; }
      }
      const men = entities.filter((e) => !e.isPlayer && e.model), list = (o) => { const L = new Map(); for (const x of o) { const k = Object.keys(x).join(' '); L.set(k, (L.get(k) || 0) + 1); } return [...L].sort((a, b) => b[1] - a[1]).map((q) => [q[0].split(' '), q[1]]); };
      const say = (L, born) => ({ layouts: L.length, came: [...new Set(L.flatMap((q) => q[0].filter((k) => !born.has(k))))], order: L.length > 1 && L.slice(1, 4).map((q) => { const i = q[0].findIndex((k, j) => k !== L[0][0][j]); return [q[1], q[0][i], L[0][0][i]]; }) });
      const b = makeBot(1, 0), man = new Set(Object.keys(b)), model = new Set(Object.keys(b.model)); entities.pop(); efcSoldierDrop(b.model);
      return { n: men.length, dead: men.filter((e) => e.deaths).length, man: say(list(men), man), model: say(list(men.map((e) => e.model)), model) };
    });
    ok(r.n > 40 && r.dead > 5, `${id}: a real fight`, r); ok(r.man.layouts === 1 && !r.man.came.length, `${id}: one layout for ${r.n} men`, r.man); ok(r.model.layouts === 1 && !r.model.came.length, `${id}: one layout for their models`, r.model); ok(!errors.length, `${id}: no errors`, errors.slice(0, 3));
  } finally { await browser.close(); }
}));
console.log(bad ? bad + ' FAILED (a field put on a soldier or his model later belongs in EFC_SHAPE, 89v-efc-loya-shapes.js; one on his model in SOLDIER_STATE, 06g-body.js)' : 'all ok'); process.exit(bad ? 1 : 0);
