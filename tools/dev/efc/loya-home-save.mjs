// A campaign save with the shape the island writes (island/loya/people.js, fallen.js), for the camp's test and pictures: 11 fighters and
// the Lead rebel, three of them wounded, two dead (one of them lately).
export function homeSave(o = {}) {
  const f = (name, home, x = {}) => ({ class: 'insurgent', xp: 0, wounded: false, healIn: 0, kit: null, name, home: home.toLowerCase(), homeName: home, joined: 0, cosmetics: null, ...x });
  const fighters = {
    player: f('Lead rebel', 'Vrisi'), mila: f('Mila', 'Vrisi', { class: 'marksman' }), dragan: f('Dragan', 'Lithia', { class: 'machinegunner' }), ivana: f('Ivana', 'Marezha'), petar: f('Petar', 'Myrtia'),
    lena: f('Lena', 'Vrisi', { wounded: true, healIn: 50 }), niko: f('Niko', 'Lithia'), sara: f('Sara', 'Marezha', { wounded: true, healIn: 20 }), ana: f('Ana', 'Korfos', { class: 'volunteer', joined: 4 }),
    luka: f('Luka', 'Pelekas', { class: 'volunteer', joined: 6 }), eleni: f('Eleni', 'Myrtia', { class: 'volunteer', joined: 7 }), josip: f('Josip', 'Korfos', { class: 'volunteer', joined: 9, wounded: true, healIn: 90 }),
  };
  const fallen = [{ id: 'yannis', name: 'Yannis', home: 'vrisi', homeName: 'Vrisi', day: 5, hour: 9, how: 'left' }, { id: 'vera', name: 'Vera', home: 'lithia', homeName: 'Lithia', day: 11, hour: 20, how: 'left' }];
  return { v: 1, seed: 7, band: { fighters, fallen, troops: {} }, world: { clock: { day: 12, hour: 20, speed: 0 }, settlements: {} }, stash: {}, log: [{ seq: 1, kind: 'result', source: 'kastri', outcome: 'won', changed: 'Kastri is free. 14 dead.' }], ...o };
}
