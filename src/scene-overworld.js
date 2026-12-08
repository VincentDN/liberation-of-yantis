// Overworld: the island from above with region labels, hover and click, keyboard, and the campaign panels around it.
import * as THREE from 'three';
import { getIsland, reducedMotion } from './campaign-world.js';
import { REGIONS, region, operations, moveBand, endTurn, launch, choosePerk, ready, targets, treat } from './campaign.js';
import { topBar, regionList, regionCard, roster, turnLog } from './campaign-ui.js';
import { next } from './flow.js';
import { emit } from './events.js';
import { el, button } from './dom.js';
import { save } from './save.js';

let world, camera, game, labels = {}, selected = null, rebelId = null, unbind = null;
const ndc = new THREE.Vector2();
const focus = new THREE.Vector3(0, 0, 4);
const tmp = new THREE.Vector3();

/** The flow event that starts an operation: core's operator screen ('prepare') when the flow has it, else straight to the raid. */
function startEvent() {
  try { next('overworld', 'prepare'); return 'prepare'; } catch { return 'launch'; }
}

const act = {
  select(id) { selected = id; world.setSelected(id); emit('ui:click'); render(); game.ui.querySelector(`.cmp-reg[data-region="${id}"]`)?.focus(); },
  pick(id) { rebelId = id; emit('ui:click'); render(); },
  move(id) { if (moveBand(game.campaign, id)) { emit('band:move', { id }); world.sync(game.campaign); persist(); render(); } },
  endTurn() { endTurn(game.campaign); world.sync(game.campaign); emit('turn:end', { turn: game.campaign.turn }); persist(); render(); },
  perk(id, perk) { choosePerk(game.campaign.rebels.find((r) => r.id === id), perk); emit('ui:click'); persist(); render(); },
  launch(o) {
    const p = launch(game.campaign, o, rebelId);
    persist();
    game.go(startEvent(), { region: o.region, op: o.op, level: o.level, column: o.column, rebelId: p.rebelId });
  },
  treat(id) { if (treat(game.campaign, id)) { emit('ui:click'); persist(); render(); } },
  quit() { game.go('quit'); },
};

function persist() {
  try { save(localStorage, game.campaign); } catch { /* main.js also saves on every screen change */ }
}

function defaults(c) {
  const fit = ready(c);
  if (!fit.some((r) => r.id === rebelId)) rebelId = fit[0]?.id ?? null;
  if (!selected || !REGIONS.some((r) => r.id === selected)) selected = c.last?.region || targets(c)[0] || c.band;
}

function render() {
  const c = game.campaign;
  defaults(c);
  const focusedRegion = document.activeElement?.dataset?.region;
  const over = c.result === 'overrun'
    ? el('section', { className: 'panel cmp-over' }, el('h2', { textContent: 'The camp is overrun' }),
      el('p', { textContent: `The Occupier took ${region(c.camp).name} on turn ${c.turn}. The Resistance scatters.` }), button('The camp is lost', () => game.go('lost'), 'go'))
    : null;
  game.ui.replaceChildren(...[
    labelLayer(c),
    topBar(c, act),
    el('div', { className: 'cmp-mid' },
      el('div', { className: 'cmp-left' }, regionCard(c, selected, rebelId, act), el('section', { className: 'panel' }, regionList(c, selected, act))),
      el('div', { className: 'cmp-right' }, roster(c, rebelId, act))),
    el('footer', { className: 'cmp-foot panel' }, turnLog(c)),
    over].filter(Boolean));
  if (focusedRegion) game.ui.querySelector(`.cmp-reg[data-region="${focusedRegion}"]`)?.focus();
  world.setSelected(selected);
}

function labelLayer(c) {
  labels = {};
  const ops = new Set(operations(c).map((o) => o.region));
  return el('div', { className: 'cmp-labels', ariaHidden: 'true' }, REGIONS.map((r) => (labels[r.id] = el('span', {
    className: `cmp-label ${c.regions[r.id].owner}${ops.has(r.id) ? ' op' : ''}`,
  }, r.name, el('em', { textContent: c.regions[r.id].owner === 'occupier' ? `${c.regions[r.id].control}%` : 'free' })))));
}

function onPointer(e) {
  if (e.target !== game.renderer.domElement) { world.setHover(null); document.body.style.cursor = ''; return; }
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  const id = world.pick(ndc, camera);
  world.setHover(id);
  document.body.style.cursor = id ? 'pointer' : '';
  if (e.type === 'click' && id) act.select(id);
}

/** Arrow keys walk the regions, Enter starts the first operation there, M moves the band there, E ends the turn. */
function onKey(e) {
  if (e.target.tagName === 'INPUT' || game.campaign.result) return;
  const i = REGIONS.findIndex((r) => r.id === selected);
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') act.select(REGIONS[(i + 1) % REGIONS.length].id);
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') act.select(REGIONS[(i + REGIONS.length - 1) % REGIONS.length].id);
  else if (e.key === 'm' || e.key === 'M') act.move(selected);
  else if (e.key === 'e' || e.key === 'E') act.endTurn();
  else return;
  e.preventDefault();
}

export function enter(g) {
  game = g;
  world = getIsland();
  camera ??= new THREE.PerspectiveCamera(40, 1, 0.5, 500);
  resize(innerWidth / innerHeight);
  world.sync(game.campaign);
  selected = null;
  render();
  game.ui.querySelector('.cmp-card button.go, .cmp-card button')?.focus();
  addEventListener('pointermove', onPointer);
  addEventListener('click', onPointer);
  addEventListener('keydown', onKey);
  unbind = () => { removeEventListener('pointermove', onPointer); removeEventListener('click', onPointer); removeEventListener('keydown', onKey); };
}

export function exit() {
  unbind?.();
  world?.setHover(null);
  document.body.style.cursor = '';
}

export function resize(aspect) {
  if (!camera) return;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}

export function frame(dt) {
  const k = camera.aspect < 1.7 ? 1.25 : camera.aspect > 2.2 ? 0.95 : 1;
  camera.position.set(focus.x, 104 * k, focus.z + 72 * k);
  camera.lookAt(focus);
  world.update(dt, reducedMotion());
  for (const [id, label] of Object.entries(labels)) {
    const a = world.anchor(id);
    if (!a) continue;
    tmp.copy(a).project(camera);
    label.style.transform = `translate(${((tmp.x + 1) / 2) * innerWidth}px, ${((1 - tmp.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
  }
  return { scene: world.scene, camera };
}
