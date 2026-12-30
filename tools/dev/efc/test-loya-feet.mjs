// U24: feet on the ground stay where they are put, on the flat, on slopes and on stairs, and a man lying down follows the ground (41b-efc-loya-feet.js).
// The same walks with the old feet and the new ones. The cloud has no sealed walking clips, so this is the plain walk; with the clips (the public beta,
// loya-foot-slide.mjs) the new feet slide less than 8 cm a metre everywhere.
import { openGame, startSolo } from './harness.mjs';
import { footLab } from './foot-slide.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const { browser, page, errors } = await openGame({ noMap: true });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; return mapEnsure('simoun'); }); await startSolo(page);
  const [was, now] = [await page.evaluate(`EFC.cfg.feetHold = false; (${footLab})()`), await page.evaluate(`EFC.cfg.feetHold = true; (${footLab})()`)];
  const sum = (R) => Object.values(R).reduce((s, r) => s + (r.slide || 0), 0);
  console.log(Object.keys(now).map((k) => k.padEnd(18) + JSON.stringify(was[k]) + ' -> ' + JSON.stringify(now[k])).join('\n'));
  ok(sum(now) < sum(was) * 0.25, `feet slide less than a quarter as far (${sum(was).toFixed(0)} -> ${sum(now).toFixed(0)})`);
  const worst = Object.entries(now).filter(([, r]) => r.slide > 25); ok(!worst.length, 'no walk slides more than 25 cm a metre ' + JSON.stringify(worst));
  for (const k of ['stairs up', 'stairs down']) { ok(now[k].jolt < 7, `${k}: the hips rise and sink smoothly (${now[k].jolt} cm in one picture, was ${was[k].jolt})`); ok(now[k].off < 3.5, `${k}: the foot that carries him is on the stair (${now[k].off} cm)`); }
  for (const k of ['prone slope', 'prone ridge', 'downed slope', 'downed ridge']) ok(now[k].sunk < 1 && now[k].highest < 45, `${k}: he lies along the ground (${JSON.stringify(now[k])}, was ${JSON.stringify(was[k])})`);
  ok(!errors.length, 'no errors ' + errors.slice(0, 2).join(' '));
} finally { await browser.close(); }
process.exit(bad ? 1 : 0);
