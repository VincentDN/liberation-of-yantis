// Things to do in the camp (98m5, GREATEST.md W111): F at the gun rack opens the stash screen over the camp, the workbench opens from it, Back and
// Escape lead to the fire again with nothing loaded twice; F under the beam reads the names; F at the map table goes back to the island. A
// person you look at comes first. The campaign save is not written and nothing on the map screen's side moves. In every kind of camp.
// Headless, muted. python3 build.py; node tools/dev/efc/test-loya-home-do.mjs [settlement ...]
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
import { heightAt, SETTLEMENTS } from '../../../island/map/island.js';
import { homeSave } from './loya-home-save.mjs';
const browser = await launchEfcBrowser(['--mute-audio']), save = homeSave(), sites = process.argv.length > 2 ? process.argv.slice(2) : ['', 'pelekas', 'fort-orion', 'myrtia', 'lithia'];
try {
  for (const at of sites) {
    const { page, errors } = await openGame({ browser, hash: `#camp=Camp${at ? '&at=' + at : ''}`, noMap: true, settings: { map: 'simoun' }, init: `if (!localStorage.getItem('loya-campaign-v1')) localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(save))});` });
    await page.waitForFunction(() => MATCH.state === 'playing' && EFC_HOME.on && efcRaidLive(), null, { timeout: 400000, polling: 200 });
    await page.evaluate(() => {
      EFC.loya.test = true; window.requestAnimationFrame = () => 0; window.BEFORE = localStorage.getItem('loya-campaign-v1');
      window.press = (code) => { for (const type of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true })); };
      window.face = (x, z, lx, ly, lz) => { // from (x, z), looking at a point ly above the yard
        for (let i = 0; i < 12; i++) { const p = PL.ent.pos; p.copy(efcDefFloor(x, z)); p.x = x; p.z = z; PL.ent.vel.set(0, 0, 0); PL.yaw = Math.atan2(-(lx - x), -(lz - z)); PL.pitch = Math.atan2(gy0(EFC_FOLK.fire.x, EFC_FOLK.fire.z) + ly - p.y - 1.62, Math.hypot(lx - x, lz - z)); matchTick(1 / 30, true); }
        return document.querySelector('.efc-home-p.show')?.textContent || '';
      };
      window.shown = () => ({ state: MATCH.state, ui: !$('ui').classList.contains('hidden'), scr: UI.screen, vis: $('scr-hideout').getClientRects().length > 0, go: $('efcHoGo').getClientRects().length, title: $('scr-hideout').querySelector('h2').textContent, music: efcMenuMusicWant(), pr: getComputedStyle(document.querySelector('.efc-home-m')).display });
    });
    // the rack
    const a = await page.evaluate(() => {
      const K = EFC_YARD.rack, r = { t: MATCH.time, title: shown().title, prompt: face(K.x, K.z - 2, K.x, 0.8, K.z) }; r.near = face(K.x, K.z - 5, K.x, 0.8, K.z); face(K.x, K.z - 2, K.x + 0.2, 0.8, K.z);
      r.job = MAPL.jobId; r.folk = EFC_FOLK.list.length; r.at = PL.ent.pos.toArray(); r.time = MATCH.time; press('KeyF'); r.open = shown(); r.again = efcDoRack();
      r.guns = (efcCall('stash:get').items || []).findIndex((it) => efcCall('weaponmods:slots', it)?.length); const lo = efcCall('stash:get').loadout.slots; r.bench = r.guns >= 0 ? r.guns : Object.keys(lo).find((k) => lo[k] && efcCall('weaponmods:slots', lo[k])?.length);
      return r;
    });
    assert.equal(a.prompt, 'FGuns and loadout', at); assert.equal(a.near, '', 'not from five metres');
    assert.deepEqual(a.open, { state: 'menu', ui: true, scr: 'hideout', vis: true, go: 0, title: 'Guns and loadout', music: false, pr: 'none' }, at); assert.equal(a.again, false);
    if (!at) { // the workbench opens and closes from there, and Escape inside it does not lead to the fire
      const b = await page.evaluate((i) => { const ok = efcCall('weaponmods:open', i), d = document.querySelector('dialog[open]'); const r = { i, ok, open: !!d }; press('Escape'); r.esc = [shown().scr, MATCH.state, d.open]; if (d) d.close(); return { ...r, still: shown().scr, state: MATCH.state }; }, a.bench);
      assert.deepEqual([b.ok, b.open, b.still, b.state, ...b.esc], [true, true, 'hideout', 'menu', 'hideout', 'menu', true], JSON.stringify(b));
      await page.screenshot({ path: process.env.SHOT || '/tmp/home-rack.png' });
    }
    const c = await page.evaluate(([at, a]) => {
      if (at) press('Escape'); else $('scr-hideout').querySelector('.back').click();
      const r = { ...shown(), time: MATCH.time, same: PL.ent.pos.toArray().every((v, i) => Math.abs(v - a.at[i]) < 1e-6), folk: EFC_FOLK.list.length, on: EFC_HOME.on, job: MAPL.jobId, busy: UI.busy, cls: document.body.className };
      for (let i = 0; i < 30; i++) matchTick(1 / 30, true); return { ...r, goes: MATCH.time - r.time, prompt: document.querySelector('.efc-home-p.show')?.textContent, back: uiBack() };
    }, [at, a]);
    assert.deepEqual([c.state, c.ui, c.vis, c.time, c.same, c.folk, c.on, c.job, c.busy, c.title, c.pr], ['playing', false, false, a.time, true, a.folk, true, a.job, false, a.title, 'flex'], JSON.stringify(c));
    assert.ok(c.goes > 0.9 && !/rack/.test(c.cls) && /efc-home/.test(c.cls), 'the camp goes on'); assert.equal(c.prompt, 'FGuns and loadout');
    // the beam: every name once, in order; F again goes on; walking away stops it; nobody dead
    const d = await page.evaluate(() => {
      const B = EFC_FOLK.beamAt, r = { prompt: '' }, spots = [[0, 4], [0, 3], [1.5, 4], [-1.5, 4], [2.5, 3.4], [-2.5, 3.4], [0, 2.2]], run = (s) => { for (let i = 0; i < s * 30; i++) matchTick(1 / 30, false); }, said = () => { const L = EFC_BANTER.log.filter((q) => q.key === 'camp-names').map((q) => q.text); EFC_BANTER.log = []; return L; };
      for (const [dx, dz] of spots) { r.prompt = face(B.x + dx, B.z - dz, B.x + dx, B.y, B.z); if (/names/.test(r.prompt)) break; }
      EFC_BANTER.log = []; press('KeyF'); run(14); r.all = said(); r.done = EFC_DO.read; press('KeyF'); run(0.2); press('KeyF'); run(0.2); r.quick = said(); EFC_DO.read = null;
      press('KeyF'); run(0.2); const s = EFC_HOME.start; PL.ent.pos.copy(efcDefFloor(s.x, s.z)); run(9); r.away = [said().length, EFC_DO.read];
      const names = efcBeamNames; efcBeamNames = () => []; efcDoRead(); r.none = EFC_DO.read.L; efcBeamNames = names; EFC_DO.read = null; return r;
    });
    assert.equal(d.prompt, 'FRead the names', at); assert.deepEqual(d.all, save.band.fallen.map((f) => `${f.name}, from ${f.homeName}. Day ${f.day}.`)); assert.equal(d.done, null);
    assert.deepEqual(d.quick, d.all.slice(0, 2)); assert.deepEqual(d.away, [1, null]); assert.deepEqual(d.none, ['No names. Everybody is still here.']);
    // the map table stands clear, on the ground, and leads home; the sheet is the island
    const e = await page.evaluate(() => {
      const T = EFC_HOME_SITES[EFC_HOME.site].desk, F = EFC_FOLK, y = gy0(F.fire.x, F.fire.z), fx = T.x + Math.sin(T.yaw) * 1.6, fz = T.z + Math.cos(T.yaw) * 1.6, r = { site: EFC_HOME.site };
      r.level = [-1, 0, 1].flatMap((u) => [-0.5, 0.5].map((v) => Math.abs(gy0(T.x + u * Math.cos(T.yaw) + v * Math.sin(T.yaw), T.z - u * Math.sin(T.yaw) + v * Math.cos(T.yaw)) - y)));
      r.clear = Math.min(...F.list.map((q) => Math.hypot(q.pos.x - T.x, q.pos.z - T.z)), ...F.beds.map((b) => Math.hypot(b[0] - T.x, b[1] - T.z)));
      r.prompt = face(fx, fz, T.x, 0.75, T.z); r.stand = Math.abs(PL.ent.pos.y - y); // whoever is within an arm's reach and in the middle of the screen comes first
      const p = F.list[0]; EFC_FOLK.hover = p; EFC_BANTER.log = []; efcHomeTalk(); r.first = [EFC_BANTER.log.length, EFC_HOME.on]; EFC_FOLK.hover = null;
      r.coast = EFC_DO.coast; r.at = EFC_DO.at; r.save = localStorage.getItem('loya-campaign-v1') === BEFORE; press('KeyF'); r.went = EFC_HOME.went; r.on = EFC_HOME.on; r.state = MATCH.state; return r;
    });
    for (const h of e.level) assert.ok(h < 0.16, `${e.site}: the table stands level (${e.level})`); assert.ok(e.clear > 1.6 && e.stand < 0.3, `${e.site}: ${e.clear} ${e.stand}`);
    assert.equal(e.prompt, 'FIsland map', e.site); assert.deepEqual(e.first, [1, true]); assert.deepEqual([e.save, e.went, e.on, e.state], [true, 'island', false, 'menu']);
    e.coast.forEach((r, i) => { const k = i / 72 * Math.PI * 2, h = (q) => heightAt(Math.cos(k) * q, Math.sin(k) * q); assert.ok(h(r) >= 0 && h(r + 2) < 0, `the coast at ${i * 5} degrees`); });
    for (const s of SETTLEMENTS) assert.deepEqual(e.at[s.id], [s.x, s.z], s.id);
    assert.deepEqual(errors, []); await page.close(); console.log(`test-loya-home-do ${e.site} ok`);
  }
} finally { await browser.close(); }
