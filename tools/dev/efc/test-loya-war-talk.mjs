// LoYa W64: the allies talk about this war (98o the lines, 98p the rules, 98c the captions; island/loya/war-talk.js the facts). The island part
// says only what the campaign knows; in a raid the first conversation is about the war, every line of the list can be said with nothing left
// blank, the right person says it, a shot cuts it off and it may come back, a line is not said again the next raids, and a raid without any
// facts keeps Partisan's conversations. Headless and muted: node tools/dev/efc/test-loya-war-talk.mjs ; RULES=1: the island part only
import '../island/pp.mjs';
import assert from 'node:assert/strict';
const { warOf } = await import('pp/loya/war-talk.js');

const S = (o) => o, c = {
  world: { clock: { day: 20, hour: 9 }, settlements: { 'agia-marina': { owner: 'resistance', taken: 18 }, korfos: { owner: 'resistance', taken: 5 }, pelekas: { owner: 'invader' }, myrtia: { owner: 'invader' } } },
  band: { fighters: { mila: { home: 'vrisi' }, lena: { home: 'agia-marina' }, dragan: { home: 'myrtia' }, player: { home: null } },
    fallen: [{ name: 'Old', day: 2 }, { name: 'Vera', day: 16, place: 'myrtia', near: true }, { name: 'Niko', day: 19, place: 'agia-marina', gun: true }] },
  log: [{ kind: 'retaken', target: 'pelekas', day: 17 }, { kind: 'retaken', target: 'korfos', day: 18 }, { kind: 'result', source: 'retake-agia-marina', outcome: 'won', day: 19 }, { kind: 'result', source: 'retake-korfos', outcome: 'lost', day: 19 }],
};
const w = warOf(c, [{ id: 'mila' }, { id: 'lena' }, { id: 'dragan' }, { id: 'player' }, { id: 'from-korfos' }], { region: 'myrtia', target: 'myrtia' });
assert.deepEqual(w.fallen, [{ name: 'Niko', place: 'Marezha', near: false, here: false, gun: true, days: 1 }, { name: 'Vera', place: 'Myrtia', near: true, here: true, gun: false, days: 4 }]);
assert.deepEqual(w.freed, [{ name: 'Marezha', held: 'Post Sirius', here: false, days: 2 }]); // Khorava is old news
assert.deepEqual([w.lost, w.held, w.more], [[{ name: 'Velekha' }], [{ name: 'Marezha' }], true]); // (Khorava was taken back again)
assert.deepEqual(w.homes, {
  mila: S({ name: 'Vrisi', free: true, ours: false, here: false, local: false }), lena: S({ name: 'Marezha', free: true, ours: true, here: false, local: false }),
  dragan: S({ name: 'Myrtia', free: false, ours: false, here: true, local: false }), 'from-korfos': S({ name: 'Khorava', free: true, ours: true, here: false, local: true }),
});
const none = warOf({ world: { clock: { day: 1, hour: 6 }, settlements: {} }, band: { fighters: {} } });
assert.deepEqual([none.fallen, none.freed, none.lost, none.held, none.homes, none.more], [[], [], [], [], {}, true], 'a new campaign, and a save without a log');
console.log('island ok');

if (!process.env.RULES) {
  const { openGame, launchEfcBrowser } = await import('./harness.mjs'), browser = await launchEfcBrowser(['--mute-audio']);
  const { page, errors } = await openGame({ browser, settings: { map: 'claudov' } }), ev = (f, a) => page.evaluate(f, a);
  try {
    await ev((war) => {
      EFC.loya.test = true; EFC_LOYA_RAID.test = true; window.TA = { war };
      TA.run = (s, f) => { for (let i = 0; i < s * 30; i++) { for (const e of entities) if (!e.off && e.alive && !allied(e, PL.ent)) { e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; } matchTick(1 / 30, false); if (f && f()) return true; } return false; };
      TA.start = (ids, more = {}) => {
        efcSumHide(); EFC_LOYA_RAID.result = null; EFC_BANTER.log = [];
        const op = { id: 'w1', region: 'myrtia', op: 'checkpoint', map: 'claudov', night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} },
          allies: ids.map((id) => ({ id, name: id[0].toUpperCase() + id.slice(1), class: 'insurgent', level: 2 })), ...more };
        efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({});
      };
      TA.chat = () => EFC_BANTER.log.filter((l) => l.key === 'chat'); TA.said = () => efcLoyaRead(EFC_WAR.key) || [];
    }, w);

    // the first conversation is about the war, whole, and remembered; the next raid says something else
    const a = await ev(() => {
      localStorage.removeItem(EFC_WAR.key); TA.start(['mila', 'lena', 'dragan'], { war: TA.war });
      TA.run(3); const early = TA.chat().length; TA.run(30, () => EFC_WAR.topics.size); const one = TA.said().slice(), chat = TA.chat(), line = EFC_WAR_LINES.find((l) => l.id === one[0]);
      TA.start(['mila', 'lena', 'dragan'], { war: TA.war }); TA.run(0.2); const fresh = EFC_WAR.topics.size; TA.run(30, () => EFC_WAR.topics.size);
      return { early, one, chat, want: line && line.talk.length, two: TA.said(), fresh };
    });
    console.log('talk', JSON.stringify(a));
    assert.equal(a.early, 0); assert.equal(a.one.length, 1); assert.equal(a.chat.length, a.want); assert.equal(a.fresh, 0, 'a new raid, new topics');
    assert.equal(a.two.length, 2); assert.notEqual(a.two[0], a.two[1]);

    // a shot in the middle: not said, not remembered, it may come back
    const b = await ev(() => {
      TA.start(['mila', 'lena', 'dragan'], { war: TA.war }); const was = TA.said().length; TA.run(12, () => TA.chat().length === 1);
      const cut = !!(EFC_BANTER.convo && EFC_BANTER.convo.war); PL.ent.lastShotT = MATCH.time; TA.run(1); return { cut, over: !EFC_BANTER.convo, more: TA.said().length - was, topics: EFC_WAR.topics.size };
    });
    assert.deepEqual(b, { cut: true, over: true, more: 0, topics: 0 });

    // every line can be said, filled in, by the right two people
    const all = await ev(() => {
      TA.start(['mila', 'lena', 'dragan'], { war: TA.war, volunteers: [{ id: 'from-korfos', name: 'Ana', from: 'Khorava', class: 'volunteer', level: 1 }] }); TA.run(0.3);
      const L = EFC_ALLY.on, pairs = []; for (const x of L) for (const y of L) if (L.indexOf(x) < L.indexOf(y)) pairs.push([x, y]);
      const seen = {}, bad = [], gun0 = efcWarGun, wx0 = efcWxNow, night0 = efcNightOn, homes = TA.war.homes, wasPos = L.map((x) => x.pos.clone()); L.forEach((x) => x.pos.copy(PL.ent.pos));
      const real = efcWarGun(), guns = [{ gun: 'AKMS', old: false, issue: true }, { gun: 'StG 44', old: true, issue: false }, { gun: 'M4A1', old: false, issue: false }];
      for (let i = 0; i < 6000; i++) {
        localStorage.removeItem(EFC_WAR.key); EFC_WAR.topics.clear(); EFC_WAR.first = true;
        efcWarGun = () => guns[i % 3]; efcWxNow = () => ['rain', 'fog', 'clear'][i % 3]; efcNightOn = () => i % 2 === 0;
        EFC_LOYA_RAID.op.war = i % 4 ? TA.war : { ...TA.war, fallen: [TA.war.fallen[1]], homes: { ...homes, lena: { ...homes.lena, here: true }, dragan: { ...homes.dragan, here: false } } };
        const c = efcCall('ally:warTalk', pairs, L); if (!c) { bad.push('nothing to say'); break; }
        const l = EFC_WAR_LINES.find((x) => x.id === c.war), who = c.who.map((e) => (e === PL.ent ? 'player' : e.efcAlly.id)), t = c.lines.map((x) => x[1]).join(' | '); seen[c.war] = `${who[0]}: ${t}`;
        if (/[{}]|undefined|null|  /.test(t) || c.lines.some((x) => !x[1] || x[1].length > 90)) bad.push(t);
        if (who[0] === who[1] || (l.on === 'gun') !== (who[1] === 'player') || (l.on === 'fallen' && who.some((x) => /^from-/.test(x))) || (l.on === 'home' && !t.includes(EFC_LOYA_RAID.op.war.homes[who[0]].name) && l.id !== 'notout')) bad.push(who + ' ' + t);
      }
      efcWarGun = gun0; efcWxNow = wx0; efcNightOn = night0; L.forEach((x, i) => x.pos.copy(wasPos[i]));
      return { seen, bad: bad.slice(0, 5), missing: EFC_WAR_LINES.filter((l) => !seen[l.id]).map((l) => l.id), twice: EFC_WAR_LINES.length - new Set(EFC_WAR_LINES.map((l) => l.id)).size, real };
    });
    for (const [k, v] of Object.entries(all.seen)) console.log(`  ${k}: ${v}`);
    console.log('gun', JSON.stringify(all.real)); assert.deepEqual([all.bad, all.missing, all.twice], [[], [], 0]); assert.ok(all.real && all.real.gun, 'the gun in your hands has a name');

    // one ally: you are the other half; nothing left to say: Partisan's conversations go on
    const d = await ev(() => {
      localStorage.setItem(EFC_WAR.key, JSON.stringify(EFC_WAR_LINES.map((l) => l.id))); TA.start(['mila']); TA.run(24);
      return { who: [...new Set(TA.chat().map((l) => l.who))].sort(), partisan: EFC_BANTER_LINES.MILITIA.some((m) => m.some((l) => l[1] === TA.chat()[0].text)), kept: TA.said().length };
    });
    assert.deepEqual([d.who, d.partisan, d.kept], [['Lead rebel', 'Mila'], true, all.missing.length + Object.keys(all.seen).length]);
    assert.deepEqual(errors, []); console.log('ok');
  } finally { await browser.close(); }
}
process.exit(0);
