// Pre-mission operator screen (P0-4): the rebel waist-up in the armoury, operation card and Ready up on the left, kit on the right.
import * as THREE from 'three';
import { el, button } from './dom.js';
import { emit } from './events.js';
import { region } from './campaign.js';
import { buildRebel } from './rebel.js';
import { buildAk47 } from './model-ak47.js';
import { loadCatalogue, looksFor, describe } from './cosmetics.js';
import { kitOf, canDeploy } from './loadout.js';
import { buildRoom, frameCamera } from './rebel-room.js';
import { cosmeticsDrawer } from './cosmetics-ui.js';
import { kitPanel, loadoutDrawer } from './loadout-ui.js';

const OPS = { roadblock: 'Ambush the patrol', checkpoint: 'Raid the checkpoint', depot: 'Hit the depot' };
const BASE_YAW = 0.32; // three-quarter view, the rifle side towards the camera
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let room = null, rebel = null, rebelP = null, gunP = null;
const S = { game: null, data: null, rebelId: null, drawer: null, yaw: 0, drag: null, keys: null, ui: null, shadows: false };

/** Loads the body and the rifle once; every rebel shares the one body and swaps looks. */
function ensureModels() {
  rebelP ??= loadCatalogue().then(() => buildRebel({})).then((r) => { rebel = r; room.scene.add(r.group); r.group.traverse((o) => { if (o.isMesh) o.castShadow = true; }); r.idle(); return r; });
  gunP ??= buildAk47().catch((e) => { console.warn('operator: no AK-47 model', e); return null; });
  return Promise.all([rebelP, gunP]);
}

const rebelOf = () => S.game.campaign.rebels.find((r) => r.id === S.rebelId);

function show() {
  const r = rebelOf();
  if (!rebel || !r) return;
  r.looks = looksFor(r);
  rebel.setLooks(r.looks);
  gunP.then((gun) => rebel.hold(kitOf(r).primary && gun ? gun : null));
}

function render() {
  const c = S.game.campaign, r = rebelOf(), reg = region(S.data.region) || { name: S.data.region };
  const ready = button('Ready up', () => deploy(), 'op-ready');
  ready.disabled = !canDeploy(r);
  const tab = (x) => {
    const b = button(`${x.name}`, () => { S.rebelId = x.id; emit('ui:click', { what: 'rebel' }); render(); show(); }, 'op-rebel');
    b.setAttribute('aria-pressed', String(x.id === S.rebelId));
    b.append(el('small', { textContent: x.wounded > 0 ? ` wounded ${x.wounded}` : ` lvl ${x.level}` }));
    if (!canDeploy(x)) b.classList.add('op-wounded');
    return b;
  };
  const drawerBody = S.drawer === 'rebel'
    ? cosmeticsDrawer(looksFor(r), (looks) => { r.looks = looks; rebel?.setLooks(looks); centre.querySelector('.op-looks').textContent = describe(looks); })
    : S.drawer === 'loadout' ? loadoutDrawer(c, r.id, () => { render(); show(); }) : null;
  const actions = S.drawer
    ? el('section', { className: 'op-drawer' },
      el('h3', { textContent: S.drawer === 'rebel' ? `Edit rebel · ${r.name}` : `Edit loadout · ${r.name}` }), drawerBody,
      button('Done', () => { S.drawer = null; render(); }, 'op-back'))
    : el('div', { className: 'op-actions' }, ready,
      button('Edit loadout', () => { S.drawer = 'loadout'; render(); }, 'op-act op-act-loadout'),
      button('Edit rebel', () => { S.drawer = 'rebel'; render(); }, 'op-act op-act-rebel'));
  const left = el('aside', { className: 'op-left' },
    el('section', { className: 'op-card' },
      el('h2', { textContent: reg.name }),
      el('p', { textContent: `${OPS[S.data.level] || 'Strike the Occupier'}, infil on foot. Turn ${c.turn}.` }),
      el('p', { className: 'op-hint', textContent: 'One rebel, one life. What they carry out goes to the stash.' })),
    el('div', { className: 'op-rebels', role: 'group', ariaLabel: 'Choose the rebel' }, c.rebels.map(tab)),
    actions);
  const centre = el('div', { className: 'op-centre' },
    el('div', { className: 'op-name', textContent: r.name }),
    el('div', { className: 'op-badge' }, el('span', { textContent: `Level ${r.level}` }), el('span', { className: 'op-xp', style: `--xp:${Math.min(100, (r.xp % 100) || 0)}%` })),
    el('p', { className: 'op-looks', textContent: describe(looksFor(r)) }),
    canDeploy(r) ? null : el('p', { className: 'op-warn', textContent: `${r.name} is wounded and cannot deploy.` }));
  const cancel = button('Esc  Cancel deployment', () => cancelOut(), 'op-cancel');
  const root = el('div', { className: 'op' }, el('div', { className: 'op-veil', ariaHidden: 'true' }), left, centre, kitPanel(r), cancel);
  root.querySelectorAll('.op-left button, .op-cancel').forEach(line);
  S.ui.replaceChildren(root);
  (S.drawer ? root.querySelector('.op-drawer button') : ready.disabled ? root.querySelector('.op-act') : ready)?.focus();
}

/** Menu-line buttons in the shared minimal style: the label in <b>, a green orb shows on hover or focus (CSS). */
function line(b) {
  if (b.querySelector('b') || b.classList.contains('op-swatch')) return;
  const label = el('b', {}, ...b.childNodes);
  b.replaceChildren(label);
  b.classList.add('op-line');
}

function deploy() {
  if (!canDeploy(rebelOf())) return;
  emit('ui:click', { what: 'ready' });
  S.game.go('ready', { region: S.data.region, rebelId: S.rebelId, level: S.data.level });
}

function cancelOut() { emit('ui:click', { what: 'cancel' }); S.game.go('cancel', { region: S.data.region }); }

function onKey(e) {
  if (e.code === 'Escape') { e.preventDefault(); if (S.drawer) { S.drawer = null; render(); } else cancelOut(); }
  if (S.drawer) return;
  if (e.code === 'KeyQ' || e.code === 'KeyE') S.yaw += e.code === 'KeyQ' ? -0.25 : 0.25;
}

/** data: { region, level?, rebelId? }. Picks the first rebel who can deploy unless one is given. */
export function enter(game, data = {}) {
  room ??= buildRoom();
  S.game = game; S.data = data; S.drawer = null; S.yaw = 0; S.ui = game.ui;
  const rebels = game.campaign.rebels;
  S.rebelId = data.rebelId || (rebels.find(canDeploy) || rebels[0]).id;
  S.shadows = game.renderer.shadowMap.enabled;
  game.renderer.shadowMap.enabled = true;
  game.renderer.shadowMap.type = THREE.PCFShadowMap;
  resize(innerWidth / innerHeight);
  S.ui.replaceChildren(el('p', { className: 'op-hint', textContent: 'Briefing…' }));
  loadCatalogue().then(() => { if (S.game === game && game.current?.frame === frame) render(); });
  ensureModels().then(show).catch((e) => console.error('operator screen:', e));
  S.keys = onKey;
  addEventListener('keydown', onKey);
  const canvas = game.renderer.domElement;
  S.drag = { down: (e) => { S.drag.x = e.clientX; }, move: (e) => { if (S.drag.x != null) { S.yaw += (e.clientX - S.drag.x) * 0.008; S.drag.x = e.clientX; } }, up: () => { S.drag.x = null; } };
  S.ui.addEventListener('pointerdown', (e) => { if (e.target.closest('.op-centre') || e.target === S.ui.firstChild) S.drag.down(e); });
  addEventListener('pointermove', S.drag.move);
  addEventListener('pointerup', S.drag.up);
  canvas.dataset.operator = '1';
}

export function exit(game) {
  removeEventListener('keydown', S.keys);
  removeEventListener('pointermove', S.drag.move);
  removeEventListener('pointerup', S.drag.up);
  game.renderer.shadowMap.enabled = S.shadows;
}

export function resize(aspect) { if (room) frameCamera(room.camera, aspect); }

export function frame(dt) {
  if (rebel) {
    rebel.update(dt);
    const target = BASE_YAW + S.yaw, g = rebel.group;
    g.rotation.y = still() ? target : g.rotation.y + (target - g.rotation.y) * Math.min(1, dt * 8);
  }
  return { scene: room.scene, camera: room.camera };
}

/** Test hook: resolves once the body (and rifle) are in the scene. */
export const ready = () => ensureModels().then(() => rebel);
