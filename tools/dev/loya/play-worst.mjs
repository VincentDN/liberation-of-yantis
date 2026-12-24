// The heaviest raids the systems can add up to, beside the same map on a quiet day: game code per logic step, soldiers, draw calls,
// triangles, shader programs made during the raid. A stand-in player (play-bot.js) fights them. Headless and muted, about two minutes each.
// Usage: python3 build.py; node tools/dev/loya/play-worst.mjs <case> [out dir] ; cases: fort, fort-quiet, city, city-quiet, hold, hold-quiet, column,
// column-quiet ; MAP=another district for city ; SHOT=1 pictures, SECS=n seconds of fight, TOUGH=share of the damage taken
import fs from 'node:fs'; import path from 'node:path';
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';
const name = process.argv[2] || 'fort', out = process.argv[3] || '/tmp/loya-worst', quiet = /-quiet$/.test(name), kind = name.replace('-quiet', ''), SECS = +(process.env.SECS || 240);
fs.mkdirSync(out, { recursive: true });
const ally = (id, c) => ({ id, name: id[0].toUpperCase() + id.slice(1), class: c, level: 5 });
const all = [ally('mila', 'marksman'), ally('dragan', 'machinegunner'), ally('ivana', 'medic'), ally('petar', 'grenadier')];
const base = { id: 'op-worst', region: 'kastro', seed: 11, night: !quiet, weather: quiet ? 'clear' : 'rain', allies: quiet ? all.slice(0, 1) : all, rebel: { id: 'player', name: 'Lead rebel', level: 5, perks: { slowmo: 1 } }, news: [{ id: 'fuel-convoy', text: 'Actual: fuel convoy is on the road to Station Myrtia. Keep it open.' }] };
const op = { ...base, response: quiet ? 0 : 3, prepared: !quiet && kind === 'column', ...{
  fort: { region: 'fort-orion', op: 'outpost', level: 'compound', map: 'claudov', strength: quiet ? 12 : 340, men: quiet ? 12 : 340, force: quiet ? 1 : 2.4, intent: 'capture', target: 'Ghoravi' },
  city: { op: 'depot', level: 'compound', map: process.env.MAP || 'claudov', volunteers: quiet ? [] : ['Khorava', 'Velekha', 'Marezha', 'Myrtia', 'Ghoravi'].map((from, i) => ({ id: 'from-' + i, name: from + ' man', from, class: 'volunteer', level: 1 })), strength: quiet ? 12 : 260, men: quiet ? 12 : 260, force: quiet ? 1 : 2.29, intent: 'capture', target: 'Yantov' },
  hold: { region: 'agia-marina', op: 'ambush', level: 'hilltop', map: 'claudov', defend: 'Marezha', strength: quiet ? 8 : 24, force: 1 },
  column: { region: 'vrisi', op: 'column', level: 'convoy', map: 'simoun', strength: 18, force: 1, column: { vehicles: 4 }, cargo: { ak74m: 4, plates: 2, helmet: 2, pkm: 1, rockets: 2, medkit: 2 } },
}[kind] };
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, noMap: true, w: process.env.SHOT ? 1280 : 320, h: process.env.SHOT ? 720 : 180, settings: { quality: process.env.SHOT ? 'medium' : 'low', difficulty: +(process.env.AI || 1) } });
await page.evaluate(fs.readFileSync(new URL('./play-bot.js', import.meta.url), 'utf8'));
const rep = {};
try {
  rep.start = await page.evaluate(async ([op, tough]) => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; BOT.hook(); BOT.tough = tough;
    efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; await mapEnsure(op.map); startMatch({}); await BOT.step(1);
    window.DRAW = () => { const me = PL.ent, r = []; for (let i = 0; i < 4; i++) { PL.yaw = me.yaw = i * Math.PI / 2; PL.pitch = -0.05; matchTick(1 / 60, true); for (const l of csm.lights) l.shadow.needsUpdate = true; renderer.info.reset(); const t = performance.now(); renderFrame(0); r.push([renderer.info.render.calls, Math.round(renderer.info.render.triangles / 1000)]); } return { calls: Math.max(...r.map((x) => x[0])), ktris: Math.max(...r.map((x) => x[1])), programs: renderer.info.programs.length, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }; };
    return { map: MAPL.id, foes: BOT.foes().length, bots: entities.length, allies: EFC_ALLY.on.length, night: efcCall('raid:night'), weather: efcCall('raid:weather'), draw: DRAW() };
  }, [op, +(process.env.TOUGH || 0.12)]);
  console.log(name, 'start', JSON.stringify(rep.start)); const shot = async (k) => { if (process.env.SHOT) { await page.evaluate(() => { for (let i = 0; i < 2; i++) { updateShadows(); updatePostFx(); renderFrame(0); } }); await page.screenshot({ path: path.join(out, `${name}-${k}.jpg`), type: 'jpeg', quality: 85, timeout: 300000 }); } };
  await shot('start');
  // three mines on the way they come, then the fight
  rep.mines = await page.evaluate(() => { const me = PL.ent, T = EFC_DEF.on ? EFC_DEF.at0 : EFC_OBJ.post || me.pos, p = findPath(new V3(T.x, T.y ?? 0, T.z), me.pos) || [], n = []; for (let i = 1; i < p.length - 1 && n.length < 3; i++) { const m = efcCall('mines:lay', { x: p[i].x, z: p[i].z, y: p[i].y }); if (m) n.push(1); } return n.length; });
  await page.evaluate(async (S) => { BOT.ms = []; const t = MATCH.time; const base = BOT.live.bind(BOT); BOT.live = () => base() && MATCH.time - t < S; BOT.peak = 0; await BOT.objective(); BOT.live = base; }, SECS);
  rep.mid = await page.evaluate(() => ({ ...BOT.report(), draw: DRAW() })); console.log(name, 'fight', JSON.stringify(rep.mid)); await shot('fight');
  rep.cut = await page.evaluate(async () => { if (!EFC_CUT.set) return null; const ok = await BOT.cutRadio(), e = efcCall('esc:level').squads, n = BOT.log.length; await BOT.step(45); return { ok, squadsBefore: e, squadsAfter: efcCall('esc:level').squads, jobs: EFC_ESC.jobs.length, news: EFC_NEWS.next }; });
  if (rep.cut) console.log(name, 'radio', JSON.stringify(rep.cut)); if (rep.cut) await shot('radio');
  await page.evaluate(() => BOT.out()); await page.evaluate(() => { for (let i = 0; i < 400 && !EFC_RAID.overSent; i++) matchTick(1 / 30, false); });
  rep.end = await page.evaluate(() => ({ ...BOT.report(), result: EFC_LOYA_RAID.result, heapMB: Math.round((performance.memory?.usedJSHeapSize || 0) / 1e6) })); rep.log = await page.evaluate(() => BOT.log); console.log(name, 'end', JSON.stringify(rep.end));
} catch (e) { console.log(name, 'CRASH', e.message.split('\n').slice(0, 4).join(' | ')); process.exitCode = 1; }
rep.errors = errors; console.log(name, 'errors', JSON.stringify(errors.slice(0, 5))); fs.writeFileSync(path.join(out, name + '.json'), JSON.stringify(rep, null, 1)); await browser.close();
