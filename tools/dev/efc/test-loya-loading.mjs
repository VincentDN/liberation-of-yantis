// LoYa loading screens (roadmap S16): one tip list on both pages, no eyebrow, the place's title and line, a tip, and the title's
// font already loaded when the map loading screen shows (no fallback font, then a swap). node tools/dev/efc/test-loya-loading.mjs
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { openGame, REPO } from './harness.mjs';
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const tipsOf = (f) => JSON.parse(readFileSync(path.join(REPO, f), 'utf8').match(/<script id="loyaTips" type="application\/json">(.*?)<\/script>/)[1]);
const shell = tipsOf('shell.html'), island = tipsOf('island.html');
ok(shell.length >= 10 && JSON.stringify(shell) === JSON.stringify(island), `shell.html and island.html share the same ${shell.length} tips`);
for (const f of ['shell.html', 'island.html']) ok(/rel="preload" href="assets\/fonts\/barlow-condensed\/BarlowCondensed-Bold\.woff2"/.test(readFileSync(path.join(REPO, f), 'utf8')), f + ' preloads the title font');

const { browser, page, errors } = await openGame({ settings: { map: 'claudov' }, w: 1280, h: 720, noMap: true });
const boot = await page.evaluate(() => ({ tip: document.getElementById('loadTip').textContent, title: document.querySelector('#loading .ld-title').textContent }));
ok(boot.title === 'Liberation of Yantis' && shell.includes(boot.tip), `start screen: "${boot.title}", tip "${boot.tip}"`);
for (const [map, title, line] of [['claudov', 'Claudov', 'The harbour where our fathers mended nets. They put a fence around it.'], ['simoun', 'Simoun', 'We learned to swim here.'], ['range', 'Tutorial & Firing Range', 'Kaiser Cat']]) {
  const r = await page.evaluate(async ([map]) => {
    if (map === 'range') efcRangeRegister();
    let seen = null;
    const mo = new MutationObserver(() => {
      const ml = document.getElementById('matchload');
      if (!seen && !ml.classList.contains('hidden')) seen = { fontReady: document.fonts.check('700 40px "Barlow Condensed"'), family: getComputedStyle(document.getElementById('mlName')).fontFamily };
    });
    mo.observe(document.getElementById('matchload'), { attributes: true });
    const F = { map, raid: true }; UI.flow = F;
    const done = menuLoading(F);
    await new Promise((r) => setTimeout(r, 300));
    const out = { ...seen, name: document.getElementById('mlName').textContent, desc: document.getElementById('mlDesc').textContent, tip: document.getElementById('mlTip').textContent,
      eyebrow: getComputedStyle(document.getElementById('mlMode')).display, upper: getComputedStyle(document.getElementById('mlName')).textTransform };
    mo.disconnect(); await done.catch(() => null); UI.flow = null; document.getElementById('matchload').classList.add('hidden');
    return out;
  }, [map]);
  ok(r.name === title && r.desc.includes(line), `${map}: title "${r.name}", line "${r.desc}"`);
  ok(shell.includes(r.tip), `${map}: tip "${r.tip}"`);
  ok(r.eyebrow === 'none' && r.upper === 'uppercase' && /Barlow Condensed/.test(r.family), `${map}: no eyebrow, tall capitals in ${r.family}`);
  ok(r.fontReady === true, `${map}: the title font was loaded when the screen showed`);
}
// every place of ours has a line of its own, short enough for the screen, and Simoun is a coast on the map lists
const places = await page.evaluate(() => ({ simoun: MAPS.find((m) => m.id === 'simoun').tag, fallback: efcLoyaPlace({ id: 'new-map', name: 'New', desc: 'Its description' }).line,
  lines: Object.entries(EFC_LOYA_PLACES).map(([id, p]) => ({ id, line: p.line, known: MAPS.some((m) => m.id === id) })) }));
for (const p of places.lines) ok(p.known && p.line && (p.id === 'range' || p.line.length <= 90), `${p.id}: "${p.line}"`);
ok(places.simoun === 'Pine coast' && places.fallback === 'Its description', `Simoun's tag "${places.simoun}"; a map without a line shows its description`);
// W106: the hour and the weather of the raid, from the operation itself; one graded picture for each, nothing fetched for it; another map is not touched
const asked = []; page.on('request', (r) => { if (!/^data:|maps\/claudov\.\w+\.webp$/.test(r.url())) asked.push(r.url()); });
const air = await page.evaluate(async () => {
  EFC.loya.test = true; EFC_LOYA_RAID.test = true; const out = { looks: {}, ms: 0 };
  const show = (id) => { const m = mapById(id), t = performance.now(); efcCall('load:screen', m, {}); out.ms = Math.max(out.ms, performance.now() - t); const b = $('matchload'), w = $('mlWhen'); return { time: b.dataset.time, weather: b.dataset.weather, says: w.hidden ? '' : w.textContent, look: getComputedStyle($('mlMap')).filter + getComputedStyle($('mlAir')).backgroundImage }; };
  const go = (time, weather, more) => { const op = { id: 'air', region: 'oros', op: 'checkpoint', map: 'claudov', night: time === 'night', time, weather, seed: 1, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, ...more }; efcCall('loya:start', { op, rebel: op.rebel }); };
  setMapArt($('mlMap'), mapById('claudov')); await $('mlMap').decode().catch(() => 0);
  for (const t of ['dawn', 'day', 'dusk', 'night']) for (const w of ['clear', 'fog', 'rain']) { go(t, w); out.looks[t + ' ' + w] = show('claudov'); }
  out.other = show('simoun'); out.range = show('range'); go('day', 'clear', { time: undefined, weather: undefined, night: true }); out.old = show('claudov');
  const on = EFC_HOME.on, map = EFC_HOME.map; EFC_HOME.on = true; EFC_WX.map = mapById(map).id; EFC_WX.kind = 'rain'; out.camp = show(map); EFC_HOME.on = on; EFC_WX.kind = 'clear'; go('night', 'rain');
  return out;
});
const L = Object.values(air.looks);
ok(Object.entries(air.looks).every(([k, v]) => k === v.time + ' ' + v.weather), 'the screen has the hour and the weather of the operation');
ok(air.looks['day clear'].says === '' && /^nonenone, /.test(air.looks['day clear'].look), `a clear day looks as before: ${air.looks['day clear'].look}`);
ok(air.looks['night rain'].says === 'At night, in the rain.' && air.looks['day fog'].says === 'In the fog.' && air.looks['dusk clear'].says === 'At dusk.', 'and says it: ' + L.map((v) => v.says).join(' | '));
ok(new Set(L.filter((v) => v.weather === 'clear' || v.time === 'day' || v.time === 'night').map((v) => v.look)).size === 8, 'each its own look (fog and rain share dawn and dusk)');
ok(air.other.time === 'day' && air.other.weather === 'clear' && !air.other.says && air.range.time === 'day', 'another map is not touched');
ok(air.old.time === 'night', 'an operation with only night: true is at night');
ok(air.camp.time === 'dusk' && air.camp.weather === 'rain' && !air.camp.says, 'the camp by the fire is in the evening, in its own weather');
ok(air.ms < 30 && !asked.length, `shown in ${air.ms.toFixed(1)} ms, nothing fetched but the usual picture ${asked}`);
// W116: every map has its picture, at the size of the others
const art = await page.evaluate(async () => { const o = {}; for (const m of MAPS.filter((q) => q.ok && q.id !== 'range')) { const i = new Image(); i.src = MAP_ART[m.id] || ''; o[m.id] = await i.decode().then(() => `${i.naturalWidth}x${i.naturalHeight}`, () => 'none'); } return o; });
ok(Object.values(art).every((v) => v === '1920x1080'), 'every map has a loading picture: ' + JSON.stringify(art));
await browser.close();
if (errors.length) { console.error(errors.slice(0, 10).join('\n')); failed++; }
console.log(failed ? `${failed} failed` : 'loading screens ok');
process.exit(failed ? 1 : 0);
