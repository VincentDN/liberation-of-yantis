// The island page: loads the LoYa save, applies a raid result, drives the ported Partisan map and the panels, launches operations.
import { mountIslandView } from './view.js';
import { newCampaign, moveBand, endTurn, launch, applyResult, applyLooks, choosePerk, ready, targets, treat, REGIONS, SAVE_KEY, SAVE_VERSION } from './campaign.js';
import { topBar, regionList, regionCard, roster, turnLog, debrief, ending, el } from './ui.js';

const ls = window.localStorage;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ui = { selected: null, rebelId: null, night: false, busy: false, debrief: false };
const read = (k) => { try { return JSON.parse(ls.getItem(k) || 'null'); } catch { return null; } };
const save = () => ls.setItem(SAVE_KEY, JSON.stringify(c));

let c = read(SAVE_KEY);
if (!c || c.v !== SAVE_VERSION || location.hash === '#new') c = newCampaign();
const looks = read('loya-rebel-look');
if (looks) applyLooks(c, looks);
if (location.hash === '#result') {
  const res = read('loya-result');
  if (res && applyResult(c, res)) ui.debrief = true;
  ls.removeItem('loya-result');
}
save();
history.replaceState(null, '', location.pathname + location.search);

const panels = document.getElementById('panels');
const view = await mountIslandView(document.getElementById('stage'), document.getElementById('labels'), { reducedMotion });
await view.sync(c);
window.__island = { get c() { return c; }, view, ui };

async function after(fn) {
  if (ui.busy) return;
  ui.busy = true;
  try { await fn(); } finally { ui.busy = false; save(); await view.sync(c); render(); }
}

const act = {
  select(id) { ui.selected = id; view.setSelected(id); render(); panels.querySelector(`.isl-reg[data-region="${id}"]`)?.focus(); },
  pick(id) { ui.rebelId = id; render(); },
  night(on) { ui.night = on; view.setNight(on); },
  move: (id) => after(async () => { const from = c.band; if (moveBand(c, id)) await view.moveBand(from, id); }),
  endTurn: () => after(async () => { endTurn(c); await view.moveColumns(c.moves || []); }),
  perk(id, perk) { choosePerk(c.rebels.find((r) => r.id === id), perk); save(); render(); },
  treat(id) { if (treat(c, id)) { save(); render(); } },
  launch(o) {
    const op = launch(c, o, ui.rebelId, ui.night);
    save();
    ls.setItem('loya-op', JSON.stringify(op));
    location.href = 'index.html#loya-op';
  },
  closeDebrief: () => after(async () => { ui.debrief = false; await view.moveColumns(c.moves || []); }),
  restart() { c = newCampaign(); ui.selected = null; save(); view.sync(c).then(render); },
  range() { location.href = 'index.html#range'; },
  workbench() { location.href = 'index.html#workbench'; },
  menu() { location.href = 'index.html'; },
};

function render() {
  const fit = ready(c);
  if (!fit.some((r) => r.id === ui.rebelId)) ui.rebelId = fit[0]?.id ?? null;
  if (!REGIONS.some((r) => r.id === ui.selected)) ui.selected = c.last?.region || targets(c)[0] || c.band;
  const focused = document.activeElement?.dataset?.region;
  panels.replaceChildren(
    topBar(c, act),
    el('div', { className: 'isl-mid' },
      el('div', { className: 'isl-left' }, regionCard(c, ui.selected, ui, act), regionList(c, ui.selected, act)),
      el('div', { className: 'isl-right' }, roster(c, ui.rebelId, act))),
    el('footer', { className: 'isl-foot' }, turnLog(c)),
    ...[ui.debrief ? debrief(c, act) : c.result ? ending(c, act) : null].filter(Boolean));
  document.body.dataset.state = ui.debrief ? 'debrief' : c.result || 'map';
  view.setSelected(ui.selected);
  const first = panels.querySelector('.isl-over .isl-line') || (focused && panels.querySelector(`.isl-reg[data-region="${focused}"]`));
  first?.focus();
}

// Pointer: hover and click regions on the map. Keys (WASD, arrows, Q/E stay the camera's): [ and ] walk the regions, M moves the band there, N ends the turn.
const canvas = document.querySelector('#stage canvas');
let down = null;
canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
canvas.addEventListener('pointermove', (e) => { const id = view.pick(e.clientX, e.clientY); view.setHover(id); canvas.style.cursor = id ? 'pointer' : ''; });
canvas.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5 || e.button !== 0) return;
  const id = view.pick(e.clientX, e.clientY);
  if (id) { act.select(id); view.focus(id); }
});
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || ui.debrief || c.result || e.ctrlKey || e.metaKey) return;
  if (e.target.tagName === 'BUTTON' && e.key === 'Enter') return;
  const i = REGIONS.findIndex((r) => r.id === ui.selected);
  if (e.key === ']') act.select(REGIONS[(i + 1) % REGIONS.length].id);
  else if (e.key === '[') act.select(REGIONS[(i + REGIONS.length - 1) % REGIONS.length].id);
  else if (e.key === 'm' || e.key === 'M') act.move(ui.selected);
  else if (e.key === 'n' || e.key === 'N') act.endTurn();
  else return;
  e.preventDefault();
});

render();
document.getElementById('loading')?.remove();
window.ISLAND_READY = true;
