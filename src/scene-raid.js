// The raid: the raid lane's level run (map, Occupier AI, loot, clock, extraction) played in first person with core's fps session.
import * as THREE from 'three';
import { startRun, LEVEL_FOR_REGION } from './level-run.js';
import { createFps } from './fps.js';
import { input } from './input.js';
import { hit } from './health.js';
import { emit } from './events.js';
import { el, button } from './dom.js';
import { rebelStats } from './campaign.js';
import { loadCatalogue, sleeveColour } from './cosmetics.js';
import { makeSlowmo, triggerSlowmo, tickSlowmo } from './slowmo.js';

let scene = null, run = null, fps = null, gameRef = null, pauseEl = null, ended = false, slow = makeSlowmo(0), slowEl = null;

function end(game, outcome) {
  if (ended) return;
  ended = true;
  const loot = outcome === 'extracted' ? run.haul() : [];
  emit('raid:end', { outcome, loot });
  const kills = run.kills();
  game.go(outcome, { outcome, loot, kills, xp: kills * 20 + (outcome === 'extracted' ? 40 : 0) });
}

export async function enter(game, data) {
  gameRef = game;
  ended = false;
  scene = new THREE.Scene();
  const c = game.campaign;
  const level = data.level || LEVEL_FOR_REGION[data.region] || 'roadblock';
  game.raid = { region: data.region, level, rebelId: data.rebelId };
  run = startRun(scene, game.ui, { level, seed: (c?.seed || 1) + (c?.turn || 0) });
  const rebel = c?.rebels?.find((r) => r.id === data.rebelId);
  const kit = rebel?.kit || {};
  const primary = typeof kit.primary === 'object' ? kit.primary?.id : kit.primary;
  const sidearm = typeof kit.sidearm === 'object' ? kit.sidearm?.id : kit.sidearm;
  const guns = { primary: primary === 'ak47' ? 'ak47' : primary ? null : 'ak47', sidearm: sidearm === 'pm' ? 'pm' : sidearm ? null : 'pm' };
  fps = await createFps({ scene, ui: game.ui, spawn: run.spawn, boxes: run.level.boxes, targets: [run.level.group, ...run.occupiers.map((o) => o.root)], guns, test: game.test, surface: 'dirt' });
  if (kit.primary?.mods) fps.modAk(kit.primary);
  if (rebel) {
    const st = rebelStats(rebel);
    fps.body.max = fps.body.hp = st.health;
    fps.recoilScale = st.recoil;
    slow = makeSlowmo(st.slowmo || 0);
    loadCatalogue().then(() => fps?.setSleeve(sleeveColour(rebel.looks))).catch(() => {});
  }
  if (!rebel) slow = makeSlowmo(0);
  slowEl = el('div', { className: 'hud-slowmo' });
  game.ui.append(slowEl);
  emit('raid:start', { region: data.region, level, rebelId: data.rebelId });
  pauseEl = el('section', { className: 'panel raid-pause' },
    el('h2', { textContent: 'Paused' }),
    el('p', { textContent: 'Click to fight on. Reach an extraction point before the clock runs out.' }),
    button('Abandon the raid', () => end(game, 'killed')));
  game.ui.append(pauseEl);
  game.renderer.domElement.onclick = () => input.lock(game.renderer.domElement);
  if (!game.test) input.lock(game.renderer.domElement);
}

export function exit(game) {
  input.unlock();
  game.renderer.domElement.onclick = null;
  run?.dispose();
  run = fps = null;
}

export function resize(aspect) { fps?.resize(aspect); }

export function frame(realDt) {
  if (!fps || !run) return null;
  if ((input.locked || gameRef.test) && input.hit('KeyT') && triggerSlowmo(slow)) emit('slowmo', { phase: 'start', scale: slow.def.scale, level: slow.level });
  const was = slow.left > 0;
  const dt = realDt * tickSlowmo(slow, realDt);
  if (was && slow.left === 0) emit('slowmo', { phase: 'end' });
  slowEl.textContent = !slow.def ? '' : slow.left > 0 ? `SLOW ${slow.left.toFixed(1)} s` : slow.cooldown > 0 ? `T ${Math.ceil(slow.cooldown)} s` : 'T  SLOW READY';
  const out = run.update(dt, {
    player: fps.player,
    input,
    hurtPlayer: (damage, from) => { hit(fps.body, damage); emit('player:hurt', { damage, from }); },
  });
  fps.frozen = run.searching;
  fps.update(dt);
  pauseEl.style.display = input.locked || gameRef.test || run.searching ? 'none' : '';
  if (fps.body.dead) end(gameRef, 'killed');
  else if (out) end(gameRef, out);
  return { scene, camera: fps.camera };
}

export const debug = () => ({ fps, run });
export const debugEnd = (outcome) => end(gameRef, outcome);
