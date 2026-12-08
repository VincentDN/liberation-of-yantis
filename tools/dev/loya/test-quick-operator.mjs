// Operator screen outside the campaign, headless and muted: title Operator entry and Quick raid's Go both open it, Ready up starts a raid.
// Serve dist/ first: python3 -m http.server 8191 -d dist.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--mute-audio'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
for (const entry of ['#efcMmOperator', 'quick']) {
  await p.goto('about:blank'); await p.goto('http://localhost:8191/index.html'); await p.waitForTimeout(8000); await p.mouse.click(600, 400); await p.waitForTimeout(1500);
  if (entry === 'quick') { await p.click('#efcMmRaid'); await p.waitForTimeout(1500); await p.click('#efcRaidGo'); } else await p.click(entry);
  await p.waitForTimeout(1500);
  console.log(entry, 'screen', await p.evaluate(() => UI.screen), 'title', await p.title());
  await p.getByText('Ready up', { exact: true }).click();
  let st = ''; for (let i = 0; i < 25; i++) { await p.waitForTimeout(1500); st = await p.evaluate(() => MATCH.state + ' ' + MATCH.mode); if (st.startsWith('playing')) break; }
  console.log(entry, 'after ready', st);
}
console.log('errors', errs.slice(0, 3)); await b.close();
