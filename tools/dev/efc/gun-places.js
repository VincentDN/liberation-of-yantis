/* For gun-places-sheet.mjs and test-loya-gun-places.mjs, run in the page: one build drawn as the workbench has it, and as other people see it
   (near, small on screen, far), under one light, and how far apart the pictures are. */
const PLACES = {
  W: 480, H: 200, r: null,
  init() {
    if (this.r) return;
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(this.W, this.H); r.setClearColor(0xff00ff, 1);
    r.outputEncoding = THREE.sRGBEncoding; r.info.autoReset = true;
    const sc = this.sc = new THREE.Scene(), sun = new THREE.DirectionalLight(0xffffff, 1.6), fill = new THREE.DirectionalLight(0xffffff, 0.8);
    sun.position.set(2, 2, 1); fill.position.set(1, -0.5, -1.5); sc.add(sun, fill, new THREE.HemisphereLight(0xffffff, 0x808080, 1.3));
    this.cam = new THREE.OrthographicCamera(-0.72, 0.72, 0.3, -0.3, 0.01, 10); this.cv = document.createElement('canvas'); this.cv.width = this.W; this.cv.height = this.H;
    this.flat = new Map();
  },
  /* colour only: no environment here, so metal would read black */
  mat(m) {
    let c = this.flat.get(m); if (c) return c;
    c = new THREE.MeshStandardMaterial({ color: m.color ? m.color.clone() : 0xffffff, map: m.map || null, vertexColors: !!m.vertexColors, roughness: 0.8, metalness: 0, side: m.side, transparent: m.transparent, opacity: m.opacity });
    if (m.userData.camo) c = m; this.flat.set(m, c); return c;
  },
  shot(g, z, bg) {
    this.init(); const { r, sc, cam } = this, was = [];
    g.traverse((o) => { if (o.isMesh) { was.push([o, o.material, o.layers.mask]); if (o.material.isMeshBasicMaterial && o.material.transparent) o.layers.mask = 0; else { o.material = this.mat(o.material); if (o.layers.mask !== MASK_SHADOW) o.layers.mask = 1; else o.layers.mask = 0; } } });
    r.setClearColor(bg == null ? 0xff00ff : bg, 1); cam.position.set(2, 0.25, z); cam.lookAt(0, 0.02, z); sc.add(g); r.render(sc, cam); sc.remove(g);
    for (const [o, m, l] of was) { o.material = m; o.layers.mask = l; }
    const x = this.cv.getContext('2d', { willReadFrequently: true }); x.drawImage(r.domElement, 0, 0); return x.getImageData(0, 0, this.W, this.H);
  },
  bench(key) { return buildGunModel(key).group; },
  world(key, step) { // 'hi', 0 (small on screen), 1 (far)
    const g = buildWorldGun(key).group; setGunLod(g, step === 'hi'); if (step === 1) for (const m of g.children) if (m.userData.lite) m.geometry = m.userData.lite[1]; return g;
  },
  /* share of the outline that differs; mean colour of both; the largest patch (cells of 8 px) of another colour */
  diff(a, b) {
    const A = a.data, B = b.data, on = (D, i) => !(D[i] > 200 && D[i + 1] < 60 && D[i + 2] > 200); let u = 0, n = 0; const sa = [0, 0, 0], sb = [0, 0, 0], cells = new Map();
    for (let i = 0; i < A.length; i += 4) {
      const p = on(A, i), q = on(B, i); if (p || q) u++; if (!p || !q) continue; n++;
      const px = i / 4, c = ((px / this.W | 0) >> 3) * 1000 + ((px % this.W) >> 3); let C = cells.get(c); if (!C) cells.set(c, C = [0, 0, 0, 0, 0, 0, 0]);
      for (let k = 0; k < 3; k++) { sa[k] += A[i + k]; sb[k] += B[i + k]; C[k] += A[i + k]; C[k + 3] += B[i + k]; } C[6]++;
    }
    let off = 0, all = 0; for (const C of cells.values()) if (C[6] > 20) { all++; let d = 0; for (let k = 0; k < 3; k++) d += (C[k] - C[k + 3]) ** 2; if (Math.sqrt(d) / C[6] > 26) off++; }
    return { shape: +(1 - n / u).toFixed(3), a: sa.map((v) => Math.round(v / n)), b: sb.map((v) => Math.round(v / n)), off: +(off / all).toFixed(3) };
  },
  z(key) { const b = new THREE.Box3().setFromObject(buildGunModel(key).group); return (b.min.z + b.max.z) / 2; },
};
