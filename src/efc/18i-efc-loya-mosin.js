/* Mosin-Nagant 91/30, the free loadout's rifle (S24, Vincent 11 Dec 2026): bolt action, five rounds, iron sights.
   Model: assets/guns/mosin.glb, "low-poly Mosin Nagant 1891/30" by D_U, CC BY 4.0 (NOTICE.md), baked with the low-poly gun importer
   (18d-efc-glbguns.js) into five parts: rifle, turning bolt (handle and lugs), sliding bolt (cocking piece and rail), full clip and
   empty clip. Loading: an empty rifle takes a five-round stripper clip in one push (def.clip, 07c-controller.js); a part-full one is
   topped up round by round. Until the file has loaded the SKS model stands in. */
const EFC_MOSIN = {
  file: 'mosin', rot: 90, s: 0.0998, role: 'black',
  // points in the pre frame (metres, barrel to -z), see EFC_GLBGUNS; the sight line runs over the rear leaf's shoulders to the post tip
  A: { gripR: [0, -0.02, 0.335], gripL: [0, 0.022, -0.05], mag: [0, 0.07, 0.13], tip: [0, 0.0512, -0.6187], eject: [0.016, 0.06, 0.14], butt: [0, -0.045, 0.6177],
    axis: [0, 0.0512, 0.18], knob: [0.0535, 0.0512, 0.18] },
  sight: { rear: [0.0104, 0.0769], front: [-0.59, 0.0729] },
  eye: 0.3, // eye behind the rear leaf (m)
  loose: /^76254/, clip: /^mosin9130_clip_9/, empty: /^mosin9130_clip_empty/, turn: /^mosin9130_bolt_head/, slide: /^mosin9130_bolt_body/,
  roles: [[/\|wood_walnut$/, 'wood'], [/\|copper$/, 'brass'], [/^mosin9130_clip_9\/.*\|stell$/, 'brass'], [/\|stell$/, 'steel'], [/^mosin9130_clip/, 'steel']],
  parts: null, state: 'none',
};

/* One set of parts: only the nodes re matches, placed around the point at (pre frame) */
function efcMosinPart(g, re, at) {
  const D = { ...EFC_MOSIN, hide: null, optic: null, magRe: re, A: { ...EFC_MOSIN.A, mag: at } };
  return efcGlbGunBake(D, g).mag;
}
function efcMosinBake(g) {
  const D = EFC_MOSIN, all = [D.loose, D.clip, D.empty, D.turn, D.slide].map((r) => r.source).join('|');
  const body = efcGlbGunBake({ ...D, hide: new RegExp(all) }, g);
  const clipAt = [0, -0.0555, -0.082], emptyAt = [0, -0.0555, -0.029]; // middle of each clip as it lies in the file
  return { frame: body.frame, body: body.body, turn: efcMosinPart(g, D.turn, D.A.axis), slide: efcMosinPart(g, D.slide, D.A.axis),
    clip: efcMosinPart(g, D.clip, clipAt), empty: efcMosinPart(g, D.empty, emptyAt) };
}
function efcMosinBuild(c) {
  const P = EFC_MOSIN.parts;
  if (!P) return GUN_MODELS.sks.build(c);
  const { g, info } = c, K = efcGlbGunMats(), A = P.frame.A;
  const fill = (parent, parts) => { for (const p of parts) parent.add(new THREE.Mesh(p.geo, p.role === 'wood' ? GM.wood : K[p.role] || K.black)); return parent; };
  fill(g, P.body);
  // bolt: the engine turns and draws info.bolt; the cocking piece and rail inside it slide with it but never turn
  info.boltHome = new V3(...A.axis); info.boltKnob = new V3(...A.knob).sub(info.boltHome);
  const bolt = info.bolt = fill(new THREE.Group(), P.turn), slide = fill(new THREE.Group(), P.slide);
  bolt.position.copy(info.boltHome); bolt.add(slide); g.add(bolt);
  slide.updateMatrix = function () { this.rotation.z = -bolt.rotation.z; THREE.Object3D.prototype.updateMatrix.call(this); };
  // the clip lives in the hand only; its rounds face the muzzle
  info.magHome.set(...A.mag); info.magGrip = new V3(0, 0.02, 0.02);
  info.buildMag = (parent) => fill(parent, P.clip);
  info.tubeFed = true; info.mag.visible = false;
  info.gripR.set(...A.gripR); info.gripL.set(...A.gripL);
  info.muzzle.position.set(...A.tip); info.eject.position.set(...A.eject); info.butt = A.butt.slice();
  const rear = P.frame.rear;
  info.sightX = 0; info.sightY = rear[1]; info.adsZ = rear[2] + EFC_MOSIN.eye; info.efcIron = { own: true, y: rear[1] };
  info.mount.muzzle = { x: 0, y: A.tip[1], z: A.tip[2], r: 0.0085 };
  // straight wrist behind the trigger, slim fore-end under the barrel
  const [, gy, gz] = A.gripR, [, ly, lz] = A.gripL;
  info.gripDef = {
    R: [{ c: [0, gy + 0.008, gz], h: [0.017, 0.022, 0.05], r: 0.012, rx: 0.3 }],
    L: [{ c: [0, ly + 0.01, lz], h: [0.0195, 0.024, 0.1], r: 0.012 }],
  };
  info.trigDef = { at: [0.004, gy - 0.004, gz - 0.09], xTip: -0.004, guard: [{ c: [0, gy - 0.024, gz - 0.08], h: [0.0045, 0.0025, 0.045], r: 0.002 }] };
}
/* The measured sight line (18f-efc-sight-cal.js), from the mesh itself: the leaf's shoulders level with the post tip */
function efcMosinSights() {
  const { rear, front } = EFC_MOSIN.parts.frame;
  EFC_SIGHT_CAL.mosin = { x: 0, y: rear[1], z: rear[2] + EFC_MOSIN.eye, rx: 0, ry: 0, rear, post: front };
}
function efcMosinLoad() {
  const url = efcGlbGunUrls()[EFC_MOSIN.file];
  if (EFC_MOSIN.state !== 'none' || !url || typeof THREE.GLTFLoader !== 'function') return;
  EFC_MOSIN.state = 'loading';
  new THREE.GLTFLoader().load(url, (g) => {
    try { EFC_MOSIN.parts = efcMosinBake(g); EFC_MOSIN.state = 'ready'; efcMosinSights(); efcGlbGunReady('mosin'); }
    catch (e) { EFC_MOSIN.state = 'failed'; console.error('[efc] mosin: could not bake the gun', e); }
  }, undefined, (e) => { EFC_MOSIN.state = 'failed'; console.warn('[efc] mosin: ' + (e && e.message)); });
}

/* Two body hits or one to the head, but the slowest rifle to fire again. knock: the chance that a hit puts a Warden on the ground, where
   the next hits keep him (79-efc-stagger.js; Vincent, 26 Dec 2026). Recorded Mosin shots are the engine's 'dmr' bank
   (docs/audio/ffsl-map.md). Never on a Warden, never in loot (EFC_FREE_ONLY, 20-efc-items.js). */
WEAPONS.mosin = {
  id: 'mosin', key: 'mosin', name: 'Mosin-Nagant', type: 'Bolt-action rifle', cat: 'sniper', fam: 'sniper', model: 'mosin', sound: 'dmr', auto: false, bolt: true, boltLower: true, rpm: 45,
  dmg: [84, 72], range: [60, 160], head: 2.0, legs: 0.8, knock: 0.85, mag: 5, reserve: 30, tube: true, clip: 5, clipTime: 1.55, shellTime: 0.62, mass: 4.0,
  spread: [0.07, 0.0012], moveSpread: 0.045, recoil: { v: 0.036, h: 0.01, kick: 0.085, rot: 0.12 }, adsTime: 0.33, adsFov: 0.7, move: 0.92, pattern: 'rand', loud: true,
  ai: { ideal: 34, aggr: 0.25, sniper: true }, stats: { dmg: 0.78, acc: 0.76, rng: 0.8, rof: 0.12, mob: 0.55 },
  feel: { kick: 2.0, rot: 1.7, ironKick: 0.3, roll: 0.7, shake: 0.6, fov: 3.2, flash: 1.7, spring: [115, 10], smoke: 0.7, punch: 1.3, spark: 7 },
  desc: 'Old bolt-action rifle, five rounds. Slow to fire again and slow to load, but a hit knocks most enemies off their feet, and it costs nothing.',
};
Object.assign(WEAPONS.mosin, { base: WEAPONS.mosin, att: [], camo: null, slots: [] });
defineGun('mosin', 'sniper', efcMosinBuild);
efcMosinLoad();
