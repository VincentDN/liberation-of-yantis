// A campaign save with the shape the island writes (island/loya/people.js, fallen.js), for the camp's test and pictures: 11 fighters and
// the Lead rebel, three of them wounded, two dead (one of them lately); three places freed, some stolen guns, fifteen meals left this week.
export function homeSave(o = {}) {
  const f = (name, home, x = {}) => ({ class: 'insurgent', xp: 0, wounded: false, healIn: 0, kit: null, name, home: home.toLowerCase(), homeName: home, joined: 0, cosmetics: null, ...x });
  const fighters = {
    player: f('Lead rebel', 'Vrisi'), mila: f('Mila', 'Vrisi', { class: 'marksman' }), dragan: f('Dragan', 'Lithia', { class: 'machinegunner' }), ivana: f('Ivana', 'Marezha'), petar: f('Petar', 'Myrtia'),
    lena: f('Lena', 'Vrisi', { wounded: true, healIn: 50 }), niko: f('Niko', 'Lithia'), sara: f('Sara', 'Marezha', { wounded: true, healIn: 20 }), ana: f('Ana', 'Korfos', { class: 'volunteer', joined: 4 }),
    luka: f('Luka', 'Pelekas', { class: 'volunteer', joined: 6 }), eleni: f('Eleni', 'Myrtia', { class: 'volunteer', joined: 7 }), josip: f('Josip', 'Korfos', { class: 'volunteer', joined: 9, wounded: true, healIn: 90 }),
  };
  const fallen = [{ id: 'yannis', name: 'Yannis', home: 'vrisi', homeName: 'Vrisi', day: 5, hour: 9, how: 'left' }, { id: 'vera', name: 'Vera', home: 'lithia', homeName: 'Lithia', day: 11, hour: 20, how: 'left' }];
  return { v: 1, seed: 7, band: { fighters, fallen, troops: {} }, world: { clock: { day: 12, hour: 20, speed: 0 }, campHunt: { state: 'looking', clues: 75, told: 2, read: 0, quiet: 0 }, settlements: { korfos: { owner: 'resistance', provisions: { week: 1, food: 1, recruits: 0 } }, myrtia: { owner: 'resistance' }, 'agia-marina': { owner: 'resistance' }, vrisi: { provisions: { week: 1, food: 2, recruits: 0 } } } },
    stash: { ak74: 6, ak74m: 3, smg: 2, svd: 1, hunting: 2, pkm: 1, medkit: 4 }, arms: { taken: { ak74: 7, smg: 2 }, models: { w_mp5: { kind: 'smg', name: 'MP5', n: 2 } }, carry: null, issue: null }, log: [{ seq: 1, kind: 'result', source: 'kastri', outcome: 'won', changed: 'Kastri is free. 14 dead.' }], ...o };
}
/** The same save on an evening with something to show (W73): two hurt this afternoon at Khorava, somebody who joined today and somebody who joined yesterday. */
export function homeDaySave() {
  const s = homeSave(); s.band.fighters.eleni.joined = 12; s.band.fighters.luka.joined = 11;
  s.log = [{ seq: 1, day: 12, hour: 14, kind: 'result', source: 'korfos', outcome: 'won', weather: 'rain', squad: ['player', 'niko', 'sara', 'josip'], wounded: ['sara', 'josip'], changed: 'Khorava is free. 14 dead.' }];
  return s;
}
