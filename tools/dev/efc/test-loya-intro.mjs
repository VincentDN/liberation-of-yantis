// "This is Yantis" (97d): the playable opening walks through its ten steps with real keys: the friend leads, the fleet passes, the
// magazine is checked, the crate gives the RPG, the APC dies to one rocket, the crew gets out, the title comes only once the last man has fallen, after slow motion and a blur. The menu entry returns
// to the menu, the first Campaign press goes on to the island, Enter skips, and the stash and the chosen map are untouched. Headless, muted.
// node tools/dev/efc/test-loya-intro.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ noMap: true, w: 960, h: 540, settings: { map: 'simoun', quality: 'low', difficulty: 2 } });
page.setDefaultTimeout(180000);
await page.evaluate(async () => {
  window.wentTo = null; EFC.loya.test = true; await mapEnsure('convoy');
  const raf = window.requestAnimationFrame.bind(window); window.stopFrames = () => { window.requestAnimationFrame = () => 0; }; window.startFrames = () => { window.requestAnimationFrame = raf; };
  window.stash0 = JSON.stringify(efcCall('stash:get').items);
  window.beats = []; efcOn('intro:beat', (id) => beats.push(id));
  window.key = (code, up) => dispatchEvent(new KeyboardEvent(up ? 'keyup' : 'keydown', { code, bubbles: true, cancelable: true }));
  window.sim = (n, f) => { for (let i = 0; i < n && MATCH.state === 'playing'; i++) { if (f) f(i); matchTick(1 / 30, false); } };
  window.until = (id, max, f) => { let n = 0; while (!beats.includes(id) && MATCH.state === 'playing' && n++ < max) { if (f) f(); matchTick(1 / 30, false); } return n; };
  window.follow = () => { const b = EFC_INTRO.pal.b.pos, a = PL.ent.pos, d = Math.hypot(b.x - a.x, b.z - a.z); if (d > 2.6) { const k = Math.min(0.13, d - 2.6) / d; a.x += (b.x - a.x) * k; a.z += (b.z - a.z) * k; a.y = gy0(a.x, a.z); } };
  window.look = (x, y, z) => { const a = PL.ent.pos; PL.yaw = Math.atan2(-(x - a.x), -(z - a.z)); PL.pitch = Math.atan2(y - a.y - 1.62, Math.hypot(x - a.x, z - a.z)); };
});

const r = await page.evaluate(async () => {
  const out = { open: await efcIntroOpen('menu'), on: EFC_INTRO.on, active: efcCall('intro:active'), map: MAP && MATCH.state }; stopFrames(); LOCK.fallback = true;
  const texts = new Set(), say = new Set(), note = () => { for (const T of EFC_INTRO.texts) for (const l of T.o.lines) texts.add(l); if (EFC_INTRO.ui) say.add(EFC_INTRO.ui.say.textContent); };
  out.home = until('home', 400, note); out.fleet = until('fleet', 1800, () => { follow(); note(); }); out.helis = EFC_INTRO.helis.length;
  key('ControlLeft'); const F = EFC_INTRO.helis.slice(); out.clear = 1e9; out.mag = until('magazine', 600, () => { note(); for (const h of F) out.clear = Math.min(out.clear, h.pos.y - RELIEF.fn(h.pos.x, h.pos.z)); }); key('ControlLeft', true);
  key('KeyR'); sim(150, note); key('KeyR', true); out.magOk = EFC_INTRO.magOk; out.crate = until('crate', 300, note);
  const C = EFC_INTRO.crate; let n = 0; while (EFC_INTRO.pal.b.pos.distanceTo(PL.ent.pos) > 3 && n++ < 900) { follow(); sim(1, note); }
  const at = () => PL.ent.pos.set(C.x - 1.2, gy0(C.x - 1.2, C.z + 1.4), C.z + 1.4); sim(120, () => { at(); note(); });
  out.point = !!EFC_INTRO.point && EFC_INTRO.point.m.material.opacity; key('KeyF'); out.opened = C.open; sim(60, () => { at(); note(); }); out.pointGone = !EFC_INTRO.point; key('KeyF'); out.apc = until('apc', 600, note); out.gun = [curW().def.id, curW().mag];
  out.song = EFC_INTRO.song && efcMusicUrl('radio-yantis-a'); out.voiced = [...EFC_INTRO.voiced]; const V = EFC_INTRO.veh[0]; if (!V) { out.beats = [...beats]; out.stuck = [EFC_INTRO.t, !!EFC_RPG.near, C.open, C.used, PL.ent.pos.toArray()]; return out; } const spot = efcIntroSpot(EFC_INTRO.fire); n = 0;
  while (V.v > 0 && n++ < 900) { PL.ent.pos.lerp(spot, 0.05); look(V.x, 1.4, V.z); sim(1, note); }
  look(V.x, 2.0, V.z); sim(20, note); dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true })); sim(2, note); dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true }));
  sim(40, note); out.killed = !V.alive; out.rockets = curW().mag; out.free = until('free', 5, note); sim(150, note); out.swell = [EFC_INTRO.swell.playing, EFC_INTRO.swell.vol, EFC_INTRO.song.vol]; out.out = EFC_INTRO.crew.filter((b) => !b.off).length; out.crew = EFC_INTRO.crew.length;
  PL.ent.health = 60; const foe = EFC_INTRO.crew[0]; out.hits = []; for (const head of [false, true, false]) { applyDamage(PL.ent, 300, foe, WEAPONS.ak47, head); out.hits.push([PL.ent.health, !!PL.ent.efcDowned, PL.ent.alive]); }
  const last = EFC_INTRO.crew[0]; out.guns = EFC_INTRO.crew.map((b) => [b.weapon.key, !!b.weapon.ai.sniper, !!b.efcMarksman, !!b.efcShw]); 
  for (const b of EFC_INTRO.crew) if (b !== last) b.alive = false; sim(300, note); out.healed = PL.ent.health; sim(1000, () => { last.health = 100; note(); }); out.wait = [last.alive, EFC_INTRO.t > 40, EFC_INTRO_BEATS[EFC_INTRO.beat].id, EFC_INTRO.ui.key.textContent]; // 40 s with one man up: still no title
  last.health = 1; applyDamage(last, 300, PL.ent, WEAPONS.ak47, true); const blur = EFC_INTRO.ui.blur, t0 = () => MATCH.time; sim(2, note); out.last = [last.alive, EFC_INTRO_BEATS[EFC_INTRO.beat].id, blur.classList.contains('on')];
  sim(15, note); let a = t0(); sim(10, note); out.slow = (t0() - a) / (10 / 30); sim(20, note); out.blur = [blur.classList.contains('on'), EFC_INTRO_BEATS[EFC_INTRO.beat].id];
  out.title = until('title', 1200, note); sim(5); out.hp = PL.ent.health; out.beats = [...beats]; out.texts = [...texts]; out.say = [...say].filter(Boolean);
  out.focus = document.activeElement.textContent; startFrames(); document.activeElement.click();
  out.end = [MATCH.state, EFC_INTRO.on, EFC_VEH.list.length, EFC_INTRO.texts.length, entities.filter((e) => e.efcIntroPal).length, Settings.map, document.getElementById('efcIntro') ? 1 : 0, EFC_RPG.slot ? 1 : 0];
  out.stash = JSON.stringify(efcCall('stash:get').items) === stash0; out.seen = efcIntroSeen(); return out;
});
console.log(JSON.stringify(r));
assert.ok(!r.stuck, 'reached the APC');
assert.ok(r.open && r.on && r.active, 'the opening starts');
assert.deepEqual(r.beats, ['wake', 'home', 'fleet', 'magazine', 'crate', 'load', 'apc', 'free', 'last', 'title']);
assert.equal(r.helis, 6, 'six helicopters'); assert.ok(r.clear > 12, 'the fleet flies over the hills, not through them: ' + r.clear);
assert.deepEqual(r.voiced, ['li_ghuro', 'li_yalla'], 'the friend whispers both lines'); assert.ok(r.magOk, 'holding R checks the magazine');
assert.ok(r.opened, 'F opens the crate'); assert.deepEqual(r.gun, ['rpg', 1], 'the rebel loads the RPG');
assert.ok(r.song && r.killed, 'one rocket fired with the mouse destroys the APC');
assert.ok(r.crew > 0 && r.out === r.crew, 'the crew gets out'); assert.ok(r.hp > 0);
assert.ok(r.hits.every(([hp, down, alive]) => hp >= 45 && !down && alive), 'no hit puts the player down or kills: ' + JSON.stringify(r.hits));
assert.ok(r.healed > 90, 'health comes back quickly: ' + r.healed); assert.ok(r.guns.every(([, far, mk, shield]) => !far && !mk && !shield), 'no sniper in the crew: ' + JSON.stringify(r.guns));
assert.deepEqual(r.wait, [true, true, 'free', '1soldier left'], 'no title while a man still stands'); assert.deepEqual(r.last, [false, 'last', false], 'the last man falls first');
assert.ok(r.slow < 0.3, 'in slow motion: ' + r.slow); assert.deepEqual(r.blur, [true, 'last'], 'and the picture blurs'); assert.ok(r.title < 60, 'then the title: ' + r.title);
for (const t of ['THIS IS YANTIS.', 'THIS IS YOUR HOME.', 'THEY HAVE TAKEN IT FROM YOU.', 'THEY HAVE TAKEN YOUR LAND.', 'YOUR MISSION IS SIMPLE.', 'WHAT WILL YOU DO?', 'DESTROY THE INVADER.', 'TAKE HIS WEAPONS.', 'FREE YANTIS!']) assert.ok(r.texts.includes(t), 'words shown: ' + t);
assert.ok(r.point > 0.9 && r.pointGone, 'the pointer stands over the crate until it is opened');
assert.ok(r.swell[0] && r.swell[1] > 0.65 && r.swell[2] < 0.01, 'the choir swells when the APC dies, well over the usual level: ' + r.swell);
assert.equal(r.focus, 'Continue', 'the title button has the focus');
assert.deepEqual(r.end, ['menu', false, 0, 0, 0, 'simoun', 0, 0], 'everything is put away'); assert.ok(r.stash, 'the stash is untouched'); assert.ok(r.seen);

// the first Campaign press plays it, Enter skips it and the island comes next; the second press goes straight to the island
const c = await page.evaluate(async () => {
  const out = {}; localStorage.removeItem('loya-intro-seen'); localStorage.removeItem('loya-campaign-v1'); EFC.loya.test = false;
  document.getElementById('efcMmCampaign').click(); for (let i = 0; i < 400 && !(EFC_INTRO.on && MATCH.state === 'playing'); i++) await new Promise((f) => setTimeout(f, 100));
  out.on = EFC_INTRO.on; EFC.loya.test = true; LOCK.fallback = true; matchTick(1 / 30, false); key('Enter'); out.after = [EFC_INTRO.on, EFC_INTRO.went]; return out;
});
console.log(JSON.stringify(c));
assert.ok(c.on, 'Campaign opens the opening the first time'); assert.deepEqual(c.after, [false, 'intro'], 'Enter skips to the island');

// Escape: the pause menu stays on top and usable, the steps wait behind it, and the title never pauses or traps (Vincent, 22 Dec)
const p = await page.evaluate(async () => {
  const out = {}, wait = () => new Promise((f) => setTimeout(f, 400)), run = (n) => { for (let i = 0; i < n; i++) matchTick(1 / 30, false); }, atop = (id) => { const q = document.getElementById(id).getBoundingClientRect(), e = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return !!e && !!e.closest('#' + id); };
  await efcIntroOpen('menu'); stopFrames(); LOCK.fallback = true; run(30); EFC_INTRO.beat = 5; efcIntroNext(); efcIntroNext(); run(30); await wait();
  LOCK.resumeT = 0; key('Escape'); const t = EFC_INTRO.t; out.paused = MATCH.state; run(1500); out.held = [EFC_INTRO_BEATS[EFC_INTRO.beat].id, EFC_INTRO.t === t, EFC_INTRO.swell.playing]; out.atop = atop('resumeBtn');
  document.getElementById('resumeBtn').click(); out.resumed = MATCH.state; await wait(); run(10); out.song = EFC_INTRO.swell.playing;
  LOCK.fallback = false; key('Enter'); out.enter = EFC_INTRO.on; // no mouse yet: Enter takes it back and does not skip
  run(120); for (const b of EFC_INTRO.crew) b.alive = false; let n = 0; while (EFC_INTRO.beat < 9 && n++ < 1200) matchTick(1 / 30, false);
  document.dispatchEvent(new Event('pointerlockchange')); out.title = [EFC_INTRO.beat, MATCH.state, document.getElementById('lockPrompt').classList.contains('show')];
  key('Escape'); out.left = [MATCH.state, EFC_INTRO.on, !!EFC_INTRO.swell]; out.speed = efcCall('time:scale', 0) === 1; startFrames(); return out;
});
console.log(JSON.stringify(p));
assert.deepEqual(p, { paused: 'paused', held: ['free', true, false], atop: true, resumed: 'playing', song: true, enter: true, title: [9, 'playing', false], left: ['menu', false, false], speed: true });
assert.deepEqual(errors, []);
await browser.close(); console.log('test-loya-intro ok');
