/* LoYa: a raid decides the war (W1 to W3, 22 Dec 2026). An operation from the island is won by clearing its target, not by walking out:
   - The target is the operation's post (EFC_LOYA_OPS, 91): it is cleared once every Warden posted there at the start has fallen, or, when
     at least half have fallen or run, once a rebel has stood in it for EFC_OBJ.hold seconds with no living Warden inside (Partisan's
     'eliminate' with 'routs', island/convoy/objectives.js). On the convoy map it is the APC and the MRAP ('convoy:clear', 97c). A supply
     raid on a settlement (op.intent 'raid') is won by bringing out their supply cache, which lies at the post (91f-efc-loya-cache.js).
   - Leaving before that is a raid: loot and XP are kept, the place still stands. The HUD and the exits say so.
   - The garrison is the one met on the island: op.force (Partisan's 0.6 to 1.6) scales the raid's Wardens within the bots already made, on to 2.4 with more bots for a big garrison (W30),
     and a settlement never fields more men than it has left (op.men). The fallen go back in the result as `losses`.
   The result gains { objective: { done, left, of }, losses, spoils: [{ id, name, kind, cat, value }] }; island/loya/bridge.js reads them.
   Quick raids have none of this, only their own number of men (EFC_QUICK); a defence (op.defend) has its own rules and only sends its spoils. */
const EFC_OBJ = { on: false, rule: '', post: null, foes: [], down: null, half: 0, held: 0, done: false, losses: 0, warned: false, next: 0, gone: 0, el: null, mark: null, hold: 10, maxBots: 24 }; // maxBots: enemy bots of one raid, reserves included (a town defence fields as many, 98d)

function efcObjOp() { const L = EFC_LOYA_RAID, o = L.op; return o && !L.result && !o.quick && !o.defend && !o.loadout && !MATCH.online && !efcCall('intro:active') ? o : null; }
/* The post to clear; a map without one for this type of operation: its hardest */
function efcObjPost() {
  const op = efcObjOp(), md = op && efcCall('map:data'), G = md && md.guards; if (!G || !G.length || efcConvoyMap()) return null;
  const i = efcLoyaPostFor(MAPL.id, op.op, md); return i !== null ? i : Math.max(0, G.findIndex((g) => g.elite));
}
efcProvide('raid:target', efcObjPost);

/* ---------- The garrison ---------- */
/* The enemy bots a raid with these allies makes (98-efc-loya-allies.js), and how many of them always wait as a reinforcement squad. Counted, not
   read off the roster: bots stay there from one raid to the next. */
function efcObjBots() { const n = efcAllyPlan().length, A = EFC_ALLY; return 11 + (n ? A.foes[n] + A.esc[n] * 2 : 0); }
function efcObjKept() { return EFC_ESC_DIFF[1].squad + (EFC_ALLY.esc[efcAllyPlan().length] || 0); }
/* Wardens a big garrison (force 1.6 to 2.4: the city, the fort) adds to the most a small place fields: up to half as many again, within maxBots */
function efcObjExtra(most) { const f = efcObjOp().force; return Math.round(clamp((f - 1.6) / 0.8, 0, 1) * clamp(EFC_OBJ.maxBots - efcObjKept() - most, 0, most / 2)); }
/* A Quick raid (W115): THE numbers. small: the fewest men a map starts with, before allies bring more (the map's size gave the small ones three);
   apart: men who stand at no post (the Marksman, 82). Every post has a man: counted with those apart and the elite post's three. */
const EFC_QUICK = { small: 5, apart: 1 };
function efcQuickMen(n) {
  const op = EFC_LOYA_RAID.op, md = op && op.quick && !MATCH.online && efcCall('map:data'), G = (md && md.guards) || []; if (!G.length) return n;
  return Math.max(n + Math.max(0, EFC_QUICK.small - efcWardenNumber(1)), G.length + EFC_QUICK.apart + (G.some((g) => g.elite) ? 2 : 0)); // (with fewer the Marksman comes from a post of one)
}
/* The raid's Warden number n for the enemy met: a reinforcement squad's worth of bots is always kept back */
efcProvide('raid:garrison', (n) => {
  const op = efcObjOp(); if (!op) return efcQuickMen(n); if (!(op.force > 0)) return n;
  const most = Math.max(n, efcObjBots() - efcObjKept()), N = clamp(Math.round(n * clamp(op.force, 0.6, 1.6)), 3, most) + efcObjExtra(most);
  return Math.min(N, op.men > 0 ? Math.max(3, op.men) : N);
});
/* The bots for it, made when the raid is ordered, so the loading screen builds them with everybody else */
function efcObjMakeBots() {
  const op = efcObjOp(); if (!op || !(op.force > 1.6)) return;
  const need = efcObjBots() + efcObjExtra(efcObjBots() - efcObjKept());
  for (let k = efcWardenBots().length; k < need; k++) { const b = makeBot(1, k % 6); b.efcOff = true; }
}
efcOn('loya:raidStart', () => efcObjMakeBots());
/* Men a settlement can still send, beyond those on their feet (Infinity: not a settlement) */
function efcObjReserve() {
  const op = efcObjOp(); if (!op || !(op.men > 0)) return Infinity;
  return Math.max(0, op.men - EFC_OBJ.losses - entities.filter((b) => b.squad === 'w' && ((b.alive && !b.off) || b.efcHeld)).length); // efcHeld: still riding in the column (97c)
}
const efcObjRespawn0 = efcWardenCanRespawn;
efcWardenCanRespawn = function (b, now) { return efcObjReserve() > 0 && efcObjRespawn0(b, now); };
const efcObjPool0 = efcEscPool;
efcEscPool = function () { const n = efcObjReserve(), P = efcObjPool0(); return P.length > n ? P.slice(0, n) : P; };

/* ---------- The target ---------- */
efcOn('raid:begin', () => {
  const O = EFC_OBJ, op = efcObjOp(), i = efcObjPost(), P = i === null ? null : (efcCall('warden:posts') || [])[i];
  Object.assign(O, { on: !!op, rule: '', post: P, foes: P && op.intent !== 'raid' ? P.members.slice() : [], down: new Set(), held: 0, done: false, losses: 0, warned: false, next: 0, gone: 0 });
  if (op) O.rule = efcConvoyMap() ? 'convoy' : op.intent === 'raid' ? 'supplies' : 'post';
  O.half = Math.ceil(O.foes.length / 2);
  efcObjDraw();
});
efcOn('died', (v) => {
  const O = EFC_OBJ; if (!O.on || !v || v.isPlayer || v.squad !== 'w') return;
  O.losses++;
  if (O.foes.includes(v) && !O.done) { O.down.add(v); if (O.down.size === O.foes.length) efcObjDone(); else efcObjDraw(); }
});
efcOn('convoy:clear', () => { if (EFC_OBJ.rule === 'convoy') efcObjDone(); });
function efcObjDone() {
  const O = EFC_OBJ; if (O.done || !O.on) return;
  O.done = true; efcObjDraw(); efcEmit('objective:done');
  if (O.rule === 'post') hudMsg('Target cleared. ' + efcObjOut(), 'ally', 5);
}
function efcObjOut() { const op = EFC_LOYA_RAID.op, t = op && op.intent === 'capture' && op.target; return t ? `Get out alive to free ${t}` : 'Get out alive to win the fight'; }
/* The post's men who are out of the fight for it: fallen, or broken and run (40h-efc-warden-break.js moves them to another post) */
function efcObjGone() { const O = EFC_OBJ; return O.foes.filter((b) => O.down.has(b) || efcCall('break:out', b) || (O.post && b.efcPost !== O.post.i)).length; }
function efcObjIn(e, P) { return hyp(e.pos.x - P.x, e.pos.z - P.z) <= P.r && Math.abs(e.pos.y - P.y) < 8; }
efcOn('tick', () => {
  const O = EFC_OBJ; if (!O.on) return;
  if (!efcRaidLive()) { if (O.mark) O.mark.style.display = 'none'; return; }
  efcObjMark();
  const now = MATCH.time; if (now < O.next) return;
  const step = 0.5; O.next = now + step;
  if (O.rule === 'post' && !O.done && O.post) {
    const P = O.post, mine = [PL.ent, ...EFC_ALLY.on].some((e) => e.alive && !e.off && !e.efcDowned && efcObjIn(e, P));
    const theirs = entities.some((b) => b.squad === 'w' && b.alive && !b.off && !efcCall('break:out', b) && efcObjIn(b, P)), gone = efcObjGone();
    if (gone !== O.gone) { O.gone = gone; efcObjDraw(); }
    O.held = mine && !theirs && gone >= O.half ? O.held + step : 0;
    if (O.held >= O.hold) efcObjDone();
  }
  if (!O.warned && !efcObjWon() && (efcCall('raid:state') || {}).holdId && !efcCall('loss:lying')) { // (somebody still down comes first, 98h: its line says both)
    O.warned = true; hudMsg(O.rule === 'supplies' ? EFC_CACHE.on ? 'You do not have the supply cache. Leaving now is only a raid' : 'You have taken nothing yet' : 'The target still stands. Leaving now is only a raid', 'enemy', 4);
  }
});
/* Won if he gets out now? */
function efcObjWon() { return EFC_OBJ.done || (EFC_OBJ.rule === 'supplies' && efcObjSupplied(efcObjTaken((EFC.inv && efcCall('inv:all', EFC.inv)) || []).map((i) => i.id))); }
/* Are these the supplies he came for? Anything will do where the map has no cache (91f) */
function efcObjSupplied(items) { return items.length > 0; }
/* The items not brought in: 91's own count, on any list */
function efcObjTaken(items) {
  const left = Object.assign(Object.create(null), EFC_LOYA_RAID.kit), out = [];
  for (const it of items) {
    if (!it || !it.id || it.free) continue;
    const n = it.n > 0 ? it.n : 1, own = Math.min(left[it.id] || 0, n);
    left[it.id] -= own; if (n > own) out.push(it);
  }
  return out;
}

/* ---------- The result ---------- */
const efcObjResult0 = efcLoyaResultOf;
efcLoyaResultOf = function (S) {
  const r = efcObjResult0(S), O = EFC_OBJ, op = EFC_LOYA_RAID.op;
  if (!op || op.quick) return r;
  r.spoils = r.items.map((id) => { const d = efcItemDef(id); return d ? { id, name: d.name, kind: d.kind, cat: d.weapon ? d.weapon.cat : null, value: d.value } : null; }).filter(Boolean);
  if (!O.on) return r;
  if (O.rule === 'supplies') O.done = efcObjSupplied(r.items);
  r.losses = O.losses; r.objective = { done: O.done, left: O.foes.length - O.down.size, of: O.foes.length };
  return r;
};
efcOn('raid:over', (S) => {
  const O = EFC_OBJ, r = EFC_LOYA_RAID.result, box = typeof $ === 'function' && $('efcSumStats');
  if (O.el) O.el.innerHTML = ''; if (O.mark) O.mark.style.display = 'none';
  if (!r || !r.objective || !box) return;
  const out = S && S.result === 'extracted';
  box.insertAdjacentHTML('beforeend', `<div class="st"><span>Raid</span><b>${r.objective.done ? (out ? 'Won' : 'Target cleared') : out ? 'Raid only, target stands' : 'Target stands'}</b></div>`);
});
efcOn('match:left', () => { EFC_OBJ.on = false; if (EFC_OBJ.el) EFC_OBJ.el.innerHTML = ''; if (EFC_OBJ.mark) EFC_OBJ.mark.style.display = 'none'; });

/* ---------- HUD: the convoy mission's lines and dot (97c) for every other operation ---------- */
function efcObjLines() {
  const O = EFC_OBJ, op = EFC_LOYA_RAID.op; if (!O.on || !op || O.rule === 'convoy') return [];
  if (O.rule === 'supplies') return [['Take their supplies and get out', false]];
  const left = O.foes.length - O.down.size;
  return [[efcLoyaBrief(op) + (O.done || !O.foes.length ? '' : O.gone >= O.foes.length ? ' (they ran: hold the place)' : ` (${left} left)`), O.done], ...(O.done ? [[efcObjOut(), false]] : [])];
}
function efcObjDraw() {
  const O = EFC_OBJ, L = efcObjLines();
  if (!O.el) {
    if (!L.length || typeof $ !== 'function' || !$('hud')) return;
    const css = document.createElement('style'); css.textContent = `
#efcObj { position: absolute; left: calc(22 * var(--hu, 1px)); top: calc(96 * var(--hu, 1px)); max-width: 24em; font: 600 calc(15 * var(--hu, 1px))/1.35 var(--hud, sans-serif); color: var(--paper, #eee); text-shadow: 0 0 2px #000, 0 1px 2px rgba(0,0,0,.95), 0 0 8px rgba(0,0,0,.75); pointer-events: none; }
#efcObj div { position: relative; padding-left: 1.1em; margin-bottom: .3em; }
#efcObj div::before { content: ''; position: absolute; left: 0; top: .42em; width: .5em; height: .5em; border-radius: 50%; border: 1px solid currentColor; box-sizing: border-box; }
#efcObj .ok { opacity: .55; } #efcObj .ok::before { background: var(--ally, #8fd06b); border-color: var(--ally, #8fd06b); }
#efcObjMark { position: absolute; left: 0; top: 0; font: 600 calc(13 * var(--hu, 1px))/1.2 var(--hud, sans-serif); color: var(--paper, #eee); text-shadow: 0 1px 2px rgba(0,0,0,.85); text-align: center; pointer-events: none; display: none; }
#efcObjMark::before { content: ''; display: block; width: .6em; height: .6em; margin: 0 auto .25em; border-radius: 50%; background: var(--ally, #8fd06b); }
body #hud.efc-raid.efc-hud-bodycam > :is(#efcObj, #efcObjMark) { visibility: visible; }`; document.head.appendChild(css);
    O.el = document.createElement('div'); O.el.id = 'efcObj'; O.el.setAttribute('aria-live', 'polite'); $('hud').appendChild(O.el);
    O.mark = document.createElement('div'); O.mark.id = 'efcObjMark'; $('hud').appendChild(O.mark);
  }
  O.el.innerHTML = L.map(([t, ok]) => `<div class="${ok ? 'ok' : ''}">${esc(t)}</div>`).join('');
}
const _objP = new V3(), _edgeP = new V3();
/* A mark of the HUD over the point p of the world; out of view it waits at the edge of the screen on the side to turn to, with an arrow */
function efcEdgeMark(el, p, text) {
  _edgeP.copy(p).applyMatrix4(camera.matrixWorldInverse); const behind = _edgeP.z >= 0, side = _edgeP.x < 0 ? -1 : 1;
  _edgeP.applyMatrix4(camera.projectionMatrix);
  let x = _edgeP.x, y = _edgeP.y; const out = behind || Math.abs(x) > 0.92;
  if (out) { x = side * 0.92; y = behind ? 0 : y; }
  y = clamp(y, -0.7, 0.8);
  el.style.display = 'block'; el.textContent = !out ? text : side < 0 ? '\u2039 ' + text : text + ' \u203a';
  el.style.transform = `translate(calc(${((x + 1) * 50).toFixed(2)}vw - 50%), calc(${((1 - y) * 50).toFixed(2)}vh - 50%))`;
}
function efcObjMark() {
  const O = EFC_OBJ, el = O.mark, P = O.post, me = PL.ent; if (!el) return;
  const d = P ? hyp(P.x - me.pos.x, P.z - me.pos.z) : 0;
  if (O.rule !== 'post' || O.done || !P || !me.alive || d < P.r) { el.style.display = 'none'; return; }
  _objP.set(P.x, P.y + 2.2, P.z).project(camera);
  const on = _objP.z < 1 && Math.abs(_objP.x) < 0.97 && Math.abs(_objP.y) < 0.95; el.style.display = on ? 'block' : 'none'; if (!on) return;
  el.textContent = `Target ${Math.round(d)} m`; el.style.transform = `translate(calc(${((_objP.x + 1) * 50).toFixed(2)}vw - 50%), calc(${((1 - _objP.y) * 50).toFixed(2)}vh - 50%))`;
}
/* What stands of the operation's target, or null when the raid has none (Quick raid, a defence). */
efcProvide('loya:objective', () => { const O = EFC_OBJ; return !O.on ? null : { on: O.on, rule: O.rule, post: O.post ? O.post.i : null, of: O.foes.length, down: O.down ? O.down.size : 0, done: efcObjWon(), losses: O.losses }; });
