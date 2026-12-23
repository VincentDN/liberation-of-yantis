/* LoYa: the order menu for the allied militia (Vincent, 22 Dec 2026: "give them orders with a radial menu called by holding F"). Partisan's
   five orders (island/convoy/sim-orders.js) round a ring; the mouse picks one while F is held, letting go gives it.
   - Only while an ally is on his feet. A tap of F is still the knife; the takedown, a container in reach and a revive keep F first
     (10-efc-loya-use.js). Holding F to draw the knife is not available then.
   - The orders are about what the crosshair rests on when the menu opens: the ground for Move, a hostile (or the ground) for Attack, the
     direction for Cover. With the crosshair on an ally close by, only he is told.
   - The left button gives the order too, the right one or Escape closes the menu, 1 to 5 pick from the keyboard. Walking goes on. */
const EFC_ORD = { hold: 0.22, dead: 18, reach: 70, down: false, t: 0, open: false, x: 0, y: 0, pick: -1, ctx: null, el: null, items: [], used: false, hintAt: -1 };
const EFC_ORD_LIST = [['follow', 'Follow me'], ['move', 'Move there'], ['attack', 'Attack'], ['cover', 'Cover that way'], ['hold', 'Hold here']];

function efcOrdAllies() { return EFC_ALLY.on.filter((b) => b.alive && !b.off); }
function efcOrdCan() {
  return efcRaidLive() && MATCH.state === 'playing' && PL.ent.alive && !PL.ent.efcDowned && !CHAT.open && pointerActive() && !playHold() && !KS.map.open &&
    !(EFC_UIR.panel || efcUiOverlayOpen()) && efcOrdAllies().length > 0;
}
function efcOrdBuild() {
  const st = document.createElement('style');
  st.textContent = `
    #efcOrders { position: absolute; left: 50%; top: 50%; --u: clamp(5px, .92vh, 13px); width: calc(48 * var(--u)); height: calc(34 * var(--u)); transform: translate(-50%, -50%);
      display: none; pointer-events: none; color: var(--paper, #e8e4da); font: 600 calc(2.7 * var(--u))/1.1 var(--hud); text-transform: uppercase; letter-spacing: .04em; text-shadow: 0 1px 3px #000, 0 0 8px rgba(0,0,0,.7); }
    #efcOrders.show { display: block; }
    #efcOrders::before { content: ''; position: absolute; inset: calc(-5 * var(--u)) calc(-9 * var(--u)); background: radial-gradient(closest-side, rgba(10,11,9,.8) 0 48%, rgba(10,11,9,.5) 70%, rgba(10,11,9,0)); }
    #efcOrders::after { content: ''; position: absolute; left: 50%; top: 50%; width: calc(18 * var(--u)); height: calc(18 * var(--u)); transform: translate(-50%, -50%); border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(232,228,218,.35); }
    #efcOrders > .efc-ord-i { position: absolute; z-index: 1; display: flex; align-items: center; gap: calc(.9 * var(--u)); white-space: nowrap; color: #d2d1ca; }
    #efcOrders > .efc-ord-i::before { content: ''; width: calc(.95 * var(--u)); height: calc(.95 * var(--u)); border-radius: 50%; background: rgba(232,228,218,.35); }
    #efcOrders > .efc-ord-i.left { flex-direction: row-reverse; }
    #efcOrders > .efc-ord-i.on { color: #fff; }
    #efcOrders > .efc-ord-i.on::before { background: #1a6b5e; }
    #efcOrders > .efc-ord-i small { font: inherit; font-size: .72em; opacity: .6; }
    #efcOrdersTo { position: absolute; z-index: 1; left: 50%; top: 50%; width: calc(15 * var(--u)); transform: translate(-50%, -50%); text-align: center; font-size: calc(2.2 * var(--u)); line-height: 1.2; text-transform: none; letter-spacing: .02em; }
    #efcOrdersTo b { display: block; color: #fff; }
    body #hud.efc-raid.efc-hud-bodycam > #efcOrders { visibility: visible; }`;
  document.head.append(st);
  const O = EFC_ORD, el = document.createElement('div');
  el.id = 'efcOrders'; el.setAttribute('role', 'menu'); el.setAttribute('aria-label', 'Orders');
  el.innerHTML = '<div id="efcOrdersTo" aria-live="polite"></div>' + EFC_ORD_LIST.map(([id, label], i) => `<div class="efc-ord-i" role="menuitem" data-order="${id}"><small>${i + 1}</small><span>${label}</span></div>`).join('');
  $('hud').append(el);
  O.el = el; O.items = [...el.querySelectorAll('.efc-ord-i')];
  O.items.forEach((it, i) => { // clockwise from the top; a label grows away from the ring
    const a = (i / O.items.length) * TAU, x = Math.sin(a), y = -Math.cos(a), top = Math.abs(x) < 0.1;
    it.style.left = `calc(50% + ${(x * 12).toFixed(2)} * var(--u))`; it.style.top = `calc(50% + ${(y * 12).toFixed(2)} * var(--u))`;
    it.style.transform = `translate(${top ? '-50%' : x < 0 ? '-100%' : '0'}, -50%)`;
    it.classList.toggle('left', !top && x < 0);
  });
}
/* What the crosshair rests on */
function efcOrdContext() {
  const me = PL.ent, o = camera.position, d = camera.getWorldDirection(new V3()), w = rayWorld(o.x, o.y, o.z, d.x, d.y, d.z, EFC_ORD.reach, 1);
  const at = new V3(o.x + d.x * (w ? w.t : 40), 0, o.z + d.z * (w ? w.t : 40)); at.y = groundHeight(at.x, at.z, w ? o.y + d.y * w.t + 0.6 : me.pos.y + 1);
  let foe = null, one = null, bf = 0.06, bo = Infinity;
  const p = new V3();
  for (const e of entities) {
    if (e === me || !e.alive || e.off) continue;
    entChest(e, p); const L = p.distanceTo(o), ally = !!e.efcAlly; let a = p.sub(o).normalize().angleTo(d);
    if (ally) for (let h = 0; h <= 1.8; h += 0.3) a = Math.min(a, p.set(e.pos.x - o.x, e.pos.y + h - o.y, e.pos.z - o.z).normalize().angleTo(d)); // from his boots to his head
    if (ally ? L > 9 || a > Math.max(0.12, 0.35 / L) || a >= bo : L > 110 || a > Math.max(bf, 0.9 / L)) continue;
    if (!lineClear(o, entChest(e, new V3()))) continue;
    if (ally) { one = e; bo = a; } else { foe = e; bf = a; }
  }
  return { at, foe, one, yaw: PL.yaw };
}
function efcOrdOpen() {
  const O = EFC_ORD; if (!O.el) efcOrdBuild();
  O.open = true; O.used = true; O.x = 0; O.y = 0; O.ctx = efcOrdContext();
  PL.held = false; PL.queued = false;
  O.pick = -2; efcOrdPick(-1); O.el.classList.add('show');
  sfxUi('hover');
}
function efcOrdClose() { const O = EFC_ORD; O.open = false; O.down = false; O.ctx = null; if (O.el) O.el.classList.remove('show'); }
function efcOrdPick(i) {
  const O = EFC_ORD; if (O.pick === i) return;
  O.pick = i; O.items.forEach((el, k) => el.classList.toggle('on', k === i));
  const L = efcOrdAllies(), who = O.ctx.one ? O.ctx.one.name : L.length === 1 ? L[0].name : 'Everyone';
  const what = i === 2 ? (O.ctx.foe ? 'The one you see' : 'That ground') : i === 1 ? `${Math.round(Math.hypot(O.ctx.at.x - PL.ent.pos.x, O.ctx.at.z - PL.ent.pos.z))} m` : '';
  $('efcOrdersTo').innerHTML = `<b>${esc(who)}</b>${esc(what)}`;
  if (i >= 0) sfxUi('hover');
}
function efcOrdGive() {
  const O = EFC_ORD, i = O.pick, c = O.ctx; efcOrdClose();
  if (i < 0 || !c) return false;
  const type = EFC_ORD_LIST[i][0], list = c.one && c.one.alive ? [c.one] : null;
  sfxUi('click');
  return efcAllyOrder(type === 'move' ? { type, at: c.at } : type === 'attack' ? { type, at: c.at, target: c.foe } : type === 'cover' ? { type, yaw: c.yaw } : { type }, list);
}
function efcOrdKey(e) {
  const O = EFC_ORD, down = e.type === 'keydown', c = keyCanon(e.code), stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (c === 'KeyF') {
    if (down) {
      if (O.down) { stop(); return; }
      if (e.repeat || !efcUseIs('orders') || !efcOrdCan()) return;
      O.down = true; O.t = 0; stop(); return;
    }
    if (!O.down) return;
    stop();
    if (O.open) efcOrdGive(); else { O.down = false; if (O.t >= 0) { knifeButton(true); knifeButton(false); } }
    return;
  }
  if (!O.open || !down) return;
  if (c === 'Escape') { stop(); efcOrdClose(); return; }
  const n = /^Digit([1-5])$/.exec(e.code); if (n) { stop(); efcOrdPick(+n[1] - 1); efcOrdGive(); }
}
efcUseAdd('orders', 90, efcOrdCan); // last: everything within reach goes before talking
addEventListener('keydown', efcOrdKey, true);
addEventListener('keyup', efcOrdKey, true);
/* The mouse picks from the ring instead of turning the head */
addEventListener('mousemove', (e) => {
  const O = EFC_ORD; if (!O.open) return;
  e.stopImmediatePropagation();
  O.x += e.movementX || 0; O.y += e.movementY || 0;
  const r = Math.hypot(O.x, O.y), max = 90; if (r > max) { O.x *= max / r; O.y *= max / r; }
  if (r < O.dead) return;
  const n = EFC_ORD_LIST.length; efcOrdPick(Math.round(((Math.atan2(O.x, -O.y) + TAU) % TAU) / TAU * n) % n);
}, true);
addEventListener('mousedown', (e) => {
  if (!EFC_ORD.open) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.button === 0) efcOrdGive(); else efcOrdClose();
}, true);
addEventListener('blur', () => efcOrdClose());
efcOn('tick', (dt) => {
  const O = EFC_ORD;
  if (O.hintAt >= 0 && MATCH.time >= O.hintAt) { O.hintAt = -1; if (!O.used && efcOrdAllies().length) hudMsg(`Hold ${keyLabel(bindOf('knife'))} to give orders`, 'ally', 4); }
  if (!O.down) return;
  if (!efcOrdCan()) { efcOrdClose(); return; }
  if (!O.open && (O.t += dt || 0) >= O.hold) efcOrdOpen();
});
efcOn('raid:begin', () => { efcOrdClose(); EFC_ORD.hintAt = EFC_ALLY.on.length ? 7 : -1; }); // after the briefing line
for (const ev of ['raid:over', 'match:left']) efcOn(ev, efcOrdClose);
