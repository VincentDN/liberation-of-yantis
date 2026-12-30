// Every line people say in whole raids, and which of them come at the wrong moment (U25): the allies (98c, 98p), the Wardens (45b) and the enemy radio (50).
// The stand-in player (play-bot.js) plays the raids play-odds.mjs lists; each line is written down with what was true when it was said, and judge() counts the faults.
// Headless and muted. Usage: python3 build.py; node tools/dev/loya/line-log.mjs <out.jsonl> [raids of each=1] ; ONLY=regex over "kind day|night allies" ; JOBS=3 ; JUDGE=1 only counts an existing log ; SHOW=12 examples of each fault
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';
const EXCHANGES = new Function(`return ${/EFC_RADIO_EXCHANGES = (\{[\s\S]*?\n\});/.exec(fs.readFileSync(new URL('../../../src/efc/50b-efc-radio-chatter.js', import.meta.url), 'utf8'))[1]}`)(); // the game's own table
const env = process.env, out = process.argv[2] || '/tmp/loya-lines.jsonl', N = process.argv[3] || '1';
const TEAM = [['mila', 'marksman'], ['dragan', 'machinegunner'], ['ivana', 'medic'], ['petar', 'grenadier']], SKY = ['clear', 'rain', 'fog'];
const HOMES = { mila: ['Vrisi', true], dragan: ['Myrtia', false], ivana: ['Marezha', true], petar: ['Velekha', false] };
/* A war with something to talk about, in every other raid */
const war = (op) => ({ fallen: [{ name: 'Niko', place: 'Marezha', near: false, here: false, gun: true, days: 1 }], freed: [{ name: 'Marezha', held: 'Post Sirius', here: false, days: 2 }], lost: [{ name: 'Velekha' }], held: [], more: true,
  homes: Object.fromEntries(Object.entries(HOMES).map(([id, [name, free]]) => [id, { name, free, ours: free, here: name === op.place, local: false }])) });

async function play(browser, j, bot) {
  const { page, errors } = await openGame({ browser, noMap: true, w: 640, h: 360, init: "for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) WebGL2RenderingContext.prototype[n] = () => {};", settings: { difficulty: 1 } });
  try {
    await page.evaluate(bot);
    return { ...(await page.evaluate(async (op) => {
      EFC.loya.test = true; EFC_LOYA_RAID.test = true; Settings.efcBarkCaptions = true; BOT.hook(); BOT.tough = 0.25; BOT.careful = true; Object.assign(BOT, { react: 0.5, aim: 0.5 }); localStorage.removeItem('loya-war-said');
      const L = [], foes = () => BOT.foes().filter((e) => e.squad === 'w'), base = () => { const S = efcCall('radio:set'); return { t: +MATCH.time.toFixed(1), foes: foes().length, sky: efcWxNow(), night: efcNightOn(), cut: !!(S && S.down) }; };
      const say0 = efcBanterSay;
      efcBanterSay = function (e, text, key, every, dur = 2.6) { // eslint-disable-line no-global-assign
        const up = EFC_BANTER.rows.filter((r) => r.e && r.e !== e && MATCH.time < r.until).length, ok = say0(e, text, key, every, dur);
        if (ok) L.push({ ...base(), src: 'ally', who: e.id, key, text, up, d: Math.round(e.pos.distanceTo(PL.ent.pos)), hot: efcAllyHot(), dur });
        return ok;
      };
      efcOn('bark', (b) => { L.push({ ...base(), src: 'warden', who: b.id, key: b.kind, text: b.line, d: Math.round(PL.ent.pos.distanceTo(new V3().fromArray(b.pos))) }); });
      const show0 = efcRadioShow; efcRadioShow = function (text, secs) { L.push({ ...base(), src: 'radio', key: 'radio', text, up: EFC_RADIO_UI.lines.length }); return show0(text, secs); }; // eslint-disable-line no-global-assign
      EFC_RADIO_CHATTER.log = { push(x) { L.push({ ...base(), src: 'exchange', key: x.id, text: EFC_RADIO_EXCHANGES[x.id].map((l) => l[1].split('[area]').join(EFC_RADIO_CHATTER.area)).join(' | ') }); } };
      efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; Settings.map = op.map; await mapEnsure(Settings.map); BOT.still(true); startMatch({}); await BOT.step(1);
      const head = { map: MAPL.id, place: op.place, region: op.region, town: efcBanterTown(), team: EFC_ALLY.on.map((b) => [b.id, b.efcAlly.id]) };
      await BOT.step(40); await BOT.objective(); await BOT.step(60); await BOT.out();
      return { ...head, secs: Math.round(MATCH.time), alive: PL.ent.alive, lines: L };
    }, j.op)), errors: errors.slice(0, 3) };
  } catch (e) { return { crash: e.message.split('\n')[0], errors: errors.slice(0, 3) }; } finally { await page.close().catch(() => {}); }
}

const ANSWER = new Set(Object.values(EXCHANGES).flat().filter(([who, t]) => who !== 'actual' && !t.includes('[area]')).map((l) => l[1]));
const TOWERS = ['roadblock', 'outpost', 'elatos', 'river', 'meltem', 'floreal', 'givre', 'sable'], WOMEN = ['mila', 'ivana'];
/* The faults a listener would notice: fault name -> [text of the case] */
export function judge(raids) {
  const F = {}, bad = (k, r, l, more = '') => (F[k] ||= []).push(`${r.map} ${l.t}s ${l.src} ${l.key}: ${l.text}${more}`);
  for (const r of raids) {
    const men = r.lines.filter((l) => l.src === 'ally' || l.src === 'warden'), P = r.lines.filter((l) => l.src === 'radio');
    for (const [i, l] of men.entries()) {
      const old = men.slice(0, i).reverse().find((o) => o.src === l.src && o.text === l.text && l.t - o.t < 10);
      if (l.src === 'warden' && old && men.slice(0, i).reverse().find((o) => o.key === l.key && o.src === l.src) === old) bad('warden: the words of the man before him', r, l);
      if (old && l.key !== 'ack' && !/^ab-/.test(l.key)) bad(`${l.src}: same words within 10 s`, r, l, ` (${(l.t - old.t).toFixed(1)} s, ${old.who === l.who ? 'same man' : 'another'})`);
      if (l.src === 'ally' && l.up && l.key !== 'chat') bad('ally: over another ally', r, l, ` (${l.up} up)`);
      if (l.src === 'ally' && l.d > 60) bad('ally: from too far away', r, l, ` (${l.d} m)`);
      if (l.key === 'chat' && /[Cc]icada|crickets/.test(l.text) && l.sky === 'rain') bad('ally: cicadas in the rain', r, l);
      if (l.key === 'chat' && /that tower/.test(l.text) && !TOWERS.includes(r.map)) bad('ally: points at a tower that is not there', r, l);
      if (l.key === 'chat' && /a man who smells|farm boys like us/.test(l.text) && WOMEN.includes((r.team.find((t) => t[0] === l.who) || [])[1])) bad('ally: a woman calls herself a man', r, l);
      if (/ab-|^chat|^ack|^camp/.test(l.key) === false && l.src === 'ally' && l.up >= 2) bad('ally: a third voice at once', r, l);
      if (/Marezha|Myrtia|Vrisi|Velekha|Lithia|Yantov|Oros|Khorava/.test(l.text) && (l.text.includes(r.place) || (r.town && l.text.includes('Yantov')))) bad('ally: speaks of this place as if elsewhere', r, l);
    }
    for (const [i, l] of P.entries()) {
      if (P.slice(0, i).some((o) => o.text === l.text && l.t - o.t < 10)) bad('radio: same words within 10 s', r, l);
      if (l.up >= 3) bad('radio: pushes an unread line out', r, l);
      if (l.foes === 0 && ANSWER.has(l.text)) bad('radio: an answer from nobody', r, l);
      if (l.cut) bad('radio: after the set is dead', r, l);
    }
    for (const l of r.lines.filter((x) => x.src === 'exchange')) {
      const T = l.text.split(' | '), a = P.filter((p) => p.t >= l.t && p.t < l.t + 25), at = T.map((t) => a.findIndex((p) => p.text === t));
      if (at.every((x) => x >= 0) && at.some((x, i) => i && x !== at[i - 1] + 1)) bad('radio: two calls mixed line by line', r, l);
    }
  }
  return F;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  if (!env.JUDGE) {
    const all = execFileSync('node', [new URL('./play-odds.mjs', import.meta.url).pathname, '/dev/null', N], { env: { ...env, LIST: '1' }, maxBuffer: 1e8 }).toString().trim().split('\n').map((l) => { const m = /^(.*) (true|false) (\d) (\{.*)$/.exec(l); return { kind: m[1], night: m[2] === 'true', allies: +m[3], op: JSON.parse(m[4]) }; });
    const todo = all.map((j, i) => { const op = j.op; return { ...j, op: { ...op, weather: op.weather === 'clear' ? SKY[(i >> 1) % 3] : op.weather, war: i % 4 < 2 ? op.war : war(op), rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies: TEAM.slice(0, j.allies).map(([id, cls]) => ({ id, name: id[0].toUpperCase() + id.slice(1), class: cls, level: 1 + op.response * 2 })) } }; });
    const bot = fs.readFileSync(new URL('./play-bot.js', import.meta.url), 'utf8'); fs.writeFileSync(out, '');
    await Promise.all(Array.from({ length: +(env.JOBS || 3) }, async () => { let b = await launchEfcBrowser(['--mute-audio']), n = 0;
      for (let j; (j = todo.shift());) { const { op, ...k } = j, r = await play(b, j, bot); fs.appendFileSync(out, JSON.stringify({ ...k, ...r }) + '\n'); if (++n % 10 === 0) { await b.close(); b = await launchEfcBrowser(['--mute-audio']); } } await b.close(); }));
  }
  const raids = fs.readFileSync(out, 'utf8').trim().split('\n').map((l) => JSON.parse(l)), good = raids.filter((r) => !r.crash), n = (s) => good.reduce((q, r) => q + r.lines.filter((l) => l.src === s).length, 0);
  console.log(`${good.length} raids, ${(good.reduce((s, r) => s + r.secs, 0) / 3600).toFixed(2)} h; allies ${n('ally')} lines, Wardens ${n('warden')}, radio ${n('radio')}; crashed ${raids.length - good.length}${raids.filter((r) => r.crash).map((r) => ` [${r.kind}: ${r.crash}]`).join('')}; page errors ${good.filter((r) => r.errors.length).length}`);
  for (const [k, L] of Object.entries(judge(good)).sort((a, b) => b[1].length - a[1].length)) { console.log(`${String(L.length).padStart(5)}  ${k}`); for (const x of L.slice(0, +(env.SHOW || 0))) console.log('         ' + x); }
  process.exit(0);
}
