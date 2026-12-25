// W82: captions you can follow. The loudest moment of a raid at every window size and text size: three Wardens shout, three allies talk (two
// of each in view on one line, one of each behind you), three long radio lines read out while you listen, a message in the middle, the
// objective at the top left. No caption may cover another, the HUD's own text, or leave the window. One switch (Settings, Captions) and one
// text size for all of them. SHOTS=dir also writes the pictures; CHECK=0 only prints. Muted.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
import { SIZES } from './loya-screens-lib.mjs';
const dir = process.env.SHOTS, check = process.env.CHECK !== '0', bad = []; if (dir) mkdirSync(dir, { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']), { page, errors } = await openGame({ browser, w: 1280, h: 720, settings: { map: 'claudov', quality: 'low' } });
try {
  const info = await page.evaluate(() => {
    window.requestAnimationFrame = () => 0; EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; Math.random = efcRng(5); EFC.cfg.graceTime = 0;
    const allies = [['mila', 'Mila', 'marksman'], ['dragan', 'Dragan', 'machinegunner'], ['ivana', 'Ivana', 'insurgent']].map(([id, name, c]) => ({ id, name, class: c, level: 2 }));
    const op = { id: 's', op: 'ambush', map: 'claudov', seed: 5, night: false, rebel: { id: 'player', name: 'Ana', level: 1, perks: {} }, allies };
    EFC.loya.op = op; efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); startMatch({}); for (let i = 0; i < 45; i++) matchTick(1 / 30, false);
    const me = PL.ent, W = efcWardenBots().filter((b) => b.alive).slice(0, 3), A = EFC_ALLY.on.slice(0, 3);
    let at = null; for (let i = 0; i < NAV.count && !at; i += 5) { const x = NAV.nx[i], y = NAV.ny[i], z = NAV.nz[i]; if (NAV.comp[i] === NAV.mainComp && Math.abs(y - gy0(x, z)) < 0.1 && [-3, 0, 3].every((d) => lineClear(new V3(x, y + 1.6, z), new V3(x + d, y + 2, z - 12)))) at = [x, y, z]; }
    for (const e of entities) if (!e.isPlayer && !W.includes(e) && !A.includes(e)) { e.off = true; e.alive = false; if (e.model) e.model.root.visible = false; }
    const put = (e, x, z) => { e.pos.set(at[0] + x, at[1], at[2] + z); e.yaw = e.lookYaw = Math.PI; e.model.root.visible = true; };
    window.SCENE = (size) => {
      if (size) { Settings.efcCapSize = size; if (typeof efcCapSize === 'function') efcCapSize(); }
      efcBarkCaptionClear(); efcBanterClear(); efcRadioUiHide(); me.pos.set(...at); me.yaw = PL.yaw = 0; PL.pitch = 0; me.health = 100;
      put(W[0], 0.6, -12); put(W[1], -0.5, -13); put(W[2], 3, 9); put(A[0], -0.3, -7); put(A[1], 1.1, -8); put(A[2], -3, 6);
      for (const e of [...W, ...A]) animSoldier(e, 1 / 30);
      camera.position.set(at[0], at[1] + 1.6, at[2]); camera.rotation.set(0, 0, 0, 'YXZ'); camera.updateMatrixWorld(); hudMsg('HQ is answering their calls. Destroy their radio set to stop it', 'none', 9);
      ['Fuck, Charlie is down!', 'Plates! They hit plates! I’m good!', 'I’ll take the right.'].forEach((line, i) => efcBarkCaptionShow({ id: W[i].id, kind: 't', line, pos: W[i].pos.toArray(), at: MATCH.time }));
      for (const r of EFC_BARK_CAPTIONS.rows) r.expires = 1e9;
      ['They burned the mill at Vrisi and nobody has slept there since. We go back when this is over.', 'Contact! By the wall, two of them!', 'I am hit, but I can still walk. Keep going and do not wait for me.'].forEach((t, i) => efcBanterSay(A[i], t, 'k' + i, 0, 1e9));
      for (const t of ["Charlie's post: contact at our position, send the reaction force!", 'Actual: special forces deployed. They know where the rebels were last seen.', "Actual: reinforcement squad dispatched to Charlie's post. Hold until they arrive."]) efcEmit('radio:intercept', { text: t, secs: 999 });
      KEYS.Digit1 = true; if (!EFC_LISTEN.on) { efcListenKey(true); EFC_LISTEN.press.t = -1e9; }
      for (let i = 0; i < 90; i++) { KEYS.Digit1 = true; if (i % 7 === 0) EFC_CAP.boxes = null; efcEmit('tick', 1 / 30); } // (what is on screen is measured four times a second by the clock on the wall, and these three seconds pass in a moment)
      for (const a of document.getAnimations()) try { a.finish(); } catch (e) { /* endless ones */ }
    };
    window.BOXES = () => {
      const R = [], add = (k, el) => { if (!el || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return; const g = document.createRange(); g.selectNodeContents(el); const q = k[0] === 'h' ? g.getBoundingClientRect() : el.getBoundingClientRect(); if (q.width > 1 && el.textContent.trim()) R.push({ k: k + ' ' + el.textContent.trim().slice(0, 22), q }); };
      document.querySelectorAll('.efc-bark-caption').forEach((e) => add('enemy', e)); document.querySelectorAll('.efc-talk').forEach((e) => add('ally', e)); document.querySelectorAll('.efcr-ln').forEach((e) => add('radio', e));
      for (const id of ['msg', 'efcObj', 'efcAmbObj', 'efcCompass', 'efcRtoMark', 'efcCutMark', 'efcObjMark']) add('hud:' + id, $(id)); add('hud:keys', document.querySelector('#efcRadio .efcr-bar')); document.querySelectorAll('.efc-osd').forEach((e) => add('hud:osd', e));
      const over = [], out = [];
      R.forEach((a, i) => { if (a.k[0] !== 'h' && (a.q.left < -1 || a.q.top < -1 || a.q.right > innerWidth + 1 || a.q.bottom > innerHeight + 1)) out.push(a.k);
        for (const b of R.slice(i + 1)) { if ((a.k[0] === 'h' && b.k[0] === 'h') || (a.k[0] === 'r' && /^(radio|hud:keys)/.test(b.k))) continue; // (the radio's block is one tilted column)
          const w = Math.min(a.q.right, b.q.right) - Math.max(a.q.left, b.q.left), h = Math.min(a.q.bottom, b.q.bottom) - Math.max(a.q.top, b.q.top); if (w > 1 && h > 1) over.push(`${a.k} / ${b.k} ${Math.round(w)}x${Math.round(h)}`); } });
      const px = (s) => { const e = document.querySelector(s); return e ? +parseFloat(getComputedStyle(e).fontSize).toFixed(1) : 0; };
      return { n: R.filter((r) => r.k[0] !== 'h').length, over, out, px: [px('.efc-bark-caption'), px('.efc-talk'), px('.efcr-ln')] };
    };
    return { at, w: W.length, a: A.length };
  });
  console.log(JSON.stringify(info));
  const px = {};
  for (const [w, h] of SIZES) for (const size of ['1', '1.5']) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForFunction((h) => innerHeight === h && document.documentElement.style.getPropertyValue('--app-h') === h + 'px', h, { polling: 50 }); // (the page's own resize has run: a slow machine takes longer)
    const r = await page.evaluate((s) => { SCENE(s); return BOXES(); }, size), name = `${w}x${h}@${size}`; (px[`${w}x${h}`] ||= []).push(r.px);
    console.log(name, JSON.stringify(r)); if (r.over.length || r.out.length || r.n !== 9) bad.push(name);
    if (dir) { await page.evaluate(() => { renderer.info.reset(); renderFrame(0); }); await page.screenshot({ path: path.join(dir, `${name}.png`), timeout: 300000 }); }
  }
  const off = await page.evaluate(() => { SCENE('1'); Settings.efcBarkCaptions = false; if (typeof efcCapSwitch === 'function') efcCapSwitch(); efcEmit('tick', 1 / 30); const n = BOXES().n; efcEmit('radio:intercept', { text: 'x y z', secs: 9 }); efcBanterSay(EFC_ALLY.on[0], 'no', 'no', 0, 9); efcEmit('tick', 1 / 30); const m = BOXES().n, key = document.querySelector('#efcRadio .efcr-lbl').checkVisibility(); Settings.efcBarkCaptions = true; return { n, m, key }; });
  console.log('off', JSON.stringify(off));
  if (check) {
    assert.deepEqual(bad, [], 'captions cover something or leave the window');
    for (const [k, [a, b]] of Object.entries(px)) for (let i = 0; i < 3; i++) assert.ok(Math.abs(b[i] / a[i] - 1.5) < 0.02, `one text size for all ${k} ${a} ${b}`);
    assert.deepEqual(off, { n: 0, m: 0, key: true }, 'one switch for all, the listen key stays');
    assert.deepEqual(errors, []); console.log('PASS captions');
  }
} finally { await browser.close(); }
