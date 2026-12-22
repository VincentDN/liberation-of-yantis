/* LoYa: what you saw on foot helps the next raid (W21). The operation carries scouted: { seen: [post], radio, ways: [extract id], mines: [field] } when somebody
   walked through that town in the last days (island/loya/scout.js). Their guard posts and their radio set are marked from the first second,
   an open red diamond as for a hostile a scout calls out (98g), and a way out that is shut at the start is open. */
const EFC_SCD = { on: null, list: [], el: null, rows: [], say: 0.16 }; // say: how near the middle of the view a mark says what it is
function efcScdOp() { const o = efcObjOp(), s = o && o.scouted; return s && typeof s === 'object' ? s : null; }
efcOn('raid:begin', () => {
  const S = EFC_SCD, s = S.on = efcScdOp(); S.list = []; if (!s) return;
  const P = efcCall('warden:posts') || [], R = EFC_CUT.set, own = efcObjPost();
  for (const i of Array.isArray(s.seen) ? s.seen : []) { const p = P[i], n = p ? p.members.length : 0; if (p && n && i !== own) S.list.push({ x: p.x, y: p.y + 2, z: p.z, r: p.r, text: `${n} ${n === 1 ? 'man' : 'men'}`, men: p.members.slice() }); }
  const at = R && s.radio ? S.list.find((m) => hyp(m.x - R.x, m.z - R.z) < m.r + 4) : null;
  if (at) at.text += ', radio set'; // one mark for both
  else if (s.radio && R) S.list.push({ x: R.x, y: R.y + 1.6, z: R.z, r: 3, text: 'Radio set', radio: true });
  for (const i of Array.isArray(s.mines) ? s.mines : []) { const F = EFC_MF.fields.find((f) => f.i === i); if (F) S.list.push({ x: F.x, y: F.y + 1.7, z: F.z, r: F.hw + 3, text: 'Minefield', field: F }); } // (97n, W110)
  if (S.list.length) setTimeout(() => { if (efcRaidLive() && EFC_SCD.on) hudMsg('Marked: what you saw when you walked through', 'ally', 5); }, 5500);
});
const efcScdExtracts0 = efcRaidExtracts;
efcRaidExtracts = function () { const L = efcScdExtracts0(), w = EFC_SCD.on && EFC_SCD.on.ways; if (Array.isArray(w)) for (const x of L) if (w.includes(x.id)) x.open = true; return L; };
const _scdP = new V3();
function efcScdDraw() {
  const S = EFC_SCD, me = PL.ent; if (!S.el) return; let k = 0;
  if (S.on && efcRaidLive() && me.alive && !me.efcDowned && !$('scope').classList.contains('on')) for (const m of S.list) {
    if (m.field ? !m.field.mines.length : m.men ? !m.men.some((b) => b.alive) : EFC_CUT.down) continue; // nobody left there
    const d = hyp(m.x - me.pos.x, m.z - me.pos.z); if (d < m.r) continue;
    _scdP.set(m.x, m.y, m.z).project(camera); if (_scdP.z >= 1 || Math.abs(_scdP.x) > 0.97 || Math.abs(_scdP.y) > 0.95) continue;
    const el = S.rows[k] || (S.rows[k] = S.el.appendChild(document.createElement('div'))); k++;
    const text = Math.hypot(_scdP.x * camera.aspect, _scdP.y) / 2 < S.say ? `${m.text}, ${Math.round(d)} m` : ''; if (el.textContent !== text) el.textContent = text;
    el.style.display = 'block'; el.style.transform = `translate(calc(${((_scdP.x + 1) * 50).toFixed(2)}vw - 50%), calc(${((1 - _scdP.y) * 50).toFixed(2)}vh - 50%))`;
  }
  for (; k < S.rows.length; k++) S.rows[k].style.display = 'none';
}
efcOn('ui:init', () => {
  const st = document.createElement('style'); st.textContent = `
#efcScdMarks { position: absolute; inset: 0; pointer-events: none; }
#efcScdMarks div { position: absolute; left: 0; top: 0; white-space: nowrap; min-height: 1em; font: 600 calc(13 * var(--hu, 1px))/1.2 var(--hud, sans-serif); color: var(--paper, #eee); text-shadow: 0 1px 2px rgba(0,0,0,.85); text-align: center; }
#efcScdMarks div::before { content: ''; display: block; width: .62em; height: .62em; margin: 0 auto .3em; transform: rotate(45deg); border: calc(2 * var(--hu, 1px)) solid #e0584a; box-sizing: border-box; }
body #hud.efc-raid.efc-hud-bodycam > #efcScdMarks { visibility: visible; }`; document.head.appendChild(st);
  EFC_SCD.el = document.createElement('div'); EFC_SCD.el.id = 'efcScdMarks'; $('hud').appendChild(EFC_SCD.el);
});
efcOn('tick', efcScdDraw);
for (const ev of ['raid:over', 'match:left']) efcOn(ev, () => { EFC_SCD.on = null; efcScdDraw(); });
efcProvide('scouted:state', () => (EFC_SCD.on ? { marks: EFC_SCD.list.map((m) => m.text), ways: EFC_SCD.on.ways || [] } : null));
