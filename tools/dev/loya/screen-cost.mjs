// LoYa: what every screen costs the browser while nothing much happens on it: styles worked out again, layout, painting, timers and our own code, per second.
// The compass drain (24 Dec) was found this way: hundreds of elements restyled at every turn of the view. Headless and muted; the 3D picture is prepared but not drawn.
// python3 build.py; node screen-cost.mjs [out.json]   env: PART=menu,raid,camp,range (default all; run them side by side as separate processes)  SCREENS=name,name  SECS=3
//   RATE=3 (slowed down by Chrome)  FN=1 (our own functions by time)  WHY=1 (which elements were made to change, and by what; slows it down)
// ms are this machine's: look for screens that stand out, and compare only runs side by side. "el/s" is how many elements had their style worked out a second.
import fs from 'node:fs';
import { launchEfcBrowser, openGame } from '../efc/harness.mjs';
import { homeSave } from '../efc/loya-home-save.mjs';
const E = process.env, SECS = +(E.SECS || 3), ONLY = E.SCREENS ? E.SCREENS.split(',') : null, rows = [];
const raid = async (p) => {
  await p.evaluate(async () => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; EFC_DEV.health = true;
    const allies = [['mila', 'marksman'], ['dragan', 'machinegunner'], ['ivana', 'insurgent']].map(([id, c]) => ({ id, name: id, class: c, level: 2 }));
    const op = { id: 's', op: 'ambush', seed: 5, region: 'kastro', map: 'claudov', rebel: { id: 'player', name: 'Ana', level: 1, perks: {} }, allies };
    EFC.loya.op = op; efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; await mapEnsure(op.map); startMatch({});
    for (let i = 0; i < 90; i++) matchTick(1 / 30, false);
  });
};
const turn = (on) => (p) => p.evaluate((on) => { window.TURN = on; }, on), key = (type, code) => (p) => p.evaluate(([type, code]) => document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true })), [type, code]);
const GROUPS = {
  menu: { open: { noMap: true }, screens: {
    title: (p) => p.evaluate(() => uiOpen('main')),
    'quick-raid': (p) => p.evaluate(() => uiOpen('raid', ['main'])),
    settings: (p) => p.evaluate(() => { $('scr-raid').classList.add('hidden'); uiOpen('options'); }),
    credits: (p) => p.evaluate(() => { uiOpen('main'); $('efcCreditsBtn').click(); }),
    'operator': async (p) => {
      await p.evaluate(() => { const op = { id: 'o', op: 'depot', seed: 5, region: 'kastro', map: 'claudov', rebel: { id: 'player', name: 'Ana', level: 1, perks: {} }, allies: [] }; EFC.loya.test = true; EFC.loya.op = op; efcEmit('loya:op', op); });
      await p.waitForFunction(() => UI.screen === 'loyaop', null, { timeout: 60000 }); await p.waitForTimeout(2500);
    },
  } },
  raid: { open: { settings: { map: 'claudov' } }, setup: raid, screens: {
    'raid-still': turn(0), 'raid-turning': turn(0.01),
    'raid-hurt': (p) => p.evaluate(() => { PL.ent.health = 25; window.HURT = setInterval(() => { PL.ent.health = 25; }, 50); }),
    'raid-firing': (p) => p.evaluate(() => { clearInterval(window.HURT); PL.ent.health = 100; PL.noFireT = 0; document.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true })); window.AMMO = setInterval(() => { for (const w of PL.weapons || []) if (w) w.ammo = 30; }, 100); }),
    'raid-inventory': (p) => p.evaluate(() => { clearInterval(window.AMMO); document.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true })); efcUirOpen('inv'); }),
    'raid-orders': (p) => p.evaluate(() => { efcUirClose(true); efcOrdOpen(); EFC_ORD.down = true; }),

  } },
  camp: { open: { noMap: true, hash: '#camp=The%20camp', settings: { map: 'simoun' }, init: `localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(homeSave()))});` },
    setup: (p) => p.waitForFunction(() => EFC_HOME.on && MATCH.state === 'playing' && EFC_RAID.state === 'live', null, { timeout: 400000, polling: 500 }).then(() => p.evaluate(() => { LOCK.fallback = true; })), screens: {
      'camp-still': turn(0), 'camp-turning': turn(0.01),
      'camp-stash': (p) => p.evaluate(() => { window.TURN = 0; if (!efcDoRack()) throw new Error('the rack did not open'); }),
      'camp-bench': async (p) => { await p.evaluate(() => { const st = efcCall('stash:get'), lo = st.loadout.slots; if (!efcCall('weaponmods:open', Object.keys(lo).find((k) => lo[k] && efcCall('weaponmods:slots', lo[k])?.length))) throw new Error('the workbench did not open'); }); await p.waitForTimeout(3000); },
    } },
  range: { open: { hash: '#range', noMap: true, settings: { map: 'claudov' } }, setup: (p) => p.waitForFunction(() => EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 }).then(() => p.evaluate(() => { LOCK.fallback = true; })), screens: {
    'range-still': turn(0), 'range-turning': turn(0.01), 'range-tuning': (p) => p.evaluate(() => { window.TURN = 0; efcTuneOpen(); }),
  } },
};
const COUNT = `(() => { window.TURN = 0; window.PICS = 0; const C = window.TIMERS = {}, at = () => (new Error().stack.split('\\n')[3] || '').trim().replace(/^at /, '').replace(/\\(?file:.*\\/([\\w.]+js)/, '$1').slice(0, 90);
  for (const k of ['setInterval', 'setTimeout']) { const o = window[k]; window[k] = function (f, ms, ...a) { const w = k + ' ' + (ms || 0) + ' ' + at(); return o(typeof f === 'function' ? function () { C[w] = (C[w] || 0) + 1; return f.apply(this, arguments); } : f, ms, ...a); }; } })();`;
async function measure(page, cdp, name) {
  const ev = [], on = (d) => ev.push(...d.value); cdp.on('Tracing.dataCollected', on); if (E.RATE) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +E.RATE });
  if (E.FN) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 300 }); await cdp.send('Profiler.start'); }
  const n0 = await page.evaluate(() => { for (const k in TIMERS) delete TIMERS[k]; return PICS; });
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline.stack', ...(E.WHY ? ['disabled-by-default-devtools.timeline.invalidationTracking'] : [])].join(',') });
  await page.waitForTimeout(SECS * 1000);
  const got = await page.evaluate(() => ({ pics: PICS, timers: { ...TIMERS }, dom: document.getElementsByTagName('*').length, anims: document.getAnimations().filter((a) => a.playState === 'running').map((a) => (a.animationName || a.transitionProperty || '?') + ' on ' + (a.effect?.target?.id || a.effect?.target?.className || a.effect?.target?.tagName) + (a.effect?.target?.checkVisibility?.() ? '' : ' (not shown)')) }));
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await done; cdp.off('Tracing.dataCollected', on);
  const prof = E.FN ? (await cdp.send('Profiler.stop')).profile : null, T = {}, who = {}, why = {}; let els = 0, lay = 0; const s = SECS;
  for (const e of ev) {
    if (e.ph === 'X' && e.dur) T[e.name] = (T[e.name] || 0) + e.dur / 1000;
    if (e.name === 'UpdateLayoutTree' && e.args.elementCount) els += e.args.elementCount;
    if (e.name === 'Layout' && e.ph === 'X') lay++;
    if ((e.name === 'UpdateLayoutTree' || e.name === 'Layout') && e.ph === 'X') { const st = e.args.beginData?.stackTrace, k = st ? st.slice(0, 3).map((f) => (f.functionName || '(anon)') + ':' + f.lineNumber).join(' < ') : '(after our code)'; const w = (who[k] ||= [0, 0, 0]); w[0]++; w[1] += e.dur / 1000; w[2] += e.args.elementCount || 0; }
    if (/InvalidationTracking/.test(e.name)) { const d = e.args.data, k = [e.name.replace('InvalidationTracking', ''), d.nodeName, d.reason, d.extraData, d.changedClass || d.changedAttribute || ''].join(' '); why[k] = (why[k] || 0) + 1; }
  }
  const g = (k) => (T[k] || 0) / s, row = { name, fps: Math.round((got.pics - n0) / s), dom: got.dom, els: Math.round(els / s), style: +g('UpdateLayoutTree').toFixed(1), layouts: Math.round(lay / s), layout: +g('Layout').toFixed(1), paint: +(g('Paint') + g('PrePaint') + g('Layerize') + g('Commit') + g('UpdateLayer')).toFixed(1), frame: +(g('FireAnimationFrame')).toFixed(0), timer: +g('TimerFire').toFixed(1), anims: got.anims, timers: got.timers };
  row.who = Object.entries(who).sort((a, b) => b[1][1] - a[1][1]).slice(0, 6).map(([k, v]) => `${(v[1] / s).toFixed(1)} ms/s, ${(v[0] / s).toFixed(0)} times, ${(v[2] / s).toFixed(0)} el  ${k}`); rows.push(row);
  console.log(`\n== ${name}: ${row.fps} pictures/s, page ${row.dom} el | per second: style ${row.style} ms (${row.els} el), layout ${row.layout} ms (${row.layouts}), paint ${row.paint} ms, picture code ${row.frame} ms, timers ${row.timer} ms`);
  console.log(row.who.map((x) => '   ' + x).join('\n')); if (row.anims.length) console.log('   moving: ' + [...new Set(row.anims)].slice(0, 12).join(' | ') + (row.anims.length > 12 ? ` ... ${row.anims.length}` : ''));
  const t = Object.entries(got.timers).filter(([, v]) => v / s >= 1).sort((a, b) => b[1] - a[1]).slice(0, 8); if (t.length) console.log('   timers a second: ' + t.map(([k, v]) => (v / s).toFixed(0) + ' ' + k).join(' | '));
  if (E.WHY) console.log(Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, +(E.TOP || 14)).map(([k, v]) => '   ' + (v / s).toFixed(0).padStart(6) + ' ' + k).join('\n'));
  if (prof) { const own = {}, by = new Map(prof.nodes.map((x) => [x.id, x.callFrame])); prof.samples.forEach((i, j) => { const c = by.get(i), k = (c.functionName || '(anon)') + ':' + (c.lineNumber + 1); own[k] = (own[k] || 0) + (prof.timeDeltas[j] || 0) / 1000 / s; }); console.log(Object.entries(own).filter(([k]) => !/^\((idle|program)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, +(E.TOP || 14)).map(([k, v]) => '   ' + v.toFixed(1).padStart(6) + ' ms/s ' + k).join('\n')); }
}
const browser = await launchEfcBrowser(['--mute-audio']);
try {
  for (const g of (E.PART || Object.keys(GROUPS).join(',')).split(',')) {
    const G = GROUPS[g], o = G.open, { page, errors } = await openGame({ browser, w: 1280, h: 720, ...o, settings: { quality: 'low', ...(o.settings || {}) }, init: COUNT + (o.init || '') });
    page.setDefaultTimeout(200000); if (G.setup) await G.setup(page);
    await page.evaluate(() => { const gl = renderer.getContext(); for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer', 'generateMipmap', 'clear']) gl[n] = () => {}; const f0 = frame; frame = function () { PICS++; if (TURN && PL.ent) PL.yaw = PL.ent.yaw += TURN; return f0.apply(this, arguments); }; });
    const cdp = await page.context().newCDPSession(page);
    for (const [name, fn] of Object.entries(G.screens)) { if (ONLY && !ONLY.includes(name)) continue; try { await fn(page); await page.waitForTimeout(1200); await measure(page, cdp, name); } catch (e) { console.log(`\n== ${name}: FAILED ${e.message.split('\n')[0]}`); } }
    if (errors.length) console.log(g, 'page errors:', errors.slice(0, 3)); await page.close();
  }
} finally { await browser.close(); }
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(rows, null, 1));
