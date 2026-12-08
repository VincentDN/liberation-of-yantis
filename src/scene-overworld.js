// Overworld: the island from above, region list with owner and Occupier control, and the operations the band can launch.
import * as THREE from 'three';
import { buildIsland } from './island.js';
import { REGIONS, region, targets } from './campaign.js';
import { el, button } from './dom.js';

let world, camera;

export function enter(game) {
  world ??= buildIsland();
  camera ??= new THREE.PerspectiveCamera(40, 1, 0.5, 500);
  resize(innerWidth / innerHeight);
  const c = game.campaign;
  world.sync(c);
  const ops = targets(c);
  const list = el('ul', {}, REGIONS.map((r) => el('li', { textContent: `${r.name}: ${c.regions[r.id].owner === 'resistance' ? 'free' : `Occupier, control ${c.regions[r.id].control} %`}` })));
  const opsPanel = el('section', { className: 'panel' },
    el('h2', { textContent: `Turn ${c.turn} · band at ${region(c.band).name}` }),
    el('p', { textContent: 'Strike the Occupier in this region or a neighbour. Each extraction lowers his control by a third.' }),
    ops.map((id) => button(`Raid ${region(id).name}`, () => game.go('launch', { region: id }), 'go')),
    ops.length ? null : el('p', { textContent: 'No Occupier in reach. Move the band (day 5).' }));
  game.ui.append(el('div', { className: 'row' }, el('section', { className: 'panel' }, el('h2', { textContent: 'Yantis' }), list), opsPanel),
    el('div', {}, button('Main menu', () => game.go('quit'))));
  opsPanel.querySelector('button')?.focus();
}

export function resize(aspect) {
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}

export function frame() {
  camera.position.set(0, 95, 70);
  camera.lookAt(0, 0, 4);
  return { scene: world.scene, camera };
}
