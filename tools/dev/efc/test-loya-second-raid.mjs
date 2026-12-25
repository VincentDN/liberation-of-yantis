// "Raid again" starts the clock at 0 with the same soldiers and the same map (40p): nothing the last raid timed may count in the new one. Who may aim at
// you, which covers are bad, who left a cover or lay down lately, whom you stabbed and when you last shot are all forgotten.
// Logic only, headless, muted.   node tools/dev/efc/test-loya-second-raid.mjs
import { openGame, startSolo } from './harness.mjs';

const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const { browser, page, errors } = await openGame({ settings: { map: 'claudov', mode: 'raid', difficulty: 1, minutes: 20 } });
try {
  await startSolo(page);
  const r = await page.evaluate(() => {
    const men = () => entities.filter((b) => b.squad === 'w' && b.alive && !b.off), me = PL.ent, out = {};
    // the last raid, 500 s in: one man aims at you, everybody has just left cover, a cover is out of reach, one man was stabbed
    MATCH.time = 500; const old = men(); out.first = old.length;
    out.took = botToken(old[0], me, MATCH.time, 1); out.other = botToken(old[1], me, MATCH.time, 1);
    for (const b of old) { b.leftCoverT = b.efcProneUp = MATCH.time; b.efcHoseT = MATCH.time + 5; }
    old[1].efcTakedownT = MATCH.time; COVERS[0].badT = MATCH.time; PL.actT = MATCH.time;
    for (const b of old) b.efcBotOwed = b.efcAnimOwed = b.efcFarOwed = 0.03; // a step the last raid still owed them: the second core never pays it, and they would be drawn as if they stood still (89i)
    const [c0, c1] = COVERS.filter((c) => !c.owner), gone = { alive: true, cover: c0 }; c0.owner = gone; c1.owner = old[0]; // taken by a man who was let go after the raid, and by one who has left it
    startMatch({}); out.taken = [c0.owner === gone, c1.owner === old[0] && old[0].cover !== c1]; out.owed = old.filter((b) => b.efcBotOwed || b.efcAnimOwed || b.efcFarOwed).length; for (let i = 0; i < 30; i++) matchTick(1 / 30, false);
    const now = MATCH.time, L = men(), one = L.find((b) => b === old[0]), two = L.find((b) => b === old[1]), three = L.find((b) => b !== one);
    return { ...out, now, second: L.length, same: !!one && !!two, aims: botToken(three, me, now, 1), cover: now - COVERS[0].badT < 30, left: L.filter((b) => b.leftCoverT > now).length,
      prone: L.filter((b) => b.efcProneUp > now).length, hose: L.filter((b) => b.efcHoseT > now + 60).length, stabbed: two ? efcTakedownMarked(two, me) : null, act: PL.actT < me.spawnAt };
  });
  console.log(JSON.stringify(r));
  ok(r.took && !r.other, 'the place to aim is not limited, the test proves nothing');
  ok(r.now < 30 && r.second > 1 && r.same, 'no second raid with the same men');
  ok(r.aims, 'a man of the last raid still keeps the others from aiming at you');
  ok(!r.cover && !r.left && !r.prone && !r.hose, 'covers, prone or machine guns still wait for the last raid');
  ok(r.stabbed === false, 'a man stabbed in the last raid still dies of any hit');
  ok(!r.owed, 'men still owe a step of the last raid');
  ok(!r.taken[0] && !r.taken[1], 'a cover is still held by a man of the last raid');
  ok(r.act, 'your last shot of the last raid still marks hits as yours');
  ok(!errors.length, 'page errors: ' + errors.join(' | '));
} finally { await browser.close(); }
if (fails.length) { console.error('FAIL\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('test-loya-second-raid ok');
