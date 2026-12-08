// Raid level "Village checkpoint": a hill village whose square the Occupier turned into a checkpoint with a flag and sandbags.
import { PAL } from './level-kit.js';

export const info = { id: 'checkpoint', name: 'Village checkpoint', brief: 'Hit the checkpoint on the village square. Loot the guard post, leave by the east road or the orchard.', half: 60 };

export function build(k, rng) {
  k.ground(140);
  k.edge(info.half);
  k.road(0, 0, 110, 6); // main street west-east
  k.road(0, 20, 5, 34); // lane to the orchard
  // houses along the street, two rows, gaps for alleys
  const north = [[-40, -9], [-30, -10], [-19, -9], [18, -9], [29, -10], [40, -9]];
  const south = [[-38, 9], [-27, 10], [-14, 9], [14, 9], [27, 10], [39, 9]];
  for (const [x, z] of north) k.house(x, z, 7 + rng() * 2, 6, { door: 's', h: 3 + rng() * 1.5, colour: rng() < 0.5 ? PAL.plaster : PAL.stone });
  for (const [x, z] of south) k.house(x, z, 7 + rng() * 2, 6, { door: 'n', h: 3 + rng() * 1.5, colour: rng() < 0.5 ? PAL.plaster : PAL.stone });
  // the square: church at north side, checkpoint in the middle
  k.house(0, -16, 10, 10, { door: 's', h: 5, colour: PAL.white });
  k.flag(0, -6);
  k.sandbags(-4, 3.5, 3); k.sandbags(4, 3.5, 3);
  k.sandbags(-6.5, -2, 3, { rot: Math.PI / 2 }); k.sandbags(6.5, -2, 3, { rot: Math.PI / 2 });
  k.barrier(-10, 0, 6, { rot: Math.PI / 2 }); k.barrier(10, 0, 6, { rot: Math.PI / 2 });
  k.truck(5, -6);
  k.house(-7, -6, 3.5, 3, { h: 2.5, door: 'e', colour: PAL.occupier, roof: PAL.steel, pitched: false }); // guard post
  k.crate(-9.5, -8.5); k.crate(-9.5, -7.3, 0.9); k.barrel(8.5, 4); k.barrel(9.1, 4.6);
  // low garden walls and a fountain for cover
  k.box(0, 0, 8, 2.4, 0.9, 2.4, PAL.stone);
  for (const [x, z, len, rot] of [[-22, 15, 8, 0], [22, 15, 8, 0], [-46, 6, 3, Math.PI / 2], [-33, -16, 10, 0], [33, -16, 10, 0]]) k.wall(x, z, len, { h: 1.2, rot });
  // orchard to the south, olive field to the north
  for (let i = 0; i < 70; i++) {
    const x = -50 + (i % 10) * 10 + rng() * 3, z = 28 + Math.floor(i / 10) * 4.2 + rng();
    if (Math.abs(x) > 4 && z < 56) k.tree(x, z, 0.6 + rng() * 0.25);
  }
  for (let i = 0; i < 40; i++) {
    const x = (rng() - 0.5) * 110, z = -24 - rng() * 32;
    if (Math.abs(x) > 8) k.tree(x, z, 0.7 + rng() * 0.3);
  }
  return {
    spawn: { x: -54, z: 2, yaw: -Math.PI / 2 },
    enemies: [
      { x: -3, z: 2, yaw: Math.PI / 2, kind: 'rifleman', patrol: [] },
      { x: 3, z: 2, yaw: -Math.PI / 2, kind: 'rifleman', patrol: [] },
      { x: -3, z: -3.5, yaw: Math.PI / 2, kind: 'officer', patrol: [[-3, -3.5], [0, -9], [3, -3.5]] },
      { x: -20, z: 0, yaw: -Math.PI / 2, kind: 'rifleman', patrol: [[-20, 0], [-42, 0], [-20, 0], [-20, 4]] },
      { x: 22, z: 0, yaw: Math.PI / 2, kind: 'rifleman', patrol: [[22, 0], [44, 0]] },
      { x: 0, z: 20, yaw: 0, kind: 'rifleman', patrol: [[0, 20], [0, 34], [-14, 34], [0, 20]] },
      { x: 0, z: -9.5, yaw: 0, kind: 'sentry', patrol: [] },
      { x: 30, z: -20, yaw: Math.PI, kind: 'rifleman', patrol: [[30, -20], [10, -24], [-20, -22]] },
    ],
    extracts: [
      { x: 54, z: 0, r: 4, name: 'East road' },
      { x: 0, z: 54, r: 4, name: 'Orchard gap' },
    ],
    loot: [
      { x: -7, z: -6, kind: 'weapons' },
      { x: -9.5, z: -10, kind: 'ammo' },
      { x: 0, z: -18, kind: 'medical' },
      { x: 27, z: 10, kind: 'crate' },
      { x: -30, z: -10, kind: 'crate' },
    ],
    lamps: [[0, -4], [-7, -4], [0, -12], [30, -12]],
    fog: { colour: 0x9a9480, near: 22, far: 110 },
    sky: { top: 0x9db4c0, bottom: 0xd8c8a0, sun: [-25, 50, 20] },
  };
}
