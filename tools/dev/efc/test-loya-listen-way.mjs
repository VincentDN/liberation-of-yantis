// LoYa EX1 (Vincent, 1 Jan 2027; 64-efc-bodycam-hud.js): while 1 is held the bottom right shows an arrow to the nearest open extract, its name
// and distance, and nothing else of the magazine check. It turns with the camera, shows with empty hands too, and goes on release, on aim and
// when downed. No extracts (the range): no line. The fire selector's readout never carries an old extract line.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 1280, h: 720, settings: { map: 'claudov' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(() => {
    for (const e of entities) if (!e.isPlayer) e.off = true;
    const key = (down, code) => document.activeElement.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
    const step = (n) => { for (let i = 0; i < n; i++) { PL.ent.health = 100; matchTick(1 / 30, false); } };
    const press = () => { key(true, 'Digit1'); EFC_LISTEN.press.t = -1e9; }, release = () => key(false, 'Digit1');
    const vis = (q) => { const e = document.querySelector(q); return !!e && e.checkVisibility({ checkVisibilityCSS: true }); };
    const see = () => ({ on: efcListenOn(), box: vis('#efcOsdBR'), arrow: vis('.efcb-arw'), deg: +(/rotate\((-?\d+)/.exec(document.querySelector('.efcb-arw')?.style.transform || '') || [])[1],
      dist: vis('.efcb-dist') ? document.querySelector('.efcb-dist').textContent : '', wpn: vis('.efcb-wpn'), ammo: vis('.efcb-ammo'), ticks: vis('.efcb-tk'), radar: vis('.efcb-radar'), clock: vis('#efcOsdTR') });
    const want = () => { // worked out here, from the map's own list
      const p = PL.ent.pos, x = efcRaidExtracts().filter((q) => q.open).sort((a, b) => a.d - b.d)[0], f = { x: -Math.sin(PL.yaw), z: -Math.cos(PL.yaw) }, t = { x: x.x - p.x, z: x.z - p.z };
      return { deg: Math.atan2(f.x * t.z - f.z * t.x, f.x * t.x + f.z * t.z) * 180 / Math.PI, d: Math.round(x.d), last: x.name.split(' ').pop().toUpperCase() };
    };
    const o = {}; step(10); o.rest = see();
    press(); step(60); o.hold = see(); o.holdWant = want();
    PL.yaw += 1.3; step(3); o.turn = see(); o.turnWant = want();
    release(); step(3); o.released = see(); step(30);
    press(); step(15); dispatchEvent(new MouseEvent('mousedown', { button: 2 })); step(3); o.aim = see(); dispatchEvent(new MouseEvent('mouseup', { button: 2 })); release(); step(30);
    efcEmit('fire:mode', curW()); step(3); o.selector = see(); step(60);
    press(); step(15); PL.ent.efcDowned = true; EFC_BHUD.t = 0; efcEmit('listen:change', false); efcBhudUpdate(); o.downed = see(); PL.ent.efcDowned = null; release(); step(30);
    EFC_KIT.bare = true; step(5); o.bareRest = see(); press(); step(15); o.bare = see(); o.bareOn = efcBareHands(); release(); step(3); o.bareAfter = see(); EFC_KIT.bare = false; step(30);
    const f = EFC.services['map:data'], md = f(); EFC.services['map:data'] = () => ({ ...md, extracts: [] }); press(); step(15); o.none = see(); release(); EFC.services['map:data'] = f; step(30);
    key(true, 'KeyR'); step(130); o.check = see(); key(false, 'KeyR');
    return o;
  });
  const near = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180) <= 2, line = (w) => `${w.last} ${w.d}m`;
  assert.ok(!r.rest.box, 'nothing bottom right at rest ' + JSON.stringify(r.rest));
  for (const [k, w] of [['hold', r.holdWant], ['turn', r.turnWant]]) {
    assert.ok(r[k].on && r[k].box && r[k].arrow && near(r[k].deg, w.deg), `${k}: the arrow points at the nearest open extract ` + JSON.stringify([r[k], w]));
    assert.equal(r[k].dist, line(w), k + ': its name and distance');
    assert.ok(!r[k].wpn && !r[k].ammo && !r[k].ticks && !r[k].radar && !r[k].clock, `${k}: only that line ` + JSON.stringify(r[k]));
  }
  assert.ok(!near(r.hold.deg, r.turn.deg), 'it turns with the camera');
  for (const k of ['released', 'aim', 'downed', 'bareRest', 'bareAfter', 'none']) assert.ok(!r[k].box, k + ': no line ' + JSON.stringify(r[k]));
  assert.ok(r.selector.box && r.selector.wpn && !r.selector.arrow && !r.selector.dist, 'the fire selector shows the gun alone ' + JSON.stringify(r.selector));
  assert.ok(r.bareOn && r.bare.box && r.bare.arrow && /\d+m$/.test(r.bare.dist), 'empty hands: the arrow shows ' + JSON.stringify(r.bare));
  assert.ok(r.none.on, 'listening works without extracts');
  assert.ok(r.check.arrow && r.check.wpn && r.check.radar && r.check.clock, 'hold R still shows everything ' + JSON.stringify(r.check));
  assert.deepEqual(errors, []);
  console.log('test-loya-listen-way ok', JSON.stringify({ hold: r.hold, want: r.holdWant }));
} finally { await browser.close(); }
