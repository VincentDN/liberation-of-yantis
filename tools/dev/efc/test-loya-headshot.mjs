// LoYa S42 (45a-efc-loya-headshot.js): a player headshot kills any OPFOR soldier at once (elite Wardens and any weapon included),
// a body shot does not, a hostile's headshot on the player is unchanged, and the headshot kill asks for the crunch.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270, settings: { quality: 'low', map: 'claudov' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(() => {
    for (let i = 0; i < 10; i++) matchTick(1 / 30, false);
    const me = PL.ent, bots = entities.filter((e) => !e.isPlayer && e.alive), dir = new V3(0, 0, -1);
    for (const b of bots) b.off = true;
    PL.actT = MATCH.time + 1; // hitFeedback stays quiet until the player has acted in this life
    EFC_HS.log = []; const crunch = []; efcOn('hit:confirm', (h, k) => crunch.push([h, k]));
    const shoot = (b, dmg, head, a = me) => { b.health = 100; b.protT = 0; b.alive = true; applyDamage(b, dmg, a, 'test', head, dir); return { alive: b.alive, health: b.health }; };
    const out = {};
    out.body = shoot(bots[0], 20, false);
    out.head = shoot(bots[1], 20, true);
    bots[2].efcElite = true; out.elite = shoot(bots[2], 5, true);
    bots[3].efcShwMade = true; out.shield = shoot(bots[3], 5, true);
    // hostile headshot on the player: the filter stays out of it
    me.health = 100; me.protT = 0; const hb = bots[4]; hb.alive = true;
    const before = EFC_HS.log.length; applyDamage(me, 20, hb, 'test', true, dir);
    out.player = { health: me.health, logged: EFC_HS.log.length - before };
    EFC.cfg.headshotKill = false; out.off = shoot(bots[5], 20, true); EFC.cfg.headshotKill = true;
    out.crunch = crunch.filter(([h, k]) => h && k).length;
    out.log = EFC_HS.log.length;
    return out;
  });
  console.log(JSON.stringify(r));
  assert.equal(r.body.alive, true, 'body shot is not a kill');
  assert.equal(r.head.alive, false, 'headshot kills');
  assert.equal(r.elite.alive, false, 'elite Warden headshot kills');
  assert.equal(r.shield.alive, false, 'Shield Warden headshot kills');
  assert.equal(r.player.logged, 0, 'hostile headshot on the player untouched');
  assert.ok(r.player.health > 0 && r.player.health < 100, 'player took the normal hit');
  assert.equal(r.off.alive, true, 'setting off: back to the multiplier');
  assert.ok(r.crunch >= 3, 'headshot kills confirmed for the crunch');
  assert.deepEqual(errors.filter((e) => !/favicon|404/.test(e)), []);
  console.log('test-loya-headshot: ok');
} finally { await browser.close(); }
