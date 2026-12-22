// LoYa Quick raid walkthrough on every Quick-raid map (Card G32, F21):
// Reads the raidable map list dynamically from efcUiRaidable and verifies the Quick raid menu Map picker lists the exact same IDs.
// For each Quick-raid map (fresh page per map, --mute-audio):
// (a) launches a real Quick raid with the free loadout via #efcMmRaid -> map card -> #efcRaidGo -> Ready up -> #depGo,
// (b) verifies spawn is on walkable ground (PL.onGround, groundHeight delta < 0.4, navClear, no NaN),
// (c) verifies >= 1 alive Warden, >= 1 non-empty loot container, and an open extract reachable on the nav mesh,
// (d) kills 1 Warden through the real fire path (aiming PL.yaw/PL.pitch and firing via PL.held/PL.queued + matchTick),
// (e) loots 1 item via world:take and confirms it enters EFC.inv,
// (f) follows the nav path to the open extract and extracts,
// (g) confirms #efcSum shows Extracted, the kill, and the looted item,
// (h) asserts zero NaN entity positions, zero page errors, and logs elapsed seconds per map.
import assert from 'node:assert/strict';
import { launchEfcBrowser } from './harness.mjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO } from './harness.mjs';

const GAME_URL = process.env.EFC_TEST_URL || pathToFileURL(path.join(REPO, 'dist/index.html')).href;

async function openMenuPage(browser, errors) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(120000);
  await page.addInitScript(`try{if(!localStorage.getItem('dc_settings'))localStorage.setItem('dc_settings', ${JSON.stringify(JSON.stringify({ quality: 'low', sv: 7, dynres: false, eco: false, map: 'simoun', mode: 'raid', difficulty: 1 }))})}catch(e){}; window.MATCH_COUNTDOWN = 0; window.EFC_TEST = true; window.EFC_SIMOUN_DERIVED = true;`);
  page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/ERR_FAILED|ERR_INTERNET|net::|Failed to load resource/.test(m.text())) {
      errors.push('[console] ' + m.text());
    }
  });
  await page.route('**/*', (r) => ((GAME_URL.startsWith('file:') ? r.request().url().startsWith('file:') : new URL(r.request().url()).origin === new URL(GAME_URL).origin) ? r.continue() : r.abort()));
  await page.goto(GAME_URL, { timeout: 120000 });
  await page.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'menu', null, { timeout: 300000, polling: 300 });
  if (await page.evaluate(() => document.getElementById('ui')?.classList.contains('efc-title'))) {
    await page.keyboard.press('Enter');
  }
  await page.waitForFunction(() => UI.screen === 'main' && !!document.getElementById('efcMmRaid'), null, { timeout: 15000 });
  return page;
}

const browser = await launchEfcBrowser(['--mute-audio']);
const allErrors = [];
const timings = [];
try {
  // Discover raidable maps dynamically from both efcUiRaidable and the Quick raid Map picker UI.
  const discErrors = [];
  const dpage = await openMenuPage(browser, discErrors);
  await dpage.click('#efcMmRaid');
  await dpage.waitForFunction(() => UI.screen === 'raid', null, { timeout: 15000 });
  await dpage.click('#scr-raid .lrow[data-key="map"]');
  await dpage.waitForFunction(() => document.querySelectorAll('#scr-raid .lcard.mapcard[data-key]').length > 0, null, { timeout: 15000 });
  const discovery = await dpage.evaluate(() => {
    const fnIds = MAPS.filter((m) => efcUiRaidable(m.id)).map((m) => m.id);
    const uiIds = [...document.querySelectorAll('#scr-raid .lcard.mapcard[data-key]')].map((el) => el.dataset.key);
    return { fnIds, uiIds };
  });
  await dpage.close();
  assert.deepEqual(discErrors, [], `discovery errors: ${JSON.stringify(discErrors)}`);
  assert.ok(discovery.fnIds.length >= 3, `expected >= 3 Quick-raid maps, got ${JSON.stringify(discovery)}`);
  assert.deepEqual(discovery.uiIds.slice().sort(), discovery.fnIds.slice().sort(),
    `Map picker UI matches efcUiRaidable: ${JSON.stringify(discovery)}`);
  console.log('quick-raid maps discovered', JSON.stringify(discovery.uiIds));

  // QUICK_MAPS=i/n plays every n-th map from the i-th (0-based), so that the suite can split a long list; all of them without it
  const [partI, partN] = (process.env.QUICK_MAPS || '0/1').split('/').map(Number);
  const mapIds = discovery.uiIds.filter((id, k) => k % partN === partI);
  assert.ok(mapIds.length, `no map in part ${partI}/${partN}`);
  for (const mapId of mapIds) {
    const t0 = Date.now();
    const errors = [];
    const page = await openMenuPage(browser, errors);
    try {
      await page.click('#efcMmRaid');
      await page.waitForFunction(() => UI.screen === 'raid', null, { timeout: 15000 });
      await page.click('#scr-raid .lrow[data-key="map"]');
      await page.waitForSelector(`#scr-raid .lcard.mapcard[data-key="${mapId}"]`, { timeout: 15000 });
      await page.click(`#scr-raid .lcard.mapcard[data-key="${mapId}"]`);
      await page.waitForFunction((id) => efcUiRaidMap().id === id, mapId, { timeout: 10000 });
      await page.click('#efcRaidGo');
      await page.waitForFunction(() => UI.screen === 'loyaop' && EFC_LOYA_OP.op?.quick && EFC_LOYA_OP.op?.free, null, { timeout: 15000 });
      const opMap = await page.evaluate(() => EFC_LOYA_OP.op.map);
      assert.equal(opMap, mapId, `${mapId}: operator screen opened for selected map`);

      await page.evaluate(() => { LOCK.fallback = true; });
      await page.click('#efcLoActs [data-lo="ready"]');
      await page.waitForFunction(() => MATCH.state === 'playing' || (UI.screen === 'deploy' && (() => {
        const b = document.getElementById('depGo');
        return !!b && b.getClientRects().length > 0 && getComputedStyle(b).visibility !== 'hidden';
      })()), null, { timeout: 240000, polling: 300 });
      if (await page.evaluate(() => UI.screen === 'deploy' && MATCH.state !== 'playing')) {
        await page.evaluate(() => { GPUX.halt = true; });
        await page.click('#depGo');
      }
      await page.waitForFunction(() => MATCH.state === 'playing' && EFC_UIR.on && PL.ent && PL.ent.alive, null, { timeout: 120000, polling: 200 });

      const result = await page.evaluate((id) => {
        GPUX.halt = true;
        window.__origRaf = window.requestAnimationFrame;
        window.requestAnimationFrame = () => 0;
        LOCK.fallback = true;
        const dt = 1 / 30;
        const me = PL.ent;
        const hasNan = (v) => !v || !Number.isFinite(v.x) || !Number.isFinite(v.y) || !Number.isFinite(v.z);

        // 1. Spawn on ground check (step 15 ticks = 0.5 s).
        for (let i = 0; i < 15; i++) { me.protT = 999; me.health = 100; matchTick(dt, false); }
        const spawn = me.pos.clone();
        const gY = groundHeight(spawn.x, spawn.z, spawn.y + 0.5);
        const spawnCheck = {
          nan: hasNan(spawn),
          onGround: !!PL.onGround,
          posY: +spawn.y.toFixed(3),
          groundY: +gY.toFixed(3),
          delta: +Math.abs(spawn.y - gY).toFixed(3),
          navClear: !!navClear(spawn.x, spawn.z, spawn.y),
          freeKit: !!(EFC.inv?.slots?.primary?.free),
        };
        if (spawnCheck.nan || !spawnCheck.onGround || spawnCheck.delta >= 0.4 || !spawnCheck.navClear) {
          throw new Error(`${id} bad spawn: ${JSON.stringify(spawnCheck)}`);
        }

        // 2. Presence & nav reachability of an open extract.
        const wardens = entities.filter((e) => !e.isPlayer && e.alive && !e.off && e.squad === 'w');
        const containers = (efcCall('world:list') || []).filter((c) => c.items && c.items.length > 0);
        const openEx = (efcCall('raid:state').extracts || []).filter((x) => x.open);
        if (!wardens.length) throw new Error(`${id}: no alive Wardens`);
        if (!containers.length) throw new Error(`${id}: no non-empty loot containers`);
        if (!openEx.length) throw new Error(`${id}: no open extract`);
        const sNode = navNode(spawn.x, spawn.y, spawn.z);
        let reachEx = null;
        let reachPath = null;
        for (const ex of openEx) {
          const exPos = new V3(ex.x, groundHeight(ex.x, ex.z, gy0(ex.x, ex.z) + 0.5), ex.z);
          const p = findPath(spawn.clone(), exPos, sNode);
          if (p && p.length) { reachEx = ex; reachPath = p; break; }
        }
        if (!reachEx) throw new Error(`${id}: no open extract reachable on nav mesh from spawn`);

        // 3. Kill 1 Warden via real fire path (PL.adsWant + PL.held / PL.queued + matchTick).
        const target = wardens.find((e) => !e.efcMarksman && !e.efcShwMade && !e.efcElite)
          || wardens.find((e) => !e.efcMarksman && !e.efcShwMade)
          || wardens[0];
        let firingSpot = null;
        const tPos = target.pos.clone();
        const tHead = entHead(target, new V3());
        for (const dist of [5, 6, 7, 8, 4, 9]) {
          for (let a = 0; a < 32 && !firingSpot; a++) {
            const ang = (a * Math.PI) / 16;
            const x = tPos.x + Math.cos(ang) * dist;
            const z = tPos.z + Math.sin(ang) * dist;
            if (x < MAP.x0 + 0.5 || x > MAP.x1 - 0.5 || z < MAP.z0 + 0.5 || z > MAP.z1 - 0.5) continue;
            const y = groundHeight(x, z, tPos.y + 1.5);
            if (Math.abs(y - tPos.y) > 1.0) continue;
            if (!navClear(x, z, y)) continue;
            const eye = new V3(x, y + 1.6, z);
            if (lineClear(eye, tHead)) firingSpot = new V3(x, y, z);
          }
          if (firingSpot) break;
        }
        if (!firingSpot) throw new Error(`${id}: could not find clear firing spot near Warden`);
        me.pos.copy(firingSpot);
        me.vel.set(0, 0, 0);
        const shots0 = me.arms.shots;
        for (let tick = 0; tick < 240 && target.alive; tick++) {
          me.lastShotT = -9;
          me.protT = 999;
          me.health = 100;
          me.pos.copy(firingSpot);
          me.vel.set(0, 0, 0);
          target.pos.copy(tPos);
          target.vel.set(0, 0, 0);
          target.input.mx = 0;
          target.input.mz = 0;
          const head = entHead(target, new V3());
          const dx = head.x - camera.position.x;
          const dy = head.y - camera.position.y;
          const dz = head.z - camera.position.z;
          const hd = hyp(dx, dz);
          PL.yaw = Math.atan2(-dx, -dz);
          PL.pitch = clamp(Math.atan2(dy, hd), -1.4, 1.4);
          me.yaw = PL.yaw;
          me.pitch = PL.pitch;
          PL.noFireT = 0;
          PL.adsWant = true;
          // Let ADS settle for 12 ticks, then pulse trigger for the free bolt-action Mosin.
          const fireWindow = tick >= 12 && (tick % 8 === 0 || tick % 8 === 1);
          PL.held = fireWindow;
          PL.queued = tick >= 12 && tick % 8 === 0;
          matchTick(dt, false);
        }
        PL.adsWant = false;
        PL.held = false;
        PL.queued = false;
        const shotsFired = me.arms.shots - shots0;
        if (target.alive || shotsFired <= 0 || me.kills < 1) {
          throw new Error(`${id}: Warden kill failed (alive=${target.alive}, shots=${shotsFired}, kills=${me.kills}, hp=${target.health}, downed=${!!me.efcDowned}, shw=${!!target.efcShwMade})`);
        }

        // src/09i-modes.js:68 clears protT whenever lastShotT > spawnAt; reset lastShotT after our scripted shot step
        // so roaming Wardens cannot down the player while testing looting and extraction.
        me.lastShotT = -9;
        me.protT = 999;
        me.health = 100;

        // 4. Loot 1 item from a non-empty container via world:take.
        let looted = null;
        for (const c of containers) {
          const item = c.items[0];
          if (!item) continue;
          me.pos.set(c.x, groundHeight(c.x, c.z, (c.y || 0) + 0.5), c.z);
          me.vel.set(0, 0, 0);
          me.protT = 999;
          me.health = 100;
          matchTick(dt, false);
          const beforeN = (efcCall('inv:all', EFC.inv) || []).reduce((s, it) => s + (it.n || 1), 0);
          const took = efcCall('world:take', c.id, 0);
          const afterN = (efcCall('inv:all', EFC.inv) || []).reduce((s, it) => s + (it.n || 1), 0);
          if (took && afterN > beforeN) {
            looted = { containerId: c.id, itemId: item.id, itemName: (efcUiDef(item.id)?.name || item.id) };
            break;
          }
        }
        if (!looted) throw new Error(`${id}: failed to loot any item via world:take`);

        // 5. Follow nav path to open extract and extract.
        const exTarget = new V3(reachEx.x, groundHeight(reachEx.x, reachEx.z, gy0(reachEx.x, reachEx.z) + 0.5), reachEx.z);
        const navToEx = findPath(me.pos.clone(), exTarget, navNode(me.pos.x, me.pos.y, me.pos.z)) || reachPath;
        for (const wp of navToEx) {
          me.pos.set(wp.x, groundHeight(wp.x, wp.z, wp.y + 0.5), wp.z);
          me.vel.set(0, 0, 0);
          me.protT = 999;
          me.health = 100;
          matchTick(dt, false);
        }
        const holdTicks = Math.ceil(((EFC.cfg?.extractHold || 7) + 5) * 30);
        for (let i = 0; i < holdTicks && efcCall('raid:state').state !== 'out'; i++) {
          me.pos.copy(exTarget);
          me.vel.set(0, 0, 0);
          me.protT = 999;
          me.health = 100;
          matchTick(dt, false);
        }
        const rSnap = efcCall('raid:state');
        const rState = rSnap.state;
        const exDiag = {
          hold: rSnap.hold,
          holdId: rSnap.holdId,
          alive: me.alive,
          downed: !!me.efcDowned,
          hp: me.health,
          pos: me.pos.toArray().map((n) => +n.toFixed(2)),
          ex: { id: reachEx.id, name: reachEx.name, x: reachEx.x, z: reachEx.z, r: reachEx.r },
        };

        // Check no NaN positions on any entity.
        const nanEnts = entities.filter((e) => hasNan(e.pos)).map((e) => e.name || e.id);
        if (hasNan(me.pos)) nanEnts.push('PLAYER');

        // 6. Summary check.
        const sumEl = document.getElementById('efcSum');
        const sum = {
          visible: !!sumEl && !sumEl.classList.contains('hidden'),
          title: document.getElementById('efcSumTitle')?.textContent || '',
          stats: document.getElementById('efcSumStats')?.textContent || '',
          itemsText: document.getElementById('efcSumItems')?.textContent || '',
          kills: EFC_SUM.s?.kills || 0,
          itemIds: (EFC_SUM.s?.items || []).map((it) => it.id),
        };
        return {
          mapId: id,
          spawnCheck,
          wardenCount: wardens.length,
          containerCount: containers.length,
          extractName: reachEx.name,
          shotsFired,
          kills: me.kills,
          looted,
          rState,
          exDiag,
          nanEnts,
          sum,
        };
      }, mapId);

      assert.equal(result.spawnCheck.freeKit, true, `${mapId}: used free loadout`);
      assert.equal(result.rState, 'out', `${mapId}: extracted (${JSON.stringify(result.exDiag)})`);
      assert.deepEqual(result.nanEnts, [], `${mapId}: NaN entity positions`);
      assert.equal(result.sum.visible, true, `${mapId}: summary visible`);
      assert.equal(result.sum.title, 'Extracted', `${mapId}: summary title Extracted`);
      assert.ok(result.sum.kills >= 1, `${mapId}: summary kills >= 1`);
      assert.match(result.sum.stats, new RegExp(`(?:Enemies killed|Kills)${result.sum.kills}`), `${mapId}: summary stats shows kill count`);
      assert.ok(result.sum.itemIds.includes(result.looted.itemId), `${mapId}: summary includes looted item ${result.looted.itemId}: ${JSON.stringify(result.sum.itemIds)}`);
      assert.ok(result.sum.itemsText.includes(result.looted.itemName), `${mapId}: summary UI displays ${result.looted.itemName}`);
      assert.deepEqual(errors, [], `${mapId}: page errors`);

      const secs = +((Date.now() - t0) / 1000).toFixed(1);
      timings.push({ map: mapId, secs, extract: result.extractName, shots: result.shotsFired, looted: result.looted.itemId });
      console.log(`map ok ${mapId} (${secs}s)`, JSON.stringify({ extract: result.extractName, wardens: result.wardenCount, containers: result.containerCount, shots: result.shotsFired, looted: result.looted.itemId }));
      allErrors.push(...errors);
    } finally {
      await page.close();
    }
  }

  const totalSecs = +timings.reduce((s, t) => s + t.secs, 0).toFixed(1);
  assert.deepEqual(allErrors, []);
  console.log('quick maps ok', JSON.stringify({ count: timings.length, totalSecs, timings }));
} finally {
  await browser.close();
}
