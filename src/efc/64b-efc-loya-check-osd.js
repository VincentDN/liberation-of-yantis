/* LoYa mag-check OSD extras (Vincent, ROADMAP S14 and S15): while R is held for a magazine check the bodycam HUD (64-efc-bodycam-hud.js)
   also shows a small radar bottom right that lights up every extract (open ones bright, closed ones hollow, the nearest ringed;
   heading up, the rim just past the farthest extract, at least EFC_CKO.minRange metres) and a small slow-mo recharge circle bottom left
   (key cap T and a ring that fills while the perk recharges and drains during a burst; 78-efc-slowmo.js no longer posts "Slow-mo ready").
   Both are extra rows in the bodycam boxes, drawn here only during the check; the rest of the box is 64's. */
const EFC_CKO = { radar: null, cv: null, slow: null, ring: null, minRange: 60, px: 52 };

function efcCkoBuild() {
  if (EFC_CKO.radar || typeof document === 'undefined' || !$('efcOsdBR') || !$('efcOsdBL')) return !!EFC_CKO.radar;
  const st = document.createElement('style'); st.id = 'efcCkoCss';
  st.textContent = `
.efc-osd > div.efcb-radar { height: calc(${EFC_CKO.px + 4} * var(--p)); }
.efcb-radar canvas { width: calc(${EFC_CKO.px} * var(--p)); height: calc(${EFC_CKO.px} * var(--p)); filter: drop-shadow(0 0 calc(1 * var(--p)) rgba(0,0,0,.7)); }
.efcb-slow svg { width: calc(9 * var(--p)); height: calc(9 * var(--p)); overflow: visible; filter: drop-shadow(0 0 calc(1 * var(--p)) rgba(0,0,0,.75)); }
.efcb-slow circle { fill: none; stroke: var(--ink); stroke-width: 2.2; }
.efcb-slow circle.bg { opacity: .25; }
.efcb-slow.wait circle.fg { opacity: .7; }`;
  document.head.appendChild(st);
  const br = $('efcOsdBR'), bl = $('efcOsdBL');
  EFC_CKO.radar = document.createElement('div'); EFC_CKO.radar.className = 'efcb-radar off';
  EFC_CKO.cv = document.createElement('canvas'); EFC_CKO.cv.width = EFC_CKO.cv.height = 128;
  EFC_CKO.radar.appendChild(EFC_CKO.cv); br.insertBefore(EFC_CKO.radar, br.firstChild);
  EFC_CKO.slow = document.createElement('div'); EFC_CKO.slow.className = 'efcb-slow off';
  // r = 4, circumference 25.13; the ring starts at the top and fills clockwise
  EFC_CKO.slow.innerHTML = '<span class="efcb-k">T</span><svg viewBox="-5 -5 10 10" aria-hidden="true"><circle class="bg" r="4"/>'
    + '<circle class="fg" r="4" transform="rotate(-90)" stroke-dasharray="25.13 25.13" stroke-dashoffset="0"/></svg>';
  EFC_CKO.ring = EFC_CKO.slow.querySelector('.fg');
  const hp = bl.querySelector('.efcb-hp'); bl.insertBefore(EFC_CKO.slow, hp || null);
  return true;
}

/* Fraction of the ring: 1 when ready, filling while it recharges, draining during a burst; null without the perk or in dev toggle mode */
function efcCkoSlowFrac() {
  if (typeof EFC_SLOWMO === 'undefined' || EFC_SLOWMO.allowed) return null;
  const P = EFC_SLOWMO.perk, R = EFC_SLOWMO_RANKS[P.rank];
  if (!R) return null;
  if (P.left > 0) return { f: P.left / R.dur, wait: false };
  if (P.cool > 0) return { f: 1 - P.cool / R.cool, wait: true };
  return { f: 1, wait: false };
}

function efcCkoRadar(S, heading) {
  const cv = EFC_CKO.cv, g = cv.getContext('2d'), W = cv.width, c = W / 2, rim = c - 7, me = PL.ent.pos;
  g.clearRect(0, 0, W, W);
  g.strokeStyle = 'rgba(246,244,236,.35)'; g.lineWidth = 2;
  g.beginPath(); g.arc(c, c, rim, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(246,244,236,.18)'; g.beginPath(); g.arc(c, c, rim / 2, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#f6f4ec'; g.beginPath(); g.moveTo(c, c - 7); g.lineTo(c + 5, c + 5); g.lineTo(c - 5, c + 5); g.closePath(); g.fill(); // you, facing up
  const list = (S.extracts || []).slice().sort((a, b) => a.d - b.d), near = list.find((x) => x.open) || list[0];
  const range = Math.max(EFC_CKO.minRange, (list.length ? list[list.length - 1].d : 0) * 1.12);
  for (const x of list) {
    const rel = (Math.atan2(x.x - me.x, -(x.z - me.z)) * 180 / Math.PI - heading) * Math.PI / 180;
    const r = Math.min(rim, (x.d / range) * rim), px = c + Math.sin(rel) * r, py = c - Math.cos(rel) * r;
    g.beginPath(); g.arc(px, py, 6, 0, Math.PI * 2);
    if (x.open) { g.fillStyle = '#f6f4ec'; g.fill(); } else { g.strokeStyle = 'rgba(246,244,236,.6)'; g.lineWidth = 2.5; g.stroke(); }
    if (x === near) { g.strokeStyle = '#f6f4ec'; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 11, 0, Math.PI * 2); g.stroke(); }
  }
}

function efcCkoUpdate() {
  if (!efcCkoBuild()) return;
  const check = typeof EFC_BHUD !== 'undefined' && !!EFC_BHUD.check && Settings.efcHudBodycam !== false;
  hudCls(EFC_CKO.radar, 'off', !check);
  const sl = check ? efcCkoSlowFrac() : null;
  hudCls(EFC_CKO.slow, 'off', !sl);
  if (!check) return;
  const S = efcCall('raid:state') || {};
  efcCkoRadar(S, efcBhudHeading(typeof efcFreeLookYaw === 'function' ? efcFreeLookYaw() : PL.yaw));
  if (sl) {
    hudCls(EFC_CKO.slow, 'wait', sl.wait);
    EFC_CKO.ring.setAttribute('stroke-dashoffset', (25.13 * (1 - Math.max(0, Math.min(1, sl.f)))).toFixed(2));
  }
}

efcOn('tick', () => { if (efcRaidLive()) efcCkoUpdate(); });
efcOn('raid:begin', () => { efcCkoBuild(); if (EFC_CKO.radar) { EFC_CKO.radar.classList.add('off'); EFC_CKO.slow.classList.add('off'); } });
