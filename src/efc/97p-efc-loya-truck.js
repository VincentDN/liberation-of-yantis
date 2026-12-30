/* The Occupier's driving truck wears the body of the army truck that stands on the maps (PF.truck('army'), 02g-vehicles.js): one truck, parked or driving.
   The engine's own build is run once more without its wheels, and its parts are put together as one vertex-coloured mesh in the map kit's material (94), so a
   truck costs one draw for the hull and one an axle, as the box model did. The smallest fittings are left out and the tarpaulin is stiff (no
   cloth in the wind). The wreck keeps its rims, one of them lost, as the parked wreck does. The nose points to -z in the engine's build and to +z here. */
const EFC_TRUCK = {
  burnt: 0.4, // soot over the wreck's rust
  tint: [0.34, 0.37, 0.31], // the parked one's (efcLmTruck, 94)
  look: { paint: 0.6, steel: 0.6, rubber: 0.03, canvas: 0.55, plastic: 0.5, dark: 0.05, glass: 0.12, carglass: 0.5, lampOff: 0.85, charred: 0.12 }, // how light each material's picture is on average
};
function efcTruckMerge(name, build, dy = 0, light = 1) {
  const P = new Prefab(name), tint = EFC_TRUCK.tint.map(sl), pos = [], nor = [], col = []; P.fabric = null; build(new Maker(P), P);
  for (const { mat, cls, g } of P.parts.values()) {
    if (cls > 1) continue;
    const k = EFC_TRUCK.look[mat] ?? 0.5, t = P.tintable && P.tintable.includes(mat) ? tint : [1, 1, 1];
    for (let i = 0; i < g.ni; i++) {
      const v = g.I[i], a = v * 3, ao = k * light * lerp(0.45, 1, g.A[v]);
      pos.push(-g.P[a], g.P[a + 1] + dy, -g.P[a + 2]); nor.push(-g.N[a], g.N[a + 1], -g.N[a + 2]); for (let c = 0; c < 3; c++) col.push(g.C[a + c] * t[c] * ao);
    }
  }
  const G = new THREE.BufferGeometry();
  for (const [k, L] of [['position', pos], ['normal', nor], ['color', col]]) G.setAttribute(k, new THREE.Float32BufferAttribute(L, 3));
  G.computeBoundingSphere(); return G;
}
/* The engine's build with the wheels held back: they turn here */
function efcTruckHull(wreck) {
  const wheels = truckWheels; if (wreck) return efcTruckMerge('efc truck wreck', (M, P) => armyTruckBuild(M, P, { wreck: true }), 0, EFC_TRUCK.burnt);
  // eslint-disable-next-line no-func-assign
  truckWheels = () => {}; try { return efcTruckMerge('efc truck', (M, P) => armyTruckBuild(M, P, {})); } finally { truckWheels = wheels; } // eslint-disable-line no-func-assign
}
function efcTruckAxle() {
  const r = EFC_VEH_KINDS.truck.wheelR; return efcTruckMerge('efc truck axle', (M, P) => { P.tintable = ['paint']; M.local(1); truckWheels(M, [[0]], r, 0.4, 0.98, { tread: 12, hub: 'army', rim: [0.32, 0.33, 0.26] }); }, -r);
}
EFC_VEH_KINDS.truck.geo = () => ({ hull: efcTruckHull(false), wreck: efcTruckHull(true), axle: efcTruckAxle(), axleW: new THREE.BoxGeometry(0.02, 0.02, 0.02).toNonIndexed().setAttribute('color', new THREE.Float32BufferAttribute(new Array(108).fill(0.02), 3)) }); // (the wreck's own rims are in its hull)
