// AK-47 workbench parts as data: slots, every part's look (model source and seat) and its stat changes. Units: AK model units.
//
// Stat keys (all optional): multipliers recoil (pitch, yaw, kick), yaw (extra yaw only), spread, hipSpread, ads (time to aim),
// reload, range; set values mag, adsFov, suppressed, flash (muzzle flash scale). `weight` is loot rarity (higher = commoner);
// `base` parts are always in the rebels' hands and never drop. `needs` lists mods the part requires to be fitted.

/** Slots in panel order. `grip` is the pistol grip, `foregrip` the underbarrel grip. */
export const SLOTS = [
  { id: 'muzzle', label: 'Muzzle' },
  { id: 'optic', label: 'Optic' },
  { id: 'handguard', label: 'Handguard' },
  { id: 'foregrip', label: 'Foregrip' },
  { id: 'grip', label: 'Pistol grip' },
  { id: 'stock', label: 'Stock' },
  { id: 'mag', label: 'Magazine' },
];

/** The classic AK-47 as it comes out of the arms cache. */
export const DEFAULT_MODS = {
  muzzle: 'muzzle-slant', optic: 'optic-irons', handguard: 'handguard-wood', foregrip: 'foregrip-none',
  grip: 'grip-wood', stock: 'stock-wood', mag: 'mag-30',
};

// Model sources. own = part node(s) of the AK model itself (assets/models/akm.glb, see AK_NODES in model-ak47.js); glb = a node of a
// file in assets/models/attachments/. seat = where the part's anchor point goes; anchor per axis: 'min' | 'max' | 'c'.
// rot = Euler radians onto +x forward. raw = keep the node where the file has it (already in AK units), shifted by move.
const D = 'assets/models/attachments/';

export const ATTACHMENTS = [
  // Muzzle: the bore runs along +x at y 0.185; the bare barrel ends at x 4.92.
  { id: 'muzzle-slant', slot: 'muzzle', name: 'Slant brake', base: true, detail: 'The classic AK-47 slant brake: kicks the muzzle down and right.',
    look: { own: 'muzzle-slant' }, tip: 5.08, stats: {} },
  { id: 'muzzle-dtk1', slot: 'muzzle', name: 'DTK-1 brake', weight: 3, detail: 'Zenitco three-chamber brake. Much less climb, much more blast.',
    look: { glb: D + 'zenitco-ak74.glb', node: 'dtk1_compensator_12', raw: true, move: [-0.1, 0, 0] }, tip: 5.65, stats: { recoil: 0.82, flash: 1.3 } },
  { id: 'muzzle-brake', slot: 'muzzle', name: 'Port brake', weight: 5, detail: 'Short three-port brake. Holds the muzzle down on auto.',
    look: { glb: D + 'muzzles.glb', node: 'mb_762mm_1', seat: [4.86, 0.185, 0], anchor: ['min', 'c', 'c'] }, tip: 5.51,
    stats: { recoil: 0.9, yaw: 0.8 } },
  { id: 'muzzle-flash-hider', slot: 'muzzle', name: 'Flash hider', weight: 5, detail: 'Birdcage flash hider. Your muzzle flash stops giving you away.',
    look: { glb: D + 'muzzles.glb', node: 'fh_762_4', seat: [4.86, 0.185, 0], anchor: ['min', 'c', 'c'] }, tip: 5.76,
    stats: { flash: 0.35 } },
  { id: 'muzzle-suppressor', slot: 'muzzle', name: 'Suppressor', weight: 2, detail: 'Round 7.62 can. Quiet shots, slower to the shoulder.',
    look: { glb: D + 'muzzles.glb', node: 'sil_762mm_7', seat: [4.86, 0.185, 0], anchor: ['min', 'c', 'c'] }, tip: 6.56,
    stats: { suppressed: true, flash: 0.15, recoil: 0.92, ads: 1.08, range: 0.9 } },
  { id: 'muzzle-hex', slot: 'muzzle', name: 'Hex suppressor', weight: 1, detail: 'Long hexagonal can. The quietest muzzle on Yantis.',
    look: { glb: D + 'muzzle-hex-suppressor.glb', node: 'full_suppressor_2', scale: 9.64, rot: [0, Math.PI / 2, 0], seat: [4.86, 0.185, 0],
      anchor: ['min', 'c', 'c'] }, tip: 6.59, stats: { suppressed: true, flash: 0.1, recoil: 0.88, ads: 1.12, range: 0.9 } },

  // Optic: sits on the Zenitco B-13 rail (shown with any optic), top at y 0.743, x -1.12..0.72. sightY = new aim line = centre
  // of the optic's own red_emission reticle mesh, measured in the AK frame.
  { id: 'optic-irons', slot: 'optic', name: 'Iron sights', base: true, detail: 'Tangent rear sight and front post.', look: {}, sightY: 0.71,
    stats: {} },
  { id: 'optic-vzor1', slot: 'optic', name: 'Zenitco red dot', weight: 3, detail: 'Compact tube dot on the B-13 rail.', look: { glb: D + 'zenitco-ak74.glb', node: 'vzor1_red_dot_20', raw: true, move: [-0.15, 0, 0] },
    sightY: 0.94, stats: { adsFov: 50, spread: 0.85, ads: 1.04 } },
  { id: 'optic-holosun', slot: 'optic', name: 'Open reflex', weight: 4, detail: 'Open-window reflex sight. Light and quick.',
    look: { glb: D + 'optics.glb', node: 'holosun_510c_4', seat: [-0.05, 0.743, 0.01], anchor: ['c', 'min', 'c'] }, sightY: 1.157,
    stats: { adsFov: 50, spread: 0.88, ads: 1.02 } },
  { id: 'optic-aimpoint', slot: 'optic', name: 'Tube red dot', weight: 3, detail: 'Long tube red dot. Steady picture, a touch more zoom.',
    look: { glb: D + 'optics.glb', node: 'aimpoint_comp_m4_2', seat: [-0.05, 0.743, 0.01], anchor: ['c', 'min', 'c'] }, sightY: 1.239,
    stats: { adsFov: 46, spread: 0.8, ads: 1.08 } },
  { id: 'optic-eotech', slot: 'optic', name: 'Holographic', weight: 2, detail: 'Box holographic sight with a wide window. Best at range.',
    look: { glb: D + 'optics.glb', node: 'eotech_exps3_0', seat: [-0.05, 0.743, 0.01], anchor: ['c', 'min', 'c'] }, sightY: 1.289,
    stats: { adsFov: 44, spread: 0.75, ads: 1.1 } },

  // Handguard.
  { id: 'handguard-wood', slot: 'handguard', name: 'Wood handguard', base: true, detail: 'Laminated wood. Nothing mounts on it.',
    look: { own: 'handguard-wood' }, stats: {} },
  { id: 'handguard-zenitco', slot: 'handguard', name: 'Railed handguard', weight: 3, detail: 'Long railed handguard with rail covers: takes a foregrip.',
    look: { own: 'handguard-zenitco' }, stats: { hipSpread: 0.95 } },

  // Foregrip: under the railed handguard (bottom rail at y 0.02; something hangs lower around x 2.8, so grips sit forward of it).
  { id: 'foregrip-none', slot: 'foregrip', name: 'None', base: true, detail: 'Hand on the handguard.', look: {}, stats: {} },
  { id: 'foregrip-rk1', slot: 'foregrip', name: 'Zenitco RK-1', weight: 3, detail: 'Vertical grip with a bipod-style hold. Tames the climb.',
    needs: { handguard: 'handguard-zenitco' }, look: { glb: D + 'zenitco-ak74.glb', node: 'rk1_front_grip_16', raw: true, move: [1.1, 0.02, 0] }, stats: { recoil: 0.86, ads: 1.05 } },
  { id: 'foregrip-vertical', slot: 'foregrip', name: 'Vertical grip', weight: 4, detail: 'Short vertical grip. Less side-to-side kick.',
    needs: { handguard: 'handguard-zenitco' },
    look: { glb: D + 'grip-rvg.glb', node: 'RVG_0', scale: 14.09, rot: [0, Math.PI / 2, 0], seat: [3.6, 0.02, 0], anchor: ['c', 'max', 'c'] },
    stats: { recoil: 0.94, yaw: 0.75 } },
  { id: 'foregrip-angled', slot: 'foregrip', name: 'Angled grip', weight: 4, detail: 'Angled thumb ramp. Snappier to the shoulder.',
    needs: { handguard: 'handguard-zenitco' },
    look: { glb: D + 'grip-afg.glb', node: 'normal_0', scale: 8.67, rot: [0, Math.PI / 2, 0], seat: [3.4, 0.02, 0], anchor: ['c', 'max', 'c'] },
    stats: { ads: 0.9, recoil: 0.96 } },
  { id: 'foregrip-stop', slot: 'foregrip', name: 'Hand stop', weight: 5, detail: 'Low hand stop at the front of the rail. Steadier from the hip.',
    needs: { handguard: 'handguard-zenitco' },
    look: { glb: D + 'grip-hand-stop.glb', node: 'RK-0_4', scale: 6.26, rot: [0, -Math.PI / 2, 0], seat: [4.1, 0.02, 0], anchor: ['c', 'max', 'c'] },
    stats: { hipSpread: 0.88, ads: 0.96 } },

  // Pistol grip.
  { id: 'grip-wood', slot: 'grip', name: 'Wood grip', base: true, detail: 'The original wood grip.', look: { own: 'grip-wood' }, stats: {} },
  { id: 'grip-rk3', slot: 'grip', name: 'Zenitco RK-3', weight: 4, detail: 'Ergonomic polymer grip. Better from the hip.', look: { own: 'grip-rk3' },
    stats: { hipSpread: 0.9, ads: 0.96 } },

  // Stock.
  { id: 'stock-wood', slot: 'stock', name: 'Wood stock', base: true, detail: 'Fixed wood stock. Heavy and steady.', look: { own: 'stock-wood' }, stats: {} },
  { id: 'stock-pt1', slot: 'stock', name: 'Zenitco PT-1', weight: 2, detail: 'Adjustable stock with a cheek rest. Less kick, faster aim.',
    look: { own: 'stock-pt1' }, stats: { recoil: 0.85, ads: 0.94 } },
  { id: 'stock-none', slot: 'stock', name: 'No stock', base: true, detail: 'Stock sawn off. Quick and light, wild on auto.', look: {},
    stats: { recoil: 1.6, ads: 0.8, spread: 1.6 } },

  // Magazine: the steel 30 of the model; the 45 is the same mag stretched down from the mag well.
  { id: 'mag-30', slot: 'mag', name: 'Steel 30-round mag', base: true, detail: 'Standard ribbed steel magazine.', look: { own: 'mag-30' }, stats: {} },
  { id: 'mag-bakelite', slot: 'mag', name: 'Bakelite 30-round mag', weight: 4, detail: 'Red-brown bakelite magazine. Same 30 rounds, more style.',
    look: { own: 'mag-bakelite' }, stats: {} },
  { id: 'mag-polymer', slot: 'mag', name: 'Polymer 30-round mag', weight: 4, detail: 'Light polymer magazine. A touch quicker to change.',
    look: { own: 'mag-polymer' }, stats: { reload: 0.94 } },
  { id: 'mag-45', slot: 'mag', name: '45-round mag', weight: 3, detail: 'Long RPK magazine. Slower to change, longer to empty.',
    look: { own: 'mag-30', stretch: 1.4, pivotY: -0.2 }, stats: { mag: 45, reload: 1.12, ads: 1.04 } },
  { id: 'mag-drum', slot: 'mag', name: '75-round drum', weight: 1, detail: 'Drum magazine. Heavy, slow to load, it never seems to end.',
    // RPK-style drum (ours, built in Blender): flat faces fore and aft, feed tower up into the mag well (bottom at y 0.12).
    look: { glb: D + 'mag-drum.glb', node: 'drum', seat: [0.6, 0.27, 0], anchor: ['c', 'max', 'c'] },
    stats: { mag: 75, reload: 1.45, ads: 1.15, hipSpread: 1.05 } },
];
