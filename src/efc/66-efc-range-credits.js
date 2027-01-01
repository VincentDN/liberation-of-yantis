/* Gun credit signs of the Tutorial & Firing Range (docs/loya/RELEASE-OWN-NAME.md, N3; Vincent 17 Dec: "a small floating sign above the
   table ... that credits every gun on that table: model name, author, and licence where it is known"). One enamel plaque hangs over the
   main table, facing the spawn, and one over the new-guns cabinet behind it. Both are drawn from the gun model ledger (88c, read from
   assets/models-credits.json, the file NOTICE.md and the Credits screen use too), for exactly the guns the tables hold (efcRangeWeaponKeys,
   efcTestGunKeys), so a new gun on a table shows up on its sign by itself. Guns built in code get one line at the foot.
   Look: the range's enamel signs (portSignAtlas in 02l-port.js: off-white plate, navy inset border, bold sans), in plain Latin letters
   since a credit has to be read. Above head height and beside the range, behind the firing line: never in the line of fire. Not solid,
   not something to take: no hit box, no collision. */
const EFC_RCRED = {
  // x: plaque plane, facing the spawn side; z0..z1 along the table; y0..y1 height (table top is at 0.9 m, the player's eyes at about 1.6 m)
  main: { x: 5.5, face: -1, z0: 1.6, z1: 5.2, y0: 1.6, y1: 3.15, tint: 0.9, dark: false }, // the projected range rules start just downrange (66-efc-range-script.js)
  test: { x: -5.5, face: 1, z0: 2.7, z1: 6.1, y0: 1.6, y1: 2.9, tint: 0.85, dark: true }, // this wall faces the sun: the range's navy plate (the ARMOURY sign's colours) keeps the type from burning out
  px: 640, // canvas pixels per metre
  meshes: [],
};

/* One row per gun on the table that has outside models; the guns built in code are counted for the foot line, the rest flagged */
function efcRangeCreditRows(keys) {
  const rows = [], code = [];
  for (const k of keys) {
    const ms = efcModelCreditsFor(k);
    if (!ms.length) { (efcModelCreditBuiltInCode(k) ? code : rows).push(efcModelCreditBuiltInCode(k) ? k : { wkey: k, name: efcGunOf('w_' + k).def.name, credit: 'credit missing', missing: true }); continue; }
    const by = new Map(); // models grouped by author and licence: the AKMS is two files by the same author
    for (const m of ms) { const key = m.author + '|' + m.licence; if (!by.has(key)) by.set(key, []); by.get(key).push(m); }
    const credit = [...by.values()].map((g) => g.map((m) => '"' + m.title + '"').join(', ') + ' by ' + g[0].author + (g[0].licence ? ', ' + g[0].licence : '')).join('; ');
    rows.push({ wkey: k, name: efcGunOf('w_' + k).def.name, credit, models: ms.map((m) => m.id) });
  }
  return { rows, code };
}

/* The plaque face: title, two columns of name and credit, the built-in-code line at the foot */
function efcRangeCreditTex(S, title, R) {
  const P = EFC_RCRED.px, W = Math.round((S.z1 - S.z0) * P), H = Math.round((S.y1 - S.y0) * P);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), font = 'Inter, Arial, sans-serif';
  // the two plate schemes of the range signs (EFC_RANGE_SIGNS, 66-efc-range-signs.js): FIRING RANGE (cream, navy) and ARMOURY (navy, cream, gold)
  const K = S.dark ? { bg: '#1d3a63', ink: '#f3e9d2', sub: '#d9d2bf', rule: '#e9c46a', bad: '#f0a090' } : { bg: '#f2efe6', ink: '#1d3a63', sub: '#33435a', rule: '#1d3a63', bad: '#8c2f22' };
  const navy = K.ink;
  g.fillStyle = K.bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = K.rule; g.lineWidth = 14; g.strokeRect(24, 24, W - 48, H - 48);
  const fit = (t, weight, size, maxW) => { g.font = `${weight} ${size}px ${font}`; const w = g.measureText(t).width; if (w > maxW) g.font = `${weight} ${Math.floor(size * maxW / w)}px ${font}`; };
  g.fillStyle = navy; g.textBaseline = 'alphabetic'; g.textAlign = 'center';
  fit(title, 700, 64, W - 140); g.fillText(title, W / 2, 112);
  g.fillStyle = K.rule; g.fillRect(70, 136, W - 140, 4);
  const cols = 2, per = Math.ceil(R.rows.length / cols), colW = (W - 140 - 60) / cols, top = 176, foot = R.code.length ? 64 : 0;
  const rowH = Math.min(150, (H - top - 52 - foot) / Math.max(1, per));
  g.textAlign = 'left';
  R.rows.forEach((r, i) => {
    const x = 70 + Math.floor(i / per) * (colW + 60), y = top + (i % per) * rowH;
    g.fillStyle = r.missing ? K.bad : navy; fit(r.name, 700, Math.round(rowH * 0.34), colW); g.fillText(r.name, x, y + rowH * 0.4);
    g.fillStyle = r.missing ? K.bad : K.sub; fit(r.credit, 500, Math.round(rowH * 0.3), colW); g.fillText(r.credit, x, y + rowH * 0.8);
  });
  if (foot) {
    g.fillStyle = K.sub; g.textAlign = 'center';
    const line = R.code.length + ' more ' + (R.code.length === 1 ? 'gun is' : 'guns are') + ' built in code for the game.';
    fit(line, 500, 40, W - 140); g.fillText(line, W / 2, H - 62);
  }
  // the enamel's wear, as on the range's other signs (lighter here, so the small type stays clean)
  let s = 17; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 1400; k++) { g.fillStyle = `rgba(${rnd() < 0.6 ? '255,255,250' : '40,35,30'},${rnd() * 0.05})`; g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 4, 1 + rnd() * 3); }
  for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(110,58,30,${0.2 + rnd() * 0.3})`; const ex = rnd() < 0.5 ? 8 + rnd() * 30 : W - 38 + rnd() * 30, ey = rnd() < 0.5 ? 8 + rnd() * 30 : H - 38 + rnd() * 30; g.fillRect(ex, ey, 2 + rnd() * 5, 2 + rnd() * 5); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  return t;
}

/* A plaque in its steel frame, its face towards the spawn side */
function efcRangeCreditSign(grp, S, title, keys, name) {
  const R = efcRangeCreditRows(keys), w = S.z1 - S.z0, h = S.y1 - S.y0;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: efcRangeCreditTex(S, title, R), color: new THREE.Color(S.tint, S.tint, S.tint), roughness: 0.95, metalness: 0 }));
  face.position.set(S.x + S.face * 0.026, (S.y0 + S.y1) / 2, (S.z0 + S.z1) / 2);
  face.rotation.y = S.face * Math.PI / 2; // the plane's front (+z) turned to face -x or +x
  face.name = name; face.userData.efcCredits = R;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.04, h + 0.06, w + 0.06), new THREE.MeshStandardMaterial({ color: 0x2a2e30, roughness: 0.6, metalness: 0.6 }));
  frame.position.set(S.x, face.position.y, face.position.z); frame.name = name + ' frame';
  grp.add(face, frame); EFC_RCRED.meshes.push(face, frame);
  return face;
}

/* Called from efcRangeGunsBuild (66-efc-range.js) each time the tables are laid out */
function efcRangeCreditsBuild(grp) {
  for (const m of EFC_RCRED.meshes) { m.geometry.dispose(); if (m.material.map) m.material.map.dispose(); m.material.dispose(); }
  EFC_RCRED.meshes = [];
  try {
    EFC_RCRED.mainSign = efcRangeCreditSign(grp, EFC_RCRED.main, 'GUN CREDITS · THIS TABLE', efcRangeWeaponKeys(), 'gun credits sign');
    EFC_RCRED.testSign = efcTestGunKeys().length ? efcRangeCreditSign(grp, EFC_RCRED.test, 'GUN CREDITS · NEW-GUNS TABLE', efcTestGunKeys(), 'new-guns credits sign') : null;
  } catch (e) { console.error('[efc] range: no gun credit signs', e); }
}
