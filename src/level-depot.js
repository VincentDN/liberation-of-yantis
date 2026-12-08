// Raid level "Harbour depot": the Occupier's supply yard on the quay, rows of containers, a warehouse and a pier to escape by boat.
import { PAL } from './level-kit.js';

export const info = { id: 'depot', name: 'Harbour depot', brief: 'Raid the supply depot on the quay. The best crates sit in the warehouse; a boat waits at the pier.', half: 60 };

export function build(k, rng) {
  k.ground(140, PAL.concrete);
  k.edge(info.half, PAL.concrete);
  k.water(0, -50, 120, 22);
  k.box(0, 0, -39.6, 120, 0.05, 0.6, PAL.white, { solid: false }); // quay edge line
  k.box(-20.5, 0, -40.5, 79, 0.4, 1, PAL.concrete); // quay kerb west of the pier (collision keeps us out of the water)
  k.box(40.5, 0, -40.5, 39, 0.4, 1, PAL.concrete); // and east of it
  k.blocker(-20.5, -40.5, 79, 1, 3); k.blocker(40.5, -40.5, 39, 1, 3); // invisible: no walking off the quay
  // pier out of the quay through the gap, low rails either side
  k.box(20, 0, -46, 4, 0.06, 12, PAL.wood, { solid: false });
  k.wall(17.8, -46, 12, { h: 1.1, t: 0.2, rot: Math.PI / 2, colour: PAL.wood });
  k.wall(22.2, -46, 12, { h: 1.1, t: 0.2, rot: Math.PI / 2, colour: PAL.wood });
  k.wall(20, -52.2, 4.6, { h: 1.1, t: 0.2, colour: PAL.wood });
  // warehouse west, office east
  k.house(-30, -22, 18, 12, { h: 6, door: 's', colour: PAL.steel, roof: PAL.rust, pitched: false });
  k.house(32, 20, 8, 6, { h: 3, door: 'w', colour: PAL.occupier, roof: PAL.steel, pitched: false });
  // container rows with lanes, some stacked
  const colours = [PAL.rust, PAL.occupier, PAL.green, PAL.red, PAL.steel];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      if (rng() < 0.18) continue;
      const x = -4 + col * 9, z = -26 + row * 7;
      k.container(x, z, { colour: colours[Math.floor(rng() * colours.length)] });
      if (rng() < 0.35) k.container(x, z, { colour: colours[Math.floor(rng() * colours.length)], y: 2.6 });
    }
  }
  k.container(40, -10, { rot: Math.PI / 2 }); k.container(44, -10, { rot: Math.PI / 2, colour: PAL.green });
  // fuel barrels, crates, a truck at the gate
  for (let i = 0; i < 8; i++) k.barrel(-40 + (i % 4) * 0.7, 2 + Math.floor(i / 4) * 0.7);
  for (let i = 0; i < 6; i++) k.crate(-18 + (i % 3) * 1.2, 8 + Math.floor(i / 3) * 1.2);
  k.truck(-46, 26);
  k.barrier(-52, 34, 6, { rot: Math.PI / 2 });
  k.sandbags(-48, 30, 3); k.sandbags(-48, 38, 3);
  // east yard: a second container block, a fuel farm and a gantry crane over the quay
  for (const [x, z, rot, c] of [[30, -26, 0, PAL.occupier], [30, -22, 0, PAL.rust], [40, -30, Math.PI / 2, PAL.red], [24, -4, 0, PAL.steel], [46, 6, Math.PI / 2, PAL.occupier], [12, 18, 0, PAL.green], [-12, 30, Math.PI / 2, PAL.rust], [-34, 22, 0, PAL.occupier]]) {
    k.container(x, z, { rot, colour: c });
  }
  k.container(30, -22, { colour: PAL.green, y: 2.6 }); k.container(24, -4, { colour: PAL.rust, y: 2.6 });
  for (const [x, z] of [[44, 26], [48, 26], [44, 31]]) {
    k.box(x, 0, z, 3.2, 3.6, 3.2, PAL.white); // fuel tanks (boxy, low-poly)
    k.box(x, 3.6, z, 2.4, 0.4, 2.4, PAL.steel, { solid: false });
  }
  for (const x of [-6, 6]) { k.box(x, 0, -36, 0.8, 14, 0.8, PAL.red); k.box(x, 0, -44, 0.8, 14, 0.8, PAL.red, { solid: false }); }
  k.box(0, 14, -40, 14, 1.2, 9, PAL.red, { solid: false }); // crane gantry
  k.box(2, 9, -40, 2.4, 5, 2.4, PAL.steel, { solid: false }); // hook block
  k.tower(10, 30); k.tower(-20, -32);
  k.flag(32, 12);
  // perimeter fence (low wall) with the gate gap on the west
  k.wall(-11, 50, 88, { h: 2.2, colour: PAL.concrete }); // a 3 m breach in the fence at x 33-36
  k.wall(45.5, 50, 19, { h: 2.2, colour: PAL.concrete });
  k.wall(-56, 15, 26, { h: 2.2, rot: Math.PI / 2, colour: PAL.concrete });
  k.wall(-56, 46, 6, { h: 2.2, rot: Math.PI / 2, colour: PAL.concrete });
  return {
    spawn: { x: -40, z: 55, yaw: Math.PI / 2 },
    enemies: [
      { x: -46, z: 33, yaw: Math.PI / 2, kind: 'rifleman', patrol: [] },
      { x: 10, z: 30, y: 3.35, yaw: Math.PI / 2, kind: 'sentry', patrol: [] },
      { x: -20, z: -32, y: 3.35, yaw: 0, kind: 'sentry', patrol: [] },
      { x: -30, z: -12, yaw: 0, kind: 'rifleman', patrol: [[-30, -12], [-30, -24], [-22, -24]] },
      { x: 0, z: -2, yaw: 0, kind: 'rifleman', patrol: [[0, -2], [0, -30], [18, -30], [18, -2]] },
      { x: 32, z: 14, yaw: Math.PI, kind: 'officer', patrol: [[32, 14], [20, 8], [32, 2]] },
      { x: 20, z: -36, yaw: Math.PI, kind: 'rifleman', patrol: [[20, -36], [-10, -36]] },
      { x: -24, z: 12, yaw: 0, kind: 'rifleman', patrol: [[-24, 12], [-6, 12], [-24, 20]] },
      { x: 42, z: -16, yaw: 0, kind: 'rifleman', patrol: [] },
    ],
    extracts: [
      { x: 20, z: -48, r: 3.5, name: 'Pier boat' },
      { x: 54, z: 40, r: 4, name: 'East breach' },
    ],
    loot: [
      { x: -34, z: -24, kind: 'weapons' },
      { x: -26, z: -24, kind: 'ammo' },
      { x: 32, z: 20, kind: 'medical' },
      { x: -16.8, z: 10.6, kind: 'crate' },
      { x: 9.5, z: -12, kind: 'weapons' },
    ],
    lamps: [[-48, 34], [-30, -15], [32, 16], [20, -40]],
    fog: { colour: 0x7f8c94, near: 20, far: 100 },
    sky: { top: 0x7d93a3, bottom: 0xb8b9ad, sun: [-20, 40, -30] },
  };
}
