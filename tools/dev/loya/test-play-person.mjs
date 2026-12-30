// The stand-in who plays like a person (play-person.js, U40) knows and does no more than a player can: he sees what is in front of him and not through smoke,
// takes a moment to notice, walks on his own legs, finds cover that hides him, falls back behind smoke when hurt, puts the launcher away against soldiers,
// and wins the easiest raid with the measuring tool (play-odds.mjs). Usage: python3 build.py; node tools/dev/loya/test-play-person.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { openGame, startSolo } from '../efc/harness.mjs';

const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'person-')), 'odds.jsonl');
let child; const raid = new Promise((done) => { const p = child = spawn('node', ['tools/dev/loya/play-odds.mjs', out, '1'], { env: { ...process.env, PLAYER: 'person', SKILL: 'average', TOUGH: '0.5', JOBS: '1', ONLY: '^roadblock day 4$' }, stdio: ['ignore', 'ignore', 'inherit'] }); p.on('exit', done); });

const { browser, page, errors } = await openGame({ settings: { map: 'simoun', mode: 'raid' }, w: 320, h: 180 });
try {
  await startSolo(page);
  await page.evaluate(['play-bot.js', 'play-person.js'].map((f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n'));
  const r = await page.evaluate(async () => {
    const B = BOT, R = {}; EFC_LOYA_RAID.test = true; B.hook(); B.person('average'); B.still(true); await B.step(1);
    const me = PL.ent, foes = B.foes().filter((e) => e.squad === 'w'), foe = foes[0]; for (const f of foes.slice(1)) f.off = true; // one of them, wherever he is put; nobody moves, only his eyes work
    const N = [...Array(NAV.nx.length).keys()].filter((i) => NAV.comp[i] === NAV.mainComp), at = (i) => new V3(NAV.nx[i], NAV.ny[i], NAV.nz[i]), up = (p, h) => new V3(p.x, p.y + h, p.z);
    // two places 20 m apart in plain sight of each other
    let a = null, b = null; for (let k = 0; k < N.length && !b; k += 37) { a = at(N[k]); const j = N.find((i) => { const q = at(i), d = q.distanceTo(a); return d > 19 && d < 22 && Math.abs(q.y - a.y) < 0.5 && lineClear(up(a, 1.6), up(q, 1.2)) && lineClear(up(a, 1.6), up(q, 1.6)); }); if (j !== undefined) b = at(j); }
    const stand = (p) => { foe.pos.copy(p); const h = foe.model.J[J_HEAD], m = new V3(p.x - h.x, p.y + 1.6 - h.y, p.z - h.z); for (const j of foe.model.J) if (j && j.isVector3) j.add(m); }; // his body with him: nothing animates it here
    const put = () => { me.pos.copy(a); me.vel.set(0, 0, 0); stand(b); foe.vel.set(0, 0, 0); B.K.clear(); SMOKES.length = 0; }, to = Math.atan2(-(b.x - a.x), -(b.z - a.z));
    const notice = (turn, secs) => { PL.yaw = to + turn; for (let i = 0; i < secs * 30; i++) { B.sense(1 / 30); if (B.K.get(foe)?.vis) return i / 30; } return null; };
    put(); R.front = notice(0, 4); put(); R.behind = notice(Math.PI, 4);
    put(); SMOKES.push({ p: up(a.clone().lerp(b, 0.5), 0), t: 4, emitT: 99 }); R.smoke = notice(0, 4); put();
    // cover from somebody he knows of, near the first place that has any
    R.cover = null; for (let k = 0; k < N.length && !R.cover; k += 53) { me.pos.copy(at(N[k])); if (me.pos.distanceTo(b) > 45 || me.pos.distanceTo(b) < 15) continue; const c = B.findCover([{ e: foe, x: b.x, y: b.y, z: b.z, vis: true, t: MATCH.time, how: 'seen' }]); if (c) R.cover = { hidden: !lineClear(up(b, 1.5), up(c, 0.95)), far: Math.hypot(c.x - me.pos.x, c.z - me.pos.z) }; }
    // his own legs: 25 m, no step longer than a man running can take
    foe.off = true; put(); B.K.clear(); let last = me.pos.clone(); R.leap = 0; const h = B.act; B.act = function (dt) { R.leap = Math.max(R.leap, Math.hypot(me.pos.x - last.x, me.pos.z - last.z)); last = me.pos.clone(); return h.call(this, dt); };
    await B.goTo({ x: b.x, y: b.y, z: b.z }, 1, 30); B.act = h; R.arrived = Math.hypot(me.pos.x - b.x, me.pos.z - b.z); R.stuck = B.did.stuck;
    // the launcher is not for soldiers
    efcRpgGive(2); for (let i = 0; i < 30; i++) matchTick(1 / 30, false); R.launcher = me.arms.cur === efcRpgIndex(); B.feed(false); for (let i = 0; i < 60; i++) matchTick(1 / 30, false); R.rifle = me.arms.cur === 0;
    // hurt, somebody in view: he falls back, behind smoke when he has it
    foe.off = false; me.pos.copy(at(N.find((i) => { const q = at(i), d = q.distanceTo(b); return d > 15 && d < 35 && lineClear(up(q, 1.6), up(b, 1.2)) && (me.pos.copy(q), B.findCover([{ e: foe, x: b.x, y: b.y, z: b.z }], { r: 20, shoot: false, away: 0.5 })); }) ?? N[0])); stand(b);
    B.K.clear(); B.F = null; B.awayT = 0; PL.nadeType = 'smoke'; PL.nades = 2; me.health = 35; PL.yaw = Math.atan2(-(b.x - me.pos.x), -(b.z - me.pos.z)); PL.pitch = 0;
    for (let i = 0; i < 60 && !B.did.retreat; i++) { me.health = 35; stand(b); B.mind(1 / 30); } R.retreat = B.did.retreat; R.threw = B.did.smoke;
    R.levels = ['react', 'err', 'hurtOut'].map((k) => ['novice', 'average', 'good'].map((l) => B.SKILL[l][k])); return R;
  });
  console.log(JSON.stringify(r));
  assert.ok(r.front !== null && r.front > 0.1 && r.front < 2.5, 'somebody in plain view is noticed, not at once: ' + r.front);
  assert.equal(r.behind, null, 'nobody sees behind himself'); assert.equal(r.smoke, null, 'nor through smoke');
  assert.ok(r.cover && r.cover.hidden, 'cover hides him'); assert.ok(r.leap < 0.4, 'walks, never jumps from place to place: ' + r.leap); assert.ok(r.arrived < 1.6 && r.stuck === 0, 'gets there: ' + r.arrived);
  assert.ok(r.launcher && r.rifle, 'puts the launcher away against soldiers'); assert.equal(r.retreat, 1, 'falls back when hurt'); assert.equal(r.threw, 1, 'behind smoke when he has it');
  for (const [n, a, g] of r.levels) assert.ok(n > a && a > g, 'three levels of skill');
  assert.deepEqual(errors, []);
} catch (e) { child.kill(); throw e; } finally { await browser.close(); }

assert.equal(await raid, 0, 'play-odds runs'); const row = JSON.parse(fs.readFileSync(out, 'utf8').trim());
console.log(JSON.stringify({ outcome: row.outcome, won: row.won, secs: row.secs, kills: row.kills, taken: row.taken, shots: row.shots, did: row.did }));
assert.deepEqual(row.errors, []); assert.ok(row.won, 'wins the easiest raid'); assert.ok(row.secs > 25 && row.shots > 0 && row.did.cover > 0 && row.did.stuck === 0, 'as a person would');
console.log('test-play-person ok');
