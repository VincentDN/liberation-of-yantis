// The camp shows the day (98m3, GREATEST.md W73): &wx= gives it the island's rain or fog in evening light, with a roof over the fire in the rain;
// whoever was hurt in the last day lies with a white bandage and has a friend by the bed; whoever just joined sits by the fire with a rucksack
// on; they say so. A quiet evening has none of it, and the map is dry again afterwards.
// Headless, muted. python3 build.py; node tools/dev/efc/test-loya-home-day.mjs [settlement:weather ...]
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
import { homeDaySave, homeSave } from './loya-home-save.mjs';
const list = process.argv.slice(2).length ? process.argv.slice(2) : ['oros-camp:rain', 'lithia:fog', 'fort-orion:rain', 'pelekas:quiet'];
for (const [at, wx] of list.map((a) => a.split(':'))) {
  const browser = await launchEfcBrowser(['--mute-audio']), quiet = wx === 'quiet', save = quiet ? homeSave() : homeDaySave();
  try {
    const { page, errors } = await openGame({ browser, hash: `#camp=The%20camp&at=${at}${quiet ? '' : `&wx=${wx}`}`, noMap: true, settings: { map: 'simoun' }, init: `localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(save))});` });
    await page.waitForFunction(() => MATCH.state === 'playing' && EFC_HOME.on && efcRaidLive(), null, { timeout: 200000, polling: 200 });
    const r = await page.evaluate(() => {
      EFC.loya.test = true; window.requestAnimationFrame = () => 0; for (let i = 0; i < 20; i++) matchTick(1 / 30, false);
      const L = EFC_FOLK.list, D = EFC_DAY.now, F = EFC_FOLK.fire, of = (e) => (e ? e.p.name : null), look = (e) => SKINS[efcFolkSkin(e.p)], bed = L.find((e) => e.pose === 'bedside'), pat = D.patient && L.find((e) => e.p === D.patient);
      return {
        wx: efcWxNow(), roof: ceilingAbove(F.x, F.z, gy0(F.x, F.z) + 1, 0.1) < 20, n: L.length, bandaged: L.filter((e) => look(e).loya.bandana.shape === 'wrap' && look(e).gear.band === EFC_DAY.bandage[1]).map(of).sort(),
        packs: L.filter((e) => look(e).loya.backpack.shape !== 'none').map((e) => [of(e), e.by]), friend: of(bed), far: bed && Math.hypot(bed.pos.x - pat.pos.x, bed.pos.z - pat.pos.z), inBed: pat && !!pat.bed,
        says: Object.fromEntries(L.map((e) => [of(e), efcFolkLines(e)[0]])), twice: new Set(L.map((e) => `${e.pos.x},${e.pos.z}`)).size,
      };
    });
    assert.equal(r.n, 11); assert.equal(r.twice, 11, 'nobody shares a spot'); assert.equal(r.wx, quiet ? 'clear' : wx); assert.equal(r.roof, wx === 'rain');
    if (quiet) assert.deepEqual([r.bandaged, r.packs, r.friend], [[], [], null]);
    else {
      assert.deepEqual(r.bandaged, ['Josip', 'Sara']); assert.deepEqual(r.packs, [['Luka', true], ['Eleni', true]]);
      assert.equal(r.friend, 'Niko', 'one of those who were there'); assert.ok(r.inBed && r.far < 1.6, `by the bed: ${r.far}`);
      assert.equal(r.says.Sara, 'They carried me home from Khorava.'); assert.match(r.says.Niko, /was hit right beside me/); assert.equal(r.says.Eleni, 'My first night here.'); assert.equal(r.says.Luka, 'My second night here.');
      assert.ok(Object.values(r.says).includes('Luka is new. Make some room.'));
    }
    const out = await page.evaluate(async () => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM', bubbles: true })); await mapEnsure(EFC_HOME.map); return [efcWxNow(), EFC_WX.kind, EFC_WX.map, EFC_HOME.built];
    });
    assert.deepEqual(out, ['clear', 'clear', null, false]); assert.deepEqual(errors, []); console.log(`test-loya-home-day ${at} ${wx} ok`);
  } finally { await browser.close(); }
}
