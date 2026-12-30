// Resolution sweep (card G13): every LoYa screen at the five window sizes AGENTS.md lists, as contact sheets plus a layout audit
// (text outside the window, text cut off by its box, lines printed over each other, text under 12 px at 1440 high).
// node tools/dev/efc/loya-screens-sheet.mjs out-dir [label]   -> out-dir/<screen>-<w>x<h>.png, out-dir/sheet[-label]-<group>.png, out-dir/audit.json
// The groups do not depend on each other: run them as separate processes at the same time. PART=menu,slice,result,raid,range,scout,town,ambush,camp,card,cache,hill,patrol,dev,pause,battle (default all; not GROUPS, which bash keeps for itself) and SCREENS=name,name pick a part. Needs a built dist/ and Pillow. Headless and
// muted. The menu, stash and island in the campaign's own look are in loya-layout-sheet.mjs, every Settings tab in loya-settings-shots.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { launchEfcBrowser, openGame, startSolo } from './harness.mjs';
import { homeSave } from './loya-home-save.mjs';
import { SIZES, audit, contactSheet } from './loya-screens-lib.mjs';

const OUT = path.resolve(process.argv[2] || 'screens-shots'), LABEL = process.argv[3] || '';
const GROUPS = (process.env.PART || 'menu,slice,result,raid,range,scout,town,ambush,camp,card,cache,hill,patrol,dev,pause,battle').split(','), ONLY = process.env.SCREENS ? process.env.SCREENS.split(',') : null;
fs.mkdirSync(OUT, { recursive: true });
const CAMPAIGN = { version: 1, id: 'c1', world: { clock: { day: 10 } }, band: { fighters: { mila: { class: 'marksman', xp: 0, wounded: false, career: 90, homeName: 'Vrisi', joined: 1 } } } };
const SEED = `if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(CAMPAIGN))}); localStorage.removeItem('loya-result'); }`;

/* A raid from the island, started and stopped in the page: its own map, three allies, nobody can be hurt */
const RAID = async (p, over, hold) => {
  await p.evaluate(async ([over, hold]) => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; efcOn('damage', (d, v) => (v === PL.ent || v.efcAlly ? 0 : undefined));
    window.look = (x, y, z) => { const q = PL.ent.pos; PL.yaw = PL.ent.yaw = Math.atan2(-(x - q.x), -(z - q.z)); PL.pitch = Math.atan2(y - q.y - 1.6, Math.hypot(x - q.x, z - q.z)); };
    window.put = (x, z) => { PL.ent.pos.copy(efcDefFloor(x, z)); PL.ent.pos.x = x; PL.ent.pos.z = z; PL.ent.vel.set(0, 0, 0); };
    window.step = (s, draw) => { for (let i = 0; i < 30 * s; i++) matchTick(1 / 30, !!draw); };
    if (!over) return;
    const allies = [['mila', 'Mila', 'marksman'], ['dragan', 'Dragan', 'machinegunner'], ['ivana', 'Ivana', 'insurgent']].map(([id, name, c]) => ({ id, name, class: c, level: 2 }));
    const op = Object.assign({ id: 's', op: 'ambush', seed: 5, night: false, rebel: { id: 'player', name: 'Ana', level: 1, perks: {} }, allies }, over);
    EFC.loya.op = op; efcEmit('loya:op', op); if (hold) return;
    efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; await mapEnsure(op.map); startMatch({}); step(2);
  }, [over, hold]);
};
const SUMMARY = (p) => p.evaluate(() => { EFC_LOYA_RAID.test = false; EFC_LVL.force = true; efcRaidExtract({ name: 'Checkpoint gate, south-west' }); step(3); });

/* ---------- The screens: [group, name, set-up in the page] ---------- */
const mapLoad = (id) => { // the map loading screen as menuLoading fills it (09e-menus.js), held open
  if (id === 'range') efcRangeRegister();
  const m = mapById(id), ml = $('matchload');
  setMapArt($('mlMap'), m); $('mlName').textContent = m.name; $('mlDesc').textContent = m.desc || ''; efcCall('load:screen', m); ml.classList.remove('hidden');
};
const SCREENS = {
  menu: {
    'title': (p) => p.evaluate(() => uiOpen('main')),
    'quick-raid': (p) => p.evaluate(() => uiOpen('raid', ['main'])),
    'quick-raid-dusk': (p) => p.evaluate(() => { Settings.efcRaidTime = 'dusk'; uiOpen('raid', ['main']); }),
    'quick-raid-maps': (p) => p.evaluate(() => { uiOpen('raid', ['main']); lmPush(EFC_UI.raidL, 'map'); }),
    'settings-bodycam': (p) => p.evaluate(() => {
      $('scr-raid').classList.add('hidden'); uiOpen('options');
      for (const b of document.querySelectorAll('#optMenu .tabs button')) if (/video|graphics|display/i.test(b.textContent)) b.click();
      const h = [...document.querySelectorAll('#optMenu .orows > *')].find((e) => e.textContent.trim() === 'Bodycam'); if (h) h.scrollIntoView({ block: 'start' });
    }),
    'handbook': (p) => p.evaluate(() => {
      uiOpen('options'); for (const b of document.querySelectorAll('#optMenu .tabs button')) if (b.textContent === 'Handbook') b.click();
      const L = [...document.querySelectorAll('.efc-hb')].sort((a, b) => b.nextElementSibling.textContent.length - a.nextElementSibling.textContent.length); L[0].click(); // the longest entry
    }),
    'credits': (p) => p.evaluate(() => $('efcCreditsBtn').click()),
    'changelog': async (p) => { await p.evaluate(() => uiOpen('main')); await p.evaluate(() => efcLoyaChangelogOpen()); },
    'loading-start': async (p) => { await p.evaluate(() => { $('efcLoyaCl')?.close(); const l = $('loading'); l.classList.remove('hidden', 'done', 'out'); l.style.cssText = 'display:grid;opacity:1;visibility:visible'; }); },
    'loading-range': async (p) => { await p.evaluate(() => { $('loading').style.cssText = ''; $('loading').classList.add('hidden'); }); await p.evaluate(mapLoad, 'range'); },
    'loading-raid': (p) => p.evaluate(mapLoad, 'floreal'),
    ...Object.fromEntries(['convoy', 'forest', 'river', 'roadblock', 'outpost', 'village'].map((id) => ['loading-' + id, (p) => p.evaluate(mapLoad, id)])), // W116
    'loading-night-rain': async (p) => { await p.evaluate(() => { EFC_NIGHT.map = EFC_WX.map = 'embruns'; EFC_NIGHT.time = 'night'; EFC_WX.kind = 'rain'; }); await p.evaluate(mapLoad, 'embruns'); }, // W106
    'loading-dusk': async (p) => { await p.evaluate(() => { EFC_NIGHT.map = EFC_WX.map = 'lotissement'; EFC_NIGHT.time = 'dusk'; EFC_WX.kind = 'clear'; }); await p.evaluate(mapLoad, 'lotissement'); },
  },
  slice: {
    'slice-title': (p) => p.evaluate(() => uiOpen('main')),
    'slice-quick-raid': (p) => p.evaluate(() => uiOpen('raid', ['main'])),
    'slice-maps': (p) => p.evaluate(() => { uiOpen('raid', ['main']); lmPush(EFC_UI.raidL, 'map'); }),
    'slice-operator': async (p) => { await p.evaluate(() => { uiOpen('raid', ['main']); EFC_UI.map = 'embruns'; $('efcRaidGo').click(); }); await p.waitForFunction(() => UI.screen === 'loyaop', null, { timeout: 60000 }); await p.waitForTimeout(2500); },
  },
  result: {
    'summary': (p) => p.evaluate(() => {
      EFC.loya.test = true; EFC_LOYA_RAID.test = true; EFC_LVL.force = true;
      const op = { id: 'op-lvl', op: 'depot', map: 'embruns', seed: 7, rebel: { id: 'mila', name: 'Mila', level: 1, perks: {}, home: 'Vrisi', days: 91 } };
      Settings.map = 'embruns'; EFC.loya.op = op; efcCall('loya:start', { op, rebel: op.rebel }); PL.shots = 20; PL.hits = 9; PL.hsKills = 2;
      efcEmit('raid:over', { result: 'extracted', kills: 3, time: 600, extract: 'North gate', value: 14000, items: ['pack_s', 'ammo_545', 'pack_s', 'ammo_545', 'pack_s', 'ammo_545', 'pack_s', 'ammo_545'].map((id) => ({ id })) });
    }),
    'level-up': async (p) => { await p.evaluate(() => { efcSumLeave('hideout'); efcLvlSkip(); }); },
    'level-up-quick': async (p) => {
      await p.evaluate(() => {
        $('efcLvlGo')?.click();
        const op = { id: 'quick-b', op: 'raid', map: 'claudov', quick: true, free: true, seed: 1, rebel: { id: 'mila', name: 'Mila', level: 1, perks: {} } };
        EFC.loya.op = op; efcCall('loya:start', { op, rebel: op.rebel });
        efcEmit('raid:over', { result: 'extracted', kills: 6, time: 400, extract: 'North gate', value: 4000, items: [{ id: 'pack_s' }] }); efcSumLeave('hideout'); efcLvlSkip();
      });
    },
  },
  raid: {
    'mag-check': (p) => p.evaluate(() => {
      for (const e of entities) if (!e.isPlayer) e.off = true;
      PL.noFireT = 0; const tick = (n) => { for (let i = 0; i < n; i++) { PL.ent.health = 100; matchTick(1 / 60, true); } };
      tick(10); document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', bubbles: true })); tick(170);
    }),
    'kill-skull': (p) => p.evaluate(() => {
      document.activeElement.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyR', bubbles: true })); for (let i = 0; i < 90; i++) matchTick(1 / 60, true);
      window.__each = () => { efcHitXShow(false, true); efcSkullShow(); for (const a of document.getAnimations()) if (/^efc(Skull|HitX)/.test(a.animationName)) { a.pause(); a.currentTime = 420; } };
    }),
    'click-to-play': (p) => p.evaluate(() => { window.__each = null; $('efcSkull')?.classList.remove('on'); $('efcHitX')?.classList.remove('kill', 'on'); LOCK.fallback = false; EFC_LOCKP.ev = null; showLockPrompt(true); $('lockPrompt').classList.add('show'); efcLockPromptText(); }),
    'execution': (p) => p.evaluate(() => {
      LOCK.fallback = true; showLockPrompt(false); EFC_LOYA_OP.rebel = { id: 'mila', name: 'Mila' }; EFC_EXH.shot = true; efcExhFlash(); EFC_EXH.flash.getAnimations().forEach((a) => a.finish());
      EFC_EXH.el.style.transition = EFC_EXH.mem ? 'none' : ''; efcExhMessage(); EFC_EXH.el.classList.add('show'); efcExhRemember(); EFC_EXH.mem.style.transition = 'none';
    }),
  },
  range: {
    'fox-talk': (p) => p.evaluate(() => {
      for (let k = 0; k < 60; k++) matchTick(1 / 30, false);
      efcFoxTalk(); efcFoxTalkPick(EFC_FOX_TALK.topics.map((t, i) => [t.a.join('').length, i]).sort((a, b) => b[0] - a[0])[0][1]); // the longest answer
    }),
    'tuning-board': (p) => p.evaluate(() => { efcFoxTalkClose(true); LOCK.fallback = true; efcTuneOpen(); for (let k = 0; k < 10; k++) matchTick(1 / 30, false); }),
    'pause-range': (p) => p.evaluate(() => {
      efcTuneClose(true); LOCK.fallback = true; pauseGame();
      if ($('quitBtn').firstElementChild.textContent !== 'Leave the range') throw new Error('expected Leave the range, got ' + $('quitBtn').firstElementChild.textContent);
    }),
  },
  scout: {
    'scout-operator': async (p) => { await RAID(p, { scout: true, free: true, cover: 1, known: 0, region: 'agia-marina', place: 'Marezha', map: 'claudov', allies: [] }, true); await p.waitForFunction(() => UI.screen === 'loyaop', null, { timeout: 60000 }); await p.waitForTimeout(2000); },
    'scout-street': (p) => p.evaluate(() => { efcCall('loya:start', { op: EFC.loya.op, rebel: EFC.loya.op.rebel }); startMatch({}); step(1); put(61, 50.6); step(1.5); look(60.8, 1.35, 54.2); step(0.2, true); }),
    'scout-asked': (p) => p.evaluate(() => {
      const b = efcWardenBots().find((q) => q.alive && !q.off); b.pos.copy(efcDefFloor(60, 14)); b.path = b.goal = null; put(61, 21);
      for (let i = 0; i < 40; i++) { b.efcSus = Math.max(b.efcSus, Math.min(0.62, i / 50)); b.lookYaw = Math.PI; look(b.pos.x + 1.5, 1.5, b.pos.z); step(1 / 30, true); }
      b.efcSus = 0.62; EFC_SCT.why = 'Walk, do not run'; EFC_SCT.whyT = MATCH.time; matchTick(1 / 30, true);
    }),
    'scout-summary': SUMMARY,
  },
  town: {
    'town-ready': async (p) => { await RAID(p, { region: 'agia-marina', level: 'hilltop', map: 'claudov', defend: 'Marezha', strength: 14 }); await p.evaluate(() => { put(-13, 14); step(3); look(-3, 1.6, 6); step(0.2, true); }); },
    'town-dug-in': async (p) => { await p.evaluate(() => { toMenu(); }); await RAID(p, { region: 'agia-marina', level: 'hilltop', map: 'claudov', defend: 'Marezha', strength: 14, prepared: true }); await p.evaluate(() => { put(-13, 14); look(-20, 1.6, 30); step(0.3, true); }); }, // W70
    'town-losing': (p) => p.evaluate(() => {
      const S = EFC_DEF; S.t0 = MATCH.time - S.waves[0].at + 0.5; S.endAt = S.t0 + S.hold; step(6); for (const a of EFC_ALLY.on) { a.off = true; a.alive = false; a.model.root.visible = false; }
      S.waves[0].men.filter((q) => q.alive).slice(0, 3).forEach((q, i) => q.pos.copy(efcDefFloor(S.at0.x + i * 1.6 - 1.5, S.at0.z - i))); S.sq.v = 0.45; put(-13, 14); look(-3, 1.6, 6); step(0.2, true);
    }),
    'town-summary': SUMMARY,
  },
  ambush: {
    'ambush-ready': async (p) => { await RAID(p, { region: 'vrisi', map: 'elatos', prepared: true }); await p.evaluate(() => { const K = EFC_PREP.plan.K; look(K.x, K.y + 0.6, K.z); step(0.2, true); }); },
    'orders': (p) => p.evaluate(() => { efcOrdOpen(); EFC_ORD.down = true; efcOrdPick(1); }),
  },
  camp: {
    'camp-walk': (p) => p.evaluate(() => { for (let i = 0; i < 40; i++) { put(8.3, 15.3); look(10.4, 4.5, 18.6); matchTick(1 / 30, i > 34); } }),
    'camp-talk': (p) => p.evaluate(() => {
      const e = EFC_FOLK.list.find((q) => q.name === 'Lena'); put(28.6, 20.2); for (let i = 0; i < 10; i++) { const c = e.model.J[J_CHE]; look(c.x, c.y, c.z); matchTick(1 / 30, true); }
      document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', bubbles: true })); matchTick(1 / 30, true);
    }),
    // W111: what F does in the camp
    'camp-beam': (p) => p.evaluate(() => { const B = EFC_FOLK.beamAt; EFC_FOLK.convo = null; put(B.x, B.z - 4); for (let i = 0; i < 300; i++) { look(B.x, gy0(EFC_FOLK.fire.x, EFC_FOLK.fire.z) + B.y, B.z); matchTick(1 / 30, i > 296); } efcDoRead(); step(0.2, true); }),
    'camp-rack': (p) => p.evaluate(() => { EFC_DO.read = null; const K = EFC_YARD.rack; put(K.x, K.z - 2); for (let i = 0; i < 150; i++) { look(K.x, gy0(EFC_FOLK.fire.x, EFC_FOLK.fire.z) + 0.8, K.z); matchTick(1 / 30, i > 146); } }),
    'camp-stash': (p) => p.evaluate(() => { if (!efcDoRack()) throw new Error('the rack did not open'); }),
    'camp-bench': async (p) => { await p.evaluate(() => {
      const st = efcCall('stash:get'), i = (st.items || []).findIndex((it) => efcCall('weaponmods:slots', it)?.length), lo = st.loadout.slots;
      if (!efcCall('weaponmods:open', i >= 0 ? i : Object.keys(lo).find((k) => lo[k] && efcCall('weaponmods:slots', lo[k])?.length))) throw new Error('the workbench did not open');
    }); await p.waitForTimeout(3000); },
  },
  // W110, W107: everything the operation card can say about the place, and the mines once you are there
  card: {
    'card-full': async (p) => { await RAID(p, { op: 'depot', region: 'agia-marina', target: 'Marezha', intent: 'capture', map: 'claudov', men: 40, force: 1, response: 3, radioSilent: true, armourBurnt: 'half-track', weather: 'rain', time: 'dusk', scouted: { seen: [0, 1, 2], radio: true, ways: ['x2'], mines: [0, 1] } }, true); await p.waitForFunction(() => UI.screen === 'loyaop', null, { timeout: 60000 }); await p.waitForTimeout(2000); },
    'mines-met': async (p) => { await p.evaluate(async () => {
      localStorage.removeItem('loya-met'); efcCall('loya:start', { op: EFC.loya.op, rebel: EFC.loya.op.rebel }); await mapEnsure('claudov'); startMatch({}); window.requestAnimationFrame = () => 0; step(1);
      for (const e of entities) if (!e.isPlayer) { e.efcOff = e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
      const F = EFC_MF.fields[0], [x, z] = [1, -1].map((q) => efcMfXZ(F, 2, q * (F.hd + 6))).find(([a, b]) => navNode(a, groundHeight(a, b, F.y + 1, 0.1), b) >= 0) || efcMfXZ(F, 2, F.hd + 6);
      for (let i = 0; i < 900 && EFC_MET.log?.at(-1) !== 'mines'; i++) { EFC_MET.log ||= []; put(x, z); look(F.x, F.y + 0.4, F.z); matchTick(1 / 30, false); }
      camera.updateMatrixWorld(); step(0.1, true);
    }); },
    'mines-lift': (p) => p.evaluate(() => {
      const m = EFC_MF.fields[0].mines[0]; put(m.p.x, m.p.z); PL.ent.pos.x += 1.2; look(m.p.x, m.p.y, m.p.z); PL.crouchToggle = true; step(0.2);
      EFC_MINE.cur ||= { t: 1.2, lift: m, p: m.p, yaw: PL.yaw, from: PL.ent.pos.clone(), mesh: null, stood: false, time: EFC_MF.lift }; $('efcHeal').classList.add('show'); $('efcHealT').textContent = 'Lifting a mine'; $('efcHealBar').style.transform = 'scaleX(.4)';
    }),
  },
  // W60: a supply raid at dusk; the crate, the cache in it, on the way out with it
  cache: {
    'cache-mark': async (p) => { await RAID(p, { op: 'depot', region: 'agia-marina', target: 'Marezha', intent: 'raid', map: 'claudov', men: 40, force: 1, time: 'dusk' }); await p.evaluate(() => {
      for (const b of efcWardenBots()) { b.off = true; b.model.root.visible = false; }
      const w = efcCacheWorld(), way = findPath(PL.ent.pos, w), q = way.filter((n) => hyp(n.x - w.x, n.z - w.z) > 5).pop() || way[0]; PL.ent.pos.set(q.x, q.y, q.z); PL.ent.vel.set(0, 0, 0); look(w.x, w.y + 1, w.z); step(0.3, true);
    }); },
    'cache-open': (p) => p.evaluate(() => { const w = efcCacheWorld(), way = findPath(PL.ent.pos, w), q = way[way.length - 1]; PL.ent.pos.set(q.x, q.y, q.z); look(w.x, w.y + 0.5, w.z); step(0.2, true); efcUirOpen('loot', w.id); }),
    'cache-carried': (p) => p.evaluate(() => {
      const w = efcCacheWorld(), it = efcItemNorm({ id: EFC_CACHE.item, n: 1 }); efcUirClose(true); efcNetToAll('w:del', { id: w.id });
      EFC.inv.bag.length = 0; efcCall('inv:add', EFC.inv, it); efcEmit('inv:changed'); if (!EFC_CACHE.had) throw new Error('the cache did not fit in the pack'); step(0.3, true);
    }),
    'cache-pack': (p) => p.evaluate(() => { efcUirOpen('inv'); }),
    'cache-summary': async (p) => { await p.evaluate(() => efcUirClose(true)); await SUMMARY(p); },
  },
  // W59: caught in the open
  hill: {
    'hill-start': async (p) => { await RAID(p, { region: 'lithia', level: 'hilltop', map: 'simoun', hill: true, defend: 'the hilltop', strength: 18, time: 'dawn' }); await p.evaluate(() => { look(48.5, 9, 51.5); step(0.2, true); }); },
    'hill-losing': (p) => p.evaluate(() => {
      put(47.5, 54); step(14); const S = EFC_DEF; S.t0 = MATCH.time - S.waves[0].at + 0.5; S.endAt = S.t0 + S.hold; step(6);
      S.waves[0].men.filter((q) => q.alive).slice(0, 3).forEach((q, i) => q.pos.copy(efcDefFloor(S.at0.x + i * 1.6 - 1.5, S.at0.z - 4 - i))); S.sq.v = 0.45; look(48, 9, 48); step(0.2, true);
    }),
    'hill-summary': SUMMARY,
  },
  // W69: the Orion patrol, on the operator screen, the loading screen and the road
  patrol: {
    'patrol-operator': async (p) => { await RAID(p, { region: 'fort-orion', level: 'checkpoint', patrol: true, map: 'forest', men: 24, strength: 24, force: 1, time: 'dawn' }, true); await p.waitForFunction(() => UI.screen === 'loyaop', null, { timeout: 60000 }); await p.waitForTimeout(2000); },
    'patrol-loading': (p) => p.evaluate(mapLoad, 'forest'),
    'patrol-road': async (p) => { await p.evaluate(async () => { $('matchload').classList.add('hidden'); efcCall('loya:start', { op: EFC.loya.op, rebel: EFC.loya.op.rebel }); Settings.map = 'forest'; await mapEnsure('forest'); startMatch({}); window.requestAnimationFrame = () => 0; step(2); look(-16, 2, 0); step(0.2, true); }); },
    'patrol-met': (p) => p.evaluate(() => { const m = EFC_PAT.men[0]; put(m.pos.x + EFC_PAT.dir * 14, 8); look(m.pos.x, 1.4, m.pos.z); step(0.3, true); efcPatContact(MATCH.time); step(0.2, true); }),
    'patrol-summary': SUMMARY,
  },
  // G49: developer menu with large battles, pause menu & quit question, first-time tip, empty hands, and large battle HUD
  dev: {
    'dev-battles': async (p) => {
      await p.evaluate(() => {
        uiOpen('main');
        EFC_DEV.taps = 0;
        for (let i = 0; i < 7; i++) $('efcBuild').click();
        if (!$('efcDevMenu').open || !$('efcBattles')) throw new Error('dev menu with large battles did not open');
      });
      await p.waitForSelector('#efcDevMenu[open] #efcBattles');
    },
  },
  pause: {
    'pause-raid': (p) => p.evaluate(() => {
      for (const e of entities) if (!e.isPlayer) e.off = true;
      EFC_LOYA_RAID.op = EFC_LOYA_RAID.op || { id: 'op-pause', op: 'depot', map: 'claudov', rebel: { id: 'mila', name: 'Mila' } };
      for (let i = 0; i < 30; i++) matchTick(1 / 30, i === 29);
      pauseGame();
    }),
    'pause-quit': async (p) => {
      await p.click('#quitBtn');
      await p.waitForSelector('#efcQuitAsk.on');
    },
    'first-tip': (p) => p.evaluate(() => {
      resumeGame(); LOCK.fallback = true; showLockPrompt(false);
      localStorage.removeItem('loya-met'); EFC_MET_PAGE.clear();
      EFC_MET.on = true; EFC_MET.n = 0; EFC_MET.hideAt = 0; EFC_MET.checkT = MATCH.time + 30;
      efcMetTell('mines');
      matchTick(1 / 30, true);
    }),
    'empty-hands': (p) => p.evaluate(() => {
      efcMetHide();
      EFC.inv.slots.primary = null; EFC.inv.slots.sidearm = null;
      efcEmit('inv:changed');
      PL.ent.arms.cur = 0; PL.knifeOut = false;
      for (let i = 0; i < 45; i++) matchTick(1 / 30, i === 44);
      if (!efcBareHands()) throw new Error('expected empty hands (efcBareHands)');
    }),
  },
  battle: {
    'battle-pre': async (p) => {
      await p.evaluate(() => {
        efcCall('stash:setFreeKit', false);
        LOCK.fallback = true; EFC_DEV.health = true;
        efcBattleStart('suburbs', 'heavy');
      });
      await p.waitForFunction(() => MATCH.state === 'playing' && EFC_BATTLE.on && efcRaidLive(), null, { timeout: 600000, polling: 300 });
      await p.evaluate(() => {
        window.requestAnimationFrame = () => 0;
        LOCK.fallback = true; EFC_DEV.health = true; EFC_BATTLE_FIGHT.next = 0;
        for (let i = 0; i < 6; i++) matchTick(1 / 30, i === 5);
        const line = efcObjLines()[0]?.[0] || '';
        if (!line.startsWith('Your squads attack soon')) throw new Error('unexpected pre-battle line: ' + line);
      });
    },
    'battle-live': (p) => p.evaluate(() => {
      efcBattleGo(); EFC_BATTLE_FIGHT.next = 0;
      for (let i = 0; i < 36; i++) matchTick(1 / 30, i === 35);
      const line = efcObjLines()[0]?.[0] || '';
      if (!line.startsWith('Occupiers:')) throw new Error('unexpected live-battle line: ' + line);
    }),
  },
};

const browser = await launchEfcBrowser(['--mute-audio']);
const shots = {}, found = {}, errors = [];
const OPEN = {
  menu: { noMap: true }, slice: { noMap: true, hash: '?slice=1' }, result: { noMap: true, reducedMotion: 'reduce' }, raid: { settings: { map: 'claudov' } },
  scout: { settings: { map: 'claudov', quality: 'low', mode: 'raid' } }, town: { settings: { map: 'claudov', quality: 'low', mode: 'raid' } }, ambush: { noMap: true, settings: { map: 'elatos', quality: 'low', mode: 'raid' } },
  card: { settings: { map: 'claudov', quality: 'low', mode: 'raid' } },
  camp: { noMap: true, hash: '#camp=The%20camp', settings: { map: 'simoun', quality: 'low', mode: 'raid' }, init: `localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(homeSave()))});` },
  cache: { settings: { map: 'claudov', quality: 'low', mode: 'raid' } }, hill: { noMap: true, settings: { map: 'elatos', quality: 'low', mode: 'raid' } }, patrol: { noMap: true, settings: { map: 'forest', quality: 'low', mode: 'raid' } },
  range: { hash: '#range', noMap: true, settings: { map: 'claudov', mode: 'raid', quality: 'low' } },
  dev: { noMap: true },
  pause: { settings: { map: 'claudov', quality: 'low', mode: 'raid' } },
  battle: { noMap: true, settings: { map: 'lotissement', quality: 'low', mode: 'raid' } },
};
try {
  for (const g of GROUPS) {
    const names = Object.keys(SCREENS[g]).filter((n) => !ONLY || ONLY.includes(n)); if (!names.length) continue;
    const { page, errors: errs } = await openGame({ browser, w: 1280, h: 720, init: SEED, ...OPEN[g] });
    page.setDefaultTimeout(120000);
    const live = !['menu', 'slice', 'result', 'dev'].includes(g);
    if (g === 'range') await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
    if (g === 'camp') { await page.waitForFunction(() => EFC_HOME.on && MATCH.state === 'playing' && EFC_RAID.state === 'live', null, { timeout: 400000, polling: 500 }); await RAID(page, null); }
    if (live && g !== 'scout' && g !== 'patrol' && g !== 'card' && g !== 'battle') await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
    if (g === 'raid' || g === 'pause') await startSolo(page);
    for (const name of names) {
      await SCREENS[g][name](page);
      for (const [w, h] of SIZES) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(live ? 150 : name.endsWith('title') ? 1000 : 350);
        await page.evaluate((live) => { if (window.__each) window.__each(); if (live) { renderFrame(0); renderFrame(0); } }, live);
        const f = path.join(OUT, `${name}-${w}x${h}.png`);
        await page.screenshot({ path: f, timeout: 300000 });
        (shots[g] ||= {})[name] = [...(shots[g][name] || []), f];
        const a = await page.evaluate(audit), bad = Object.entries(a).filter(([, v]) => v.length);
        found[`${name} ${w}x${h}`] = Object.fromEntries(bad);
        console.log(`${bad.length ? 'LOOK' : 'ok  '} ${name} ${w}x${h}` + bad.map(([k, v]) => `\n       ${k}: ${v.join(' | ')}`).join(''));
      }
    }
    errors.push(...errs.map((e) => `${g}: ${e}`));
    await page.close();
  }
} finally { await browser.close(); }
fs.writeFileSync(path.join(OUT, 'audit.json'), JSON.stringify(found, null, 1));
if (errors.length) console.log('page errors:\n' + errors.join('\n'));

for (const [g, rows] of Object.entries(shots)) contactSheet(rows, path.join(OUT, `sheet${LABEL ? '-' + LABEL : ''}-${g}.png`), `LoYa screens, ${g} ${LABEL}`.trim());
