/* The range workbench (owner, 8 Dec 2026: "this area should be the workbench from the main menu, when you approach it you can press F
   to enter workbench and mod from there"). The main menu's bench (showcase/intro/workbench.js: wood top on four legs, pegboard, the
   old radio, work lamp, Yantis flag draped over the front edge, screwdriver, file, rag, ammo tin, power strip) stands against the
   spawn-end wall between the two room doors, with an AK-47 on it. Looking at the bench and pressing F opens the workbench screen
   (50-efc-ui-workbench.js) for the moddable gun in hand (else an AK), every part that fits it to hand. */
const EFC_RBENCH = { x: 0, wall: -3, top: 0.86, tx: [-0.95, 0.95], tz: [0.24, 1.04], back: 1.09 }; // the menu scene's numbers (its +z is the wall)

/* menu scene coordinates (x, z; +z towards the wall) to the range: turned half round, the back wall on the range's spawn-end wall */
function efcRBenchAt(x, z) { const B = EFC_RBENCH; return [B.x - x, B.wall + (B.back - z)]; }
/* collider for the bench, called from efcRangeLevel: one invisible box over the top and legs */
function efcRBenchLevel() {
  const B = EFC_RBENCH, [xa, za] = efcRBenchAt(B.tx[0], B.tz[0]), [xb, zb] = efcRBenchAt(B.tx[1], B.tz[1]);
  box('steel', xa, xb, 0, B.top, za, zb, { skip: 'xXyYzZ', m: 'metal' });
}
function efcRBenchWood() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#6b5238'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 150; i++) {
    const y = (i * 97.3) % 256; g.strokeStyle = `rgba(${i % 2 ? '40,26,14' : '150,118,82'},${0.08 + (i * 0.37 % 1) * 0.18})`; g.lineWidth = 0.5 + (i * 0.61 % 1) * 2;
    g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 70 + i) * 3); g.stroke();
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(20,14,8,${(i * 0.53 % 1) * 0.25})`; g.beginPath(); g.ellipse((i * 131) % 512, (i * 71) % 256, 4 + (i * 0.7 % 1) * 30, 2 + (i * 0.3 % 1) * 10, 0, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/* The bench as the menu builds it, in the menu scene's frame (meters), grouped and turned into place */
function efcRBenchProp() {
  const B = EFC_RBENCH, top = B.top, root = new THREE.Group(), meshes = [];
  const std = (color, roughness = 0.85, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness }, extra));
  const mesh = (geo, m, [x, y, z], parent = root) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); meshes.push(o); return o; };
  const W = B.tx[1] - B.tx[0], D = B.tz[1] - B.tz[0], CX = (B.tx[0] + B.tx[1]) / 2, CZ = (B.tz[0] + B.tz[1]) / 2;
  mesh(new THREE.BoxGeometry(W, 0.05, D), std(0xffffff, 0.78, { map: efcRBenchWood() }), [CX, top - 0.025, CZ]);
  for (const x of [B.tx[0] + 0.06, B.tx[1] - 0.06]) for (const z of [B.tz[0] + 0.06, B.tz[1] - 0.06]) mesh(new THREE.BoxGeometry(0.07, top - 0.05, 0.07), std(0x3b2c1f), [x, (top - 0.05) / 2, z]);
  mesh(new THREE.BoxGeometry(1.4, 0.8, 0.015), std(0x4a3f30, 0.9), [0.1, 1.42, B.tz[1] + 0.035]); // pegboard
  const tools = std(0x3a3f44, 0.45, { metalness: 0.7 });
  const driver = new THREE.Group(); root.add(driver); driver.position.set(0.18, top + 0.016, 0.96); driver.rotation.y = 0.25;
  mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.11, 8).rotateZ(Math.PI / 2), std(0x3f4b3a, 0.6), [0, 0, 0], driver);
  mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 6).rotateZ(Math.PI / 2), tools, [0.115, 0, 0], driver);
  mesh(new THREE.BoxGeometry(0.2, 0.008, 0.025), tools, [0.32, top + 0.004, 0.72]).rotation.y = -0.4; // file
  mesh(new THREE.IcosahedronGeometry(0.1, 1).scale(1.3, 0.28, 1), std(0x6d6a60, 0.98, { flatShading: true }), [0.6, top + 0.012, 0.95]).rotation.y = 0.6; // rag
  mesh(new THREE.BoxGeometry(0.18, 0.1, 0.1), std(0x3e4a32, 0.7), [-0.68, top + 0.05, 0.62]).rotation.y = 0.3; // ammo tin
  mesh(new THREE.BoxGeometry(0.06, 0.035, 0.3), std(0x8e9092, 0.6), [0.8, top + 0.018, 0.5]).rotation.y = -0.15; // power strip
  mesh(new THREE.BoxGeometry(0.03, 0.012, 0.03), std(0xff2a1a, 0.4, { emissive: 0xff2a1a, emissiveIntensity: 2.5 }), [0.8, top + 0.04, 0.4]);
  // the work lamp over the bench: shade and bulb
  mesh(new THREE.ConeGeometry(0.12, 0.14, 10, 1, true), std(0x3c4a3f, 0.6, { side: THREE.DoubleSide }), [0.42, 1.67, 0.78]);
  mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff0d0 }), [0.42, 1.62, 0.78]);
  mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.8, 5), tools, [0.42, 2.14, 0.78]); // its flex up to the wall bracket
  // the old radio: wooden case, cloth grille, lit dial, two knobs, carry handle
  const radio = new THREE.Group(); root.add(radio); radio.position.set(-0.26, top, 0.92); radio.rotation.y = 0.25;
  {
    const w = 0.34, h = 0.21, d = 0.13, wood = std(0x4a2e1a, 0.6, { flatShading: true }), part = (geo, m, p) => mesh(geo, m, p, radio);
    part(new THREE.BoxGeometry(w, h, d), wood, [0, h / 2, 0]);
    part(new THREE.BoxGeometry(w + 0.012, 0.014, d + 0.012), std(0x2e1c10, 0.6), [0, h - 0.004, 0]);
    part(new THREE.BoxGeometry(w * 0.52, h * 0.72, 0.004), std(0x8a7a5c, 0.95), [-w * 0.2, h * 0.47, -d / 2 - 0.001]);
    for (let i = 0; i < 5; i++) part(new THREE.BoxGeometry(w * 0.52, 0.008, 0.006), wood, [-w * 0.2, h * 0.18 + i * h * 0.14, -d / 2 - 0.004]);
    part(new THREE.BoxGeometry(w * 0.3, h * 0.26, 0.006), std(0x1a1410, 0.5), [w * 0.29, h * 0.68, -d / 2 - 0.002]);
    part(new THREE.PlaneGeometry(w * 0.26, h * 0.2).rotateY(Math.PI), std(0xffd9a0, 0.5, { emissive: 0xffa447, emissiveIntensity: 1.4 }), [w * 0.29, h * 0.68, -d / 2 - 0.0055]);
    part(new THREE.BoxGeometry(0.003, h * 0.18, 0.002), std(0x9a2a1a, 0.5), [w * 0.25, h * 0.68, -d / 2 - 0.007]);
    for (const x of [0.2, 0.38]) part(new THREE.CylinderGeometry(0.017, 0.019, 0.018, 10).rotateX(Math.PI / 2), std(0x201a15, 0.4), [w * x + w * 0.03, h * 0.26, -d / 2 - 0.009]);
    part(new THREE.TorusGeometry(0.07, 0.008, 5, 10, Math.PI), std(0x2a2522, 0.5, { metalness: 0.4 }), [0, h + 0.002, 0]);
  }
  // the Yantis flag, laid on the bench and hanging over the front edge (the menu's drape at rest)
  {
    const F = { x: [-0.95, -0.25], flat: 0.3, height: 0.4, bend: 0.012 }, geo = new THREE.PlaneGeometry(1, 1, 36, 26), p = geo.attributes.position, uv = geo.attributes.uv;
    const width = F.x[1] - F.x[0], edge = B.tz[0], arc = F.bend * Math.PI / 2;
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i), v = uv.getY(i), s = (1 - v) * F.height, x = F.x[0] + u * width;
      let y, z;
      if (s < F.flat) { y = top + 0.002; z = edge + F.flat - s; }
      else if (s < F.flat + arc) { const a = (s - F.flat) / F.bend; y = top + 0.002 - F.bend * (1 - Math.cos(a)); z = edge - F.bend * Math.sin(a); }
      else { const h = s - F.flat - arc, k = h / (F.height - F.flat); y = top + 0.002 - F.bend - h; z = edge - F.bend - Math.sin(u * Math.PI * 5) * 0.012 * k - 0.01 * k * k; }
      p.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    const tex = new THREE.TextureLoader().load('showcase/intro/yantis-resistance-flag.png'); tex.flipY = false; tex.encoding = THREE.sRGBEncoding;
    const flag = mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, side: THREE.DoubleSide }), [0, 0, 0]); flag.frustumCulled = false;
  }
  // into the range: half a turn, the back wall on the spawn-end wall
  const hold = new THREE.Group(); hold.add(root); root.rotation.y = Math.PI; root.position.set(B.x, 0, B.wall + B.back);
  hold.updateMatrixWorld(true);
  return { obj: hold, meshes: meshes.filter((m) => m.material.emissive && m.material.emissive.getHex() === 0) }; // lit parts keep their glow
}
/* the gun on the bench (an AK-47 until another is worked on), lying on its side as on the menu bench, muzzle to the left as seen from the range */
function efcRBenchGun(key) {
  const G = buildWorldGun(key || 'ak47'), g = G.group;
  setGunLod(g, true);
  for (const m of g.children) if (m.isMesh) { m.material = m.material.clone(); m.castShadow = true; m.receiveShadow = true; }
  const roll = new THREE.Group(), holder = new THREE.Group();
  roll.add(g); roll.rotation.z = Math.PI / 2; holder.add(roll); holder.rotation.y = -Math.PI / 2 + 0.12;
  holder.updateMatrixWorld(true);
  _efcRangeBox.setFromObject(holder, true);
  const c = _efcRangeBox.getCenter(_efcRangeV), [x, z] = efcRBenchAt(0.04, 0.5);
  holder.position.set(x - c.x, EFC_RBENCH.top - _efcRangeBox.min.y + 0.002, z - c.z);
  holder.name = 'range bench AK'; holder.userData.key = key || 'ak47'; return holder;
}
/* the bench in the range's things to look at, called from efcRangeGunsBuild */
function efcRBenchBuild(grp) {
  try {
    const prop = efcRBenchProp(), B = EFC_RBENCH, gun = efcRBenchGun(efcBenchRangeGun(EFC.inv?.slots.primary) ? efcModDef(EFC.inv.slots.primary)?.key : 'ak47');
    prop.obj.add(gun); gun.traverse((m) => { if (m.isMesh) prop.meshes.push(m); });
    const [xa, za] = efcRBenchAt(B.tx[0], B.tz[0]), [xb, zb] = efcRBenchAt(B.tx[1], B.tz[1]);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(xb - xa), 0.5, Math.abs(zb - za) + 0.1), new THREE.MeshBasicMaterial());
    hit.position.set((xa + xb) / 2, B.top + 0.1, (za + zb) / 2 + 0.05); hit.visible = false; prop.obj.add(hit);
    prop.obj.name = 'range workbench';
    const it = { kind: 'bench', wkey: 'bench', name: 'Workbench', pistol: false, obj: prop.obj, hit, meshes: prop.meshes, gun };
    grp.add(prop.obj); hit.userData.gun = it; EFC_RANGE.guns.push(it); EFC_RBENCH.item = it;
  } catch (e) { console.error('[efc] range: no workbench', e); }
}
/* after a save at the bench, the gun on it shows the new build */
function efcRBenchShow(key) {
  const it = EFC_RBENCH.item; if (!it || !it.obj.parent) return;
  it.obj.remove(it.gun);
  const gun = efcRBenchGun(key); it.obj.add(gun); it.gun = gun;
  it.meshes = it.meshes.filter((m) => { let p = m; while (p && p !== gun && p !== it.obj) p = p.parent; return p === it.obj; });
  gun.traverse((m) => { if (m.isMesh) it.meshes.push(m); });
}
