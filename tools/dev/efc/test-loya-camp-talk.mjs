// LoYa W98: the people at the camp talk about this war (98p2 and the raid's lines of 98o that fit; island/loya/war-talk.js: campWar). The island
// part says only what the campaign knows; at the camp the first conversation is about the war, by people it is true for, whole and remembered; walking
// away leaves it unsaid; every line can be said with nothing left blank; facts of another day are not used. And in a raid with only volunteers near,
// the dead are left alone. Headless and muted. python3 build.py; node tools/dev/efc/test-loya-camp-talk.mjs
import '../island/pp.mjs';
import assert from 'node:assert/strict';
import { homeSave } from './loya-home-save.mjs';
const { campWar } = await import('pp/loya/war-talk.js');

const s = homeSave(); for (const f of Object.values(s.band.fighters)) if (f.home === 'marezha') f.home = 'agia-marina'; // (its id on the island)
const won = (seq, day, source, level, squad, x = {}) => ({ seq, day, hour: 9, kind: 'result', source, level, outcome: 'won', squad, ...x });
s.world.settlements['agia-marina'].taken = 10; s.world.settlements.vrisi.mood = { v: 5, at: 12 * 24 + 20 };
s.log = [won(1, 5, 'supply-convoy', 'ambush', ['mila']), won(2, 10, 'fuel-convoy', 'ambush', ['player', 'mila', 'dragan']), won(3, 11, 'orion-patrol', 'checkpoint', ['petar']), won(4, 12, 'raiders', 'hilltop', ['mila', 'ivana'], { outcome: 'lost' }), won(5, 12, 'raiders', 'hilltop', ['ivana', 'petar'])];
const w = campWar(s);
assert.deepEqual(w.done, [{ on: 'convoy', source: 'fuel-convoy', went: ['player', 'mila', 'dragan'], days: 2 }, { on: 'patrol', source: 'orion-patrol', went: ['petar'], days: 1 }, { on: 'hilltop', source: 'raiders', went: ['ivana', 'petar'], days: 0 }]);
assert.deepEqual(w.shut, [{ name: 'Vrisi', id: 'vrisi' }]); assert.equal(w.day, 12); assert.equal(w.fallen[0].name, 'Vera'); assert.equal(w.homes.mila.name, 'Vrisi');
const none = campWar({ world: { clock: { day: 1, hour: 6 }, settlements: {} }, band: { fighters: {} } }); assert.deepEqual([none.done, none.shut, none.fallen], [[], [], []]);
console.log('island ok');

const { openGame, launchEfcBrowser } = await import('./harness.mjs'), browser = await launchEfcBrowser(['--mute-audio']);
try {
  const { page, errors } = await openGame({ browser, hash: '#camp=The%20camp&at=oros-camp&wx=rain', noMap: true, settings: { map: 'simoun' }, init: `localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(s))}); localStorage.setItem('loya-camp-war', ${JSON.stringify(JSON.stringify(w))});` });
  await page.waitForFunction(() => MATCH.state === 'playing' && EFC_HOME.on && efcRaidLive(), null, { timeout: 200000, polling: 200 });
  const r = await page.evaluate(() => {
    EFC.loya.test = true; window.requestAnimationFrame = () => 0; const F = EFC_FOLK, run = (s, f) => { for (let i = 0; i < s * 30; i++) { matchTick(1 / 30, false); if (f && f()) return true; } return false; };
    const by = (z) => PL.ent.pos.copy(efcDefFloor(9.4, z)), chat = () => EFC_BANTER.log.filter((l) => l.key === 'chat'), out = {};
    EFC_BANTER.log = []; by(13.6); out.started = run(20, () => chat().length === 1 && F.convo && F.convo.war);
    by(36); run(1); out.left = [!F.convo, efcWarSaid().length, EFC_WAR.topics.size]; // walked away: not said
    EFC_BANTER.log = []; by(13.6); run(60, () => EFC_WAR.topics.size); out.chat = chat().map((l) => l.text); out.said = efcWarSaid().slice();

    const L = F.list.filter((e) => e.by && e.pose !== 'guitar'), W = efcLoyaRead('loya-camp-war'), all = EFC_CAMP_LINES.concat(EFC_WAR_LINES.filter((l) => !l.raid)), seen = {}, bad = [], wx = EFC_HOME.wx;
    out.by = L.map((e) => e.p.id);
    const ids = L.map((e) => e.p.id), set = (o) => localStorage.setItem('loya-camp-war', JSON.stringify({ ...W, ...o }));
    for (let i = 0; i < 9000; i++) {
      localStorage.removeItem(EFC_WAR.key); EFC_WAR.topics.clear(); EFC_WAR.first = true; EFC_HOME.wx = i % 2 ? 'rain' : 'fog';
      if (i % 50 === 0) { // other campaigns: another convoy, another town, one more dead
        const k = i / 50, home = W.homes[ids[k % ids.length]];
        set({ done: W.done.map((d) => (d.on === 'convoy' ? { ...d, source: ['fuel-convoy', 'armoured-column'][k % 2] } : d)).map((d) => ({ ...d, went: [ids[k % ids.length]] })), shut: [{ name: home.name }], lost: [{ name: 'Velekha' }], held: [{ name: 'Marezha' }],
          fallen: [{ ...W.fallen[0], gun: k % 2 > 0, days: 1 }], freed: [{ ...W.freed[0], days: 2 }], homes: Object.fromEntries(Object.entries(W.homes).map(([id, h]) => [id, { ...h, free: k % 3 > 0, ours: k % 3 > 1 }])) });
      }
      const c = efcCall('camp:warTalk', L); if (!c) { bad.push('nothing to say'); break; }
      const l = all.find((x) => x.id === c.war), X = efcLoyaRead('loya-camp-war'), [a, b] = c.who.map((e) => e.p), t = c.lines.map((x) => x[1]).join(' | '), D = X.done.find((d) => d.on === l.on); seen[c.war] = `${a.name}: ${t}`;
      if (/[{}]|undefined|null|  /.test(t) || c.lines.some((x) => !x[1] || x[1].length > 90)) bad.push(t);
      if (a === b || (l.went === 0 && !D.went.includes(a.id)) || (l.went === 1 && (D.went.includes(a.id) || !D.went.includes(b.id))) || (l.on === 'fallen' && Math.max(a.joined, b.joined) > 11) || (l.on === 'home' && !t.includes(X.homes[a.id].name)) || (l.own === 0 && X.homes[a.id].name !== X.shut[0].name)) bad.push(`${a.name}, ${b.name}: ${t}`);
    }
    out.seen = seen; out.bad = bad.slice(0, 5); out.missing = all.filter((l) => !seen[l.id] && !['nearhere', 'both', 'stayed', 'bicycle', 'notout'].includes(l.id) && !['gun', 'night'].includes(l.on)).map((l) => l.id); out.twice = EFC_CAMP_LINES.concat(EFC_WAR_LINES).length - new Set(EFC_CAMP_LINES.concat(EFC_WAR_LINES).map((l) => l.id)).size;

    set({}); out.own = Object.fromEntries(F.list.map((e) => [e.p.id, efcCampWarLine(e.p)])); out.f = efcFolkLines(F.list.find((e) => e.p.id === 'dragan'));
    set({ day: 11 }); EFC_HOME.wx = 'clear'; out.old = efcCampFacts(L).length; localStorage.removeItem('loya-camp-war'); out.no = efcCall('camp:warTalk', L); EFC_HOME.wx = wx; set({});
    // a raid with nobody near who knew the dead (threw until 22 Dec)
    const v = (n) => ({ efcAlly: { id: 'from-' + n, from: n } }), A = v('a'), B = v('b'); out.vol = efcWarWho({ on: 'fallen', fact: {} }, [[A, B]], [A, B]); out.far = efcWarWho({ on: 'home', who: v('c'), fact: {} }, [[A, B]], [A, B]);
    return out;
  });
  for (const [k, v] of Object.entries(r.seen)) console.log(`  ${k}: ${v}`);
  console.log(JSON.stringify({ ...r, seen: undefined }));
  assert.ok(r.started, 'the first conversation is about the war'); assert.deepEqual(r.left, [true, 0, 0]); assert.equal(r.said.length, 1); assert.ok(r.chat.length >= 2);
  assert.deepEqual([r.bad, r.missing, r.twice], [[], [], 0]);
  assert.match(r.own.mila, /trucks stopped/); assert.match(r.own.petar, /hill/, 'the latest first'); assert.equal(r.own.niko, ''); assert.ok(r.f.some((t) => /trucks stopped/.test(t)), r.f.join(' | '));
  assert.deepEqual([r.old, r.no, r.vol, r.far], [0, null, null, null]);
  assert.deepEqual(errors, []); console.log('test-loya-camp-talk ok');
} finally { await browser.close(); }
process.exit(0);
