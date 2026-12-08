// S2 player prone: hold C drops flat (view near the ground, lying hit volumes, crawl, no shot while going down), tap C or Space comes
// up to a crouch, sprint stands up; a Warden aims at the low chest.
import { openGame } from './harness.mjs';

const fails = [];
const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
const r = await page.evaluate(async () => {
  LOCK.fallback = true; startMatch({});
  for (let i = 0; i < 40; i++) matchTick(1 / 30, false);
  const e = PL.ent, out = {};
  for (const b of efcWardenBots()) { b.alive = false; b.respawnT = Infinity; } // nobody shoots during the test
  const tick = (n) => { for (let i = 0; i < n; i++) { matchTick(1 / 30, false); applyCamera(1 / 30, MATCH.time, false); } };
  const camY = () => camera.position.y - e.pos.y;
  out.standCam = +camY().toFixed(2); out.standChest = +(entChest(e, new V3()).y - e.pos.y).toFixed(2);
  KEYS.KeyC = true; tick(6); out.early = !!e.efcProne; tick(12); KEYS.KeyC = false;
  out.prone = !!e.efcProne;
  PL.held = true; tick(2); out.firedGoingDown = curW().mag; PL.held = false;
  tick(30);
  out.cam = +camY().toFixed(2); out.chest = +(entChest(e, new V3()).y - e.pos.y).toFixed(2);
  // crawl 2 s forward
  const p0 = e.pos.clone(); KEYS.KeyW = true; tick(60); KEYS.KeyW = false; out.crawl = +Math.hypot(e.pos.x - p0.x, e.pos.z - p0.z).toFixed(2);
  const mag0 = curW().mag; PL.held = true; tick(6); PL.held = false; tick(6); out.firedProne = mag0 - curW().mag;
  // tap C: up to a crouch
  dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyC' })); tick(30);
  out.afterTap = { prone: !!e.efcProne, crouch: PL.crouchToggle, cam: +camY().toFixed(2) };
  // again, then Space; then again, then sprint
  KEYS.KeyC = true; tick(20); KEYS.KeyC = false; out.prone2 = !!e.efcProne; KEYS.Space = true; tick(2); KEYS.Space = false; tick(20);
  out.afterSpace = { prone: !!e.efcProne, crouch: PL.crouchToggle, y: +(e.pos.y - gy0(e.pos.x, e.pos.z)).toFixed(2) };
  PL.crouchToggle = false; tick(10);
  KEYS.KeyC = true; tick(20); KEYS.KeyC = false; KEYS.ShiftLeft = true; KEYS.KeyW = true; tick(10); KEYS.ShiftLeft = false; KEYS.KeyW = false; tick(20);
  out.afterSprint = { prone: !!e.efcProne, crouch: PL.crouchToggle };
  return out;
});
console.log(JSON.stringify(r));
if (r.early) fails.push('prone before the hold time');
if (!r.prone) fails.push('hold C did not go prone');
if (!(r.cam < 0.6 && r.standCam > 1.4)) fails.push('view not near the ground: ' + r.cam);
if (!(r.chest < 0.4)) fails.push('chest point not on the ground: ' + r.chest);
if (!(r.crawl > 0.4 && r.crawl < 2.2)) fails.push('crawl distance in 2 s: ' + r.crawl);
if (!(r.firedProne > 0)) fails.push('cannot fire prone');
if (r.afterTap.prone || !r.afterTap.crouch || !(r.afterTap.cam > 0.8)) fails.push('tap C did not come up to a crouch: ' + JSON.stringify(r.afterTap));
if (!r.prone2 || r.afterSpace.prone || !r.afterSpace.crouch || r.afterSpace.y > 0.3) fails.push('Space did not come up to a crouch without a jump: ' + JSON.stringify(r.afterSpace));
if (r.afterSprint.prone || r.afterSprint.crouch) fails.push('sprint did not stand up: ' + JSON.stringify(r.afterSprint));
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 5));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-prone ok');
