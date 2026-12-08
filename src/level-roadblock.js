// Raid level "Roadblock": a forest road the Occupier has closed with a barrier, sandbags, a truck and a guard tower.
import { PAL } from './level-kit.js';

export const info = { id: 'roadblock', name: 'Roadblock', brief: 'Ambush the patrol holding the forest road. Take their guns, get out north or by the east trail.', half: 60 };

export function build(k, rng) {
  k.ground(140);
  k.edge(info.half);
  k.road(0, 0, 7, 120);
  k.road(30, -20, 60, 4); // east trail
  // the roadblock at z = -8
  k.barrier(0, -8, 7);
  k.sandbags(-5.5, -10, 3.5);
  k.sandbags(5.5, -10, 3.5);
  k.sandbags(-7.5, -12.5, 3, { rot: Math.PI / 2 });
  k.sandbags(7.5, -12.5, 3, { rot: Math.PI / 2 });
  k.truck(-3, -20, { rot: Math.PI / 2 });
  k.tower(9, -16);
  k.house(-11, -22, 5, 4, { h: 2.6, door: 'e', colour: PAL.occupier, roof: PAL.steel, pitched: false }); // field post
  k.crate(-8, -26); k.crate(-8, -27.2); k.crate(-6.8, -26, 0.9);
  k.barrel(4, -24); k.barrel(4.7, -24.4); k.barrel(4.2, -25.1);
  k.flag(2, -14);
  k.wall(0, 18, 10, { h: 1.1, colour: PAL.stone }); // ruined field wall the player can use as cover
  k.wall(-12, 12, 6, { h: 1.4, rot: Math.PI / 2 });
  k.house(14, 24, 6, 5, { door: 'w', colour: PAL.stone }); // burnt farm
  k.house(-16, -44, 6, 5, { door: 'e' });
  k.truck(18, -21); // wreck on the trail
  // forest either side of the road, thinned near it
  for (let i = 0; i < 150; i++) {
    const x = (rng() - 0.5) * 112, z = (rng() - 0.5) * 112;
    if (Math.abs(x) < 6.5) continue;
    if (Math.abs(z + 20) < 3.5 && x > 2) continue; // keep the trail open
    if (Math.abs(x) < 20 && z > -32 && z < 2) continue; // clearing round the roadblock
    if (Math.hypot(x - 14, z - 24) < 6 || Math.hypot(x + 16, z + 44) < 6 || Math.hypot(x, z - 50) < 6) continue;
    k.tree(x, z, 0.8 + rng() * 0.6);
  }
  for (let i = 0; i < 18; i++) {
    const x = (rng() - 0.5) * 100, z = (rng() - 0.5) * 100;
    if (Math.abs(x) > 8 && Math.abs(z + 20) > 4 && Math.hypot(x - 14, z - 24) > 6 && Math.hypot(x + 16, z + 44) > 6) k.rock(x, z, 0.5 + rng() * 0.7);
  }
  return {
    spawn: { x: 0, z: 50, yaw: 0 },
    enemies: [
      { x: -4, z: -11, yaw: Math.PI, kind: 'rifleman', patrol: [] },
      { x: 4, z: -11, yaw: Math.PI, kind: 'rifleman', patrol: [] },
      { x: 9, z: -16, y: 3.35, yaw: Math.PI, kind: 'sentry', patrol: [] },
      { x: -10, z: -19, yaw: 0, kind: 'officer', patrol: [[-10, -19], [-2, -16], [-10, -28]] },
      { x: 0, z: 10, yaw: Math.PI, kind: 'rifleman', patrol: [[0, 10], [0, 28], [-10, 30], [0, 10]] },
      { x: 20, z: -18, yaw: -Math.PI / 2, kind: 'rifleman', patrol: [[20, -18], [36, -18], [20, -24]] },
    ],
    extracts: [
      { x: 0, z: -54, r: 4, name: 'North road' },
      { x: 54, z: -20, r: 4, name: 'East trail' },
    ],
    loot: [
      { x: -6.8, z: -27.2, kind: 'weapons' },
      { x: -11, z: -22, kind: 'ammo' },
      { x: 14, z: 24, kind: 'medical' },
      { x: -16, z: -44, kind: 'crate' },
    ],
    lamps: [[0, -12], [-11, -19], [9, -16]],
    fog: { colour: 0x7d8a7c, near: 18, far: 95 },
    sky: { top: 0x8fa3a8, bottom: 0xc9c2a6, sun: [30, 45, 10] },
  };
}
