// Kaiser Cat on the Tutorial & Firing Range (ROADMAP S31): he and Grey stand on the platform, Kaiser Cat's forearms on the yellow rail,
// looking at him shows his name and role, F opens the talk, a number key answers, Escape ends it and the range goes on; Grey shows his
// name only. Run after python3 build.py: node tools/dev/efc/test-range-fox.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: 960, h: 540, settings: { map: 'claudov', mode: 'raid', quality: 'low' } });
const ok = (name) => console.log('ok   ' + name);
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
  const at = await page.evaluate(() => {
    for (let k = 0; k < 60; k++) matchTick(1 / 30, false);
    const [fox, grey] = EFC_FOX.figs, J = fox.M.J, rail = -6.5 + 3.2 - 0.03;
    return {
      figs: EFC_FOX.figs.length, kinds: EFC_RANGE.guns.filter((g) => g.kind === 'npc' || g.kind === 'tag').map((g) => g.kind + ':' + g.name),
      feet: [J[J_FTL].y, J[J_FTR].y, grey.M.J[J_FTL].y].map((v) => +v.toFixed(2)),
      forearms: [J[J_HAL], J[J_HAR], J[J_ELL], J[J_ELR]].map((p) => [+(p.x - rail).toFixed(2), +p.y.toFixed(2)]),
      mask: !!fox.mask && fox.mask.parent === fox.M.bones[SB.HEA], bubble: fox.bubble.visible && fox.bubble.userData.text,
      bones: [J_HAL, J_HAR].map((j) => fox.M.J[j].distanceTo(fox.M.J[j === J_HAL ? J_ELL : J_ELR])).map((v) => +v.toFixed(3)),
      col: EFC_FOX.collide.every(([x0, x1, z0, z1]) => COL.some((c) => c.x0 === x0 && c.x1 === x1 && c.z0 === z0 && c.z1 === z1 && c.noRay)),
    };
  });
  console.log(JSON.stringify(at));
  assert.equal(at.figs, 2); assert.deepEqual(at.kinds, ['npc:Kaiser Cat', 'tag:Grey']);
  assert.ok(at.feet[0] > 0.7 && at.feet[0] < 0.85 && at.feet[2] > 0.7, 'standing on the deck');
  for (const [dx, y] of at.forearms) assert.ok(Math.abs(dx) < 0.3 && y > 1.7 && y < 1.82, 'forearms on the rail top: ' + JSON.stringify(at.forearms));
  assert.deepEqual(at.bones, [0.265, 0.265], 'forearms keep their length'); assert.ok(at.mask, 'the cat mask on his head'); assert.equal(at.bubble, '!');
  assert.ok(at.col, 'collision blocks that stop soldiers only');
  ok('Kaiser Cat leans on the platform rail in his cat mask under a "!" bubble, Grey stands by the wall, both block walking only');

  const talk = await page.evaluate(() => {
    const look = (x, z, tx, ty, tz) => {
      PL.ent.pos.set(x, 0, z); PL.ent.vel.set(0, 0, 0);
      for (let k = 0; k < 5; k++) matchTick(1 / 30, false);
      camera.position.set(x, 1.62, z); camera.lookAt(tx, ty, tz); camera.updateMatrixWorld();
      return efcRangePick();
    };
    const key = (code, type = 'keydown') => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
    const out = {};
    const g = look(0.2, 16.2, -3.8, 1.95, 16.2); // 4 m away, across the range floor
    out.far = g && g.name; out.prompt = EFC_RANGE.prompt.textContent;
    const gr = look(-2.6, 13.6, -6.3, 1.7, 14.7); out.grey = gr && gr.kind + ':' + EFC_RANGE.prompt.textContent;
    key('KeyF'); key('KeyF', 'keyup'); out.greyTalk = EFC_FOX_TALK.open;
    look(-2.5, 16.2, -3.8, 1.95, 16.2); key('KeyF'); key('KeyF', 'keyup');
    matchTick(1 / 30, false);
    out.open = EFC_FOX_TALK.open; out.hello = document.querySelector('.efc-fox-say').textContent; out.opts = document.querySelectorAll('.efc-fox-btn').length;
    out.overlay = efcUiOverlayOpen(); out.bubble = EFC_FOX.figs[0].bubble.visible;
    key('KeyW'); out.walk = !!KEYS.forward || Object.values(KEYS).some(Boolean); key('KeyW', 'keyup');
    key('Digit2'); out.answer = document.querySelector('.efc-fox-say').textContent; out.pages = 1; for (; /Go on/.test(document.querySelector('.efc-fox-btn').textContent); out.pages++) key('Digit1');
    key('Digit1'); out.again = document.querySelectorAll('.efc-fox-btn').length; out.seen = document.querySelectorAll('.efc-fox-btn.seen').length;
    key('Escape'); out.closed = !EFC_FOX_TALK.open && !document.querySelector('.efc-fox.on'); out.state = MATCH.state;
    out.after = EFC_FOX.figs[0].bubble.userData.text;
    return out;
  });
  console.log(JSON.stringify(talk));
  assert.equal(talk.far, 'Kaiser Cat', 'he answers to a look from 4 m'); assert.match(talk.prompt, /Talk to\s*Kaiser Cat\s*· Game developer/);
  assert.equal(talk.grey, 'tag:Grey · Tester'); assert.equal(talk.greyTalk, false, 'Grey has nothing to say');
  assert.ok(talk.open && /Kaiser Cat/.test(talk.hello) && talk.opts === 5, 'F opens the talk: ' + talk.hello);
  assert.ok(talk.overlay, 'an open overlay, so the freed cursor is not a pause'); assert.equal(talk.bubble, false); assert.equal(talk.walk, false, 'keys stay in the talk');
  assert.match(talk.answer, /Greece and Bosnia/); assert.equal(talk.pages, 2, 'one paragraph at a time'); assert.equal(talk.again, 5, 'back to the questions'); assert.equal(talk.seen, 1);
  assert.ok(talk.closed && talk.state === 'playing', 'Escape ends the talk and the range goes on'); assert.equal(talk.after, '...');
  ok('a look shows "Kaiser Cat · Game developer" (Grey: "Grey · Tester"), F talks, 2 answers, keys stay in the talk, Escape ends it');
  assert.deepEqual(errors, []);
  ok('no page errors');
} finally { await browser.close(); }
