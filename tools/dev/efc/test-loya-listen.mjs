// LoYa S20 (Vincent 8, 9 and 11 Dec 2026; 78b-efc-loya-listen.js, 50-efc-ui-radio.js, 50-efc-ui-barks.js): holding 1 is a listening
// mode. Radio intercepts (bottom left, behind a 1 key cap) and bark captions show in the Imperial script and decode into English only while
// listening; released, decoded letters stay. Listening shows hostiles within range as silhouettes, lifts the world bus, blocks aiming, and
// a click snaps back to the weapon until 1 is pressed again. T stays slow-mo.
// 1 is also the primary weapon key: a tap switches weapon and never listens, a hold listens and never switches.
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

const EFC_POSE_IN = 0.32; // EFC_LISTEN.pose.in

const { browser, page, errors } = await openGame({ w: 960, h: 540 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; Settings.mode = 'raid'; });
  await startSolo(page);
  await simRun(page, 0.5);
  const r = await page.evaluate(() => {
    const R = EFC_RADIO_UI, step = (n) => { for (let i = 0; i < n; i++) matchTick(1 / 30, false); };
    const letters = (y) => y.spans.filter((s, i) => /\p{L}/u.test(y.text[i]));
    const english = (y) => letters(y).filter((s) => s.className === '').length;
    const press = () => { KEYS.Digit1 = true; efcListenKey(true); EFC_LISTEN.press.t = -1e9; }; // held past EFC_LISTEN.hold
    const release = () => { KEYS.Digit1 = false; efcListenKey(false); };
    R.log = []; EFC_LISTEN.log = [];
    // tap vs hold on 1
    switchWeapon(1); step(40); const w0 = PL.ent.arms.cur;
    KEYS.Digit1 = true; efcListenKey(true); step(2); const tapOn = efcListenOn(); KEYS.Digit1 = false; efcListenKey(false); step(40);
    const tap = { from: w0, to: PL.ent.arms.cur, listened: tapOn };
    switchWeapon(1); step(40); press(); step(10); const holdOn = efcListenOn(); release(); step(20);
    tap.holdOn = holdOn; tap.holdWi = PL.ent.arms.cur; switchWeapon(0); step(40); EFC_LISTEN.log = [];
    window.__hb = 0; const hb0 = sfxHeart; sfxHeart = () => { window.__hb++; hb0(); }; // eslint-disable-line no-global-assign
    step(2);
    const vis = (q) => getComputedStyle($('efcRadio').querySelector(q)).display !== 'none';
    const idle = { cls: $('efcRadio').className, lbl: vis('.efcr-lbl') && $('efcRadio').querySelector('.efcr-lbl').textContent, tick: vis('.efcr-tick'), key: $('efcRadio').querySelector('.efcr-k').textContent };
    efcEmit('radio:lostContact', { post: 2, call: 'Echo', at: MATCH.time }); efcRadioQueue(); R.queue.length = 0; // only the first line of the S52 exchange
    step(3);
    const el = $('efcRadio'), cs = getComputedStyle(el), box = el.getBoundingClientRect();
    const before = { shown: el.classList.contains('show'), key: el.querySelector('.efcr-k').textContent, keyShown: getComputedStyle(el.querySelector('.efcr-k')).display !== 'none',
      imperial: letters(R.y).every((s) => s.className === 'efc-imp'), yfont: getComputedStyle(letters(R.y)[0]).fontFamily, text: el.querySelector('.efcr-ln:last-child').textContent,
      left: box.left, bottom: innerHeight - box.bottom, border: cs.borderTopWidth, bg: cs.backgroundImage, font: cs.fontFamily,
      full: getComputedStyle(el.querySelector('.efcr-full')).display, tick: getComputedStyle(el.querySelector('.efcr-tick')).display,
      run: el.querySelector('.efcr-run').textContent.startsWith('We lost contact'), runFont: getComputedStyle(el.querySelector('.efcr-run')).fontFamily,
      tickW: el.querySelector('.efcr-tick').getBoundingClientRect().width, lbl: vis('.efcr-lbl') };
    press(); step(15); // half the radio decode time
    const half = { english: english(R.y), of: letters(R.y).length, on: efcListenOn(), dim: $('efcListen').classList.contains('on'),
      full: getComputedStyle(el.querySelector('.efcr-full')).display, tick: getComputedStyle(el.querySelector('.efcr-tick')).display, lbl: vis('.efcr-lbl'),
      veil: !!EFC_LISTEN.veilMesh && EFC_LISTEN.veilMesh.visible && EFC_LISTEN.veilMesh.material.uniforms.k.value > 0.9 && EFC_LISTEN.veilMesh.renderOrder < 990 };
    release(); step(30); // released: the line stays where it got to
    const held = english(R.y);
    press(); step(45); release(); step(1);
    const after = { done: R.y.done, all: english(R.y) === letters(R.y).length, text: el.querySelector('.efcr-ln:last-child').textContent,
      keyShown: getComputedStyle(el.querySelector('.efcr-k')).display !== 'none', log: R.log.map((x) => x.k || 'call') };
    // bark captions: Imperial, small, no box; decoded while listening
    const w = entities.find((e) => !e.isPlayer && e.alive && e.squad === 'w');
    efcEmit('bark', { id: w.id, pos: w.pos.toArray(), line: 'Contact!' }); step(1);
    const row = EFC_BARK_CAPTIONS.rows.at(-1), bcs = getComputedStyle(row.element);
    const bark = { imperial: letters(row.y).every((s) => s.className === 'efc-imp'), bg: bcs.backgroundImage, size: parseFloat(bcs.fontSize) };
    press(); step(20);
    bark.decoded = row.y.done && row.element.textContent === 'Contact!';
    efcEmit('bark', { id: w.id, pos: w.pos.toArray(), line: 'Moving up!' }); step(20); // arrives while listening
    bark.live = EFC_BARK_CAPTIONS.rows.at(-1).y.done && EFC_BARK_CAPTIONS.rows.at(-1).element.textContent === 'Moving up!';
    // silhouettes and sound while listening
    for (const e of entities) if (!e.isPlayer && e.alive && e.squad === 'w') { e.pos.copy(PL.ent.pos); e.pos.x += 6; break; }
    step(2);
    const near = [...EFC_LISTEN.ghosts.values()].filter((g) => g.visible), mat = near[0] && near[0].material;
    const ghost = { n: near.length, depthTest: mat && mat.depthTest, op: mat && mat.opacity, skinned: near[0] && near[0].isSkinnedMesh,
      far: entities.filter((e) => efcListenHostile(e) && e.pos.distanceTo(PL.ent.pos) > EFC_LISTEN.range && EFC_LISTEN.ghosts.get(e)?.visible).length,
      gain: EFC_LISTEN.gainSet, ads: PL.adsWant, dolly: [+efcListenWorldFov().toFixed(3), +efcListenGunFov().toFixed(3)], din: EFC_LISTEN.dolly.in, steady: (() => { const a = efcListenWorldFov(); matchTick(1 / 30, false); const k = EFC_LISTEN.dolly.k; return k < 1 || efcListenWorldFov() === a; })(), fov: +camera.fov.toFixed(1), base: Settings.fov, pose: VM.action === 'raidCheck' && VM.actionData.kind === 'listen', poseT: VM.rlS };
    // a click snaps back to the weapon; Y has to be pressed again
    dispatchEvent(new MouseEvent('mousedown', { button: 2 })); step(5);
    const snap = { on: efcListenOn(), block: EFC_LISTEN.block, ghosts: [...EFC_LISTEN.ghosts.values()].filter((g) => g.visible).length, ads: PL.adsWant, pose: VM.action };
    dispatchEvent(new MouseEvent('mouseup', { button: 2 })); release(); step(2);
    press(); step(2); const again = efcListenOn(); release(); step(2);
    // the generic net line
    efcEmit('radio:intercept', { text: 'Column moving to the north road.' }); step(2);
    const other = { text: el.querySelector('.efcr-ln:last-child').textContent, imperial: letters(R.y).every((s) => s.className === 'efc-imp') };
    step(30 * 12);
    return { hb: window.__hb, idle, before, half, held, after, bark, ghost, snap, again, other, gone: !el.classList.contains('show'), off: efcListenOn(), gainOff: EFC_LISTEN.gainSet,
      tap, bind: bindOf('w1'), slowmo: EFC_SLOWMO.key, canon: keyCanon('KeyY'), log: EFC_LISTEN.log.map((x) => x.k).join(',') };
  });
  assert.ok(/idle/.test(r.idle.cls) && r.idle.lbl === 'LISTEN' && !r.idle.tick && r.idle.key === '1', '1 LISTEN always shown ' + JSON.stringify(r.idle));
  assert.ok(r.before.shown && r.before.keyShown && r.before.key === '1' && !r.before.lbl, JSON.stringify(r.before));
  assert.ok(r.before.full === 'none' && r.before.tick === 'block' && r.before.run && /EFC Imperial/.test(r.before.runFont) && r.before.tickW < 960 * 0.15,
    'collapsed: a short Imperial ticker by the Y key cap ' + JSON.stringify(r.before));
  assert.ok(r.half.full === 'flex' && r.half.tick === 'none' && r.half.lbl && r.half.veil, 'listening: the full lines, LISTEN, the veil ' + JSON.stringify(r.half));
  assert.ok(r.before.imperial && /EFC Imperial/.test(r.before.yfont), 'every letter shows in Imperial before 1 is held');
  assert.equal(r.before.text, 'We lost contact with squad Echo! Investigate.');
  assert.ok(r.before.left < 960 * 0.2 && r.before.bottom < 540 * 0.25, 'bottom left ' + JSON.stringify(r.before));
  assert.equal(r.before.border, '0px', 'no edge line'); assert.equal(r.before.bg, 'none', 'no box');
  assert.match(r.before.font, /EFC OSD/);
  assert.ok(r.half.on && r.half.dim && r.half.english > 0 && r.half.english < r.half.of, 'half a hold decodes part of the line ' + JSON.stringify(r.half));
  assert.equal(r.held, r.half.english, 'releasing 1 keeps the decoded letters');
  assert.ok(r.after.done && r.after.all && r.after.keyShown && r.after.log.includes('decoded'), JSON.stringify(r.after));
  assert.ok(r.bark.imperial && r.bark.bg !== 'none' && Math.abs(r.bark.size - 11) < 0.1, 'bark captions: C16 box, 11 px at least (its own size from 850 px high: W82), Imperial text ' + JSON.stringify(r.bark));
  assert.ok(r.bark.decoded && r.bark.live, 'listening decodes bark captions, old and new ' + JSON.stringify(r.bark));
  assert.ok(r.tap.from === 1 && r.tap.to === 0 && !r.tap.listened, 'a tap on 1 switches to the primary and does not listen ' + JSON.stringify(r.tap));
  assert.ok(r.tap.holdOn && r.tap.holdWi === 1, 'a hold on 1 listens and keeps the weapon ' + JSON.stringify(r.tap));
  assert.ok(r.ghost.n >= 1 && r.ghost.depthTest === false && r.ghost.op > 0.4 && r.ghost.skinned && r.ghost.far === 0, 'silhouettes ' + JSON.stringify(r.ghost));
  assert.ok(r.ghost.dolly[0] > 1.0 && r.ghost.dolly[1] < 1 && r.ghost.fov > r.ghost.base && r.ghost.din >= 2.4 && r.ghost.steady, 'dolly zoom: world wider, gun narrower ' + JSON.stringify(r.ghost));
  assert.ok(r.ghost.gain > 1.5 && r.ghost.ads === false, 'louder world, no aiming while listening ' + JSON.stringify(r.ghost));
  assert.deepEqual(r.snap, { on: false, block: true, ghosts: 0, ads: true, pose: null }, 'aiming snaps back to the weapon');
  assert.ok(r.ghost.pose && r.ghost.poseT >= EFC_POSE_IN, 'hand on the radio while listening ' + JSON.stringify(r.ghost));
  assert.ok(r.again, '1 again listens again');
  assert.ok(r.other.imperial && r.other.text === 'Column moving to the north road.', JSON.stringify(r.other));
  assert.ok(r.gone && !r.off && r.gainOff === 1, 'line gone, listening off, sound back');
  assert.deepEqual([r.bind, r.canon, r.slowmo], ['Digit1', 'KeyY', 'KeyT']);
  assert.ok(r.hb >= 3, 'heartbeat while listening ' + r.hb);
  assert.deepEqual(errors, []);
  console.log('listen and decode ok', JSON.stringify({ half: r.half, held: r.held, ghosts: r.ghost.n, log: r.log }));
} finally { await browser.close(); }
