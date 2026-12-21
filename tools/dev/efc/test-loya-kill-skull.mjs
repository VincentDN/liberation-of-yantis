// LoYa S61 kill skull (75b-efc-loya-kill-skull.js): centred on the crosshair, 20 % smaller than S18, split in two by a slash (none with
// reduced motion); a player kill through applyDamage shows #efcSkull with .on and its SVG,
// Settings.efcHitMarker = false suppresses the skull, consecutive kills reuse one #efcSkull and restart its animation, no page errors.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 1920, h: 1080 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(() => {
    for (let i = 0; i < 10; i++) matchTick(1 / 30, false);
    const bots = entities.filter((e) => !e.isPlayer && e.alive), dir = new V3(0, 0, -1);
    for (const b of bots) b.off = true;
    PL.actT = MATCH.time + 1;
    const savedSetting = Settings.efcHitMarker;
    const out = { botCount: bots.length };
    try {
      // Non-lethal hit does not create or show the skull
      Settings.efcHitMarker = true;
      bots[0].health = 100; bots[0].protT = 0;
      applyDamage(bots[0], 10, PL.ent, 'test', false, dir);
      out.nonLethal = {
        alive: bots[0].alive,
        skullEl: !!document.getElementById('efcSkull'),
        n: EFC_SKULL.n,
      };

      // (b) With hit-marker setting off before #efcSkull exists, a kill shows no skull
      Settings.efcHitMarker = false;
      bots[0].health = 10; bots[0].protT = 0;
      applyDamage(bots[0], 200, PL.ent, 'test', false, dir);
      out.settingOffBefore = {
        alive: bots[0].alive,
        skullEl: !!document.getElementById('efcSkull'),
        n: EFC_SKULL.n,
      };

      // (a) Player kill shows #efcSkull with .on and its SVG inside
      Settings.efcHitMarker = true;
      bots[1].health = 10; bots[1].protT = 0;
      applyDamage(bots[1], 200, PL.ent, 'test', false, dir);
      const el1 = document.getElementById('efcSkull');
      out.firstKill = {
        alive: bots[1].alive,
        exists: !!el1,
        on: !!el1 && el1.classList.contains('on'),
        hasSvg: !!el1 && !!el1.querySelector('svg') && !!el1.querySelector('svg path'),
        count: document.querySelectorAll('#efcSkull').length,
        n: EFC_SKULL.n,
      };

      // (c) Second kill in a row reuses the same #efcSkull and restarts the animation (remove 'on' then add 'on')
      const seq = [];
      const origRemove = el1.classList.remove.bind(el1.classList);
      const origAdd = el1.classList.add.bind(el1.classList);
      el1.classList.remove = (...cls) => { seq.push('remove:' + cls.join(',')); return origRemove(...cls); };
      el1.classList.add = (...cls) => { seq.push('add:' + cls.join(',')); return origAdd(...cls); };
      try {
        bots[2].health = 10; bots[2].protT = 0;
        applyDamage(bots[2], 200, PL.ent, 'test', false, dir);
      } finally {
        el1.classList.remove = origRemove;
        el1.classList.add = origAdd;
      }
      const el2 = document.getElementById('efcSkull');
      const anims = typeof el2.getAnimations === 'function' ? el2.getAnimations().map((a) => a.animationName || a.id || 'anim') : [];
      out.secondKill = {
        alive: bots[2].alive,
        reused: el2 === el1,
        count: document.querySelectorAll('#efcSkull').length,
        on: el2.classList.contains('on'),
        seq,
        anims,
        n: EFC_SKULL.n,
      };

      // (b) With hit-marker setting off when #efcSkull already exists, a kill does not re-trigger .on
      el1.classList.remove('on');
      Settings.efcHitMarker = false;
      bots[3].health = 10; bots[3].protT = 0;
      applyDamage(bots[3], 200, PL.ent, 'test', false, dir);
      out.settingOffAfter = {
        alive: bots[3].alive,
        on: el1.classList.contains('on'),
        n: EFC_SKULL.n,
      };
    } finally {
      Settings.efcHitMarker = savedSetting;
    }
    return out;
  });

  console.log(JSON.stringify(r));
  assert.ok(r.botCount >= 4, 'need at least 4 bots on default map: ' + r.botCount);
  assert.deepEqual(r.nonLethal, { alive: true, skullEl: false, n: 0 }, 'non-lethal hit must not show skull');
  assert.deepEqual(r.settingOffBefore, { alive: false, skullEl: false, n: 1 }, 'hit-marker off suppresses skull creation');
  assert.deepEqual(r.firstKill, { alive: false, exists: true, on: true, hasSvg: true, count: 1, n: 2 }, 'player kill shows #efcSkull with .on and SVG');
  assert.equal(r.secondKill.alive, false);
  assert.equal(r.secondKill.reused, true, 'second kill reuses #efcSkull');
  assert.equal(r.secondKill.count, 1, 'only one #efcSkull in the page');
  assert.equal(r.secondKill.on, true, '#efcSkull stays .on after second kill');
  assert.deepEqual(r.secondKill.seq, ['remove:on', 'add:on'], 'animation restarted by removing then re-adding .on');
  assert.deepEqual(r.settingOffAfter, { alive: false, on: false, n: 4 }, 'hit-marker off suppresses .on when #efcSkull already exists');
  // S61: size and place at 1080p (S18 was 22 px wide), then which parts move
  const look = () => page.evaluate(() => {
    const el = efcSkullEl(); el.classList.remove('on'); const b = el.getBoundingClientRect();
    efcSkullShow();
    const names = document.getAnimations().map((a) => a.animationName).filter((n) => /^efcSkull/.test(n)).sort();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height, names };
  });
  assert.deepEqual(await look(), { x: 960, y: 540, w: 18, h: 20, names: ['efcSkull', 'efcSkullA', 'efcSkullB', 'efcSkullCut', 'efcSkullWhole'] });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.deepEqual((await look()).names, ['efcSkullFade'], 'reduced motion: fade only');
  assert.deepEqual(errors, []);
  console.log('test-loya-kill-skull ok');
} finally {
  await browser.close();
}
