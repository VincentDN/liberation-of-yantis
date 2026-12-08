// Title screen: the island turning slowly behind the game's name, New campaign / Continue.
import * as THREE from 'three';
import { getIsland, reducedMotion } from './campaign-world.js';
import { el, button } from './dom.js';

let world, camera, t = 0;

export function enter(game) {
  world ??= getIsland();
  camera ??= new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.5, 500);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  if (game.campaign) world.sync(game.campaign);
  const panel = el('section', { className: 'panel cmp-title' },
    el('h1', { textContent: 'Liberation of Yantis' }),
    el('p', { className: 'cmp-sr', textContent: 'You are the Resistance. Push the Occupier from your land, loot his weapons, level up your rebels. Free Yantis!' }),
    game.campaign && !game.campaign.result ? button('Continue', () => game.go('continue'), 'cmp-line') : null,
    button('New campaign', () => game.go('start'), 'cmp-line'),
    button('Bunker range', () => game.go('range'), 'cmp-line'));
  game.ui.append(panel);
  panel.querySelector('button').focus();
}

export function frame(dt) {
  const still = reducedMotion();
  if (!still) t += dt * 0.05;
  world.update(dt, still);
  camera.position.set(Math.sin(t) * 95, 55, Math.cos(t) * 95);
  camera.lookAt(0, 0, 0);
  camera.translateX(-26); // the island sits right of the menu
  return { scene: world.scene, camera };
}

export function resize(aspect) {
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}
