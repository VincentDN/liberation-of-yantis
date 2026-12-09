// Build number taps, headless and muted: one tap opens the changelog, seven quick taps the developer menu. Serve dist/ on 8191 first.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--mute-audio'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:8191/index.html'); await p.waitForTimeout(8000); await p.mouse.click(600, 400); await p.waitForTimeout(2000);
await p.click('#efcBuild'); await p.waitForTimeout(900);
console.log('changelog open', await p.evaluate(() => !!document.getElementById('efcLoyaCl')?.open), 'items', await p.locator('.efc-cl-day li').count());
await p.screenshot({ path: '/tmp/mx/changelog.png' });
await p.click('.efc-cl-x'); await p.waitForTimeout(300); console.log('after-close open=', await p.evaluate(() => document.getElementById('efcLoyaCl').open));
await p.evaluate(() => { for (let i = 0; i < 7; i++) document.getElementById('efcBuild').click(); });
await p.waitForTimeout(700);
console.log('dev open', await p.evaluate(() => document.getElementById('efcDevMenu').open), 'changelog open', await p.evaluate(() => document.getElementById('efcLoyaCl').open));
console.log('errors', errs); await b.close();
