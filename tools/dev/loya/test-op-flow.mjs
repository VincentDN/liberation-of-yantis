// LoYa operation flow, headless and muted: index.html#loya-op shows the operator screen, Ready up starts the raid.
// Serve dist/ first: python3 -m http.server 8191 -d dist. Usage: node tools/dev/loya/test-op-flow.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--mute-audio'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
await p.goto('http://localhost:8191/index.html'); await p.waitForTimeout(1500);
await p.evaluate(() => { localStorage.setItem('loya-op', JSON.stringify({ id: 'op1', region: 'ilyra', op: 'checkpoint', map: 'claudov', night: false, seed: 7, rebel: { id: 'r1', name: 'Mira', level: 1, perks: { slowmo: 1 }, cosmetics: {} } })); });
await p.goto('about:blank'); await p.addInitScript(() => { const t = setInterval(() => { if (typeof uiGo === 'function' && !window.__wrapped) { window.__wrapped = 1; const o = uiGo; window.__gos = []; uiGo = function (...a) { window.__gos.push(a[0] + ' <- ' + (new Error().stack.split('\n')[2] || '').trim()); return o.apply(this, a); }; } }, 5); }); await p.goto('http://localhost:8191/index.html#loya-op');
for (let i = 0; i < 3; i++) { await p.waitForTimeout(1000); const s = await p.evaluate(() => ({ on: [...document.querySelectorAll('.scr.on')].map(e => e.id), hash: location.hash, op: typeof EFC !== 'undefined' && !!EFC.loya.op, gos: window.__gos })); console.log(i, JSON.stringify(s)); }
await p.screenshot({ path: '/tmp/mx/op.png' });
await p.getByText('Ready up', { exact: true }).click();
for (let i = 0; i < 20; i++) { await p.waitForTimeout(1500); const m = await p.evaluate(() => [MATCH.mode, MATCH.state, UI.screen, document.querySelector('#matchload') && !document.querySelector('#matchload').classList.contains('hidden')]); if (m[1] === 'playing') { console.log('raid', JSON.stringify(m)); break; } if (i % 5 === 0 || i === 19) console.log('t', i, JSON.stringify(m)); }
console.log('errors', errs.filter(e => !/Failed to load resource/.test(e)).slice(0, 5)); await p.screenshot({ path: '/tmp/mx/raid.png' }); await b.close();
