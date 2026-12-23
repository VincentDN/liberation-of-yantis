// Fresh eight-person band: five Mosins, two TT pistols and one AKM; ten owned rounds each.
// LoYa (23 Dec 2026): a volunteer comes with a Mosin, and a rest at a free or independent place fills a starting gun up to its ten rounds
// again. Partisan's own missions brought rounds home; a raid on the game page does not touch these kits.
import {ARMS} from 'pp/shared/inventory/arms.js';

export function starterKit(id) {
  const armsId = id === 'dragan' ? 'akm' : ['lena', 'niko'].includes(id) ? 'tt' : 'hunting';
  const a = ARMS[armsId],
    loaded = armsId === 'hunting' ? 4 : armsId === 'tt' ? 7 : 9;
  const spare = 9 - loaded;
  const item = (suffix, slug) => ({uid: `starter-${id}-${suffix}`, slug, rot: 0});
  const magazine = (suffix, n) => ({...item(suffix, a.mag), rounds: [[a.round, n]]});
  return {
    armsId,
    primary: {...item('rifle', a.weapon), usesMag: true, mag: magazine('loaded', loaded), chamber: a.round},
    secondary: null,
    armor: null,
    headwear: null,
    rig: null,
    backpack: null,
    pockets: {
      ...item('pockets', 'pockets'),
      grids: [
        {w: 1, h: 1, items: spare ? [{item: magazine('spare', spare), x: 0, y: 0}] : []},
        ...Array.from({length: 3}, () => ({w: 1, h: 1, items: []})),
      ],
    },
  };
}

/** LoYa: everybody has a kit: a volunteer, and the ones an older save let join without. Those on a raid have theirs in the deployment. */
export function armBand(c) {
  for (const [id, f] of Object.entries(c.band.fighters)) if (!f.kit && !c.deployment?.fighters.includes(id)) f.kit = starterKit(`${c.id}-${id}`);
}

const START = 10;
/** The magazines in a kit's pockets, rig and bag. */
const spares = kit => [kit.rig, kit.pockets, kit.backpack].flatMap(bag => (bag?.grids || []).flatMap(g => (g.items || []).map(e => e.item))).filter(i => i?.rounds);
/** LoYa: starting guns with fewer than ten rounds are filled up to ten: the chamber, the magazine, then the spare one. Returns who got some. */
export function refillRounds(c) {
  const got = [];
  for (const [id, f] of Object.entries(c.band.fighters)) {
    const gun = f.kit?.primary,
      armsId = ['hunting', 'tt', 'akm'].find(k => ARMS[k].weapon === gun?.slug);
    if (!armsId || !gun.mag) continue;
    const {round, mag} = ARMS[armsId],
      count = m => (m.rounds || []).reduce((n, [, k]) => n + k, 0),
      mags = [gun.mag, ...spares(f.kit).filter(m => m.slug === mag)],
      room = armsId === 'hunting' ? 5 : armsId === 'tt' ? 8 : 30;
    let need = START - (gun.chamber ? 1 : 0) - mags.reduce((n, m) => n + count(m), 0);
    if (need <= 0) continue;
    if (!gun.chamber) {
      gun.chamber = round;
      need--;
    }
    for (const m of mags) {
      const n = Math.min(need, room - count(m));
      if (n <= 0) continue;
      m.rounds = [...(m.rounds || []), [round, n]];
      need -= n;
    }
    got.push(id);
  }
  return got;
}
