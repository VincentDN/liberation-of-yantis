// LoYa mag-check OSD extras (64b-efc-loya-check-osd.js, S14 radar and S15 slow-mo ring): at rest both rows are hidden;
// during a held magazine check (hold R) both show; the radar draws one mark per extract with open and closed extracts drawn
// differently; efcCkoSlowFrac is 1 when ready and < 1 during and right after a slow-mo burst; after release both hide again.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 1920, h: 1080 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(() => {
    for (const e of entities) if (!e.isPlayer) e.off = true;
    PL.noFireT = 0;
    PL.ent.health = 100;
    const vis = (el) => !!el && !el.classList.contains('off') && el.checkVisibility({ checkVisibilityCSS: true });
    const key = (down, code = 'KeyR') => document.activeElement.dispatchEvent(
      new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }),
    );
    const step = (frames) => {
      for (let i = 0; i < frames; i++) {
        PL.ent.health = 100;
        matchTick(1 / 60, true);
      }
    };

    const probeRadar = (S, heading) => {
      const g = EFC_CKO.cv.getContext('2d');
      const origArc = g.arc, origFill = g.fill, origStroke = g.stroke;
      const ops = [];
      let lastArc = null;
      g.arc = function (x, y, rad, ...rest) {
        lastArc = { x, y, r: rad };
        return origArc.call(this, x, y, rad, ...rest);
      };
      g.fill = function (...args) {
        if (lastArc) ops.push({ op: 'fill', r: lastArc.r, style: g.fillStyle });
        lastArc = null;
        return origFill.apply(this, args);
      };
      g.stroke = function (...args) {
        if (lastArc) ops.push({ op: 'stroke', r: lastArc.r, style: g.strokeStyle, lw: g.lineWidth });
        lastArc = null;
        return origStroke.apply(this, args);
      };
      try {
        efcCkoRadar(S, heading);
      } finally {
        g.arc = origArc; g.fill = origFill; g.stroke = origStroke;
      }
      return ops;
    };

    // (a) At rest: both radar row and slow-mo ring are hidden
    step(10);
    const rest = {
      radarInBr: !!$('efcOsdBR').querySelector('.efcb-radar') && $('efcOsdBR').contains(EFC_CKO.radar),
      slowInBl: !!$('efcOsdBL').querySelector('.efcb-slow') && $('efcOsdBL').contains(EFC_CKO.slow),
      radarOff: EFC_CKO.radar.classList.contains('off'),
      slowOff: EFC_CKO.slow.classList.contains('off'),
      radarVis: vis(EFC_CKO.radar),
      slowVis: vis(EFC_CKO.slow),
    };

    // (b) Hold R to open slow magazine check: both radar and slow-mo ring show
    key(true, 'KeyR');
    step(170); // past EFC_MAG_CHECK_HOLD + EFC_MAG_SLOW.readout (2.1 s)
    const held = {
      activeCheck: !!EFC_BHUD.check,
      radarOff: EFC_CKO.radar.classList.contains('off'),
      slowOff: EFC_CKO.slow.classList.contains('off'),
      radarVis: vis(EFC_CKO.radar),
      slowVis: vis(EFC_CKO.slow),
    };

    // (c) Radar marks per extract, open vs closed drawn differently via efcCkoRadar draw calls
    const state1 = efcCall('raid:state');
    const ops1 = probeRadar(state1, efcBhudHeading(PL.yaw));
    const marks1 = ops1.filter((o) => o.r === 6);
    const halos1 = ops1.filter((o) => o.r === 11);
    const maxOpenAt = Math.max(...state1.extracts.map((x) => x.openAt || 0));
    const savedTimeLeft = MATCH.timeLeft;
    let state2, ops2, marks2;
    try {
      MATCH.timeLeft = Math.max(0, EFC_RAID.len - (maxOpenAt + 10));
      state2 = efcCall('raid:state');
      ops2 = probeRadar(state2, efcBhudHeading(PL.yaw));
      marks2 = ops2.filter((o) => o.r === 6);
    } finally {
      MATCH.timeLeft = savedTimeLeft;
    }

    // (d) Slow-mo fraction: 1 when ready, < 1 during and right after a burst
    const slowReady = {
      allowed: EFC_SLOWMO.allowed,
      rank: EFC_SLOWMO.perk.rank,
      frac: efcCkoSlowFrac(),
      waitCls: EFC_CKO.slow.classList.contains('wait'),
      offset: parseFloat(EFC_CKO.ring.getAttribute('stroke-dashoffset')),
    };
    const slowUsed = efcSlowmoPress();
    step(30); // 0.5 s into burst
    const slowBurst = {
      frac: efcCkoSlowFrac(),
      waitCls: EFC_CKO.slow.classList.contains('wait'),
      offset: parseFloat(EFC_CKO.ring.getAttribute('stroke-dashoffset')),
    };
    const burstDur = EFC_SLOWMO_RANKS[EFC_SLOWMO.perk.rank].dur;
    step(Math.ceil(burstDur * 60) + 10); // right after burst ends, recharging
    const slowAfter = {
      frac: efcCkoSlowFrac(),
      waitCls: EFC_CKO.slow.classList.contains('wait'),
      offset: parseFloat(EFC_CKO.ring.getAttribute('stroke-dashoffset')),
    };

    // (e) Release R to end magazine check: both hide again
    key(false, 'KeyR');
    step(130);
    const afterEnd = {
      activeCheck: !!EFC_BHUD.check,
      radarOff: EFC_CKO.radar.classList.contains('off'),
      slowOff: EFC_CKO.slow.classList.contains('off'),
      radarVis: vis(EFC_CKO.radar),
      slowVis: vis(EFC_CKO.slow),
    };

    return {
      rest,
      held,
      radar: {
        extractCount: state1.extracts.length,
        openCount: state1.extracts.filter((x) => x.open).length,
        closedCount: state1.extracts.filter((x) => !x.open).length,
        marks1,
        halos1,
        allOpenCount: state2.extracts.filter((x) => x.open).length,
        marks2,
      },
      slow: { slowReady, slowUsed, slowBurst, slowAfter },
      afterEnd,
    };
  });

  console.log(JSON.stringify(r));
  assert.deepEqual(r.rest, { radarInBr: true, slowInBl: true, radarOff: true, slowOff: true, radarVis: false, slowVis: false }, 'both rows start hidden at rest');
  assert.deepEqual(r.held, { activeCheck: true, radarOff: false, slowOff: false, radarVis: true, slowVis: true }, 'both rows show while magazine check is held');

  assert.ok(r.radar.extractCount >= 2, 'map has extracts: ' + r.radar.extractCount);
  assert.ok(r.radar.openCount > 0 && r.radar.closedCount > 0, 'map starts with both open and closed extracts');
  assert.equal(r.radar.marks1.length, r.radar.extractCount, 'one mark drawn per extract');
  const openMarks1 = r.radar.marks1.filter((m) => m.op === 'fill');
  const closedMarks1 = r.radar.marks1.filter((m) => m.op === 'stroke');
  assert.equal(openMarks1.length, r.radar.openCount, 'open extracts drawn filled');
  assert.equal(closedMarks1.length, r.radar.closedCount, 'closed extracts drawn hollow/stroked');
  assert.notEqual(openMarks1[0].style, closedMarks1[0].style, 'open and closed extracts use distinct styles');
  assert.equal(r.radar.halos1.length, 1, 'nearest open extract gets one ring halo');
  assert.equal(r.radar.allOpenCount, r.radar.extractCount, 'all extracts open once raid passes max openAt');
  assert.equal(r.radar.marks2.length, r.radar.extractCount, 'still one mark per extract when all are open');
  assert.equal(r.radar.marks2.filter((m) => m.op === 'fill').length, r.radar.extractCount, 'all extracts drawn filled once open');
  assert.equal(r.radar.marks2.filter((m) => m.op === 'stroke').length, 0);

  assert.equal(r.slow.slowReady.allowed, false);
  assert.ok(r.slow.slowReady.rank >= 1);
  assert.deepEqual(r.slow.slowReady.frac, { f: 1, wait: false }, 'slow-mo fraction is 1 when ready');
  assert.equal(r.slow.slowReady.waitCls, false);
  assert.equal(r.slow.slowReady.offset, 0);
  assert.equal(r.slow.slowUsed, true);
  assert.ok(r.slow.slowBurst.frac.f > 0 && r.slow.slowBurst.frac.f < 1 && !r.slow.slowBurst.frac.wait, 'fraction drains during slow-mo burst');
  assert.ok(r.slow.slowBurst.offset > 0, 'ring stroke-dashoffset reflects drain during burst');
  assert.ok(r.slow.slowAfter.frac.f >= 0 && r.slow.slowAfter.frac.f < 1 && r.slow.slowAfter.frac.wait === true, 'fraction < 1 and wait=true right after burst');
  assert.equal(r.slow.slowAfter.waitCls, true, 'wait class applied while recharging');
  assert.ok(r.slow.slowAfter.offset > 20, 'ring stroke-dashoffset reflects empty recharge start');

  assert.deepEqual(r.afterEnd, { activeCheck: false, radarOff: true, slowOff: true, radarVis: false, slowVis: false }, 'both rows hide again after check ends');
  assert.deepEqual(errors, []);
  console.log('test-loya-check-osd ok');
} finally {
  await browser.close();
}
