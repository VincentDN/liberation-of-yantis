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
  const panel = el('section', { className: 'panel' },
    el('h1', { textContent: 'Liberation of Yantis' }),
    el('p', { textContent: 'You are the Resistance. Push the Occupier from your land, loot his weapons, level up your rebels. Free Yantis!' }),
    button('New campaign', () => game.go('start'), 'go'),
    game.campaign && !game.campaign.result ? button('Continue', () => game.go('continue')) : null,
    button('Bunker range', () => game.go('range')));
  game.ui.append(panel);
  panel.querySelector('button').focus();
}

export function frame(dt) {
  const still = reducedMotion();
  if (!still) t += dt * 0.05;
  world.update(dt, still);
  camera.position.set(Math.sin(t) * 95, 55, Math.cos(t) * 95);
  camera.lookAt(0, 0, 0);
  return { scene: world.scene, camera };
}

export function resize(aspect) {
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}
