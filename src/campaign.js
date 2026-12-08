// Campaign data and pure rules: the 8 regions of Yantis, the 4 starting rebels, control and liberation.
export const SAVE_VERSION = 1;

export const REGIONS = [
  { id: 'doru', name: 'Saint Doru', x: -38, z: 22, links: ['ilyra', 'kervo'], start: 'resistance' },
  { id: 'ilyra', name: 'Ilyra Forest', x: -24, z: 4, links: ['doru', 'oros', 'kervo'] },
  { id: 'kervo', name: 'Kervo Hills', x: -16, z: 26, links: ['doru', 'ilyra', 'vaela'] },
  { id: 'oros', name: 'Oros Pass', x: -4, z: -10, links: ['ilyra', 'khamsin', 'claudov'] },
  { id: 'vaela', name: 'Vaela Coast', x: 6, z: 28, links: ['kervo', 'simoun', 'claudov'] },
  { id: 'khamsin', name: 'Khamsin Flats', x: 18, z: -16, links: ['oros', 'claudov'] },
  { id: 'simoun', name: 'Simoun Salt', x: 30, z: 20, links: ['vaela', 'claudov'] },
  { id: 'claudov', name: 'Claudov', x: 24, z: 2, links: ['oros', 'vaela', 'khamsin', 'simoun'], capital: true },
];

export const STARTING_REBELS = [
  { id: 'r1', name: 'Mira', level: 1, xp: 0, wounded: 0, kit: { primary: 'mosin', sidearm: null } },
  { id: 'r2', name: 'Teo', level: 1, xp: 0, wounded: 0, kit: { primary: null, sidearm: 'makarov' } },
  { id: 'r3', name: 'Ilka', level: 1, xp: 0, wounded: 0, kit: { primary: null, sidearm: null } },
  { id: 'r4', name: 'Bastian', level: 1, xp: 0, wounded: 0, kit: { primary: null, sidearm: null } },
];

/** A fresh campaign: the camp is ours, every other region is held by the Occupier at full control. */
export function newCampaign(seed = Date.now() % 100000) {
  const regions = {};
  for (const r of REGIONS) regions[r.id] = { owner: r.start === 'resistance' ? 'resistance' : 'occupier', control: r.start ? 0 : 100 };
  return { v: SAVE_VERSION, seed, turn: 1, band: 'doru', regions, rebels: structuredClone(STARTING_REBELS), stash: { ak: 0, ammo: 60, bandage: 3 }, result: null };
}

export const region = (id) => REGIONS.find((r) => r.id === id);

/** Regions the band can strike from where it stands: its own region and its neighbours. */
export function targets(c) {
  const here = region(c.band);
  return [here.id, ...here.links].filter((id) => c.regions[id].owner === 'occupier');
}

/** Apply a raid result to a region. Extraction lowers control by 34; at 0 the region flips and the capital ends the war. */
export function applyRaid(c, regionId, outcome) {
  const r = c.regions[regionId];
  if (!r || r.owner !== 'occupier') throw new Error(`no Occupier region ${regionId}`);
  if (outcome === 'extracted') r.control = Math.max(0, r.control - 34);
  if (r.control === 0) {
    r.owner = 'resistance';
    if (region(regionId).capital) c.result = 'liberated';
  }
  c.turn += 1;
  return c;
}
