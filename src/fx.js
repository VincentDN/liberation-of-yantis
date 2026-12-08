// Shot effects in the world: muzzle flash with a light, tracers, and impact puffs; pooled, no allocations per shot.
import * as THREE from 'three';

export function createFx(scene) {
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const star = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.05), flashMat);
    p.rotation.z = (i * Math.PI) / 3;
    star.add(p);
  }
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.2, 6, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.1), flashMat);
  star.add(cone);
  const light = new THREE.PointLight(0xffb060, 0, 7, 2);
  star.add(light);
  star.visible = false;
  scene.add(star);
  let flashT = 0;

  const tracerMat = [new THREE.MeshBasicMaterial({ color: 0xff7a3a }), new THREE.MeshBasicMaterial({ color: 0x8cff6a })];
  const tracerGeo = new THREE.BoxGeometry(0.015, 0.015, 1.6).translate(0, 0, -0.8);
  const tracers = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(tracerGeo, tracerMat[0]); m.visible = false; scene.add(m); return { m, life: 0, dist: 0, max: 0 }; });
  const puffMat = new THREE.MeshBasicMaterial({ color: 0x2a2620, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const puffs = Array.from({ length: 64 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.035, 6), puffMat); m.visible = false; scene.add(m); return m; });
  let puffI = 0, tracerI = 0;
  const tmp = new THREE.Vector3();

  return {
    flash(pos, quat, scale = 1) {
      star.position.copy(pos);
      star.quaternion.copy(quat);
      star.rotateZ(Math.random() * Math.PI);
      star.scale.setScalar((0.8 + Math.random() * 0.5) * scale);
      star.visible = scale > 0.05;
      light.intensity = 2.5 * scale;
      flashT = 0.045;
    },
    tracer(from, dir, dist, enemy = false) {
      const t = tracers[tracerI++ % tracers.length];
      t.m.material = tracerMat[enemy ? 1 : 0];
      t.m.position.copy(from);
      t.m.lookAt(tmp.copy(from).add(dir));
      t.m.visible = true;
      t.dist = 0; t.max = dist; t.life = 1;
    },
    impact(point, normal) {
      const m = puffs[puffI++ % puffs.length];
      m.position.copy(point).addScaledVector(normal, 0.01);
      m.lookAt(tmp.copy(point).add(normal));
      m.visible = true;
    },
    update(dt) {
      if (flashT > 0) { flashT -= dt; if (flashT <= 0) { star.visible = false; light.intensity = 0; } }
      for (const t of tracers) {
        if (!t.m.visible) continue;
        const step = 400 * dt;
        t.dist += step;
        t.m.translateZ(-step);
        if (t.dist > t.max) t.m.visible = false;
      }
    },
  };
}
